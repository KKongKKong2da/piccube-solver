// throw 원인 정밀 규명: cubie 배치 (j,i,k)는 회전 1개 존재(_out/cubierot.txt)인데
// stickerAngle(q,p)가 왜 throw하는가. (q=home facelet, p=자리 facelet) 짝 단위 재현.
import '../scripts/_logto.mjs';
import { randomMoves } from '../src/lib/cubeEngine.mjs';
import { FACE_NORMAL, faceletCoord,
  CORNER_FACELETS, EDGE_FACELETS, CORNER_OF, EDGE_OF, KIND_OF, FACES } from '../src/lib/geom3d.mjs';
import { solvedCubies, applyCubieMove, stickerAngle, ROT24 } from '../src/lib/pieceModel.mjs';

const applyMat = (M, v) => [
  M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2],
  M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2],
  M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2],
];

function findC(q, p) {
  const kind = KIND_OF[p];
  const tab = kind === 1 ? CORNER_FACELETS : EDGE_FACELETS;
  const i = kind === 1 ? CORNER_OF[p] : EDGE_OF[p];
  const j = kind === 1 ? CORNER_OF[q] : EDGE_OF[q];
  const n = tab[i].indexOf(p);
  const m = tab[j].indexOf(q);
  const sides = kind === 1 ? 3 : 2;
  const k = (((n - m) % sides) + sides) % sides;
  const posHome = faceletCoord(tab[j][0]);
  const posSlot = faceletCoord(tab[i][0]);
  const res = [];
  for (const M of ROT24) {
    const pp = applyMat(M, posHome);
    if (pp[0] !== posSlot[0] || pp[1] !== posSlot[1] || pp[2] !== posSlot[2]) continue;
    let ok = true;
    for (let mm = 0; mm < sides; mm++) {
      const homeF = FACES[Math.floor(tab[j][mm] / 9)];
      const slotF = FACES[Math.floor(tab[i][(mm + k) % sides] / 9)];
      const v = applyMat(M, FACE_NORMAL[homeF]);
      const sF = FACE_NORMAL[slotF];
      if (v[0] !== sF[0] || v[1] !== sF[1] || v[2] !== sF[2]) { ok = false; break; }
    }
    if (ok) res.push(M);
  }
  return { count: res.length, k, n, m, j, i };
}

let n = 0, throwN = 0, findFail = 0, findMulti = 0;
let findOkAngThrow = 0;
const samples = [];
for (let s = 0; s < 400; s++) {
  const alg = randomMoves(20);
  let st = solvedCubies();
  for (const t of alg) st = applyCubieMove(st, t);
  const facelets = (() => {
    const f = new Array(54).fill(-1);
    for (let i = 0; i < 8; i++) for (let x = 0; x < 3; x++) {
      const m = (((x - st.co[i]) % 3) + 3) % 3;
      f[CORNER_FACELETS[i][x]] = CORNER_FACELETS[st.cp[i]][m];
    }
    for (let i = 0; i < 12; i++) for (let x = 0; x < 2; x++) {
      const m = (((x - st.eo[i]) % 2) + 2) % 2;
      f[EDGE_FACELETS[i][x]] = EDGE_FACELETS[st.ep[i]][m];
    }
    for (let i = 0; i < 6; i++) f[[4, 13, 22, 31, 40, 49][i]] = [4, 13, 22, 31, 40, 49][st.center[i]];
    return f;
  })();
  for (let p = 0; p < 54; p++) {
    if (KIND_OF[p] === 0) continue;
    const q = facelets[p];
    n++;
    const info = findC(q, p);
    let angOk = true;
    try { stickerAngle(q, p); } catch (e) { angOk = false; }
    if (info.count === 0) {
      findFail++;
      if (samples.length < 10) samples.push('FINDFAIL q=' + q + ' p=' + p + ' j=' + info.j + ' i=' + info.i + ' k=' + info.k + ' n=' + info.n + ' m=' + info.m + ' angOk=' + angOk);
    } else if (info.count > 1) {
      findMulti++;
      if (samples.length < 10) samples.push('MULTI q=' + q + ' p=' + p + ' count=' + info.count);
    }
    if (!angOk) {
      throwN++;
      if (info.count === 1) findOkAngThrow++;
    }
  }
}
console.log('(q,p) 짝', n, '| findC 실패', findFail, '| findC 다중', findMulti, '| stickerAngle throw', throwN, '| 중 findC=1 인데 throw', findOkAngThrow);
samples.forEach((x) => console.log(' ', x));
console.log('done');
