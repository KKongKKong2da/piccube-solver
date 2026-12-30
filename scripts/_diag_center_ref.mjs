// 표 (mask 2211) 후보로 중심각 == centerModel 전수 대조
// centerModel 규약 FACE_UP: {U:(0,0,-1),D:(0,0,1),F:(0,1,0),B:(0,-1,0),R:(0,1,0),L:(0,1,0)}
// 후보 표 FACE_UP:          {U:(0,0,-1),D:(0,0,1),F:(0,1,0),B:(0, 1,0),R:(0,1,0),L:(0,1,0)}
//   → B면만 정방향 규약이 반대.
// 비교: 스티커 엔진 중심 6개 각 vs centerModel centers
import { FACES } from '../src/lib/cubeEngine.mjs';
import { FACE_NORMAL, cross, dot } from '../src/lib/geom3d.mjs';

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
const UP = { U: [0, 0, -1], D: [0, 0, 1], F: [0, 1, 0], B: [0, 1, 0], R: [0, 1, 0], L: [0, 1, 0] };
const REF = { U: [0, 0, -1], D: [0, 0, 1], F: [0, 1, 0], B: [0, -1, 0], R: [0, 1, 0], L: [0, 1, 0] };

function faceAngle(up, face, v) {
  const n = FACE_NORMAL[face];
  const ref = up[face], rgt = cross(ref, n);
  const deg = Math.round(Math.atan2(dot(v, rgt), dot(v, ref)) * 180 / Math.PI);
  return ((deg % 360) + 360) % 360;
}

// 중심 스티커 6개: {slot(face), up(사진 화살표)}
function centerAngles(upSet, tokens, useFaceAngleUp) {
  let st = FACES.map((f) => ({ slot: f, up: upSet[f].slice() }));
  for (const t of tokens) {
    const [ak, dir, lk, lv] = SPEC[t[0]];
    const power = t.length === 1 ? 1 : t[1] === '2' ? 2 : 3;
    const axis = AXIS[ak];
    const isFace = FACES.includes(t[0]);
    const axisFace = { E: ['U', 'D'], M: ['R', 'L'], S: ['F', 'B'] }[t[0]] || null;
    st = st.map((s) => {
      let u = s.up;
      const arrowAffected = isFace ? (s.slot === t[0]) : axisFace ? (!axisFace.includes(s.slot)) : true;
      if (arrowAffected) for (let k = 0; k < power; k++) u = rot90(u, axis, dir);
      let slot = s.slot;
      if (!isFace) {
        let n = FACE_NORMAL[s.slot];
        for (let k = 0; k < power; k++) n = rot90(n, axis, dir);
        slot = FACES.find((g) => dot(FACE_NORMAL[g], n) === 1);
      }
      return { slot, up: u };
    });
  }
  const bySlot = new Map(st.map((s) => [s.slot, s.up]));
  return FACES.map((f) => faceAngle(upSet, f, bySlot.get(f)));
}

const TOKENS = [...FACES.flatMap((f) => [f, f + "'", f + '2']),
  'E', "E'", 'E2', 'M', "M'", 'M2', 'S', "S'", 'S2', 'x', "x'", 'y', "y'", 'z', "z'"];

let same = 0;
for (const t of TOKENS) {
  const a = centerAngles(UP, [t]);
  const b = centerAngles(REF, [t]);
  if (a.join(',') === b.join(',')) same++;
  else console.log('center angle differs', t, 'cand=' + a.join(','), 'ref=' + b.join(','));
}
console.log('중심각 centerModel 규약과 동일:', same, '/', TOKENS.length);

// 전개도 정방향 0도 규약 비교 (정렬 상태에서 각 0)
console.log('정렬 시 후보 표 각', centerAngles(UP, []), '참조 표 각', centerAngles(REF, []));
