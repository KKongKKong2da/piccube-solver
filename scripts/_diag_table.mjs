// 표 1종(mask 966)으로 이동별 면 내 순열을 만들어 probe와 칸 단위로 비교한다.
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
const UP = { U: [0, 0, -1], R: [0, 1, 0], F: [0, 1, 0], D: [0, 0, 1], L: [0, 1, 0], B: [0, -1, 0] };

function cellsOf(face) {
  const up = UP[face], n = FACE_NORMAL[face];
  const right = cross(up, n);
  const out = [];
  for (let c = 0; c < 9; c++) {
    const r0 = Math.floor(c / 3), c0 = c % 3;
    out.push([
      up[0] * (1 - r0) + right[0] * (c0 - 1) + n[0],
      up[1] * (1 - r0) + right[1] * (c0 - 1) + n[1],
      up[2] * (1 - r0) + right[2] * (c0 - 1) + n[2],
    ]);
  }
  return out;
}
// forward: 원칸 s의 facelet이 이동 후 오는 칸
function forward(face, t) {
  const [ak, dir, lk, lv] = SPEC[t[0]];
  const axis = AXIS[ak];
  const idx = ak === 'x' ? 0 : ak === 'y' ? 1 : 2;
  const power = t.length === 1 ? 1 : t[1] === '2' ? 2 : 3;
  const cells = cellsOf(face);
  const byKey = new Map(cells.map((p, c) => [p.join(','), c]));
  const out = [];
  for (let c = 0; c < 9; c++) {
    const pos = cells[c];
    const inLayer = lk === null ? true : pos[idx] === lv;
    if (!inLayer) { out.push(c); continue; }
    let np = pos;
    for (let k = 0; k < power; k++) np = rot90(np, axis, dir);
    const dst = byKey.get(np.join(','));
    out.push(dst === undefined ? -1 : dst);
  }
  return out;
}

for (const t of ['U', "U'", 'U2', 'R', 'E', 'x']) {
  console.log('== move', t);
  for (const f of FACES) {
    const fwd = forward(f, t);
    const crossFlag = fwd.some((v) => v === -1);
    console.log(' ', f, crossFlag ? 'CROSS' : fwd.map((v) => `(${Math.floor(v / 3)},${v % 3})`).join(' '));
  }
}
console.log('probe U U want: (2,0) (1,0) (0,0) (2,1) (1,1) (0,1) (2,2) (1,2) (0,2)');
