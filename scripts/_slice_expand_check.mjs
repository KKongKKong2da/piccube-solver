// 슬라이스 전개식(SLICE_EXPAND)이 cubejs 물리와 일치하는지 실측 대조
import { movePermutation } from '../src/lib/cubeEngine.mjs';

const EXPAND = {
  E: ['D', "L'", 'R'], "E'": ["D'", 'L', "R'"], E2: ['D2', 'L2', 'R2'],
  M: ['L', "R'", "D'"], "M'": ["L'", 'R', 'D'], M2: ['L2', 'R2', 'D2'],
  S: ['F', "U'", 'R'], "S'": ["F'", 'U', "R'"], S2: ['F2', 'U2', 'R2'],
};

const compose = (tokens) => {
  // 토큰 순서대로 perm 합성: applyMove가 next[p] = facelets[perm[p]]이므로
  // 순서 적용 결과는 permTotal[p] = permN[...perm2[perm1[p]]]
  const seq = tokens.map((t) => movePermutation(t));
  const out = new Array(54);
  for (let p = 0; p < 54; p++) {
    let v = p;
    for (const perm of seq) v = perm[v];
    out[p] = v;
  }
  return out;
};

let fails = 0;
for (const [tok, ex] of Object.entries(EXPAND)) {
  const want = movePermutation(tok);
  const got = compose(ex);
  const same = want.every((v, i) => v === got[i]);
  if (!same) {
    fails++;
    const bad = [];
    for (let p = 0; p < 54; p++) if (want[p] !== got[p]) bad.push(p + ':' + want[p] + '/' + got[p]);
    console.log('DIFF', tok, '=', ex.join(' '), '차이칸', bad.slice(0, 8).join(' '));
  } else {
    console.log('OK  ', tok, '=', ex.join(' '));
  }
}
console.log(fails === 0 ? 'SLICE EXPAND: ALL MATCH' : 'SLICE EXPAND FAILS=' + fails);
process.exit(fails === 0 ? 0 : 1);
