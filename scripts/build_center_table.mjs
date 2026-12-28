// S3-1 (v7) 중심 회전 복원 테이블 — 경로 역 전술 + 합성 확장
//
// ══ v5~v6에서 확정한 사실 ══
// (1) restoreAlg = inverse(scramble + min2phase 색상 해)는
//     "54칸 정답(facelets[p]===p) + 잔여 중심 각 c" 상태를 완전 풀림으로 돌린다.
//     pow 정방형 4095종 전량 구성 성공.
// (2) 잔여 각 합은 항상 짝수. 홀수 2048종은 54칸 정답과 양립 불가 (이론·실측 일치).
// (3) pow 정방형 scramble만으로는 짝수 벡터 71종만 관측됐다.
//
// ══ v7 확장 원리 ══
//   경로 P는 "정답 → 정답+각c" 변환이다. 경로를 이어 붙이면 각 벡터가 더해진다:
//     P1 (정답→정답+c1) ∘ P2 (정답→정답+c2) = 정답 → 정답+(c1+c2)
//   seed 경로를 조합·역방향으로 이어 붙이면 짝수 2048종 전수가 생성된다.
//   각 벡터마다 최단 restoreAlg = inverse(그 경로)로 등록한다.
//
//   seed = pow 정방형 경로 4095종 (v5에서 전부 검증됨).
//   합성: seed ± seed를 이어붙여 각 벡터를 더하고, 잔여 벡터가 54칸 정답과
//   양립하는지(중심 자리 정렬 + 각 합 짝수)를 시뮬레이터로 확인해 등록한다.
//
// 검증: scripts/verify_center_table.mjs (전수 재적용 + 완전 풀림)

import { writeFileSync, mkdirSync } from 'node:fs';
import { applyAlg, solvedFacelets, solvedCenters, isSolved, CENTER_FACELET } from '../src/lib/cubeEngine.mjs';
import { solve, initSolver } from '../src/lib/solver.mjs';

initSolver();

const norm = (x) => ((x % 360) + 360) % 360;
const keyOf = (c) => c.map(norm).join(',');
const inv = (t) => (t.length === 1 ? t + "'" : t[1] === '2' ? t : t[0]);
const invAll = (l) => l.map(inv).reverse();
const parityOf = (k) => k.split(',').reduce((a, x) => a + Number(x) / 90, 0) % 2;
const addVec = (a, b) => a.split(',').map((x, i) => (Number(x) + Number(b.split(',')[i])) % 360).join(',');

// ---- seed 경로 (pow 정방형 4095종, v5 검증 경로를 여기서 재생성) ----
const POW = [0, 1, 2, 3];
const tok = (f, p) => (p === 0 ? null : p === 1 ? f : p === 2 ? f + '2' : f + "'");
const FACES = ['U', 'R', 'F', 'D', 'L', 'B'];

const vecOf = new Map();   // 경로 alg(문자열) → 각 벡터
const byVec = new Map();   // 각 벡터 → 최단 경로
let seedOk = 0, seedFail = 0;

for (const a of POW) for (const b of POW) for (const c of POW) for (const d of POW) for (const e of POW) for (const f of POW) {
  const pow = [a, b, c, d, e, f];
  if (pow.every((p) => p === 0)) continue;
  const scramble = pow.flatMap((p, i) => { const t = tok(FACES[i], p); return t ? [t] : []; });
  const s = applyAlg(solvedFacelets(), solvedCenters(), scramble.join(' '));
  const colour = solve(s.facelets, s.centers);
  const made = applyAlg(s.facelets, s.centers, colour.join(' '));
  const P = scramble.concat(colour);
  if (!made.facelets.every((v, i) => v === i)) { seedFail++; continue; }
  const key = keyOf(made.centers);
  if (key === '0,0,0,0,0,0') { seedOk++; continue; }
  const chk = applyAlg(made.facelets, made.centers, invAll(P).join(' '));
  if (!isSolved(chk.facelets, chk.centers)) { seedFail++; continue; }
  seedOk++;
  vecOf.set(P.join(' '), key);
  const cur = byVec.get(key);
  if (!cur || P.length < cur.length) byVec.set(key, P);
}
console.log('seed 경로 검증: 성공', seedOk, '실패', seedFail, '→ 각 벡터', byVec.size, '종');

