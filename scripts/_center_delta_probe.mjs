// 중심 그림 회전각 규칙 실측 (S3-1 사전)
//
// 모델 (notes/center_model.md)
//   중심 조각 6개 = 면 U,R,F,D,L,B의 중심 facelet. 조각의 "그림"은
//   푼 상태에서 그 면 정면을 정면으로 바라볼 때 시계 0도로 정렬된 화살표(↑)다.
//   상태 centers[i]는 "면 i 정면 기준 시계 방향 각(0/90/180/270)".
//   → 그 조각이 면 i에 있고 centers[i]=θ이면, 면 i 정면에서 본 화살표 방향이
//      up_i에서 시계 θ인 방향.
//
//   화살표는 큐브가 움직이면 세계 좌표에서 같이 돈다. 조각이 면 A→면 B로
//   이동하면 그 화살표의 세계 벡터 w를 새 면 B 정면 기준으로 잰 각이
//   새 centers 값이 된다.
//     orient(B, w) = 시계각 = atan2(w·right_B, w·up_B)
//     (면 B 정면을 바깥에서 바라볼 때 시계는 up→right 방향)
//
// 이 스크립트 검사
//   ① 3D 회전 정의(U,R,F,D,L,B 슬라이스 E,M,S 통째 x,y,z)가 cubejs의
//      중심 조각 순열과 26종 전수 일치하는가.
//   ② face turn U가 centers[U]를 +90하고 다른 면을 건드리지 않는가
//      (= S1에서 확정한 규칙과 동일하며, 세계 벡터 모델이 그것을 재현하는가).
//   ③ 슬라이스·통째회전 적용 시 각 면 중심 조각의 새 orientation 표.

import Cube from 'cubejs';
import { CENTER_FACELET, FACES, movePermutation } from '../src/lib/cubeEngine.mjs';

const V = (x, y, z) => [x, y, z];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// 세계 좌표: x=우(R면 바깥), y=상(U면 바깥), z=정면(F면 바깥)
const NORMAL = { U: V(0, 1, 0), D: V(0, -1, 0), F: V(0, 0, 1), B: V(0, 0, -1), R: V(1, 0, 0), L: V(-1, 0, 0) };
// 전개도에서 면을 정면으로 놓았을 때의 "위쪽" (십자가 전개도 1/2345/6 기준)
//   U: 전개도 위 = B쪽(0,0,-1) / D: 전개도 위 = F쪽(0,0,1)
//   L,F,R,B: 전개도 위 = U쪽(0,1,0)
const UP = { U: V(0, 0, -1), D: V(0, 0, 1), F: V(0, 1, 0), B: V(0, -1, 0), R: V(0, 1, 0), L: V(0, 1, 0) };
// 면 정면을 바깥에서 바라볼 때의 오른쪽 = up × normal
const RIGHT = {};
for (const f of Object.keys(NORMAL)) RIGHT[f] = cross(UP[f], NORMAL[f]);

// 면 i 정면 기준 각 θ인 화살표의 세계 벡터
const arrowWorld = (face, deg) => {
  const k = ((deg % 360) + 360) % 360 / 90;
  let v = UP[face];
  for (let n = 0; n < k; n++) v = cross(NORMAL[face], v); // 시계 회전 = normal × v
  return v;
};
// 세계 벡터 w를 면 face 정면 기준으로 잰 시계 각
const orient = (face, w) => {
  const deg = Math.round((Math.atan2(dot(w, RIGHT[face]), dot(w, UP[face])) * 180) / Math.PI);
  return ((deg % 360) + 360) % 360;
};

// 각 이동의 3D 회전 (face turn 시계 90 = 그 면 법선 둘레 시계)
const rotFor = (face) => {
  const n = NORMAL[face];
  // 시계 90(면 정면에서 본 시계) = 축 -n 둘레로 -90 = normal × v
  return (v) => cross(n, v);
};
const ROT = {};
for (const f of Object.keys(NORMAL)) ROT[f] = rotFor(f);
const SLICE = {
  E: (v) => ROT.U(rotFor('D')(v)),          // E = U층과 D층을 잇는 중간층: D 방향(=U 반시계)
  M: (v) => ROT.L(rotFor('R')(v)),          // M = L' R 방향
  S: (v) => ROT.F(rotFor('B')(v)),          // S = F B' 방향
};
const WHOLE = {
  x: (v) => ROT.R(v), y: (v) => ROT.U(v), z: (v) => ROT.F(v),
};

