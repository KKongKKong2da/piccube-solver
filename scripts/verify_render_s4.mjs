// S4 렌더 검증: 정적 빌드 산출물에 입력 화면·풀이 화면 뼈대가 그려졌는지
//
// 검사 (next build output:'export'의 out/index.html, out/practice.html)
//   R1 두 화면 라우트 존재 (index = 입력·풀이, practice = S1 연습기)
//   R2 입력 화면에 정답 지도 라벨 1~54 (중심 6칸은 화살표) + "내 큐브" 격자 54칸
//   R3 입력 화면에 검증·풀기 버튼 라벨, 중심 각 버튼 6종(U R F D L B)
//   R4 정적 HTML의 격자 칸 개수 = 54 (빈 칸 제외), 면 클래스 6종
//   R5 practice 화면은 18개 이동 버튼 유지 (S1 게이트)
//
// 화면 로직 자체(node로 가능한 전부)는 verify_s4.mjs가 검사한다.
// 이 파일은 "렌더 뼈대가 실제로 빌드 산출물에 존재"만 확인한다.

import { readFileSync, existsSync } from 'node:fs';
const dir = 'C:/Users/PRINCESS-PC/Documents/piccube-solver';
let fails = 0;
const fail = (m) => { fails++; console.log('FAIL ' + m); };

const read = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : null);

const index = read(dir + '/out/index.html');
const practice = read(dir + '/out/practice.html');

if (!index) fail('out/index.html missing (S4 입력·풀이 화면)');
if (!practice) fail('out/practice.html missing (S1 연습기 화면)');

if (index) {
  // R2/R4: 정답 지도의 숫자 라벨 (도안 ㄴ: 중심 6칸 = ⬆, 나머지 48칸 = 1~54)
  const marks = new Set();
  for (const m of index.matchAll(/<span class="mark">([^<]{1,3})<\/span>/g)) marks.add(m[1]);
  const centerFacelets = [4, 13, 22, 31, 40, 49];
  const expected = new Set();
  for (let p = 0; p < 54; p++) if (!centerFacelets.includes(p)) expected.add(String(p + 1));
  let nums = 0;
  for (const lab of expected) if (marks.has(lab)) nums++;
  console.log('R2 지도 숫자 라벨:', nums, '/', expected.size, '(중심 6칸은 화살표)');
  if (nums !== expected.size) {
    fail('지도 라벨 누락: ' + [...expected].filter((l) => !marks.has(l)).join(','));
  }
  const arrows = ['\u2b06', '\u27a1', '\u2b07', '\u2b05'].filter((a) => marks.has(a));
  console.log('R2 중심 화살표 기호:', arrows.length, '(' + arrows.join(' ') + ')');
  if (!arrows.includes('\u2b06')) fail('중심 정방향 화살표(⬆)가 렌더에 없음');

  // R4: 격자 칸 54 (cell 클래스, blank 제외)
  const cells = (index.match(/class="cell face[U RFDLB]/g) || []).length
    + (index.match(/class="cell face/g) || []).length;
  const cellCount = new Set();
  let cnt = 0;
  for (const m of index.matchAll(/class="cell (blank|face[U RFDLB]+)/g)) {
    if (m[1] !== 'blank') cnt++;
  }
  void cells; void cellCount;
  console.log('R4 격자 칸(빈 칸 제외):', cnt);
  // 입력 화면은 격자 2개(정답 지도 54 + 내 큐브 54) = 108
  if (cnt !== 108) fail('입력 화면 격자 칸 ' + cnt + ' (기대 108 = 지도 54 + 내 큐브 54)');
  for (const f of ['U', 'R', 'F', 'D', 'L', 'B']) {
    if (!index.includes('face' + f)) fail('face class missing: ' + f);
  }

  // R3: 버튼·문구
  for (const label of ['전개도 입력', '풀이', '정답으로 채우기', '전체 지우기', '풀기',
    '정답 지도', '내 큐브']) {
    if (!index.includes(label)) fail('입력 화면 문구 누락: ' + label);
  }
  const centerBtns = ['U', 'R', 'F', 'D', 'L', 'B'].filter(
    (f) => new RegExp('>[ \\s]*' + f + ' \\u2b06? ?0\\u00b0|>' + f + ' .*0\\u00b0').test(index) ||
      index.includes('>\n' + f) || index.includes('>' + f)
  );
  console.log('R3 중심 각 버튼 면 라벨 확인:', centerBtns.join(','));
  if (centerBtns.length < 6) fail('중심 각 버튼 면 라벨 ' + centerBtns.length + '/6');
  // 내 큐브의 미매핑 표시 '?'
  const qCount = (index.match(/<span class="mark">\?<\/span>/g) || []).length;
  console.log('R2 내 큐브 미매핑 표시(?):', qCount);
  if (qCount !== 54) fail('내 큐브 초기 미매핑 칸 ' + qCount + ' (기대 54)');
}

if (practice) {
  const btns = new Set();
  for (const m of practice.matchAll(/class="move">([^<]+)</g)) btns.add(m[1]);
  console.log('R5 practice 이동 버튼:', btns.size);
  if (btns.size !== 18) fail('practice 버튼 ' + btns.size + ' (기대 18)');
  for (const label of ['섞기', '되돌리기', '초기화']) {
    if (!practice.includes(label)) fail('practice 버튼 문구 누락: ' + label);
  }
}

console.log(fails === 0 ? 'S4 RENDER BUILD VERIFY: ALL PASS' : 'S4 RENDER BUILD VERIFY: FAILS=' + fails);
process.exit(fails === 0 ? 0 : 1);
