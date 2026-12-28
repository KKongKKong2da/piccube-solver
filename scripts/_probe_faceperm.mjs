// movePermutation의 면 9칸 순열을 면별로 뽑아 전개도 3D 표를 확정한다.
import { movePermutation, FACES } from '../src/lib/cubeEngine.mjs';

const cell = (v) => `(${Math.floor(v / 3)},${v % 3})`;
for (const t of ['U', "U'", 'U2', 'R', "R'", 'F', "F'", 'D', 'L', 'B', 'E', 'M', 'S', 'x', 'y', 'z']) {
  const perm = movePermutation(t);
  for (const f of FACES) {
    const fi = FACES.indexOf(f);
    const cells = [];
    for (let c = 0; c < 9; c++) cells.push(perm[fi * 9 + c] - fi * 9);
    const within = cells.every((v) => v >= 0 && v < 9);
    console.log(t, f, within ? cells.map(cell).join(' ') : 'CROSS');
  }
  console.log('---');
}
