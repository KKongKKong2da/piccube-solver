// cubejs 솔버 초기화 시간 + solve 동작 측정
import Cube from 'cubejs';
const t0 = Date.now();
Cube.initSolver();
console.log('initSolver ms =', Date.now() - t0);

const c = new Cube();
c.move('R U R2 F');
const t1 = Date.now();
const s = c.solve();
console.log('solve ms =', Date.now() - t1, 'alg =', s);
const chk = new Cube();
chk.move(s);
console.log('solved? =', chk.isSolved());

// 랜덤 20수 상태 20종 솔버 시간
const t2 = Date.now();
let total = 0, count = 0, solved = 0;
for (let i = 0; i < 20; i++) {
  const cube = Cube.random();
  const a = Date.now();
  const sol = cube.solve();
  total += Date.now() - a;
  count++;
  const verify = new Cube();
  verify.move(sol);
  if (verify.isSolved()) solved++;
}
console.log('random20 solves: n=' + count + ' solved=' + solved + ' avgMs=' + Math.round(total / count));
