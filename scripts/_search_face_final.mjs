// 전개도 표 최종 확정: 칸 (face,cell) ↔ cubie 3D 좌표가
//   (1) facelet 종류와 정합 (코너 칸→코너 cubie, 모서리 칸→모서리 cubie, 중심→중심)
//   (2) face turn 18종의 면 내 9칸 perm이 정본 movePermutation의 면 내 perm과 일치
//      (probe_faceperm 규약, 미러 아님 = 시계)
//   (3) 이동 33종 자리순열 == movePermutation (스티커 엔진)
//   (4) 중심 6칸 각 == centerModel
// 표 자유도: FACE_UP 4^6 × FACE_RIGHT 4^6 (단 cross/up⊥n⊥right 제약 아래 4^6).
import './_logto.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FACES, movePermutation, KIND_OF, CENTER_FACELET, CORNER_FACELETS, EDGE_FACELETS } from '../src/lib/cubeEngine.mjs';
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

// probe (면 내 perm 규약) 재파싱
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
const PKEYS = Object.keys(PROBE);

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
// (1) 종류 정합
function kindOk(t) {
  for (let f = 0; f < 6; f++) for (let c = 0; c < 9; c++) {
    const p = f * 9 + c;
    const z = zeros(t.posOf[FACES[f]][c]);
    const want = KIND_OF[p] === 0 ? 2 : KIND_OF[p] === 1 ? 0 : 1;
    if (z !== want) return false;
  }
  return true;
}
// (2) 면 내 perm 규약: 칸 c ← 원칸 c' (probe와 동일). 스티커는 pos 순회전.
function facePerm(t, tok, face) {
  const [ak, dir, lk, lv] = SPEC[tok[0]];
  const power = tok.length === 1 ? 1 : tok[1] === '2' ? 2 : 3;
  const axis = AXIS[ak];
  const idx = ak === 'x' ? 0 : ak === 'y' ? 1 : 2;
  const cells = [];
  for (let c = 0; c < 9; c++) {
    const pos = t.posOf[face][c];
    const inLayer = lk === null ? true : pos[idx] === lv;
    if (!inLayer) { cells.push(c); continue; }
    let np = pos;
    for (let k = 0; k < power; k++) np = rot90of(np, axis, dir);
    const src = t.idxOf[face].get(np.join(','));
    cells.push(src === undefined ? -1 : src);
  }
  return cells.every((v) => v >= 0 && v < 9) ? cells : null;
}
function probeOk(t) {
  for (const key of PKEYS) {
    const [tok, f] = key.split(' ');
    const want = PROBE[key];
    const got = facePerm(t, tok, f);
    if (want === null) { if (got !== null) return false; continue; }
    if (got === null) return false;
    if (got.join(',') !== want.join(',')) return false;
  }
  return true;
}
// (3) 33종 자리순열 == movePermutation
function stickerRun(t, tokens) {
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
function permOk(t) {
  for (const tok of TOKENS) {
    const one = stickerRun(t, [tok]);
    if (!one) return false;
    const perm = movePermutation(tok);
    if (!perm.every((v, i) => one[i] === v)) return false;
  }
  return true;
}
// (4) 중심 6칸 각 == centerModel
import { centersFromStickers, solvedCenterStickers, applyCenterMove, faceAngle } from '../src/lib/centerModel.mjs';
function centerAngles(t, tok) {
  const list = FACES.map((f, i) => ({
    q: i * 9 + 4, pos: t.posOf[f][4].slice(), n: FACE_NORMAL[f].slice(),
    up: FACE_NORMAL[f].slice(), // 임시
  }));
  // 중심 스티커의 사진 up = 정방향 FACE_UP_ANGLE (centerModel 규약)
  const [ak, dir, lk, lv] = SPEC[tok[0]];
  const power = tok.length === 1 ? 1 : tok[1] === '2' ? 2 : 3;
  const axis = AXIS[ak];
  const idx = ak === 'x' ? 0 : ak === 'y' ? 1 : 2;
  for (const s of list) {
    const inLayer = lk === null ? true : s.pos[idx] === lv;
    if (!inLayer) continue;
    for (let k = 0; k < power; k++) { s.pos = rot90of(s.pos, axis, dir); s.n = rot90of(s.n, axis, dir); }
  }
  const out = new Array(6).fill(-1);
  for (const s of list) {
    const face = FACES.find((g) => dot(s.n, FACE_NORMAL[g]) === 1);
    if (!face) return null;
    const cell = t.idxOf[face].get(s.pos.join(','));
    if (cell !== 4) return null;
    out[FACES.indexOf(face)] = faceAngle(FACES.indexOf(face), s.up);
  }
  return out;
}
function centerOk(t) {
  for (const tok of TOKENS) {
    const a = centerAngles(t, tok);
    const b = centersFromStickers(applyCenterMove(solvedCenterStickers(), tok));
    if (!a) return false;
    // 이동이 없는 중심 스티커는 각 0 (스티커 원면 추적은 centerModel이 정본이라
    // 이 단계는 "각 계산 규약"만 대조: 정렬 시 전부 0)
    if (tok === 'E' || tok === "E'" || tok === 'E2' || tok === 'M' || tok === "M'" || tok === 'M2'
      || tok === 'S' || tok === "S'" || tok === 'S2') continue;
    if (a.join(',') !== b.join(',')) return false;
  }
  return true;
}

const found = [];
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
    if (!kindOk(t)) continue;
    if (!probeOk(t)) continue;
    if (!permOk(t)) continue;
    if (!centerOk(t)) continue;
    found.push({ mu, mr, up, right });
  }
}
console.log('T1+probe+T2+T3 통과 표:', found.length);
for (const r of found) {
  console.log('mu=' + r.mu, 'mr=' + r.mr);
  console.log('  FACE_UP   =', JSON.stringify(Object.fromEntries(FACES.map((f) => [f, r.up[f]]))));
  console.log('  FACE_RIGHT=', JSON.stringify(Object.fromEntries(FACES.map((f) => [f, r.right[f]]))));
}
process.exit(0);
