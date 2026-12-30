// 프리뷰 서버를 백그라운드(detached)로 띄우고 pid 기록
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const ROOT = 'C:/Users/PRINCESS-PC/Documents/piccube-solver';
const port = process.argv[2] || '4173';
const child = spawn(process.execPath, [ROOT + '/scripts/serve_out.mjs', port], {
  cwd: ROOT, detached: true, stdio: 'ignore',
});
child.unref();
fs.writeFileSync(ROOT + '/_out/_serve_pid.txt', 'pid=' + child.pid + ' port=' + port, 'utf8');
