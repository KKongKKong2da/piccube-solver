// 검증 스크립트를 백그라운드로 실행하고 출력을 UTF-8로 저장하는 러너
// (PowerShell 리다이렉트는 UTF-16이라 console 출력이 깨진다)
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const script = process.argv[2];
const outFile = process.argv[3];
let out = '';
let code = 0;
try {
  out = execFileSync(process.execPath, [script], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
} catch (e) {
  code = e.status === undefined ? 1 : e.status;
  out = (e.stdout || '') + '\nSTDERR:\n' + (e.stderr || '') + '\nEXIT=' + code;
}
fs.writeFileSync(outFile, out, 'utf8');
console.log('runner exit=' + code + ' -> ' + outFile);
process.exit(0);
