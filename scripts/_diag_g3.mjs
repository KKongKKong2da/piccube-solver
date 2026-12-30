// G3 재현: 이동 생성 배치가 stickerAngle 전수 계량에 실패하는가?
//   facelet 6 → slot 0 짝이 실제 랜덤 alg 배치에서 나오는지 확인.
import '../scripts/_logto.mjs';
import { randomMoves } from '../src/lib/cubeEngine.mjs';
import { solvedCubies, applyCubieMove, cubieStateToRender } from '../src/lib/pieceModel.mjs';
import { CORNER_FACELETS, CORNER_OF } from '../src/lib/geom3d.mjs';

let fails = 0;
const first = [];
for (let s = 0; s < 200 && fails < 5; s++) {
  const alg = randomMoves(20);
  let st = solvedCubies();
  for (const t of alg) st = applyCubieMove(st, t);
  try { cubieStateToRender(st); }
  catch (e) {
    fails++;
    first.push({ alg: alg.join(' '), err: e.message, cp: st.cp.join(','), co: st.co.join(',') });
  }
}
console.log('200종 랜덤20수: cubieStateToRender 실패', fails);
first.forEach((x) => console.log(' ', x.err, '| cp=', x.cp, 'co=', x.co, '| alg=', x.alg));

const j = CORNER_OF[6], i = CORNER_OF[0];
const m = CORNER_FACELETS[j].indexOf(6), n = CORNER_FACELETS[i].indexOf(0);
console.log('facelet6: 조각', j, 'home면 index', m, '| slot0: 자리', i, '면 index', n);
console.log('꼬임 k = (n-m) mod 3 =', ((n - m) % 3 + 3) % 3);
console.log('done');
