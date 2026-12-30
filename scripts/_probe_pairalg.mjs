// 스티커 위치 순환에서 cubie 짝(코너 i,n ↔ 조각 j,m)을 만드는 이동열 구성
//   목표: cubiePermutation이 (i,n)<-(j,m)을 만드는 alg 열거.
//   표: 2026-12-29. stickerAngle의 throw 원인 규명 + 정본 매핑 근거.
import '../scripts/_logto.mjs';
import { FACES, movePermutation, applyAlg } from '../src/lib/cubeEngine.mjs';
import { CORNER_FACELETS, EDGE_FACELETS, CORNER_OF, EDGE_OF } from '../src/lib/geom3d.mjs';

const ID = [...Array(54).keys()];
const faceletsOf = (alg) => {
  let f = ID.slice();
  for (const t of alg) {
    const p = movePermutation(t);
    const nf = new Array(54);
    for (let i = 0; i < 54; i++) nf[i] = f[p[i]];
    f = nf;
  }
  return f;
};

// facelets → (코너 자리 i, 면 index n) <- (조각 j, home 면 index m)
const cornerPairsOf = (facelets) => {
  const out = [];
  for (let i = 0; i < 8; i++) for (let n = 0; n < 3; n++) {
    const src = facelets[CORNER_FACELETS[i][n]];
    const j = CORNER_OF[src];
    const m = CORNER_FACELETS[j].indexOf(src);
    out.push(i + ',' + n + '<-' + j + ',' + m);
  }
  return out;
};

const ALGS = [
  ['R'], ["R'"], ['R2'],
  ['U'], ["U'"], ['F'], ["F'"],
  ['R', 'U'], ['R', "U'"], ['R2', 'U'],
  ['R', 'U', "R'"], ['R', "U'", "R'"], ["R'", 'U', 'R'], ["R'", "U'", 'R'],
  ['U', 'R', "U'", "R'"], ['F', 'U', "F'"],
  ['R', 'U', 'R', "U'", "R'", "U'"], ["R'", "U'", 'R', 'U', "R'", 'U2'],
  ['R2', 'U2', "R'", 'U2', "R'", 'U2'],
  ['L', 'F', "L'"], ["B'", 'R', 'B'],
  ['R', 'U', 'R2', "F'", 'U2', "F", 'R2'],
  ["D'", 'R', 'F', "R'", 'F', 'R', "D"],
  ["R'", 'F', 'R', 'U', "R'", "U'", 'R', 'U', "R'", "U'", "R'", 'U', 'R', 'U2', "R'"],
  ["M2", 'U'], ["M2", "U'"], ["S2", 'R'], ["E2", 'U'],
  ['x'], ['y'], ['z'],
  ["R'", 'F2', 'L', 'F2', 'R', 'B2', 'L', 'B2'],
  ["R2", 'F', 'L2', 'F', 'R2', 'B', 'L2', 'B'],
  ["R", 'U', "R'", 'L', 'U', "L'"],
];

for (const alg of ALGS) {
  const f = faceletsOf(alg);
  const cp = cornerPairsOf(f);
  console.log(alg.join(' '), '->', JSON.stringify(cp));
}
console.log('done');