const pow = (fn, p) => (v) => { let w = v; for (let k = 0; k < p; k++) w = fn(w); return w; };

const TOKENS = ['U', "U'", 'U2', 'R', "R'", 'R2', 'F', "F'", 'F2', 'D', "D'", 'D2',
  'L', "L'", 'L2', 'B', "B'", 'B2', 'E', "E'", 'E2', 'M', "M'", 'M2', 'S', "S'", 'S2',
  'x', "x'", 'x2', 'y', "y'", 'y2', 'z', "z'", 'z2'];

function parse(token) {
  const base = token[0];
  const power = token.length === 1 ? 1 : (token[1] === '2' ? 2 : 3);
  return { base, power };
}

function moveFn(token) {
  const { base, power } = parse(token);
  let fn;
  if (NORMAL[base]) fn = ROT[base];
  else if (SLICE[base]) fn = SLICE[base];
  else if (WHOLE[base]) fn = WHOLE[base];
  else throw new Error('unknown token ' + token);
  return pow(fn, power);
}

// 중심 조각 순열: 푼 상태에서 면 i에 있던 조각이 이동 후 어느 면에 오는가
function centerMap(token) {
  const fn = moveFn(token);
  return FACES.map((src) => {
    const p = fn(NORMAL[src]);
    const dest = FACES.find((g) => dot(NORMAL[g], p) === 1);
    if (!dest) throw new Error('center lost for ' + src + ' by ' + token);
    return dest;
  });
}

// ① 중심 순열: 엔진 movePermutation == cubejs.center == 우리 3D 모델
let all = 0, bad = 0;
const rows = [];
for (const t of TOKENS) {
  const mine = centerMap(t);
  const perm = movePermutation(t);
  const engine = CENTER_FACELET.map((p) => FACES[FACEIDX(perm[p])]);
  const cubejs = new Cube().move(t).center.map((i) => FACES[i]);
  const ok = mine.join('') === engine.join('') && engine.join('') === cubejs.join('');
  if (ok) all++; else bad++;
  rows.push('  ' + t.padEnd(3) + (ok ? ' OK ' : 'BAD ') +
    ' model=' + mine.join('') + ' engine=' + engine.join('') + ' cubejs=' + cubejs.join(''));
}
function FACEIDX(facelet) { return CENTER_FACELET.indexOf(facelet); }
console.log('① 중심 순열 model==engine==cubejs :', all, '/', all + bad);
rows.forEach((r) => console.log(r));

// ② face turn은 centers[자기 면]만 +90 (S1 규칙)
console.log('\n② face turn U가 centers[U]를 +90하고 나머지는 0인가');
for (const t of ['U', "U'", 'U2', 'R', "R'", 'R2', 'F', "F'", 'F2', 'D', "D'", 'D2', 'L', "L'", 'L2', 'B', "B'", 'B2']) {
  const { base, power } = parse(t);
  const out = FACES.map((face) => {
    const w = pow(moveFn(t), 1)(arrowWorld(face, 0));
    const dest = FACES.find((g) => dot(NORMAL[g], pow(moveFn(t), 1)(NORMAL[face])) === 1);
    return face + '(' + dest + ':' + orient(dest, w) + ')';
  });
  console.log('  ' + t.padEnd(3), out.join(' '));
}

// ③ 슬라이스·통째회전 중심 효과 표
console.log('\n③ 슬라이스·통째회전 (면 → 도착면:새각)');
for (const t of ['E', "E'", 'E2', 'M', "M'", 'M2', 'S', "S'", 'S2', 'x', "x'", 'x2', 'y', "y'", 'y2', 'z', "z'", 'z2']) {
  const fn = moveFn(t);
  const out = FACES.map((face) => {
    const w = fn(arrowWorld(face, 0));
    const dest = FACES.find((g) => dot(NORMAL[g], fn(NORMAL[face])) === 1);
    return face + '→' + dest + ':' + orient(dest, w);
  });
  console.log('  ' + t.padEnd(3), out.join(' '));
}
