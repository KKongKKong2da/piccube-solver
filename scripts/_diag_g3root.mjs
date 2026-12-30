// G3 뿌리 진단 (A안 1단계): 단일 이동 33종 전수에서
//   경로1 = facelet 정본 (applyMove) -> cubie 파생
//   경로2 = pieceModel.cubiePermOf(token)
// 두 경로의 cp/co/ep/eo/center가 전부 일치하는지 검사.
// 파생 규칙은 "facelets의 칸 home_i[n]에 온 facelet q"에서
//   j = cubieOf(q), m = index of q in home_j, o = (n - m) mod sides
// 즉 movePermutation과 정확히 같은 정의. 이 정의가 cubiePermOf와 같은지 확인한다.
import '../scripts/_logto.mjs';
import {
  applyMove, solvedFacelets, solvedCenters, movePermutation, randomMoves, inverseTokens,
} from '../src/lib/cubeEngine.mjs';
import {
  CORNER_FACELETS, EDGE_FACELETS, CENTER_FACELET, CORNER_OF, EDGE_OF,
} from '../src/lib/geom3d.mjs';
import {
  solvedCubies, applyCubieMove, cubieStateToRender,
} from '../src/lib/pieceModel.mjs';

// pieceModel.cubiePermOf 로직 재현 (private이므로 진단용으로 동일 코드 복제)
function cubiePermOf(token) {
  const perm = movePermutation(token);
  const cp = new Array(8), co = new Array(8);
  for (let i = 0; i < 8; i++) {
    let j = -1, o = 0;
    for (let n = 0; n < 3; n++) {
      const src = perm[CORNER_FACELETS[i][n]];
      const jj = CORNER_OF[src];
      const m = CORNER_FACELETS[jj].indexOf(src);
      const oo = (((n - m) % 3) + 3) % 3;
      if (j < 0) { j = jj; o = oo; }
      else if (j !== jj || o !== oo) throw new Error('cubiePermOf split ' + token + ' ' + i);
    }
    cp[i] = j; co[i] = o;
  }
  const ep = new Array(12), eo = new Array(12);
  for (let i = 0; i < 12; i++) {
    let j = -1, o = 0;
    for (let n = 0; n < 2; n++) {
      const src = perm[EDGE_FACELETS[i][n]];
      const jj = EDGE_OF[src];
      const m = EDGE_FACELETS[jj].indexOf(src);
      const oo = (((n - m) % 2) + 2) % 2;
      if (j < 0) { j = jj; o = oo; }
      else if (j !== jj || o !== oo) throw new Error('cubiePermOf split ' + token + ' ' + i);
    }
    ep[i] = j; eo[i] = o;
  }
  const center = CENTER_FACELET.map((p) => Math.floor(perm[p] / 9));
  return { cp, co, ep, eo, center };
}

const SLICES = ['E', "E'", 'E2', 'M', "M'", 'M2', 'S', "S'", 'S2'];
const WHOLE = ['x', "x'", 'y', "y'", 'z', "z'"];
const TOKENS = [...['U', 'R', 'F', 'D', 'L', 'B'].flatMap((f) => [f, f + "'", f + '2']), ...SLICES, ...WHOLE];

// facelets 54칸 -> cubie (파생 규칙)
function faceletsToCubie(facelets) {
  const cp = new Array(8), co = new Array(8), ep = new Array(12), eo = new Array(12);
  for (let i = 0; i < 8; i++) {
    let j = -1, o = 0;
    for (let n = 0; n < 3; n++) {
      const q = facelets[CORNER_FACELETS[i][n]];
      const jj = CORNER_OF[q];
      const m = CORNER_FACELETS[jj].indexOf(q);
      const oo = (((n - m) % 3) + 3) % 3;
      if (j < 0) { j = jj; o = oo; }
      else if (j !== jj || o !== oo) throw new Error('derive split corner slot ' + i);
    }
    cp[i] = j; co[i] = o;
  }
  for (let i = 0; i < 12; i++) {
    let j = -1, o = 0;
    for (let n = 0; n < 2; n++) {
      const q = facelets[EDGE_FACELETS[i][n]];
      const jj = EDGE_OF[q];
      const m = EDGE_FACELETS[jj].indexOf(q);
      const oo = (((n - m) % 2) + 2) % 2;
      if (j < 0) { j = jj; o = oo; }
      else if (j !== jj || o !== oo) throw new Error('derive split edge slot ' + i);
    }
    ep[i] = j; eo[i] = o;
  }
  const center = CENTER_FACELET.map((p) => Math.floor(facelets[p] / 9));
  return { cp, co, ep, eo, center };
}

