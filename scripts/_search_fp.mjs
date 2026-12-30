// 전개도 면내 보정 Fp (면별 시계 0/90/180/270) 확정 탐색.
//   사진각(q→p) = faceAngle(면p, FACE90[면p][Fp] ∘ C(q,p) ∘ up_q)
//   C(q,p): home cubie pos→자리 pos + 면 m→(m+k) 만족 회전 (24종 중 유일,
//           _out/throw2.txt: 19200짝 전부 유일 성공)
//   기준 (G5 face turn 자기면 18종): 면 t를 p수 돌리면 자기면 칸 c의 home 스티커 q는
//           사진각 90*p. → 면별 4종 × 6면 = 4^6 = 4096종 전수 탐색.
//   2차 기준: 항등(q=p) → 0도. 왕복(alg+역순 → 항등 배치) 정합.
import '../scripts/_logto.mjs';
import { FACES, movePermutation, randomMoves, inverseTokens } from '../src/lib/cubeEngine.mjs';
import { FACE_NORMAL, FACE_UP_ANGLE, cross, faceAngle, faceletCoord,
  CORNER_FACELETS, EDGE_FACELETS, CENTER_FACELET, CORNER_OF, EDGE_OF, KIND_OF } from '../src/lib/geom3d.mjs';
import { ROT24 } from '../src/lib/pieceModel.mjs';

const ID3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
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

function faceClock90Mat(fi) {
  const n = FACE_NORMAL[FACES[fi]];
  const ref = FACE_UP_ANGLE[FACES[fi]];
  const right = cross(ref, n);
  const negRef = [-ref[0], -ref[1], -ref[2]];
  const B = [ref, right, n];
  const C = [right, negRef, n];
  const Bt = [
    [B[0][0], B[1][0], B[2][0]],
    [B[0][1], B[1][1], B[2][1]],
    [B[0][2], B[1][2], B[2][2]],
  ];
  return mulRot(C, Bt);
}
const FACE90 = FACES.map((_, fi) => {
  const r1 = faceClock90Mat(fi);
  const r2 = mulRot(r1, r1);
  return [ID3, r1, r2, mulRot(r2, r1)];
});

const CCACHE = new Map();
function cOf(q, p) {
  const key = q * 54 + p;
  if (CCACHE.has(key)) return CCACHE.get(key);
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
  let out = null;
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
    if (ok) { out = M; break; }
  }
  CCACHE.set(key, out);
  return out;
}

const FACE_ALGS = [];
for (const f of FACES) FACE_ALGS.push([f, 1], [f + '2', 2], [f + "'", 3]);

function angleOf(fp, q, p) {
  const C = cOf(q, p);
  if (!C) return -1;
  const fi = Math.floor(p / 9);
  const upQ = FACE_UP_ANGLE[FACES[Math.floor(q / 9)]];
  return faceAngle(fi, applyMat(mulRot(FACE90[fi][fp[fi]], C), upQ));
}

function checkFp(fp) {
  for (const [t, p] of FACE_ALGS) {
    const perm = movePermutation(t);
    const fi = FACES.indexOf(t[0]);
    for (let c = 0; c < 9; c++) {
      if (KIND_OF[fi * 9 + c] === 0) continue;
      const q = perm[fi * 9 + c];
      if (Math.floor(q / 9) !== fi) return false;
      const a = angleOf(fp, q, fi * 9 + c);
      if (a !== (90 * p) % 360) return false;
    }
  }
  for (let p = 0; p < 54; p++) if (angleOf(fp, p, p) !== 0) return false;
  return true;
}

const winners = [];
for (let mask = 0; mask < 4096; mask++) {
  const fp = FACES.map((_, k) => (mask >> (k * 2)) & 3);
  if (checkFp(fp)) winners.push({ mask, fp });
}
console.log('G5+항등 만족 Fp표:', winners.length, '/ 4096');
winners.slice(0, 12).forEach((w) => console.log('  mask=' + w.mask, 'Fp(U,R,F,D,L,B)=', w.fp.join(',')));

if (winners.length) {
  for (const w of winners.slice(0, 6)) {
    let rt = 0, g2 = 0;
    for (let s = 0; s < 1000; s++) {
      const alg = randomMoves(20);
      let f = [...Array(54).keys()];
      for (const t of alg) {
        const P = movePermutation(t);
        const nf = new Array(54);
        for (let x = 0; x < 54; x++) nf[x] = f[P[x]];
        f = nf;
      }
      const g = f.map((q, p) => angleOf(w.fp, q, p));
      if (g.every((a) => a >= 0 && a % 90 === 0)) g2++;
      let g2i = g.slice();
      for (const t of inverseTokens(alg)) {
        const P = movePermutation(t);
        const nf = new Array(54);
        for (let x = 0; x < 54; x++) nf[x] = f[P[x]];
        f = nf;
      }
      const gi = f.map((q, p) => angleOf(w.fp, q, p));
      if (gi.every((a, p) => a === 0 && f[p] === p)) rt++;
      void g2i;
    }
    console.log('  mask=' + w.mask, '90단위1000:', g2, '왕복항등1000:', rt);
  }
}
console.log('done');
