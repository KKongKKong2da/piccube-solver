// (perm, angles) 표현의 정보 손실 정밀 조사
//
// 가설: 스티커가 면에 붙어 있는 한 화살표는 그 면 평면의 축 정렬 벡터다.
//   "면 기준 각" 4값과 "자리" 6개(perm)로 화살표가 유일 결정되어야 한다.
//   그런데 스티커→P→스티커 항등이 483/10000만 통과한다.
//
// 조사 1: 스티커 up이 자기 slot 면의 평면 벡터인가 (평면 밖 벡터 = 화살표가 면을 벗어남).
//   물리적으로 중심 스티커의 화살표는 항상 그 면 평면에 있어야 한다
//   (그림은 스티커 표면에 인쇄됨).
//   위반이 발생하면 centerModel의 "자리 회전과 화살표 회전을 같은 회전으로
//   적용"하는 규칙 자체가 물리를 어기는 것이다.
// 조사 2: 위반 케이스에서 어떤 이동이 만들어내는가.
import {
  applyCenterMove, solvedCenterStickers, centersFromStickers, centerSlotPerm,
  FACES, FACE_NORMAL, FACE_UP,
} from '../src/lib/centerModel.mjs';

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// 단일 이동 36종에서 스티커 up이 면 평면 벡터인가
let planeOk = 0, planeBad = 0;
const badSamples = [];
const TOKENS = ['U', "U'", 'U2', 'R', "R'", 'R2', 'F', "F'", 'F2', 'D', "D'", 'D2',
  'L', "L'", 'L2', 'B', "B'", 'B2', 'E', "E'", 'E2', 'M', "M'", 'M2', 'S', "S'", 'S2',
  'x', "x'", 'x2', 'y', "y'", 'y2', 'z', "z'", 'z2'];
for (const t of TOKENS) {
  const st = applyCenterMove(solvedCenterStickers(), t);
  for (const s of st) {
    const n = FACE_NORMAL[s.slot];
    const inPlane = dot(s.up, n) === 0;
    if (inPlane) planeOk++;
    else {
      planeBad++;
      if (badSamples.length < 8) badSamples.push(
        t + ': sticker at ' + s.slot + ' up=' + s.up.join(',') + ' normal=' + n.join(',')
      );
    }
  }
}
console.log('단일 이동 36종: 스티커 up이 면 평면 벡터 :', planeOk, '/', planeOk + planeBad);
badSamples.slice(0, 8).forEach((b) => console.log('  평면 밖:', b));

// 정렬 상태에서 x 한 번: 스티커들은 어디로 가고 화살표는?
const st = applyCenterMove(solvedCenterStickers(), 'x');
console.log('\nx 1회 스티커 상태:');
st.forEach((s, i) => console.log('  원면', FACES[i], '-> 자리', s.slot, 'up', s.up.join(','),
  '면평면?', dot(s.up, FACE_NORMAL[s.slot]) === 0));
