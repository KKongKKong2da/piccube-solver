// cubejs center permutation 실측 프라브
import Cube from 'cubejs';
const F = ['U', 'R', 'F', 'D', 'L', 'B'];
const toks = ['U', 'R', 'F', 'D', 'L', 'B', 'E', "E'", 'M', "M'", 'S', "S'",
  'x', "x'", 'y', "y'", 'z', "z'", "R M' L'", "U E' D'", "F S B'"];
for (const t of toks) {
  const c = new Cube();
  c.move(t);
  // center[p] = 면 p 자리로 온 스티커의 원면
  console.log(t.padEnd(10) + ' center=' + c.center.map((i) => F[i]).join(''));
}
