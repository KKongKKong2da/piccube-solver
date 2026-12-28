// S3-2 검증 — PLAN §3-개정2 (2026-12-29) 판정 기준
//
// ══ 판정 기준 (PLAN 정본이 milestones/S3.md 문구보다 우선) ══
//   ① 1차 해는 54칸 정답까지: 100종 → 색상 해 → 54칸 정답 100/100
//   ② 중심 후처리: 잔여 각 6개 복원 안내 → 캡 정렬(centerCapTwist) →
//      54칸 정답 + 중심 0도 완전 풀림 100/100
//   ③ faceAlg 병기 케이스: 병기 alg 적용 → facelets 섞임 → colourAgain(2차 색상 해)
//      → 54칸 정답 복귀 → 캡 정렬 → 완전 풀림 (병기 케이스 전수)
//   ④ 안내 숫자 정확성: angle + capTwist == 0 (mod 360) 전수
//
// 규칙 3: 테스트 상태는 "푼 상태 + 랜덤 이동 N수"로만 생성한다.
// 규칙 4: 상태 재생·검사는 cubeEngine.mjs의 applyAlg/isSolved/centerCapTwist만 사용한다.

import { readFileSync } from 'node:fs';
import {
  applyAlg, randomMoves, inverseTokens, isSolved, isFaceletsSolved,
  centerCapTwist, solvedFacelets, solvedCenters,
} from '../src/lib/cubeEngine.mjs';
import { setCenterTable } from '../src/lib/centerTable.mjs';
import { fullSolve, centerRestore, centerKey, tableSize } from '../src/lib/postProcess.mjs';

// 게이트 0: 테이블 적재 확인 (미적재 상태로 ③이 0/0 통과하는 것을 방지)
const KEYS = setCenterTable(JSON.parse(readFileSync('data/center-orient-table.json', 'utf8')));
const TABLE_LOADED = tableSize() === KEYS && KEYS === 512;
console.log('G0 테이블 적재:', TABLE_LOADED ? 'OK' : 'FAIL', '(키', KEYS, ')');

const N = 100;
let allOk = true;
const norm = (x) => ((x % 360) + 360) % 360;

