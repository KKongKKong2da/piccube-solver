// PicCube 시뮬레이터 정본 (cubejs 1.3.2 래퍼)
// 규칙 4: 이동 적용·재생·검사는 이 파일의 함수만 사용한다.
//
// 상태 (PLAN A2/A3)
//   facelets: 길이 54. facelets[p] = "칸 p에 놓인 조각 번호".
//             조각 번호 k = 푼 상태에서 칸 k에 있던 조각. 푼 상태 = [0..53].
//   centers:  길이 6 [U,R,F,D,L,B]. 중심 그림 회전각(0/90/180/270).
//             각도는 "그 면 정면에서 본 시계방향" 단위.
//
// facelet 인덱스: 면 f의 전개도 칸 0..8 = 9*faceIndex(f)+cell (cubejs와 동일 순서)
//
// 중심 회전각 범위 구분 (PLAN A3, 마일스톤 경계)
//   S1~S2에서 사용하는 이동은 18개 face turn(U,R,F,D,L,B + 2회/역회전)뿐이다.
//   face turn은 자기 면 중심 그림만 시계 90도 돌리고 나머지 5면에는 영향 없다
//   (면 정면을 시계로 돌리면 그 면 중심 그림도 같이 돈다). 이 규칙은
//   검증 1i)~1k)로 실측 확정했다.
//   슬라이스(E,M,S)와 통째 회전(x,y,z)가 만드는 중심 회전은
//   S3-1 후처리 테이블 단계에서 정의·검증한다 (그 단계 전용 기능).
//   applyCenterMove는 슬라이스·통째 회전을 받으면 에러로 막는다.

// 중심 회전 (S3-1 확정, A안)
//   중심 스티커 자리 순열은 위 movePermutation이 이미担う (cubejs center).
//   중심 그림 회전각(centers[면])는 centerRot.mjs의 절대 3D 방향 모델이 정본.
//   검증: scripts/verify_center_model.mjs (face turn 18종 / slice 축 정면 무관 /
//         경로 무관성 9종 / 왕복 1000회) ALL PASS.
//   슬라이스는 facelets의 중심 facelet 6칸에 자리 순환이 기록되고,
//   centers[]는 면 자리별 그림각을 담는다.

import Cube from 'cubejs';
import { solvedCenterVecs, applyCenterMove, centersToAngles } from './centerRot.mjs';

export const FACES = ['U', 'R', 'F', 'D', 'L', 'B'];
export const faceIndex = (letter) => FACES.indexOf(letter);
export const faceletIndex = (letter, cell) => faceIndex(letter) * 9 + cell;
export const solvedFacelets = () => Array.from({ length: 54 }, (_, i) => i);
export const solvedCenters = () => [0, 0, 0, 0, 0, 0];

// facelet 0..53의 기준 색 (푼 상태에서 칸 p의 색) — 기준 큐브 asString에서 파생.
export const BASE_COLOR = new Cube().asString().split('');

// cubejs lib/cube.js의 centerFacelet / cornerFacelet / edgeFacelet 값.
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

const MOVE_CACHE = new Map();

// 정본: 이동 하나의 facelet permutation (칸 p ← 이동 전 칸 perm[p]).
// cubejs cp/co/ep/eo/center를 facelet 54칸으로 번역한다.
export function movePermutation(token) {
  if (MOVE_CACHE.has(token)) return MOVE_CACHE.get(token);
  const cube = new Cube();
  cube.move(token);
  const perm = new Array(54).fill(-1);
  for (let i = 0; i < 6; i++) perm[CENTER_FACELET[i]] = CENTER_FACELET[cube.center[i]];
  for (let i = 0; i < 8; i++) {
    const j = cube.cp[i];
    const ori = cube.co[i];
    // cubejs asString: 칸 home_i[(n+ori)%3]에 조각 j의 색[n]을 놓는다.
    // 즉 칸 home_i[k]에는 조각 j의 색[k-ori]가 와야 하므로
    // 그 색을 가진 facelet home_j[(k-ori)%3]을 칸 home_i[k]에 놓는다.
    for (let n = 0; n < 3; n++) perm[CORNER_FACELETS[i][n]] = CORNER_FACELETS[j][(n - ori + 3) % 3];
  }
  for (let i = 0; i < 12; i++) {
    const j = cube.ep[i];
    const ori = cube.eo[i];
    // 모서리도 동일 (cubejs: 칸 home_i[(n+ori)%2]에 조각 j의 색[n])
    for (let n = 0; n < 2; n++) perm[EDGE_FACELETS[i][n]] = EDGE_FACELETS[j][(n - ori + 2) % 2];
  }
  if (perm.some((v) => v < 0)) throw new Error('perm hole token ' + token);
  if (new Set(perm).size !== 54) throw new Error('perm not bijective token ' + token);
  MOVE_CACHE.set(token, perm);
  return perm;
}

