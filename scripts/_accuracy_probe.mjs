// 솔버 후보 측정 v3
// 핵심 규명: "분해 조립 상태(물리적으로 불가능)는 어떤 22수 해로도 못 풀린다".
//   S1 엔진 facelet은 조각 번호 0..53이고, 면당 9칸을 그 조각의 면 색으로 바꾸면
//   조각 종류-자리가 어긋난 상태(예: U면 조각이 F면 자리에 감)가 만들어진다
//   → 솔버가 못 푸는 게 정상. 이걸 "인코딩 오류"로 오인하면 안 된다.
//
//   정론: 솔버(색상큐브 전용)에 넘기는 facelet 색 문자는
//   "큐브가 물리적으로 유효한 상태"여야 한다.
//   S2 검증은 "푼 상태 + 랜덤 face turn 20수"이므로 항상 유효하다.
//   문제는 색 문자 인코딩이 조각 종류-자리를 보존하는가.
//   → 모서리·꼭짓점 조각의 2~3색을 각 칸에 정확히 배정해야 한다 (단일 면색 부여는 오답).
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire('C:/Users/PRINCESS-PC/Documents/piccube-solver/');
const dir = 'C:/Users/PRINCESS-PC/Documents/piccube-solver';
const lines = [];
const flush = () => writeFileSync(dir + '/out_acc.txt', lines.join('\n') + '\n', 'utf8');
const log = (s) => { lines.push(s); flush(); };

import Cube from 'cubejs';
Cube.initSolver();
const ID = new Cube().asString();

// (1) cubejs 자체 인코딩 왕복: fromString(asString()) == 원본
{
  let ok = 0, total = 0;
  for (let i = 0; i < 40; i++) {
    const q = Cube.random();
    const s = q.asString();
    const r = Cube.fromString(s);
    total++;
    if (r.asString() === s) ok++;
  }
  log('cubejs asString/fromString roundtrip: ' + ok + '/' + total);
}

// (2) 정밀 인코딩: PicCube facelets(조각번호) -> 물리적으로 유효한 6색 문자열
//     facelet 칸 p에 놓인 조각 k의 색 = "칸 p가 속한 조각 슬롯"에서 정향 계산.
const FACES = ['U', 'R', 'F', 'D', 'L', 'B'];
const CORNER_STYLE = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
];
const EDGE_STYLE = [
  [5, 10], [7, 19], [3, 37], [1, 46],
  [32, 16], [28, 25], [30, 43], [34, 52],
  [23, 12], [21, 41], [50, 39], [48, 14],
];
const CENTER_STYLE = [[4], [13], [22], [31], [40], [49]];

// 조각 번호 k (0..53) -> { type, slot, off }
const PIECE = (() => {
  const arr = new Array(54);
  CENTER_STYLE.forEach((st, i) => { arr[st[0]] = { type: 'C', slot: i, off: 0 }; });
  EDGE_STYLE.forEach((st, i) => st.forEach((pos, off) => { arr[pos] = { type: 'E', slot: i, off }; }));
  CORNER_STYLE.forEach((st, i) => st.forEach((pos, off) => { arr[pos] = { type: 'N', slot: i, off }; }));
  return arr;
})();
const styleOf = (p) => {
  if (CENTER_STYLE.some((s) => s[0] === p)) return { type: 'C', list: CENTER_STYLE[PIECE[p].slot] };
  for (const st of EDGE_STYLE) if (st.includes(p)) return { type: 'E', list: st };
  for (const st of CORNER_STYLE) if (st.includes(p)) return { type: 'N', list: st };
  return null;
};

