// verify_s5 실행 래퍼 (stdout 삼킴·인자 인용 문제 회피)
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const ROOT = 'C:/Users/PRINCESS-PC/Documents/piccube-solver';
const OUTDIR = ROOT + '/_out';
const ALIVE = OUTDIR + '/_spawn_alive.txt';
const script = process.argv[2];
const outFile = process.argv[3];
const ms = Number(process.argv[4] || 100000);
fs.mkdirSync(OUTDIR, { recursive: true });
fs.writeFileSync(ALIVE, 'alive ' + script + ' -> ' + outFile, 'utf8');
const r = spawnSync(process.execPath, [script], { cwd: ROOT, encoding: 'utf8', maxBuffer: 128 * 1024 * 1024, timeout: ms });
fs.writeFileSync(outFile,
  'status=' + r.status + ' signal=' + r.signal + '\n--- STDOUT ---\n' + (r.stdout || '')
  + '\n--- STDERR ---\n' + (r.stderr || '') + '\n' + (r.error ? r.error.stack : ''), 'utf8');
fs.writeFileSync(ALIVE, 'done ' + script + ' status=' + r.status + ' signal=' + r.signal, 'utf8');
