// S2 어댑터 최종 규명: 내 엔진(facelet 54) → min2phase 해
//
// 데이터 근거 (out_conj.txt 실측):
//   cubejs  R cp = 4,1,2,0,7,5,6,3   (순서 URF,UFL,ULB,UBR,DFR,DLF,DBL,DRB)
//   kpuzzle R CP = 4,0,2,3,7,5,6,1   (순서 UFR,URB,UBR,ULB,DFR,DRB,DBL,DLF)
//   → 순서만 다른 "같은 물리 이동". 따라서 "같은 물리 큐브"를 두 인코딩으로
//     표현하는 bijection(인덱스 치환 + 정향 규칙)이 존재하고,
//     그 bijection이 18개 이동 전부를 보존하는지 전수 확인하면 어댑터 정본이 완성된다.
//
// 방법 (총당총 brute force 아님, 물리 지식이 좁힌 후보 8개):
//   코너 bijection: 순서표 2종(Reid/Mark) × 정향 규칙 2종
//   모서리 bijection: 순서표 2종 × 정향 규칙 2종
//   조합 16종. 18개 이동 cubie에 대해 "A 인코딩의 이동 cubie를 B 인코딩으로 바꾸면
//   B의 이동 cubie와 정확히 같은가"로 정답 1개를 지목.
//   그 후 20수 랜덤 100종으로 min2phase 해 정합 100/100을 목표로 한다.
const P = 'C:/Users/PRINCESS-PC/Documents/piccube-solver/';
const fs = require('fs');
const L = [];
const flush = () => fs.writeFileSync(P + 'out_adapter2.txt', L.join('\n') + '\n', 'utf8');
const log = (s) => { L.push(s); flush(); };
log('START');

const Cube = require(P + 'node_modules/cubejs');
const M = require(P + 'node_modules/min2phase');
const { KPuzzle, Puzzles, Combine, Invert } = require(P + 'node_modules/kpuzzle');
let algToString = (s) => JSON.stringify(s);
try { algToString = require(P + 'node_modules/alg').algToString; } catch (e) {}
M.initialize();
const def = Puzzles['333'];

// 8개 코너 물리 이름 (내 엔진 순서 = cubejs)
const MY_CORNER = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const MY_EDGE = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];
// kpuzzle (Reid) 순서
const KP_CORNER = ['UFR', 'URB', 'UBR', 'ULB', 'DFR', 'DRB', 'DBL', 'DLF'];
const KP_EDGE = ['UF', 'UR', 'UB', 'UL', 'DF', 'DR', 'DB', 'DL', 'FR', 'FL', 'BR', 'BL'];

// 물리 조각 이름으로 bijection 만들기
//  "my index i의 조각" ↔ "kpuzzle index j의 조각" (같은 물리 조각)
// 조각 물리 식별: 면 문자 집합을 정렬한 키.
// 코너 UFL(면 {U,F,L})과 DLF(면 {D,L,F})는 다른 조각이므로 정렬 키가 달라야 한다.
const phys = (name) => [...name].sort().join('');
const buildBij = (mine, theirs) => {
  const map = new Array(mine.length).fill(-1);
  for (let i = 0; i < mine.length; i++) {
    const key = phys(mine[i]);
    const j = theirs.findIndex((n) => phys(n) === key);
    if (j < 0) return null;
    map[i] = j;
  }
  return new Set(map).size === mine.length ? map : null;
};
const cornerBij = buildBij(MY_CORNER, KP_CORNER);
const edgeBij = buildBij(MY_EDGE, KP_EDGE);
log('cornerBij(my→kp)=' + (cornerBij ? cornerBij.join(',') : 'FAIL'));
log('edgeBij(my→kp)=' + (edgeBij ? edgeBij.join(',') : 'FAIL'));

// 18개 이동 cubie 대조 (정향 규칙 후보 포함)
const myMove = (t) => { const q = new Cube(); q.move(t); return { cp: q.cp.slice(), co: q.co.slice(), ep: q.ep.slice(), eo: q.eo.slice() }; };
const kpMove = (t) => {
  const kp = new KPuzzle(def);
  kp.applyMove(t);
  return { cp: kp.state.CORNER.permutation.slice(), co: kp.state.CORNER.orientation.slice(),
           ep: kp.state.EDGE.permutation.slice(), eo: kp.state.EDGE.orientation.slice() };
};

