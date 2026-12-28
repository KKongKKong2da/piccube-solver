// 3D 기하 정본 (중심 엔진·조각 방향 엔진·시뮬레이터가 공유)
//   세계 좌표: x=R면 바깥, y=U면 바깥, z=F면 바깥
//   90도 회전은 Rodrigues: v' = dir*(axis×v) + axis*(axis·v)
//
// 기하 정의는 이 파일 한 곳에만 존재한다 (규칙 4).
// 전개도 3D 표(FACE_UP/FACE_RIGHT)는 _out/probe_faceperm.txt의
// movePermutation 실측 순열(면 9칸)과 G1로 전수 대조 확정했다.

export const FACES = ['U', 'R', 'F', 'D', 'L', 'B'];
export const faceIndexOf = (letter) => FACES.indexOf(letter);

export const V = (x, y, z) => [x, y, z];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

export const FACE_NORMAL = {
  U: V(0, 1, 0), R: V(1, 0, 0), F: V(0, 0, 1),
  D: V(0, -1, 0), L: V(-1, 0, 0), B: V(0, 0, -1),
};

// 전개도(십자가 1/2345/6, 중심 F)에서 면을 정면에 놓았을 때의 "위쪽"
export const FACE_UP = {
  U: V(0, 0, -1), D: V(0, 0, 1), F: V(0, 1, 0),
  B: V(0, -1, 0), R: V(0, 1, 0), L: V(0, 1, 0),
};
// 전개도 열+ 방향 (row-major 칸 c = 3*r0 + c0의 c0+)
export const FACE_RIGHT = {
  U: V(1, 0, 0), D: V(-1, 0, 0), F: V(-1, 0, 0),
  B: V(1, 0, 0), R: V(0, 0, -1), L: V(0, 0, 1),
};

export const AXIS = { x: V(1, 0, 0), y: V(0, 1, 0), z: V(0, 0, 1) };

export function rot90of(v, axis, dir) {
  const c = cross(axis, v);
  const a = dot(axis, v);
  return [dir * c[0] + axis[0] * a, dir * c[1] + axis[1] * a, dir * c[2] + axis[2] * a];
}

// 면 정면에서 본 시계 각 (시계 = right 방향, right = up × normal)
export function faceAngle(faceIdx, up) {
  const face = FACES[faceIdx];
  const n = FACE_NORMAL[face];
  const ref = FACE_UP[face];
  const right = cross(ref, n);
  const deg = Math.round((Math.atan2(dot(up, right), dot(up, ref)) * 180) / Math.PI);
  const a = ((deg % 360) + 360) % 360;
  if (a % 90 !== 0) throw new Error('non-90 angle ' + a + ' on face ' + face);
  return a;
}

// 이동의 축·부호 (dir=+1은 right-hand 축방향 90). G1/G3으로 확정된 표.
export const TOKEN_AXIS = {
  U: ['y', -1], D: ['y', 1], R: ['x', -1], L: ['x', 1], F: ['z', -1], B: ['z', 1],
  E: ['y', 1], M: ['x', 1], S: ['z', -1],
  x: ['x', -1], y: ['y', -1], z: ['z', -1],
};
export const AXIS_FACE = { E: ['U', 'D'], M: ['R', 'L'], S: ['F', 'B'] };

export const tokenPower = (token) => {
  if (token.length === 1) return 1;
  if (token[1] === '2') return 2;
  if (token[1] === "'") return 3;
  throw new Error('bad token ' + token);
};

// 이동 층 (통째회전 = null: 전부)
export const AXIS_LAYER = {
  U: ['y', 1], D: ['y', -1], R: ['x', 1], L: ['x', -1], F: ['z', 1], B: ['z', -1],
  E: ['y', 0], M: ['x', 0], S: ['z', 0],
  x: null, y: null, z: null,
};

// 전개도 칸 (face, cell) → cubie 3D 좌표
export function faceletCoordOf(face, cell) {
  const r0 = Math.floor(cell / 3), c0 = cell % 3;
  const up = FACE_UP[face], right = FACE_RIGHT[face], n = FACE_NORMAL[face];
  return [
    up[0] * (1 - r0) + right[0] * (c0 - 1) + n[0],
    up[1] * (1 - r0) + right[1] * (c0 - 1) + n[1],
    up[2] * (1 - r0) + right[2] * (c0 - 1) + n[2],
  ];
}

export function faceletCoord(q) {
  return faceletCoordOf(FACES[Math.floor(q / 9)], q % 9);
}

export function coordToCell(face, pos) {
  for (let cell = 0; cell < 9; cell++) {
    const p = faceletCoordOf(face, cell);
    if (p[0] === pos[0] && p[1] === pos[1] && p[2] === pos[2]) return cell;
  }
  return -1;
}

export function faceletInitial(q) {
  const face = FACES[Math.floor(q / 9)];
  return {
    pos: faceletCoord(q),
    normal: FACE_NORMAL[face].slice(),
    up: FACE_UP[face].slice(),
  };
}

export function rotateTriple(v, axis, dir, power) {
  let out = v.slice();
  for (let k = 0; k < power; k++) out = rot90of(out, axis, dir);
  return out;
}

export function inLayerCheck(axisKey, layerValue, pos) {
  if (axisKey === null) return true;
  const idx = axisKey === 'x' ? 0 : axisKey === 'y' ? 1 : 2;
  return pos[idx] === layerValue;
}
