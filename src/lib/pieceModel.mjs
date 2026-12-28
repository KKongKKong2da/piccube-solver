// 조각 그림 방향 엔진 정본 (2026-12-28 사용자 지적 반영)
//
// 모델: 사진큐브는 54칸 전부 "1:1 정사각형 사진 조각"(facelet).
//   중심 캡과 똑같은 규칙으로 모든 facelet의 그림 방향을 추적한다.
//   facelet 스티커 q = {pos (cubie 3D 좌표), normal (붙은 면 법선), up (사진 위쪽)}.
//   이동을 하면 붙어 있는 cubie와 함께 pos·normal·up 모두 90도 회전한다.
//
// 렌더 회전각 = "그 자리 면의 정면을 바라볼 때, 그 칸 사진이 시계 몇 도"
//   = faceAngle(자리 면, up). 중심 캡 각과 동일 좌표계이므로
//   54칸 전부 0/90/180/270을 갖는다 (사용자 요구 "숫자도 0/90/180/270로").
//
// 자리 (면, 칸)은 normal과 pos로 결정:
//   면 = normal이 가리키는 면, 칸 = 그 면 전개도에서 pos가 놓인 칸 (coordToCell).
//   → 렌더 인덱스 p = 9*faceIndex(면) + 칸.
//
// 검증 게이트 (scripts/verify_piece_orient.mjs):
//   G1 자리 순열 == cubeEngine.movePermutation (face turn 18·slice 9·통째 3 전수)
//   G2 방향은 항상 90 단위
//   G3 왕복: 랜덤 20수 + 역순 → facelets 54칸 + 방향 54개 전부 원상 1000회
//   G4 경로무관: 같은 facelet 자리 배치에 대해 방향이 이동 경로와 무관하게 결정
//   G5 face turn 18종 = 자기 면 9칸 90*p 회전 + 인접 2면 12칸 자리이동 (S1 규칙 재현)
//
// 로직 중복 금지 (규칙 4): 기하 상수·회전은 geom3d.mjs에만 있다.
//   앱은 cubeEngine.mjs가 노출하는 함수만 쓴다 (centerModel과 같은 패턴).

import {
  FACES, FACE_NORMAL, faceIndexOf, faceAngle, faceletInitial, rotateTriple,
  TOKEN_AXIS, AXIS, AXIS_LAYER, tokenPower, coordToCell, dot,
} from './geom3d.mjs';

export { FACES };

// 정방향 스티커 54개
export const solvedPieceStickers = () =>
  Array.from({ length: 54 }, (_, q) => faceletInitial(q));

// 정본: 이동 하나의 facelet 54개 적용
export function applyPieceMove(stickers, token) {
  const base = token[0];
  const spec = TOKEN_AXIS[base];
  if (!spec) throw new Error('piece: unsupported token ' + token);
  const power = tokenPower(token);
  const axis = AXIS[spec[0]];
  const dir = spec[1];
  const layer = AXIS_LAYER[base];

  return stickers.map((s) => {
    const moves = layer === undefined ? false : inLayerCheck(layer, s.pos);
    if (!moves) return { pos: s.pos.slice(), normal: s.normal.slice(), up: s.up.slice() };
    return {
      pos: rotateTriple(s.pos, axis, dir, power),
      normal: rotateTriple(s.normal, axis, dir, power),
      up: rotateTriple(s.up, axis, dir, power),
    };
  });
}

function inLayerCheck(layer, pos) {
  if (layer === null) return true; // 통째회전
  const idx = layer[0] === 'x' ? 0 : layer[0] === 'y' ? 1 : 2;
  return pos[idx] === layer[1];
}

export function applyPieceAlg(stickers, tokens) {
  let v = stickers;
  for (const t of tokens) v = applyPieceMove(v, t);
  return v;
}

// facelet 스티커 → 렌더 인덱스 p = 9*면 + 칸
export function faceletSlotOf(s) {
  const face = FACES.find((g) => dot(s.normal, FACE_NORMAL[g]) === 1);
  if (!face) throw new Error('facelet normal lost: ' + JSON.stringify(s.normal));
  const cell = coordToCell(face, s.pos);
  if (cell < 0) throw new Error('facelet pos lost on face ' + face + ': ' + JSON.stringify(s.pos));
  return faceIndexOf(face) * 9 + cell;
}

// 정본: facelet 스티커 54개 → { facelets(54칸: 자리 p에 온 facelet 번호), rots(54칸: 방향) }
export function pieceState(stickers) {
  const facelets = new Array(54).fill(-1);
  const rots = new Array(54).fill(0);
  for (let q = 0; q < 54; q++) {
    const s = stickers[q];
    const p = faceletSlotOf(s);
    if (facelets[p] >= 0) throw new Error('facelet slot collision at ' + p);
    facelets[p] = q;
    const faceIdx = Math.floor(p / 9);
    rots[p] = faceAngle(faceIdx, s.up);
  }
  if (facelets.some((v) => v < 0)) throw new Error('facelet state hole');
  return { facelets, rots };
}

// 중심 6칸 각은 centerModel(centers)이 정본이다.
// 이 엔진의 스티커 54개에서 중심 6개(facelet 4,13,22,31,40,49)의 방향을 뽑으면
// centers와 일치해야 한다 (G1 검증 항목).
export const CENTER_FACELETS = [4, 13, 22, 31, 40, 49];
export function centerAnglesFromStickers(stickers) {
  const at = new Array(54).fill(-1);
  for (let q = 0; q < 54; q++) at[faceletSlotOf(stickers[q])] = q;
  return CENTER_FACELETS.map((p) => faceAngle(Math.floor(p / 9), stickers[at[p]].up));
}
