// 전개도 십자가 렌더 정의 (PLAN A1/E1, §6 테스트 도안 2종)
// 행1 = U / 행2 = L F R B (각 3열) / 행3 = D, 중심 F.
// 면내 칸 0..8은 행우선: 면 f의 칸 (r,c) = 9*faceIndex(f) + r*3 + c.

import { faceIndex } from './cubeEngine.mjs';

// 전개도 격자 행 8개 (면당 3행):
//   행 0-2: U                         (열 3-5)
//   행 3-5: L(열 0-2) F(열 3-5) R(열 6-8) B(열 9-11)
//   행 6-8: D                         (열 3-5)
// NET_ROWS[r][k] = [면, cell0, cell1, cell2] (cell은 면내 행우선 0..8)
const faceRow = (face, r) => [face, r * 3, r * 3 + 1, r * 3 + 2];
export const NET_ROWS = [
  [faceRow('U', 0)],
  [faceRow('U', 1)],
  [faceRow('U', 2)],
  [faceRow('L', 0), faceRow('F', 0), faceRow('R', 0), faceRow('B', 0)],
  [faceRow('L', 1), faceRow('F', 1), faceRow('R', 1), faceRow('B', 1)],
  [faceRow('L', 2), faceRow('F', 2), faceRow('R', 2), faceRow('B', 2)],
  [faceRow('D', 0)],
  [faceRow('D', 1)],
  [faceRow('D', 2)],
];

// 9행 × 12열 셀 목록 (렌더 정본). 각 행은 12개 항목, 빈 칸은 null.
// 항목 = { face, cell, idx } (idx = facelet 번호 0..53)
export function netCells() {
  const rows = [];
  const empty = () => Array.from({ length: 12 }, () => null);
  const put = (row, colOffset, face, r) => {
    for (let c = 0; c < 3; c++) {
      const cell = r * 3 + c;
      row[colOffset + c] = { face, cell, idx: faceIndex(face) * 9 + cell };
    }
  };
  for (let r = 0; r < 3; r++) {
    const row = empty();
    put(row, 3, 'U', r);
    rows.push(row);
  }
  for (let r = 0; r < 3; r++) {
    const row = empty();
    put(row, 0, 'L', r);
    put(row, 3, 'F', r);
    put(row, 6, 'R', r);
    put(row, 9, 'B', r);
    rows.push(row);
  }
  for (let r = 0; r < 3; r++) {
    const row = empty();
    put(row, 3, 'D', r);
    rows.push(row);
  }
  return rows;
}

// 18개 이동 버튼 (S1.md: U U' D D' F F' B B' L L' R R' + 2회전)
export const BUTTON_MOVES = [
  'U', "U'", 'U2', 'D', "D'", 'D2', 'F', "F'", 'F2',
  'B', "B'", 'B2', 'L', "L'", 'L2', 'R', "R'", 'R2',
];

// 도안 ㄱ (색상 등가): 면당 동일 표식 9개. S1.md 지정 U=1 L=2 F=3 R=4 B=5 D=6.
export const FACE_MARK = { U: '1', L: '2', F: '3', R: '4', B: '5', D: '6' };

const INDEX_FACE = ['U', 'R', 'F', 'D', 'L', 'B'];

// 도안 ㄱ: 조각 k(=푼 상태 칸 k)의 표식 = 그 면 표식
export function markDesignA(piece) {
  return FACE_MARK[INDEX_FACE[Math.floor(piece / 9)]];
}

// 도안 ㄴ: 54칸 전부 다른 숫자 1~54 + 중심 6칸 화살표.
export function markDesignB(piece, isCenter) {
  if (isCenter) return '\u2b06'; // ⬆
  return String(piece + 1);
}

// 면 f의 중심 facelet (회전각 표시 칸)
export const centerFaceletOf = (f) => 9 * faceIndex(f) + 4;

// 중심 회전각 기호 (도안 ㄱ용)
export const ROT_MARK = { 0: '', 90: '\u21bb', 180: '\u21c4', 270: '\u21ba' };

// 도안 ㄴ 중심 화살표는 회전각만큼 방향이 바뀐다 (면 정면에서 본 시계방향)
const ARROW_ROT = { 0: '\u2b06', 90: '\u27a1', 180: '\u2b07', 270: '\u2b05' };
export const arrowForRotation = (deg) => ARROW_ROT[deg] ?? '\u2b06';
