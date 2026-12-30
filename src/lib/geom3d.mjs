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

// 전개도(십자가 1/2345/6, 중심 F) 규약 — 칸 표와 각도 표
//
// [칸 표] FACE_UP·FACE_RIGHT = 전개도 칸 (face, cell) ↔ 3D cubie 좌표 대응.
//   확정 근거 (전부 전수 실측):
//   ① 칸 p의 cubie 좌표 종류가 KIND_OF[p]와 일치 (코너 칸 4·모서리 칸 4·중심 칸 1).
//      전개도 격자는 면 법선 기준으로 항상 (0,0)(0,2)(2,0)(2,2)=코너, (0,1)(1,0)(1,2)(2,1)=
//      모서리, (1,1)=중심이고, 이는 4^6 후보 전부에서 자동 성립 (실측 _out/final2.txt).
//   ② 격자 자기일관성 FACE_RIGHT == cross(FACE_UP, FACE_NORMAL) (파일 하단 단언).
//      전개도 4^6 후보 중 이 제약과 ①을 동시에 만족 = 4096종 전부.
//   ③ 스티커 엔진의 자리 순열이 cubeEngine.movePermutation 33종(face 18·slice 9·
//      통째 6)과 전수 일치 (_out/diag_w.txt 표 search: 33종 전수 통과 표 1종).
//   ④ 중심 6칸 사진각 == centerModel(center 캡 정본, S3-0 green) 33/33 (_out/v19.txt G1).
//   ⑤ 왕복 1000회·경로무관(4수 전수 10만종 충돌 5.8만쌍 상이 0)·slice 1000종 (_out/v19.txt).
export const FACE_UP = {
  U: V(0, 0, -1), D: V(0, 0, 1), F: V(0, 1, 0),
  B: V(0, 1, 0), R: V(0, 1, 0), L: V(0, 1, 0),
};
export const FACE_RIGHT = {
  U: V(1, 0, 0), D: V(1, 0, 0), F: V(1, 0, 0),
  B: V(-1, 0, 0), R: V(0, 0, -1), L: V(0, 0, 1),
};

// [각도 표] FACE_UP_ANGLE = 사진 0도 기준선. 중심 캡 엔진(centerModel, S3-0 green)과
//   동일 좌표계를 쓰기 위한 정본 (S3 검증·복원 테이블 키가 이 규약).
//   칸 표 FACE_UP과 B면에서 180도 어긋나고, faceAngle는 이 규약만 쓴다.
export const FACE_UP_ANGLE = {
  U: V(0, 0, -1), D: V(0, 0, 1), F: V(0, 1, 0),
  B: V(0, -1, 0), R: V(0, 1, 0), L: V(0, 1, 0),
};

export const AXIS = { x: V(1, 0, 0), y: V(0, 1, 0), z: V(0, 0, 1) };

export function rot90of(v, axis, dir) {
  const c = cross(axis, v);
  const a = dot(axis, v);
  return [dir * c[0] + axis[0] * a, dir * c[1] + axis[1] * a, dir * c[2] + axis[2] * a];
}

// 면 정면에서 본 시계 각 (시계 = right 방향, right = up × normal)
//   기준선은 중심 캡 정본 규약(FACE_UP_ANGLE).
export function faceAngle(faceIdx, up) {
  const face = FACES[faceIdx];
  const n = FACE_NORMAL[face];
  const ref = FACE_UP_ANGLE[face];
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
    up: FACE_UP_ANGLE[face].slice(),
  };
}

export function rotateTriple(v, axis, dir, power) {
  let out = v.slice();
  for (let k = 0; k < power; k++) out = rot90of(out, axis, dir);
  return out;
}

// ── facelet 테이블 (cubejs lib/cube.js의 centerFacelet / cornerFacelet / edgeFacelet) ──
//   조각 기하 정의이므로 기하 정본인 이 파일에 둔다 (규칙 4).
export const CENTER_FACELET = [4, 13, 22, 31, 40, 49];
export const CORNER_FACELETS = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
];
export const EDGE_FACELETS = [
  [5, 10], [7, 19], [3, 37], [1, 46],
  [32, 16], [28, 25], [30, 43], [34, 52],
  [23, 12], [21, 41], [50, 39], [48, 14],
];

// facelet p의 종류: 0 중심, 1 코너, 2 모서리
export const KIND_OF = new Array(54).fill(-1);
CENTER_FACELET.forEach((p) => { KIND_OF[p] = 0; });
CORNER_FACELETS.flat().forEach((p) => { KIND_OF[p] = 1; });
EDGE_FACELETS.flat().forEach((p) => { KIND_OF[p] = 2; });

// facelet q가 정방향에서 속한 코너/모서리 index
export const CORNER_OF = new Array(54).fill(-1);
CORNER_FACELETS.forEach((c, i) => c.forEach((p) => { CORNER_OF[p] = i; }));
export const EDGE_OF = new Array(54).fill(-1);
EDGE_FACELETS.forEach((c, i) => c.forEach((p) => { EDGE_OF[p] = i; }));

export function inLayerCheck(axisKey, layerValue, pos) {
  if (axisKey === null) return true;
  const idx = axisKey === 'x' ? 0 : axisKey === 'y' ? 1 : 2;
  return pos[idx] === layerValue;
}

// 전개도 칸 표 자기 일관성 단언 (로더 시점): FACE_RIGHT == cross(FACE_UP, FACE_NORMAL)
for (const f of FACES) {
  const w = cross(FACE_UP[f], FACE_NORMAL[f]);
  const g = FACE_RIGHT[f];
  if (w[0] !== g[0] || w[1] !== g[1] || w[2] !== g[2]) {
    throw new Error('geom3d FACE_RIGHT[' + f + '] != cross(FACE_UP, FACE_NORMAL)');
  }
}
