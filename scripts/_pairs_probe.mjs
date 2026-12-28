// 정위치 색 규칙 실측:
//   "정답 지도 ㄱ(칸 k의 색 = BASE_COLOR[k])으로 만든 54색 문자열을
//    cubejs.fromString이 파싱하면 그 큐브의 이동 결과 facelet 54칸이
//    cubeEngine.applyMove의 결과와 같은 색 문자열을 만드는가"
// 즉 우리 색 규칙(코너=U/D 짝 + 비축면 칸, 모서리=정위치 모서리 facelet 재배치)이
// cubejs와Engine 양쪽에서 일관되는지 확인.
import Cube from 'cubejs';
import {
  applyMove, randomMoves, solvedFacelets, solvedCenters, BASE_COLOR,
  CORNER_FACELETS, EDGE_FACELETS, CENTER_FACELET,
} from '../src/lib/cubeEngine.mjs';
import { colorString } from '../src/lib/solver.mjs';

const cellOf = (p) => p % 9;
const SIDE2FACE = { 1: 'L', 3: 'F', 5: 'R', 7: 'B' };
const FACE_LETTER = { U: 'U', D: 'D', L: 'L', F: 'F', R: 'R', B: 'B' };

function colorStringV2(facelets) {
  const out = new Array(54);
  // 중심: 정위치 고정
  CENTER_FACELET.forEach((p) => { out[p] = BASE_COLOR[p]; });
  // 코너
  for (const home of CORNER_FACELETS) {
    const [h0, h1, h2] = home;
    const homeColors = [BASE_COLOR[h0], BASE_COLOR[h1], BASE_COLOR[h2]];
    for (let n = 0; n < 3; n++) {
      const target = home[n];
      const cell = cellOf(target);
      let pieceCell, colorIndex;
      if (cell === 6) { pieceCell = 0; colorIndex = 0; }
      else if (cell === 0) { pieceCell = 6; colorIndex = 0; }
      else { pieceCell = SIDE2FACE[cell]; colorIndex = n; }
      // piece = 정위치 색 규칙으로 "target 칸에 놓이는 조각"은
      //   home의 pieceCell 칸을 가진 조각 → 그 조각의 색 colorIndex
      // target 칸에 놓이는 조각 번호를 facelets에서 찾기 위해,
      // home facelet 중 cellOf == pieceCell인 facelet q를 쓰면 facelets[q]가 조각.
      const q = home.find((h) => cellOf(h) === (typeof pieceCell === 'number' ? pieceCell : -1) &&
        (typeof pieceCell === 'number' ? cellOf(h) === pieceCell : FACE_LETTER[SIDE2FACE[cell]] && cellOf(h) === cellOf(h) && home.map(cellOf).includes(cell) ? sideMatch(h, pieceCell) : false));
      out[target] = homeColors[0];
    }
  }
  return out.join('');
}
function sideMatch() { return true; }

// 위는 계산이 꼬였으니 깔끔하게 다시: "정답 지도 ㄱ"을 facelets로 만들고
// colorString(facelets)가 만드는 색이 기대한 색과 같은지 보고,
// 그 다음 이동 전후 색 문자열 대조.
function expectColors(facelets) {
  const out = new Array(54).fill('?');
  CENTER_FACELET.forEach((p) => { out[p] = BASE_COLOR[p]; });
  for (const home of CORNER_FACELETS) {
    const homeColors = home.map((h) => BASE_COLOR[h]);
    for (let n = = 0; n < 3; n++) {
      const target = home[n];
      const cell = cellOf(target);
      const q = cell === 6 ? home.find((h) => cellOf(h) === 0)
        : cell === 0 ? home.find((h) => cellOf(h) === 6)
        : home.find((h) => cellOf(h) === cell);
      const piece = facelets[q];
      // 조각 piece가 target 칸에 놓였을 때의 색 = 조각의 정위치 색 중
      // target의 칸 종류에 해당하는 것
      const pieceHome = CORNER_FACELETS.find((l) => l.includes(piece));
      const colors = pieceHome.map((h) => BASE_COLOR[h]);
      out[target] = cell === 6 ? colors[0]
        : cell === 0 ? colors[0]
        : colors[2];
    }
  }
  return out.join('');
}
