// S2 어댑터 v7 — 조립식 정공법
//
// 이미 확보한 사실 (실측):
//   (a) facelet 54 -> cubie(cp,co,ep,eo) [Kociemba 표준 테이블] = 18/18 정확.
//   (b) min2phase(kpuzzle Transformation)는 정상 작동 (해 평균 20.4수).
//   (c) cubejs cubie를 kpuzzle Transformation에 그대로 넣으면 해가 엉뚱 (0/100).
//       → 두 인코딩의 "조각 순서표"가 다르다 (R 이동 permutation 실측 비교로 확인).
//   (d) kpuzzle R 정향 CO=[2,1,0,0,1,0,0,2] == cubejs R co=[2,0,0,1,1,0,0,2]는 순서표 차이.
//
// 방법: kpuzzle 조각 순서표(코너 8!, 모서리 12!)를 "표본 제약"으로 역산한다.
//   변환식 (관습 동일, pos←piece, 정향은 같은 인덱스에 대응):
//      kp.cp[bij[i]] === bij[my.cp[i]]        ∀ 표본
//      kp.co[bij[i]] === my.co[i] + delta(mod 3)
//      kp.ep[bij[i]] === bij[my.ep[i]]
//      kp.eo[bij[i]] === my.eo[i] + deltaE(mod 2)
//   표본: 18개 단일이동 + 3수 시퀀스 60종.
//   백트래킹으로 bij를 하나씩 확정 (k, deltaE 포함).
//   확보된 bij로 min2phase 해를 cubejs 좌표에 적용 → 100종 측정.
const P = 'C:/Users/PRINCESS-PC/Documents/piccube-solver/';
const fs = require('fs');
const L = [];
const flush = () => fs.writeFileSync(P + 'out_adapter7.txt', L.join('\n') + '\n', 'utf8');
const log = (s) => { L.push(s); flush(); };
log('START');

const Cube = require(P + 'node_modules/cubejs');
const { KPuzzle, Puzzles } = require(P + 'node_modules/kpuzzle');
const def = Puzzles['333'];

const MOVES = ['U', "U'", 'U2', 'R', "R'", 'R2', 'F', "F'", 'F2', 'D', "D'", 'D2', 'L', "L'", 'L2', 'B', "B'", 'B2'];
const pairs = [];
{
  const seqs = MOVES.map((m) => [m]);
  for (let i = 0; i < 80; i++) {
    const a = MOVES[Math.floor(Math.random() * 18)];
    const b = MOVES[Math.floor(Math.random() * 18)];
    const c = MOVES[Math.floor(Math.random() * 18)];
    seqs.push([a, b, c]);
  }
  for (const seq of seqs) {
    const q = new Cube(); q.move(seq.join(' '));
    const kp = new KPuzzle(def);
    for (const t of seq) kp.applyMove(t);
    pairs.push({
      my: { cp: q.cp.slice(), co: q.co.slice(), ep: q.ep.slice(), eo: q.eo.slice() },
      kp: { cp: kp.state.CORNER.permutation.slice(), co: kp.state.CORNER.orientation.slice(),
            ep: kp.state.EDGE.permutation.slice(), eo: kp.state.EDGE.orientation.slice() },
    });
  }
}
log('pairs=' + pairs.length);

// bij[i] = "내 조각 i" ↔ "kpuzzle 조각 bij[i]". 백트래킹 + 표본 제약.
function solveBij(n, getMy, getKp) {
  const used = new Array(n).fill(false);
  const bij = new Array(n).fill(-1);
  const results = [];
  const check = () => {
    for (const p of pairs) {
      const my = getMy(p), kp = getKp(p);
      for (let i = 0; i < n; i++) {
        if (bij[i] < 0) continue;
        if (kp[bij[i]] !== bij[my[i]]) return false;
      }
    }
    return true;
  };
  const rec = (i) => {
    if (results.length >= 2) return;
    if (i === n) { results.push(bij.slice()); return; }
    for (let v = 0; v < n; v++) {
      if (used[v]) continue;
      bij[i] = v; used[v] = true;
      if (check()) rec(i + 1);
      bij[i] = -1; used[v] = false;
    }
  };
  rec(0);
  return results;
}

