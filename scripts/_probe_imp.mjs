import fs from 'node:fs';
const out = 'C:/Users/PRINCESS-PC/Documents/piccube-solver/_out/imp.txt';
try {
  const m = await import('../src/lib/pieceModel.mjs');
  fs.writeFileSync(out, 'ok ' + Object.keys(m).join(','), 'utf8');
} catch (e) {
  fs.writeFileSync(out, 'ERR ' + (e && e.stack), 'utf8');
}
