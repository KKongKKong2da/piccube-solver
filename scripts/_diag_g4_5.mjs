// G4 5수 충돌 사건 분석: 같은 facelets 배치인데 rots가 다른 사례를 상세 출력
import { randomMoves, FACES } from '../src/lib/cubeEngine.mjs';
import { solvedPieceStickers, applyPieceAlg, pieceState } from '../src/lib/pieceModel.mjs';

const map = new Map();
const events = [];
for (let i = 0; i < 120000 && events.length < 6; i++) {
  const alg = randomMoves(5);
  const st = pieceState(applyPieceAlg(solvedPieceStickers(), alg));
  const key = st.facelets.join(',');
  const r = st.rots.join(',');
  const prev = map.get(key);
  if (prev !== undefined && prev.r !== r) {
    events.push({ alg1: prev.alg, alg2: alg, facelets: key, r1: prev.r, r2: r });
  } else if (prev === undefined) map.set(key, { r, alg: alg.join(' ') });
}
for (const e of events) {
  console.log('ALG1', e.alg1);
  console.log('ALG2', e.alg2.join(' '));
  const f = e.facelets.split(',').map(Number);
  const r1 = e.r1.split(',').map(Number);
  const r2 = e.r2.split(',').map(Number);
  const diffs = [];
  for (let p = 0; p < 54; p++) if (r1[p] !== r2[p]) diffs.push(p + '(piece' + f[p] + ') ' + r1[p] + '/' + r2[p]);
  console.log('rots diff at', diffs.length, 'cells:', diffs.slice(0, 12).join(' | '));
}
console.log('events', events.length);
