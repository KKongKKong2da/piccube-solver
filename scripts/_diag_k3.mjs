// K3 판정 근거 측정: 스티커엔진의 중심 6칸 각과 centerModel(정본) 33종 전수 대조.
// A = 현행 규약(중심칸은 자기 자리 고정, 층에 들면 up만 회전)
// B = 확장(중심 cubie도 층회전: pos·normal·up 회전 → 도착 면 기준 각)
import '../scripts/_logto.mjs';
import { FACES } from '../src/lib/cubeEngine.mjs';
import { FACE_NORMAL, dot, FACE_UP_ANGLE, faceAngle } from '../src/lib/geom3d.mjs';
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
const TOKENS = [...FACES.flatMap((f) => [f, f + "'", f + '2']),
  'E', "E'", 'E2', 'M', "M'", 'M2', 'S', "S'", 'S2', 'x', "x'", 'y', "y'", 'z', "z'"];

function centerAnglesA(t) {
  const [ak, dir, lk, lv] = SPEC[t[0]];
  const power = t.length === 1 ? 1 : t[1] === '2' ? 2 : 3;
  const axis = AXIS[ak];
  const idx = ak === 'x' ? 0 : ak === 'y' ? 1 : 2;
  return FACES.map((f) => {
    const pos = FACE_NORMAL[f];
    const inLayer = lk === null || pos[idx] === lv;
    let up = FACE_UP_ANGLE[f];
    if (inLayer) for (let k = 0; k < power; k++) up = rot90(up, axis, dir);
    return faceAngle(FACES.indexOf(f), up);
  });
}

function centerAnglesB(t) {
  const [ak, dir, lk, lv] = SPEC[t[0]];
  const power = t.length === 1 ? 1 : t[1] === '2' ? 2 : 3;
  const axis = AXIS[ak];
  const idx = ak === 'x' ? 0 : ak === 'y' ? 1 : 2;
  const out = new Array(6).fill(-1);
  for (let fi = 0; fi < 6; fi++) {
    let pos = FACE_NORMAL[FACES[fi]].slice();
    let nrm = FACE_NORMAL[FACES[fi]].slice();
    let up = FACE_UP_ANGLE[FACES[fi]].slice();
    if (lk === null || pos[idx] === lv) {
      for (let k = 0; k < power; k++) {
        pos = rot90(pos, axis, dir);
        nrm = rot90(nrm, axis, dir);
        up = rot90(up, axis, dir);
      }
    }
    const destFace = FACES.find((g) => dot(nrm, FACE_NORMAL[g]) === 1);
    const di = FACES.indexOf(destFace);
    out[di] = faceAngle(di, up);
  }
  return out;
}

const REF = {};
for (const t of TOKENS) REF[t] = centersFromStickers(applyCenterMove(solvedCenterStickers(), t));

let aOk = 0, bOk = 0;
const aBad = [], bBad = [];
for (const t of TOKENS) {
  const a = centerAnglesA(t), b = centerAnglesB(t), r = REF[t];
  if (a.join(',') === r.join(',')) aOk++; else aBad.push(t + ':A=' + a.join(',') + ' ref=' + r.join(','));
  if (b.join(',') === r.join(',')) bOk++; else bBad.push(t + ':B=' + b.join(',') + ' ref=' + r.join(','));
}
console.log('규약 A(중심칸 자리고정, 현행) == centerModel :', aOk, '/ 33');
aBad.slice(0, 6).forEach((x) => console.log('  A', x));
console.log('규약 B(중심 cubie 자리회전 포함) == centerModel :', bOk, '/ 33');
bBad.slice(0, 8).forEach((x) => console.log('  B', x));
console.log('done');
