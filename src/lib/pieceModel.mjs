// 조각 그림 방향 엔진 정본 (S6 A안 개정 2026-12-30 — cubie 단위, 무보정 매핑)
//
// [왜 cubie 단위인가]
//   사진큐브의 조각 방향 자유도는 cubie 단위다: 코너 꼬임 3상, 모서리 뒤집힘 2상,
//   중심 캡 4상. 스티커 54개를 개별 3D 벡터로 추적하면 코너 꼬임(3면 순환)을
//   표현하지 못한다 (실측: 54칸 개별 추적에서 facelet 50 → slot 1 매핑 실패).
//
// [상태]
//   cp[8]/co[8] (코너 자리→조각, 꼬임), ep[12]/eo[12] (모서리), center[6] (중심 자리),
//   capRot[6] (중심 캡 각, centerModel 규약 정본).
//   이동 순열은 cubeEngine.movePermutation(정본 facelet 54칸 perm)에서 파생한다.
//
// [사진 각 = stickerAngle(q, p)]
//   home 스티커 q가 자리 p에 왔을 때의 렌더 각 (면 정면 시계 0/90/180/270).
//   배치 회전 C는 정방체 회전 24종 중 두 조건을 동시에 만족하는 유일한 하나:
//     ① home cubie 자리 → 자리 cubie 자리
//     ② 조각의 면 m → 자리 면 (m + k) mod 면수   (k = 스티커 위치 순환 = 꼬임·뒤집힘)
//   각 = faceAngle(면p, C(up_q)). 전개도 격자 보정(Fp)은 불필요 — 실측:
//     _out/g5base.txt (face turn 18종 자기면 144칸 전부 90×이동수와 무보정 일치,
//     항등 짝 48칸 전부 0도).
//   근거 (이전 규약 폐기): 꼬임을 home 축 기준으로 먼저 돌린 뒤 자리 회전을 적용하는
//     C1∘Ts 합성은 면 매핑을 깨뜨린다 (_out/g3.txt: 랜덤20수 200종 중 5종 throw).
//   유일한 해 존재: _out/cubierot.txt (코너 192종·모서리 288종 전부 대응회전 정확히 1개),
//     _out/throw2.txt (랜덤20수 400종 (q,p) 19200짝 전부 유일한 C 존재).
//
// [검증] scripts/verify_piece_orient.mjs G1~G7 + scripts/verify_render_orient.mjs
//   로직 중복 금지 (규칙 4): 기하·조각 기하 상수는 geom3d.mjs 1곳.

import {
  FACES, FACE_NORMAL, FACE_UP_ANGLE, faceAngle, faceletCoord,
  cross,
  CENTER_FACELET, CORNER_FACELETS, EDGE_FACELETS,
  KIND_OF, CORNER_OF, EDGE_OF,
} from './geom3d.mjs';
import { movePermutation } from './cubeEngine.mjs';
import { centersFromStickers, applyCenterMove } from './centerModel.mjs';

export { FACES };
export const CENTER_FACELETS = CENTER_FACELET;

// ── cubie 상태 ──────────────────────────────────────────────────
export const solvedCubies = () => ({
  cp: [0, 1, 2, 3, 4, 5, 6, 7],
  co: [0, 0, 0, 0, 0, 0, 0, 0],
  ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  center: [0, 1, 2, 3, 4, 5],
  capRot: [0, 0, 0, 0, 0, 0],
});

const CUBIE_PERM_CACHE = new Map();

