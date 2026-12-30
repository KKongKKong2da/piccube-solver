// G3 전량 실패 원인: alg+역순 후 (facelets, rots) 상태 측정.
//   항등 배치인데 rots가 0이 아닌 칸이 있는가? 있으면 중심칸(capRot)인가 조각칸인가?
import '../scripts/_logto.mjs';
import { randomMoves, inverseTokens, movePermutation } from '../src/lib/cubeEngine.mjs';
import { solvedCubies, applyCubieMove, cubieStateToRender } from '../src/lib/pieceModel.mjs';

const CENTER = [4, 13, 22, 31, 40, 49];

for (let s = 0; s < 3; s++) {
  const alg = randomMoves(20);
  let st = solvedCubies();
  for (const t of [...alg, ...inverseTokens(alg)]) st = applyCubieMove(st, t);
  const { facelets, rots } = cubieStateToRender(st);
  const ident = facelets.every((v, k) => v === k);
  const badRots = [];
  for (let p = 0; p < 54; p++) if (rots[p] !== 0) badRots.push(p + '=' + rots[p]);
  console.log('시드', s, '| facelets 항등:', ident, '| cp/co/ep/eo/center/capRot:',
    st.cp.join(','), '/', st.co.join(','), '/', st.ep.join(','), '/', st.eo.join(','), '/',
    st.center.join(','), '/', st.capRot.join(','));
  console.log('  rots nonzero:', badRots.length ? badRots.join(' ') : '없음');
  // cubie perm 항등 여부
  console.log('  co합:', st.co.reduce((a, b) => a + b, 0), 'eo합:', st.eo.reduce((a, b) => a + b, 0));
}

// 항등 배치에서 rots 전수 (cubieStateToRender 항등 입력)
const ident = solvedCubies();
const r0 = cubieStateToRender(ident);
console.log('항등 cubie → facelets 항등:', r0.facelets.every((v, k) => v === k),
  'rots nonzero:', r0.rots.map((a, p) => (a === 0 ? null : p + '=' + a)).filter(Boolean).join(' '));
console.log('done');