console.log('=== 0) cubieStateToRender(이동 P) == applyMove 정본 facelets ===');
let ok0 = 0; const fails0 = [];
for (const t of TOKENS) {
  const { facelets } = applyMove(solvedFacelets(), solvedCenters(), t);
  const P = cubiePermOf(t);
  const r = cubieStateToRender({ ...solvedCubies(), cp: P.cp, co: P.co, ep: P.ep, eo: P.eo, center: P.center });
  const eq = r.facelets.every((v, i) => v === facelets[i]);
  if (eq) { ok0++; continue; }
  const diff = [];
  for (let i = 0; i < 54; i++) if (r.facelets[i] !== facelets[i]) diff.push(i + ':' + facelets[i] + '->' + r.facelets[i]);
  fails0.push({ t, diffCount: diff.length, diff: diff.slice(0, 12).join(' ') });
}
console.log('render 일치', ok0, '/', TOKENS.length);
fails0.slice(0, 6).forEach((f) => console.log(JSON.stringify(f)));

console.log('=== 1) 단일 이동 33종: cubiePermOf vs facelet 파생 ===');
let ok1 = 0; const fails1 = [];
for (const t of TOKENS) {
  const { facelets } = applyMove(solvedFacelets(), solvedCenters(), t);
  const A = faceletsToCubie(facelets);
  const B = cubiePermOf(t);
  const eq = A.cp.join() === B.cp.join() && A.co.join() === B.co.join()
    && A.ep.join() === B.ep.join() && A.eo.join() === B.eo.join()
    && A.center.join() === B.center.join();
  if (eq) { ok1++; continue; }
  fails1.push({ t, Acp: A.cp.join(','), Aco: A.co.join(','), Bcp: B.cp.join(','), Bco: B.co.join(',') });
}
console.log('단일 이동 일치', ok1, '/', TOKENS.length);
fails1.slice(0, 6).forEach((f) => console.log(JSON.stringify(f)));

console.log('=== 2) 알고리즘 20수: facelet 파생 vs applyCubieMove 합성 ===');
function alg20(seed) {
  // 결정적 RNG (LGC: s가 0이면 randomMoves의 do-while이 무한 루프 → s>=1 보장)
  let s = (seed * 2654435761) % 2147483647;
  if (s < 1) s = 12345 + seed;
  const rng = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  return randomMoves(20, rng);
}
let ok2 = 0; const fails2 = []; const errs = [];
for (let seed = 1; seed <= 200; seed++) {
  const alg = alg20(seed);
  if (seed % 25 === 0) console.log('seed', seed, alg.join(' '));
  let err = null;
  let f = { facelets: solvedFacelets(), centers: solvedCenters() };
  try {
    for (const t of alg) f = applyMove(f.facelets, f.centers, t);
  } catch (e) { err = 'facelet path throw @' + alg.join(' ') + ' :: ' + e.message; }
  if (err) { if (errs.length < 6) errs.push({ seed, err }); continue; }
  let st = solvedCubies();
  try {
    for (const t of alg) st = applyCubieMove(st, t);
  } catch (e) { errs.push({ seed, err: 'cubie path throw :: ' + e.message }); continue; }
  const A = faceletsToCubie(f.facelets);
  const eq = A.cp.join() === st.cp.join() && A.co.join() === st.co.join()
    && A.ep.join() === st.ep.join() && A.eo.join() === st.eo.join();
  if (eq) { ok2++; continue; }
  if (seed % 25 === 0) console.log('  mismatch at seed', seed);
  if (fails2.length < 4) {
    // 첫 불일치 지점 추적:_alg의 접두어로 어디부터 갈리나
    let f2 = { facelets: solvedFacelets(), centers: solvedCenters() };
    let st2 = solvedCubies();
    let firstBad = -1;
    for (let k = 0; k < alg.length; k++) {
      f2 = applyMove(f2.facelets, f2.centers, alg[k]);
      st2 = applyCubieMove(st2, alg[k]);
      const A2 = faceletsToCubie(f2.facelets);
      const eq2 = A2.cp.join() === st2.cp.join() && A2.co.join() === st2.co.join()
        && A2.ep.join() === st2.ep.join() && A2.eo.join() === st2.eo.join();
      if (!eq2) { firstBad = k; break; }
    }
    fails2.push({ seed, alg: alg.join(' '), firstBadToken: alg[firstBad], firstBadIndex: firstBad,
      Fcp: A.cp.join(','), Mcp: st.cp.join(','), Fco: A.co.join(','), Mco: st.co.join(','),
      Fep: A.ep.join(','), Mep: st.ep.join(',') });
  }
}
console.log('알고리즘 20수 200종 일치', ok2, '/ 200', 'throw', errs.length);
errs.slice(0, 6).forEach((e) => console.log('THROW', JSON.stringify(e)));
fails2.forEach((f) => console.log(JSON.stringify(f)));
console.log('done');
