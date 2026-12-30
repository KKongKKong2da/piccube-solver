// 승자 표(K2 33종 통과) 64종: K3를 중심칸 자리이동 포함 3규약으로 재측정.
// A = 중심칸 자리고정, up만 층회전 (현행 _search_table8b의 K3와 동일)
// B = 중심 cubie도 pos기준 층회전 (중심칸 자리이동 발생)
// C = B + face turn 중심칸 up 회전 (face의 중심 cubie는 층이므로 자동)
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
const KEY = (v) => v.join(',');
const REF = {};
for (const t of TOKENS) REF[t] = centersFromStickers(applyCenterMove(solvedCenterStickers(), t));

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
const TBL = [];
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
      const z = (p[0] === 0 ? 1 : 0) + (p[1] === 0 ? 1 : 0) + (p[2] === 0 ? 1 : 0);
      const kind = z === 0 ? 1 : z === 1 ? 2 : 0;
      if (KIND_OF[fi * 9 + c] !== kind) { kindOk = false; break; }
    }
    per.push({ pos, idx, kindOk });
  }
  TBL.push(per);
}

const ST0 = [];
for (let fi = 0; fi < 6; fi++) for (let c = 0; c < 9; c++) {
  ST0.push({ q: fi * 9 + c, fi, c, n: FACE_NORMAL[FACES[fi]], up0: FACE_UP_ANGLE[FACES[fi]] });
}

function run(sel, t, centerFixed) {
  const [ak, dir, lk, lv] = SPEC[t[0]];
  const power = t.length === 1 ? 1 : t[1] === '2' ? 2 : 3;
  const axis = AXIS[ak];
  const idx = ak === 'x' ? 0 : ak === 'y' ? 1 : 2;
  const facelets = new Array(54).fill(-1);
  const ups = new Array(54).fill(null);
  for (const s of ST0) {
    const isCenter = KIND_OF[s.q] === 0;
    let pos = TBL[s.fi][sel[FACES[s.fi]]].pos[s.c];
    let nrm = s.n, upv = s.up0;
    const inLayer = lk === null || pos[idx] === lv;
    if (centerFixed && isCenter) {
      // 자리고정, 층에 들면 up만 회전
      if (inLayer) for (let k = 0; k < power; k++) upv = rot90(upv, axis, dir);
      const p = s.fi * 9 + s.c;
      if (facelets[p] >= 0) return null;
      facelets[p] = s.q; ups[p] = upv;
      continue;
    }
    if (inLayer) for (let k = 0; k < power; k++) {
      pos = rot90(pos, axis, dir); nrm = rot90(nrm, axis, dir); upv = rot90(upv, axis, dir);
    }
    const fi = FACES.findIndex((g) => dot(nrm, FACE_NORMAL[g]) === 1);
    if (fi < 0) return null;
    const cell = TBL[fi][sel[FACES[fi]]].idx.get(KEY(pos));
    if (cell === undefined) return null;
    const p = fi * 9 + cell;
    if (facelets[p] >= 0) return null;
    facelets[p] = s.q; ups[p] = upv;
  }
  if (facelets.some((v) => v < 0)) return null;
  return { facelets, ups };
}

function counts(sel, centerFixed) {
  let k2 = 0, k3 = 0;
  for (const t of TOKENS) {
    const r = run(sel, t, centerFixed);
    if (!r) continue;
    const perm = movePermutation(t);
    if (perm.every((v, i) => r.facelets[i] === v)) k2++;
    let ok = true;
    for (let fi = 0; fi < 6; fi++) {
      const p = fi * 9 + 4;
      if (faceAngle(fi, r.ups[p]) !== REF[t][fi]) { ok = false; break; }
    }
    if (ok) k3++;
  }
  return { k2, k3 };
}

const winners = [];
const t0 = Date.now();
for (let mask = 0; mask < 262144; mask++) {
  const sel = {};
  let m = mask, k1ok = true;
  for (let fi = 0; fi < 6; fi++) { const s = m & 7; m >>= 3; sel[FACES[fi]] = s; if (!TBL[fi][s].kindOk) k1ok = false; }
  if (!k1ok) continue;
  const c = counts(sel, false);
  if (c.k2 === 33) winners.push({ mask, sel, k2: c.k2, k3: c.k3 });
}
console.log('경과ms', Date.now() - t0, 'K2 33종 통과 표 수(중심 자리이동 포함):', winners.length);
const k3dist = {};
winners.forEach((w) => { k3dist[w.k3] = (k3dist[w.k3] || 0) + 1; });
console.log('그 표들의 K3(자리이동 포함) 점수 분포:', JSON.stringify(k3dist));
const full = winners.filter((w) => w.k3 === 33);
console.log('K2+K3(자리이동 포함) 동시 33:', full.length);
for (const w of full.slice(0, 12)) {
  console.log('WIN mask=' + w.mask, FACES.map((f) => f + ':up=' + KEY(CAND8[f][w.sel[f]].up) + ',right=' + KEY(CAND8[f][w.sel[f]].right)).join(' | '));
}
// 승자 표에서 중심칸 자리순열이 movePermutation 중심칸과 일치하는지
for (const w of full.slice(0, 4)) {
  let bad = 0;
  for (const t of TOKENS) {
    const r = run(w.sel, t, false);
    const perm = movePermutation(t);
    for (let fi = 0; fi < 6; fi++) if (r.facelets[fi * 9 + 4] !== perm[fi * 9 + 4]) bad++;
  }
  console.log('mask=' + w.mask, '중심칸 자리순열 불일치 총', bad, '(0이면 완전일치)');
}
console.log('done');
