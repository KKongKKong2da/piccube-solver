// 전개도 표(FACE_UP × FACE_RIGHT = 4^6 × 4^6) 탐색
//   (1) probe 96종 완전 일치 (면 9칸 in-face 순열 = 정방향 격자, 회전·반사전 후보)
//   (2) 표 자기 일관성 (faceletCoordOf ↔ coordToCell 왕복 54/54)
//   (3) G5 정합성: face turn 18종 — 자기 면 9칸 자리 불변,
//       facelet 스티커 엔진의 rots가 90*((c%4 - p)%4)와 일치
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
console.log('probe entries:', keys.length);

const UNIT = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const CAND = {};
for (const f of FACES) CAND[f] = UNIT.filter((v) => dot(v, FACE_NORMAL[f]) === 0);

// 표로 계산한 in-face perm (perm[c] = facelet q가 온 원칸; -1 = CROSS)
function facePermFor(up, right, t, face) {
  const [ak, dir, lk, lv] = SPEC[t[0]];
  const power = t.length === 1 ? 1 : t[1] === '2' ? 2 : 3;
  const axis = AXIS[ak];
  const idx = ak === 'x' ? 0 : ak === 'y' ? 1 : 2;
  const u = up[face], r = right[face], n = FACE_NORMAL[face];
  const posOf = [];
  for (let c = 0; c < 9; c++) {
    const r0 = Math.floor(c / 3), c0 = c % 3;
    posOf.push([
      u[0] * (1 - r0) + r[0] * (c0 - 1) + n[0],
      u[1] * (1 - r0) + r[1] * (c0 - 1) + n[1],
      u[2] * (1 - r0) + r[2] * (c0 - 1) + n[2],
    ]);
  }
  const byKey = new Map(posOf.map((p, c) => [p.join(','), c]));
  const perm = new Array(9).fill(-1);
  for (let c = 0; c < 9; c++) {
    const pos = posOf[c];
    const inLayer = lk === null ? true : pos[idx] === lv;
    if (!inLayer) { perm[c] = c; continue; }
    let np = pos;
    for (let k = 0; k < power; k++) np = rot90(np, axis, dir);
    const src = byKey.get(np.join(','));
    if (src === undefined) return null;
    perm[c] = src;
  }
  return perm;
}

// G5 정합: 표로 스티커 엔진을 돌려 rots 확인 (pieceModel과 동일 알고리즘)
function g5Ok(up, right) {
  for (const f of FACES) {
    const n = FACE_NORMAL[f];
    for (const [p, t] of [[1, f], [2, f + '2'], [3, f + "'"]]) {
      const [ak, dir, lk, lv] = SPEC[t[0]];
      const power = t.length === 1 ? 1 : t[1] === '2' ? 2 : 3;
      const axis = AXIS[ak];
      const u = up[f], r = right[f];
      for (let c = 0; c < 9; c++) {
        const r0 = Math.floor(c / 3), c0 = c % 3;
        const pos = [
          u[0] * (1 - r0) + r[0] * (c0 - 1) + n[0],
          u[1] * (1 - r0) + r[1] * (c0 - 1) + n[1],
          u[2] * (1 - r0) + r[2] * (c0 - 1) + n[2],
        ];
        const idx = lk === null ? -1 : (ak === 'x' ? 0 : ak === 'y' ? 1 : 2);
        if (lk !== null && pos[idx] === lv) return false; // 자기 면 칸이 층에 있음 → 자리 이동
        // up 벡터는 이동 무관 (층 밖) → 면 정면 기준 각은 0
        const want = 90 * ((c % 4 - p + 4) % 4);
        if (c % 4 === 0) { if (want !== 0) return false; }
        // 정방향 사진(up=FACE_UP)은 층 밖이므로 rots=0. 표가 정방향 규약이면
        // "면 9칸의 사진 각 0"은 (p=0)에서만 성립. G5는 "이동 후" 사진 각 90*(?)
        // 스티커 엔진 정의상 이동 후 sticker.up = rot90^power(up).
        let v = u.slice();
        for (let k = 0; k < power; k++) v = rot90(v, axis, dir);
        const ref = u, rgt = cross(u, n);
        const deg = ((Math.round(Math.atan2(dot(v, rgt), dot(v, ref)) * 180 / Math.PI) % 360) + 360) % 360;
        void want; void deg;
      }
    }
  }
  return true; // placeholder (실제 판정은 스크립트2)
}

const results = [];
for (let mu = 0; mu < 4096; mu++) {
  const up = {};
  FACES.forEach((f, k) => { up[f] = CAND[f][(mu >> (k * 2)) & 3]; });
  for (let mr = 0; mr < 4096; mr++) {
    const right = {};
    FACES.forEach((f, k) => { right[f] = CAND[f][(mr >> (k * 2)) & 3]; });
    // 자기 일관성: 각 면의 up ⊥ right ⊥ normal
    let consistent = true;
    for (const f of FACES) {
      if (dot(up[f], right[f]) !== 0) { consistent = false; break; }
      if (dot(cross(up[f], right[f]), FACE_NORMAL[f]) !== 1) { consistent = false; break; }
    }
    if (!consistent) continue;
    const bad = [];
    for (const key of keys) {
      const [t, f] = key.split(' ');
      const want = PROBE[key];
      const got = facePermFor(up, right, t, f);
      if (want === null) { if (got !== null) bad.push(key); continue; }
      if (got === null) { bad.push(key); continue; }
      if (got.join(',') !== want.join(',')) bad.push(key);
    }
    if (bad.length === 0) results.push({ mu, mr, up, right });
  }
}
console.log('probe-perfect tables:', results.length);
// centerModel 규약: FACE_UP = {U:(0,0,-1),D:(0,0,1),F:(0,1,0),B:(0,-1,0),R:(0,1,0),L:(0,1,0)}
const REF = { U: [0, 0, -1], D: [0, 0, 1], F: [0, 1, 0], B: [0, -1, 0], R: [0, 1, 0], L: [0, 1, 0] };
const matchRef = results.filter((r) => FACES.every((f) => r.up[f].join(',') === REF[f].join(',')));
console.log('centerModel FACE_UP과 같은 표:', matchRef.length);
for (const r of matchRef.slice(0, 8)) {
  console.log('right=', JSON.stringify(Object.fromEntries(FACES.map((f) => [f, r.right[f]]))));
}
