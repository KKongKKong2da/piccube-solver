// S2 검증
//
// 판정 기준 (PLAN §5 S2 + §6 테스트 도안 ㄱ)
//   랜덤 20수 섞은 상태 100종 → 제시된 해 적용 → 54칸 원복 100/100.
//   "54칸 원복"은 도안 ㄱ(면당 동일 표식 9개, 색상 등가) 기준으로 색 정렬이
//   끝났다는 뜻이다. 이 단계의 솔버는 min2phase(C1)이고, min2phase는 중심 그림
//   회전을 보지 않는다 (C2: 라이브러리 그대로 사용).
//   그래서 해 적용 후 중심 회전각이 남는다. 이 잔여는 스텁으로 0 처리하지 않고
//   그대로 수치로 보고하며, 복원은 S3-2 후처리 테이블의 몫이다 (C3).
//   완전 풀림(54칸+중심 0) 판정은 중심 회전이 0인 도안 ㄴ 단계(S3-2)에서 한다.
//
// 부가 검사
//   ① 섞기 20수 → 역순 20수 → 원상복귀: 엔진(규칙 4의 정본) 무결.
//   ② 입력이 중심 회전 0인 상태 100종(거부 샘플링)에서도 54칸 원복 100/100.
//      이 조합에서 중심 회전 잔여가 0이 되는지는 솔버의 중심 무지식을 보여주는
//      참고 수치로만 출력한다 (판정 조건으로 쓰지 않는다).
//
// 규칙 3: 테스트 상태는 "푼 상태 + 랜덤 이동 N수"로만 생성한다.
// 규칙 4: 상태 재생·검사는 cubeEngine.mjs의 applyAlg/isSolved만 사용한다.

import {
  applyAlg, randomMoves, inverseTokens, isSolved, solvedFacelets, solvedCenters, FACES,
} from '../src/lib/cubeEngine.mjs';
import { solve, initSolver } from '../src/lib/solver.mjs';

const N_CASES = 100;
const N_SCRAMBLE = 20;

initSolver();

const centerSum = (c) => c.reduce((a, b) => a + (b % 360), 0);

function runSet(label, makeScramble) {
  const failures = [];
  let faceOk = 0, centersZero = 0, fullyOk = 0, solverErrors = 0, inverseOk = 0;
  const solLens = [];
  const residual = [];

  for (let i = 0; i < N_CASES; i++) {
    const scramble = makeScramble();
    const scrambled = applyAlg(solvedFacelets(), solvedCenters(), scramble.join(' '));

    const undone = applyAlg(scrambled.facelets, scrambled.centers, inverseTokens(scramble).join(' '));
    if (isSolved(undone.facelets, undone.centers)) inverseOk++;
    else failures.push({ i, why: 'scramble inverse broken', scramble: scramble.join(' ') });

    let solution;
    try {
      solution = solve(scrambled.facelets, scrambled.centers);
    } catch (e) {
      solverErrors++;
      failures.push({ i, why: 'solver threw: ' + e.message, scramble: scramble.join(' ') });
      continue;
    }
    solLens.push(solution.length);

    const after = applyAlg(scrambled.facelets, scrambled.centers, solution.join(' '));
    const faceMatch = after.facelets.every((v, k) => v === k);
    if (faceMatch) faceOk++;
    if (centerSum(after.centers) === 0) centersZero++;
    if (isSolved(after.facelets, after.centers)) fullyOk++;
    residual.push(after.centers.join(','));
    if (!faceMatch) {
      failures.push({
        i, why: '54cells not restored',
        scramble: scramble.join(' '),
        solution: solution.join(' '),
        afterFacelets: after.facelets.join(','),
        afterCenters: after.centers.join(','),
      });
    }
  }

  console.log('--- ' + label + ' ---');
  console.log('  scramble inverse :', inverseOk, '/', N_CASES);
  console.log('  solver exceptions:', solverErrors);
  console.log('  54cells restored :', faceOk, '/', N_CASES, '  <== S2 판정 (도안 ㄱ 색 정렬)');
  console.log('  center residual 0:', centersZero, '/', N_CASES, '  (S3-2 후처리 항목, 참고 수치)');
  console.log('  fully solved     :', fullyOk, '/', N_CASES, '  (S3-2 판정 항목, 참고 수치)');
  if (solLens.length) {
    const s = solLens.slice().sort((a, b) => a - b);
    console.log('  sol len min/med/max:', s[0], s[Math.floor(s.length / 2)], s[s.length - 1]);
  }
  console.log('  residual samples :', residual.slice(0, 3).join(' | '));
  if (failures.length) {
    console.log('  failures (max 5):');
    failures.slice(0, 5).forEach((f) => console.log('   ', JSON.stringify(f)));
  }
  return { faceOk, centersZero, fullyOk, solverErrors, inverseOk, failures };
}

const plain = runSet('A. random 20 moves, 100 states', () => randomMoves(N_SCRAMBLE));

// 입력 상태가 중심 회전 0인 조합 (각 면 power 합이 4의 배수) — 랜덤 생성의 거부 샘플링
function scrambleCentersZero() {
  for (let attempt = 0; attempt < 200000; attempt++) {
    const moves = randomMoves(N_SCRAMBLE);
    const power = { U: 0, R: 0, F: 0, D: 0, L: 0, B: 0 };
    for (const t of moves) power[t[0]] += t.length === 1 ? 1 : (t[1] === '2' ? 2 : 3);
    if (FACES.every((f) => power[f] % 4 === 0)) return moves;
  }
  throw new Error('no center-zero scramble found');
}
const cz = runSet('B. random 20 moves sampled so the scrambled state has center rotation 0, 100 states', scrambleCentersZero);

const PASS =
  plain.faceOk === N_CASES && plain.solverErrors === 0 && plain.inverseOk === N_CASES &&
  plain.failures.length === 0 &&
  cz.faceOk === N_CASES && cz.solverErrors === 0 && cz.inverseOk === N_CASES &&
  cz.failures.length === 0;

console.log('S2 판정 = 54칸 원복 100/100 (A·B 모두). 중심 회전 잔여는 S3-2로 이관한다.');
console.log(PASS ? 'S2 RESULT: PASS' : 'S2 RESULT: FAIL');
process.exit(PASS ? 0 : 1);
