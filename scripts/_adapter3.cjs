// S2 어댑터 v4 — 순서 표 추측 금지, 데이터로 bijection 유도
//
// 근거 (실측):
//   cubejs U: cp=[3,0,1,2,4,5,6,7] co=[0..]  (순서: URF UFL ULB UBR DFR DLF DBL DRB)
//   kpuzzle U: CP=[1,2,3,0,4,5,6,7]
//   cubejs R: cp=[4,1,2,0,7,5,6,3] co=[2,0,0,1,1,0,0,2]
//   kpuzzle R: CP=[4,0,2,3,7,5,6,1] CO=[2,1,0,0,1,0,0,2]
//   → U는 "순환 1칸 차이"이고, co는 kpuzzle이 추가 1씩 더함(코너 정향 인코딩 차이).
//
// 방법: kpuzzle의 이동 18종 permutation을 그대로 "기준 군"으로 쓰고,
//   내 엔진(=cubejs)의 이동 18종과 같은 추대(conjugacy)인 bijection φ를
//   18개 이동 전체에 대한 방정식
//       φ ∘ cubejsMove ∘ φ⁻¹ = kpuzzleMove   (permutation과 orientation 포함)
//   를 만족하는 φ로 정의한다. φ는 U,R,F,D,L,B 6개 이동의 permutation으로 결정되며
//   24개 큐브 방향(회전) 후보 중 하나다 (순서 표 = 큐브 방향 재지정).
//   즉 φ 후보 24개 = 24가지 큐브 방향. 24개 전수 대조로 정답을 지목한다.
//
// 구현: 큐브 방향 g (면 재지정 bijection)마다
//   "cubejs 이동 X cubie를 방향 g로 재지정한 것이 kpuzzle 이동 X cubie와 같은가"
//   대조. 18개 전부 일치하면 그 g가 어댑터 정본.
const P = 'C:/Users/PRINCESS-PC/Documents/piccube-solver/';
const fs = require('fs');
const L = [];
const flush = () => fs.writeFileSync(P + 'out_adapter3.txt', L.join('\n') + '\n', 'utf8');
const log = (s) => { L.push(s); flush(); };
log('START');

const Cube = require(P + 'node_modules/cubejs');
const { KPuzzle, Puzzles } = require(P + 'node_modules/kpuzzle');
const def = Puzzles['333'];

// kpuzzle 이동 cubie (순수 정의)
const kpCubie = (t) => {
  const kp = new KPuzzle(def);
  kp.applyMove(t);
  return { cp: kp.state.CORNER.permutation.slice(), co: kp.state.CORNER.orientation.slice(),
           ep: kp.state.EDGE.permutation.slice(), eo: kp.state.EDGE.orientation.slice() };
};
const myCubie = (t) => {
  const q = new Cube();
  q.move(t);
  return { cp: q.cp.slice(), co: q.co.slice(), ep: q.ep.slice(), eo: q.eo.slice() };
};

// 큐브 방향 24종 = 면 재지정. facelet permutation을 만드는 정의를 cubejs x,y,z로 만든다.
// 각 방향 g는 "내 cubie 인덱스 i → kpuzzle cubie 인덱스 φ(i)" bijection.
// 코너/모서리 인덱스는 "조각 이름"으로 재지정되므로, 방향 g를 조각 이름 재지정으로 표현한다.
//
// 조각 이름 재지정(24종) 생성: 면 이름 순열 중 큐브 회전인 것만.
// 표준 24방향: (U면 선택 6) × (그 면의 4회전).
const FACE_NAMES = ['U', 'R', 'F', 'D', 'L', 'B'];
// 물리 좌표: U=(0,1,0) R=(1,0,0) F=(0,0,1) D=(0,-1,0) L=(-1,0,0) B=(0,0,-1)
const VEC = { U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1], D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1] };
const rotX = (v) => [v[0], -v[2], v[1]];   // x축 90
const rotY = (v) => [v[2], v[1], -v[0]];   // y축 90
const rotZ = (v) => [-v[1], v[0], v[2]];   // z축 90
const vecKey = (v) => v.join(',');
const NAME_OF = {};
for (const k of Object.keys(VEC)) NAME_OF[vecKey(VEC[k])] = k;

