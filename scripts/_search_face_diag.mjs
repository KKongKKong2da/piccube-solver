// 표 탐색 게이트별 통과 수 (원인 분리)
import './_logto.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FACES, movePermutation, KIND_OF } from '../src/lib/cubeEngine.mjs';
import { FACE_NORMAL, cross, dot, rot90of, AXIS } from '../src/lib/geom3d.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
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

function build(up, right) {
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
  return { posOf, idxOf };
}
const zeros = (v) => v.filter((x) => x === 0).length;
function kindOk(t) {
  for (let f = 0; f < 6; f++) for (let c = 0; c < 9; c++) {
    const z = zeros(t.posOf[FACES[f]][c]);
    const want = KIND_OF[f * 9 + c] === 0 ? 2 : KIND_OF[f * 9 + c] === 1 ? 0 : 1;
    if (z !== want) return false;
  }
  return true;
}
function stickerFacelets(t, tokens) {
  const list = [];
  for (let fi = 0; fi < 6; fi++) for (let c = 0; c < 9; c++) {
    list.push({ q: fi * 9 + c, pos: t.posOf[FACES[fi]][c].slice(), n: FACE_NORMAL[FACES[fi]].slice() });
  }
  for (const tok of tokens) {
    const [ak, dir, lk, lv] = SPEC[tok[0]];
    const power = tok.length === 1 ? 1 : tok[1] === '2' ? 2 : 3;
    const axis = AXIS[ak];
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
function permCount(t) {
  let n = 0;
  for (const tok of TOKENS) {
    const one = stickerFacelets(t, [tok]);
    if (!one) continue;
    const perm = movePermutation(tok);
    if (perm.every((v, i) => one[i] === v)) n++;
  }
  return n;
}

let n1 = 0, n3full = 0;
const best = [];
for (let mu = 0; mu < 4096; mu++) {
  const up = {};
  FACES.forEach((f, k) => { up[f] = CAND[f][(mu >> (k * 2)) & 3]; });
  for (let mr = 0; mr < 4096; mr++) {
    const right = {};
    FACES.forEach((f, k) => { right[f] = CAND[f][(mr >> (k * 2)) & 3]; });
    let consistent = true;
    for (const f of FACES) {
      if (dot(up[f], right[f]) !== 0) { consistent = false; break; }
      if (dot(cross(up[f], right[f]), FACE_NORMAL[f]) !== 1) { consistent = false; break; }
    }
    if (!consistent) continue;
    const t = build(up, right);
    const k1 = kindOk(t);
    if (k1) n1++;
    const n = permCount(t);
    if (n === TOKENS.length) { n3full++; best.push({ mu, mr, up, right }); }
    else if (n >= 30) best.push({ mu, mr, up, right, n });
  }
}
console.log('직교정합 4096 중 종류정합(K1) 통과:', n1);
console.log('자리순열 33종 전수 통과(K3):', n3full);
console.log('부분 통과(30종 이상) 후보 수:', best.length);
for (const r of best.slice(0, 8)) {
  console.log('mu=' + r.mu, 'mr=' + r.mr, r.n === undefined ? 'FULL' : ('n=' + r.n));
  console.log('  UP   =', JSON.stringify(Object.fromEntries(FACES.map((f) => [f, r.up[f]]))));
  console.log('  RIGHT=', JSON.stringify(Object.fromEntries(FACES.map((f) => [f, r.right[f]]))));
}
process.exit(0);