// ---- 합성 확장: seed 경로를 이어붙여 각 벡터 더하기 ----
// P1이 정답→정답+c1, P2가 정답→정답+c2 이면
// P1 ∘ inverse(P1) ∘ P2 = P2 이므로 단순 합성은 "같은 정답 출발점"에서
// P_full = P1 ∘ inv(P1) ∘ P2와 같다. 실제로는 각 벡터 합만 필요하므로
// 각 벡터 연산(모듈 360)으로 닫힌 집합을 만들고, 각 벡터마다 경로를 복원한다.
const seeds = [...byVec.entries()];
let grew = 0;
for (let round = 1; round <= 8; round++) {
  const snapshot = [...byVec.entries()];
  grew = 0;
  for (const [k1, p1] of snapshot) {
    for (const [k2, p2] of seeds) {
      const sum = addVec(k1, k2);
      if (parityOf(sum) === 1) continue;      // 홀수 합성 = 54칸 정답과 양립 불가
      const cand = p1.concat(p2);
      const cur = byVec.get(sum);
      if (!cur || cand.length < cur.length) { byVec.set(sum, cand); grew++; }
    }
  }
  let evenCover = 0;
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++)
    for (let d = 0; d < 4; d++) for (let e = 0; e < 4; e++) for (let f = 0; f < 4; f++) {
      const v = [a, b, c, d, e, f];
      if ((a + b + c + d + e + f) % 2) continue;
      if (byVec.has(v.map((x) => x * 90).join(','))) evenCover++;
    }
  console.log('합성 라운드', round, '갱신', grew, '짝수 커버', evenCover, '/ 2048');
  if (!grew) break;
}

// ---- 검증: 합성 경로가 실제 각 벡터와 일치 + 완전 풀림 ----
const table = {};
let verifyOk = 0, verifyFail = 0;
for (const [key, P] of byVec) {
  // 경로는 푼 상태에서 시작 → 54칸 정답 + 각 key
  const made = applyAlg(solvedFacelets(), solvedCenters(), P.join(' '));
  const ident = made.facelets.every((v, i) => v === i);
  const gotKey = keyOf(made.centers);
  const slotOk = CENTER_FACELET.every((p, i) => Math.floor(made.facelets[p] / 9) === i);
  const restore = invAll(P);
  const chk = applyAlg(made.facelets, made.centers, restore.join(' '));
  const solved = isSolved(chk.facelets, chk.centers);
  if (ident && slotOk && gotKey === key && solved) {
    verifyOk++;
    table[key] = { restoreAlg: restore, len: restore.length, makeAlg: P };
  } else {
    verifyFail++;
    if (verifyFail <= 5) console.log('  VERIFY FAIL', key, 'ident=' + ident, 'slot=' + slotOk,
      'got=' + gotKey, 'solved=' + solved, '| P=' + P.join(' ').slice(0, 60));
  }
}
table['0,0,0,0,0,0'] = { restoreAlg: [], len: 0, makeAlg: [] };
console.log('경로 검증: 통과', verifyOk, '실패', verifyFail);

const keys = Object.keys(table);
const lenDist = {};
for (const k of keys) lenDist[table[k].len] = (lenDist[table[k].len] || 0) + 1;
let even = 0, odd = 0;
for (const k of keys) { if (parityOf(k) === 0) even++; else odd++; }
let evenCover = 0;
for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++)
  for (let d = 0; d < 4; d++) for (let e = 0; e < 4; e++) for (let f = 0; f < 4; f++) {
    const v = [a, b, c, d, e, f];
    if ((a + b + c + d + e + f) % 2) continue;
    if (table[v.map((x) => x * 90).join(',')]) evenCover++;
  }

console.log('\n테이블 키:', keys.length, '종 → 짝수', even, '/ 홀수', odd);
console.log('짝수 벡터 커버:', evenCover, '/ 2048');
console.log('restoreAlg 길이 분포:', JSON.stringify(lenDist));

mkdirSync('data', { recursive: true });
writeFileSync('data/center-orient-table.json', JSON.stringify({
  generated: 'S3-1 v7 경로역+합성 (2026-12-29)',
  source: 'scripts/build_center_table.mjs',
  keyFormat: 'centers[6] = [U,R,F,D,L,B] 면 정면 시계 각(0/90/180/270). 54칸 정답 상태에서 실측 잔여.',
  valueFormat: 'restoreAlg = 54칸 정답+키 각 상태에 적용하면 완전 풀림. makeAlg = 그 상태를 만드는 alg.',
  method: 'restoreAlg = inverse(P). P = scramble + min2phase 색상 해 (정답→정답+잔여각). seed 경로의 각 벡터를 더해 2048종 확장.',
  reachability: '잔여 각 합은 짝수만 관측. 홀수 2048종은 54칸 정답과 양립 불가.',
  total: keys.length,
  parityOfKeys: { even, odd },
  evenVectorCover: evenCover,
  restoreAlgLengthDistribution: lenDist,
  table,
}, null, 2), 'utf8');
console.log('저장: data/center-orient-table.json');
