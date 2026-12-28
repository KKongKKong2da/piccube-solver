// min2phase 저수준 export 규명 (src vs dist)
const P = 'C:/Users/PRINCESS-PC/Documents/piccube-solver/';
const fs = require('fs');
const L = [];
const flush = () => fs.writeFileSync(P + 'out_m2p3.txt', L.join('\n') + '\n', 'utf8');
const log = (s) => { L.push(s); flush(); };
log('START');

const M = require(P + 'node_modules/min2phase');
log('dist M keys=' + Object.keys(M).join(','));

let src = null;
try {
  src = require(P + 'node_modules/min2phase/src/min2phase.js');
  log('src keys=' + Object.keys(src).join(','));
  log('src.solve type=' + typeof src.solve + ' src.initialize type=' + typeof src.initialize);
} catch (e) { log('src require FAILED: ' + e.message.split('\n')[0]); }

// src.solve가 {cp,co,ep,eo}를 직접 받는가 (wrapper가 변환 전 원본)
if (src && typeof src.solve === 'function') {
  try {
    if (typeof src.initialize === 'function') { src.initialize(); log('src.initialize ok'); }
    const Cube = require(P + 'node_modules/cubejs');
    const q = new Cube();
    q.move('R U R2 F L2 B2');
    const cube = { cp: q.cp.slice(), co: q.co.slice(), ep: q.ep.slice(), eo: q.eo.slice() };
    const out = src.solve(cube);
    log('src.solve(cubeLike) type=' + typeof out + ' = ' + JSON.stringify(out).slice(0, 80));
    if (typeof out === 'string' && out.trim()) {
      const v = new Cube();
      v.move(out.trim());
      log('src.solve applied isSolved=' + v.isSolved());
    }
  } catch (e) { log('src.solve threw: ' + e.message.split('\n')[0]); }
}
log('DONE');
flush();
