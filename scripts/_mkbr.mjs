// 브라우저 업로드 테스트용 세트: 고정 scramble 20수 상태의 큐브 사진 6장 + 정답 지도 6장
// 예상 facelets/centers를 json으로 함께 저장 → 브라우저 매칭 결과와 대조한다.
import { writeFileSync, mkdirSync } from 'node:fs';
import { applyAlg, randomMoves, solvedFacelets, solvedCenters } from '../src/lib/cubeEngine.mjs';
import { writeFaceSet } from './_mkimg.mjs';

mkdirSync('testimg', { recursive: true });

function seeded(n) { let s = n; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }
const rng = seeded(424242);
const scramble = randomMoves(20, rng);
const st = applyAlg(solvedFacelets(), solvedCenters(), scramble.join(' '));
const byFace = [];
for (let f = 0; f < 6; f++) byFace.push(st.facelets.slice(f * 9, f * 9 + 9));
const guideSolved = Array.from({ length: 6 }, (_, f) => Array.from({ length: 9 }, (_, c) => f * 9 + c));
const guidePaths = writeFaceSet('guide', guideSolved, 'br');
const cubePaths = writeFaceSet('cube', byFace, 'br');
writeFileSync('testimg/br_state.json', JSON.stringify({
  scramble: scramble.join(' '), facelets: st.facelets, centers: st.centers,
  guidePaths, cubePaths,
}, null, 2));
console.log('scramble =', scramble.join(' '));
console.log('centers  =', st.centers.join(','));
console.log('guide    =', guidePaths.join(' '));
console.log('cube     =', cubePaths.join(' '));
