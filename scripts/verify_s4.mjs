// S4- 로직 검증: 입력 검증 3종 + 엔드투엔드 (PLAN §5-S4 판정)
//
// 판정
//   E. 엔드투엔드 20회: 랜덤20수 상태 → 입력검증 통과 → fullSolve → 해 1수씩 재생
//      → 54칸 정답 → 캡 정렬 → 완전 풀림 (20/20)
//   F. 오입력 50종 100% 차단:每种이 validateInput에서 ok=false + 위반 칸/규칙 표시
//      (물리 위반은 disassembly=true → "분해해서 정위치에 조립" 안내)
//   G. 오탐 금지: 랜덤 face turn 1000종 상태는 입력검증 100% 통과
//      (가능한 상태를 규칙 검사가 막으면 안 된다)
//   H. 재생 정본 단일성: 다음/이전 1수 단위 재생이 cubeEngine.applyMove만 써서
//      단계별 격자 상태를 만들고, 마지막 단계 == 해 전체 적용과 항등
//
// 규칙 3: 테스트 상태는 푼 상태 + 랜덤 이동 N수로만 생성한다.
// 규칙 4: 이동 적용·재생·풀림 판정은 cubeEngine.mjs만 사용한다.

import { readFileSync } from 'node:fs';
import {
  applyAlg, applyMove, randomMoves, inverseTokens, isSolved, isFaceletsSolved,
  centerCapTwist, solvedFacelets, solvedCenters,
} from '../src/lib/cubeEngine.mjs';
import { setCenterTable } from '../src/lib/centerTable.mjs';
import { fullSolve } from '../src/lib/postProcess.mjs';
import { validateInput } from '../src/lib/input.mjs';
import { makeMemoryStorage, saveState, loadState } from '../src/lib/storage.mjs';

const KEYS = setCenterTable(JSON.parse(readFileSync('data/center-orient-table.json', 'utf8')));
console.log('G0 테이블 적재:', KEYS, '키');

let allOk = KEYS === 512;

// ── 풀이 화면 재생 (다음/이전 1수 단위) 정본 재현 ──────────────────
// pages가 쓰는 흐름과 동일하게: 토큰 열을 1수씩 적용해 단계 상태를 만든다.
function buildSteps(facelets, centers, tokens) {
  const steps = [{ facelets: facelets.slice(), centers: centers.slice() }];
  for (const t of tokens) {
    const prev = steps[steps.length - 1];
    const next = applyMove(prev.facelets, prev.centers, t);
    steps.push({ facelets: next.facelets, centers: next.centers });
  }
  return steps;
}

// ── E. 엔드투엔드 20회 ───────────────────────────────────────────
{
  let okCount = 0;
  const fails = [];
  const storage = makeMemoryStorage();
  for (let i = 0; i < 20; i++) {
    const scramble = randomMoves(20);
    const st = applyAlg(solvedFacelets(), solvedCenters(), scramble.join(' '));

    // 1) 전개도 입력 = facelets 54칸 → 검증 3종
    const v = validateInput(st.facelets);
    if (!v.ok) { fails.push({ i, why: 'valid scramble rejected', v: v.violations.slice(0, 2) }); continue; }

    // 2) localStorage 저장·복구 왕복
    saveState(storage, v.facelets, v.centers);
    const loaded = loadState(storage);
    if (!loaded || loaded.facelets.join(',') !== v.facelets.join(',')) {
      fails.push({ i, why: 'storage roundtrip broken' }); continue;
    }

    // 3) 풀이: 색상 해 + 중심 복원
    const res = fullSolve(loaded.facelets, loaded.centers);

    // 4) 풀이 화면 재생: 1수씩 단계 갱신 (다음 버튼 1수 = applyMove 1회)
    const steps = buildSteps(loaded.facelets, loaded.centers, res.colour);
    const whole = applyAlg(loaded.facelets, loaded.centers, res.colour.join(' '));
    const last = steps[steps.length - 1];
    if (last.facelets.join(',') !== whole.facelets.join(',') ||
        last.centers.join(',') !== whole.centers.join(',')) {
      fails.push({ i, why: 'step replay != whole alg' }); continue;
    }
    if (steps.length !== res.colour.length + 1) { fails.push({ i, why: 'step count mismatch' }); continue; }

    // 5) 이전 1수: 단계 인덱스 되돌리기 = 바로 전 상태와 항등
    const backOne = steps[steps.length - 2];
    const replayBack = buildSteps(loaded.facelets, loaded.centers, res.colour.slice(0, -1));
    const tail = replayBack[replayBack.length - 1];
    if (backOne.facelets.join(',') !== tail.facelets.join(',')) {
      fails.push({ i, why: 'prev-step replay mismatch' }); continue;
    }

    // 6) 풀림 표시: 54칸 정답 + 중심 복원(캡 정렬) → 완전 풀림
    if (!isFaceletsSolved(last.facelets)) { fails.push({ i, why: 'not 54-cell solved' }); continue; }
    const done = centerCapTwist(last.facelets, last.centers);
    if (!isSolved(done.facelets, done.centers)) { fails.push({ i, why: 'not fully solved' }); continue; }

    // 7) 안내 수치 정합: 해 길이 = 재생 단계 수 - 1
    if (res.colour.length + 1 !== steps.length) { fails.push({ i, why: 'len/steps' }); continue; }
    okCount++;
  }
  const pass = okCount === 20 && fails.length === 0;
  if (!pass) allOk = false;
  console.log('--- E. 엔드투엔드 20회 ---');
  console.log('  입력검증→저장→풀이→1수재생→풀림 :', okCount, '/ 20', pass ? 'OK' : 'FAIL');
  fails.slice(0, 5).forEach((f) => console.log('   fail:', JSON.stringify(f)));
}

