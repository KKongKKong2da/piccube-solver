// 색 정렬 유지 판정 점검: 완전정위치+중심섞임 상태에 face turn 18종 적용 결과
import { applyAlg, randomMoves, solvedFacelets, solvedCenters, FACES } from '../src/lib/cubeEngine.mjs';
import { solve, initSolver } from '../src/lib/solver.mjs';

initSolver();
const TOKENS = FACES.flatMap((f) => [f, f + "'", f + '2']);
const strict = (fl) => fl.every((v, i) => v === i);
const inColor = (fl) => fl.every((v, i) => Math.floor(v / 9) === Math.floor(i / 9));
const centerKey = (c) => c.map((x) => ((x % 360) + 360) % 360).join(',');

// 잔여 1종 확보
let r = null;
for (let i = 0; i < 60 && !r; i++) {
  const sc = randomMoves(20);
  const st = applyAlg(solvedFacelets(), solvedCenters(), sc.join(' '));
  const sol = solve(st.facelets, st.centers);
  const after = applyAlg(st.facelets, st.centers, sol.join(' '));
  if (strict(after.facelets) && centerKey(after.centers) !== '0,0,0,0,0,0') {
    r = { fl: after.facelets.slice(), c: after.centers.slice() };
  }
}
console.log('잔여 ck=', centerKey(r.c));

for (const t of TOKENS) {
  const n = applyAlg(r.fl, r.c, t);
  const moved = n.facelets.map((v, i) => (v === i ? 0 : 1)).reduce((a, b) => a + b, 0);
  console.log(' ', t.padEnd(3), 'inColor=' + inColor(n.facelets), 'strict=' + strict(n.facelets),
    '변화칸=' + moved, 'centers=' + centerKey(n.centers));
}
