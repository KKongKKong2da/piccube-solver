// facelets 54칸 → cubejs 54색 문자열 변환 정본 (S2)
//
// 표기 (cubeEngine.mjs 정본)
//   facelets[p] = 칸 p에 놓인 facelet 번호. facelet 번호 q는 푼 상태에서 칸 q에 있던
//   스티커이며, 그 스티커의 색은 BASE_COLOR[q]로 고정된다.
//
// 정답 지도 ㄱ (색상 등가 도안, PLAN §6)
//   푼 상태: facelets[p] = p → 칸 p의 색 = BASE_COLOR[p].
//   섞인 상태: 칸 p에 facelet q가 왔으므로 칸 p의 색 = BASE_COLOR[q].
//   → colorString(facelets)[p] = BASE_COLOR[facelets[p]].
//   조각(코너 3facelet, 모서리 2facelet)의 꼬임·뒤집힘은 facelet 색 배열에
//   이미 인코딩된다 (cubejs asString이 같은 표현).
//
// 오입력 차단 (S4 검증 ②와 같은 규칙, S2는 사전 방어)
//   - facelet 종류(중심/코너/모서리)가 다른 칸에 온 배치 → 에러.
//   - 중심 facelet 순환(슬라이스·통째회전 결과) → S2 범위 밖 에러.
//   - facelet 값 중복·범위 밖 → 에러.
//
// 중심 그림 회전(centers)은 facelet과 무관한 "그림 회전각"이다.
//   1차 색상 정렬에서는 중심 스티커가 기준 면을 고정한 상태로 cubejs에 넘긴다.
//   중심 회전각 복원은 S3-2 후처리의 몫 (PLAN §4-C3).
//
// 규칙 4: 상태 재생·검사는 cubeEngine.mjs만 사용한다. 이 파일은 라이브러리 입력 변환.

import Cube from 'cubejs';
import { BASE_COLOR, CENTER_FACELET } from './cubeEngine.mjs';

let solverReady = false;
export function initSolver() {
  if (!solverReady) {
    Cube.initSolver();
    solverReady = true;
  }
}

// facelet p의 종류: 0 중심, 1 코너, 2 모서리
const KIND_OF = new Array(54).fill(-1);
CENTER_FACELET.forEach((p) => { KIND_OF[p] = 0; });
[8, 9, 20, 6, 18, 38, 0, 36, 47, 2, 45, 11, 29, 26, 15, 27, 44, 24, 33, 53, 42, 35, 17, 51]
  .forEach((p) => { KIND_OF[p] = 1; });
[5, 10, 7, 19, 3, 37, 1, 46, 32, 16, 28, 25, 30, 43, 34, 52, 23, 12, 21, 41, 50, 39, 48, 14]
  .forEach((p) => { KIND_OF[p] = 2; });

// facelets 54칸 → 54색 문자열 (cubejs asString 포맷)
export function colorString(facelets) {
  if (facelets.length !== 54) throw new Error('facelets length ' + facelets.length);
  const seen = new Set();
  const out = new Array(54);
  for (let p = 0; p < 54; p++) {
    const q = facelets[p];
    if (!(q >= 0 && q < 54)) throw new Error('facelet value out of range at cell ' + p + ': ' + q);
    if (seen.has(q)) throw new Error('duplicate facelet ' + q + ' at cell ' + p);
    seen.add(q);
    if (KIND_OF[q] !== KIND_OF[p]) {
      throw new Error(
        `kind mismatch: facelet ${q} (${['center', 'corner', 'edge'][KIND_OF[q]]}) on cell ${p} (${['center', 'corner', 'edge'][KIND_OF[p]]})`
      );
    }
    out[p] = BASE_COLOR[q];
  }
  return out.join('');
}

// facelets 54칸 → cubejs 인스턴스
export function toCube(facelets, centers) {
  if (CENTER_FACELET.some((p) => facelets[p] !== p)) {
    throw new Error('center facelets are permuted; slice/whole rotations are out of S2 scope');
  }
  const cube = Cube.fromString(colorString(facelets));
  for (let i = 0; i < 6; i++) cube.center[i] = i;
  return cube;
}

// 솔버 해 (공식 문자열). 1차 색상 정렬 기준.
export function solve(facelets, centers) {
  initSolver();
  const alg = toCube(facelets, centers).solve();
  return String(alg).trim().split(/\s+/).filter(Boolean);
}

export { Cube };
