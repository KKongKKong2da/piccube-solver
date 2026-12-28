const { spawn } = require('node:child_process');
const fs = require('node:fs');
const script = process.argv[2];
const out = process.argv[3];
const child = spawn(process.execPath, [script], { stdio: ['ignore', 'pipe', 'pipe'] });
let so = '', se = '';
child.stdout.on('data', (d) => { so += d.toString('utf8'); });
child.stderr.on('data', (d) => { se += d.toString('utf8'); });
child.on('exit', (code) => {
  fs.writeFileSync(out, so + (se ? '\nSTDERR:\n' + se : '') + '\nEXIT=' + code, 'utf8');
});
