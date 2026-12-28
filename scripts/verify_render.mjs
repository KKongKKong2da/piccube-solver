// S1 검증 3: 정적 빌드 산출물에 54칸 전개도가 실제로 포함되는지
import { readFileSync, existsSync } from 'node:fs';
const dir = 'C:/Users/PRINCESS-PC/Documents/piccube-solver';
let fails = 0;
const fail = (m) => { fails++; console.log('FAIL ' + m); };

const htmlPath = dir + '/out/practice.html';
if (!existsSync(htmlPath)) { fail('out/practice.html missing (S1 연습기 화면, next build export)'); }
else {
  const html = readFileSync(htmlPath, 'utf8');
  // 54칸 마크: 도안 ㄴ의 1~54가 정적 HTML에 그려졌는가 (SSR 정적 마크)
  const marks = new Set();
  for (const m of html.matchAll(/<span class="mark">([^<]{1,3})<\/span>/g)) marks.add(m[1]);
  console.log('static marks in HTML = ' + marks.size + ' unique');
  // 1~54 전부 + 화살표 4종
  // 도안 ㄴ: 푼 상태 렌더는 중심 6칸(정답 facelet 4,13,22,31,40,49)이 화살표,
  // 나머지 48칸만 숫자 라벨(조각+1)을 가진다.
  const centerFacelets = [4, 13, 22, 31, 40, 49];
  const expectedLabels = new Set();
  for (let p = 0; p < 54; p++) if (!centerFacelets.includes(p)) expectedLabels.add(String(p + 1));
  let nums = 0;
  for (const lab of expectedLabels) if (marks.has(lab)) nums++;
  console.log('numeric marks present = ' + nums + '/' + expectedLabels.size + ' (54칸 - 중심 6)');
  if (nums !== expectedLabels.size) {
    const missing = [...expectedLabels].filter((l) => !marks.has(l));
    fail('numeric marks missing: ' + missing.join(','));
  }
  const arrows = ['\u2b06', '\u27a1', '\u2b07', '\u2b05'].filter((a) => marks.has(a));
  console.log('arrow symbols present = ' + arrows.length + ' (' + arrows.join('') + ')');
  // 18개 버튼 라벨
  const btns = new Set();
  for (const m of html.matchAll(/class="move">([^<]+)</g)) btns.add(m[1]);
  console.log('move buttons rendered = ' + btns.size);
  if (btns.size !== 18) fail('buttons rendered = ' + btns.size + ' want 18');
  // 섞기/되돌리기/초기화 버튼
  for (const label of ['섞기', '되돌리기', '초기화']) {
    if (!html.includes(label)) fail('button label missing: ' + label);
  }
  // 면 클래스 6종
  for (const f of ['U', 'R', 'F', 'D', 'L', 'B']) {
    if (!html.includes('face' + f)) fail('face class missing: ' + f);
  }
}
console.log(fails === 0 ? 'S1 RENDER BUILD VERIFY: ALL PASS' : 'S1 RENDER BUILD VERIFY: FAILS=' + fails);
process.exit(fails === 0 ? 0 : 1);
