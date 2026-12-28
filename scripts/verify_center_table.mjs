// S3-1 테이블 검증 (v7 스키마: makeAlg / restoreAlg) — PLAN §3-개정2 기준
//
// 테이블 항목 rec (키 = 중심 각 벡터, 54칸 정답 상태에서 실측 잔여)
//   rec.makeAlg   : 푼 상태에 적용하면 facelets 54칸 정답 + 중심 각 = 키가 되는 alg
//   rec.restoreAlg: 그 alg의 역. 54칸 정답+키 각 상태를 완전 풀림으로 돌린다.
//
// 검사 (v7 스키마 + 개정2로 갱신)
//   V1  makeAlg → 각 벡터 == 키 + facelets 54칸 정답 + 중심 자리 정렬
//   V2  (54칸 정답 + 키 각) + restoreAlg → 완전 풀림
//   V2b restoreAlg == makeAlg의 역 (facelet/중심 경로 항등)
//   V5  최단성 (len1,2 face turn 대체 없음)
//   키 정합: 각 합 짝수만 (홀수는 54칸 정답과 양립 불가)
//   참고 수치 (게이트 제외, §3-개정2): A안 루프 종결/진동, 짝수 2048 중 보유, S2 실측 잔여 커버
//
// 규칙 4: 상태 재생·검사는 cubeEngine.mjs 함수만 사용한다.

import { readFileSync } from 'node:fs';
import {
  applyAlg, randomMoves, solvedFacelets, solvedCenters, isSolved, inverseTokens,
  isFaceletsSolved, CENTER_FACELET, FACES,
} from '../src/lib/cubeEngine.mjs';
import { solve, initSolver } from '../src/lib/solver.mjs';

initSolver();
const json = JSON.parse(readFileSync('data/center-orient-table.json', 'utf8'));
const table = json.table;
const norm = (x) => ((x % 360) + 360) % 360;
const keyOf = (c) => c.map(norm).join(',');
const parity = (k) => k.split(',').reduce((a, x) => a + Number(x) / 90, 0) % 2;

const TOKENS = FACES.flatMap((f) => [f, f + "'", f + '2']);
const SHORT = [];
for (const t of TOKENS) SHORT.push([t]);
for (const t of TOKENS) for (const u of TOKENS) SHORT.push([t, u]);

const keys = Object.keys(table);
console.log('테이블 키 수:', keys.length, '(json.total=' + json.total + ')');

let v1 = 0, v2 = 0, v2b = 0, v5 = 0, v6 = 0, v6n = 0;
let loopTerminated = 0, loopVibrate = 0;
let evenCovered = 0, evenTotal = 0;
let parityOk = true;
const bad = [];

for (const key of keys) {
  const rec = table[key];
  const make = rec.makeAlg || [];
  const restore = rec.restoreAlg || [];

  // V1
  const s1 = applyAlg(solvedFacelets(), solvedCenters(), make.join(' '));
  const v1ok = keyOf(s1.centers) === key &&
    isFaceletsSolved(s1.facelets) &&
    CENTER_FACELET.every((p, i) => Math.floor(s1.facelets[p] / 9) === i);
  if (v1ok) v1++;
  else if (bad.length < 6) bad.push({ key, why: 'V1 makeAlg mismatch', got: keyOf(s1.centers) });

  // V2
  const s2 = applyAlg(s1.facelets, s1.centers, restore.join(' '));
  if (isSolved(s2.facelets, s2.centers)) v2++;
  else if (bad.length < 6) bad.push({ key, why: 'V2 not fully solved', alg: restore.join(' ') });

  // V2b
  const a = applyAlg(s1.facelets, s1.centers, restore.join(' '));
  const b = applyAlg(s1.facelets, s1.centers, inverseTokens(make).join(' '));
  if (a.facelets.join(',') === b.facelets.join(',') && a.centers.join(',') === b.centers.join(',')) v2b++;
  else if (bad.length < 6) bad.push({ key, why: 'V2b restoreAlg != inverse(makeAlg)' });

  if (parity(key) !== 0) parityOk = false;

  // V5 최단성
  let shorter = null;
  for (const alt of SHORT) {
    if (alt.length >= restore.length) continue;
    const t = applyAlg(s1.facelets, s1.centers, alt.join(' '));
    if (isSolved(t.facelets, t.centers)) { shorter = alt.join(' '); break; }
  }
  if (!shorter) v5++;
  else if (bad.length < 6) bad.push({ key, why: 'V5 shorter alg exists', mine: restore.join(' '), alt: shorter });

  // 참고: A안 루프 종결/진동 분포
  let cur = { facelets: s1.facelets.slice(), centers: s1.centers.slice() };
  let rounds = 0;
  let done = false;
  while (rounds < 8) {
    const sol = isFaceletsSolved(cur.facelets) ? [] : solve(cur.facelets, cur.centers);
    cur = applyAlg(cur.facelets, cur.centers, sol.join(' '));
    const k = keyOf(cur.centers);
    if (k === '0,0,0,0,0,0') { done = isSolved(cur.facelets, cur.centers); break; }
    const recK = table[k];
    if (!recK) break;
    cur = applyAlg(cur.facelets, cur.centers, recK.restoreAlg.join(' '));
    rounds++;
    if (isSolved(cur.facelets, cur.centers)) { done = true; break; }
  }
  if (done) loopTerminated++; else loopVibrate++;
}

// 참고: 짝수 2048 중 보유
for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++)
  for (let d = 0; d < 4; d++) for (let e = 0; e < 4; e++) for (let f = 0; f < 4; f++) {
    const v = [a * 90, b * 90, c * 90, d * 90, e * 90, f * 90];
    if ((a + b + c + d + e + f) % 2) continue;
    evenTotal++;
    if (table[v.join(',')]) evenCovered++;
  }

// 참고: S2 실측 잔여 100종 커버
for (let i = 0; i < 100; i++) {
  const sc = randomMoves(20);
  const st = applyAlg(solvedFacelets(), solvedCenters(), sc.join(' '));
  const sol = solve(st.facelets, st.centers);
  const after = applyAlg(st.facelets, st.centers, sol.join(' '));
  v6n++;
  if (table[keyOf(after.centers)]) v6++;
}

console.log('V1  makeAlg → 키 각+54칸 정답 :', v1, '/', keys.length);
console.log('V2  +restoreAlg → 완전 풀림   :', v2, '/', keys.length);
console.log('V2b restoreAlg == 역(makeAlg) :', v2b, '/', keys.length);
console.log('V5  최단성(len1,2 대체 없음)  :', v5, '/', keys.length);
console.log('키 정합(각 합 짝수만)         :', parityOk ? 'OK' : 'FAIL');
console.log('--- 참고 수치 (PLAN §3-개정2: 게이트 제외) ---');
console.log('참고 A안 루프 종결/진동       :', loopTerminated, '/', loopVibrate);
console.log('참고 짝수 2048 중 보유        :', evenCovered, '/', evenTotal);
console.log('참고 S2 실측 잔여 커버        :', v6, '/', v6n);

let fails = 0;
for (const [n, got, want] of [['V1', v1, keys.length], ['V2', v2, keys.length],
  ['V2b', v2b, keys.length], ['V5', v5, keys.length]]) {
  if (got !== want) { fails++; console.log('FAIL', n, got, '/', want); }
}
if (!parityOk) fails++;
bad.forEach((b) => console.log('   bad:', JSON.stringify(b)));

console.log(fails === 0 ? 'S3-1 TABLE VERIFY: ALL PASS' : 'S3-1 TABLE VERIFY: FAILS=' + fails);
process.exit(fails === 0 ? 0 : 1);
