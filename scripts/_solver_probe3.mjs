// cubejs solve() 출력에 중심 보정(rotate)이 존재하는가 검증.
// solve.js源码: rotation = new Cube().move(upright).center
//              faceNames[rotation[faceNums[move[0]]]]
// 즉 솔버 해가 "면 이름 재지정"을 거치므로, 중심 스티커가 순환한 큐브에서는
// 6면 색상 정렬이 안 나온다 (순환된 중심을 되돌리는 이동이 해에 없다).
import Cube from 'cubejs';
Cube.initSolver();

const cases = [
  { name: 'R U R2 F (center identity)', alg: 'R U R2 F' },
  { name: "M (center cycle)", alg: "M" },
  { name: "M U R (center cycle + scramble)", alg: "M U R" },
  { name: 'y R U (whole rotation)', alg: 'y R U' },
  { name: 'pure center cycle M2 E', alg: 'M2 E' },
];

for (const c of cases) {
  const q = new Cube();
  q.move(c.alg);
  const centerBefore = q.center.slice();
  const sol = q.solve();
  const v = new Cube();
  v.move(sol);
  console.log(
    c.name.padEnd(36) +
    ' center=' + centerBefore.join('') +
    ' upright="' + q.upright() + '"' +
    ' solLen=' + sol.split(' ').length +
    ' isSolved=' + v.isSolved()
  );
}

// center identity인 상태(슬라이스·통째회전 없음)에서만 solve가 신뢰되는가
let ok = 0, total = 0;
for (let i = 0; i < 30; i++) {
  const q = new Cube();
  // face turn만으로 섞음 → center identity 보장
  const faces = ['U', 'R', 'F', 'D', 'L', 'B'];
  let alg = '';
  for (let k = 0; k < 20; k++) alg += faces[Math.floor(Math.random() * 6)] + ['', "'", '2'][Math.floor(Math.random() * 3)] + ' ';
  q.move(alg);
  const sol = q.solve();
  const v = new Cube();
  v.move(sol);
  total++;
  if (v.isSolved()) ok++;
}
console.log('center-identity face-turn scrambles: solved ' + ok + '/' + total);
