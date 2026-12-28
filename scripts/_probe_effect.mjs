// 효과 측정 함수 점검: 알려진 패턴의 pieceDiff를 실측한다
import {
  applyAlg, solvedFacelets, solvedCenters, BASE_COLOR,
  CORNER_FACELETS, EDGE_FACELETS, CENTER_FACELET,
} from '../src/lib/cubeEngine.mjs';

function pieceDiffOf(st) {
  const s = st.facelets.map((p) => BASE_COLOR[p]).join('');
  let diff = 0;
  const detail = [];
  for (let i = 0; i < 8; i++) {
    const fs = CORNER_FACELETS[i];
    if (!fs.every((p) => s[p] === BASE_COLOR[p])) { diff++; detail.push('C' + i); }
  }
  for (let i = 0; i < 12; i++) {
    const fs = EDGE_FACELETS[i];
    if (!fs.every((p) => s[p] === BASE_COLOR[p])) { diff++; detail.push('E' + i); }
  }
  for (let i = 0; i < 6; i++) {
    const p = CENTER_FACELET[i];
    if (s[p] !== BASE_COLOR[p] || st.centers[i] % 360 !== 0) { diff++; detail.push('M' + i); }
  }
  return { diff, detail: detail.join(' ') };
}

const cases = [
  ['R U R2 U R2 U R2 U R' + "'" + ' U', 'sexy×? (테스트)'],
  ['R U2 R2 F R U2 R2 F R', 'U와 F 중심 180 (알려진 10수)'],
  ['R U2 R2 F R U2 R2 F R U2', '추가 회전'],
  ['R U2 R' + "'" + ' F' + "'" + ' U2 F R', 'twik (U 중심 90)'],
  ['R U R' + "'" + ' U R U R' + "'" + ' U', 'U 중심 180 후보'],
  ['E M E' + "'" + ' M' + "'" + ' E M E' + "'" + ' M' + "'", '중심 3순환 후보'],
  ['R' + "'" + ' E R S R' + "'" + ' E' + "'" + ' S', '테스트'],
  ['U', 'face turn 1종'],
  ['U2', 'face turn 2회'],
];

for (const [alg, label] of cases) {
  const st = applyAlg(solvedFacelets(), solvedCenters(), alg);
  const pd = pieceDiffOf(st);
  console.log(label.padEnd(24), '|', alg.padEnd(34), 'pieceDiff=' + pd.diff,
    'centers=' + st.centers.join(','), '|', pd.detail);
}
