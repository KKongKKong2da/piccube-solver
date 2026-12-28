// 90도 회전 후보 24종(면 법선 6축 × 시계/반시계)이 면 법선 6개를 면 법선 6개로
// 정확히 매핑하는지 확인한다.
const V = (x, y, z) => [x, y, z];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const NORMAL = { U: V(0, 1, 0), D: V(0, -1, 0), F: V(0, 0, 1), B: V(0, 0, -1), R: V(1, 0, 0), L: V(-1, 0, 0) };
const FACES = ['U', 'R', 'F', 'D', 'L', 'B'];

const axisRot = (n) => (v) => cross(n, v);

for (const axis of FACES) {
  for (const sign of [1, -1]) {
    const a = sign === 1 ? NORMAL[axis] : V(-NORMAL[axis][0], -NORMAL[axis][1], -NORMAL[axis][2]);
    const f = axisRot(a);
    const mapped = FACES.map((face) => {
      const p = f(NORMAL[face]);
      const dest = FACES.find((g) => dot(NORMAL[g], p) === 1);
      return dest ? dest : '?';
    });
    console.log(axis, sign === 1 ? '+90' : '-90', mapped.join(''));
  }
}
