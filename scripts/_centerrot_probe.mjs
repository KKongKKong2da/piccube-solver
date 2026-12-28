// 중심 회전 엔진 정합 조사 (probe)
//
// centerRot.mjs 는 "중심 스티커의 절대 3D 방향(normal,up)"을 추적하는 모델.
// 물리 기대값:
//   - 통째회전 x (R축 +90): 6면 스티커 전부 절대 방향이 x축 둘레로 90도 회전.
//     (큐브가 통째로 돌니 모든 스티커가 같이 돈다)
//   - 슬라이스 M (x축 90): x축 평행 중심 스티커(R,L)는 축 정면 → 무관.
//     나머지 4면(U,F,D,B) 스티커는 층과 같이 돌며 자리도 순환.
//   - face turn U: 자기 면 스티커만 절대 방향 회전, 나머지 무관.
//
// TOKEN_AXIS의 dir과 centerRot의 rot90(v, axis, dir) 부호,
// angleAt의 시계 정의, applyCenterMove의 affected 판정을 각각 분리 측정한다.

import {
  solvedCenterVecs, applyCenterMove, centersToAngles, centerPerm,
  angleAt, FACE_NORMAL, FACE_UP, FACES,
} from '../src/lib/centerRot.mjs';

const run = (alg) => {
  let v = solvedCenterVecs();
  for (const t of alg.trim().split(/\s+/)) v = applyCenterMove(v, t);
  return v;
};
const angles = (alg) => centersToAngles(run(alg));

console.log('== 중심 스티커 자리(destOf)와 각도 ==');
for (const t of ['U', 'R', 'F', 'D', 'L', 'B', 'E', 'M', 'S', 'x', 'y', 'z',
  "M'", "x'", 'x2', 'M2', 'E2', 'S2']) {
  const v = run(t);
  const dest = centerPerm(t[0]);
  // 자리별 스티커 원면: v[slot]는 원면의 절대 벡터가 이동한 것. 원면 복원 불가라
  // up 벡터 자체를 printed
  console.log(
    t.padEnd(3),
    'angles=' + angles(t).join(','),
    '| destOf=' + FACES.map((f) => dest[f]).join(''),
    '| up=' + v.map((s) => '[' + s.up.join(',') + ']').join('')
  );
}

console.log('\n== 기대값 대비 ==');
console.log('x 1회 기대 6면 전부 90/270 (절대 방향이 전부 x축 90 회전):',
  angles('x').join(','));
console.log('x 4회 기대 전부 0:', angles('x x x x').join(','));
console.log('M 1회 기대 F,B(축정면) 0:', angles('M').join(','));
console.log("x vs R M' L':", angles('x').join(','), 'vs', angles("R M' L'").join(','));
console.log("y vs U E' D':", angles('y').join(','), 'vs', angles("U E' D'").join(','));
console.log("z vs F S B':", angles('z').join(','), 'vs', angles("F S B'").join(','));
console.log("M^3 vs M':", angles('M M M').join(','), 'vs', angles("M'").join(','));

console.log('\n== 스티커 절대 up 정합: x축 90도 회전 기대 ==');
// x축 +90 (우측나사, R쪽 축): (x,y,z)->(x,-z,y)
const rotX = (v) => [v[0], -v[2], v[1]];
const v1 = run('x');
FACES.forEach((f, i) => {
  const want = rotX(FACE_UP[f]);
  const got = v1[i].up;
  console.log('  face', f, 'up got=[' + got.join(',') + '] rotX(up)=[' + want.join(',') + ']',
    got.join(',') === want.join(',') ? 'OK' : 'DIFF');
});
