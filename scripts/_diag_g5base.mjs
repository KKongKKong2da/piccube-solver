// G5 기준 실측: face turn 18종에서 자기 면 칸 p에 온 home 스티커 q의
// C(q,p) 단독 면내 각(a)과 사진각 기준(90*이동수 p)의 차이를 면별로 측정.
//   차이 d가 면별 상수인가? (상수면 Fp = 시계 d 보정으로 G5 만족 가능)
import '../scripts/_logto.mjs';
import { FACES, movePermutation } from '../src/lib/cubeEngine.mjs';
import { FACE_NORMAL, FACE_UP_ANGLE, cross, faceAngle, faceletCoord,
  CORNER_FACELETS, EDGE_FACELETS, CORNER_OF, EDGE_OF, KIND_OF } from '../src/lib/geom3d.mjs';
import { ROT24 } from '../src/lib/pieceModel.mjs';

const mulRot = (A, B) => [
  [A[0][0] * B[0][0] + A[0][1] * B[1][0] + A[0][2] * B[2][0],
   A[0][0] * B[0][1] + A[0][1] * B[1][1] + A[0][2] * B[2][1],
   A[0][0] * B[0][2] + A[0][1] * B[1][2] + A[0][2] * B[2][2]],
  [A[1][0] * B[0][0] + A[1][1] * B[1][0] + A[1][2] * B[2][0],
   A[1][0] * B[0][1] + A[1][1] * B[1][1] + A[1][2] * B[2][1],
   A[1][0] * B[0][2] + A[1][1] * B[1][2] + A[1][2] * B[2][2]],
  [A[2][0] * B[0][0] + A[2][1] * B[1][0] + A[2][2] * B[2][0],
   A[2][0] * B[0][1] + A[2][1] * B[1][1] + A[2][2] * B[2][1],
   A[2][0] * B[0][2] + A[2][1] * B[1][2] + A[2][2] * B[2][2]],
];
const applyMat = (M, v) => [
  M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2],
  M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2],
  M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2],
];

function cOf(q, p) {
  const kind = KIND_OF[p];
  if (kind === 0) return null;
  const tab = kind === 1 ? CORNER_FACELETS : EDGE_FACELETS;
  const i = kind === 1 ? CORNER_OF[p] : EDGE_OF[p];
  const j = kind === 1 ? CORNER_OF[q] : EDGE_OF[q];
  const n = tab[i].indexOf(p);
  const m = tab[j].indexOf(q);
  const sides = kind === 1 ? 3 : 2;
  const k = (((n - m) % sides) + sides) % sides;
  const posHome = faceletCoord(tab[j][0]);
  const posSlot = faceletCoord(tab[i][0]);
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
    if (ok) return M;
  }
  return null;
}

for (const [t, p] of FACES.flatMap((f) => [[f, 1], [f + '2', 2], [f + "'", 3]])) {
  const perm = movePermutation(t);
  const fi = FACES.indexOf(t[0]);
  const out = [];
  for (let c = 0; c < 9; c++) {
    const pp = fi * 9 + c;
    if (KIND_OF[pp] === 0) continue;
    const q = perm[pp];
    const C = cOf(q, pp);
    if (!C) { out.push(c + ':NO-C'); continue; }
    const upQ = FACE_UP_ANGLE[FACES[Math.floor(q / 9)]];
    const a = faceAngle(fi, applyMat(C, upQ));
    const want = (90 * p) % 360;
    out.push('c' + c + ' q' + q + ' a=' + a + ' d=' + (((want - a) % 360) + 360) % 360);
  }
  console.log(t, out.join(' | '));
}

// 항등 짝(q=p)의 각도 분포
const ident = [];
for (let p = 0; p < 54; p++) {
  if (KIND_OF[p] === 0) continue;
  const C = cOf(p, p);
  const a = faceAngle(Math.floor(p / 9), applyMat(C, FACE_UP_ANGLE[FACES[Math.floor(p / 9)]]));
  ident.push(p + ':' + a);
}
console.log('항등 짝 각:', ident.join(' '));
console.log('done');
