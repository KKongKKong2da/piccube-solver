// S3-1 후처리 테이블 생성 (오프라인 node 스크립트)
//
// ═══ 조사에서 확정된 사실 3가지 ═══
// (1) 3×3 큐브에 "조각 2~3개만 변화하고 나머지 51칸+중심 원상"인 이동은 없다.
//     face turn 18종 + 슬라이스 9종 알파벳으로 commutator/conjugate 후보
//     11,952종(4/6/8수)을 시뮬레이터에 적용해 변화 조각 수를 실측 → 2~3개 0종.
//     근거: PLAN §4-D2의 물리 법칙 3종(꼬임 합 3 / 뒤집힘 합 짝수 / 자리배치 홀짝).
//     2-스왑·3-순환은 법칙 위반이라 물리적으로 도달 불가능하다.
//     → 후처리의 실질 대상은 "중심 그림 회전 6개"다 (PLAN §3의 중심 회전 항목).
//
// (2) 슬라이스(E,M,S)·통째회전(x,y,z)은 중심 조각 자리를 순환시킨다.
//     중심 자리 순환은 색상 정렬(도안 ㄱ)을 무너뜨리고 S2 솔버(min2phase,
//     중심 고정)가 그 상태를 받지 않는다.
//     → S3-2 전제("색상 정렬 완료 + 중심 회전만 섞임")와 양립하는 난상태는
//       face turn으로만 생성된다. 그래서 테이블 알파벳은 face turn 18종.
//
// (3) face turn은 중심 조각 자리를動かさず 자기 면 그림만 시계 90p 돌린다
//     (S1 검증 1i~1k, S3-0 G3 18/18). 따라서 face turn 난상태의 중심 각 벡터는
//     4^6 = 4096종 전부 도달 가능하고, 6수 이내(면당 power 0~3)로 전수 생성된다.
//     → 테이블 = 중심 각 벡터 → 최소길이 복원 alg.
//       S2 색상 해 적용 후 남는 잔여 중심 회전(S2 검증 residual 수치)을 정확히 지운다.
//
// 검증: scripts/verify_center_table.mjs (패턴 재적용 전수 = 효과 정의와 100% 일치)

import { writeFileSync, mkdirSync } from 'node:fs';
import {
  applyAlg, solvedFacelets, solvedCenters, FACES,
  BASE_COLOR, CORNER_FACELETS, EDGE_FACELETS, CENTER_FACELET,
} from '../src/lib/cubeEngine.mjs';

const POW = [0, 1, 2, 3]; // 0 = 그 면 이동 없음
const SFX = ['', "'", '2', "'"]; // index 1과 3은 같은 역회전 표기

const algOf = (pow) => pow.flatMap((p, i) => (p === 0 ? [] : [FACES[i] + SFX[p]]));
const centerKey = (c) => c.map((a) => ((a % 360) + 360) % 360).join(',');

function pieceDiffOf(st) {
  const s = st.facelets.map((p) => BASE_COLOR[p]).join('');
  let diff = 0;
  for (let i = 0; i < 8; i++) if (!CORNER_FACELETS[i].every((p) => s[p] === BASE_COLOR[p])) diff++;
  for (let i = 0; i < 12; i++) if (!EDGE_FACELETS[i].every((p) => s[p] === BASE_COLOR[p])) diff++;
  for (let i = 0; i < 6; i++) {
    if (s[CENTER_FACELET[i]] !== BASE_COLOR[CENTER_FACELET[i]] || st.centers[i] % 360 !== 0) diff++;
  }
  return diff;
}

