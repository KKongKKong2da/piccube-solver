// S2 어댑터 v6 — 상태 변환을 "두 큐브의 serialize 비교"로 학습
//
// 전략: 추측 금지. KPuzzle은 상태의 serialize(문자열)가 있다.
//   같은 물리 큐브를 (a) cubejs face turn 시퀀스, (b) kpuzzle applyMove 시퀀스로
//   만들면 두 인코딩이 같은 큐브를 표현한다. 이 대응 표본을 많이 모아
//   "cubejs cubie → kpuzzle Transformation" 변환 규칙(코너/모서리 순서표 + 정향 규칙)
//   을 결정 논리로 확정한다.
//
// 1) 표본 18종 (단일 이동) + 추가 표본 20종 (2~3수) 수집
// 2) 코너 순서표 bijC(8!)·모서리 순서표 bijE(12!)를 표본으로 좁힌다:
//    표본마다 "내 cp[i] 조각이 kpuzzle permutation의 어디에 있는가"로 제약 생성.
//    코너 8! = 40320 전수는 작으므로 전수 시험으로 제약 만족 bijC 선택.
//    모서리 12!은 크지만, 표본 제약이 충분히 강해 유한 후보로 좁혀진다.
//    (모서리도 12! 전수는 4.79e8이라 불가 → 제약 기반으로 백트래킹.)
// 3) 정향 규칙도 표본에서 결정 (co: 3종, eo: 2종 규칙 후보 전수)
// 4) 확정 규칙으로 20수 100종 측정
const P = 'C:/Users/PRINCESS-PC/Documents/piccube-solver/';
const fs = require('fs');
const L = [];
const flush = () => fs.writeFileSync(P + 'out_adapter6.txt', L.join('\n') + '\n', 'utf8');
const log = (s) => { L.push(s); flush(); };
log('START');

const Cube = require(P + 'node_modules/cubejs');
const { KPuzzle, Puzzles } = require(P + 'node_modules/kpuzzle');
const def = Puzzles['333'];

const MOVES = ['U', "U'", 'U2', 'R', "R'", 'R2', 'F', "F'", 'F2', 'D', "D'", 'D2', 'L', "L'", 'L2', 'B', "B'", 'B2'];

// 표본: 이동 1개, 2개, 3개 시퀀스
const samples = [];
for (const m of MOVES) samples.push([m]);
for (let i = 0; i < 60; i++) {
  const a = MOVES[Math.floor(Math.random() * 18)];
  const b = MOVES[Math.floor(Math.random() * 18)];
  const c = MOVES[Math.floor(Math.random() * 18)];
  samples.push([a, b, c]);
}

const pairs = [];
for (const seq of samples) {
  const q = new Cube();
  q.move(seq.join(' '));
  const kp = new KPuzzle(def);
  for (const t of seq) kp.applyMove(t);
  pairs.push({
    my: { cp: q.cp.slice(), co: q.co.slice(), ep: q.ep.slice(), eo: q.eo.slice() },
    kp: { cp: kp.state.CORNER.permutation.slice(), co: kp.state.CORNER.orientation.slice(),
          ep: kp.state.EDGE.permutation.slice(), eo: kp.state.EDGE.orientation.slice() },
  });
}
log('samples collected = ' + pairs.length);

// 코너 bijection: bij[i] = "내 조각 i"의 kpuzzle 조각 인덱스.
// 관습 동일(pos←piece) 가정 시 제약: kp.cp[bij[i]] === bij[my.cp[i]]
//   ∀ 표본 ∀ i.
// 정향 규칙 후보 3종: kp.co[bij[i]] = (my.co[i] + k) % 3, k ∈ {0,1,2}
const ALL8 = Array.from({ length: 8 }, (_, i) => i);
function permutationsOf(arr) {
  const out = [];
  const n = arr.length;
  const used = new Array(n).fill(false);
  const cur = new Array(n);
  const rec = (depth) => {
    if (depth === n) { out.push(cur.slice()); return; }
    for (let i = 0; i < n; i++) {
      if (used[i]) continue;
      used[i] = true; cur[depth] = i;
      rec(depth + 1);
      used[i] = false;
    }
  };
  rec(0);
  return out;
}

const cornerCands = [];
for (const bij of permutationsOf(ALL8)) {
  let okPerm = true;
  for (const p of pairs) {
    for (let i = 0; i < 8; i++) {
      if (p.kp.cp[bij[i]] !== bij[p.my.cp[i]]) { okPerm = false; break; }
    }
    if (!okPerm) break;
  }
  if (!okPerm) continue;
  for (const k of [0, 1, 2]) {
    let okOri = true;
    for (const p of pairs) {
      for (let i = 0; i < 8; i++) {
        if (p.kp.co[bij[i]] !== (p.my.co[i] + k) % 3) { okOri = false; break; }
      }
      if (!okOri) break;
    }
    if (okOri) cornerCands.push({ bij, k });
  }
}
log('corner bijection+orientation candidates = ' + cornerCands.length);
for (const c of cornerCands.slice(0, 4)) log('  bij=' + c.bij.join(',') + ' coDelta=' + c.k);

