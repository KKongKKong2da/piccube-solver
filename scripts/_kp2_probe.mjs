// kpuzzle 333 조각 순서 규명: EDGE/CORNER 인덱스 ↔ facelet 54 매핑
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire('C:/Users/PRINCESS-PC/Documents/piccube-solver/');
const dir = 'C:/Users/PRINCESS-PC/Documents/piccube-solver';
const lines = [];
const flush = () => writeFileSync(dir + '/out_kp2.txt', lines.join('\n') + '\n', 'utf8');
const log = (s) => { lines.push(s); flush(); };

const { KPuzzle, Puzzles, stateForBlockMove } = require('kpuzzle');
const def = Puzzles['333'];

// face 이름 규칙 확인 (setFaceNames 기본값 / svg)
log('def.svg head=' + String(def.svg).slice(0, 200));

// 각 이동의 permutation을 모두_dump
const moveNames = ['U', 'R', 'F', 'D', 'L', 'B', 'M', 'E', 'S', 'x', 'y', 'z', 'u', 'r', 'f', 'd', 'l', 'b'];
for (const m of moveNames) {
  const t = def.moves[m];
  if (!t) { log(m + ' MISSING'); continue; }
  log(m + ' EDGEperm=' + t.EDGE.permutation.join(',') + ' EDGEori=' + t.EDGE.orientation.join(',') +
      ' | CORNperm=' + t.CORNER.permutation.join(',') + ' CORNori=' + t.CORNER.orientation.join(',') +
      ' | CENTperm=' + t.CENTER.permutation.join(',') + ' CENTori=' + t.CENTER.orientation.join(','));
}
flush();
