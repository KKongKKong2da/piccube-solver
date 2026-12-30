// G4 경로무관 검증 강화: facelets 54칸 자리배치가 같은 상태 쌍을 충분히 만들어
//   rots가 같은지 전수 비교한다.
//
// 방법 1 (랜덤 충돌): 랜덤 8수 20000종의 (facelets → rots) 맵에서
//   facelets 충돌이 있으면 rots 비교.
// 방법 2 (항등 alg 삽입): 랜덤 20수 A에 대해, A 사이에 facelets를 건드리지 않는
//   경로(identity on facelets)가 있는지 확인하는 것은 3x3에서 항등뿐.
//   대신 "같은 facelets" 쌍을 보장 생성: facelets가 같은 두 경로는
//   cubejs의 state(cp/co/ep/eo/center)가 같은 경우와 동일.
//   A와 B가 같은 state에 도달하게 만들려면 B = A + (identity alg).
//   identity alg는 (U U'), (R R'), (U2 U2), (U U U') 등 다양 → 경로 다름, 상태 같음.
//   이 방식은 "같은 경로의 연장"이라 약하지만, 중심 각 경로 의존성을 함께 본다.
// 방법 3 (충돌 사냥): 랜덤 6수 전수 (18^6 = 34,012,224 너무 큼) → 18^5=1.9M는 가능.
//   5수 전수 1,889,568종의 facelets 해시 → 충돌 쌍에서 rots 비교.
//   6수 일부(랜덤 50000) 추가.
import { randomMoves, inverseTokens, FACES } from '../src/lib/cubeEngine.mjs';
import { solvedPieceStickers, applyPieceAlg, pieceState } from '../src/lib/pieceModel.mjs';

let fails = 0;
const fail = (m) => { fails++; console.log('FAIL ' + m); };

const TOKENS = FACES.flatMap((f) => [f, f + "'", f + '2']);

// 중심 6칸(facelet 4,13,22,31,40,49 자리)의 각은 centers 정본이 결정한다 (S6 정의:
//   상태 결정 = facelet 배치 + cubie orientation 48칸, 중심 6개는 centers).
//   그래서 G4 비교 대상은 조각 48칸 방향뿐이다 (중심은 G6에서 검증).
const CENTER_CELLS = new Set([4, 13, 22, 31, 40, 49]);
const pieceRotsOf = (rots) => rots.filter((_, p) => !CENTER_CELLS.has(p)).join(',');

// 방법 3: 4수 전수 (18^4 = 104,976종) + 5수 랜덤 표본 120,000종
const map = new Map();
let pairs = 0, diff = 0;
for (const a of TOKENS) for (const b of TOKENS) for (const c of TOKENS) for (const d of TOKENS) {
  const st = pieceState(applyPieceAlg(solvedPieceStickers(), [a, b, c, d]));
  const key = st.facelets.join(',');
  const r = pieceRotsOf(st.rots);
  const prev = map.get(key);
  if (prev !== undefined) { pairs++; if (prev !== r) diff++; }
  else map.set(key, r);
}
console.log('G4 4수 전수: 상태', map.size, '충돌 쌍', pairs, 'rots 상이', diff);
if (diff > 0) fails++;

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
if (diff5 > 0) fails++;

// 방법 1: 랜덤 12수 20000종
const map2 = new Map();
let pairs2 = 0, diff2 = 0;
for (let i = 0; i < 20000; i++) {
  const alg = randomMoves(12);
  const st = pieceState(applyPieceAlg(solvedPieceStickers(), alg));
  const key = st.facelets.join(',');
  const r = pieceRotsOf(st.rots);
  const prev = map2.get(key);
  if (prev !== undefined) { pairs2++; if (prev !== r) diff2++; }
  else map2.set(key, r);
}
console.log('G4 랜덤12수 20000종: 충돌 쌍', pairs2, 'rots 상이', diff2);
if (diff2 > 0) fails++;

// 방법 2: identity alg 삽입 경로 (같은 상태, 다른 경로)
const ID_ALGS = [["U", "U'"], ["U'", "U"], ['U2', 'U2'], ['F', "F'"], ['B2', 'B2'],
  ['R', "R'", 'R', "R'"], ["U", "U'", "R", "R'"], ["F2", "U", "U'", "F2"]];
let ok2 = 0, tot2 = 0;
for (let i = 0; i < 300; i++) {
  const base = randomMoves(14);
  const s0 = pieceState(applyPieceAlg(solvedPieceStickers(), base));
  for (let j = 0; j < ID_ALGS.length; j++) {
    const id = ID_ALGS[j];
    const probe = pieceState(applyPieceAlg(solvedPieceStickers(), id));
    if (!(probe.facelets.every((v, k) => v === k) && probe.rots.every((v) => v === 0))) continue; // identity만 사용
    const s1 = pieceState(applyPieceAlg(solvedPieceStickers(), [...base, ...id]));
    tot2++;
    if (s1.facelets.join(',') === s0.facelets.join(',') && s1.rots.join(',') === s0.rots.join(',')) ok2++;
    else fail('G4 identity-extension differs at ' + i + ' alg=' + id.join(' '));
  }
}
console.log('G4 항등 확장 경로 동치:', ok2, '/', tot2);
if (ok2 !== tot2) fails += 1;

console.log(fails === 0 ? 'G4 PATH-INDEPENDENCE: ALL PASS' : 'G4 PATH-INDEPENDENCE: FAILS=' + fails);
process.exit(fails === 0 ? 0 : 1);
