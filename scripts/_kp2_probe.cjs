// kpuzzle 333 정의 dump (CommonJS)
const P = 'C:/Users/PRINCESS-PC/Documents/piccube-solver/';
const fs = require('fs');
const L = [];
const flush = () => fs.writeFileSync(P + 'out_kp2.txt', L.join('\n') + '\n', 'utf8');
const log = (s) => { L.push(s); flush(); };

log('START');
try {
  const { KPuzzle, Puzzles } = require(P + 'node_modules/kpuzzle');
  log('kpuzzle loaded, keys type=' + typeof KPuzzle);
  const def = Puzzles['333'];
  log('svg head=' + String(def.svg).slice(0, 240));
  const moveNames = ['U', 'R', 'F', 'D', 'L', 'B', 'M', 'E', 'S', 'x', 'y', 'z', 'u', 'r', 'f', 'd', 'l', 'b'];
  for (const m of moveNames) {
    const t = def.moves[m];
    if (!t) { log(m + ' MISSING'); continue; }
    log(m + ' E=' + t.EDGE.permutation.join(',') + '|' + t.EDGE.orientation.join(',') +
        ' C=' + t.CORNER.permutation.join(',') + '|' + t.CORNER.orientation.join(',') +
        ' K=' + t.CENTER.permutation.join(',') + '|' + t.CENTER.orientation.join(','));
  }
} catch (e) { log('THROW ' + e.message.split('\n')[0]); }
log('DONE');
flush();
