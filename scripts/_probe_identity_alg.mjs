// 중심 복원 seed 탐색: facelet 순열 항등 alg 전수 수집 (구조 후보 + BFS)
//
// 목표
//   facelet 54칸 순열 항등인 face turn alg를 찾아, 그 alg들이 만드는 중심 각
//   벡터 집합을 전수 확보한다. 그것이 "54칸 정답 유지 복원"의 정확한 범위다.
//
// 1단계: 알려진 구조 후보 전수 (commutator/conjugate/반복, 길이 ≤ 12)
// 2단계: 1단계 seed로 BFS 합성 (seed끼리 곱, 길이 ≤ 16) → 닫힌 세대
// 3단계: 각 합 짝수 2048종 커버 측정
import { writeFileSync, mkdirSync } from 'node:fs';
import { applyAlg, solvedFacelets, solvedCenters, FACES } from '../src/lib/cubeEngine.mjs';

const inv = (t) => (t.length === 1 ? t + "'" : t[1] === '2' ? t : t[0]);
const norm = (x) => ((x % 360) + 360) % 360;
const keyOf = (c) => c.map(norm).join(',');
const ID = solvedFacelets().join(',');
const SFX = ['', "'", '2'];

const seeds = new Map();
let applied = 0;
function consider(alg) {
  applied++;
  if (!alg.length) return;
  const st = applyAlg(solvedFacelets(), solvedCenters(), alg.join(' '));
  if (st.facelets.join(',') !== ID) return;
  const k = keyOf(st.centers);
  const cur = seeds.get(k);
  if (!cur || alg.length < cur.length) seeds.set(k, alg.slice());
}

// ① sexy 반복 (R U R' U')^n, (U R U' R')^n, 모든 면쌍·모든 suffix
const SING = FACES.flatMap((f) => [f, f + "'"]);
for (const A of SING) for (const B of SING) {
  const comm = [A, B, inv(A), inv(B)];
  let acc = [];
  for (let n = 1; n <= 8; n++) { acc = acc.concat(comm); consider(acc.slice()); }
  for (const p of SFX) for (const q of SFX) {
    const c2 = [A + p, B + q, inv(A + p), inv(B + q)];
    let a2 = [];
    for (let n = 1; n <= 6; n++) { a2 = a2.concat(c2); consider(a2.slice()); }
  }
}
console.log('① sexy 반복 후 seed:', seeds.size, '적용', applied);

// ② commutator 3중: [A,[B,C]] 구조 (A,B,C 1회전)
for (const A of SING) for (const B of SING) for (const C of SING) {
  const inner = [B, C, inv(B), inv(C)];
  consider([A].concat(inner, inv(A)));
  consider([A + '2'].concat(inner, inv(A) + '2'));
  consider([A].concat(inner, inner, inv(A)));
}
console.log('② 3중 commutator 후 seed:', seeds.size, '적용', applied);

// ②b 2중 commutator 곱: [A,B][C,D] (A,B,C,D 1회전, 4^4*...)
for (const A of SING) for (const B of SING) {
  const p1 = [A, B, inv(A), inv(B)];
  for (const C of SING) for (const D of SING) {
    const p2 = [C, D, inv(C), inv(D)];
    consider(p1.concat(p2));
    consider(p1.concat(p2.map(inv).reverse()));
    for (const s of ["'", '2']) {
      consider([A, B + s, inv(A), inv(B + s), C, D, inv(C), inv(D)]);
      consider([A + s, B, inv(A + s), inv(B), C, D, inv(C), inv(D)]);
    }
  }
}
console.log('②b 2중 commutator 곱 후 seed:', seeds.size, '적용', applied);

// ③ conjugate: X [A,B] X', X2 [A,B] X2' (X,A,B 1회전)
for (const X of SING) for (const A of SING) for (const B of SING) {
  const comm = [A, B, inv(A), inv(B)];
  consider([X].concat(comm, inv(X)));
  consider([X + '2'].concat(comm, inv(X) + '2'));
  consider([X, X].concat(comm, inv(X), inv(X)));
}
console.log('③ conjugate 후 seed:', seeds.size, '적용', applied);

// ④ 사방 동시 회전 조합 4^6 (정방형)
const POW = [0, 1, 2, 3];
const tok = (f, p) => (p === 0 ? null : p === 1 ? f : p === 2 ? f + '2' : f + "'");
for (const a of POW) for (const b of POW) for (const c of POW) for (const d of POW) for (const e of POW) for (const f of POW) {
  const alg = [a, b, c, d, e, f].flatMap((p, i) => { const t = tok(FACES[i], p); return t ? [t] : []; });
  if (alg.length) consider(alg);
}
console.log('④ 정방형 4^6 후 seed:', seeds.size, '적용', applied);

// 커버리지
let ev = 0, od = 0;
for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++)
  for (let d = 0; d < 4; d++) for (let e = 0; e < 4; e++) for (let f = 0; f < 4; f++) {
    const v = [a, b, c, d, e, f];
    const par = (a + b + c + d + e + f) % 2;
    if (seeds.has(v.map((x) => x * 90).join(','))) { if (par === 0) ev++; else od++; }
  }
console.log('\nseed 커버: 짝수', ev, '/ 2048, 홀수', od);

// ⑤ seed 합성 BFS (닫힌 세대)
const gen = new Map(seeds);
const seedList = [...seeds.values()];
for (let round = 1; round <= 3; round++) {
  const cur = [...gen.entries()];
  let grew = 0;
  for (const [, a] of cur) {
    for (const s of seedList) {
      const cand = a.concat(s);
      if (cand.length > 24) continue;
      const st = applyAlg(solvedFacelets(), solvedCenters(), cand.join(' '));
      if (st.facelets.join(',') !== ID) continue;
      const k = keyOf(st.centers);
      const g = gen.get(k);
      if (!g || cand.length < g.length) { gen.set(k, cand); grew++; }
    }
  }
  let e2 = 0;
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++)
    for (let d = 0; d < 4; d++) for (let e = 0; e < 4; e++) for (let f = 0; f < 4; f++) {
      const v = [a, b, c, d, e, f];
      if ((a + b + c + d + e + f) % 2 === 0 && gen.has(v.map((x) => x * 90).join(','))) e2++;
    }
  console.log('⑤ 합성 라운드', round, '갱신', grew, '총 키', gen.size, '짝수 커버', e2, '/ 2048');
  if (!grew) break;
}

mkdirSync('data', { recursive: true });
const out = {};
for (const [k, alg] of gen) {
  out[k] = { restoreAlg: alg.map(inv).reverse(), len: alg.length };
}
out['0,0,0,0,0,0'] = { restoreAlg: [], len: 0 };
writeFileSync('data/center-orient-identity.json', JSON.stringify({
  generated: 'probe_id_seed',
  meaning: 'restoreAlg = facelet 54칸 순열 항등 alg의 역. 적용해도 54칸은 정답 그대로이고 그 alg가 만든 중심 각이 0이 된다.',
  total: Object.keys(out).length,
  table: out,
}, null, 2), 'utf8');
console.log('저장: data/center-orient-identity.json (키', Object.keys(out).length, '종)');
