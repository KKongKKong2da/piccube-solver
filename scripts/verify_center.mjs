// 중심 회전 물리 모델 검증 (S1 게이트)
import {
  solvedCenterVecs, applyCenterMove, centersToAngles, centerPerm, FACES,
} from '../src/lib/centerRot.mjs';

let fails = 0;
const fail = (m) => { fails++; console.log('FAIL ' + m); };
const key = (a) => a.join(',');

const run = (alg) => {
  let v = solvedCenterVecs();
  for (const t of alg.trim().split(/\s+/)) v = applyCenterMove(v, t);
  return centersToAngles(v);
};

// 1) face turn 4회 = 0
for (const f of FACES) {
  const a = run(f + ' ' + f + ' ' + f + ' ' + f);
  if (a.some((x) => x !== 0)) fail(f + '^4 centers=' + key(a));
}
// 2) face turn 1회 = 자기 면만 90
{
  const a = run('U');
  const want = [90, 0, 0, 0, 0, 0];
  if (key(a) !== key(want)) fail('U centers=' + key(a) + ' want=' + key(want));
  const b = run("U'");
  const want2 = [270, 0, 0, 0, 0, 0];
  if (key(b) !== key(want2)) fail("U' centers=" + key(b));
}
// 3) slice 4회 = 0
for (const s of ['E', 'M', 'S']) {
  const a = run(s + ' ' + s + ' ' + s + ' ' + s);
  if (a.some((x) => x !== 0)) fail(s + '^4 centers=' + key(a));
}
// 4) slice 1회: 4개 면 순환, 축 정면 2개는 0
{
  const a = run('M'); // M축 = L/R 축 → F,B가 축 정면
  if (a[2] !== 0 || a[5] !== 0) fail('M axis faces F,B not zero: ' + key(a));
  if (!a.every((x) => x % 90 === 0)) fail('M angles not multiples of 90: ' + key(a));
}
// 5) 통째 회전 4회 = 0, 1회는 6면 전부 90/270
for (const w of ['x', 'y', 'z']) {
  const a1 = run(w);
  if (!a1.every((x) => x === 90 || x === 270)) fail(w + ' centers=' + key(a1));
  const a4 = run(w + ' ' + w + ' ' + w + ' ' + w);
  if (a4.some((x) => x !== 0)) fail(w + '^4 centers=' + key(a4));
}
// 6) 합성 일치: x = R M' L', y = U E' D', z = F S B'
{
  const cases = [['x', "R M' L'"], ['y', "U E' D'"], ['z', "F S B'"]];
  for (const [w, comp] of cases) {
    const a = run(w), b = run(comp);
    if (key(a) !== key(b)) fail(w + '=' + key(a) + ' vs ' + comp + '=' + key(b));
  }
}
// 7) 스티커 위치 permutation이 cubejs center와 일치하는지
{
  const destOf = centerPerm('M');
  const got = run('M');
  console.log('M destOf=' + JSON.stringify(destOf) + ' angles=' + key(got));
  const destE = centerPerm('E');
  console.log('E destOf=' + JSON.stringify(destE) + ' angles=' + key(run('E')));
}
// 8) 중심 회전이 "되돌려지는" 대표 공식: (M E M' E') 4회? M,E는 서로 다른 축이라
//    중심 순환만: M E M' E' 적용 후 6면 각도가 전부 0이면 모델 일관성 확보
{
  const a = run("M E M' E'");
  console.log("M E M' E' angles=" + key(a));
  const b = run("M E M' E' M E M' E' M E M' E' M E M' E'");
  if (b.some((x) => x !== 0)) fail("(M E M' E')^4 centers=" + key(b));
}
// 9) 90도 회전 세 번 = 270
{
  const a = run('M M M');
  const b = run("M'");
  if (key(a) !== key(b)) fail('M^3 != M\' : ' + key(a) + ' vs ' + key(b));
}

console.log(fails === 0 ? 'CENTER MODEL VERIFY: ALL PASS' : 'CENTER MODEL VERIFY: FAILS=' + fails);
process.exit(fails === 0 ? 0 : 1);