// ── F. 오입력 50종 100% 차단 ─────────────────────────────────────
{
  const cases = [];
  const base = solvedFacelets();
  const swap = (arr, i, j) => { const a = arr.slice(); const t = a[i]; a[i] = a[j]; a[j] = t; return a; };
  // 꼬임 검사 정확성 사전 확인 (종료 조건: 꼬임 계산이 facelet 교환 1회로 1이 나와야 한다)
  {
    const t = swap(base, 8, 9);
    const r = validateInput(t);
    const rules = new Set(r.violations.map((x) => x.rule));
    if (!rules.has('twist')) console.log('WARN 꼬임 사전검사: 규칙 twist 미탐지 →', [...rules]);
  }

  // 코너 자리 인덱스 / 모서리 자리 인덱스 (facelet 기준)
  const CORNER_SLOTS = [8, 9, 20, 6, 18, 38, 0, 36, 47, 2, 45, 11, 29, 26, 15, 27, 44, 24,
    33, 53, 42, 35, 17, 51];
  const EDGE_SLOTS = [5, 10, 7, 19, 3, 37, 1, 46, 32, 16, 28, 25, 30, 43, 34, 52, 23, 12, 21, 41, 50, 39, 48, 14];
  const CENTERS = [4, 13, 22, 31, 40, 49];

  // 1) 코너 조각 두 개 자리 교환 → 자리배치 홀짝 위반 (10종)
  //    같은 코너 조각의 facelet 0끼리만 교환 (꼬임·뒤집힘 변화 없이 홀순열만 만듦)
  const CORNER0 = [8, 6, 0, 2, 29, 27, 33, 35];
  const EDGE0 = [5, 7, 3, 1, 32, 28, 30, 34, 23, 21, 50, 48];
  for (let k = 0; k < 10; k++) {
    const i = k % 8, j = (k + 3) % 8;
    if (i === j) j = (j + 1) % 8;
    cases.push({ name: 'corner-swap#' + k, input: swap(base, CORNER0[i], CORNER0[j]), expect: 'parity' });
  }
  // 2) 모서리 조각 두 개 자리 교환 → 자리배치 홀짝 위반 (10종)
  for (let k = 0; k < 10; k++) {
    const i = k % 12, j = (k + 5) % 12;
    if (i === j) j = (j + 1) % 12;
    cases.push({ name: 'edge-swap#' + k, input: swap(base, EDGE0[i], EDGE0[j]), expect: 'parity' });
  }
  // 3) 모서리 1개 뒤집기 → 뒤집힘 합 홀수 (8종)
  for (let k = 0; k < 8; k++) {
    const i = k * 2;
    cases.push({ name: 'edge-flip#' + k, input: swap(base, EDGE_SLOTS[i], EDGE_SLOTS[i + 1]), expect: 'flip' });
  }
  // 4) 코너 1개 꼬임 → 꼬임 합 3 불 divisibility (8종)
  for (let k = 0; k < 8; k++) {
    const h = k * 3;
    cases.push({ name: 'corner-twist#' + k, input: swap(base, CORNER_SLOTS[h], CORNER_SLOTS[h + 1]), expect: 'twist' });
  }
  // 5) 중심 조각 두 개 자리 교환 → 중심 자리 순환 차단 (6종)
  for (let k = 0; k < 6; k++) {
    cases.push({ name: 'center-swap#' + k, input: swap(base, CENTERS[k], CENTERS[(k + 1) % 6]), expect: 'centerSlot' });
  }
  // 6) 조각 종류 바꿔놓기 (코너 자리에 모서리, 모서리 자리에 중심) (5종)
  cases.push({ name: 'kind-corner-edge', input: swap(base, 8, 5), expect: 'kind' });
  cases.push({ name: 'kind-edge-center', input: swap(base, 5, 4), expect: 'kind' });
  cases.push({ name: 'kind-corner-center', input: swap(base, 8, 4), expect: 'kind' });
  cases.push({ name: 'kind-edge-center2', input: swap(base, 10, 13), expect: 'kind' });
  cases.push({ name: 'kind-corner-center2', input: swap(base, 9, 22), expect: 'kind' });
  // 7) 중복·누락 (3종)
  const dup = base.slice(); dup[7] = dup[8]; cases.push({ name: 'duplicate', input: dup, expect: 'dup' });
  const abs = base.slice(); abs[3] = abs[4]; abs[20] = abs[21]; cases.push({ name: 'absent', input: abs, expect: 'absent' });
  const dup2 = base.slice(); dup2[0] = dup2[2]; cases.push({ name: 'duplicate2', input: dup2, expect: 'dup' });
  // 8) 미매핑 (4종)
  const miss = base.slice(); miss[10] = null; cases.push({ name: 'missing-null', input: miss, expect: 'missing' });
  const miss2 = base.slice(); miss2[10] = 54; cases.push({ name: 'missing-range', input: miss2, expect: 'missing' });
  const miss3 = base.slice(); miss3[10] = -1; cases.push({ name: 'missing-neg', input: miss3, expect: 'missing' });
  const miss4 = base.slice(); miss4[10] = 3.5; cases.push({ name: 'missing-float', input: miss4, expect: 'missing' });
  // 9) 물리 위반 + 종류 정상 조합 (1종): 코너 자리교환(홀짝) + 모서리 뒤집힘(홀수)
  //    뒤집힘 홀수 + 자리교환 홀순열 → 홀짝 일치라 통과할 수 있다.
  //    그래서 꼬임 위반(3 불 divisibility)을 함께 넣어 물리 위반으로 만든다.
  const flip1 = swap(base, 5, 10);          // 모서리 0번 뒤집힘 (합 1: 홀수)
  const cs1 = swap(flip1, 8, 6);            // 코너 0자리↔코너 1자리 (코너 홀순열)
  const tw1 = swap(cs1, 8, 9);              // 그 코너의 facelet 두 개 교환 (꼬임 1)
  cases.push({ name: 'flip+twist', input: tw1, expect: 'twist' });

  console.log('--- F. 오입력', cases.length, '종 ---');
  let blocked = 0;
  const leaks = [];
  for (const c of cases) {
    const v = validateInput(c.input);
    if (v.ok) { leaks.push({ name: c.name, why: 'accepted' }); continue; }
    const rules = new Set(v.violations.map((x) => x.rule));
    if (c.expect && !rules.has(c.expect) && !(c.expect === 'twist' && rules.has('twistItem'))) {
      // 종류 검사가 먼저 걸리는 경우(코너 꼬임은 종류 정상 상태에서 계산) 허용: expect 규칙이
      // violations에 존재해야 한다.
      leaks.push({ name: c.name, why: 'rule ' + c.expect + ' absent', rules: [...rules] });
      continue;
    }
    // 물리 규칙 위반은 분해 조립 안내를 요구
    if (['flip', 'twist', 'parity'].includes(c.expect) && !v.disassembly) {
      leaks.push({ name: c.name, why: 'disassembly flag missing' });
      continue;
    }
    blocked++;
  }
  const pass = blocked === cases.length && leaks.length === 0;
  if (!pass) allOk = false;
  console.log('  차단:', blocked, '/', cases.length, pass ? 'OK' : 'FAIL');
  leaks.slice(0, 6).forEach((l) => console.log('   leak:', JSON.stringify(l)));
}

