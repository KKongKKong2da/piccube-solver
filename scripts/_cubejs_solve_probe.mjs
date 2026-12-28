// cubejs 1.3.2 solve() 실패 원인 규명
//  - initSolver 없이 solve 호출 시 어떤 테이블이 null인가
//  - initSolver 이후 center-identity 상태(슬라이스·통째회전 없는 face turn 섞기)에서도 0/30인 이유
import { writeFileSync } from 'node:fs';
import Cube from 'cubejs';
const dir = 'C:/Users/PRINCESS-PC/Documents/piccube-solver';
const lines = [];
const log = (s) => { lines.push(s); writeFileSync(dir + '/out_cs.txt', lines.join('\n') + '\n', 'utf8'); };

log('before init: sliceFlip=' + (Cube.pruningTables.sliceFlip === null ? 'NULL' : 'len'));
const t0 = Date.now();
Cube.initSolver();
log('initSolver ms=' + (Date.now() - t0));
log('after init: sliceFlip=' + (Cube.pruningTables.sliceFlip === null ? 'NULL' : 'len ' + Cube.pruningTables.sliceFlip.length));

// 1수 섞기
for (const t of ['R', "U'", 'F2', 'R U', "R U R' U'"]) {
  const q = new Cube();
  q.move(t);
  let sol = '', ok = false, err = '';
  try { sol = q.solve(); const v = new Cube(); v.move(sol); ok = v.isSolved(); }
  catch (e) { err = e.message.split('\n')[0]; }
  log(t.padEnd(12) + ' sol="' + sol + '" isSolved=' + ok + (err ? ' ERR=' + err : ''));
}

// solveUpright 직접
for (const t of ['R', 'R U R2 F L2 B2']) {
  const q = new Cube();
  q.move(t);
  const clone = q.clone();
  const upright = clone.upright();
  clone.move(upright);
  const s = clone.solveUpright(22);
  const v = new Cube();
  v.move(s);
  log('upright("' + t + '")=' + upright + ' solveUpright="' + s + '" solved=' + v.isSolved());
}

// face turn 20수 30종 (center identity)
{
  const faces = ['U', 'R', 'F', 'D', 'L', 'B'];
  const suffix = ['', "'", '2'];
  let ok = 0, firstBad = '';
  for (let i = 0; i < 30; i++) {
    let alg = '';
    for (let k = 0; k < 20; k++) alg += faces[Math.floor(Math.random() * 6)] + suffix[Math.floor(Math.random() * 3)] + ' ';
    const q = new Cube();
    q.move(alg);
    const sol = q.solve();
    const v = new Cube();
    v.move(sol);
    if (v.isSolved()) ok++;
    else if (!firstBad) firstBad = 'alg=' + alg + ' sol=' + sol + ' asString=' + v.asString();
  }
  log('center-identity face-turn 20수: solved ' + ok + '/30');
  if (firstBad) log('  first bad: ' + firstBad);
}

// solve() 해와 실제 최솞 비교: 1수 상태에서 해 길
log('DONE');
