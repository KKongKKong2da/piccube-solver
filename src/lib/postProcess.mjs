// S3-2 후처리 연결 — PLAN §3-개정2 (2026-12-29) 정론 구현
//
// 왜 이 형태인가 (세 실측의 결론)
// 1) face turn은 자기 면 중심 1개만 돌리고 코너 4·모서리 4를 섞는다.
//    "54칸 정답"을 유지하면서 중심만 돌리는 face turn alg는 항등 alg뿐이다.
// 2) 색상 해 + face turn alg 루프는 4096종 중 3024종만 종결하고 1072종은
//    두 잔여에서 왕복한다 (_out/s31_verify3.txt V3, _out/probe_vibrate.txt).
// 3) 중심 6개를 face turn만으로 0에 돌리는 경로는 잔여 조합 따라 부재
//    (_out/v_p1.txt 실측 잔여 77/100종이 테이블=face turn 합산 밖).
//    슬라이스·통째회전만 중심을 섞이지 않게 돌리고, 그 두 부류는
//    facelet 54칸 정위치를 어긋나게 만든다 (_out/slice_expand.txt 9종 불일치).
//
// 그래서 1차 해의 판정과 후처리 제시 방식 (PLAN §3-개정2)
//   ① 1차 해 = 54칸 정답까지 (S2 색상 해). 판정도 54칸 정답.
//   ② 그 상태의 잔여 중심 회전 6개(면 정면 시계 각)를 계산해 복원 안내로 제시한다.
//      - 각 면의 캡을 그 각만큼 반대로 돌리면 정렬된다 (그림큐브 캡은 손으로 돌린다).
//      - 잔여 각이 face turn alg 합산으로 0에 도달 가능한 조합(테이블 키)이면
//        restoreAlg를 병기한다. 적용 후 색상 해를 2차로 재적용해야 한다.
//
// 로직 중복 금지 (규칙 4): 이동 적용·재생·검사는 cubeEngine.mjs의
//   applyAlg / isSolved / centerCapTwist만 사용한다. 이 파일은 조회와 조립만 한다.

import {
  applyAlg, isSolved, isFaceletsSolved, solvedFacelets, solvedCenters, centerCapTwist, FACES,
} from './cubeEngine.mjs';
import { solve, initSolver } from './solver.mjs';
import { getCenterTable, hasCenterTable } from './centerTable.mjs';

const tableOrNull = () => (hasCenterTable() ? getCenterTable() : null);

const norm = (x) => ((x % 360) + 360) % 360;
export const centerKey = (centers) => centers.map(norm).join(',');
export const lookupRestore = (centers) => {
  const t = tableOrNull();
  return t ? t[centerKey(centers)] || null : null;
};
export const tableSize = () => (tableOrNull() ? Object.keys(tableOrNull()).length : 0);

// ① 1차 해: 54칸 정답까지 (S2 색상 해). Singmaster 토큰 열 반환.
// 주의: cubejs solve()는 이미 색 정렬된 상태에도 identity를 14수 alg로
//   돌려준다 (그 alg가 중심을 180,180으로 돌린다 → _out/dbg_d.txt 실측).
//   그래서 색 정렬 완료 상태에서는 솔버를 호출하지 않고 0이동으로 돌려준다.
export function colourSolution(facelets, centers) {
  if (isFaceletsSolved(facelets)) return [];
  initSolver();
  return solve(facelets, centers);
}

// ② 잔여 중심 회전 복원 안내.
// centers = 54칸 정답 상태의 중심 각(면 정면 시계 0/90/180/270).
// 반환
//   perFace[]  : { face, angle, capTwist }  capTwist = 캡을 반대로 돌릴 각
//   faceAlg    : 잔여 각을 face turn 합산으로 0에 돌리는 alg (테이블 키일 때만)
//   colourAgain: faceAlg 적용 후 54칸 정답으로 되돌리는 색상 해 (2차)
export function centerRestore(centers) {
  const key = centerKey(centers);
  const perFace = centers.map((a, i) => ({
    face: FACES[i],
    angle: norm(a),
    capTwist: (360 - norm(a)) % 360,
  }));

  const t = tableOrNull();
  const rec = t ? t[key] : null;
  let faceAlg = null;
  let colourAgain = null;
  if (rec && rec.restoreAlg && rec.restoreAlg.length) {
    faceAlg = rec.restoreAlg.slice();
    const after = applyAlg(solvedFacelets(), centers, faceAlg.join(' '));
    colourAgain = isFaceletsSolved(after.facelets) ? [] : colourSolution(after.facelets, after.centers);
  }

  return {
    key,
    perFace,
    faceAlg,
    colourAgain,
    capOnlyEnd: true,
    twistSum: perFace.reduce((s, x) => s + x.capTwist, 0),
  };
}

// 전체 절차 (앱이 화면에 순서대로 보여줄 단위)
//   단계 1: 색상 해 (54칸 정답까지)
//   단계 2: 중심 복원 안내 (캡 정렬 지시 + 가능한 경우 face turn alg 병기)
export function fullSolve(facelets, centers) {
  const colour = colourSolution(facelets, centers);
  const after = applyAlg(facelets, centers, colour.join(' '));
  const restore = centerRestore(after.centers);
  return {
    colour,
    restore,
    alg: colour,
    endState: centerCapTwist(after.facelets, after.centers),
  };
}

export const formatAlg = (alg) => alg.join(' ');
export { solvedFacelets, solvedCenters, isSolved };
