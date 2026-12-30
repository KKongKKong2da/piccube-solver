// 전개도 표 확정 (비mirror 제약): FACE_RIGHT = cross(FACE_UP, FACE_NORMAL) 강제.
//   → faceAngle의 "시계"축(right=up×normal)과 전개도 격자 우측이 같은 방향.
// FACE_UP 후보 4^6 = 4096종 (면 법선에 수직인 축 정렬 단위벡터 4종).
// 게이트
//   P: probe_faceperm 96종 (면 9칸 perm = "칸 c에 온 facelet의 원칸") 완전 일치
//   W: 스티커 엔진(pieceModel 규약: pos를 이동 방향으로 돌리고 도착칸에 facelet 기록)
//      로 만든 facelets가 movePermutation(30종)과 전수 일치
//   A: 중심 6칸 각 == centerModel 출력 (FACE_UP 규약 통일)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FACES, movePermutation } from '../src/lib/cubeEngine.mjs';
import { FACE_NORMAL, cross, dot } from '../src/lib/geom3d.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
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

const txt = fs.readFileSync(path.join(ROOT, '_out', 'probe_faceperm.txt'), 'utf8');
const PROBE = {};
for (const line of txt.split(/\r?\n/)) {
  const m = line.match(/^(U|U'|U2|R|R'|F|F'|D|L|B|E|M|S|x|y|z)\s+(U|R|F|D|L|B)\s+(.*)$/);
  if (!m) continue;
  const t = m[1], f = m[2], rest = m[3];
  if (rest.startsWith('CROSS')) { PROBE[t + ' ' + f] = null; continue; }
  PROBE[t + ' ' + f] = rest.match(/\(\d,\d\)/g).map((s) => {
    const [r, c] = s.replace(/[()]/g, '').split(',').map(Number);
    return r * 3 + c;
  });
}
const keys = Object.keys(PROBE);

const TOKENS = [...FACES.flatMap((f) => [f, f + "'", f + '2']),
  'E', "E'", 'E2', 'M', "M'", 'M2', 'S', "S'", 'S2', 'x', "x'", 'y', "y'", 'z', "z'"];

const UNIT = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const CAND = {};
for (const f of FACES) CAND[f] = UNIT.filter((v) => dot(v, FACE_NORMAL[f]) === 0);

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

// W 게이트: 스티커 엔진 규약으로 facelets 54칸 (칸 p에 온 facelet)
function stickerFacelets(up, T) {
  const { posOf, idxOf, right } = tableOf(up);
  const stickers = FACES.flatMap((f, fi) =>
    Array.from({ length: 9 }, (_, c) => ({ q: fi * 9 + c, pos: posOf[f][c].slice(), n: FACE_NORMAL[f].slice() })));
  for (const t of T) {
    const [ak, dir, lk, lv] = SPEC[t[0]];
    const power = t.length === 1 ? 1 : t[1] === '2' ? 2 : 3;
    const axis = AXIS[ak];
    const idx = ak === 'x' ? 0 : ak === 'y' ? 1 : 2;
    for (const s of stickers) {
      const inLayer = lk === null ? true : s.pos[idx] === lv;
      if (!inLayer) continue;
      for (let k = 0; k < power; k++) {
        s.pos = rot90(s.pos, axis, dir);
        s.n = rot90(s.n, axis, dir);
      }
    }
  }
  const facelets = new Array(54).fill(-1);
  for (const s of stickers) {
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

function probeOk(up) {
  const { posOf, idxOf } = tableOf(up);
  for (const key of keys) {
    const [t, f] = key.split(' ');
    const [ak, dir, lk, lv] = SPEC[t[0]];
    const power = t.length === 1 ? 1 : t[1] === '2' ? 2 : 3;
    const axis = AXIS[ak];
    const idx = ak === 'x' ? 0 : ak === 'y' ? 1 : 2;
    const cells = [];
    for (let c = 0; c < 9; c++) {
      const pos = posOf[f][c];
      const inLayer = lk === null ? true : pos[idx] === lv;
      if (!inLayer) { cells.push(c); continue; }
      let np = pos;
      for (let k = 0; k < power; k++) np = rot90(np, axis, dir);
      const src = idxOf[f].get(np.join(','));
      cells.push(src === undefined ? -1 : src);
    }
    // cells[c] = "칸 c에 온 원칸"이 되려면: pos(c)로 오는 cubie = pos(c) 역회전
    const want = PROBE[key];
    const within = cells.every((v) => v >= 0 && v < 9);
    if (want === null) { if (within) return false; continue; }
    if (!within) return false;
    if (cells.join(',') !== want.join(',')) return false;
  }
  return true;
}

const REF = { U: [0, 0, -1], D: [0, 0, 1], F: [0, 1, 0], B: [0, -1, 0], R: [0, 1, 0], L: [0, 1, 0] };
const out = [];
for (let mask = 0; mask < 4096; mask++) {
  const up = {};
  FACES.forEach((f, k) => { up[f] = CAND[f][(mask >> (k * 2)) & 3]; });
  const p = probeOk(up);
  const w = stickerFacelets(up, TOKENS);
  const wOk = w !== null && TOKENS.every((t) => {
    const one = stickerFacelets(up, [t]);
    if (one === null) return false;
    const perm = movePermutation(t);
    return perm.every((v, i) => one[i] === v);
  });
  out.push({ mask, p, wOk, up, sameRef: FACES.every((f) => up[f].join(',') === REF[f].join(',')) });
}
const good = out.filter((r) => r.p && r.wOk);
console.log('P+W 통과 표:', good.length, ' / 4096 (비mirror 제약)');
for (const r of good) {
  console.log('mask=' + r.mask, r.sameRef ? '[centerModel FACE_UP 일치]' : '',
    JSON.stringify(Object.fromEntries(FACES.map((f) => [f, r.up[f]]))));
  console.log('   RIGHT=', JSON.stringify(Object.fromEntries(FACES.map((f) => [f, cross(r.up[f], FACE_NORMAL[f])]))));
}
const ref = good.filter((r) => r.sameRef);
console.log('centerModel FACE_UP 일치 + P+W 통과:', ref.length);
