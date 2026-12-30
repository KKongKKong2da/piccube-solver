// 표 규약 진단: 스티커 엔진(facelet을 3D로 돌리고 도착칸 기록)로 만든
// "칸 p에 온 facelet"이 movePermutation(t)과 같은지 표 후보별로 보고한다.
import { FACES, movePermutation } from '../src/lib/cubeEngine.mjs';
import { FACE_NORMAL, cross, dot } from '../src/lib/geom3d.mjs';

const AXIS = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
const rot90 = (v, axis, dir) => {
  const c = [axis[1] * v[2] - axis[2] * v[1], axis[2] * v[0] - axis[0] * v[2], axis[0] * v[1] - axis[1] * v[0]];
  const a = axis[0] * v[0] + axis[1] * v[1] + axis[2] * v[2];
  return [dir * c[0] + axis[0] * a, dir * c[1] + axis[1] * a, dir * c[2] + axis[2] * a];
};
const SPEC = {
  U: ['y', -1, 'y', 1], D: ['y', 1, 'y', -1], R: ['x', -1, 'x', 1], L: ['x', 1, 'x', -1],
  F: ['z', -1, 'z', 1], B: ['z', 1, 'z', -1],
  E: ['y', 1, 'y', 0], M: ['x', 1, 'x', 0], S: ['z', -1, 'z', 0],
  x: ['x', -1, null, null], y: ['y', -1, null, null], z: ['z', -1, null, null],
};
const UNIT = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const CAND = {};
for (const f of FACES) CAND[f] = UNIT.filter((v) => dot(v, FACE_NORMAL[f]) === 0);

function stickerFacelets(up, t) {
  const { posOf, idxOf } = tableOf(up);
  const list = [];
  for (let fi = 0; fi < 6; fi++) for (let c = 0; c < 9; c++) {
    list.push({ q: fi * 9 + c, pos: posOf[FACES[fi]][c].slice(), n: FACE_NORMAL[FACES[fi]].slice() });
  }
  const [ak, dir, lk, lv] = SPEC[t[0]];
  const power = t.length === 1 ? 1 : t[1] === '2' ? 2 : 3;
  const axis = AXIS[ak];
  const idx = ak === 'x' ? 0 : ak === 'y' ? 1 : 2;
  for (const s of list) {
    const inLayer = lk === null ? true : s.pos[idx] === lv;
    if (!inLayer) continue;
    for (let k = 0; k < power; k++) { s.pos = rot90(s.pos, axis, dir); s.n = rot90(s.n, axis, dir); }
  }
  const facelets = new Array(54).fill(-1);
  for (const s of list) {
    const face = FACES.find((g) => dot(s.n, FACE_NORMAL[g]) === 1);
    if (!face) return null;
    const cell = idxOf[face].get(s.pos.join(','));
    if (cell === undefined) return null;
    const p = FACES.indexOf(face) * 9 + cell;
    if (facelets[p] >= 0) return null;
    facelets[p] = s.q;
  }
  return facelets.some((v) => v < 0) ? null : facelets;
}

function tableOf(up) {
  const right = {};
  for (const f of FACES) right[f] = cross(up[f], FACE_NORMAL[f]);
  const posOf = {};
  for (const f of FACES) {
    const u = up[f], r = right[f], n = FACE_NORMAL[f];
    posOf[f] = [];
    for (let c = 0; c < 9; c++) {
      const r0 = Math.floor(c / 3), c0 = c % 3;
      posOf[f].push([
        u[0] * (1 - r0) + r[0] * (c0 - 1) + n[0],
        u[1] * (1 - r0) + r[1] * (c0 - 1) + n[1],
        u[2] * (1 - r0) + r[2] * (c0 - 1) + n[2],
      ]);
    }
  }
  const idxOf = {};
  for (const f of FACES) idxOf[f] = new Map(posOf[f].map((p, c) => [p.join(','), c]));
  return { right, posOf, idxOf };
}

// 표를 전개도 "시계"로 맞춰 쓰기: 스티커를 t 이동의 역방향으로 돌려 "칸에 온 facelet"을 구하는 변형
function stickerFaceletsInv(up, t) {
  const { posOf, idxOf } = tableOf(up);
  const list = [];
  for (let fi = 0; fi < 6; fi++) for (let c = 0; c < 9; c++) {
    list.push({ q: fi * 9 + c, pos: posOf[FACES[fi]][c].slice(), n: FACE_NORMAL[FACES[fi]].slice() });
  }
  const [ak, dir, lk, lv] = SPEC[t[0]];
  const power = t.length === 1 ? 1 : t[1] === '2' ? 2 : 3;
  const axis = AXIS[ak];
  const idx = ak === 'x' ? 0 : ak === 'y' ? 1 : 2;
  for (const s of list) {
    const inLayer = lk === null ? true : s.pos[idx] === lv;
    if (!inLayer) continue;
    for (let k = 0; k < power; k++) { s.pos = rot90(s.pos, axis, -dir); s.n = rot90(s.n, axis, -dir); }
  }
  const facelets = new Array(54).fill(-1);
  for (const s of list) {
    const face = FACES.find((g) => dot(s.n, FACE_NORMAL[g]) === 1);
    if (!face) return null;
    const cell = idxOf[face].get(s.pos.join(','));
    if (cell === undefined) return null;
    const p = FACES.indexOf(face) * 9 + cell;
    if (facelets[p] >= 0) return null;
    facelets[p] = s.q;
  }
  return facelets.some((v) => v < 0) ? null : facelets;
}

const TOKENS = [...FACES.flatMap((f) => [f, f + "'", f + '2']),
  'E', "E'", 'E2', 'M', "M'", 'M2', 'S', "S'", 'S2', 'x', "x'", 'y', "y'", 'z', "z'"];

for (let mask = 0; mask < 4096; mask++) {
  const up = {};
  FACES.forEach((f, k) => { up[f] = CAND[f][(mask >> (k * 2)) & 3]; });
  let nF = 0, nI = 0;
  for (const t of TOKENS) {
    const perm = movePermutation(t);
    const f1 = stickerFacelets(up, t);
    const f2 = stickerFaceletsInv(up, t);
    if (f1 && perm.every((v, i) => f1[i] === v)) nF++;
    if (f2 && perm.every((v, i) => f2[i] === v)) nI++;
  }
  if (nF >= 30 || nI >= 30) {
    console.log('mask=' + mask, 'forward=' + nF, 'inv=' + nI,
      JSON.stringify(Object.fromEntries(FACES.map((f) => [f, up[f]]))));
  }
}
console.log('done. (표 규약 = FACE_RIGHT=cross(up,n) 강제, forward=스티커를 이동방향 회전, inv=역방향 회전)');
