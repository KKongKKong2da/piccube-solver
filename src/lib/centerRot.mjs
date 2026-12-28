// 중심 회전 정본 엔진 (그림큐브 후처리 S3의 전제).
//
// 상태 = 6개 중심 스티커 각각의 (자리, 절대 3D 방향 normal/up).
// 렌더 시에는 "면 자리 p에 놓인 스티커가 그 면 뷰에서 몇 도 회전했는가"를 낸다.
//
// 물리
//   face turn: 자기 면 중심 스티커는 제자리에 남고 그 면 뷰에서 시계 90도.
//     나머지 5면 중심 스티커는 전혀 영향 없음.
//   slice(E,M,S): 정중앙 층 회전. 축 정면 2면(U,D of M 등)의 중심 스티커는
//     정중앙 층에 속하지 않으므로 무관. 나머지 4면 중심 스티커는 층과 함께
//     순환한다: 스티커의 절대 방향(normal,up)은 회전 축으로 90도 회전하고,
//     자리도 cubejs center permutation대로 이동한다.
//   통째 회전(x,y,z): 큐브 전체 회전. 6개 스티커 전부 절대 방향 회전 +
//     자리 이동 (cubejs center permutation).
//
// 좌표계(우측) x=+R,y=+U,z=+F.
//   normal: U(0,1,0) R(1,0,0) F(0,0,1) D(0,-1,0) L(-1,0,0) B(0,0,-1)
//   전개도(1 / 2345 / 6, 중심 F) 정방향 up: U(0,0,-1) D(0,0,1) F,R,L,B(0,1,0)
//
// 축·부호 (우측나사 +는 축 방향 90도), 합성 항등식 x=R M' L', y=U E' D',
// z=F S B' (cubejs源码)과 face turn의 물리 방향에서 파생:
//   U = y축 -1 (위에서 본 시계) / D = y축 +1
//   R = x축 +1 / L = x축 -1
//   F = z축 +1 / B = z축 -1
//   x = x축 +1 / y = y축 -1 / z = z축 +1
//   M = x축 +1 / E = y축 -1 / S = z축 +1
//
// 각도 정의: 면 정면에서 본 시계방향 0/90/180/270.
//
// 검증 (scripts/verify_center.mjs):
//   1) face turn 1회 = 자기 면만 90 / 4회 = 0
//   2) slice 4회 = 0, slice 축 정면 2면은 0도
//   3) 통째 회전 1회 = 6면 전부 90/270, 4회 = 0
//   4) x = R M' L', y = U E' D', z = F S B' 결과 완전 일치
//   5) 랜덤 alg: 스티커 6개 정각, 각도 90 단위
//   6) (M E M' E')^4 = 0

import Cube from 'cubejs';

export const FACES = ['U', 'R', 'F', 'D', 'L', 'B'];
export const faceIndex = (f) => FACES.indexOf(f);

const V = (x, y, z) => [x, y, z];
export const FACE_NORMAL = {
  U: V(0, 1, 0), R: V(1, 0, 0), F: V(0, 0, 1),
  D: V(0, -1, 0), L: V(-1, 0, 0), B: V(0, 0, -1),
};
export const FACE_UP = {
  U: V(0, 0, -1), R: V(0, 1, 0), F: V(0, 1, 0),
  D: V(0, 0, 1), L: V(0, 1, 0), B: V(0, 1, 0),
};
const AXIS = { x: V(1, 0, 0), y: V(0, 1, 0), z: V(0, 0, 1) };

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// 90도 회전 (Rodrigues): v' = dir*(axis × v) + axis*(axis · v)
//   축 정렬 성분(axis·v ≠ 0)은 그대로 유지된다. 이게 빠지면
//   축 정렬 벡터(예: x축 회전에서의 R,L 스티커 up)가 0 벡터가 되어 소실한다.
const rot90 = (v, axis, dir) => {
  const c = cross(axis, v);
  const a = dot(axis, v);
  return [dir * c[0] + axis[0] * a, dir * c[1] + axis[1] * a, dir * c[2] + axis[2] * a];
};

const TOKEN_AXIS = {
  U: ['y', -1], R: ['x', -1], F: ['z', -1], D: ['y', 1], L: ['x', 1], B: ['z', 1],
  x: ['x', -1], y: ['y', -1], z: ['z', -1],
  E: ['y', 1], M: ['x', -1], S: ['z', 1],
};
const SLICE = { E: 'y', M: 'x', S: 'z' };
export const WIDE_TO_BASIC = {
  u: "U E'", r: "R M'", f: 'F S', d: 'D E', l: 'L M', b: "B S'",
};

