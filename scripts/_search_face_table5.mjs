import './_logto.mjs';
// 전개도 칸 표 확정 (3중 정합 전수 탐색)
//   표 = (FACE_UP 4^6) × (FACE_RIGHT = cross(FACE_UP, FACE_NORMAL))
//   T1 종류 정합: faceletCoord(q)의 cubie 좌표가 KIND_OF[q]와 일치
//       코너 facelet → 세 성분 전부 ±1 / 모서리 → 0이 정확히 하나 / 중심 → 0이 두 개
//   T2 자리순열: 스티커 엔진(이동 방향으로 pos·normal 회전 → 도착칸 기록)가
//       cubeEngine.movePermutation 33종과 전수 일치
//   T3 중심각: 스티커 엔진 중심 6칸 각 == centerModel 33종
import { FACES, movePermutation, KIND_OF, CENTER_FACELET, CORNER_FACELETS, EDGE_FACELETS } from '../src/lib/cubeEngine.mjs';
import { FACE_NORMAL, FACE_UP_ANGLE, cross, dot, rot90of, AXIS } from '../src/lib/geom3d.mjs';

const AXIS_M = { x: AXIS.x, y: AXIS.y, z: AXIS.z };
const SPEC = {
  U: ['y', -1, 'y', 1], D: ['y', 1, 'y', -1], R: ['x', -1, 'x', 1], L: ['x', 1, 'x', -1],
  F: ['z', -1, 'z', 1], B: ['z', 1, 'z', -1],
  E: ['y', 1, 'y', 0], M: ['x', 1, 'x', 0], S: ['z', -1, 'z', 0],
  x: ['x', -1, null, null], y: ['y', -1, null, null], z: ['z', -1, null, null],
};
const TOKENS = [...FACES.flatMap((f) => [f, f + "'", f + '2']),
  'E', "E'", 'E2', 'M', "M'", 'M2', 'S', "S'", 'S2', 'x', "x'", 'y', "y'", 'z', "z'"];

const UNIT = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const CAND = {};
for (const f of FACES) CAND[f] = UNIT.filter((v) => dot(v, FACE_NORMAL[f]) === 0);

function build(up) {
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

const zerosOf = (v) => v.filter((x) => x === 0).length;
function kindOk(t) {
  for (let q = 0; q < 54; q++) {
    const f = FACES[Math.floor(q / 9)];
    const zeros = zerosOf(t.posOf[f][q % 9]);
    const want = KIND_OF[q] === 0 ? 2 : KIND_OF[q] === 1 ? 0 : 1;
    if (zeros !== want) return false;
  }
  return true;
}

function stickerRun(t, tokens) {
  const list = [];
  for (let fi = 0; fi < 6; fi++) for (let c = 0; c < 9; c++) {
    list.push({ q: fi * 9 + c, pos: t.posOf[FACES[fi]][c].slice(), n: FACE_NORMAL[FACES[fi]].slice() });
  }
  for (const tok of tokens) {
    const [ak, dir, lk, lv] = SPEC[tok[0]];
    const power = tok.length === 1 ? 1 : tok[1] === '2' ? 2 : 3;
    const axis = AXIS_M[ak];
    const idx = ak === 'x' ? 0 : ak === 'y' ? 1 : 2;
    for (const s of list) {
      const inLayer = lk === null ? true : s.pos[idx] === lv;
      if (!inLayer) continue;
      for (let k = 0; k < power; k++) { s.pos = rot90of(s.pos, axis, dir); s.n = rot90of(s.n, axis, dir); }
    }
  }
  const facelets = new Array(54).fill(-1);
  for (const s of list) {
    const face = FACES.find((g) => dot(s.n, FACE_NORMAL[g]) === 1);
    if (!face) return null;
    const cell = t.idxOf[face].get(s.pos.join(','));
    if (cell === undefined) return null;
    const p = FACES.indexOf(face) * 9 + cell;
    if (facelets[p] >= 0) return null;
    facelets[p] = s.q;
  }
  return facelets.some((v) => v < 0) ? null : facelets;
}

// 중심 6칸 각 (스티커 엔진 → centerModel 규약 faceAngle)
function clockAngle(face, v) {
  const n = FACE_NORMAL[face];
  const ref = FACE_UP_ANGLE[face];
  const rgt = cross(ref, n);
  const deg = Math.round(Math.atan2(dot(v, rgt), dot(v, ref)) * 180 / Math.PI);
  return ((deg % 360) + 360) % 360;
}
function centerAngles(t, tok) {
  const list = FACES.map((f, i) => ({ q: i * 9 + 4, pos: t.posOf[f][4].slice(), n: FACE_NORMAL[f].slice(), up: FACE_UP_ANGLE[f].slice() }));
  const [ak, dir, lk, lv] = SPEC[tok[0]];
  const power = tok.length === 1 ? 1 : tok[1] === '2' ? 2 : 3;
  const axis = AXIS_M[ak];
  const idx = ak === 'x' ? 0 : ak === 'y' ? 1 : 2;
  for (const s of list) {
    const inLayer = lk === null ? true : s.pos[idx] === lv;
    if (!inLayer) continue;
    for (let k = 0; k < power; k++) { s.pos = rot90of(s.pos, axis, dir); s.n = rot90of(s.n, axis, dir); }
  }
  const bySlot = {};
  for (const s of list) {
    const face = FACES.find((g) => dot(s.n, FACE_NORMAL[g]) === 1);
    if (!face) return null;
    const cell = t.idxOf[face].get(s.pos.join(','));
    if (cell !== 4) return null;
    bySlot[face] = s.up;
  }
  return FACES.map((f) => (bySlot[f] ? clockAngle(f, bySlot[f]) : -1));
}

import { centersFromStickers, solvedCenterStickers, applyCenterMove } from '../src/lib/centerModel.mjs';

let found = [];
for (let mask = 0; mask < 4096; mask++) {
  const up = {};
  FACES.forEach((f, k) => { up[f] = CAND[f][(mask >> (k * 2)) & 3]; });
  const t = build(up);
  if (!kindOk(t)) continue;
  let permOk = true;
  for (const tok of TOKENS) {
    const one = stickerRun(t, [tok]);
    if (!one) { permOk = false; break; }
    const perm = movePermutation(tok);
    if (!perm.every((v, i) => one[i] === v)) { permOk = false; break; }
  }
  if (!permOk) continue;
  let cenOk = true;
  for (const tok of TOKENS) {
    const a = centerAngles(t, tok);
    const b = centersFromStickers(applyCenterMove(solvedCenterStickers(), tok));
    if (!a || a.join(',') !== b.join(',')) { cenOk = false; break; }
  }
  if (!cenOk) continue;
  found.push({ mask, up });
}
console.log('T1+T2+T3 통과 표:', found.length);
for (const r of found) {
  console.log('mask=' + r.mask);
  console.log('  FACE_UP   =', JSON.stringify(Object.fromEntries(FACES.map((f) => [f, r.up[f]]))));
  console.log('  FACE_RIGHT=', JSON.stringify(Object.fromEntries(FACES.map((f) => [f, cross(r.up[f], FACE_NORMAL[f])]))));
}
process.exit(0);
