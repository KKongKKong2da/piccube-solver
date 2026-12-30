// 전개도 칸 표 탐색 (2026-12-29 재개 지점) — 절감판
// 자유도: 면별 8종 = FACE_UP 4(평면 내) x FACE_RIGHT 2(반사전) = 8^6 = 262,144종
// K1 칸 종류 정합 / K2 자리순열 == movePermutation 33종 / K3 중심각 == centerModel 33종
// 최적화: 면 테이블 48종 사전 빌드, K2는 표본 9종 1차 필터 후 33종 전수.
import '../scripts/_logto.mjs';
import { FACES, movePermutation } from '../src/lib/cubeEngine.mjs';
import { FACE_NORMAL, cross, dot, FACE_UP_ANGLE, faceAngle, KIND_OF } from '../src/lib/geom3d.mjs';
import { solvedCenterStickers, applyCenterMove, centersFromStickers } from '../src/lib/centerModel.mjs';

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
const UNITS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const TOKENS = [...FACES.flatMap((f) => [f, f + "'", f + '2']),
  'E', "E'", 'E2', 'M', "M'", 'M2', 'S', "S'", 'S2', 'x', "x'", 'y', "y'", 'z', "z'"];
const SAMPLE = ['U', "R'", 'F2', 'D', 'L2', "B'", 'E', "M'", 'y'];
const CENTER_CELLS = [4, 13, 22, 31, 40, 49];
const KEY = (v) => v.join(',');

const CAND8 = {};
for (const f of FACES) {
  const n = FACE_NORMAL[f];
  const ups = UNITS.filter((u) => dot(u, n) === 0);
  CAND8[f] = [];
  for (const up of ups) {
    const r = cross(up, n);
    CAND8[f].push({ up, right: r });
    CAND8[f].push({ up, right: [-r[0], -r[1], -r[2]] });
  }
}

const FACES_TBL = [];
for (let fi = 0; fi < 6; fi++) {
  const f = FACES[fi], n = FACE_NORMAL[f];
  const per = [];
  for (let s = 0; s < 8; s++) {
    const { up, right } = CAND8[f][s];
    const pos = [];
    for (let c = 0; c < 9; c++) {
      const r0 = Math.floor(c / 3), c0 = c % 3;
      pos.push([
        up[0] * (1 - r0) + right[0] * (c0 - 1) + n[0],
        up[1] * (1 - r0) + right[1] * (c0 - 1) + n[1],
        up[2] * (1 - r0) + right[2] * (c0 - 1) + n[2],
      ]);
    }
    const idx = new Map(pos.map((p, c) => [KEY(p), c]));
    let kindOk = true;
    for (let c = 0; c < 9; c++) {
      const p = pos[c];
      const zeros = (p[0] === 0 ? 1 : 0) + (p[1] === 0 ? 1 : 0) + (p[2] === 0 ? 1 : 0);
      const kind = zeros === 0 ? 1 : zeros === 1 ? 2 : 0;
      if (KIND_OF[fi * 9 + c] !== kind) { kindOk = false; break; }
    }
    per.push({ pos, idx, kindOk });
  }
  FACES_TBL.push(per);
}

const ST0 = [];
for (let fi = 0; fi < 6; fi++) for (let c = 0; c < 9; c++) {
  ST0.push({ q: fi * 9 + c, fi, c, n: FACE_NORMAL[FACES[fi]], up0: FACE_UP_ANGLE[FACES[fi]] });
}

function stickerRunSel(sel, t, withUp) {
  const [ak, dir, lk, lv] = SPEC[t[0]];
  const power = t.length === 1 ? 1 : t[1] === '2' ? 2 : 3;
  const axis = AXIS[ak];
  const idx = ak === 'x' ? 0 : ak === 'y' ? 1 : 2;
  const facelets = new Array(54).fill(-1);
  const ups = new Array(54).fill(null);
  for (const s of ST0) {
    let pos = FACES_TBL[s.fi][sel[FACES[s.fi]]].pos[s.c];
    if (lk !== null && pos[idx] !== lv) {
      // 이동 외 스티커는 그 자리 그대로
      const cell = s.c, fi = s.fi;
      const p = fi * 9 + cell;
      if (facelets[p] >= 0) return null;
      facelets[p] = s.q;
      ups[p] = s.up0;
      continue;
    }
    let nrm = s.n, upv = s.up0;
    for (let k = 0; k < power; k++) {
      pos = rot90(pos, axis, dir);
      nrm = rot90(nrm, axis, dir);
      if (withUp) upv = rot90(upv, axis, dir);
    }
    let fi = -1;
    for (let g = 0; g < 6; g++) if (dot(nrm, FACE_NORMAL[FACES[g]]) === 1) { fi = g; break; }
    if (fi < 0) return null;
    const cell = FACES_TBL[fi][sel[FACES[fi]]].idx.get(KEY(pos));
    if (cell === undefined) return null;
    const p = fi * 9 + cell;
    if (facelets[p] >= 0) return null;
    facelets[p] = s.q;
    ups[p] = upv;
  }
  if (facelets.some((v) => v < 0)) return null;
  return { facelets, ups };
}

function countK2(sel, tokens) {
  let n = 0;
  for (const t of tokens) {
    const perm = movePermutation(t);
    const r = stickerRunSel(sel, t, false);
    if (r && perm.every((v, i) => r.facelets[i] === v)) n++;
  }
  return n;
}

const REF = {};
for (const t of TOKENS) REF[t] = centersFromStickers(applyCenterMove(solvedCenterStickers(), t));

function countK3(sel) {
  let n = 0;
  for (const t of TOKENS) {
    const r = stickerRunSel(sel, t, true);
    if (!r) continue;
    let ok = true;
    for (let fi = 0; fi < 6; fi++) {
      if (faceAngle(fi, r.ups[CENTER_CELLS[fi]]) !== REF[t][fi]) { ok = false; break; }
    }
    if (ok) n++;
  }
  return n;
}

const counts = { k1: 0, s9: 0, k2full: 0, all: 0 };
const winners = [];
const s9hist = {};
let k3fail = 0;
const t0 = Date.now();
for (let mask = 0; mask < 262144; mask++) {
  const sel = {};
  let m = mask;
  let k1ok = true;
  for (let fi = 0; fi < 6; fi++) {
    const s = m & 7; m >>= 3;
    sel[FACES[fi]] = s;
    if (!FACES_TBL[fi][s].kindOk) k1ok = false;
  }
  if (!k1ok) continue;
  counts.k1++;
  const s9 = countK2(sel, SAMPLE);
  if (s9 < SAMPLE.length) { s9hist[s9] = (s9hist[s9] || 0) + 1; continue; }
  counts.s9++;
  const k2 = countK2(sel, TOKENS);
  if (k2 !== 33) continue;
  counts.k2full++;
  const k3 = countK3(sel);
  if (k3 !== 33) { k3fail++; continue; }
  counts.all++;
  winners.push({ mask, sel });
  if (winners.length >= 64) break;
}

console.log('경과ms=', Date.now() - t0);
console.log('K1 통과:', counts.k1, '/ 262144');
console.log('K1+표본9 통과:', counts.s9, ' 표본분포:', JSON.stringify(s9hist));
console.log('K2 33종 통과:', counts.k2full);
console.log('K2통과 K3실패:', k3fail);
console.log('전부 통과:', counts.all);
for (const w of winners) {
  const line = FACES.map((f) => {
    const c = CAND8[f][w.sel[f]];
    return f + ':up=' + KEY(c.up) + ',right=' + KEY(c.right);
  }).join(' | ');
  console.log('WIN mask=' + w.mask, line);
}
console.log('done');