// 54칸 perm → cubie 단위 이동표 (코너 자리 i ← cubie j, 꼬임 o)
function cubiePermOf(token) {
  if (CUBIE_PERM_CACHE.has(token)) return CUBIE_PERM_CACHE.get(token);
  const perm = movePermutation(token);
  const cp = new Array(8), co = new Array(8);
  for (let i = 0; i < 8; i++) {
    let j = -1, o = 0;
    for (let n = 0; n < 3; n++) {
      const src = perm[CORNER_FACELETS[i][n]];
      const jj = CORNER_OF[src];
      const m = CORNER_FACELETS[jj].indexOf(src);
      const oo = (((n - m) % 3) + 3) % 3;
      if (j < 0) { j = jj; o = oo; }
      else if (j !== jj || o !== oo) {
        throw new Error('cubiePermOf: corner slot split at ' + token + ' slot ' + i);
      }
    }
    cp[i] = j; co[i] = o;
  }
  const ep = new Array(12), eo = new Array(12);
  for (let i = 0; i < 12; i++) {
    let j = -1, o = 0;
    for (let n = 0; n < 2; n++) {
      const src = perm[EDGE_FACELETS[i][n]];
      const jj = EDGE_OF[src];
      const m = EDGE_FACELETS[jj].indexOf(src);
      const oo = (((n - m) % 2) + 2) % 2;
      if (j < 0) { j = jj; o = oo; }
      else if (j !== jj || o !== oo) {
        throw new Error('cubiePermOf: edge slot split at ' + token + ' slot ' + i);
      }
    }
    ep[i] = j; eo[i] = o;
  }
  const center = CENTER_FACELET.map((p) => Math.floor(perm[p] / 9));
  const rec = { cp, co, ep, eo, center };
  CUBIE_PERM_CACHE.set(token, rec);
  return rec;
}

// 중심 캡 각 (centerModel 정본 규약)
function capStickersFromAngles(angles) {
  return FACES.map((f, i) => ({ slot: f, up: clockVec(i, angles[i]) }));
}
function clockVec(faceIdx, deg) {
  const n = FACE_NORMAL[FACES[faceIdx]];
  let v = FACE_UP_ANGLE[FACES[faceIdx]].slice();
  for (let k = 0; k < deg / 90; k++) v = cross(v, n);
  return v;
}

// 정본: 이동 하나 적용
//   P.cp[i] = "이동 후 자리 i에 오는 (이동 전) 자리" (facelet perm과 같은 방향).
//   따라서 현재 상태의 조각을 옮겨 쓸 때 new.cp[i] = st.cp[P.cp[i]] 가 맞다
//   (facelet 경로 next[p] = facelets[perm[p]] 와 동일 구조).
//   꼬임: facelet 파생 co[i] = (n - m)%3 (칸 home_i[n]에 facelet home_j[m]이 오는 정의)에서
//   이동 P의 꼬임 P.co[i]를 더한다: co_new[i] = (co_src + P.co[i]) % 3.
//   (실측: 빼면 왕복 facelets·자리는 항등, co/eo만 전종 부호 반전 → _out/g3root.txt)
export function applyCubieMove(st, token) {
  const P = cubiePermOf(token);
  const cp = new Array(8), co = new Array(8);
  for (let i = 0; i < 8; i++) {
    cp[i] = st.cp[P.cp[i]];
    co[i] = (st.co[P.cp[i]] + P.co[i]) % 3;
  }
  const ep = new Array(12), eo = new Array(12);
  for (let i = 0; i < 12; i++) {
    ep[i] = st.ep[P.ep[i]];
    eo[i] = (st.eo[P.ep[i]] + P.eo[i]) % 2;
  }
  const center = P.center.map((c) => st.center[c]);
  const capRot = centersFromStickers(applyCenterMove(capStickersFromAngles(st.capRot), token));
  return { cp, co, ep, eo, center, capRot };
}

export function applyCubieAlg(st, tokens) {
  let v = st;
  for (const t of tokens) v = applyCubieMove(v, t);
  return v;
}

// ── 3D 회전 행렬 (열 3개 = f(x), f(y), f(z)) ────────────────────
const ID3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const mulRot = (A, B) => [
  [A[0][0] * B[0][0] + A[0][1] * B[1][0] + A[0][2] * B[2][0],
   A[0][0] * B[0][1] + A[0][1] * B[1][1] + A[0][2] * B[2][1],
   A[0][0] * B[0][2] + A[0][1] * B[1][2] + A[0][2] * B[2][2]],
  [A[1][0] * B[0][0] + A[1][1] * B[1][0] + A[1][2] * B[2][0],
   A[1][0] * B[0][1] + A[1][1] * B[1][1] + A[1][2] * B[2][1],
   A[1][0] * B[0][2] + A[1][1] * B[1][2] + A[1][2] * B[2][2]],
  [A[2][0] * B[0][0] + A[2][1] * B[1][0] + A[2][2] * B[2][0],
   A[2][0] * B[0][1] + A[2][1] * B[1][1] + A[2][2] * B[2][1],
   A[2][0] * B[0][2] + A[2][1] * B[1][2] + A[2][2] * B[2][2]],
];
const applyMat = (M, v) => [
  M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2],
  M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2],
  M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2],
];

