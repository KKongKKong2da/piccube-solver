// 표 후보 (FACE_UP 4^6 × FACE_RIGHT 4^6)를 3중 게이트로 탐색한다.
//  P: probe 96종 (면 9칸 in-face 순열) 완전 일치
//  C: 자기 일관성 up ⊥ right, cross(up,right)==normal
//  G: G5 — 표로 스티커 엔진을 돌렸을 때 face turn 18종이
//     "자기 면 9칸 자리 불변 + 사진각 (180 - 90*p) % 360" (p = face turn 수) 만족
//     (probe가 확정한 물리 규약: 시계 face turn은 사진 반시계 90 — probe U2 180 대칭)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FACES } from '../src/lib/cubeEngine.mjs';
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

const UNIT = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const CAND = {};
for (const f of FACES) CAND[f] = UNIT.filter((v) => dot(v, FACE_NORMAL[f]) === 0);

function geom(up, right) {
  const g = {};
  for (const f of FACES) {
    const n = FACE_NORMAL[f], u = up[f], r = right[f];
    const posOf = [];
    for (let c = 0; c < 9; c++) {
      const r0 = Math.floor(c / 3), c0 = c % 3;
      posOf.push([
        u[0] * (1 - r0) + r[0] * (c0 - 1) + n[0],
        u[1] * (1 - r0) + r[1] * (c0 - 1) + n[1],
        u[2] * (1 - r0) + r[2] * (c0 - 1) + n[2],
      ]);
    }
    g[f] = { posOf, byKey: new Map(posOf.map((p, c) => [p.join(','), c])) };
  }
  return g;
}

function facePerm(g, t, face) {
  const [ak, dir, lk, lv] = SPEC[t[0]];
  const power = t.length === 1 ? 1 : t[1] === '2' ? 2 : 3;
  const axis = AXIS[ak];
  const idx = ak === 'x' ? 0 : ak === 'y' ? 1 : 2;
  const { posOf, byKey } = g[face];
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

function faceAngleWith(up, right, face, v) {
  const n = FACE_NORMAL[face];
  const ref = up[face], rgt = cross(ref, n);
  const deg = Math.round(Math.atan2(dot(v, rgt), dot(v, ref)) * 180 / Math.PI);
  return ((deg % 360) + 360) % 360;
}

function g5Check(up, right) {
  const g = geom(up, right);
  for (const f of FACES) {
    const [ak, dir] = SPEC[f];
    const axis = AXIS[ak];
    for (const [p, t] of [[1, f], [2, f + '2'], [3, f + "'"]]) {
      const power = t.length === 1 ? 1 : 2;
      for (let c = 0; c < 9; c++) {
        let v = up[f].slice();
        for (let k = 0; k < power; k++) v = rot90(v, axis, dir);
        const a = faceAngleWith(up, right, f, v);
        if (a !== (180 - 90 * p + 360) % 360) return false;
      }
    }
  }
  return true;
}

const results = [];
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
    const g = geom(up, right);
    const bad = [];
    for (const key of keys) {
      const [t, f] = key.split(' ');
      const want = PROBE[key];
      const got = facePerm(g, t, f);
      if (want === null) { if (got !== null) bad.push(key); continue; }
      if (got === null) { bad.push(key); continue; }
      if (got.join(',') !== want.join(',')) bad.push(key);
    }
    if (bad.length === 0 && g5Check(up, right)) results.push({ mu, mr, up, right });
  }
}
console.log('probe+G5 perfect tables:', results.length);
const REF = { U: [0, 0, -1], D: [0, 0, 1], F: [0, 1, 0], B: [0, -1, 0], R: [0, 1, 0], L: [0, 1, 0] };
for (const r of results) {
  const sameRef = FACES.every((f) => r.up[f].join(',') === REF[f].join(','));
  console.log('FACE_UP', JSON.stringify(Object.fromEntries(FACES.map((f) => [f, r.up[f]]))),
    sameRef ? '<= centerModel FACE_UP과 동일' : '');
  console.log('FACE_RIGHT', JSON.stringify(Object.fromEntries(FACES.map((f) => [f, r.right[f]]))));
  console.log('cross(up,n)=right?', FACES.map((f) =>
    cross(r.up[f], FACE_NORMAL[f]).join(',') === r.right[f].join(',') ? f + 'Y' : f + 'N').join(' '));
}
