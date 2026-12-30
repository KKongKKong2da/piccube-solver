// 왜 38→2가 배치로 나오는가: 스티커 엔진이 만든 facelets에서
//   slot 2 = facelet 38이면 38의 normal은 +y(U)여야 한다.
//   그 상태를 만들어 준 경로를 추적하고, normal/pos를 찍는다.
import './_logto.mjs';
import { randomMoves, FACES } from '../src/lib/cubeEngine.mjs';
import { solvedPieceStickers, applyPieceMove, pieceState, faceletSlotOf } from '../src/lib/pieceModel.mjs';

for (let i = 0; i < 200; i++) {
  const alg = randomMoves(20);
  let st = solvedPieceStickers();
  let firstBad = -1, stepAt = -1, snapshot = null;
  for (let k = 0; k < alg.length; k++) {
    st = applyPieceMove(st, alg[k]);
    const s = st[38];
    const face = FACES.find((g) => {
      const n = s.normal;
      const N = { U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1], D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1] }[g];
      return n[0] === N[0] && n[1] === N[1] && n[2] === N[2];
    });
    if (face !== 'L') { firstBad = k; stepAt = k; snapshot = { pos: s.pos.join(','), normal: s.normal.join(','), face, token: alg[k] }; break; }
  }
  if (firstBad >= 0) {
    console.log('alg', alg.join(' '));
    console.log('  첫 이탈 step', stepAt, '이동', snapshot.token, '→ 면', snapshot.face, 'pos', snapshot.pos, 'normal', snapshot.normal);
    const ps = pieceState(st);
    console.log('  38 위치 slot =', faceletSlotOf(st[38]));
    break;
  }
}
