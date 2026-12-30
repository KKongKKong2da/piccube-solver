// 전개도 칸 표 전수 탐색 (2026-12-29 재개 지점)
// 자유도: 면별 8종 = FACE_UP 4(평면 내 회전) x FACE_RIGHT 2(반사전 여부) = 8^6 = 262,144종
// K1 칸 종류 정합 / K2 자리순열 == movePermutation 33종 / K3 중심각 == centerModel 33종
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
const CENTER_CELLS = [4, 13, 22, 31, 40, 49];
const KEY = (v) => v.join(',');

// 면별 8종: FACE_UP 4후보, 각 up마다 FACE_RIGHT = cross(up,n) 또는 그 반전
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

function buildTable(sel) {
  const posOf = {}, idxOf = {};
  for (const f of FACES) {
    const { up, right } = CAND8[f][sel[f]];
    const n = FACE_NORMAL[f];
    posOf[f] = [];
    for (let c = 0; c < 9; c++) {
      const r0 = Math.floor(c / 3), c0 = c % 3;
      posOf[f].push([
        up[0] * (1 - r0) + right[0] * (c0 - 1) + n[0],
        up[1] * (1 - r0) + right[1] * (c0 - 1) + n[1],
        up[2] * (1 - r0) + right[2] * (c0 - 1) + n[2],
      ]);
    }
    idxOf[f] = new Map(posOf[f].map((p, c) => [KEY(p), c]));
  }
  return { posOf, idxOf };
}

function checkK1(T) {
  for (let fi = 0; fi < 6; fi++) {
    for (let c = 0; c < 9; c++) {
      const p = T.posOf[FACES[fi]][c];
      const zeros = (p[0] === 0 ? 1 : 0) + (p[1] === 0 ? 1 : 0) + (p[2] === 0 ? 1 : 0);
      const kind = zeros === 0 ? 1 : zeros === 1 ? 2 : 0;
      if (KIND_OF[fi * 9 + c] !== kind) return false;
    }
  }
  return true;
}

// forward 스티커 엔진 (pos·normal [+ up]) 를 이동방향 회전 -> 도착칸
function stickerRun(T, t, withUp) {
  const list = [];
  for (let fi = 0; fi < 6; fi++) {
    const f = FACES[fi];
    for (let c = 0; c < 9; c++) {
      list.push({
        q: fi * 9 + c,
        pos: T.posOf[f][c].slice(),
        n: FACE_NORMAL[f].slice(),
        up: FACE_UP_ANGLE[f].slice(),
      });
    }
  }
  const [ak, dir, lk, lv] = SPEC[t[0]];
  const power = t.length === 1 ? 1 : t[1] === '2' ? 2 : 3;
  const axis = AXIS[ak];
  const idx = ak === 'x' ? 0 : ak === 'y' ? 1 : 2;
  for (const s of list) {
    if (lk !== null && s.pos[idx] !== lv) continue;
    for (let k = 0; k < power; k++) {
      s.pos = rot90(s.pos, axis, dir);
      s.n = rot90(s.n, axis, dir);
      if (withUp) s.up = rot90(s.up, axis, dir);
    }
  }
  const facelets = new Array(54).fill(-1);
  const ups = new Array(54).fill(null);
  for (const s of list) {
    const face = FACES.find((g) => dot(s.n, FACE_NORMAL[g]) === 1);
    if (!face) return null;
    const cell = T.idxOf[face].get(KEY(s.pos));
    if (cell === undefined) return null;
    const p = FACES.indexOf(face) * 9 + cell;
    if (facelets[p] >= 0) return null;
    facelets[p] = s.q;
    ups[p] = s.up;
  }
  if (facelets.some((v) => v < 0)) return null;
  return { facelets, ups };
}

function checkK2(T) {
  let n = 0;
  for (const t of TOKENS) {
    const perm = movePermutation(t);
    const r = stickerRun(T, t, false);
    if (r && perm.every((v, i) => r.facelets[i] === v)) n++;
  }
  return n;
}

const REF = {};
for (const t of TOKENS) REF[t] = centersFromStickers(applyCenterMove(solvedCenterStickers(), t));

function checkK3(T) {
  let n = 0;
  for (const t of TOKENS) {
    const r = stickerRun(T, t, true);
    if (!r) continue;
    let ok = true;
    for (let fi = 0; fi < 6; fi++) {
      if (faceAngle(fi, r.ups[CENTER_CELLS[fi]]) !== REF[t][fi]) { ok = false; break; }
    }
    if (ok) n++;
  }
  return n;
}

const counts = { k1: 0, k1k2: 0, all: 0 };
const winners = [];
const k2hist = {};
let k2passK3fail = 0;
for (let mask = 0; mask < 262144; mask++) {
  const sel = {};
  let m = mask;
  for (const f of FACES) { sel[f] = m & 7; m >>= 3; }
  const T = buildTable(sel);
  if (!checkK1(T)) continue;
  counts.k1++;
  const k2 = checkK2(T);
  if (k2 < 33) { k2hist[k2] = (k2hist[k2] || 0) + 1; continue; }
  counts.k1k2++;
  const k3 = checkK3(T);
  if (k3 === 33) {
    counts.all++;
    winners.push({ mask, sel });
    if (winners.length >= 64) break;
  } else k2passK3fail++;
}

console.log('총 탐색:', 262144);
console.log('K1 통과:', counts.k1);
console.log('K1+K2(33종) 통과:', counts.k1k2, ' (K2 통과·K3 실패:', k2passK3fail, ')');
console.log('K1+K2+K3 통과:', counts.all);
console.log('K2 분포(K1통과 중):', JSON.stringify(k2hist));
for (const w of winners) {
  const line = FACES.map((f) => {
    const c = CAND8[f][w.sel[f]];
    return f + ':up=' + KEY(c.up) + ',right=' + KEY(c.right);
  }).join(' | ');
  console.log('WIN mask=' + w.mask, line);
}
console.log('done');
