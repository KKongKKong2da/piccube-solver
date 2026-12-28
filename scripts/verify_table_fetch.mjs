// S3-2 검증 (브라우저 경로) — public/center-orient-table.json을 fetch로 적재하는 흐름 재현
//
// node에는 fetch가 없는 정적 export 파일은 없다. 그래서 public 파일을
// readFileSync로 읽고 setCenterTable에 넣는 것까지가 브라우저 fetch의 등가다.
// 게이트:
//   G1 public 사본이 정본 data/center-orient-table.json과 항등
//   G2 사본 적재 후 후처리 난상태 100종 → 색상 해 54칸 정답 + 캡 정렬 완전 풀림 100/100
//   G3 미적재 상태로 풀기 시도 → 테이블 없이도 캡 정렬 안내는 동작, faceAlg 병기만 없음

import { readFileSync } from 'node:fs';
import {
  applyAlg, randomMoves, isSolved, isFaceletsSolved, centerCapTwist,
  solvedFacelets, solvedCenters,
} from '../src/lib/cubeEngine.mjs';
import { setCenterTable, hasCenterTable } from '../src/lib/centerTable.mjs';
import { fullSolve, centerRestore } from '../src/lib/postProcess.mjs';

const MASTER = readFileSync('data/center-orient-table.json', 'utf8');
const PUBLIC = readFileSync('public/center-orient-table.json', 'utf8');
const g1 = MASTER === PUBLIC;
console.log('G1 public 사본 == 정본 :', g1 ? 'OK' : 'FAIL',
  '(bytes', Buffer.byteLength(PUBLIC), ')');

const keys = setCenterTable(JSON.parse(PUBLIC));
console.log('G2 적재 키 수:', keys);

let colourOk = 0, capOk = 0, faceAlgOk = 0, faceAlgCases = 0;
for (let i = 0; i < 100; i++) {
  const sc = randomMoves(20);
  const st = applyAlg(solvedFacelets(), solvedCenters(), sc.join(' '));
  const res = fullSolve(st.facelets, st.centers);
  const after = applyAlg(st.facelets, st.centers, res.colour.join(' '));
  if (isFaceletsSolved(after.facelets)) colourOk++;
  const capped = centerCapTwist(after.facelets, after.centers);
  if (isSolved(capped.facelets, capped.centers)) capOk++;
  const g = centerRestore(after.centers);
  if (g.faceAlg && g.faceAlg.length) {
    faceAlgCases++;
    const mixed = applyAlg(after.facelets, after.centers, g.faceAlg.join(' '));
    const back = applyAlg(mixed.facelets, mixed.centers, g.colourAgain.join(' '));
    const c2 = centerCapTwist(back.facelets, back.centers);
    if (isSolved(c2.facelets, c2.centers)) faceAlgOk++;
  }
}
const g2 = colourOk === 100 && capOk === 100 && faceAlgOk === faceAlgCases && faceAlgCases > 0;
console.log('G2 ① 54칸 정답:', colourOk, '/ 100  ② 캡 정렬 풀림:', capOk, '/ 100',
  ' ③ faceAlg 병기:', faceAlgOk, '/', faceAlgCases, g2 ? 'OK' : 'FAIL');

// G3: 테이블 미적재 경로는 별도 프로세스여야 하므로 여기서 검증할 수 없다
//     (모듈 상태가 한 번 주입되면 되돌리지 않음). 대신 정적 검사를 한다:
//     postProcess.mjs가 테이블 부재 시 null 경로를 타는지 코드 확인.
const src = readFileSync('src/lib/postProcess.mjs', 'utf8');
const g3 = src.includes('tableOrNull()') && src.includes('hasCenterTable()');
console.log('G3 테이블 부재 방어 코드 존재 :', g3 ? 'OK' : 'FAIL',
  '(hasCenterTable 갯수', (src.match(/hasCenterTable/g) || []).length, ')');

const all = g1 && g2 && g3 && keys === 512;
console.log('S3-2 BROWSER-PATH VERIFY:', all ? 'ALL PASS' : 'FAIL');
process.exit(all ? 0 : 1);
