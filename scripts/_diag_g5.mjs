// G5 상세: face turn 자기면 9칸의 facelets·rots 실측
import { FACES } from '../src/lib/cubeEngine.mjs';
import { solvedPieceStickers, applyPieceMove, pieceState } from '../src/lib/pieceModel.mjs';

for (const f of FACES) {
  for (const [p, t] of [[1, f], [2, f + '2'], [3, f + "'"]]) {
    const st = applyPieceMove(solvedPieceStickers(), t);
    const { facelets, rots } = pieceState(st);
    const fi = FACES.indexOf(f);
    const got = [], rr = [];
    for (let c = 0; c < 9; c++) { got.push(facelets[fi * 9 + c]); rr.push(rots[fi * 9 + c]); }
    console.log(t, 'facelets=', got.join(','), 'rots=', rr.join(','));
  }
}
