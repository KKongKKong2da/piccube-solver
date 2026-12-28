// 검증 스크립트 러너 (진단 포함): stdout/stderr/exit/code 모두 out 파일에 기록
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const script = process.argv[2];
const outFile = process.argv[3] || path.join('_out', path.basename(script).replace(/\.mjs$/, '') + '.txt');
const r = spawnSync(process.execPath, [script], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const body =
  'EXIT=' + r.status +
  '\n--- STDOUT ---\n' + (r.stdout || '') +
  '\n--- STDERR ---\n' + (r.stderr || '') +
  (r.error ? '\n--- SPAWN ERROR ---\n' + r.error.stack : '');
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, body, 'utf8');
// stdout에도 앞부분 요약
console.log((r.stdout || '').slice(0, 200));
console.log((r.stderr || '').slice(0, 2000));
console.log('EXIT=' + r.status + ' -> ' + outFile);
