// S2 어댑터 규명 v2 (CJS)
//  facelet 54 → cubie(cp,co,ep,eo) 변환 (Kociemba 표준) 은 이미 18수 실측으로 정확 확인됨.
//  남는 문제: min2phase(kpuzzle Transformation 입력)가 내는 해의 면 이름 좌표계가
//  cubejs와 다른가. 답을 "면 이름 치환 전수 탐색"로 낸다.
const P = 'C:/Users/PRINCESS-PC/Documents/piccube-solver/';
const fs = require('fs');
const L = [];
const flush = () => fs.writeFileSync(P + 'out_map.txt', L.join('\n') + '\n', 'utf8');
const log = (s) => { L.push(s); flush(); };
log('START');

const Cube = require(P + 'node_modules/cubejs');
const M = require(P + 'node_modules/min2phase');
const { Puzzles, Combine, Invert } = require(P + 'node_modules/kpuzzle');
let algToString = (s) => JSON.stringify(s);
try { algToString = require(P + 'node_modules/alg').algToString; } catch (e) {}
M.initialize();

const def = Puzzles['333'];
log('kpuzzle 333 move names = ' + Object.keys(def.moves).join(','));

// (1) kpuzzle U와 cubejs U가 같은 물리 이동인가
const kpU = def.moves['U'];
const qU = new Cube(); qU.move('U');
log('kpuzzle U CORNperm=' + kpU.CORNER.permutation.join(',') + ' CORNori=' + kpU.CORNER.orientation.join(','));
log('cubejs  U cp       =' + qU.cp.join(',') + ' co=' + qU.co.join(','));
log('kpuzzle U EDGEperm=' + kpU.EDGE.permutation.join(',') + ' EDGEori=' + kpU.EDGE.orientation.join(','));
log('cubejs  U ep       =' + qU.ep.join(',') + ' eo=' + qU.eo.join(','));
// kpuzzle U와 cubejs U가 cubie 단위 같은지 비교 (같은면/같은방향이면 동일)
const sameU =
  kpU.CORNER.permutation.join(',') === qU.cp.join(',') &&
  kpU.CORNER.orientation.join(',') === qU.co.join(',') &&
  kpU.EDGE.permutation.join(',') === qU.ep.join(',') &&
  kpU.EDGE.orientation.join(',') === qU.eo.join(',');
log('kpuzzle U == cubejs U (cubie): ' + sameU);

// (2) 1수 scramble → min2phase 해. 해가 "역이동"인지 (면 이름 치환 없이)
const stateOf = (q) => ({
  EDGE: { permutation: q.ep.slice(), orientation: q.eo.slice() },
  CORNER: { permutation: q.cp.slice(), orientation: q.co.slice() },
  CENTER: { permutation: q.center.slice(), orientation: new Array(6).fill(0) },
});
for (const t of ['R', "U'", 'F2', 'D2', "L'", 'B']) {
  const q = new Cube(); q.move(t);
  const sol = String(algToString(M.solve(stateOf(q))));
  const inv = t.length === 1 ? t + "'" : (t[1] === "'" ? t[0] : t[0] + '2');
  log('scr=' + t.padEnd(3) + ' sol=' + JSON.stringify(sol).slice(0, 40) + ' inverse=' + inv);
}

// (3) 22수 랜덤 20종: 해에 면 이름 치환을 적용해 푼 상태가 되는 매핑이 존재하는가
//  후보 치환: identity, U R F D L B → U F D L R B (kpuzzle faceNames? standard Kociemba = U R F D L B)
const state = (q) => stateOf(q);
const faces = ['U', 'R', 'F', 'D', 'L', 'B'];
const suffix = ['', "'", '2'];
const scr = () => { const o = []; let last = ''; for (let k = 0; k < 20; k++) { let f; do { f = faces[Math.floor(Math.random() * 6)]; } while (f === last); last = f; o.push(f + suffix[Math.floor(Math.random() * 3)]); } return o; };

const perms = [
  { name: 'identity', m: { U: 'U', R: 'R', F: 'F', D: 'D', L: 'L', B: 'B' } },
  { name: 'UR<->UF', m: { U: 'U', R: 'F', F: 'R', D: 'D', L: 'L', B: 'B' } },
  { name: 'UR<->FR<->FL', m: { U: 'U', R: 'F', F: 'L', D: 'D', L: 'R', B: 'B' } },
  { name: 'R<->L', m: { U: 'U', R: 'L', F: 'F', D: 'D', L: 'R', B: 'B' } },
];

for (const pm of perms) {
  let ok = 0; const t0 = Date.now();
  for (let i = 0; i < 20; i++) {
    const a = scr();
    const q = new Cube(); q.move(a.join(' '));
    const sol = String(algToString(M.solve(state(q))));
    const mapped = sol.trim().split(/\s+/).map((tk) => (pm.m[tk[0]] || tk[0]) + tk.slice(1));
    const v = new Cube(); v.move(mapped.join(' '));
    if (v.isSolved()) ok++;
  }
  log('perm ' + pm.name.padEnd(16) + ' solved ' + ok + '/20 ms=' + (Date.now() - t0));
}
log('DONE');
flush();
