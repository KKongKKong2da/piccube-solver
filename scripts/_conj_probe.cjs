// kpuzzle Transformation의 permutation 관습 확정 + min2phase 어댑터 최종 규명
const P = 'C:/Users/PRINCESS-PC/Documents/piccube-solver/';
const fs = require('fs');
const L = [];
const flush = () => fs.writeFileSync(P + 'out_conj.txt', L.join('\n') + '\n', 'utf8');
const log = (s) => { L.push(s); flush(); };
log('START');

const Cube = require(P + 'node_modules/cubejs');
const M = require(P + 'node_modules/min2phase');
const { KPuzzle, Puzzles, Combine, Invert, Multiply } = require(P + 'node_modules/kpuzzle');
let algToString = (s) => JSON.stringify(s);
try { algToString = require(P + 'node_modules/alg').algToString; } catch (e) {}
M.initialize();
const def = Puzzles['333'];

// (1) kpuzzle 상태 관습: KPuzzle.applyMove('R') 후 state가
//     "position←piece" 인가 "piece→position" 인가.
//     cubejs의 R cubie와 비교해 답을 낸다.
const kpR = def.moves['R'];
const qr = new Cube(); qr.move('R');
log('cubejs R: cp=' + qr.cp.join(',') + ' co=' + qr.co.join(','));
log('cubejs R: ep=' + qr.ep.join(',') + ' eo=' + qr.eo.join(','));
log('kpuzzle R def: CP=' + kpR.CORNER.permutation.join(',') + ' CO=' + kpR.CORNER.orientation.join(','));
log('kpuzzle R def: EP=' + kpR.EDGE.permutation.join(',') + ' EO=' + kpR.EDGE.orientation.join(','));

// 관습 변환: 관습 A (pos←piece) -> 관습 B (piece→pos)
const inv = (p) => { const o = new Array(p.length); for (let i = 0; i < p.length; i++) o[p[i]] = i; return o; };
log('inv(cubejs R cp) = ' + inv(qr.cp).join(','));
log('inv(cubejs R ep) = ' + inv(qr.ep).join(','));
// 만약 kpuzzle 관습 B면, R 정의 permutation == inv(cubejs R perm) (순서 매핑이 identity인 경우)
log('kpuzzle R CP == inv(cubejs cp)? ' + (kpR.CORNER.permutation.join(',') === inv(qr.cp).join(',')));
log('kpuzzle R EP == inv(cubejs ep)? ' + (kpR.EDGE.permutation.join(',') === inv(qr.ep).join(',')));

// (2) KPuzzle 객체로 R 적용 후 state와 cubejs cubie 비교
const p = new KPuzzle(def);
p.applyMove('R');
log('KPuzzle after R state.CORNER.permutation=' + p.state.CORNER.permutation.join(',') +
    ' orientation=' + p.state.CORNER.orientation.join(','));
log('KPuzzle after R state.EDGE.permutation=' + p.state.EDGE.permutation.join(',') +
    ' orientation=' + p.state.EDGE.orientation.join(','));

// (3) 정준 파이프라인: facelet → cubejs cubie → KPuzzle state (stateOf) → min2phase
//     단, 정향 규칙까지 맞춰야 함. 정향도 관습 A/B 두 가지로 시험.
const CONJ = {
  EDGE: { permutation: [1, 0, 3, 2, 5, 4, 7, 6, 8, 9, 11, 10], orientation: new Array(12).fill(0) },
  CORNER: { permutation: [0, 3, 2, 1, 4, 5, 6, 7], orientation: new Array(8).fill(0) },
  CENTER: { permutation: [0, 1, 2, 3, 4, 5], orientation: new Array(6).fill(0) },
};
const stateVariants = (q) => ([
  ['A', { EDGE: { permutation: q.ep.slice(), orientation: q.eo.slice() },
           CORNER: { permutation: q.cp.slice(), orientation: q.co.slice() },
           CENTER: { permutation: q.center.slice(), orientation: new Array(6).fill(0) } }],
  ['B', { EDGE: { permutation: inv(q.ep), orientation: q.eo.slice() },
           CORNER: { permutation: inv(q.cp), orientation: q.co.slice() },
           CENTER: { permutation: inv(q.center), orientation: new Array(6).fill(0) } }],
]);

const solveVia = (state, conjugate) => {
  const m2 = conjugate
    ? Combine(def, Combine(def, CONJ, Invert(def, state)), CONJ)
    : state;
  const seq = M.solve(m2);
  return String(algToString(seq)).trim();
};

for (const [name, conjugate] of [['CONJ', true], ['raw', false]]) {
  for (const [vname, mkState] of [['A', true], ['B', false]]) {
    let ok = 0, lens = [], firstErr = '';
    const faces = ['U', 'R', 'F', 'D', 'L', 'B'];
    const suffix = ['', "'", '2'];
    const t0 = Date.now();
    for (let i = 0; i < 50; i++) {
      const a = []; let last = '';
      for (let k = 0; k < 20; k++) {
        let f; do { f = faces[Math.floor(Math.random() * 6)]; } while (f === last);
        last = f; a.push(f + suffix[Math.floor(Math.random() * 3)]);
      }
      const q = new Cube(); q.move(a.join(' '));
      const st = stateVariants(q)[vname === 'A' ? 0 : 1][1];
      let sol = '';
      try { sol = solveVia(st, conjugate); } catch (e) { if (!firstErr) firstErr = e.message.split('\n')[0]; continue; }
      const tk = sol.split(/\s+/).filter(Boolean);
      lens.push(tk.length);
      const v = new Cube(); v.move(tk.join(' '));
      if (v.isSolved()) ok++;
    }
    log('min2phase stateVariant=' + vname + ' ' + name + ': solved ' + ok + '/50 avgLen=' +
      (lens.reduce((x, y) => x + y, 0) / Math.max(1, lens.length)).toFixed(1) + ' ms=' + (Date.now() - t0) +
      (firstErr ? ' firstErr=' + firstErr : ''));
  }
}
log('DONE');
flush();
