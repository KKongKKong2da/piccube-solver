// Kociemba 표준 facelet 54 → cubie(cp,co,ep,eo) 변환 규명.
// facelet 순서: 0..8 U, 9..17 R, 18..26 F, 27..35 D, 36..44 L, 45..53 B
// (cubejs asString과 동일: centerFacelet 4,13,22,31,40,49 = 각 면 중앙)
// Kociemba 공식 테이블 (KociembaTwoPhase Init에서):
//   cornerFacelet = URF(8,9,20) UFL(6,18,38) ULB(0,36,47) UBR(2,45,11)
//                   DFR(29,26,15) DLF(27,44,24) DBL(33,53,42) DRB(35,17,51)
//   edgeFacelet   = UR(5,10) UF(7,19) UL(3,37) UB(1,46)
//                   DR(32,16) DF(28,25) DL(30,43) DB(34,52)
//                   FR(23,12) FL(21,41) BR(50,39) BL(48,14)
//   centerFacelet = 4,13,22,31,40,49
// 이는 cubejs lib/cube.js의 cornerFacelet/edgeFacelet/centerFacelet과 동일 값.
const P = 'C:/Users/PRINCESS-PC/Documents/piccube-solver/';
const fs = require('fs');
const L = [];
const flush = () => fs.writeFileSync(P + 'out_adapter.txt', L.join('\n') + '\n', 'utf8');
const log = (s) => { L.push(s); flush(); };
log('START');

const Cube = require(P + 'node_modules/cubejs');
const M = require(P + 'node_modules/min2phase');
M.initialize();
log('min2phase initialized');

const cornerFacelet = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
];
const edgeFacelet = [
  [5, 10], [7, 19], [3, 37], [1, 46],
  [32, 16], [28, 25], [30, 43], [34, 52],
  [23, 12], [21, 41], [50, 39], [48, 14],
];
const centerFacelet = [4, 13, 22, 31, 40, 49];

// 모서리 색: 모서리 i의 세 색 순서 (Kociemba) = "U R F" 순
const cornerColor = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const edgeColor = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];
const centerColor = ['U', 'R', 'F', 'D', 'L', 'B'];

// facelet 색 문자열(54) → cubie
function faceletToCubie(facelet) {
  const center = new Array(6);
  for (let i = 0; i < 6; i++) {
    const c = facelet[centerFacelet[i]];
    center[i] = centerColor.indexOf(c);
    if (center[i] < 0) throw new Error('bad center color ' + c);
  }
  const cp = new Array(8).fill(-1), co = new Array(8).fill(0);
  for (let i = 0; i < 8; i++) {
    for (let ori = 0; ori < 3; ori++) {
      const c0 = facelet[cornerFacelet[i][ori]];
      if (c0 === 'U' || c0 === 'D') {
        const c1 = facelet[cornerFacelet[i][(ori + 1) % 3]];
        const c2 = facelet[cornerFacelet[i][(ori + 2) % 3]];
        for (let j = 0; j < 8; j++) {
          if (c1 === cornerColor[j][1] && c2 === cornerColor[j][2]) {
            cp[i] = j; co[i] = ori % 3;
          }
        }
        break;
      }
    }
  }
  const ep = new Array(12).fill(-1), eo = new Array(12).fill(0);
  for (let i = 0; i < 12; i++) {
    const a = facelet[edgeFacelet[i][0]], b = facelet[edgeFacelet[i][1]];
    for (let j = 0; j < 12; j++) {
      if (a === edgeColor[j][0] && b === edgeColor[j][1]) { ep[i] = j; eo[i] = 0; break; }
      if (a === edgeColor[j][1] && b === edgeColor[j][0]) { ep[i] = j; eo[i] = 1; break; }
    }
  }
  if (cp.some((v) => v < 0) || ep.some((v) => v < 0)) throw new Error('facelet not decodable');
  return { center, cp, co, ep, eo };
}

