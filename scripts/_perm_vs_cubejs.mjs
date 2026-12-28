// 엔진 movePermutation(코너 꼬임 번역) == cubejs.asString ?
//   코너 칸에서만 차이가 나므로 코너 translation을 분리 검증한다.
import Cube from 'cubejs';
import {
  movePermutation, BASE_COLOR, CORNER_FACELETS, EDGE_FACELETS, CENTER_FACELET,
} from '../src/lib/cubeEngine.mjs';

function faceletsAfter(alg) {
  let f = Array.from({ length: 54 }, (_, i) => i);
  for (const t of alg.trim().split(/\s+/)) {
    const perm = movePermutation(t);
    const nf = new Array(54);
    for (let p = 0; p < 54; p++) nf[p] = f[perm[p]];
    f = nf;
  }
  return f;
}

let all = 0, bad = 0;
const samples = [];
const A = 'L2 F2 R';
const f = faceletsAfter(A);
const mine = f.map((q) => BASE_COLOR[q]).join('');
const cube = new Cube().move(A);
const theirs = cube.asString();
console.log('alg     :', A);
console.log('mine    :', mine);
console.log('cubejs  :', theirs);
const diff = [];
for (let p = 0; p < 54; p++) if (mine[p] !== theirs[p]) diff.push(p);
console.log('diff    :', diff.join(','));

// 코너: cubejs cp/co로 정석 asString 재계산
console.log('cube cp:', cube.cp.join(','), 'co:', cube.co.join(','));
console.log('engine facelets at corner facelets:');
for (let i = 0; i < 8; i++) {
  const home = CORNER_FACELETS[i];
  const got = home.map((p) => f[p]);
  console.log('  slot', i, home.join(','), '-> facelets', got.join(','),
    'mine colors', got.map((q) => BASE_COLOR[q]).join(''),
    'cubejs colors', home.map((p) => theirs[p]).join(''));
}