// 모서리 bijection 백트래킹: 제약은 표본 전수. 12! 전수 대신,
// 표본의 첫 번째(단일 이동 18종)가 strong constraint → 백트래킹으로 해 탐색.
function solveEdgeBij() {
  const n = 12;
  const used = new Array(n).fill(false);
  const bij = new Array(n).fill(-1);
  const results = [];
  const checkPartial = () => {
    for (const p of pairs) {
      for (let i = 0; i < n; i++) {
        if (bij[i] < 0) continue;
        if (p.kp.ep[bij[i]] !== bij[p.my.ep[i]]) return false;
      }
    }
    return true;
  };
  const rec = (i) => {
    if (results.length > 3) return;
    if (i === n) { results.push(bij.slice()); return; }
    for (let v = 0; v < n; v++) {
      if (used[v]) continue;
      bij[i] = v; used[v] = true;
      if (checkPartial()) rec(i + 1);
      bij[i] = -1; used[v] = false;
    }
  };
  rec(0);
  return results;
}
const edgeBijList = solveEdgeBij();
log('edge bijection candidates found = ' + edgeBijList.length);
for (const b of edgeBijList.slice(0, 3)) log('  bij=' + b.join(','));

// 정향 규칙 (모서리): kp.eo[bij[i]] === my.eo[i] 로 되는지 표본 검증
let edgeOriOk = null;
for (const bij of edgeBijList) {
  let ok = true;
  for (const p of pairs) {
    for (let i = 0; i < 12; i++) {
      if (p.kp.eo[bij[i]] !== p.my.eo[i]) { ok = false; break; }
    }
    if (ok) { edgeOriOk = bij; break; }
  }
  if (edgeOriOk) break;
}
log('edge orientation rule (identity via bij) works: ' + !!edgeOriOk);

// 확정 규칙으로 min2phase 파이프라인 100종
if (cornerCands.length && edgeOriOk) {
  const M = require(P + 'node_modules/min2phase');
  M.initialize();
  const { Combine, Invert } = require(P + 'node_modules/kpuzzle');
  let algToString = (s) => JSON.stringify(s);
  try { algToString = require(P + 'node_modules/alg').algToString; } catch (e) {}
  const bijC = cornerCands[0].bij, dC = cornerCands[0].k, bijE = edgeOriOk;
  const tP = (p, bij) => { const o = new Array(p.length); for (let i = 0; i < p.length; i++) o[bij[i]] = bij[p[i]]; return o; };
  const tO = (o, bij, delta) => { const r = new Array(o.length); for (let i = 0; i < o.length; i++) r[bij[i]] = (o[i] + delta) % (delta === null ? 2 : 3); return r; };

  for (const conjugate of [true, false]) {
    const CONJ = {
      EDGE: { permutation: [1, 0, 3, 2, 5, 4, 7, 6, 8, 9, 11, 10], orientation: new Array(12).fill(0) },
      CORNER: { permutation: [0, 3, 2, 1, 4, 5, 6, 7], orientation: new Array(8).fill(0) },
      CENTER: { permutation: [0, 1, 2, 3, 4, 5], orientation: new Array(6).fill(0) },
    };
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
        EDGE: { permutation: tP(q.ep, bijE), orientation: tO(q.eo, bijE, null) },
        CORNER: { permutation: tP(q.cp, bijC), orientation: tO(q.co, bijC, dC) },
        CENTER: { permutation: q.center.slice(), orientation: new Array(6).fill(0) },
      };
      const st = conjugate ? Combine(def, Combine(def, CONJ, Invert(def, state)), CONJ) : state;
      let sol = '';
      try { sol = String(algToString(M.solve(st))).trim(); } catch (e) { if (!firstErr) firstErr = e.message.split('\n')[0]; continue; }
      const tk = sol.split(/\s+/).filter(Boolean);
      lens.push(tk.length);
      const v = new Cube(); v.move(tk.join(' '));
      if (v.isSolved()) ok++;
      else if (!firstBad) firstBad = 'sol=' + sol.slice(0, 40) + ' asString=' + v.asString().slice(0, 20);
    }
    log('min2phase(learned bijection, conjugate=' + conjugate + '): solved ' + ok + '/100 avgLen=' +
      (lens.reduce((x, y) => x + y, 0) / Math.max(1, lens.length)).toFixed(1) + ' ms=' + (Date.now() - t0) +
      (firstErr ? ' firstErr=' + firstErr : '') + (firstBad ? ' firstBad=' + firstBad : ''));
  }
}
log('DONE');
flush();
