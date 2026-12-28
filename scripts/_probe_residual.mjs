// face turn alg 적용 후 "facelets 정렬(도안 ㄱ)" 상태에서 중심 각 벡터 분포 조사
// 목적: S2 색상 해 적용 후 남는 잔여 중심 각이 어떤 벡터들인지 실측한다.
import {
  applyAlg, randomMoves, solvedFacelets, solvedCenters, FACES, BASE_COLOR,
} from '../src/lib/cubeEngine.mjs';
import { solve, initSolver } from '../src/lib/solver.mjs';

initSolver();

// --- ① face turn 랜덤 alg (길별) 적용: facelets 정렬 상태의 중심 각 ---
console.log('--- ① face turn 랜덤 alg → facelets 정렬 상태의 중심 각 ---');
for (const len of [4, 6, 8, 10, 12, 16, 20, 30]) {
  const seen = new Map();
  let faceSorted = 0;
  for (let i = 0; i < 6000; i++) {
    const alg = randomMoves(len);
    const st = applyAlg(solvedFacelets(), solvedCenters(), alg.join(' '));
    const NONC = new Set([4, 13, 22, 31, 40, 49]);
    if (!st.facelets.every((v, k) => NONC.has(k) || v === k)) continue;
    faceSorted++;
    const key = st.centers.map((x) => ((x % 360) + 360) % 360).join(',');
    seen.set(key, (seen.get(key) || 0) + 1);
  }
  const parityOdd = [...seen.keys()].filter((k) => {
    const s = k.split(',').reduce((a, b) => a + b / 90, 0);
    return s % 2 === 1;
  });
  console.log('  len' + String(len).padEnd(3),
    '정렬상태', faceSorted, '벡터종류', seen.size,
    '합홀수', parityOdd.length,
    seen.size ? '샘플 ' + [...seen.keys()].slice(0, 3).join(' | ') : '');
}

// --- ② S2 경로를 그대로: 랜덤 20수 → 솔버 해 → 잔여 중심 각 ---
console.log('\n--- ② S2 경로(랜덤20수→min2phase 해) 잔여 중심 각 분포 ---');
const res = new Map();
let odd = 0;
for (let i = 0; i < 200; i++) {
  const sc = randomMoves(20);
  const st = applyAlg(solvedFacelets(), solvedCenters(), sc.join(' '));
  const sol = solve(st.facelets, st.centers);
  const after = applyAlg(st.facelets, st.centers, sol.join(' '));
  if (!after.facelets.every((v, k) => v === k)) { console.log('  facelets 정렬 안 됨', sc.join(' ')); continue; }
  const key = after.centers.map((x) => ((x % 360) + 360) % 360).join(',');
  res.set(key, (res.get(key) || 0) + 1);
  const s = key.split(',').reduce((a, b) => a + b / 90, 0);
  if (s % 2 === 1) odd++;
}
console.log('  잔여 벡터 종류:', res.size, '/ 200표본, 합홀수', odd);
console.log('  종류 원문 12개:', [...res.keys()].slice(0, 12).join(' | '));
