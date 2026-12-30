// 검증 스크립트 실행 러너: node scripts/_go.mjs <script.mjs> [out.txt]
// - 결과를 _out/<name>.txt에 UTF-8로 기록
// - stdout도 같이 printing (PowerShell가 삼켜도 파일이 정본)
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const script = process.argv[2];
const name = path.basename(script).replace(/\.mjs$/, '').replace(/\.js$/, '');
const outFile = process.argv[3] || path.join('_out', name + '.txt');
const r = spawnSync(process.execPath, [script], {
  cwd: __dirname + '/..',
  encoding: 'utf8',
  maxBuffer: 64 * 1024 * 1024,
});
fs.mkdirSync(path.dirname(outFile), { recursive: true });
const body =
  'EXIT=' + r.status + '\n--- STDOUT ---\n' + (r.stdout || '') +
  '\n--- STDERR ---\n' + (r.stderr || '') +
  (r.error ? '\n--- SPAWN ERROR ---\n' + r.error.stack : '');
fs.writeFileSync(outFile, body, 'utf8');
console.log('EXIT=' + r.status + ' -> ' + outFile);
