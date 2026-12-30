// cubie 배치 (조각 j → 자리 i, 꼬임 k)에 대응하는 회전 24종 전수 열거
//   조건: pos H_j → pos S_i, 스티커 면 매핑 home면 m → 자리면 n = (m + k) mod 3 (코너)
//        / mod 2 (모서리).
//   표가 비어있으면 그 배치는 물리적으로 성립하지 않는 것 → stickerAngle throw 원인.
import '../scripts/_logto.mjs';
import { FACES, FACE_NORMAL, cross, dot } from '../src/lib/geom3d.mjs';
import { CORNER_FACELETS, EDGE_FACELETS, KIND_OF } from '../src/lib/geom3d.mjs';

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
function axisRot(a, dir) {
  const col = (e) => {
    const c = [a[1] * e[2] - a[2] * e[1], a[2] * e[0] - a[0] * e[2], a[0] * e[1] - a[1] * e[0]];
    const d = a[0] * e[0] + a[1] * e[1] + a[2] * e[2];
    return [dir * c[0] + a[0] * d, dir * c[1] + a[1] * d, dir * c[2] + a[2] * d];
  };
  return [col([1, 0, 0]), col([0, 1, 0]), col([0, 0, 1])];
}
function axis180(a) {
  const n2 = a[0] * a[0] + a[1] * a[1] + a[2] * a[2];
  const col = (e) => {
    const d = (a[0] * e[0] + a[1] * e[1] + a[2] * e[2]) * 2 / n2;
    return [a[0] * d - e[0], a[1] * d - e[1], a[2] * d - e[2]];
  };
  return [col([1, 0, 0]), col([0, 1, 0]), col([0, 0, 1])];
}
const ROT24 = (() => {
  const list = [ID3];
  const ax = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
  for (const k of ['x', 'y', 'z']) {
    const r1 = axisRot(ax[k], 1);
    const r2 = mulRot(r1, r1);
    list.push(r1, r2, mulRot(r2, r1));
  }
  for (const a of [[1, 1, 0], [1, -1, 0], [1, 0, 1], [1, 0, -1], [0, 1, 1], [0, 1, -1]]) {
    list.push(axis180(a));
  }
  const P120 = [[0, 0, 1], [1, 0, 0], [0, 1, 0]];
  for (const s of [[1, 1, 1], [1, 1, -1], [1, -1, 1], [-1, 1, 1]]) {
    const S = [[s[0], 0, 0], [0, s[1], 0], [0, 0, s[2]]];
    const T = mulRot(S, mulRot(P120, S));
    list.push(T, mulRot(T, T));
  }
  return list;
})();

// facelet → (면 index, cubie index, 면-내 위치 m)
const homeInfo = (faceletsIdx) => {
  const kind = KIND_OF[faceletsIdx];
  const f = FACES[Math.floor(faceletsIdx / 9)];
  if (kind === 1) {
    const j = CORNER_FACELETS.findIndex((c) => c.includes(faceletsIdx));
    const m = CORNER_FACELETS[j].indexOf(faceletsIdx);
    return { kind, j, m, f };
  }
  if (kind === 2) {
    const j = EDGE_FACELETS.findIndex((c) => c.includes(faceletsIdx));
    const m = EDGE_FACELETS[j].indexOf(faceletsIdx);
    return { kind, j, m, f };
  }
  return { kind, j: -1, m: -1, f };
};
// home cubie pos (cubie 좌표는 면 좌표와 같음; CORNER_FACELETS[0][0]=8 = U면칸8 → pos (1,1,1)?)
const faceletPos = (q) => {
  const f = FACES[Math.floor(q / 9)];
  const cell = q % 9;
  const r0 = Math.floor(cell / 3), c0 = cell % 3;
  // geom3d의 칸 표(FACE_UP/FACE_RIGHT)와 동일하게 계산
  const { faceletCoord } = geom3dRef;
  return faceletCoord(q);
};
const geom3dRef = await import('../src/lib/geom3d.mjs');

const faceIndexOfLetter = (l) => FACES.indexOf(l);

function countRots(j, i, k, kind) {
  const tab = kind === 1 ? CORNER_FACELETS : EDGE_FACELETS;
  const H = faceletPos(tab[j][0]);
  const S = faceletPos(tab[i][0]);
  const cnt = { 0: 0, 1: 0, 2: 0, 3: 0 };
  for (const M of ROT24) {
    const p = applyMat(M, H);
    if (p[0] !== S[0] || p[1] !== S[1] || p[2] !== S[2]) continue;
    let ok = true;
    const n = kind; // 면 수
    const sides = kind === 1 ? 3 : 2;
    for (let m = 0; m < sides; m++) {
      const homeFaceLetter = FACES[Math.floor(tab[j][m] / 9)];
      const slotFaceLetter = FACES[Math.floor(tab[i][(m + k) % sides] / 9)];
      const v = applyMat(M, FACE_NORMAL[homeFaceLetter]);
      if (dot(v, FACE_NORMAL[slotFaceLetter]) !== 1) { ok = false; break; }
    }
    if (!ok) continue;
    cnt[0]++;
  }
  void cnt; void faceIndexOfLetter;
  return cnt[0];
}

let zero = 0, one = 0, multi = 0;
const zeros = [];
for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) for (let k = 0; k < 3; k++) {
  const c = countRots(j, i, k, 1);
  if (c === 0) { zero++; if (zeros.length < 10) zeros.push('코너 j=' + j + ' i=' + i + ' k=' + k); }
  else if (c === 1) one++;
  else multi++;
}
console.log('코너 배치 192종: 대응회전 0개', zero, '1개', one, '2개+', multi);
zeros.forEach((x) => console.log('  ', x));

let ze = 0, oe = 0, me = 0;
const zerosE = [];
for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) for (let k = 0; k < 2; k++) {
  const c = countRots(j, i, k, 2);
  if (c === 0) { ze++; if (zerosE.length < 10) zerosE.push('모서리 j=' + j + ' i=' + i + ' k=' + k); }
  else if (c === 1) oe++;
  else me++;
}
console.log('모서리 배치 288종: 대응회전 0개', ze, '1개', oe, '2개+', me);
zerosE.forEach((x) => console.log('  ', x));
console.log('done');
