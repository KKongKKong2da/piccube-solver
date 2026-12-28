// 중심 회전 복원 공식 후보 실측 (facelet 정답 유지 여부 확인)
//
// 목적: facelet 54칸 정답(facelets[p]===p)을 유지한 채 중심 그림 각만 남기는
//       face turn alg가 실제로 존재하는가. 알면 S3 후처리 테이블의 시드가 된다.
import { applyAlg, solvedFacelets, solvedCenters, CENTER_FACELET } from '../src/lib/cubeEngine.mjs';

const norm = (x) => ((x % 360) + 360) % 360;
const keyOf = (c) => c.map(norm).join(',');

const cases = [
  ['R U2 R2 F R U2 R2 F R', 'U,R 180 후보'],
  ['R U2 R2 F R U2 R2 F R U2', '위+U2'],
  ['R U R U R U R U R U R U', 'sexy 6회'],
  ['R U R2 U R2 U R2 U R U', 'sexy 변형'],
  ['R L U D F B', '전면 순차 1바퀴'],
  ['R L U D F B R L U D F B', '2바퀴'],
  ['R L U D F B R L U D F B R L U D F B', '3바퀴'],
  ['R L U D F B R L U D F B R L U D F B R L U D F B', '4바퀴'],
  ['U2 R2 L2 B2 F2 D2', '전면 2회 동시'],
  ['U2 R2 L2 D2', '4면 2회'],
  ['R2 L2 U2 D2', '4면 2회(축 변경)'],
  ['R2 U2 R2 U2 R2 U2', 'R,U 2회 반복'],
  ['R U2 R2 F2 R U2 R2 F2', '변형'],
  ['R U2 R2 F R U2 R2 F R U2 R2 F R U2 R2 F R U2 R2 F R', '180 5회'],
  ['M2 E2 S2 M2 E2 S2', '슬라이스 6'],
];

let anyIdentity = 0;
for (const [alg, label] of cases) {
  const st = applyAlg(solvedFacelets(), solvedCenters(), alg);
  const moved = st.facelets.map((v, i) => (v === i ? 0 : 1)).reduce((a, b) => a + b, 0);
  const slotOk = CENTER_FACELET.every((p, i) => Math.floor(st.facelets[p] / 9) === i);
  const ident = moved === 0;
  if (ident) anyIdentity++;
  console.log(label.padEnd(16), alg.slice(0, 40).padEnd(41));
  console.log('   순열항등=' + ident, '중심자리정렬=' + slotOk, 'centers=' + keyOf(st.centers));
}
console.log('\n순열 항등 alg:', anyIdentity, '/', cases.length);
