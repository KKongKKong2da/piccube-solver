// S6 조각 방향 게이트 (2026-12-29 A안 개정: 칸 표 확정 + cubie 방향 매핑)
//
// [칸 표 확정 근거 — 전수 실측]
//   _out/final2.txt: FACE_RIGHT == cross(FACE_UP, FACE_NORMAL) 제약의 4^6=4096종 중
//     자리순열 33종 전수 통과 표는 1종(mask 2211):
//     FACE_UP   = {U:(0,0,-1),D:(0,0,1),F:(0,1,0),B:(0,1,0),R:(0,1,0),L:(0,1,0)}
//     FACE_RIGHT= {U:(1,0,0),D:(1,0,0),F:(1,0,0),B:(-1,0,0),R:(0,0,-1),L:(0,0,1)}
//   칸 종류 정합(코너칸4·모서리칸4·중심칸1)은 전개도 격자에서 자동 성립 (실측 54/54).
//
// [방향 물리]
//   조각 방향 자유도는 cubie 단위: 코너 꼬임 3상, 모서리 뒤집힘 2상, 중심 캡 4상.
//   사진은 정사각형이라 전개도 정면 기준 90도 단위로만 관측된다.
//   매핑: 코너 꼬임 1 → +90, 2 → +270 / 모서리 뒤집힘 1 → 180 / 중심칸은 centers.
//
// [게이트]
//  G1 자리순열 == movePermutation 33종 + 중심 6칸 각 == centerModel 33종
//  G2 방향 54칸 전부 90 단위 (랜덤 30수 1000종) + 4상 분포
//  G3 왕복 1000회 (랜덤20수+역순 → facelets·rots 원상)
//  G4 경로무관: 4수 전수 + 5수 랜덤 12만종 + 항등 확장 동치 (조각 48칸)
//  G5 face turn 18종 자기면 규칙
//  G6 slice 포함 중심각 1000종
//  G7 렌더 경로(facelets 전용) == 스티커 엔진 (조각 48칸 1000종)
//
// 로직 중복 금지 (규칙 4): 방향 계산은 pieceModel.mjs, 기하는 geom3d.mjs 1곳.

import './_logto.mjs';
import { randomMoves, inverseTokens, movePermutation, FACES } from '../src/lib/cubeEngine.mjs';
import { solvedPieceStickers, applyPieceMove, applyPieceAlg, pieceState, centerAnglesFromStickers, pieceRenderRots } from '../src/lib/pieceModel.mjs';
import { centersFromStickers, solvedCenterStickers, applyCenterMove } from '../src/lib/centerModel.mjs';

let fails = 0;
const fail = (m) => { fails++; console.log('FAIL ' + m); };
const CENTER_CELLS = new Set([4, 13, 22, 31, 40, 49]);
const pieceRotsOf = (rots) => rots.filter((_, p) => !CENTER_CELLS.has(p)).join(',');

const SLICES = ['E', "E'", 'E2', 'M', "M'", 'M2', 'S', "S'", 'S2'];
const WHOLE = ['x', "x'", 'y', "y'", 'z', "z'"];
const TOKENS = [...FACES.flatMap((f) => [f, f + "'", f + '2']), ...SLICES, ...WHOLE];

// ── G1 ────────────────────────────────────────────────────────
{
  let ok = 0, centerOk = 0;
  for (const t of TOKENS) {
    const st = applyPieceMove(solvedPieceStickers(), t);
    const { facelets } = pieceState(st);
    const perm = movePermutation(t);
    if (facelets.join(',') === perm.join(',')) ok++;
    else fail('G1 slot perm mismatch ' + t + ': got ' + facelets.join(',').slice(0, 40) + ' want ' + perm.join(',').slice(0, 40));

    const myCenters = centerAnglesFromStickers(st);
    const cs = centersFromStickers(applyCenterMove(solvedCenterStickers(), t));
    if (myCenters.join(',') === cs.join(',')) centerOk++;
    else fail('G1 center angle mismatch ' + t + ': ' + myCenters.join(',') + ' vs ' + cs.join(','));
  }
  console.log('G1 자리순열 == movePermutation :', ok, '/', TOKENS.length);
  console.log('G1 중심각 == centerModel       :', centerOk, '/', TOKENS.length);
  if (ok !== TOKENS.length) fails += 1;
  if (centerOk !== TOKENS.length) fails += 1;
}

// ── G2 ────────────────────────────────────────────────────────
{
  let ok = 0; const dist = { 0: 0, 90: 0, 180: 0, 270: 0 };
  for (let i = 0; i < 1000; i++) {
    const alg = randomMoves(30);
    const { rots } = pieceState(applyPieceAlg(solvedPieceStickers(), alg));
    const bad = rots.filter((r) => ![0, 90, 180, 270].includes(r));
    if (bad.length === 0) ok++;
    else if (fails < 8) fail('G2 non-90 rot at ' + i + ': ' + bad.slice(0, 4).join(','));
    rots.forEach((r) => { dist[r] = (dist[r] || 0) + 1; });
  }
  console.log('G2 방향 90단위 :', ok, '/ 1000');
  console.log('G2 방향 분포(54칸×1000):', JSON.stringify(dist));
  if (ok !== 1000) fails += 1;
}

