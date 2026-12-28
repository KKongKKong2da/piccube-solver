// min2phase 하수준 exports 규명: {cp,co,ep,eo} 객체를 직접 받는지
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire('C:/Users/PRINCESS-PC/Documents/piccube-solver/');
const dir = 'C:/Users/PRINCESS-PC/Documents/piccube-solver';
const lines = [];
const flush = () => writeFileSync(dir + '/out_m2p2.txt', lines.join('\n') + '\n', 'utf8');
const log = (s) => { lines.push(s); flush(); };

const M = require('min2phase');
log('min2phase keys=' + Object.keys(M).join(','));

// dist/min2phase.js 직접 require
let low = null;
try {
  low = require('min2phase/dist/min2phase.js');
  log('dist/min2phase.js keys=' + Object.keys(low).join(','));
} catch (e) { log('dist/min2phase.js require failed: ' + e.message.split('\n')[0]); }

// solve가 직접 받는 형식 테스트: U 이동 상태 (cp/co/ep/eo)
//  푼 상태
const solveLow = low && (low.solve || low.solveMin2Phase);
log('low.solve type=' + typeof solveLow + ' low.initialize type=' + typeof (low && low.initialize));

if (solveLow) {
  try { low.initialize(); log('low initialize ok'); } catch (e) { log('low initialize threw: ' + e.message.split('\n')[0]); }

  // U 이동의 cp/co/ep/eo (cubejs와 동일 순서)
  const Cube = require('cubejs');
  const q = new Cube();
  q.move('R U R2 F L2 B2');
  const cube = { cp: q.cp.slice(), co: q.co.slice(), ep: q.ep.slice(), eo: q.eo.slice() };
  log('cube state cp=' + cube.cp.join(',') + ' co=' + cube.co.join(','));
  log('            ep=' + cube.ep.join(',') + ' eo=' + cube.eo.join(','));
  let out = '';
  try { out = solveLow(cube); } catch (e) { log('low solve threw: ' + e.message.split('\n')[0]); }
  log('low solve output type=' + typeof out + ' = ' + String(out).slice(0, 90));

  if (typeof out === 'string' && out.trim()) {
    const chk = new Cube();
    chk.move(out.trim());
    log('low solve applied isSolved=' + chk.isSolved());
  }

  // 100종 측정
  let ok = 0; const lens = []; let firstErr = '';
  const faces = ['U', 'R', 'F', 'D', 'L', 'B'];
  const suffix = ['', "'", '2'];
  const t0 = Date.now();
  for (let i = 0; i < 100; i++) {
    const a = [];
    let last = '';
    for (let k = 0; k < 20; k++) {
      let f; do { f = faces[Math.floor(Math.random() * 6)]; } while (f === last);
      last = f;
      a.push(f + suffix[Math.floor(Math.random() * 3)]);
    }
    const c = new Cube();
    c.move(a.join(' '));
    let s = '';
    try { s = solveLow({ cp: c.cp.slice(), co: c.co.slice(), ep: c.ep.slice(), eo: c.eo.slice() }); }
    catch (e) { if (!firstErr) firstErr = e.message.split('\n')[0]; continue; }
    const tk = String(s).trim().split(/\s+/).filter(Boolean);
    lens.push(tk.length);
    const v = new Cube();
    v.move(tk.join(' '));
    if (v.isSolved()) ok++;
  }
  log('LOW min2phase: solved ' + ok + '/100 avgLen=' +
    (lens.reduce((a, b) => a + b, 0) / Math.max(1, lens.length)).toFixed(1) +
    ' maxLen=' + (lens.length ? Math.max(...lens) : 0) + ' ms=' + (Date.now() - t0));
  if (firstErr) log('firstErr: ' + firstErr);
}
log('DONE');
flush();
