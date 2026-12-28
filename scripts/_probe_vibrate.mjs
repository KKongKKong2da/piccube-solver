// 진동 원인 정밀 측정: 색상 해(중심 고정)가 남기는 잔여의 구조
//
// 관측: 어떤 난상태는 ①색상해→②fixAlg 루프가 두 잔여 벡터 사이에서 진동한다.
//   trail 예: 180,0,180,0,0,0 → 180,0,180,180,0,180 → 180,180,180,0,180,0
//            → 0,180,0,0,180,0 → 180,180,180,0,180,0 → 0,180,0,0,180,0 → ...
//
// 측정할 것
//   M1: 난상태 s에 색H(중심 고정 솔버) 적용 → (정위치, 잔여 R).
//       색H의 실제 효과(정위치 도달, 128순열)와 색H128(중심 인식) 효과의 잔여를 비교한다.
//   M2: 색H 적용 후 잔여 R의 각 합 짝수 여부, 90/270 성분이 있는가.
//   M3: 잔여 R에서 색H128를 적용하면 잔여 0이 되는가 (색H128이 정답 복원인가).
//   M4: 100종 통계 — 잔여가 전부 90/270 성분 0(180만)인가.

import {
  applyAlg, randomMoves, solvedFacelets, solvedCenters, isSolved,
} from '../src/lib/cubeEngine.mjs';
import { toCube, solve, initSolver } from '../src/lib/solver.mjs';

initSolver();
const norm = (x) => ((x % 360) + 360) % 360;
const keyOf = (c) => c.map(norm).join(',');
const inv = (l) => l.map((t) => (t.length === 1 ? t + "'" : t[1] === '2' ? t : t[0])).reverse();

const stats = { n: 0, all180Only: 0, has90: 0, h128Zero: 0, hZero: 0, sum: 0 };

for (let i = 0; i < 100; i++) {
  const sc = randomMoves(20);
  const s = applyAlg(solvedFacelets(), solvedCenters(), sc.join(' '));
  const cube = toCube(s.facelets, s.centers);

  // 색H128: 중심 인식 솔버 (min2phase가 실제로 본 상태)
  const h128 = String(cube.solve()).trim().split(/\s+/).filter(Boolean);
  const a128 = applyAlg(s.facelets, s.centers, h128.join(' '));

  // 색H: 중심 고정 후 솔버 (S2 구현 방식)
  const c2 = toCube(s.facelets, s.centers);
  for (let k = 0; k < 6; k++) c2.center[k] = k;
  const h = String(c2.solve()).trim().split(/\s+/).filter(Boolean);
  const aH = applyAlg(s.facelets, s.centers, h.join(' '));

  const kH = keyOf(aH.centers);
  const k128 = keyOf(a128.centers);

  stats.n++;
  const parts = kH.split(',').map(Number);
  if (parts.every((x) => x === 0 || x === 180)) stats.all180Only++;
  if (parts.some((x) => x === 90 || x === 270)) stats.has90++;
  if (k128 === '0,0,0,0,0,0') stats.h128Zero++;
  if (kH === '0,0,0,0,0,0') stats.hZero++;
  stats.sum += parts.reduce((a, x) => a + x / 90, 0);

  if (i < 6) {
    console.log('scramble', sc.join(' '));
    console.log('  색H 잔여 =', kH, ' 정위치여부=', aH.facelets.every((v, k) => v === k));
    console.log('  색H128 잔여 =', k128, ' 완전풀림=', isSolved(a128.facelets, a128.centers));
  }
}

console.log('\n=== 100종 통계 ===');
console.log(' 색H 잔여가 180만(90/270 없음):', stats.all180Only, '/', stats.n);
console.log(' 색H 잔여에 90/270 성분 존재  :', stats.has90, '/', stats.n);
console.log(' 색H 잔여 0                   :', stats.hZero, '/', stats.n);
console.log(' 색H128 잔여 0 (완전 풀림)   :', stats.h128Zero, '/', stats.n);
console.log(' 잔여 각 합 평균(90 단위)    :', (stats.sum / stats.n).toFixed(2));
