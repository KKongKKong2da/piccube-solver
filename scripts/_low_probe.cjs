// min2phase src 원본 하수준 solve({cp,co,ep,eo}) 측정
const P = 'C:/Users/PRINCESS-PC/Documents/piccube-solver/';
const fs = require('fs');
const L = [];
const flush = () => fs.writeFileSync(P + 'out_low.txt', L.join('\n') + '\n', 'utf8');
const log = (s) => { L.push(s); flush(); };
log('START');

const Cube = require(P + 'node_modules/cubejs');
let src = null;
try {
  src = require(P + 'node_modules/min2phase/src/min2phase.js');
  log('src keys=' + Object.keys(src).join(','));
} catch (e) { log('src require FAILED: ' + e.message.split('\n')[0]); }

if (src) {
  if (typeof src.initialize === 'function') {
    const t0 = Date.now();
    src.initialize();
    log('src.initialize ms=' + (Date.now() - t0));
  } else log('no initialize');

  if (typeof src.solve === 'function') {
    for (const tok of ['R', "U'", 'F2', 'R U R2 F L2 B2']) {
      const q = new Cube(); q.move(tok);
      let out = '', err = '', ok = false;
      try {
        out = src.solve({ cp: q.cp.slice(), co: q.co.slice(), ep: q.ep.slice(), eo: q.eo.slice() });
        const v = new Cube(); v.move(String(out).trim());
        ok = v.isSolved();
      } catch (e) { err = e.message.split('\n')[0]; }
      log('tok=' + tok.padEnd(16) + ' out=' + JSON.stringify(String(out).slice(0, 50)) + ' solved=' + ok + (err ? ' ERR=' + err : ''));
    }

    // 20수 랜덤 100종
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
      let sol = '';
      try { sol = String(src.solve({ cp: q.cp.slice(), co: q.co.slice(), ep: q.ep.slice(), eo: q.eo.slice() })).trim(); }
      catch (e) { if (!firstErr) firstErr = e.message.split('\n')[0]; continue; }
      const tk = sol.split(/\s+/).filter(Boolean);
      lens.push(tk.length);
      const v = new Cube(); v.move(tk.join(' '));
      if (v.isSolved()) ok++;
      else if (!firstBad) firstBad = 'alg=' + a.join(' ') + ' sol=' + sol.slice(0, 40);
    }
    log('LOW src.solve: solved ' + ok + '/100 avgLen=' +
      (lens.reduce((x, y) => x + y, 0) / Math.max(1, lens.length)).toFixed(1) +
      ' maxLen=' + (lens.length ? Math.max(...lens) : 0) + ' ms=' + (Date.now() - t0) +
      (firstErr ? ' firstErr=' + firstErr : '') + (firstBad ? ' firstBad=' + firstBad : ''));
  }
}
log('DONE');
flush();
