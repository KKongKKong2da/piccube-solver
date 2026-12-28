// 중심각 두 모델의 옳음을 가려내는 실측
//
// 상태값 centers[면]의 정의 (PLAN A3, 도안 ㄴ 중심 화살표)
//   "그 면 정면을 전개도 정면으로 바라볼 때, 중심 그림 화살표가 시계 몇 도 돌았나"
//   = 사용자가 눈으로 보는 각. 물리적 스티커 방향을 그 면 축계로 재측정한 값.
//
// 후보 1 (centerRot): 스티커 up 벡터를 3D로 추적 → 면 정면 기준으로 재측정.
// 후보 2 (엔진 단순합산): 면 A 자리의 각을 면 B 자리로 복사 + 이동 delta 합산.
//
// 판별 실험
//   (a) M 이동: U 스티커가 F 자리로 간다.
//       도안 ㄴ에서 U 중심 화살표는 정방향(↑, 각 0).
//       큐브를 M(=x축, L 방향)으로 돌리면 U 중심 스티커는 F 자리로 가고
//       스티커의 화살표는 함께 x축으로 돕니다.
//       사용자가 F 면을 정면(전개도 중심)으로 놓고 보면 화살표가 몇 도인가?
//       → 3D로 계산한 값(정답)과 두 모델값을 비교한다.
//   (b) 왕복: 정답 모델은 역순 이동으로 반드시 원상복귀한다 (이미 확인).
//       단순합산도 왕복은 성립한다 → 왕복은 판별력 없음.
//   (c) 결정적 판별: "같은 큐브 상태를 face turn만으로 푼 뒤 남은 중심 각"
//       = 후처리 문제의 답. 사용자의 눈(화살표)과 일치해야 하므로
//       3D 기하 정의를 기준으로 삼는다.
import { solvedCenterVecs, applyCenterMove, centersToAngles, FACES } from '../src/lib/centerRot.mjs';

const NORMAL = { U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1], D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1] };
const UP = { U: [0, 0, -1], R: [0, 1, 0], F: [0, 1, 0], D: [0, 0, 1], L: [0, 1, 0], B: [0, -1, 0] };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const RIGHT = {};
for (const f of FACES) RIGHT[f] = cross(UP[f], NORMAL[f]);

// 정의를 3D로 직접 계산 (제3의 참조 모델):
//   푼 상태에서 면 src 중심 화살표 = UP[src] (시계 0).
//   alg를 "세계점 회전"으로 적용해 화살표 벡터를 옮기고,
//   도착한 면의 정면 축계로 시계각을 잰다.
//   세계점 회전은 각 이동의 3D 회전 합성.
const rot90 = (v, axis, dir) => {
  const c = cross(axis, v);
  const a = dot(axis, v);
  return [dir * c[0] + axis[0] * a, dir * c[1] + axis[1] * a, dir * c[2] + axis[2] * a];
};
const AXIS = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
const TOKEN_AXIS = {
  U: ['y', -1], R: ['x', -1], F: ['z', -1], D: ['y', 1], L: ['x', 1], B: ['z', 1],
  x: ['x', -1], y: ['y', -1], z: ['z', -1],
  E: ['y', 1], M: ['x', -1], S: ['z', 1],
};
const SLICE = { E: 'y', M: 'x', S: 'z' };

// 스티커 원면 추적 + 자리 추적으로 3D 정의를 직접 계산
function refModel(seq) {
  // 각 스티커의 현재 자리와 화살표 벡터
  let st = FACES.map((f) => ({ origin: f, slot: f, up: UP[f].slice() }));
  for (const t of seq) {
    const base = t[0];
    const mult = t.length === 1 ? 1 : (t[1] === '2' ? 2 : 3);
    const [ax, dir] = TOKEN_AXIS[base];
    const axis = AXIS[ax];
    const axisFace = SLICE[base] ? { y: ['U', 'D'], x: ['R', 'L'], z: ['F', 'B'] }[SLICE[base]] : null;
    const out = [];
    for (const s of st) {
      let up = s.up.slice();
      const affected =
        (FACES.includes(base) && s.origin === base) ||
        (axisFace && !axisFace.includes(s.origin)) ||
        (!axisFace && !FACES.includes(base));
      if (affected) for (let k = 0; k < mult; k++) up = rot90(up, axis, dir);
      out.push({ origin: s.origin, slot: s.slot, up });
    }
    // 자리 순환: 스티커 원면 s.origin의 현재 자리 s.slot을 cubejs center 순열대로 이동
    //   cubejs center 순열 = "면 i 자리에 오는 조각(정렬 기준)".
    //   일반화: 이동이 스티커를 면 X 자리 → 면 Y 자리로 보냄.
    //   정렬 상태 기준 destOf(원면) = 도착 자리. 현재 자리는 임의이므로
    //   "지금 그 스티커가 있는 자리 s.slot"을 기준으로 같은 순환을 적용한다:
    //   이동을 만드는 층(회전축)에 대해 자리 s.slot이 어디로 가는가를 축 회전으로 계산.
    const slotNext = (slot) => {
      let v = NORMAL[slot];
      for (let k = 0; k < mult; k++) v = rot90(v, axis, dir);
      return FACES.find((g) => dot(NORMAL[g], v) === 1);
    };
    // 슬라이스는 축 정면 자리(층 밖) 무관
    const moveSlot = (slot) => {
      if (axisFace && axisFace.includes(slot)) return slot;
      if (FACES.includes(base) && slot !== base) return slot; // face turn: 자기 자리만 이동
      return slotNext(slot);
    };
    st = out.map((s) => ({ origin: s.origin, slot: moveSlot(s.slot), up: s.up }));
  }
  // 면 자리별 시계각
  const at = {};
  for (const s of st) at[s.slot] = s;
  return FACES.map((face) => {
    const s = at[face];
    const deg = Math.round((Math.atan2(dot(s.up, RIGHT[face]), dot(s.up, UP[face])) * 180) / Math.PI);
    return ((deg % 360) + 360) % 360;
  });
}

const centerRotModel = (seq) => {
  let v = solvedCenterVecs();
  for (const t of seq) v = applyCenterMove(v, t);
  return centersToAngles(v);
};

const cases = [['M'], ["M'"], ['M2'], ['E'], ['S'], ['M', 'M'], ['M', "M'"],
  ['M', 'E'], ['M', 'E', "M'"], ['U'], ['U', 'M'], ['E', 'M', 'S'],
  ['M', 'U', "M'", "U'"], ['E', 'E'], ['S', 'S', 'S']];

console.log('면자리별 그림각: [3D 참조] vs [centerRot 모델]');
let same = 0, diff = 0;
for (const seq of cases) {
  const a = refModel(seq);
  const b = centerRotModel(seq);
  const ok = a.join(',') === b.join(',');
  if (ok) same++; else diff++;
  console.log('  ' + (ok ? 'OK  ' : 'DIFF') + '  ' + seq.join(' ').padEnd(12) +
    ' ref=' + a.join(',') + (ok ? '' : ' rot=' + b.join(',')));
}
console.log('centerRot == 3D 참조 :', same, '/', same + diff);
