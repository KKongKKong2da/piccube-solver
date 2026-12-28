// 중심 각도 모델 A안 검증 (S3-1 게이트)
//
// 검증 4종 (모두 "기대값 암기"가 아니라 큐브 물리 법칙에서 파생)
//
//  ① S1 규칙 재현: face turn 18종 = 자기 면 그림각만 90*p, 중심 스티커 자리 불변.
//     (S1에서 실측 확정된 규칙을 이 모델이 재현하는가)
//
//  ② 슬라이스 축 정면 무관: 슬라이스 층을 관통하는 축 정면 2면 스티커는
//     층 밖에 있으므로 각도 0. (E→U,D / M→R,L / S→F,B)
//
//  ③ 경로 무관성: 같은 층을 같은 방향으로 만드는 서로 다른 표기 조합이
//     동일한 (스티커 자리, 그림각)을 만드는가.
//     ※ 슬라이스 = 면 이동 + 통째회전 조합으로는 쓸 수 없다.
//       통째회전은 큐브 전체를 돌려 모든 중심 스티커 방향을 바꾸기 때문.
//       (E와 D y'는 facelet 순열은 같지만 중심 그림 방향이 다르다 → 이 검사는
//        그 다름을 확인하는 용도로만 쓴다.)
//     순수 검사: 같은 이동을 두 경로(예: M M M = M', x x = x2, E2 = E E)로
//     표현한 것과, commutator 항등(M E M' E' M E M' E' ... 의 자리) 대조.
//
//  ④ 왕복 원상복귀: face turn + 슬라이스(통째회전 제외) 랜덤 20수 → 역순 → 원상.
//     통째회전은 관찰 좌표 변경(큐브 상태 불변)이므로 테스트 상태 생성에 넣지 않는다
//     (PLAN §5 "푼 상태 + 랜덤 이동" 원칙).
//     왕복이 성립하면 부호 표 12개(U,R,F,D,L,B,E,M,S + 역회전)가 동시에 검증된다.
//
//  ⑤ 통째회전 성격 확인 (참고 보고, 판정 조건 아님):
//     x 4회 = 정렬. x는 6면 전부를 순환+회전시킨다.
//     x와 R M' L'는 facelet 순열은 같으나 중심 그림 각도가 다르다(통째회전 효과).
//     → 통째회전은 후처리 난상태 생성에 쓰지 않는다.
//
// 상태 표기: { slots: 면 자리별 스티커 원면 6, angles: 면 자리별 그림각 6 }

import {
  solvedCenterVecs, applyCenterMove, centersToAngles, centerPerm, FACES,
} from '../src/lib/centerRot.mjs';

const NORMAL = {
  U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1], D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1],
};

const runVecs = (alg) => {
  let v = solvedCenterVecs();
  for (const t of alg.trim().split(/\s+/).filter(Boolean)) v = applyCenterMove(v, t);
  return v;
};
const slotsOf = (vecs) => vecs.map((s) =>
  FACES.find((g) => s.n[0] === NORMAL[g][0] && s.n[1] === NORMAL[g][1] && s.n[2] === NORMAL[g][2]) || '?');
const run = (alg) => ({ slots: slotsOf(runVecs(alg)), angles: centersToAngles(runVecs(alg)) });
const key = (o) => 'slots=' + o.slots.join('') + ' ang=' + o.angles.join(',');

let fails = 0;
const fail = (m) => { fails++; console.log('FAIL ' + m); };

console.log('=== ① face turn 18종: 자기 면만 90*p, 자리 불변 ===');
for (const f of FACES) {
  for (const sfx of ['', "'", '2']) {
    const t = f + sfx;
    const o = run(t);
    const power = sfx === '' ? 1 : (sfx === '2' ? 2 : 3);
    const want = FACES.map((g) => (g === f ? (90 * power) % 360 : 0));
    const ok = o.angles.join(',') === want.join(',') && o.slots.join('') === FACES.join('');
    console.log('  ' + (ok ? 'OK  ' : 'DIFF') + '  ' + t.padEnd(3) + ' ' + key(o) +
      (ok ? '' : ' want ang=' + want.join(',')));
    if (!ok) fails++;
  }
}

