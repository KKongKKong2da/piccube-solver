// cubie 합성 방향 검증: cubie 상태 합성이 facelet perm 합성과 동일한가.
//   facelet: f'[p] = f[perm[t][p]]
//   cubie 규약 A (현재 코드): cp[i]=P.cp[i]                 ← 이번 이동만
//   cubie 규약 B: cp[i] = P.cp[st.cp[i]], co[i]=co[st.cp[i]]+P.co[st.cp[i]]  ← 합성
//   facelets → cubie 파생(permFromFacelets)로 양쪽 대조.
import '../scripts/_logto.mjs';
import { FACES, movePermutation, randomMoves, inverseTokens } from '../src/lib/cubeEngine.mjs';
import { CORNER_FACELETS, EDGE_FACELETS, CENTER_FACELET, CORNER_OF, EDGE_OF } from '../src/lib/geom3d.mjs';

const cubieOf = (perm) => {
  const cp = new Array(8), co = new Array(8);
  for (let i = 0; i < 8; i++) {
    let j = -1, o = 0;
    for (let n = 0; n < 3; n++) {
      const src = perm[CORNER_FACELETS[i][n]];
      const jj = CORNER_OF[src];
      const m = CORNER_FACELETS[jj].indexOf(src);
      const oo = (((n - m) % 3) + 3) % 3;
      if (j < 0) { j = jj; o = oo; }
      else if (j !== jj || o !== oo) throw new Error('split');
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
      else if (j !== jj || o !== oo) throw new Error('split');
    }
    ep[i] = j; eo[i] = o;
  }
  const center = CENTER_FACELET.map((p) => Math.floor(perm[p] / 9));
  return { cp, co, ep, eo, center };
};
const ID54 = [...Array(54).keys()];
const faceOfCubie = (st) => {
  const f = new Array(54).fill(-1);
  for (let i = 0; i < 8; i++) for (let n = 0; n < 3; n++) {
    const m = (((n - st.co[i]) % 3) + 3) % 3;
    f[CORNER_FACELETS[i][n]] = CORNER_FACELETS[st.cp[i]][m];
  }
  for (let i = 0; i < 12; i++) for (let n = 0; n < 2; n++) {
    const m = (((n - st.eo[i]) % 2) + 2) % 2;
    f[EDGE_FACELETS[i][n]] = EDGE_FACELETS[st.ep[i]][m];
  }
  for (let i = 0; i < 6; i++) f[CENTER_FACELET[i]] = CENTER_FACELET[st.center[i]];
  return f;
};
const SOLVED = { cp: [...Array(8).keys()], co: [0,0,0,0,0,0,0,0],
  ep: [...Array(12).keys()], eo: [0,0,0,0,0,0,0,0,0,0,0,0], center: [...Array(6).keys()] };

// facelet 경로 (정본)
const faceRef = (alg) => {
  let f = ID54.slice();
  for (const t of alg) {
    const P = movePermutation(t);
    const nf = new Array(54);
    for (let p = 0; p < 54; p++) nf[p] = f[P[p]];
    f = nf;
  }
  return f;
};
// cubie 경로 A (현재 코드 스타일)
const cubieA = (alg) => {
  let st = { cp: SOLVED.cp.slice(), co: SOLVED.co.slice(), ep: SOLVED.ep.slice(), eo: SOLVED.eo.slice(), center: SOLVED.center.slice() };
  for (const t of alg) {
    const P = cubieOf(movePermutation(t));
    const cp = new Array(8), co = new Array(8);
    for (let i = 0; i < 8; i++) { cp[i] = P.cp[i]; co[i] = (st.co[P.cp[i]] + P.co[i]) % 3; }
    const ep = new Array(12), eo = new Array(12);
    for (let i = 0; i < 12; i++) { ep[i] = P.ep[i]; eo[i] = (st.eo[P.ep[i]] + P.eo[i]) % 2; }
    st = { cp, co, ep, eo, center: P.center.map((c) => st.center[c]) };
  }
  return faceOfCubie(st);
};
// cubie 경로 B (합성)
const cubieB = (alg) => {
  let st = { cp: SOLVED.cp.slice(), co: SOLVED.co.slice(), ep: SOLVED.ep.slice(), eo: SOLVED.eo.slice(), center: SOLVED.center.slice() };
  for (const t of alg) {
    const P = cubieOf(movePermutation(t));
    const cp = new Array(8), co = new Array(8);
    for (let i = 0; i < 8; i++) { cp[i] = P.cp[st.cp[i]]; co[i] = (st.co[st.cp[i]] + P.co[st.cp[i]]) % 3; }
    const ep = new Array(12), eo = new Array(12);
    for (let i = 0; i < 12; i++) { ep[i] = P.ep[st.ep[i]]; eo[i] = (st.eo[st.ep[i]] + P.eo[st.ep[i]]) % 2; }
    st = { cp, co, ep, eo, center: st.center.map((c) => P.center[c]) };
  }
  return faceOfCubie(st);
};

let aOk = 0, bOk = 0, tot = 0;
for (let s = 0; s < 200; s++) {
  const alg = randomMoves(20);
  const ref = faceRef(alg).join(',');
  tot++;
  if (cubieA(alg).join(',') === ref) aOk++;
  if (cubieB(alg).join(',') === ref) bOk++;
}
console.log('정본 facelet 경로 대조:', tot, '종', '| 규약 A(현재) 일치', aOk, '| 규약 B(합성) 일치', bOk);

// 왕복 정합
let rtA = 0, rtB = 0;
for (let s = 0; s < 200; s++) {
  const alg = randomMoves(20);
  const full = [...alg, ...inverseTokens(alg)];
  const idf = ID54.join(',');
  if (cubieA(full).join(',') === idf) rtA++;
  if (cubieB(full).join(',') === idf) rtB++;
}
console.log('왕복 200종: 규약 A 항등복귀', rtA, '| 규약 B 항등복귀', rtB);
console.log('done');
