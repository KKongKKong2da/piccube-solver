// 엔진(applyMove)이 만드는 facelet 배열의 색 == cubejs.asString ?
//   L2 F2 R 단일 대조로 엔진 permutation과 cubejs 이동을 붙인다.
import Cube from 'cubejs';
import { applyAlg, solvedFacelets, solvedCenters, BASE_COLOR } from '../src/lib/cubeEngine.mjs';
import { colorString } from '../src/lib/solver.mjs';

const alg = 'L2 F2 R';
const st = applyAlg(solvedFacelets(), solvedCenters(), alg);
const mine = colorString(st.facelets);
const cube = new Cube().move(alg);
const theirs = cube.asString();
console.log('alg     :', alg);
console.log('facelets:', st.facelets.join(','));
console.log('mine    :', mine);
console.log('cubejs  :', theirs);
const diff = [];
for (let p = 0; p < 54; p++) if (mine[p] !== theirs[p]) diff.push(p);
console.log('diff    :', diff.join(','));

// 같은 alg를 반복 적용한 결과도 대조 (누적)
let a = { facelets: solvedFacelets(), centers: solvedCenters() };
let all = 0, bad = 0;
for (let rep = 0; rep < 200; rep++) {
  const m = colorString(a.facelets);
  const c = new Cube().move(alg).asString();
  if (m === c) all++; else bad++;
  a = applyAlg(a.facelets, a.centers, alg);
}
console.log('repeated same alg 200회 (초기 정렬부터 cumulative):', all, '/', all + bad);
