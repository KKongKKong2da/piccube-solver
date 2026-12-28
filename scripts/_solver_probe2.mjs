// cubejs 솔버 테이블 생성 상태 확인
import Cube from 'cubejs';
console.log('before init: moveTables.twist =', Cube.moveTables.twist);
const t0 = Date.now();
Cube.initSolver();
console.log('initSolver ms =', Date.now() - t0);
for (const k of Object.keys(Cube.moveTables)) {
  const v = Cube.moveTables[k];
  console.log('moveTables.' + k + ' = ' + (v === null ? 'NULL' : 'array len ' + v.length));
}
for (const k of Object.keys(Cube.pruningTables)) {
  const v = Cube.pruningTables[k];
  console.log('pruningTables.' + k + ' = ' + (v === null ? 'NULL' : 'array len ' + v.length));
}
const c = new Cube();
c.move('R U R2 F');
const t1 = Date.now();
const s = c.solve();
console.log('solve ms=', Date.now() - t1, 'alg=', s);
const chk = new Cube();
chk.move(s);
console.log('chk isSolved =', chk.isSolved());

// 정방향 케이스: 랜덤 큐브 두 개로 22수 한도 늘려보기
for (const depth of [22, 24, 26]) {
  let ok = 0;
  for (let i = 0; i < 5; i++) {
    const q = Cube.random();
    const sol = q.solve(depth);
    const v = new Cube();
    v.move(sol);
    if (v.isSolved()) ok++;
  }
  console.log('maxDepth=' + depth + ' random solved ' + ok + '/5');
}
