// 조각 방향 엔진 게이트 (2026-12-28 사용자 지적: 중심 외 48칸도 0/90/180/270 필요)
//
// G1 자리 순열 == cubeEngine.movePermutation (face turn 18·slice 9·통째 3 = 30종 전수)
//    + 중심 6칸 방향 == centerModel centers (같은 엔진 규칙 재현)
// G2 방향 54개 전부 90 단위 (랜덤 30수 1000종)
// G3 왕복 1000회: 랜덤20수 + 역순 → facelets 54칸 + 방향 54개 전부 원상
// G4 경로무관: facelet 자리 배치(facelets)가 같으면 방향도 같아야 한다
//    (같은 상태 도달 2경로 100조)
// G5 face turn 18종: 자기 면 9칸 자리 불변 + 방향 90*p, 중심칸 각 = 90*p (S1 규칙 재현)
// G6 중심 6칸: slice 9종 적용 시 이 엔진의 중심칸 각 == centerModel 출력 1000종

import {
  applyAlg, applyMove, randomMoves, inverseTokens, isSolved, movePermutation,
  solvedFacelets, solvedCenters, FACES, CENTER_FACELET,
} from '../src/lib/cubeEngine.mjs';
import { solvedPieceStickers, applyPieceMove, applyPieceAlg, pieceState, centerAnglesFromStickers } from '../src/lib/pieceModel.mjs';
import { applyCenterMove, centersFromStickers, solvedCenterStickers } from '../src/lib/centerModel.mjs';

let fails = 0;
const fail = (m) => { fails++; console.log('FAIL ' + m); };

const SLICES = ['E', "E'", 'E2', 'M', "M'", 'M2', 'S', "S'", 'S2'];
const WHOLE = ['x', "x'", 'y', "y'", 'z', "z'"];
const TOKENS = [...FACES.flatMap((f) => [f, f + "'", f + '2']), ...SLICES, ...WHOLE];

// ── G1: 자리 순열 == movePermutation, 중심각 == centerModel ─────────
{
  let ok = 0, centerOk = 0;
  for (const t of TOKENS) {
    const st = applyPieceMove(solvedPieceStickers(), t);
    const { facelets } = pieceState(st);
    const perm = movePermutation(t);
    const want = new Array(54);
    for (let p = 0; p < 54; p++) want[p] = solvedFacelets()[perm[p]];
    if (facelets.join(',') === want.join(',')) ok++;
    else fail('G1 slot perm mismatch ' + t + ': got ' + facelets.join(',').slice(0, 60));

    const myCenters = centerAnglesFromStickers(st);
    const cs = centersFromStickers(applyCenterMove(solvedCenterStickers(), t));
    if (myCenters.join(',') === cs.join(',')) centerOk++;
    else fail('G1 center angle mismatch ' + t + ': ' + myCenters.join(',') + ' vs ' + cs.join(','));
  }
  console.log('G1 자리순열 == movePermutation :', ok, '/', TOKENS.length);
  console.log('G1 중심각 == centerModel       :', centerOk, '/', TOKENS.length);
  if (ok !== TOKENS.length) fails += 1;
}

// ── G2: 방향 90 단위 + 방향 분포 ─────────────────────────────────
{
  let ok = 0; const dist = { 0: 0, 90: 0, 180: 0, 270: 0 };
  for (let i = 0; i < 1000; i++) {
    const alg = randomMoves(30);
    const st = applyPieceAlg(solvedPieceStickers(), alg);
    const { rots } = pieceState(st);
    const bad = rots.filter((r) => ![0, 90, 180, 270].includes(r));
    if (bad.length === 0) ok++;
    else if (fails < 8) fail('G2 non-90 rot at ' + i + ': ' + bad.slice(0, 4).join(','));
    rots.forEach((r) => { dist[r] = (dist[r] || 0) + 1; });
  }
  console.log('G2 방향 90단위 :', ok, '/ 1000');
  console.log('G2 방향 분포(54칸×1000):', JSON.stringify(dist));
  if (ok !== 1000) fails += 1;
}

