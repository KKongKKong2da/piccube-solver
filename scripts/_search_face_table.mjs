// 전개도 3D 표(FACE_UP 후보 4^6 = 4096종)를 movePermutation 실측
// (_out/probe_faceperm.txt)과 전수 대조해 확정한다.
//
// probe 의미: "t f (r0,c0) ..." = movePermutation(t)[fi*9+c] - fi*9 = (r0,c0)
//   즉 "칸 c에 온 facelet의 원칸". CROSS는 그 면이 층 밖 facelet을 받는 이동.
//
// 표 검증 (forward 방식으로)
//   원칸 s의 facelet이 이동을 적용해 도착한 칸 = fwd[s].
//   fwd[s] = 원칸 s의 pos를 축·부호로 회전한 좌표가 놓인 칸 (층 밖은 s).
//   probe가 요구하는 inverse는 fwd의 역순열 (inverse[fwd[s]] = s).
//   면이 CROSS를 받으려면 fwd[s] = -1 (면 밖 좌표)가 존재해야 한다.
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

// probe 파싱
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
console.log('probe entries:', Object.keys(PROBE).length);

// 면 법선에 수직인 축 정렬 단위벡터 4종 (정방향 up 후보)
const UNIT = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const UP_CAND = {};
for (const f of FACES) {
  UP_CAND[f] = UNIT.filter((v) => dot(v, FACE_NORMAL[f]) === 0);
  if (UP_CAND[f].length !== 4) throw new Error('bad candidates for ' + f);
}

function modelInverse(up, t, face) {
  const [ak, dir, lk, lv] = SPEC[t[0]];
  const power = t.length === 1 ? 1 : t[1] === '2' ? 2 : 3;
  const axis = AXIS[ak];
  const idx = ak === 'x' ? 0 : ak === 'y' ? 1 : 2;
  const u = up[face], n = FACE_NORMAL[face];
  const right = cross(u, n);
  const posOf = [];
  for (let c = 0; c < 9; c++) {
    const r0 = Math.floor(c / 3), c0 = c % 3;
    posOf.push([
      u[0] * (1 - r0) + right[0] * (c0 - 1) + n[0],
      u[1] * (1 - r0) + right[1] * (c0 - 1) + n[1],
      u[2] * (1 - r0) + right[2] * (c0 - 1) + n[2],
    ]);
  }
  const byKey = new Map(posOf.map((p, c) => [p.join(','), c]));
  const fwd = new Array(9).fill(-1);
  for (let s = 0; s < 9; s++) {
    const pos = posOf[s];
    const inLayer = lk === null ? true : pos[idx] === lv;
    if (!inLayer) { fwd[s] = s; continue; }
    let np = pos;
    for (let k = 0; k < power; k++) np = rot90(np, axis, dir);
    const dst = byKey.get(np.join(','));
    fwd[s] = dst === undefined ? -1 : dst;
  }
  if (fwd.some((v) => v < 0)) return null; // CROSS
  const inv = new Array(9).fill(-1);
  for (let s = 0; s < 9; s++) inv[fwd[s]] = s;
  if (inv.some((v) => v < 0)) return null; // 층 내 칸이 면 밖으로 가는 경우 등
  return inv;
}

const keys = Object.keys(PROBE);
const results = [];
for (let mask = 0; mask < 4096; mask++) {
  const up = {};
  FACES.forEach((f, k) => { up[f] = UP_CAND[f][(mask >> (k * 2)) & 3]; });
  const bad = [];
  for (const key of keys) {
    const [t, f] = key.split(' ');
    const want = PROBE[key];
    const got = modelInverse(up, t, f);
    if (want === null) { if (got !== null) bad.push(key + ' want CROSS got ' + JSON.stringify(got)); continue; }
    if (got === null) { bad.push(key + ' want cells got CROSS'); continue; }
    for (let c = 0; c < 9; c++) {
      if (got[c] !== want[c]) {
        bad.push(key + ' c' + c + ' want(' + Math.floor(want[c] / 3) + ',' + want[c] % 3 + ') got(' + Math.floor(got[c] / 3) + ',' + got[c] % 3 + ')');
        break;
      }
    }
  }
  results.push({ mask, nbad: bad.length, bad: bad.slice(0, 3), up });
}
results.sort((a, b) => a.nbad - b.nbad);
for (const r of results.slice(0, 6)) {
  console.log('mask=' + r.mask, 'bad=' + r.nbad, JSON.stringify(r.up), r.nbad ? JSON.stringify(r.bad) : 'PERFECT');
}
const perfect = results.filter((r) => r.nbad === 0);
console.log('PERFECT count:', perfect.length);
for (const r of perfect) {
  console.log('FACE_UP   =', JSON.stringify(Object.fromEntries(FACES.map((f) => [f, r.up[f]]))));
  console.log('FACE_RIGHT=', JSON.stringify(Object.fromEntries(FACES.map((f) => [f, cross(r.up[f], FACE_NORMAL[f])]))));
}