const bijCList = solveBij(8, (p) => p.my.cp, (p) => p.kp.cp);
log('corner bij candidates=' + bijCList.length + (bijCList.length ? ' first=' + bijCList[0].join(',') : ''));
const bijEList = solveBij(12, (p) => p.my.ep, (p) => p.kp.ep);
log('edge bij candidates=' + bijEList.length + (bijEList.length ? ' first=' + bijEList[0].join(',') : ''));

// 정향 delta 결정
if (bijCList.length && bijEList.length) {
  const bijC = bijCList[0], bijE = bijEList[0];
  const deltasC = new Set([0, 1, 2]);
  const deltasE = new Set([0, 1]);
  for (const p of pairs) {
    for (const d of [...deltasC]) {
      let ok = true;
      for (let i = 0; i < 8; i++) if (p.kp.co[bijC[i]] !== (p.my.co[i] + d) % 3) { ok = false; break; }
      if (!ok) deltasC.delete(d);
    }
    for (const d of [...deltasE]) {
      let ok = true;
      for (let i = 0; i < 12; i++) if (p.kp.eo[bijE[i]] !== (p.my.eo[i] + d) % 2) { ok = false; break; }
      if (!ok) deltasE.delete(d);
    }
  }
  log('corner deltas surviving=' + [...deltasC].join(',') + ' edge deltas=' + [...deltasE].join(','));

  if (deltasC.size && deltasE.size) {
    const dC = [...deltasC][0], dE = [...deltasE][0];
    const M = require(P + 'node_modules/min2phase');
    M.initialize();
    const { Combine, Invert } = require(P + 'node_modules/kpuzzle');
    let algToString = (s) => JSON.stringify(s);
    try { algToString = require(P + 'node_modules/alg').algToString; } catch (e) {}
    const tP = (p, bij) => { const o = new Array(p.length); for (let i = 0; i < p.length; i++) o[bij[i]] = bij[p[i]]; return o; };
    const tO = (o, bij, d, mod) => { const r = new Array(o.length); for (let i = 0; i < o.length; i++) r[bij[i]] = (o[i] + d) % mod; return r; };
    const CONJ = {
      EDGE: { permutation: [1, 0, 3, 2, 5, 4, 7, 6, 8, 9, 11, 10], orientation: new Array(12).fill(0) },
      CORNER: { permutation: [0, 3, 2, 1, 4, 5, 6, 7], orientation: new Array(8).fill(0) },
      CENTER: { permutation: [0, 1, 2, 3, 4, 5], orientation: new Array(6).fill(0) },
    };

    for (const conjugate of [false, true]) {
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
          EDGE: { permutation: tP(q.ep, bijE), orientation: tO(q.eo, bijE, dE, 2) },
          CORNER: { permutation: tP(q.cp, bijC), orientation: tO(q.co, bijC, dC, 3) },
          CENTER: { permutation: q.center.slice(), orientation: new Array(6).fill(0) },
        };
        const st = conjugate ? Combine(def, Combine(def, CONJ, Invert(def, state)), CONJ) : state;
        let sol = '';
        try { sol = String(algToString(M.solve(st))).trim(); } catch (e) { if (!firstErr) firstErr = e.message.split('\n')[0]; continue; }
        const tk = sol.split(/\s+/).filter(Boolean);
        lens.push(tk.length);
        const v = new Cube(); v.move(tk.join(' '));
        if (v.isSolved()) ok++;
        else if (!firstBad) firstBad = 'alg=' + a.join(' ') + ' sol=' + sol.slice(0, 40);
      }
      log('min2phase(v7 bij, conjugate=' + conjugate + '): solved ' + ok + '/100 avgLen=' +
        (lens.reduce((x, y) => x + y, 0) / Math.max(1, lens.length)).toFixed(1) + ' ms=' + (Date.now() - t0) +
        (firstErr ? ' firstErr=' + firstErr : '') + (firstBad ? ' firstBad=' + firstBad : ''));
    }
  }
}
log('DONE');
flush();
