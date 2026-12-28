// G4 재정의 검증: 통째회전 = 전개도 관찰 좌표 기준 큐브 전체 회전
//
// 물리
//   전개도의 면 축계(FACE_UP)는 관찰 좌표로 고정된다.
//   통째회전 x/y/z는 전개도 축계로 잰 각을 6면 전부 90*p로 돌린다.
//   (스티커 화살표가 전개도 기준 (0,0,-1)에서 (0,1,0)으로 오면
//    사용자는 그 중심 그림이 90도 돌았다고 본다.)
//
// 기대값
//   x 1회 = centers 전부 90 (면 전개도 기준), 4회 = 전부 0
//   자리 순열 = cubejs.center와 일치
import {
  applyCenterMove, solvedCenterStickers, centersFromStickers, centerSlotPerm,
  FACES,
} from '../src/lib/centerModel.mjs';
import { applyAlg, solvedFacelets, solvedCenters, CENTER_FACELET } from '../src/lib/cubeEngine.mjs';

const engine = (seq) => {
  let st = solvedCenterStickers();
  for (const t of seq) st = applyCenterMove(st, t);
  const facelets = applyAlg(solvedFacelets(), solvedCenters(), seq.join(' '));
  return {
    centers: centersFromStickers(st),
    slots: centerSlotPerm(st),
    faceSlots: CENTER_FACELET.map((p) => FACES[Math.floor(facelets.facelets[p] / 9)]),
  };
};

let fails = 0;
for (const w of ['x', 'y', 'z']) {
  const e1 = engine([w]);
  const e4 = engine([w, w, w, w]);
  const all90 = e1.centers.every((a) => a === 90);
  const slotsMatch = e1.slots.join('') === e1.faceSlots.join('');
  const restored = e4.centers.every((a) => a === 0) &&
    e4.faceSlots.join('') === FACES.join('');
  console.log('  ' + w,
    'centers 1회 전부90:', all90, e1.centers.join(','),
    '| 자리 순열 engine==centerModel:', slotsMatch, e1.faceSlots.join(''), e1.slots.join(''),
    '| 4회원상:', restored);
  if (!all90 || !slotsMatch || !restored) fails++;
}

// 왕복(face+slice)은 엔진 상태 정의로 성립해야 한다
const inv = (t) => (t.length === 1 ? t + "'" : t[1] === '2' ? t : t[0]);
const POOL = ['U', 'R', 'F', 'D', 'L', 'B', 'E', 'M', 'S'];
const SFX = ['', "'", '2'];
let ok = 0;
for (let i = 0; i < 1000; i++) {
  const seq = [];
  let last = '';
  for (let k = 0; k < 20; k++) {
    let f;
    do { f = POOL[Math.floor(Math.random() * POOL.length)]; } while (f === last);
    last = f;
    seq.push(f + SFX[Math.floor(Math.random() * 3)]);
  }
  let st = solvedCenterStickers();
  for (const t of seq) st = applyCenterMove(st, t);
  const c = centersFromStickers(st);
  const invSeq = seq.map(inv).reverse();
  for (const t of invSeq) st = applyCenterMove(st, t);
  const back = centersFromStickers(st);
  if (back.every((a) => a === 0) && centerSlotPerm(st).join('') === FACES.join('')) ok++;
}
console.log('  왕복(face+slice) centerModel만:', ok, '/ 1000');
if (ok !== 1000) fails++;

console.log(fails === 0 ? 'G4 REDEFINE: ALL PASS' : 'G4 REDEFINE: FAILS=' + fails);
process.exit(fails === 0 ? 0 : 1);
