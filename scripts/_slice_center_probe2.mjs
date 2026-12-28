// 슬라이스(E,M,S)·통째회전(x,y,z)의 중심 스티커 순환 실측
//
// 엔진 표기: facelets[p] = 칸 p에 놓인 facelet 번호 (facelet 번호 = 정위치 칸 번호).
//   중심 facelet = CENTER_FACELET[i] (i = 면 index U,R,F,D,L,B).
//   "칸 i(중심)에 놓인 facelet 번호"가 CENTER_FACELET[j]이면,
//   그 칸에는 면 j의 중심 조각이 와 있다 → cubejs의 center[i] = j와 같은 뜻.
//
// 이 조사는 두 가지를 확인한다.
//   ① 엔진 movePermutation의 중심 순환 == cubejs center (면 index로 번역해 전수 대조)
//   ② 중심 스티커가 자기 면에 남는 이동(통째회전의 축 평행 4면)에서
//      "그림 회전각"이 어떻게 정의되는가 (S3-1 테이블이 써야 할 값)
import Cube from 'cubejs';
import { CENTER_FACELET, FACES, movePermutation } from '../src/lib/cubeEngine.mjs';

function centerCycle(perm) {
  // 칸 i의 중심에 온 면 j
  return CENTER_FACELET.map((p) => {
    const q = perm[p];
    const idx = CENTER_FACELET.indexOf(q);
    if (idx < 0) throw new Error('center perm landed off-center: ' + q);
    return idx;
  });
}

const TOKENS = ['U', "U'", 'U2', 'E', "E'", 'E2', 'M', "M'", 'M2', 'S', "S'", 'S2',
  'x', "x'", 'x2', 'y', "y'", 'y2', 'z', "z'", 'z2'];

let all = 0, bad = 0;
const rows = [];
for (const t of TOKENS) {
  const c = new Cube().move(t);
  const perm = movePermutation(t);
  const mine = centerCycle(perm);
  const theirs = c.center.slice();
  const ok = mine.join(',') === theirs.join(',');
  if (ok) all++; else bad++;
  rows.push(
    t.padEnd(3) + (ok ? ' OK  ' : ' BAD ') +
    ' engine=' + mine.map((i) => FACES[i]).join('') +
    ' cubejs=' + theirs.map((i) => FACES[i]).join('') +
    ' fixed=' + mine.map((j, i) => (j === i ? FACES[i] : '-')).join('')
  );
}
console.log('engine center cycle == cubejs center :', all, '/', all + bad);
rows.forEach((r) => console.log('  ' + r));

// ② 축 평행 4면의 그림 회전각: 통째회전 x는 R,L 면 중심이 자기 면에 남는다.
//    R,L,F,D중 자기 면에 남는 것들의 그림이 몇 도 도는가?
//    그림각은 "면 정면에서 본 시계방향" (S1 확정 규칙).
//    x = R M' L'. 이 조합에서 R면 중심 스티커는 R면에 유지, L면 중심도 L면 유지.
//    큐브를 통째로 x축(→R 쪽)으로 돌리면 F→U→B→D 중심이 순환하고,
//    R면 정면에서 본 R 중심 그림은 시계 90도, L면 정면에서 본 L 중심 그림은
//    반시계 90도(=270) 회전한다 (큐브 전체가 축 둘레로 돌기 때문).
console.log('\n통째회전 고정보존 면 (엔진 center cycle 기준)');
for (const t of ['x', 'y', 'z']) {
  const perm = movePermutation(t);
  const cyc = centerCycle(perm);
  const fixed = cyc.map((j, i) => (j === i ? FACES[i] : null)).filter(Boolean);
  console.log('  ' + t, 'fixed faces =', fixed.join(','));
}
console.log('\n축 평행 면 쌍 (통째회전 축 → 고정 면 2개)');
console.log('  x축(RL): 축 면 = R,L');
console.log('  y축(UD): 축 면 = U,D');
console.log('  z축(FB): 축 면 = F,B');