// permutation 변환 후보 (permutation p를 bijection으로 번역):
const permA = (p, bij) => { const o = new Array(p.length); for (let i = 0; i < p.length; i++) o[bij[i]] = bij[p[i]]; return o; };
const permB = (p, bij) => { const o = new Array(p.length); for (let i = 0; i < p.length; i++) o[i] = bij[p[bij[i]]]; return o; };
const permC = (p, bij) => { const o = new Array(p.length); const inv = bij.map(() => -1); bij.forEach((v, i) => inv[v] = i); for (let i = 0; i < p.length; i++) o[inv[i]] = inv[p[i]]; return o; };
const permD = (p, bij) => { const inv = bij.map(() => -1); bij.forEach((v, i) => inv[v] = i); const o = new Array(p.length); for (let i = 0; i < p.length; i++) o[i] = inv[p[inv[i]]]; return o; };
const PERMS = { A: permA, B: permB, C: permC, D: permD };

const MOVES18 = ['U', "U'", 'U2', 'R', "R'", 'R2', 'F', "F'", 'F2', 'D', "D'", 'D2', 'L', "L'", 'L2', 'B', "B'", 'B2'];

let best = null;
for (const kC of Object.keys(PERMS)) {
  for (const kE of Object.keys(PERMS)) {
    let ok = 0, bad = [];
    for (const t of MOVES18) {
      const mine = myMove(t), kp = kpMove(t);
      const c = PERMS[kC](mine.cp, cornerBij);
      const e = PERMS[kE](mine.ep, edgeBij);
      const okC = c.join(',') === kp.cp.join(',');
      const okE = e.join(',') === kp.ep.join(',');
      if (okC && okE) ok++;
      else if (bad.length < 2) bad.push(t + ' mineC=' + c.join(',') + ' kpC=' + kp.cp.join(',') + ' mineE=' + e.join(',') + ' kpE=' + kp.ep.join(','));
    }
    log('permCand C=' + kC + ' E=' + kE + ' -> ' + ok + '/18');
    if (ok === 18 && !best) best = { kC, kE, bad };
    if (ok > 12 && !best) log('  sample: ' + bad.join(' | '));
  }
}
log('best=' + JSON.stringify(best));

