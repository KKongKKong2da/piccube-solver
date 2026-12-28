// 순열 항등 alg 전수 계산: facelet 순열 항등 + 중심 각 벡터
//
// 이론 (초cube 군의 부호 정리)
//   face turn 1회 = 코너 4-사이클(홀수) + 모서리 4-사이클(홀수) → 조각 순열 합성 짝수.
//   중심 그림 회전 합(90도 단위)은 1. 정방향(位相) 법칙:
//     조각 순열의 부호 ≡ 중심 회전 각 합(모듈로 2)
//   → facelet 순열이 항등(짝수)이 되는 face turn alg는 중심 각 합 짝수.
//   → 2048종(각 합 짝수)이 정답+복원 공존 범위.
//
// 전수 계산
//   "facelet 순열 항등"alg를 대표 1개씩 가질 필요: 4^6 면당 power 전수 조합과
//   face turn 알파벳 18종으로 2중 commutator를 포함하는 구조 후보 40k 종을
//   적용하고 순열 항등인 것을 수집, 거기서 각 벡터별 최단 alg 확보.
//   그 seed들의 곱(합성)으로 닫힌 세대 생성 → 2048 커버.
import { applyAlg, solvedFacelets, solvedCenters, FACES } from '../src/lib/cubeEngine.mjs';

const TOKENS = FACES.flatMap((f) => [f, f + "'", f + '2']);
const inv = (t) => (t.length === 1 ? t + "'" : t[1] === '2' ? t : t[0]);
const norm = (x) => ((x % 360) + 360) % 360;
const keyOf = (c) => c.map(norm).join(',');
const ID = solvedFacelets().join(',');

const seeds = new Map();
function consider(alg) {
  if (!alg.length) return;
  const st = applyAlg(solvedFacelets(), solvedCenters(), alg.join(' '));
  if (st.facelets.join(',') !== ID) return;
  const k = keyOf(st.centers);
  const cur = seeds.get(k);
  if (!cur || alg.length < cur.length) seeds.set(k, alg.slice());
}

// ① 면당 power 0..3 정방형 4^6 (U R F D L B 동시)
const POW = [0, 1, 2, 3];
const token = (f, p) => (p === 0 ? null : p === 1 ? f : p === 2 ? f + '2' : f + "'");
for (const a of POW) for (const b of POW) for (const c of POW) for (const d of POW) for (const e of POW) for (const f of POW) {
  const alg = [a, b, c, d, e, f].flatMap((p, i) => { const t = token(FACES[i], p); return t ? [t] : []; });
  consider(alg);
}
console.log('① 정방형 4^6 후 seed:', seeds.size);

// ② 2중 commutator A B A' B' C D C' D' (면 조합 6^4)
for (const A of FACES) for (const B of FACES) {
  if (A === B) continue;
  for (const C of FACES) for (const D of FACES) {
    if (C === D) continue;
    const base = [A, B, inv(A), inv(B), C, D, inv(C), inv(D)];
    consider(base);
    for (const sfx of ["'", '2']) {
      consider(base.map((t) => t[0] + sfx + (t.length > 1 ? t.slice(1) : '')));
      consider(base.map((t) => (t.length > 1 ? t[0] + sfx + t.slice(1) : t + sfx)));
      consider([base[0] + sfx].concat(base.slice(1)));
    }
    consider(base.concat(base.map(inv).reverse()));
  }
}
console.log('② commutator 확장 후 seed:', seeds.size);

// ③ conjugate 구조
for (const A of FACES) for (const B of FACES) {
  for (const X of FACES) {
    const comm = [A, B, inv(A), inv(B)];
    consider([X].concat(comm, inv(X)));
    consider([X, X].concat(comm, inv(X), inv(X)));
    consider([X].concat(comm, comm, inv(X)));
  }
}
console.log('③ conjugate 확장 후 seed:', seeds.size);

// 2048 커버 현황
let evenCover = 0, oddCover = 0;
const missing = [];
for (let a = 0; a < 4; a++) for (const b of [0]) { void b; break; }
for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++)
  for (let d = 0; d < 4; d++) for (let e = 0; e < 4; e++) for (let f = 0; f < 4; f++) {
    const v = [a, b, c, d, e, f];
    const k = v.map((x) => x * 90).join(',');
    const par = (a + b + c + d + e + f) % 2;
    if (seeds.has(k)) { if (par === 0) evenCover++; else oddCover++; }
    else if (par === 0) missing.push(k);
  }
console.log('\nseed 커버: 짝수', evenCover, '/ 2048, 홀수', oddCover, '(0이어야 정합)');
console.log('미커버 짝수:', missing.length, missing.slice(0, 6).join(' | '));

// 합성 세대 (seed끼리 곱) 1단계로 커버 확장
const gen = new Map(seeds);
let grew = 0;
for (const [, p] of [...seeds]) {
  for (const [, q] of [...seeds]) {
    const cand = p.concat(q);
    if (cand.length > 12) continue;
    const st = applyAlg(solvedFacelets(), solvedCenters(), cand.join(' '));
    if (st.facelets.join(',') !== ID) continue;
    const k = keyOf(st.centers);
    const cur = gen.get(k);
    if (!cur || cand.length < cur.length) { gen.set(k, cand); grew++; }
  }
}
let e2 = 0;
for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++)
  for (let d = 0; d < 4; d++) for (let e = 0; e < 4; e++) for (let f = 0; f < 4; f++) {
    const v = [a, b, c, d, e, f];
    if ((a + b + c + d + e + f) % 2 === 0 && gen.has(v.map((x) => x * 90).join(','))) e2++;
  }
console.log('합성 1단계: seed', seeds.size → 0, '갱신', grew, ' 짝수 커버', e2, '/ 2048');
