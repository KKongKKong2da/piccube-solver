// kpuzzle 333 직렬화 구조와 facelet 변환 규명
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire('C:/Users/PRINCESS-PC/Documents/piccube-solver/');
const dir = 'C:/Users/PRINCESS-PC/Documents/piccube-solver';
const lines = [];
const flush = () => writeFileSync(dir + '/out_kp.txt', lines.join('\n') + '\n', 'utf8');
const log = (s) => { lines.push(s); flush(); };

const { KPuzzle, Puzzles } = require('kpuzzle');
const def = Puzzles['333'];
log('333 definition keys=' + Object.keys(def).join(','));
log('orbits=' + JSON.stringify(def.orbits));
log('startPieces keys=' + Object.keys(def.startPieces).join(','));
for (const k of Object.keys(def.startPieces)) {
  log('  startPieces.' + k + ' permutation=' + JSON.stringify(def.startPieces[k].permutation) +
      ' orientation=' + JSON.stringify(def.startPieces[k].orientation));
}
const moveNames = Object.keys(def.moves);
log('move count=' + moveNames.length + ' sample=' + moveNames.slice(0, 30).join(','));
log('center move keys=' + Object.keys(def.moves['U']).join(','));
for (const k of Object.keys(def.moves['U'])) {
  log('  U.' + k + ' permutation=' + JSON.stringify(def.moves['U'][k].permutation) +
      ' orientation=' + JSON.stringify(def.moves['U'][k].orientation));
}

const p = new KPuzzle(def);
log('solved serialize=' + p.serialize());
p.applyMove('R');
log('after R serialize=' + p.serialize());
log('state after R=' + JSON.stringify(p.state));
