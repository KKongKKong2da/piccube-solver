import './_logto.mjs';
// S6 렌더 정합 검증
//   H1 렌더 각(조각 48칸) == 스티커 엔진 rots (랜덤 20수 1000종)
//   H2 전 칸 90단위 + 중심 6칸 == centers (중심칸은 centers 덮어쓰기 정본)
//   H3 왕복(랜덤20수+역순) → 렌더 각 전부 0
//   H4 페이지 4종·pieceModel에 rotate 규약 실재
import { applyMove, randomMoves, inverseTokens, solvedFacelets, solvedCenters } from '../src/lib/cubeEngine.mjs';
import { solvedPieceStickers, applyPieceAlg, pieceState, pieceRenderRots, renderRots } from '../src/lib/pieceModel.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CENTER_CELLS = new Set([4, 13, 22, 31, 40, 49]);
const pieceRotsOf = (rots) => rots.filter((_, p) => !CENTER_CELLS.has(p)).join(',');
let fails = 0;
const fail = (m) => { fails++; console.log('FAIL ' + m); };

{
  let ok = 0;
  for (let i = 0; i < 1000; i++) {
    const alg = randomMoves(20);
    const { facelets, rots } = pieceState(applyPieceAlg(solvedPieceStickers(), alg));
    const ra = pieceRenderRots(facelets);
    if (pieceRotsOf(ra) === pieceRotsOf(rots)) ok++;
    else if (fails < 6) fail('H1 render mismatch at ' + i + ': ' + alg.join(' '));
  }
  console.log('H1 렌더 각 == 스티커 엔진 조각 48칸 (랜덤20수 1000종) :', ok, '/ 1000');
  if (ok !== 1000) fails += 1;
}

{
  let ok = 0;
  for (let i = 0; i < 300; i++) {
    const alg = randomMoves(24);
    let state = { facelets: solvedFacelets(), centers: solvedCenters() };
    for (const t of alg) state = applyMove(state.facelets, state.centers, t);
    const ra = pieceRenderRots(state.facelets);
    const unit = ra.every((v) => [0, 90, 180, 270].includes(v));
    // 중심칸 각은 centers(캡)가 정본: 렌더 정본 renderRots(facelets, centers)가 덮어쓴다
    const rr = renderRots(state.facelets, state.centers);
    const cen = [...CENTER_CELLS].every((p) => rr[p] === state.centers[Math.floor(p / 9)]);
    if (unit && cen) ok++;
    else if (fails < 8) fail('H2 spec broken at ' + i + ' unit=' + unit + ' center=' + cen);
  }
  console.log('H2 90단위 + 중심칸==centers :', ok, '/ 300');
  if (ok !== 300) fails += 1;
}

{
  let ok = 0;
  for (let i = 0; i < 300; i++) {
    const alg = randomMoves(20);
    let state = { facelets: solvedFacelets(), centers: solvedCenters() };
    for (const t of [...alg, ...inverseTokens(alg)]) state = applyMove(state.facelets, state.centers, t);
    const ra = pieceRenderRots(state.facelets);
    if (ra.every((v) => v === 0)) ok++;
    else if (fails < 8) fail('H3 roundtrip angles not zero at ' + i);
  }
  console.log('H3 왕복 렌더각 원상 :', ok, '/ 300');
  if (ok !== 300) fails += 1;
}

{
  const files = ['pages/index.js', 'pages/practice.js', 'pages/map.js', 'pages/scan.js',
    'src/lib/pieceModel.mjs'];
  for (const rel of files) {
    const p = path.join(ROOT, rel);
    if (!fs.existsSync(p)) { fail('H4 missing ' + rel); continue; }
    const src = fs.readFileSync(p, 'utf8');
    const has = /rotate\(/.test(src) || /pieceRenderRots/.test(src);
    console.log('H4', rel, has ? 'rotate 반영' : 'MISSING');
    if (!has) fails += 1;
  }
}

console.log(fails === 0 ? 'RENDER-ORIENT: ALL PASS' : 'RENDER-ORIENT: FAILS=' + fails);
process.exit(fails === 0 ? 0 : 1);
