// 중심 모델 확정 probe v4
//
// 표기 정합
//   engine movePermutation(perm): "칸 p ← 이동 전 칸 perm[p]" (당김).
//   중심 순열(당김): 면 i 자리에 오는 조각 = faceIndex(perm[CENTER_FACELET[i]]).
//   3D 모델도 같은 당김: "면 face 자리에 오는 조각 src"는
//     fn(NORMAL[src]) == NORMAL[face] 인 src. (fn = 세계점을 새 자리로 옮기는 회전)
//
// 90도 회전 (Rodrigues, 축 정렬 n, right-hand +90)
//   v' = (n × v) + n (n · v)
//   확인: v = n → v' = n. v ⊥ n → v' = n × v.
//
// 정의 A (후보)
//   중심 조각은 위 순열대로 자리 이동,
//   centers[면] = 그 면 정면(전개도 배치)에서 본 시계방향 그림각.
//   이동 후 면 face의 그림각 = fn(화살표 세계벡터)를 면 face 기준으로 잰 각.
//
// 검증
//   ① 중심 조각 순열 3D모델 == engine == cubejs (36종)
//   ② face turn은 자기 면 90*p, 타면 0 (S1 규칙 재현)
//   ③ 슬라이스·통째 효과 표

import Cube from 'cubejs';
import { CENTER_FACELET, FACES, movePermutation } from '../src/lib/cubeEngine.mjs';

const V = (x, y, z) => [x, y, z];
const neg = (v) => [-v[0], -v[1], -v[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// 90도 회전 (right-hand +90, 축 n 정렬 단위 벡터)
const rot90 = (n) => (v) => add(cross(n, v), V(n[0] * dot(n, v), n[1] * dot(n, v), n[2] * dot(n, v)));

const NORMAL = { U: V(0, 1, 0), D: V(0, -1, 0), F: V(0, 0, 1), B: V(0, 0, -1), R: V(1, 0, 0), L: V(-1, 0, 0) };
const UP = { U: V(0, 0, -1), D: V(0, 0, 1), F: V(0, 1, 0), B: V(0, -1, 0), R: V(0, 1, 0), L: V(0, 1, 0) };
const RIGHT = {};
for (const f of FACES) RIGHT[f] = cross(UP[f], NORMAL[f]);

// 면 정면 기준 시계 θ 화살표의 세계 벡터 (시계 = normal × v)
const arrowWorld = (face, deg) => {
  const k = (((deg % 360) + 360) % 360) / 90;
  let v = UP[face];
  for (let n = 0; n < k; n++) v = cross(NORMAL[face], v);
  return v;
};
const orient = (face, w) => {
  const deg = Math.round((Math.atan2(dot(w, RIGHT[face]), dot(w, UP[face])) * 180) / Math.PI);
  return ((deg % 360) + 360) % 360;
};

// face turn X 시계 90 (면 정면에서 본 시계) = 축 -normal_X right-hand +90
const FACE_ROT = {};
for (const f of FACES) FACE_ROT[f] = rot90(neg(NORMAL[f]));
const SLICE_ROT = { E: FACE_ROT.D, M: FACE_ROT.L, S: FACE_ROT.F };
const WHOLE_ROT = { x: FACE_ROT.R, y: FACE_ROT.U, z: FACE_ROT.F };

const parse = (t) => ({ base: t[0], power: t.length === 1 ? 1 : (t[1] === '2' ? 2 : 3) });
function moveFn(token) {
  const { base, power } = parse(token);
  let fn;
  if (FACE_ROT[base]) fn = FACE_ROT[base];
  else if (SLICE_ROT[base]) fn = SLICE_ROT[base];
  else if (WHOLE_ROT[base]) fn = WHOLE_ROT[base];
  else throw new Error('unknown token ' + token);
  return (v) => { let w = v; for (let k = 0; k < power; k++) w = fn(w); return w; };
}

const TOKENS = ['U', "U'", 'U2', 'R', "R'", 'R2', 'F', "F'", 'F2', 'D', "D'", 'D2',
  'L', "L'", 'L2', 'B', "B'", 'B2', 'E', "E'", 'E2', 'M', "M'", 'M2', 'S', "S'", 'S2',
  'x', "x'", 'x2', 'y', "y'", 'y2', 'z', "z'", 'z2'];

const centerIdx = (facelet) => CENTER_FACELET.indexOf(facelet);

// ① 중심 조각 순열 (당김 표기统一)
let all = 0, bad = 0;
const rows = [];
for (const t of TOKENS) {
  const fn = moveFn(t);
  const model = FACES.map((face) => FACES.find((s) => dot(fn(NORMAL[s]), NORMAL[face]) === 1) || '?');
  const perm = movePermutation(t);
  const engine = CENTER_FACELET.map((p) => FACES[centerIdx(perm[p])]);
  const cubejs = new Cube().move(t).center.map((i) => FACES[i]);
  const ok = model.join('') === engine.join('') && engine.join('') === cubejs.join('');
  if (ok) all++; else bad++;
  rows.push('  ' + t.padEnd(3) + (ok ? 'OK  ' : 'BAD ') +
    'model=' + model.join('') + ' engine=' + engine.join('') + ' cubejs=' + cubejs.join(''));
}
console.log('① 중심 조각 순열 model==engine==cubejs :', all, '/', all + bad);
rows.forEach((r) => console.log(r));

// ② 정의 A 효과 표
console.log('\n② 정의 A: 면 자리에 오는 조각:새 그림각');
for (const t of TOKENS) {
  const fn = moveFn(t);
  const eff = FACES.map((face) => {
    const src = FACES.find((s) => dot(fn(NORMAL[s]), NORMAL[face]) === 1);
    if (!src) return face + '<-?';
    return face + '<-' + src + ':' + orient(face, fn(arrowWorld(src, 0)));
  });
  console.log('  ' + t.padEnd(3), eff.join(' '));
}
