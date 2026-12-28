// 색 규칙 실측: colorString(facelets) == new Cube().move(alg).asString()
// (center 정렬 상태, 즉 face turn만으로 만든 상태)
import Cube from 'cubejs';
import { applyAlg, randomMoves, solvedFacelets, solvedCenters } from '../src/lib/cubeEngine.mjs';
import { colorString } from '../src/lib/solver.mjs';

let ok = 0, bad = 0;
const samples = [];
for (let i = 0; i < 3000; i++) {
  const alg = randomMoves(1 + Math.floor(Math.random() * 30)).join(' ');
  const st = applyAlg(solvedFacelets(), solvedCenters(), alg);
  const mine = colorString(st.facelets);
  const theirs = new Cube().move(alg).asString();
  if (mine === theirs) ok++;
  else {
    bad++;
    if (samples.length < 3) samples.push({ alg, mine, theirs });
  }
}
console.log('colorString == cubejs.asString :', ok, '/', ok + bad);
for (const s of samples) {
  console.log('alg   :', s.alg);
  console.log('mine  :', s.mine);
  console.log('cubejs:', s.theirs);
  const diff = [];
  for (let p = 0; p < 54; p++) if (s.mine[p] !== s.theirs[p]) diff.push(p);
  console.log('diff  :', diff.join(','));
}
console.log(bad === 0 ? 'COLOR RULE: PASS' : 'COLOR RULE: FAIL');
process.exit(bad === 0 ? 0 : 1);
