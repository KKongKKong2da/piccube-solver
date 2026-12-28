// next build 실행 후 결과를 파일에 기록
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const r = spawnSync(process.execPath, ['node_modules/next/dist/bin/next', 'build'], {
  encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
});
fs.writeFileSync('_out/build.txt',
  'EXIT=' + r.status + '\nOUT:\n' + (r.stdout || '') + '\nERR:\n' + (r.stderr || '') +
  (r.error ? '\nSPAWN ERROR:\n' + r.error.stack : ''), 'utf8');
