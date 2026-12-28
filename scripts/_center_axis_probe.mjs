// 중심 조각 이동 정의 검증 (S3-1 사전)
//
// 조사 대상
//   ① 엔진 movePermutation의 중심 facelet 순환 == cubejs.center (면 index 순열)
//   ② 중심 회전각(centers[i]) 좌표계가 "면 i 정면 기준"으로 경로 무관한가
//   ③ 큐브 전체를 통째로 돌리는 이동(x,y,z)의 중심 효과
//
// 결론을 notes/center_model.md에 반영한다.
import Cube from 'cubejs';
import { CENTER_FACELET, FACES, faceIndex, movePermutation } from '../src/lib/cubeEngine.mjs';

const LETTER = ['U', 'R', 'F', 'D', 'L', 'B'];

// 엔진 perm에서 중심 facelet칸 i에 온 facelet q → q가 정위치인 면 index
function centerCycleOf(perm) {
  return CENTER_FACELET.map((p) => {
    const q = perm[p];
    const idx = CENTER_FACELET.indexOf(q);
    if (idx < 0) throw new Error('center perm off-center at ' + p + ' -> ' + q);
    return idx;
  });
}

const TOKENS = ['U', "U'", 'U2', 'R', 'F', 'D', 'L', 'B',
  'E', "E'", 'E2', 'M', "M'", 'M2', 'S', "S'", 'S2',
  'x', "x'", 'x2', 'y', "y'", 'y2', 'z', "z'", 'z2'];

let all = 0, bad = 0;
console.log('token  engine  cubejs  fixed');
for (const t of TOKENS) {
  const mine = centerCycleOf(movePermutation(t));
  const theirs = new Cube().move(t).center.slice();
  const ok = mine.join(',') === theirs.join(',');
  if (ok) all++; else bad++;
  console.log('  ' + t.padEnd(3) + (ok ? ' OK ' : 'BAD ') +
    mine.map((i) => LETTER[i]).join('') + '  ' + theirs.map((i) => LETTER[i]).join('') +
    '  ' + mine.map((j, i) => (j === i ? LETTER[i] : '-')).join(''));
}
console.log('center cycle engine==cubejs :', all, '/', all + bad);

// ③ 통째회전: 축 평행 2면 고정. 고정 면의 그림 회전각을 cubejs로 측정한다.
//    방법: 정렬 큐브에 x를 k번 적용한 뒤 asString의 중심 색(=면)을 본다.
//    중심 색은 조각 면만 알려주고 그림각은 주지 않는다.
//    → 그림각은 "고정 면 정면에서 본 큐브 전체의 회전 방향"으로 정의한다.
console.log('\n통째회전 고정 면');
for (const t of ['x', 'y', 'z']) {
  const cyc = centerCycleOf(movePermutation(t));
  console.log('  ' + t, 'fixed =', cyc.map((j, i) => (j === i ? LETTER[i] : null)).filter(Boolean).join(','));
}