const dirs = [];
const bases = [
  (v) => v,                                   // identity
  rotX, rotX2 = (v) => rotX(rotX(v)), rotX3 = (v) => rotX(rotX(rotX(v))),
  rotY, (v) => rotY(rotY(v)), (v) => rotY(rotY(rotY(v))),
  rotZ, (v) => rotZ(rotZ(v)), (v) => rotZ(rotZ(rotZ(v))),
];
// 24 = {x,y,z 축 회전} × {4회전} : 모든 회전 조합 생성 (우측나사 표준 24)
const applyR = (v, ops) => ops.reduce((a, f) => f(a), v);
const combos = [];
for (const a of [[], ['x'], ['x', 'x'], ['x', 'x', 'x']]) {
  for (const b of [[], ['y'], ['y', 'y'], ['y', 'y', 'y']]) {
    for (const c of [[], ['z'], ['z', 'z'], ['z', 'z', 'z']]) {
      combos.push(a.concat(b, c));
    }
  }
}
const ROTF = { x: rotX, y: rotY, z: rotZ };
const uniq = new Map();
for (const ops of combos) {
  const mapFace = {};
  for (const f of FACE_NAMES) mapFace[f] = NAME_OF[vecKey(applyR(VEC[f], ops.map((o) => ROTF[o])))];
  const key = FACE_NAMES.map((f) => mapFace[f]).join('');
  if (!uniq.has(key)) uniq.set(key, mapFace);
}
log('rotation face maps generated = ' + uniq.size);
void bases;

// 조각 이름 재지정 함수: 조각 이름 ABC → 재지정된 이름 (각 면 문자를 mapFace로)
const relabel = (name, mapFace) => name.split('').map((c) => mapFace[c]).join('');

// 내 조각 이름 → kpuzzle 조각 이름 재지정 φ
const MY_CORNER = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const MY_EDGE = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];
// kpuzzle 조각 이름 (인덱스 순서)은 미지의 추측 없이:
// "재지정된 내 조각"이 kpuzzle 이동 permutation의 추대인지로 판정한다.
// 즉 φ(C_i) = "재지정 조각의 kpuzzle 인덱스"를 kpuzzle 조각 인덱스 순서 표 없이
// 결정하는 건 불가능하므로, kpuzzle 조각 순서 표 24종을 "재지정된 내 순서"로 생성해 시험.
// kpuzzle 조각 순서 = [재지정된 MY_CORNER 순서] (24종)
let best = null;
for (const [key, mapFace] of uniq) {
  const cornerNames = MY_CORNER.map((n) => relabel(n, mapFace));
  const edgeNames = MY_EDGE.map((n) => relabel(n, mapFace));
  // 내 cubie → kpuzzle cubie bijection (조각 이름 기준, 물리 순서는 내 기준 유지)
  const bijC = cornerNames.map((n) => MY_CORNER.indexOf(n));
  const bijE = edgeNames.map((n) => MY_EDGE.indexOf(n));
  // permutation 변환 (pos←piece 관습 유지, 관습 차이도 2종 시험)
  const transforms = {
    A: (p) => { const o = new Array(p.length); for (let i = 0; i < p.length; i++) o[i] = bijC[p[i]]; return o; },
  };
  void transforms;
  // 관습 A (pos←piece): pos j의 조각 = bijInv[ mypos[i]의 조각 ]...
  // 단순화: "내 조각 i" ↔ "kpuzzle 조각 bij[i]". 내 상태 permutation p(pos←piece)를
  // kpuzzle permutation q(관습 동일)로: q[bij[i]] = bij[p[i]].
  const tP = (p, bij) => { const o = new Array(p.length); for (let i = 0; i < p.length; i++) o[bij[i]] = bij[p[i]]; return o; };
  const tO = (o, bij) => { const r = new Array(o.length); for (let i = 0; i < o.length; i++) r[bij[i]] = o[i]; return r; };

  let ok = 0, bad = [];
  for (const t of ['U', "U'", 'U2', 'R', "R'", 'R2', 'F', "F'", 'F2', 'D', "D'", 'D2', 'L', "L'", 'L2', 'B', "B'", 'B2']) {
    const mine = myCubie(t), kp = kpCubie(t);
    const c = tP(mine.cp, bijC), co = tO(mine.co, bijC);
    const e = tP(mine.ep, bijE), eo = tO(mine.eo, bijE);
    if (c.join(',') === kp.cp.join(',') && co.join(',') === kp.co.join(',') &&
        e.join(',') === kp.ep.join(',') && eo.join(',') === kp.eo.join(',')) ok++;
    else if (bad.length < 1) bad.push(t + ' -> cp=' + c.join(',') + ' vs ' + kp.cp.join(',') +
      ' co=' + co.join(',') + ' vs ' + kp.co.join(',') + ' ep=' + e.join(',') + ' vs ' + kp.ep.join(',') +
      ' eo=' + eo.join(',') + ' vs ' + kp.eo.join(','));
  }
  log('dir ' + key + ' bijC=' + bijC.join(',') + ' bijE=' + bijE.join(',') + ' -> ' + ok + '/18');
  if (bad.length) log('   ' + bad[0]);
  if (ok === 18 && !best) best = { key, bijC, bijE };
}
log('BEST=' + JSON.stringify(best));