// 중심 스티커 자리 permutation (cubejs center 그대로). face turn은 identity.
// 토큰 전체(U, U', U2, M, M', M2 …)로 계산한다. token[0]만 쓰면 역회전이
// 정방향 순열을 재활용하여 왕복이 깨진다.
const PERM_CACHE = new Map();
export function centerPerm(token) {
  if (PERM_CACHE.has(token)) return PERM_CACHE.get(token);
  const c = new Cube();
  c.move(token);
  const destOf = {}; // 스티커 원면 → 도착 면 자리
  for (let p = 0; p < 6; p++) destOf[FACES[c.center[p]]] = FACES[p];
  PERM_CACHE.set(token, destOf);
  return destOf;
}

// 상태: 면 자리 index(URFDLB)별 { n, up, origin }
//   origin = 그 스티커의 원면 (정렬 상태에서 출발한 면).
//   centerPerm의 destOf는 "스티커 원면 → 도착 면 자리"이므로
//   자리 순환은 origin으로만 적용할 수 있다 (자리 이름으로 적용하면
//   슬라이스 연속 적용에서 엉뚱한 자리로 이동한다).
export const solvedCenterVecs = () =>
  FACES.map((f) => ({ n: FACE_NORMAL[f].slice(), up: FACE_UP[f].slice(), origin: f }));

export function applyCenterMove(vecs, token) {
  if (WIDE_TO_BASIC[token[0]]) {
    const suffix = token.slice(1);
    const flip = (t) => (suffix === "'") ? (t === "'" ? '' : "'")
                          : (suffix === '2' ? t + '2' : t);
    let v = vecs;
    for (const b of WIDE_TO_BASIC[token[0]].split(/\s+/)) v = applyCenterMove(v, flip(b));
    return v;
  }
  const spec = TOKEN_AXIS[token[0]];
  if (!spec) throw new Error('center: unsupported token ' + token);
  let mult = 1;
  if (token.length === 2) {
    if (token[1] === '2') mult = 2;
    else if (token[1] === "'") mult = 3;
    else throw new Error('center: bad token ' + token);
  }
  const [axisKey, dir0] = spec;
  const axis = AXIS[axisKey];
  const base = token[0];
  const destOf = centerPerm(token);
  // slice는 축 정면 중심 스티커에 영향 없음
  const axisFace = SLICE[base] ? { y: ['U', 'D'], x: ['R', 'L'], z: ['F', 'B'] }[SLICE[base]] : null;

  const next = new Array(6);
  for (let f = 0; f < 6; f++) {
    const srcFace = vecs[f].origin;   // 스티커 원면 (자리 이름 아님)
    let n = vecs[f].n.slice();
    let up = vecs[f].up.slice();
    const affected =
      (FACES.includes(base) && srcFace === base) ||
      (axisFace && !axisFace.includes(srcFace)) ||
      (!axisFace && !FACES.includes(base));
    if (affected) {
      for (let k = 0; k < mult; k++) {
        n = rot90(n, axis, dir0);
        up = rot90(up, axis, dir0);
      }
    }
    const slot = faceIndex(destOf[srcFace]);
    next[slot] = { n, up, origin: srcFace };
  }
  return next;
}

// 면 정면에서 본 시계방향 각도 (시계 = -normal 축 우측나사 +)
export function angleAt(face, up) {
  const n = FACE_NORMAL[face];
  const ref = FACE_UP[face];
  const d = dot(up, n);
  const p = [up[0] - d * n[0], up[1] - d * n[1], up[2] - d * n[2]];
  const ca = dot(p, ref);
  const sa = -dot(cross(ref, p), n);
  const deg = Math.round((Math.atan2(sa, ca) * 180) / Math.PI);
  return ((deg % 360) + 360) % 360;
}

export const centersToAngles = (vecs) => vecs.map((v, i) => angleAt(FACES[i], v.up));

export function centerAnglesForAlg(alg) {
  let v = solvedCenterVecs();
  for (const t of String(alg).trim().split(/\s+/).filter(Boolean)) v = applyCenterMove(v, t);
  return centersToAngles(v);
}

export const solvedCenters = () => [0, 0, 0, 0, 0, 0];
