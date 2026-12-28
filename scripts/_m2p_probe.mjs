// min2phase + kpuzzle 정본 측정
//  - 상태: KPuzzle(Puzzles['333'])에 applyMove(token)로 푼 상태에서 랜덤 20수
//  - 해: M.solve(state) → alg Sequence → 문자열
//  - 판정: 해를 KPuzzle에 적용한 serialize가 푼 상태 serialize와 일치
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire('C:/Users/PRINCESS-PC/Documents/piccube-solver/');
const dir = 'C:/Users/PRINCESS-PC/Documents/piccube-solver';
const lines = [];
const flush = () => writeFileSync(dir + '/out_m2p.txt', lines.join('\n') + '\n', 'utf8');
const log = (s) => { lines.push(s); flush(); };

const M = require('min2phase');
const { KPuzzle, Puzzles } = require('kpuzzle');
let algToString = null;
try { algToString = require('alg').algToString; } catch (e) { log('alg require failed: ' + e.message.split('\n')[0]); }
log('algToString type=' + typeof algToString);

const t0 = Date.now();
M.initialize();
log('initialize ms=' + (Date.now() - t0));

// 333의 move 이름 확인
{
  const def = Puzzles['333'];
  const names = Object.keys(def.moves);
  log('333 orbits=' + Object.keys(def.orbits).join(','));
  log('333 move count=' + names.length + ' sample=' + names.slice(0, 20).join(','));
}

const faces = ['U', 'R', 'F', 'D', 'L', 'B'];
const suffix = ['', "'", '2'];
const scrambleAlg = () => {
  const out = [];
  let last = '';
  for (let k = 0; k < 20; k++) {
    let f;
    do { f = faces[Math.floor(Math.random() * 6)]; } while (f === last);
    last = f;
    out.push(f + suffix[Math.floor(Math.random() * 3)]);
  }
  return out;
};

const solvedSerialize = new KPuzzle(Puzzles['333']).serialize();
log('solved serialize len=' + solvedSerialize.length);

// 1수 케이스
for (const tok of ['R', "U'", 'F2']) {
  const p = new KPuzzle(Puzzles['333']);
  p.applyMove(tok);
  const sol = M.solve(p.state);
  const s = algToString ? algToString(sol) : JSON.stringify(sol).slice(0, 60);
  const p2 = new KPuzzle(Puzzles['333']);
  p2.applyMove(tok);
  for (const t of String(s).trim().split(/\s+/).filter(Boolean)) p2.applyMove(t);
  log('1수 ' + tok.padEnd(3) + ' sol="' + s + '" solved=' + (p2.serialize() === solvedSerialize));
}

// 100종
let ok = 0;
const lens = [];
let firstErr = '', firstBad = '';
const t1 = Date.now();
for (let i = 0; i < 100; i++) {
  const alg = scrambleAlg();
  const p = new KPuzzle(Puzzles['333']);
  for (const t of alg) p.applyMove(t);
  let s = '';
  try { s = algToString(M.solve(p.state)); }
  catch (e) { if (!firstErr) firstErr = e.message.split('\n')[0]; continue; }
  const tokens = s.trim().split(/\s+/).filter(Boolean);
  lens.push(tokens.length);
  const p2 = new KPuzzle(Puzzles['333']);
  for (const t of alg) p2.applyMove(t);
  for (const t of tokens) p2.applyMove(t);
  if (p2.serialize() === solvedSerialize) ok++;
  else if (!firstBad) firstBad = 'alg=' + alg.join(' ') + ' sol=' + s.slice(0, 60);
}
log('min2phase(kpuzzle) solved ' + ok + '/100 avgLen=' +
  (lens.reduce((a, b) => a + b, 0) / Math.max(1, lens.length)).toFixed(1) +
  ' maxLen=' + (lens.length ? Math.max(...lens) : 0) + ' ms=' + (Date.now() - t1));
if (firstErr) log('firstErr: ' + firstErr);
if (firstBad) log('firstBad: ' + firstBad);

log('DONE');
flush();