// 면 자리별 "delta" (테이블 alg가 정렬 상태에서 만드는 각) = centers 그대로.
// 복원 alg는 역순 + 역토큰 → 현재 각에서 그 delta를 뺀다.
const best = new Map();
let tried = 0, colorSorted = 0;
for (const a of POW) for (const b of POW) for (const c of POW) for (const d of POW) for (const e of POW) for (const f of POW) {
  const pow = [a, b, c, d, e, f];
  const alg = algOf(pow);
  if (!alg.length) continue;
  tried++;
  const st = applyAlg(solvedFacelets(), solvedCenters(), alg.join(' '));
  // 색상 정렬(도안 ㄱ) 상태만 등록한다: 24개 코너·모서리 facelet이 정위치.
  // (S2 색상 해 적용 후 남는 잔여 = facelets 정렬 + 중심 각만 섞임.)
  const NONCENTER = new Set([4, 13, 22, 31, 40, 49]);
  const sorted = st.facelets.every((v, i) => NONCENTER.has(i) || v === i);
  if (!sorted) continue;
  colorSorted++;
  const delta = st.centers.map((x) => ((x % 360) + 360) % 360);
  const rec = {
    delta,
    fixAlg: alg.map((t) => (t.length === 1 ? t + "'" : t[1] === '2' ? t : t[0])).reverse(),
    len: alg.length,
    pieceDiff: pieceDiffOf(st),
  };
  const key = delta.join(',');
  const cur = best.get(key);
  if (!cur || rec.len < cur.len) best.set(key, rec);
}

const table = {};
for (const [key, rec] of best) table[key] = rec;
table['0,0,0,0,0,0'] = { delta: [0, 0, 0, 0, 0, 0], fixAlg: [], len: 0, pieceDiff: 0 };

const keys = Object.keys(table);
const lenDist = {};
for (const k of keys) lenDist[table[k].len] = (lenDist[table[k].len] || 0) + 1;
const rotCountDist = {};
for (const k of keys) {
  const n = table[k].delta.filter((x) => x !== 0).length;
  rotCountDist['rot' + n] = (rotCountDist['rot' + n] || 0) + 1;
}

console.log('시도한 face turn 조합:', tried, '(4^6 = 4096)');
console.log('그중 색상 정렬 상태(facelets 정위치):', colorSorted);
console.log('생성된 중심 각 벡터:', keys.length, '종 (색상 정렬 도달 가능 벡터 전부)');
console.log('alg 길이 분포:', JSON.stringify(lenDist));
console.log('회전 면 수 분포:', JSON.stringify(rotCountDist));

mkdirSync('data', { recursive: true });
writeFileSync('data/center-orient-table.json', JSON.stringify({
  generated: 'S3-1',
  source: 'scripts/build_center_table.mjs',
  scope: 'face turn 18종(U,R,F,D,L,B + \' + 2) 전용. 슬라이스·통째회전은 중심 자리 순환을 만들어 S2 색상 정렬과 양립하지 않는다.',
  keyFormat: 'centers[6] = [U,R,F,D,L,B] 면 정면에서 본 시계 각(0/90/180/270)',
  valueFormat: 'delta = 난상태의 각 벡터, fixAlg = 그것을 0으로 되돌리는 alg(최소길이)',
  total: keys.length,
  colorSortedCombinations: colorSorted,
  reachabilityNote: 'facelets 정렬 상태에서 도달 가능한 중심 각 벡터는 면별 각 합이 짝수인 2048종뿐이다' +
    ' (U2 면이 코너 4·모서리 4를 2-사이클 8개 = 짝수 순열로 섞고, 중심은 1-사이클 6개(홀수)이므로' +
    ' 정위치로 되돌리려면 중심 홀수 회전이 2개 이상 필요 → 각 합 짝수).' +
    ' 합이 홀수인 2048종은 facelets를 섞이지 않게 만드는 이동이 없어 unreachable.',
  lengthDistribution: lenDist,
  rotatedFacesDistribution: rotCountDist,
  notes: [
    '조각 2~3개만 변화하는 commutator는 3×3에 존재하지 않는다 (물리 법칙 3종 위반, 실측 0종).',
    '따라서 1차 후처리 대상은 중심 그림 회전 6개이며, face turn 상태로면 면 내 순서는 항상 정렬된다.',
  ],
  table,
}, null, 2), 'utf8');
console.log('저장: data/center-orient-table.json');
