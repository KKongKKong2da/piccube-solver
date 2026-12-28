// 엔진(cubeEngine) 중심각 vs centerRot 모델 대조 (A안 통합 게이트)
//
// 대조 대상
//  ① 중심 자리 순열: 엔진 facelets 중심칸. 엔진은 movePermutation(=cubejs.center)를
//     그대로 쓰므로 이 순열은 라이브러리 정본이다 (S1 검증으로 26종 실측 확정).
//     → 별도 모델과 대조하지 않고, "엔진 순열 + 역순 이동 → 정렬 복귀"로 무결을 본다.
//  ② 면 자리별 그림각: 엔진 centers[6] vs centerRot의 centersToAngles.
//     단, centerRot의 applyCenterMove는 매 이동 "현재 자리의 스티커 원면 = 현재 자리"
//     로 간주하고 destOf를 적용한다(applyCenterMove의 srcFace=FACES[f] 구현).
//     이 가정은 슬라이스를 2회 이상 연속 적용하면 어긋난다(원면 ≠ 자리).
//     → centerRot에 "스티커 원면 추적"을 추가해 정본화하고, 그 상태로 대조한다.
//  ③ 왕복: 엔진 상태에 역순 적용 → 정렬 복귀 1000회.
import { centerAnglesForAlg, centerPerm, FACES } from '../src/lib/centerRot.mjs';
import { applyAlg, solvedFacelets, solvedCenters, CENTER_FACELET } from '../src/lib/cubeEngine.mjs';

const POOLS = {
  face: ['U', 'R', 'F', 'D', 'L', 'B'],
  faceslice: ['U', 'R', 'F', 'D', 'L', 'B', 'E', 'M', 'S'],
  all: ['U', 'R', 'F', 'D', 'L', 'B', 'E', 'M', 'S', 'x', 'y', 'z'],
};
const SFX = ['', "'", '2'];
const randomSeq = (pool, n) => {
  const out = [];
  let last = '';
  for (let i = 0; i < n; i++) {
    let f;
    do { f = pool[Math.floor(Math.random() * pool.length)]; } while (f === last);
    last = f;
    out.push(f + SFX[Math.floor(Math.random() * 3)]);
  }
  return out;
};

let fails = 0;
for (const [name, pool] of Object.entries(POOLS)) {
  let angOk = 0, total = 0, roundOk = 0;
  const inv = (t) => (t.length === 1 ? t + "'" : t[1] === '2' ? t : t[0]);
  const samples = [];
  for (let i = 0; i < 400; i++) {
    const seq = randomSeq(pool, 1 + Math.floor(Math.random() * 20));
    const alg = seq.join(' ');
    const st = applyAlg(solvedFacelets(), solvedCenters(), alg);
    const rotAngles = centerAnglesForAlg(alg);
    total++;
    if (st.centers.join(',') === rotAngles.join(',')) angOk++;
    else if (samples.length < 3) {
      samples.push({ alg, engine: st.centers.join(','), rot: rotAngles.join(',') });
    }
    const back = applyAlg(st.facelets, st.centers, seq.map(inv).reverse().join(' '));
    if (back.facelets.every((v2, k) => v2 === k) && back.centers.every((a) => a % 360 === 0)) roundOk++;
  }
  console.log(name.padEnd(10), '그림각', angOk, '/', total, ' 왕복', roundOk, '/', total);
  if (angOk !== total || roundOk !== total) {
    fails++;
    samples.forEach((s) => console.log('  DIFF', s.alg, 'engine=' + s.engine, 'rot=' + s.rot));
  }
}
console.log(fails === 0 ? 'ENGINE<->CENTERROT MATCH: ALL PASS' : 'ENGINE<->CENTERROT MATCH: FAILS=' + fails);
process.exit(fails === 0 ? 0 : 1);