// 검증 1: 이동 18종 각각에 대해 faceletToCubie(asString()) == cubejs 큐브 내부 상태
let mism = 0;
for (const f of ['U', 'R', 'F', 'D', 'L', 'B']) {
  for (const t of [f, f + "'", f + '2']) {
    const q = new Cube();
    q.move(t);
    const cub = faceletToCubie(q.asString());
    if (cub.cp.join(',') !== q.cp.join(',') || cub.co.join(',') !== q.co.join(',')) { mism++; log('MISMATCH corner ' + t); }
    if (cub.ep.join(',') !== q.ep.join(',') || cub.eo.join(',') !== q.eo.join(',')) { mism++; log('MISMATCH edge ' + t); }
    if (cub.center.join(',') !== q.center.join(',')) { mism++; log('MISMATCH center ' + t); }
  }
}
log('faceletToCubie vs cubejs internal over 18 moves: mismatches=' + mism + '/18');

// 검증 2: min2phase 하수준 solve가 이 cubie를 받아 해를 내는가
//  min2phase.solve(state)는 kpuzzle Transformation을 받으므로,
//  reidToMin2Phase conjugate를 재현해 직접 호출 가능한지 확인.
let kp;
try { kp = require(P + 'node_modules/kpuzzle'); log('kpuzzle available'); } catch (e) { log('kpuzzle missing: ' + e.message.split('\n')[0]); }

if (kp) {
  const { Puzzles, Combine, Invert } = kp;
  const def = Puzzles['333'];
  const CONJ = {
    EDGE: { permutation: [1, 0, 3, 2, 5, 4, 7, 6, 8, 9, 11, 10], orientation: new Array(12).fill(0) },
    CORNER: { permutation: [0, 3, 2, 1, 4, 5, 6, 7], orientation: new Array(8).fill(0) },
    CENTER: { permutation: [0, 1, 2, 3, 4, 5], orientation: new Array(6).fill(0) },
  };
  const stateFromCubie = (cub) => ({
    EDGE: { permutation: cub.ep.slice(), orientation: cub.eo.slice() },
    CORNER: { permutation: cub.cp.slice(), orientation: cub.co.slice() },
    CENTER: { permutation: cub.center.slice(), orientation: new Array(6).fill(0) },
  });
  const toMin2 = (state) => Combine(def, Combine(def, CONJ, Invert(def, state)), CONJ);

  // 1수 케이스
  for (const t of ['R', "U'", 'F2', 'R U R2 F L2 B2']) {
    const q = new Cube();
    q.move(t);
    const cub = faceletToCubie(q.asString());
    const m2 = toMin2(stateFromCubie(cub));
    const sol = M.solve(m2);
    // alg → 문자열
    let algStr = JSON.stringify(sol).slice(0, 50);
    try { algStr = require(P + 'node_modules/alg').algToString(sol); } catch (e) { /* keep json */ }
    const v = new Cube();
    v.move(String(algStr).trim());
    log('1수 ' + t.padEnd(16) + ' sol=' + JSON.stringify(String(algStr).slice(0, 40)) + ' solved=' + v.isSolved());
  }

  // 100종
  let ok = 0; const lens = []; let firstErr = '';
  const faces = ['U', 'R', 'F', 'D', 'L', 'B'];
  const suffix = ['', "'", '2'];
  const t0 = Date.now();
  for (let i = 0; i < 100; i++) {
    const a = []; let last = '';
    for (let k = 0; k < 20; k++) {
      let f; do { f = faces[Math.floor(Math.random() * 6)]; } while (f === last);
      last = f; a.push(f + suffix[Math.floor(Math.random() * 3)]);
    }
    const q = new Cube();
    q.move(a.join(' '));
    let algStr = '';
    try {
      const cub = faceletToCubie(q.asString());
      const m2 = toMin2(stateFromCubie(cub));
      const sol = M.solve(m2);
      algStr = require(P + 'node_modules/alg').algToString(sol);
    } catch (e) { if (!firstErr) firstErr = e.message.split('\n')[0]; continue; }
    const tk = String(algStr).trim().split(/\s+/).filter(Boolean);
    lens.push(tk.length);
    const v = new Cube();
    v.move(tk.join(' '));
    if (v.isSolved()) ok++;
  }
  log('ADAPTER facelet->min2phase: solved ' + ok + '/100 avgLen=' +
    (lens.reduce((x, y) => x + y, 0) / Math.max(1, lens.length)).toFixed(1) +
    ' maxLen=' + (lens.length ? Math.max(...lens) : 0) + ' ms=' + (Date.now() - t0));
  if (firstErr) log('firstErr: ' + firstErr);
}
log('DONE');
flush();