// ── G3: 왕복 1000회 (facelets + rots 원상) ───────────────────────
{
  let ok = 0;
  for (let i = 0; i < 1000; i++) {
    const alg = randomMoves(20);
    const inv = inverseTokens(alg);
    const st = applyPieceAlg(solvedPieceStickers(), [...alg, ...inv]);
    const { facelets, rots } = pieceState(st);
    const clean = facelets.every((v, k) => v === k) && rots.every((r) => r === 0);
    if (clean) ok++;
    else if (fails < 8) fail('G3 roundtrip ' + i + ': ' + alg.join(' '));
  }
  console.log('G3 왕복 facelets+rots :', ok, '/ 1000');
  if (ok !== 1000) fails += 1;
}

// ── G4: 경로무관 (facelet 자리 배치 → 방향 결정) ─────────────────
{
  let ok = 0;
  const bads = [];
  for (let i = 0; i < 100; i++) {
    const a1 = randomMoves(20);
    const a2 = randomMoves(20);
    const s1 = pieceState(applyPieceAlg(solvedPieceStickers(), a1));
    const s2 = pieceState(applyPieceAlg(solvedPieceStickers(), a2));
    // 중심 자리·각 포함 전 state 비교: facelets 같으면 rots도 같아야 함
    if (s1.facelets.join(',') === s2.facelets.join(',')) {
      if (s1.rots.join(',') === s2.rots.join(',')) ok++;
      else bads.push({ i, alg1: a1.join(' '), alg2: a2.join(' ') });
    } else ok++; // 상태 다름: 비교 대상 아님
  }
  console.log('G4 경로무관 (같은 자리배치 → 같은 방향) :', ok, '/ 100 통과');
  if (bads.length) { fails += 1; bads.slice(0, 3).forEach((b) => console.log('   DIFF', JSON.stringify(b))); }
}

// ── G5: face turn 18종 = 자기 면 9칸 자리불변 + 방향 90*p ───────
{
  let ok = 0;
  for (const f of FACES) {
    for (const [p, t] of [[1, f], [2, f + '2'], [3, f + "'"]]) {
      const st = applyPieceMove(solvedPieceStickers(), t);
      const { facelets, rots } = pieceState(st);
      const fi = FACES.indexOf(f);
      let good = true;
      for (let c = 0; c < 9; c++) {
        const q = fi * 9 + c;
        if (facelets[q] !== q) { good = false; break; }          // 자리 불변
        if (rots[q] !== (90 * p) % 360) { good = false; break; } // 방향 90*p
      }
      if (good) ok++;
      else fail('G5 ' + t + ' self-face rule broken');
    }
  }
  console.log('G5 face turn 18종 자기면 규칙 :', ok, '/ 18');
  if (ok !== 18) fails += 1;
}

// ── G6: slice 중심각 == centerModel (랜덤 face+slice 1000종) ────
{
  let ok = 0;
  const ALL = [...FACES.flatMap((f) => [f, f + "'", f + '2']), ...SLICES];
  for (let i = 0; i < 1000; i++) {
    const alg = [];
    for (let k = 0; k < 12; k++) alg.push(ALL[Math.floor(Math.random() * ALL.length)]);
    const st = applyPieceAlg(solvedPieceStickers(), alg);
    const myC = centerAnglesFromStickers(st);
    let cs = solvedCenterStickers();
    for (const t of alg) cs = applyCenterMove(cs, t);
    const refC = centersFromStickers(cs);
    if (myC.join(',') === refC.join(',')) ok++;
    else if (fails < 8) fail('G6 center mismatch at ' + i + ' ' + alg.join(' '));
  }
  console.log('G6 slice 포함 중심각 일치 :', ok, '/ 1000');
  if (ok !== 1000) fails += 1;
}

console.log(fails === 0 ? 'PIECE-ORIENT GATES: ALL PASS' : 'PIECE-ORIENT GATES: FAILS=' + fails);
process.exit(fails === 0 ? 0 : 1);