function runSet(label, n) {
  let colourOk = 0, capOk = 0, faceAlgOk = 0, faceAlgCases = 0, guideOk = 0, errors = 0, invOk = 0;
  const parity = { even: 0, odd: 0 };
  const twistDist = {};
  const lens = [];
  const failures = [];

  for (let i = 0; i < N; i++) {
    const scramble = randomMoves(n);
    const st = applyAlg(solvedFacelets(), solvedCenters(), scramble.join(' '));

    // 규칙 3 자가 점검: 역순 적용으로 원상복귀
    const undone = applyAlg(st.facelets, st.centers, inverseTokens(scramble).join(' '));
    if (isSolved(undone.facelets, undone.centers)) invOk++;
    else failures.push({ i, why: 'scramble inverse broken', scramble: scramble.join(' ') });

    let res;
    try {
      res = fullSolve(st.facelets, st.centers);
    } catch (e) {
      errors++;
      failures.push({ i, why: 'fullSolve threw: ' + e.message, scramble: scramble.join(' ') });
      continue;
    }

    // ① 색상 해 적용 → 54칸 정답
    const after = applyAlg(st.facelets, st.centers, res.colour.join(' '));
    const faceOk = isFaceletsSolved(after.facelets);
    if (faceOk) colourOk++;
    else failures.push({ i, why: 'colour alg did not reach 54-cell solved',
      scramble: scramble.join(' '), residual: after.facelets.filter((v, k) => v !== k).length });

    const c = after.centers.map(norm);
    const sum90 = c.reduce((s, x) => s + x / 90, 0) % 2;
    parity[sum90 ? 'odd' : 'even']++;

    const guide = centerRestore(c);
    lens.push(res.colour.length);
    twistDist[guide.twistSum] = (twistDist[guide.twistSum] || 0) + 1;

    // ④ 안내 숫자 정확성
    const guideGood = guide.perFace.every(
      (p) => (p.angle + p.capTwist) % 360 === 0
    ) && centerKey(guide.perFace.map((p) => p.angle)) === centerKey(c);
    if (guideGood) guideOk++;
    else failures.push({ i, why: 'guide angle/capTwist mismatch', key: guide.key });

    // ② 캡 정렬만으로 완전 풀림
    const capped = centerCapTwist(after.facelets, after.centers);
    if (isSolved(capped.facelets, capped.centers)) capOk++;
    else failures.push({ i, why: 'cap twist not fully solved', key: guide.key });

    // ③ faceAlg 병기 케이스: alg → 2차 색상 해 → 캡 정렬 → 완전 풀림
    if (guide.faceAlg && guide.faceAlg.length) {
      faceAlgCases++;
      try {
        const mixed = applyAlg(after.facelets, after.centers, guide.faceAlg.join(' '));
        const back = applyAlg(mixed.facelets, mixed.centers, guide.colourAgain.join(' '));
        const capped2 = centerCapTwist(back.facelets, back.centers);
        if (isSolved(capped2.facelets, capped2.centers)) faceAlgOk++;
        else failures.push({ i, why: 'faceAlg+colourAgain+cap not solved',
          key: guide.key, residual: centerKey(capped2.centers),
          faceResidual: back.facelets.filter((v, k) => v !== k).length });
      } catch (e) {
        failures.push({ i, why: 'faceAlg path threw: ' + e.message, key: guide.key });
      }
    }
  }

  const pass = colourOk === N && capOk === N && guideOk === N &&
    faceAlgOk === faceAlgCases && errors === 0 && failures.length === 0;
  if (!pass) allOk = false;
  const s = lens.slice().sort((a, b) => a - b);

  console.log('--- ' + label + ' ---');
  console.log('  scramble inverse       :', invOk, '/', N);
  console.log('  errors                 :', errors);
  console.log('  ① 색상 해 → 54칸 정답  :', colourOk, '/', N, colourOk === N ? 'OK' : 'FAIL');
  console.log('  ② 캡 정렬 → 완전 풀림  :', capOk, '/', N, capOk === N ? 'OK' : 'FAIL',
    '  <== S3-2 중심 판정');
  console.log('  ③ faceAlg 병기 경로    :', faceAlgOk, '/', faceAlgCases,
    faceAlgOk === faceAlgCases ? 'OK' : 'FAIL');
  console.log('  ④ 안내 숫자 정확성     :', guideOk, '/', N, guideOk === N ? 'OK' : 'FAIL');
  console.log('  잔여 각 합 짝수/홀수   :', parity.even, '/', parity.odd);
  console.log('  캡 정렬 합(도) 분포 상위:',
    JSON.stringify(Object.entries(twistDist).sort((a, b) => b[1] - a[1]).slice(0, 6)));
  if (s.length) console.log('  색상 해 길이 min/med/max:', s[0], s[Math.floor(s.length / 2)], s[s.length - 1]);
  if (failures.length) {
    console.log('  failures (max 5):');
    failures.slice(0, 5).forEach((f) => console.log('   ', JSON.stringify(f)));
  }
  return pass;
}

const pA = runSet('A. random 20 moves (100 states)', 20);
const pB = runSet('B. random 10 moves (100 states)', 10);
const pC = runSet('C. random 40 moves (100 states)', 40);

{
  const r = fullSolve(solvedFacelets(), solvedCenters());
  const ok = r.colour.length === 0 && r.restore.faceAlg === null && r.restore.twistSum === 0;
  console.log('--- D. 푼 상태 입력 → 0이동 + 중심 안내 없음:', ok ? 'OK' : 'FAIL', '---');
  if (!ok) allOk = false;
}

// centerCapTwist 가드: 54칸 정답이 아니면 거부 (임의 우회 차단)
{
  const bad = applyAlg(solvedFacelets(), solvedCenters(), "U");
  let rejected = false;
  try { centerCapTwist(bad.facelets, bad.centers); } catch (e) { rejected = true; }
  console.log('--- E. 54칸 미정답에서 캡 정렬 시도 → 거부:', rejected ? 'OK' : 'FAIL', '---');
  if (!rejected) allOk = false;
}

console.log('S3-2 판정 (PLAN §3-개정2): 색상 해 100종 54칸 정답 + 중심 복원 100종 완전 풀림');
console.log(pA && pB && pC && allOk && TABLE_LOADED ? 'S3-2 RESULT: PASS' : 'S3-2 RESULT: FAIL');
process.exit(allOk && TABLE_LOADED ? 0 : 1);
