// 랜덤 난상태 잔여 중심각이 테이블(512종) 키에 존재하는가 (S3-2 전제 측정)
import { applyAlg, randomMoves, solvedFacelets, solvedCenters, isSolved } from '../src/lib/cubeEngine.mjs';
import { solve, initSolver } from '../src/lib/solver.mjs';
import { lookupRestore, centerKey, tableSize } from '../src/lib/postProcess.mjs';

initSolver();
console.log('테이블 키 수:', tableSize());

let n = 0, inside = 0, outside = 0;
const outKeys = new Map();
for (let i = 0; i < 120; i++) {
  const sc = randomMoves(20);
  const s = applyAlg(solvedFacelets(), solvedCenters(), sc.join(' '));
  const colour = solve(s.facelets, s.centers);
  const made = applyAlg(s.facelets, s.centers, colour.join(' '));
  if (!made.facelets.every((v, k) => v === k)) continue;
  n++;
  const k = centerKey(made.centers);
  if (lookupRestore(made.centers)) inside++;
  else {
    outside++;
    outKeys.set(k, (outKeys.get(k) || 0) + 1);
  }
}
console.log('잔여 상태', n, '종 중 테이블 내:', inside, ' 밖:', outside);
console.log('밖 키 샘플:', [...outKeys.keys()].slice(0, 10).join(' | '));
