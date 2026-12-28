// 중심 그림 회전각 엔진 정본 (S3-0)
//
// 상태
//   중심 스티커 6개. 각 스티커는 {현재 자리 slot, 그림 화살표 세계벡터 up}.
//   정렬 상태: 스티커 i는 자리 i(FACES 순서 U,R,F,D,L,B)에 있고
//             up_i = FACE_UP[i] (전개도 정방향, 면 정면 기준 시계 0).
//   centers[면 i] = "면 i 정면을 바라볼 때 그 자리의 스티커 화살표가 시계 몇 도"
//                 = faceAngle(i, up of sticker at slot i)
//
// 이동의 두 효과 (스티커 단위로 함께 적용)
//   ① 자리 이동: 스티커가 있는 자리 법선을 이동의 3D 회전으로 돌려 도착 자리 구함.
//   ② 화살표 회전: 스티커의 up 벡터를 이동의 축·부호로 회전.
//      face turn: 자리 base에 있는 스티커만 (그 면과 같이 돕니다).
//      슬라이스: 축 정면 2자리(AXIS_FACE)에 있는 스티커 제외 4개.
//      통째회전: 6개 전부.
//   슬라이스는 ①②가 동시에 일어나며 ①과 ②가 같은 회전이어야 한다
//   (스티커는 자리와 같이 가고 그림도 같이 돕니다).
//
// 90도 회전은 Rodrigues: v' = dir*(axis×v) + axis*(axis·v).
//   축 정렬 성분(axis·v≠0)을 보존한다. (cross만 쓰면 축 정렬 벡터가 0으로 소실)
//
// 검증: scripts/verify_center_v2.mjs G1~G5 전수.
// 로직 중복 금지 (규칙 4): 중심 각도는 이 파일만 계산한다.
// 중심 스티커 "자리 순열" 자체는 facelets가担う (cubeEngine.movePermutation
// == cubejs.center, 26종 전수 실측). 이 파일이 계산하는 자리 순환이
// 그 facelets 순열과 일치함을 G1로 확인한다.

export const FACES = ['U', 'R', 'F', 'D', 'L', 'B'];
export const faceIndexOf = (letter) => FACES.indexOf(letter);

const V = (x, y, z) => [x, y, z];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

// 세계 좌표: x=R면 바깥, y=U면 바깥, z=F면 바깥
export const FACE_NORMAL = {
  U: V(0, 1, 0), R: V(1, 0, 0), F: V(0, 0, 1),
  D: V(0, -1, 0), L: V(-1, 0, 0), B: V(0, 0, -1),
};
// 전개도(십자가 1/2345/6, 중심 F)에서 면을 정면에 놓았을 때의 위쪽
export const FACE_UP = {
  U: V(0, 0, -1), D: V(0, 0, 1), F: V(0, 1, 0), B: V(0, -1, 0),
  R: V(0, 1, 0), L: V(0, 1, 0),
};

const AXIS = { x: V(1, 0, 0), y: V(0, 1, 0), z: V(0, 0, 1) };
const rot90 = (v, axis, dir) => {
  const c = cross(axis, v);
  const a = dot(axis, v);
  return [dir * c[0] + axis[0] * a, dir * c[1] + axis[1] * a, dir * c[2] + axis[2] * a];
};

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
};

// 이동의 축·부호 (dir=+1은 right-hand 축방향 90).
// face turn의 물리(면 정면에서 본 시계)에서 파생한 표. G1/G3으로 확정.
export const TOKEN_AXIS = {
  U: ['y', -1], D: ['y', 1], R: ['x', -1], L: ['x', 1], F: ['z', -1], B: ['z', 1],
  E: ['y', 1], M: ['x', 1], S: ['z', -1],
  x: ['x', -1], y: ['y', -1], z: ['z', -1],
};
// 슬라이스 층을 관통하는 면 (그 자리 스티커는 층 밖 → 화살표 무관)
export const AXIS_FACE = { E: ['U', 'D'], M: ['R', 'L'], S: ['F', 'B'] };