// 정합: best로 20수 100종
if (best) {
  const M = require(P + 'node_modules/min2phase');
  M.initialize();
  const { Combine, Invert } = require(P + 'node_modules/kpuzzle');
  let algToString = (s) => JSON.stringify(s);
  try { algToString = require(P + 'node_modules/alg').algToString; } catch (e) {}
  const CONJ = {
    EDGE: { permutation: [1, 0, 3, 2, 5, 4, 7, 6, 8, 9, 11, 10], orientation: new Array(12).fill(0) },
    CORNER: { permutation: [0, 3, 2, 1, 4, 5, 6, 7], orientation: new Array(8).fill(0) },
    CENTER: { permutation: [0, 1, 2, 3, 4, 5], orientation: new Array(6).fill(0) },
  };
  const { bijC, bijE } = best;
  const tP = (p, bij) => { const o = new Array(p.length); for (let i = 0; i < p.length; i++) o[bij[i]] = bij[p[i]]; return o; };
  const tO = (o, bij) => { const r = new Array(o.length); for (let i = 0; i < o.length; i++) r[bij[i]] = o[i]; return r; };

  for (const conjugate of [true, false]) {
    let ok = 0; const lens = []; let firstErr = '', firstBad = '';
    const faces = ['U', 'R', 'F', 'D', 'L', 'B'];
    const suffix = ['', "'", '2'];
    const t0 = Date.now();
    for (let i = 0; i < 100; i++) {
      const a = []; let last = '';
      for (let k = 0; k < 20; k++) {
        let f; do { f = faces[Math.floor(Math.random() * 6)]; } while (f === last);
        last = f; a.push(f + suffix[Math.floor(Math.random() * 3)]);
      }
      const q = new Cube(); q.move(a.join(' '));
      const state = {
        EDGE: { permutation: tP(q.ep, bijE), orientation: tO(q.eo, bijE) },
        CORNER: { permutation: tP(q.cp, bijC), orientation: tO(q.co, bijC) },
        CENTER: { permutation: q.center.slice(), orientation: new Array(6).fill(0) },
      };
      const st = conjugate ? Combine(def, Combine(def, CONJ, Invert(def, state)), CONJ) : state;
      let sol = '';
      try { sol = String(algToString(M.solve(st))).trim(); } catch (e) { if (!firstErr) firstErr = e.message.split('\n')[0]; continue; }
      const tk = sol.split(/\s+/).filter(Boolean);
      lens.push(tk.length);
      const v = new Cube(); v.move(tk.join(' '));
      if (v.isSolved()) ok++;
      else if (!firstBad) firstBad = 'sol=' + sol.slice(0, 40);
    }
    log('min2phase via best bijection conjugate=' + conjugate + ': solved ' + ok + '/100 avgLen=' +
      (lens.reduce((x, y) => x + y, 0) / Math.max(1, lens.length)).toFixed(1) + ' ms=' + (Date.now() - t0) +
      (firstErr ? ' firstErr=' + firstErr : '') + (firstBad ? ' firstBad=' + firstBad : ''));
  }
}
log('DONE');
flush();