function axisRot(a, dir) {
  const col = (e) => {
    const c = [a[1] * e[2] - a[2] * e[1], a[2] * e[0] - a[0] * e[2], a[0] * e[1] - a[1] * e[0]];
    const d = a[0] * e[0] + a[1] * e[1] + a[2] * e[2];
    return [dir * c[0] + a[0] * d, dir * c[1] + a[1] * d, dir * c[2] + a[2] * d];
  };
  return [col([1, 0, 0]), col([0, 1, 0]), col([0, 0, 1])];
}
function axis180(a) {
  const n2 = a[0] * a[0] + a[1] * a[1] + a[2] * a[2];
  const col = (e) => {
    const d = (a[0] * e[0] + a[1] * e[1] + a[2] * e[2]) * 2 / n2;
    return [a[0] * d - e[0], a[1] * d - e[1], a[2] * d - e[2]];
  };
  return [col([1, 0, 0]), col([0, 1, 0]), col([0, 0, 1])];
}

// 정방체 회전 24종 (항등1 + 면축90/180/270 9 + 모서리축180 6 + 대각선120/240 8)
export const ROT24 = (() => {
  const list = [ID3];
  const ax = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
  for (const k of ['x', 'y', 'z']) {
    const r1 = axisRot(ax[k], 1);
    const r2 = mulRot(r1, r1);
    list.push(r1, r2, mulRot(r2, r1));
  }
  for (const a of [[1, 1, 0], [1, -1, 0], [1, 0, 1], [1, 0, -1], [0, 1, 1], [0, 1, -1]]) {
    list.push(axis180(a));
  }
  const P120 = [[0, 0, 1], [1, 0, 0], [0, 1, 0]];
  for (const s of [[1, 1, 1], [1, 1, -1], [1, -1, 1], [-1, 1, 1]]) {
    const S = [[s[0], 0, 0], [0, s[1], 0], [0, 0, s[2]]];
    const T = mulRot(S, mulRot(P120, S));
    list.push(T, mulRot(T, T));
  }
  return list;
})();

// ── 사진 각 함수 ────────────────────────────────────────────────
const ANG_CACHE = new Map();
const C_CACHE = new Map();

// 배치 회전 C (유일): home cubie 자리→자리 cubie 자리 + 면 m → (m+k)
function cOf(q, p) {
  const key = q * 54 + p;
  if (C_CACHE.has(key)) return C_CACHE.get(key);
  const kind = KIND_OF[p];
  const tab = kind === 1 ? CORNER_FACELETS : EDGE_FACELETS;
  const i = kind === 1 ? CORNER_OF[p] : EDGE_OF[p];
  const j = kind === 1 ? CORNER_OF[q] : EDGE_OF[q];
  const n = tab[i].indexOf(p);
  const m = tab[j].indexOf(q);
  const sides = kind === 1 ? 3 : 2;
  const k = (((n - m) % sides) + sides) % sides;
  const posHome = faceletCoord(tab[j][0]);
  const posSlot = faceletCoord(tab[i][0]);
  let out = null;
  for (const M of ROT24) {
    const pp = applyMat(M, posHome);
    if (pp[0] !== posSlot[0] || pp[1] !== posSlot[1] || pp[2] !== posSlot[2]) continue;
    let ok = true;
    for (let mm = 0; mm < sides; mm++) {
      const homeF = FACES[Math.floor(tab[j][mm] / 9)];
      const slotF = FACES[Math.floor(tab[i][(mm + k) % sides] / 9)];
      const v = applyMat(M, FACE_NORMAL[homeF]);
      const sF = FACE_NORMAL[slotF];
      if (v[0] !== sF[0] || v[1] !== sF[1] || v[2] !== sF[2]) { ok = false; break; }
    }
    if (ok) { out = M; break; }
  }
  C_CACHE.set(key, out);
  return out;
}