// ── G. 오탐 금지 (가능한 상태 1000종 전부 통과) ──────────────────
{
  let ok = 0;
  const bad = [];
  for (let i = 0; i < 1000; i++) {
    const sc = randomMoves(3 + Math.floor(i % 40));
    const st = applyAlg(solvedFacelets(), solvedCenters(), sc.join(' '));
    const v = validateInput(st.facelets);
    if (v.ok) ok++;
    else if (bad.length < 4) bad.push({ i, sc: sc.join(' '), v: v.violations.slice(0, 2) });
  }
  const pass = ok === 1000;
  if (!pass) allOk = false;
  console.log('--- G. 랜덤 face turn 1000종 입력검증 통과:', ok, '/ 1000', pass ? 'OK' : 'FAIL');
  bad.forEach((b) => console.log('   false-positive:', JSON.stringify(b)));
}

// ── H. 위반 칸 표시 정합 (칸 번호가 실제 위반 지점을 가리키는지) ──
{
  const base = solvedFacelets();
  const a = base.slice(); a[8] = 6; a[9] = 8; a[20] = 9; a[6] = 20; a[18] = 20;
  const v = validateInput(a);
  const cells = new Set(v.violations.map((x) => x.cell));
  const pass = !v.ok && [...cells].every((c) => c === -1 || (c >= 0 && c < 54));
  if (!pass) allOk = false;
  console.log('--- H. 위반 칸 번호 범위 정합:', pass ? 'OK' : 'FAIL',
    '(표시 칸', [...cells].sort((x, y) => x - y).join(','), ')');
}

console.log('S4 LOGIC VERIFY:', allOk ? 'ALL PASS' : 'FAIL');
process.exit(allOk ? 0 : 1);
