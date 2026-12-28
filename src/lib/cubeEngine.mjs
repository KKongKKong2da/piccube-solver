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

// 중심 회전 (S3-0 확정): centerModel.mjs 단일 경로
//   중심 스티커 상태 {자리, 화살표}는 (facelets 중심칸 자리 순열, centers[6])
//   쌍과 1:1 대응한다 (scripts/_pair_state_probe.mjs 10000/10000 양방향 항등).
//   이동 적용: 현재 (facelets,centers) → 스티커 복원 → centerModel 이동
//   → 새 centers + 새 자리 순열. 새 자리 순열이 facelets 이동과 일치하는지
//   매 이동 마다 단언한다.

import Cube from 'cubejs';
import {
  solvedCenterStickers, applyCenterMove, centersFromStickers, centerSlotPerm,
  centerStickersFrom, FACES as CFACES,
} from './centerModel.mjs';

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

// facelet p의 종류: 0 중심, 1 코너, 2 모서리 (조각 기하 정본)
export const KIND_OF = new Array(54).fill(-1);
CENTER_FACELET.forEach((p) => { KIND_OF[p] = 0; });
CORNER_FACELETS.flat().forEach((p) => { KIND_OF[p] = 1; });
EDGE_FACELETS.flat().forEach((p) => { KIND_OF[p] = 2; });

// 조각 번호 q가 푼 상태에서 속한 코너/모서리 인덱스 (종류 테이블과 동일 기하)
export const CORNER_OF = new Array(54).fill(-1);
CORNER_FACELETS.forEach((c, i) => c.forEach((p) => { CORNER_OF[p] = i; }));
export const EDGE_OF = new Array(54).fill(-1);
EDGE_FACELETS.forEach((c, i) => c.forEach((p) => { EDGE_OF[p] = i; }));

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

  // 중심: (자리 순열, 각) → 스티커 복원 → 이동 → 새 각
  const permByFace = CENTER_FACELET.map((p) => Math.floor(facelets[p] / 9));
  const stickers = centerStickersFrom(permByFace, centers);
  const moved = applyCenterMove(stickers, token);
  const newCenters = centersFromStickers(moved);
  // 자기 일관성 단언: centerModel 자리 순환 == facelets 중심칸 순열
  const modelPerm = centerSlotPerm(moved).map((f) => CFACES.indexOf(f));
  const facePerm = CENTER_FACELET.map((p) => Math.floor(nextFacelets[p] / 9));
  if (modelPerm.join('') !== facePerm.join('')) {
    throw new Error('center slot mismatch at ' + token +
      ' model=' + modelPerm.join('') + ' facelets=' + facePerm.join(''));
  }
  return { facelets: nextFacelets, centers: newCenters };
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

// 54칸 정답(칸 p = 조각 p) 여부. 중심 그림 회전각은 보지 않는다 (S2 판정 기준).
export const isFaceletsSolved = (facelets) => facelets.every((v, i) => v === i);

// 조각 그림 회전각 (2026-12-28 사용자 지적 반영 — 그림큐브의 핵심 자유도)
//   조각 facelet q가 자리 p에 놓였을 때, 그 조각의 "주축 facelet"(코너는
//   home[j][0] = U/D 스티커, 모서리는 home[j][0] = U/D 스티커)이
//   자리 home_i의 몇 번 슬롯에 왔는지로 방향이 정해진다.
//   movePermutation 규칙: 칸 home_i[n] ← facelet home_j[(n-ori)%k].
//   칸 p=home_i[n]에 온 facelet q=home_j[m]이면 그 조각의 꼬임 ori=(n-m)%k.
//   렌더 회전각 = 코너 ori*120°(3방향), 모서리 ori*180°(정방향/뒤집힘),
//   중심 facelet은 0 (그 면 중심 캡 각은 centers[6]가 따로 담당).
//   이 계산은 이동 시뮬레이터와 무관한 순수 함수다: facelets 54칸만 입력받는다.
export function pieceRotAt(facelets, p) {
  const q = facelets[p];
  const kind = KIND_OF[p];
  if (kind === 0) return 0;
  if (kind === 1) {
    const i = CORNER_OF[p];
    const j = CORNER_OF[q];
    const n = CORNER_FACELETS[i].indexOf(p);
    const m = CORNER_FACELETS[j].indexOf(q);
    if (n < 0 || m < 0) throw new Error('pieceRotAt: not a corner facelet ' + p);
    return (((n - m) % 3) + 3) % 3 * 120;
  }
  const i = EDGE_OF[p];
  const j = EDGE_OF[q];
  const n = EDGE_FACELETS[i].indexOf(p);
  const m = EDGE_FACELETS[j].indexOf(q);
  if (n < 0 || m < 0) throw new Error('pieceRotAt: not an edge facelet ' + p);
  return (((n - m) % 2) + 2) % 2 * 180;
}

export function pieceRots(facelets) {
  return facelets.map((_, p) => pieceRotAt(facelets, p));
}

// 중심 캡 수동 정렬 (그림큐브 후처리의 물리 조작, PLAN §3-개정2)
//   그림큐브의 중심 캡은 손으로 돌릴 수 있다. 캡을 돌리면
//   - 그 면 중심 스티커의 그림 각도만 바뀐다 (면 정면 시계 각 → 0).
//   - 조각 자리(facelets)는 전혀 움직이지 않는다.
//   그래서 54칸 정답 상태에서 6개 캡을 정렬하면 완전 풀림이다.
//   이 함수는 "사용자가 캡을 정렬했다"를 시뮬레이터에 반영하는 정본이며,
//   facelets는 그대로 두고 centers만 0으로 돌린다.
export function centerCapTwist(facelets, centers) {
  if (!isFaceletsSolved(facelets)) {
    throw new Error('centerCapTwist requires 54-cell solved facelets');
  }
  centers.forEach((a) => {
    const x = ((a % 360) + 360) % 360;
    if (x % 90 !== 0) throw new Error('centerCapTwist non-90 angle ' + a);
  });
  return { facelets: facelets.slice(), centers: [0, 0, 0, 0, 0, 0] };
}

export { Cube };