// ── G3 ────────────────────────────────────────────────────────
{
  let ok = 0;
  for (let i = 0; i < 1000; i++) {
    const alg = randomMoves(20);
    const inv = inverseTokens(alg);
    const { facelets, rots } = pieceState(applyPieceAlg(solvedPieceStickers(), [...alg, ...inv]));
    const clean = facelets.every((v, k) => v === k) && rots.every((r) => r === 0);
    if (clean) ok++;
    else if (fails < 8) fail('G3 roundtrip ' + i + ': ' + alg.join(' '));
  }
  console.log('G3 왕복 facelets+rots :', ok, '/ 1000');
  if (ok !== 1000) fails += 1;
}

// ── G4 ────────────────────────────────────────────────────────
{
  const map = new Map();
  let pairs = 0, diff = 0;
  const ALL18 = FACES.flatMap((f) => [f, f + "'", f + '2']);
  for (const a of ALL18) for (const b of ALL18) for (const c of ALL18) for (const d of ALL18) {
    const st = pieceState(applyPieceAlg(solvedPieceStickers(), [a, b, c, d]));
    const key = st.facelets.join(',');
    const r = pieceRotsOf(st.rots);
    const prev = map.get(key);
    if (prev !== undefined) { pairs++; if (prev !== r) diff++; }
    else map.set(key, r);
  }
  console.log('G4 4수 전수: 상태', map.size, '충돌 쌍', pairs, 'rots 상이', diff);
  if (diff > 0) fails += 1;

  const map5 = new Map();
  let pairs5 = 0, diff5 = 0;
  for (let i = 0; i < 120000; i++) {
    const alg = randomMoves(5);
    const st = pieceState(applyPieceAlg(solvedPieceStickers(), alg));
    const key = st.facelets.join(',');
    const r = pieceRotsOf(st.rots);
    const prev = map5.get(key);
    if (prev !== undefined) { pairs5++; if (prev !== r) diff5++; }
    else map5.set(key, r);
  }
  console.log('G4 5수 랜덤 120000종: 충돌 쌍', pairs5, 'rots 상이', diff5);
  if (diff5 > 0) fails += 1;

  const ID_ALGS = [["U", "U'"], ["U'", "U"], ['U2', 'U2'], ['F', "F'"], ['B2', 'B2'],
    ['R', "R'", 'R', "R'"], ["U", "U'", "R", "R'"], ["F2", "U", "U'", "F2"]];
  let ok2 = 0, tot2 = 0;
  for (let i = 0; i < 300; i++) {
    const base = randomMoves(14);
    const s0 = pieceState(applyPieceAlg(solvedPieceStickers(), base));
    for (const id of ID_ALGS) {
      const probe = pieceState(applyPieceAlg(solvedPieceStickers(), id));
      if (!(probe.facelets.every((v, k) => v === k) && probe.rots.every((v) => v === 0))) continue;
      const s1 = pieceState(applyPieceAlg(solvedPieceStickers(), [...base, ...id]));
      tot2++;
      if (s1.facelets.join(',') === s0.facelets.join(',') && s1.rots.join(',') === s0.rots.join(',')) ok2++;
      else fail('G4 identity-extension differs at ' + i + ' alg=' + id.join(' '));
    }
  }
  console.log('G4 항등 확장 경로 동치:', ok2, '/', tot2);
  if (ok2 !== tot2) fails += 1;
}

// ── G5: face turn 18종 = 자기 면 9칸 집합 불변 + 사진각 ───────
{
  let ok = 0;
  for (const f of FACES) {
    for (const [p, t] of [[1, f], [2, f + '2'], [3, f + "'"]]) {
      const { facelets, rots } = pieceState(applyPieceMove(solvedPieceStickers(), t));
      const fi = FACES.indexOf(f);
      let good = true, detail = '';
      const got = [];
      for (let c = 0; c < 9; c++) got.push(facelets[fi * 9 + c]);
      const sameFaceSet = got.every((v) => Math.floor(v / 9) === fi) && new Set(got).size === 9;
      if (!sameFaceSet) { good = false; detail = 'face set changed ' + got.join(','); }
      if (good) {
        for (let c = 0; c < 9; c++) {
          const q = fi * 9 + c;
          const want = (90 * p) % 360;
          if (rots[q] !== want) { good = false; detail = 'c' + c + ' got ' + rots[q] + ' want ' + want; break; }
        }
      }
      if (good) ok++;
      else fail('G5 ' + t + ' self-face rule broken: ' + detail);
    }
  }
  console.log('G5 face turn 18종 자기면 규칙 :', ok, '/ 18');
  if (ok !== 18) fails += 1;
}

// ── G6 ────────────────────────────────────────────────────────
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

// ── G7: 렌더 경로(facelets 전용) == 스티커 엔진 (조각 48칸) ───
{
  let ok = 0;
  for (let i = 0; i < 1000; i++) {
    const alg = randomMoves(20);
    const { facelets, rots } = pieceState(applyPieceAlg(solvedPieceStickers(), alg));
    const ra = pieceRenderRots(facelets);
    if (pieceRotsOf(ra) === pieceRotsOf(rots)) ok++;
    else if (fails < 6) fail('G7 render path differs at ' + i + ': ' + alg.join(' '));
  }
  console.log('G7 렌더(facelets 전용) == 엔진 조각48칸 :', ok, '/ 1000');
  if (ok !== 1000) fails += 1;
}

console.log(fails === 0 ? 'PIECE-ORIENT GATES: ALL PASS' : 'PIECE-ORIENT GATES: FAILS=' + fails);
process.exit(fails === 0 ? 0 : 1);