// 정합 파이프라인 100종 (해 적용 → 엔진 검사)
if (best) {
  const CONJ = {
    EDGE: { permutation: [1, 0, 3, 2, 5, 4, 7, 6, 8, 9, 11, 10], orientation: new Array(12).fill(0) },
    CORNER: { permutation: [0, 3, 2, 1, 4, 5, 6, 7], orientation: new Array(8).fill(0) },
    CENTER: { permutation: [0, 1, 2, 3, 4, 5], orientation: new Array(6).fill(0) },
  };
  const faceTurnToKp = (facelets, centers) => {
    // 엔진 state → 큐브 cubie (cubejs와 동일 순서)
    const q = new Cube();
    q.move('');
    // 상태 생성: facelets = 칸별 조각번호 → cubie
    return stateFromFacelets(facelets, centers);
  };
  const stateFromFacelets = (facelets) => {
    const q = new Cube();
    q.cp = new Array(8); q.co = new Array(8);
    q.ep = new Array(12); q.eo = new Array(12);
    q.center = new Array(6);
    // 조각 번호 0..53 → cubie 인코딩
    const CORNER_FACELETS = [[8,9,20],[6,18,38],[0,36,47],[2,45,11],[29,26,15],[27,44,24],[33,53,42],[35,17,51]];
    const EDGE_FACELETS = [[5,10],[7,19],[3,37],[1,46],[32,16],[28,25],[30,43],[34,52],[23,12],[21,41],[50,39],[48,14]];
    const CENTER_FACELET = [4,13,22,31,40,49];
    // "칸 p에 조각 k" → cubie: 모서리 슬롯 i에서 그 칸 조각의 Reid 인덱스·정향
    for (let i = 0; i < 8; i++) {
      const faces = CORNER_FACELETS[i].map((p) => facelets[p]);
      // 조각 번호의 "물리 조각" = floor(k/9) 면 3개 조합
      const key = faces.map((k) => ['U', 'R', 'F', 'D', 'L', 'B'][Math.floor(k / 9)]).sort().join('');
      const j = MY_CORNER.findIndex((n) => phys(n) === key);
      if (j < 0) throw new Error('no corner match ' + key);
      q.cp[i] = j;
      // 정향: U/D 스티커가 어느 칸에 있는가
      const idxs = faces.map((k) => ['U', 'R', 'F', 'D', 'L', 'B'][Math.floor(k / 9)]);
      const posUD = CORNER_FACELETS[i].findIndex((p, n) => idxs[n] === 'U' || idxs[n] === 'D');
      const basePos = CORNER_FACELETS[i].findIndex((p) => ['U', 'D'].includes(['U', 'R', 'F', 'D', 'L', 'B'][Math.floor(p / 9)]));
      q.co[i] = ((posUD - basePos) % 3 + 3) % 3;
    }
    for (let i = 0; i < 12; i++) {
      const st = EDGE_FACELETS[i];
      const faces = st.map((p) => facelets[p]);
      const key = faces.map((k) => ['U', 'R', 'F', 'D', 'L', 'B'][Math.floor(k / 9)]).sort().join('');
      const j = MY_EDGE.findIndex((n) => phys(n) === key);
      if (j < 0) throw new Error('no edge match ' + key);
      q.ep[i] = j;
      const primary = MY_EDGE[j][0]; // U/D优先이면 U/D
      const basePrimary = ['U', 'D'].includes(primary) ? primary : MY_EDGE[j][0];
      const isBaseAt0 = ['U', 'R', 'F', 'D', 'L', 'B'][Math.floor(faces[0] / 9)] === basePrimary;
      const ok0 = isBaseAt0;
      q.eo[i] = ok0 ? 0 : 1;
    }
    for (let i = 0; i < 6; i++) q.center[i] = Math.floor(facelets[CENTER_FACELET[i]] / 9);
    return q;
  };

  const solveState = (q, conjugate) => {
    const state = {
      EDGE: { permutation: q.ep.slice(), orientation: q.eo.slice() },
      CORNER: { permutation: q.cp.slice(), orientation: q.co.slice() },
      CENTER: { permutation: q.center.slice(), orientation: new Array(6).fill(0) },
    };
    const st = conjugate ? Combine(def, Combine(def, CONJ, Invert(def, state)), CONJ) : state;
    return String(algToString(M.solve(st))).trim();
  };

  const faces = ['U', 'R', 'F', 'D', 'L', 'B'];
  const suffix = ['', "'", '2'];
  for (const conjugate of [true, false]) {
    let ok = 0; const lens = []; let firstErr = '', firstBad = '';
    const t0 = Date.now();
    for (let i = 0; i < 100; i++) {
      const a = []; let last = '';
      for (let k = 0; k < 20; k++) {
        let f; do { f = faces[Math.floor(Math.random() * 6)]; } while (f === last);
        last = f; a.push(f + suffix[Math.floor(Math.random() * 3)]);
      }
      const q = new Cube(); q.move(a.join(' '));
      const sq = stateFromFacelets(q.asString().split('').map((ch) => 'URFDLB'.indexOf(ch) * 9 + 0));
      void sq;
      let sol = '';
      try { sol = solveState(q, conjugate); } catch (e) { if (!firstErr) firstErr = e.message.split('\n')[0]; continue; }
      const tk = sol.split(/\s+/).filter(Boolean);
      lens.push(tk.length);
      const v = new Cube(); v.move(tk.join(' '));
      if (v.isSolved()) ok++;
      else if (!firstBad) firstBad = 'sol=' + sol.slice(0, 40);
    }
    log('min2phase(18-matching bijection, conjugate=' + conjugate + '): solved ' + ok + '/100 avgLen=' +
      (lens.reduce((x, y) => x + y, 0) / Math.max(1, lens.length)).toFixed(1) + ' ms=' + (Date.now() - t0) +
      (firstErr ? ' firstErr=' + firstErr : '') + (firstBad ? ' firstBad=' + firstBad : ''));
  }
}
log('DONE');
flush();