const BASIC_TOKENS = new Set(
  FACES.flatMap((f) => [f, f + "'", f + '2'])
);

function tokenPower(token) {
  if (token.length === 1) return 1;
  if (token[1] === '2') return 2;
  if (token[1] === "'") return 3;
  throw new Error('bad token ' + token);
}

// 정본: 이동 하나 적용
export function applyMove(facelets, centers, token) {
  const perm = movePermutation(token);
  const nextFacelets = new Array(54);
  for (let p = 0; p < 54; p++) nextFacelets[p] = facelets[perm[p]];
  // 중심 그림각: centerRot 모델(절대 3D 방향)을 centers 배열로 매핑한다.
  // centerRot의 "면 자리 i의 그림각" == centers[i] (면 자리 기준).
  const nextCenters = centerRotToCenters(token, centers);
  return { facelets: nextFacelets, centers: nextCenters };
}

// facelets 중심칸(6개)이 중심 스티커 자리 순열을 담고, centers가 그림각을 담는다.
// centerRot 모델은 (자리, 절대방향) 상태로 동작하므로, 현재 centers를
// "면 자리별 각" 상태로 복원해 이동을 적용하고 새 각을 받아온다.
const CENTER_ROT_CACHE = new Map();
function centerRotToCenters(token, centers) {
  // 이동 단독 효과: 정렬 상태에서 토큰 적용 시의 면 자리별 각 (토큰별 고정)
  let delta = CENTER_ROT_CACHE.get(token);
  if (!delta) {
    delta = centersToAngles(applyCenterMove(solvedCenterVecs(), token));
    CENTER_ROT_CACHE.set(token, delta);
  }
  // 중심 자리 순열 (cubejs center)과 합산
  const perm = movePermutation(token);
  const out = centers.slice();
  for (let i = 0; i < 6; i++) {
    // 칸 i(중심)에 오는 facelet = perm[CENTER_FACELET[i]].
    // 그 facelet은 "이동 전 칸 c"에 있던 조각(원면 c)이고,
    // 그 조각은 이동 전 면 자리 c에 있었다 → 각도는 centers[c].
    const c = Math.floor(perm[CENTER_FACELET[i]] / 9); // 원면 index = 이동 전 자리
    out[i] = (centers[c] + delta[i]) % 360;
  }
  return out;
}

// 정본: 알고리즘 문자열 적용
export function applyAlg(facelets, centers, alg) {
  let state = { facelets: facelets.slice(), centers: centers.slice() };
  for (const token of tokens(alg)) state = applyMove(state.facelets, state.centers, token);
  return state;
}

export function tokens(alg) {
  return String(alg).trim().split(/\s+/).filter(Boolean);
}

export function inverseTokens(list) {
  return list
    .map((t) => {
      const suffix = t.slice(1);
      if (suffix === '') return t[0] + "'";
      if (suffix === "'") return t[0];
      if (suffix === '2') return t[0] + '2';
      throw new Error('bad token ' + t);
    })
    .reverse();
}

// 랜덤 N수 (face turn만, 같은 면 연속 회피)
export function randomMoves(n, rng = Math.random) {
  const suffix = ['', "'", '2'];
  const out = [];
  let last = '';
  for (let i = 0; i < n; i++) {
    let face;
    do {
      face = FACES[Math.floor(rng() * 6)];
    } while (face === last);
    last = face;
    out.push(face + suffix[Math.floor(rng() * 3)]);
  }
  return out;
}

export const isSolved = (facelets, centers) =>
  facelets.every((v, i) => v === i) && centers.every((v) => v % 360 === 0);

export { Cube };
