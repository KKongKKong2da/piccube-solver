const { execSync } = require('node:child_process');
const fs = require('node:fs');
const dir = 'C:/Users/PRINCESS-PC/Documents/piccube-solver';
const out = dir + '/out_build.txt';
try {
  const o = execSync('npm.cmd run build', { cwd: dir, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 240000 });
  fs.writeFileSync(out, o, 'utf8');
  console.log('BUILD OK');
} catch (e) {
  fs.writeFileSync(out, (e.stdout || '') + '\nSTDERR\n' + (e.stderr || ''), 'utf8');
  console.log('BUILD FAIL exit=' + (e.status === undefined ? '?' : e.status));
}