// PicCube 상태 facelets(칸별 조각번호) -> 솔버용 색 문자
export function faceletsToFaceletString(facelets) {
  const out = new Array(54);
  for (let p = 0; p < 54; p++) {
    const k = facelets[p];
    const piece = PIECE[k];
    const style = styleOf(p);
    const list = style.list;
    const q = list.indexOf(p);
    // 조각 k가 정방향(off)로 칸 p에 놓이면 그 스티커 색은 ID[list[(off)]]?
    // 정의: 조각 k의 "n번째 스티커" 색 = ID[PIECE[k].list[n]].
    // 조각이 칸 p에 정향 q(슬롯 내 위치 q)로 놓이면 스티커 색 = ID[PIECE[k].list[(q)]].
    // 단 정방향이 어긋나면 (q - off) 인덱스. 푼 상태(k=p)에서는 q=off=0 → ID[p].
    const idx = ((q - piece.off) % list.length + list.length) % list.length;
    out[p] = ID[PIECE[k].list[idx]];
  }
  return out.join('');
}

// 검증 1: 푼 상태
const solved = Array.from({ length: 54 }, (_, i) => i);
log('solved enc == ID : ' + (faceletsToFaceletString(solved) === ID));

// 검증 2: 랜덤 face turn 20수 상태가 물리적으로 유효한 큐브로 해석되는가
//   유효성 = cubejs fromString()이 같은 문자열을 되내서 isSolved 판정이
//   "해 적용 후"와 일치하는가 (인코딩이 정보 손실 없음)
{
  const faces = ['U', 'R', 'F', 'D', 'L', 'B'];
  const suffix = ['', "'", '2'];
  let ok = 0, total = 0;
  for (let i = 0; i < 60; i++) {
    let alg = '';
    for (let k = 0; k < 20; k++) alg += faces[Math.floor(Math.random() * 6)] + suffix[Math.floor(Math.random() * 3)] + ' ';
    const q = new Cube();
    q.move(alg);
    // 엔진 방식 facelets: 칸 p <- perm[p] (cubejs asString의 색 → 그 색의 ID 위치)
    const s = q.asString();
    const perm = s.split('').map((ch) => ID.indexOf(ch));
    const enc = faceletsToFaceletString(perm);
    total++;
    if (enc === s) ok++;
  }
  log('engine facelets -> facelet string matches cubejs asString: ' + ok + '/' + total);
}

// (3) 솔버 정확도: cubejs 인코딩을 정본으로 100종 측정
const measure = (label, solveFn) => {
  const faces = ['U', 'R', 'F', 'D', 'L', 'B'];
  const suffix = ['', "'", '2'];
  let ok = 0;
  const lens = [];
  const t0 = Date.now();
  let firstErr = null;
  for (let i = 0; i < 100; i++) {
    const q = Cube.random();
    let alg = '';
    for (let k = 0; k < 20; k++) alg += faces[Math.floor(Math.random() * 6)] + suffix[Math.floor(Math.random() * 3)] + ' ';
    const sq = new Cube();
    sq.move(alg);
    const facelet = sq.asString();
    let sol = '';
    try { sol = solveFn(facelet); } catch (e) { if (!firstErr) firstErr = e.message.split('\n')[0]; continue; }
    if (!sol || !sol.trim()) continue;
    lens.push(sol.trim().split(/\s+/).length);
    const v = new Cube();
    v.move(sol);
    if (v.isSolved()) ok++;
  }
  const avg = lens.length ? (lens.reduce((a, b) => a + b, 0) / lens.length).toFixed(1) : 'n/a';
  log(label + ': solved ' + ok + '/100  avgLen=' + avg + '  ms=' + (Date.now() - t0) + (firstErr ? '  firstErr=' + firstErr : ''));
};

measure('cubejs', (facelet) => Cube.fromString(facelet).solve());
try {
  const M = require('min2phase');
  M.initialize();
  measure('min2phase', (facelet) => M.solve(facelet));
} catch (e) { log('min2phase path failed: ' + e.message.split('\n')[0]); }
try {
  const CS = require('cube-solver');
  measure('cube-solver(scramble-api)', () => '');
} catch (e) { log('cube-solver path failed: ' + e.message.split('\n')[0]); }

log('DONE');
flush();