export const tokenPower = (token) => {
  if (token.length === 1) return 1;
  if (token[1] === '2') return 2;
  if (token[1] === "'") return 3;
  throw new Error('bad token ' + token);
};

// 상태 스티커 배열: index = 스티커 원면 (정렬 시 자리와 동일), {slot, up}
export const solvedCenterStickers = () =>
  FACES.map((f) => ({ slot: f, up: FACE_UP[f].slice() }));

// 정본: 이동 하나 적용
export function applyCenterMove(stickers, token) {
  const base = token[0];
  const spec = TOKEN_AXIS[base];
  if (!spec) throw new Error('center: unsupported token ' + token);
  const power = tokenPower(token);
  const axis = AXIS[spec[0]];
  const dir = spec[1];
  const isFace = FACES.includes(base);
  const axisFace = AXIS_FACE[base] || null;
  const isSlice = axisFace !== null;

  return stickers.map((s) => {
    let up = s.up;
    const arrowAffected = isFace ? (s.slot === base) : isSlice ? (!axisFace.includes(s.slot)) : true;
    if (arrowAffected) for (let k = 0; k < power; k++) up = rot90(up, axis, dir);

    let slot = s.slot;
    if (!isFace) {
      // 자리 이동: 자리 법선을 같은 회전으로 돌린 자리
      let n = FACE_NORMAL[s.slot];
      for (let k = 0; k < power; k++) n = rot90(n, axis, dir);
      slot = FACES.find((g) => dot(FACE_NORMAL[g], n) === 1);
      if (!slot) throw new Error('center slot lost: ' + s.slot + ' by ' + token);
    }
    return { slot, up };
  });
}

// 정본: alg 전체 적용
export function applyCenterAlg(stickers, alg) {
  let v = stickers;
  for (const t of String(alg).trim().split(/\s+/).filter(Boolean)) v = applyCenterMove(v, t);
  return v;
}

// 정본: centers[6] (면 자리 index 기준)
export function centersFromStickers(stickers) {
  const bySlot = new Map(stickers.map((s) => [s.slot, s.up]));
  return FACES.map((f) => faceAngle(FACES.indexOf(f), bySlot.get(f)));
}

// 정본: 자리 순열 (면 자리 i에 온 스티커의 원면) — facelets 중심칸과 대조용
export function centerSlotPerm(stickers) {
  const bySlot = new Map(stickers.map((s, i) => [s.slot, i]));
  return FACES.map((f) => FACES[bySlot.get(f)]);
}

// 편의: alg → {centers, slots}
export function centerStateForAlg(alg) {
  const st = applyCenterAlg(solvedCenterStickers(), alg);
  return { centers: centersFromStickers(st), slots: centerSlotPerm(st) };
}

// (자리 순열, 면 기준 각) → 스티커 상태 복원.
//   centerPermByFace[i] = 면 자리 i에 온 스티커의 원면 index.
//   angles[i]           = 면 자리 i의 스티커 화살표의 면 i 기준 시계각.
//   면 i 평면에서 "면 i 기준 각 = angles[i]"인 축 정렬 벡터는 유일하다
//   (시계 90도 회전 R(v) = cross(v, normal)).
//   따라서 스티커 상태를 완전히 복원한다.
//   정합 검증: scripts/_pair_state_probe.mjs 10000/10000 양방향 항등.
const faceNormalOf = (faceIdx) => FACE_NORMAL[FACES[faceIdx]];
const clockVec = (faceIdx, deg) => {
  const n = faceNormalOf(faceIdx);
  let v = FACE_UP[FACES[faceIdx]].slice();
  for (let k = 0; k < deg / 90; k++) v = cross(v, n);
  return v;
};

export function centerStickersFrom(permByFace, angles) {
  const out = new Array(6);
  for (let slot = 0; slot < 6; slot++) {
    out[permByFace[slot]] = { slot: FACES[slot], up: clockVec(slot, angles[slot]) };
  }
  return out;
}