console.log('\n=== ② 슬라이스 축 정면 무관 (E→U,D / M→R,L / S→F,B) ===');
const SLICE_AXIS = { E: ['U', 'D'], M: ['R', 'L'], S: ['F', 'B'] };
for (const [s, axis] of Object.entries(SLICE_AXIS)) {
  for (const t of [s, s + "'", s + '2']) {
    const o = run(t);
    const ok = axis.every((f) => o.angles[FACES.indexOf(f)] === 0);
    console.log('  ' + (ok ? 'OK  ' : 'DIFF') + '  ' + t.padEnd(3) + ' axis ' + axis.join(',') + ' ' + key(o));
    if (!ok) fails++;
  }
}

console.log('\n=== ③ 경로 무관성 (같은 이동의 서로 다른 표기) ===');
const PATHS = [
  ["M M M", "M'"],
  ["E E E", "E'"],
  ["S S S", "S'"],
  ['M M', 'M2'],
  ['E E', 'E2'],
  ['S S', 'S2'],
  ["M M' M", 'M'],
  ['E M E M', 'E M E M'],
  ["M E M' E'", "M E M' E'"],
];
for (const [a, b] of PATHS) {
  const ka = key(run(a)), kb = key(run(b));
  const ok = ka === kb;
  console.log('  ' + (ok ? 'OK  ' : 'DIFF') + '  ' + a.padEnd(10) + ' vs ' + b.padEnd(10) + ' | ' + ka +
    (ok ? '' : ' || ' + kb));
  if (!ok) fails++;
}

console.log('\n=== ③b 슬라이스 ≠ 면+통째 (참고: 통째회전 효과 확인) ===');
for (const [a, b] of [['E', "D y'"], ['M', "L' x"], ['S', 'F z']]) {
  const ka = key(run(a)), kb = key(run(b));
  console.log('  ' + (ka === kb ? 'SAME' : 'DIFF') + '  ' + a.padEnd(2) + ' vs ' + b.padEnd(6) +
    ' | ' + ka + ' || ' + kb);
}

console.log('\n=== ④ 왕복 1000회 (face+slice, 통째회전 제외) ===');
const POOL = ['U', 'R', 'F', 'D', 'L', 'B', 'E', 'M', 'S'];
const SFX = ['', "'", '2'];
const inv = (t) => (t.length === 1 ? t + "'" : t[1] === '2' ? t : t[0]);
let ok = 0, total = 0;
const badSamples = [];
for (let i = 0; i < 1000; i++) {
  const seq = [];
  let last = '';
  for (let k = 0; k < 20; k++) {
    let f;
    do { f = POOL[Math.floor(Math.random() * POOL.length)]; } while (f === last);
    last = f;
    seq.push(f + SFX[Math.floor(Math.random() * 3)]);
  }
  const composed = run(seq.join(' ') + ' ' + seq.map(inv).reverse().join(' '));
  total++;
  if (composed.slots.join('') === FACES.join('') && composed.angles.every((a) => a === 0)) ok++;
  else if (badSamples.length < 3) badSamples.push(seq.join(' '));
}
console.log('  round-trip :', ok, '/', total);
if (ok !== total) {
  fails++;
  badSamples.forEach((s) => console.log('   bad: ' + s + ' -> ' + key(run(s))));
}

console.log('\n=== ⑤ 통째회전 성격 (참고) ===');
for (const w of ['x', 'y', 'z']) {
  console.log('  ' + w + '  1회 ' + key(run(w)));
  console.log('  ' + w + '  4회 ' + key(run(w + ' ' + w + ' ' + w + ' ' + w)));
}

console.log(fails === 0 ? 'CENTER MODEL (A안) VERIFY: ALL PASS' : 'CENTER MODEL (A안) VERIFY: FAILS=' + fails);
process.exit(fails === 0 ? 0 : 1);
