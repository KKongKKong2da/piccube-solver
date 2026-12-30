// 검증 스크립트 로거: console.log 출력을 OUTFILE 환경변수 파일에도 기록한다.
//   사용: 스크립트 최상단에  import '../scripts/_logto.mjs';  (상대 경로 맞게)
//         실행: $env:OUTFILE='C:/abs/out.txt'; node 스크립트
// process.exit()가 호출되어도 exit 이벤트에서 버퍼를 쓴다.
import fs from 'node:fs';

const outFile = process.env.OUTFILE;
const buf = [];
const orig = console.log.bind(console);
console.log = (...args) => {
  const line = args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ');
  buf.push(line);
  orig(line);
};
let written = false;
const flush = (code) => {
  if (!outFile || written) return;
  written = true;
  try {
    fs.mkdirSync(outFile.replace(/\\/g, '/').split('/').slice(0, -1).join('/'), { recursive: true });
    fs.writeFileSync(outFile, 'EXIT=' + code + '\n' + buf.join('\n') + '\n', 'utf8');
  } catch (e) {
    orig('LOGWRITE FAIL ' + (e && e.message));
  }
};
process.on('exit', flush);
// process.exit()를 명시 호출하는 스크립트에서도 확실히 쓰도록 감싸서 기록
const realExit = process.exit.bind(process);
process.exit = (code) => { flush(code === undefined ? 0 : code); realExit(code === undefined ? 0 : code); };
process.on('uncaughtException', (e) => {
  buf.push('UNCAUGHT ' + (e && e.stack));
  flush(1);
  process.exit(1);
});
process.on('unhandledRejection', (e) => {
  buf.push('UNHANDLED ' + (e && (e.stack || e.message)));
  flush(1);
  process.exit(1);
});
