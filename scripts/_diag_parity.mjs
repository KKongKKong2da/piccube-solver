// 실측: facelet 배치 P (P[slot]=home facelet)를 cubie 자리 순열로 보고,
// cubie 순열의 홀성(자리배치 홀짝)을 parity(순열 부호)로 계산한다.
import '../scripts/_logto.mjs';
import { randomMoves } from '../src/lib/cubeEngine.mjs';
import { CORNER_FACELETS, EDGE_FACELETS, CENTER_FACELET, CORNER_OF, EDGE_OF, KIND_OF } from '../src/lib/geom3d.mjs';
import { solvedCubies, applyCubieMove } from '../src/lib/pieceModel.mjs';

// cubie 순열의 부호 (cycle 분해)
const sign = (perm) => {
  const seen = new Array(perm.length).fill(false);
  let cycles = 0;
  for (let i = 0; i < perm.length; i++) {
    if (seen[i]) continue;
    cycles++;
    let k = i;
    while (!seen[k]) { seen[k] = true; k = perm[k]; }
  }
  return (perm.length - cycles) % 2; // 0=even, 1=odd
};

// facelets → cubie 자리순열
const permFromFacelets = (facelets) => {
  const cp = new Array(8), ep = new Array(12), cn = new Array(6);
  for (let i = 0; i < 8; i++) cp[i] = CORNER_OF[facelets[CORNER_FACELETS[i][0]]];
  for (let i = 0; i < 12; i++) ep[i] = EDGE_OF[facelets[EDGE_FACELETS[i][0]]];
  for (let i = 0; i < 6; i++) cn[i] = Math.floor(facelets[CENTER_FACELET[i]] / 9);
  return { cp, ep, cn };
};

// 300종
let parityOK = 0;
const recs = [];
for (let s = 0; s < 300; s++) {
  let st = solvedCubies();
  for (const t of randomMoves(20)) st = applyCubieMove(st, t);
  const { cp, ep, cn } = permFromFacelets(
    (() => {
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
    })()
  );
  // 물리 법칙 3종 (중심 6자리 포함 전치 홀수 금지: 단일 swap은 중심2+코너2+모서리2 = 짝수)
  const total = sign(cp) + sign(ep) + sign(cn);
  const legal = total % 2 === 0;
  if (legal) parityOK++;
  recs.push({ s, cp: cp.join(''), ep: ep.join(''), cn: cn.join(''), parity: total % 2 });
}
console.log('300종 중 자리배치 홀짝 법칙 만족:', parityOK, '/ 300');
console.log('샘플 5종:', JSON.stringify(recs.slice(0, 5)));

// 20수 alg 길이 홀짝(= face turn 수의 합)과 cn 순열 홀성의 관계
//   slice 1개 = 중심 4-순환(홀수) + 코너 4-순환(홀수) + 모서리 4-순환(홀수) → 합 짝수
//   통째회전 1개 = 중심 2-순환? x통째 = 중심2개(U,D 고정)+2-순환? 등
// → 중심 2회전 4-순환이 코너 4-순환과 짝을 이룸. 중심 홀수 회전이 2개出现的 상태 존재?
let oddCenters = 0;
for (let s = 0; s < 300; s++) {
  const r = recs[s];
  const cn = r.cn.split('').map(Number);
  const sgn = sign(cn);
  if (sgn === 1) oddCenters++;
}
console.log('중심 자리순열 홀수 상태:', oddCenters, '/ 300');
console.log('done');