export function stickerAngle(q, p) {
  const key = q * 54 + p;
  if (ANG_CACHE.has(key)) return ANG_CACHE.get(key);
  const kind = KIND_OF[p];
  let a;
  if (kind === 0) a = 0;
  else {
    if (KIND_OF[q] !== kind) throw new Error('stickerAngle: kind mismatch ' + q + ' -> ' + p);
    const C = cOf(q, p);
    if (!C) throw new Error('stickerAngle: impossible placement facelet ' + q + ' at slot ' + p);
    const upQ = FACE_UP_ANGLE[FACES[Math.floor(q / 9)]];
    a = faceAngle(Math.floor(p / 9), applyMat(C, upQ));
  }
  ANG_CACHE.set(key, a);
  return a;
}

// 스티커 종류 보존 검사용: (q,p)가 물리적으로 가능한 짝인가 (코너→코너 등)
export const isLegalPair = (q, p) => KIND_OF[q] === KIND_OF[p];

// ── 앱(렌더) 진입점: facelets 54칸 → 사진 각 54칸 ──────────────
//   중심 6칸은 centers(캡 각)가 정본: 이 함수는 0을 두고 앱이 centers를 덮어쓴다
//   (G1 33종·G6 1000종으로 엔진 중심각 == centerModel 확인).
export function pieceRenderRots(facelets) {
  const rots = new Array(54).fill(0);
  for (let p = 0; p < 54; p++) {
    const q = facelets[p];
    if (KIND_OF[p] === 0) { rots[p] = 0; continue; }
    rots[p] = stickerAngle(q, p);
  }
  return rots;
}

// 렌더 정본 (54칸 전체): 조각 48칸 = pieceRenderRots, 중심 6칸 = centers(캡 각).
//   앱 4개 화면(practice/index/map/scan)과 검증 스크립트가 이 함수만 쓴다 (규칙 4).
export function renderRots(facelets, centers) {
  const rots = pieceRenderRots(facelets);
  for (let i = 0; i < 6; i++) rots[CENTER_FACELET[i]] = ((centers[i] % 360) + 360) % 360;
  return rots;
}

// ── cubie 상태 → 렌더 (facelets + rots) ─────────────────────────
export function cubieStateToRender(st) {
  const facelets = new Array(54).fill(-1);
  for (let i = 0; i < 8; i++) {
    const j = st.cp[i], o = st.co[i];
    for (let n = 0; n < 3; n++) {
      const m = (((n - o) % 3) + 3) % 3;
      facelets[CORNER_FACELETS[i][n]] = CORNER_FACELETS[j][m];
    }
  }
  for (let i = 0; i < 12; i++) {
    const j = st.ep[i], o = st.eo[i];
    for (let n = 0; n < 2; n++) {
      const m = (((n - o) % 2) + 2) % 2;
      facelets[EDGE_FACELETS[i][n]] = EDGE_FACELETS[j][m];
    }
  }
  for (let i = 0; i < 6; i++) facelets[CENTER_FACELET[i]] = CENTER_FACELET[st.center[i]];
  if (facelets.some((v) => v < 0)) throw new Error('cubie render hole');
  const rots = pieceRenderRots(facelets);
  for (let i = 0; i < 6; i++) rots[CENTER_FACELET[i]] = st.capRot[i] % 360;
  return { facelets, rots };
}

// ── 검증 스크립트용 스티커 API (cubie 상태의 표기) ──────────────
export const solvedPieceStickers = () => [{ st: solvedCubies() }];

export function applyPieceMove(stickers, token) {
  return [{ st: applyCubieMove(stickers[0].st, token) }];
}
export function applyPieceAlg(stickers, tokens) {
  let v = stickers;
  for (const t of tokens) v = applyPieceMove(v, t);
  return v;
}
export function pieceState(stickers) {
  return cubieStateToRender(stickers[0].st);
}
export function centerAnglesFromStickers(stickers) {
  return stickers[0].st.capRot.slice();
}
