// facelets 정렬 상태 + 중심 각 벡터 집합 조사 (BFS)
//
// 정의
//   "색상 정렬 상태" = facelets가 정렬 상태와 base 색 기준으로 일치하는 상태.
//     facelets[p] === p 인 정본 표기에서는 코너·모서리 facelet이 정위치인 경우.
//     (도안 ㄱ에서는 면 내 순서가 색과 구별되지 않으므로, 면 내 순열까지 포함해
//      "색이 정렬된 상태"로 본다 → 코너/모서리 facelet이 자기 면 안에 있으면 정렬.)
//   목표: S2 색상 해 적용 후 잔여(=코너·모서리 정위치, 중심 각 섞임)로
//         도달 가능한 중심 각 벡터를 전부 찾고, 각 벡터의 최소 복원 alg를 얻는다.
//
// 1단계: 정위치 잔여 상태에서 face turn 18종 반복 적용으로 도달 가능한 벡터 BFS
//   상태 = (facelets, centers) 정본. "정위치 잔여"는
//   코너·모서리 facelet이 정위치(도안 ㄴ 기준)인 상태만 전선으로 인정한다.
//   BFS 깊이 상한 12.

import { applyMove, solvedFacelets, solvedCenters, FACES } from '../src/lib/cubeEngine.mjs';

const TOKENS = FACES.flatMap((f) => [f, f + "'", f + '2']);
const NONCENTER = new Set([4, 13, 22, 31, 40, 49]);
// 두版本的 정의
//   strict = 코너·모서리 facelet이 전부 정위치 (도안 ㄴ 기준 정답)
//   color  = 코너·모서리 facelet이 자기 면 안에 있음 (도안 ㄱ = 색상 정렬,
//            면 내 순서는 섞일 수 있다)
const inPlace = (fl) => fl.every((v, i) => NONCENTER.has(i) || v === i);
const inColor = (fl) => fl.every((v, i) => Math.floor(v / 9) === Math.floor(i / 9));
const key = (fl, c) => c.map((x) => ((x % 360) + 360) % 360).join(',');

// BFS: (facelets, centers) 상태를 그대로 추적. 정위치인 것만 kayıt.
const start = { facelets: solvedFacelets(), centers: solvedCenters() };
const startKey = key(start.facelets, start.centers);
// start에서 이동 1회 적용 → 정위치면 기록, 정위치 아니면 그 경로는 버린다.
// "정위치 유지 행렬"을 만들려면: 정위치인 상태에 18종 적용 → 정위치인 결과만 확장.
let frontier = new Map();
const pred = inColor;   // 색상 정렬(도안 ㄱ) 기준 전선
for (const t of TOKENS) {
  const s = applyMove(start.facelets, start.centers, t);
  if (!pred(s.facelets)) continue;
  const k = key(s.facelets, s.centers);
  if (!frontier.has(k)) frontier.set(k, { alg: [t], facelets: s.facelets.slice(), centers: s.centers.slice() });
}
const all = new Map(frontier);
all.set(startKey, { alg: [], facelets: start.facelets.slice(), centers: start.centers.slice() });

console.log('깊이1 정위치 잔여 벡터:', frontier.size, JSON.stringify([...frontier.keys()]));

for (let depth = 2; depth <= 12; depth++) {
  const next = new Map();
  for (const [k, rec] of frontier) {
    for (const t of TOKENS) {
      const s = applyMove(rec.facelets, rec.centers, t);
      if (!pred(s.facelets)) continue;
      const k2 = key(s.facelets, s.centers);
      if (all.has(k2)) continue;
      const alg = rec.alg.concat([t]);
      all.set(k2, { alg, facelets: s.facelets.slice(), centers: s.centers.slice() });
      next.set(k2, { alg, facelets: s.facelets.slice(), centers: s.centers.slice() });
    }
  }
  console.log('깊이' + depth + ' 신규 벡터:', next.size, ' 누계:', all.size);
  frontier = next;
  if (!frontier.size) break;
}

// 합 홀짝 분석
let odd = 0;
for (const k of all.keys()) {
  const s = k.split(',').reduce((a, b) => a + Number(b) / 90, 0);
  if (s % 2 === 1) odd++;
}
console.log('\n정위치 잔여 도달 벡터 총', all.size, '종 (합 홀수', odd, '종)');

const lens = {};
for (const rec of all.values()) lens[rec.alg.length] = (lens[rec.alg.length] || 0) + 1;
console.log('최소 alg 길이 분포:', JSON.stringify(lens));
console.log('샘플:', [...all.entries()].slice(0, 6).map(([k, v]) => k + ' <- ' + v.alg.join(' ')).join('\n  '));
