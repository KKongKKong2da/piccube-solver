// 솔버 후보 API·정확도 측정 (min2phase, cube-solver) — CommonJS
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire('C:/Users/PRINCESS-PC/Documents/piccube-solver/');
const dir = 'C:/Users/PRINCESS-PC/Documents/piccube-solver';
const lines = [];
const flush = () => writeFileSync(dir + '/out_pkgs.txt', lines.join('\n') + '\n', 'utf8');
const log = (s) => { lines.push(s); flush(); };

log('START');

// ---- 1) min2phase ----
try {
  const t0 = Date.now();
  const M = require('min2phase');
  log('[min2phase] type=' + typeof M + ' keys=' + Object.keys(M).slice(0, 12).join(',') + ' loadMs=' + (Date.now() - t0));
  const shape = (v) => typeof v + (v && typeof v === 'object' ? '{' + Object.keys(v).slice(0, 8).join(',') + '}' : '');
  for (const k of Object.keys(M).slice(0, 12)) log('  M.' + k + '=' + shape(M[k]));
  if (typeof M === 'function') log('  M proto=' + Object.getOwnPropertyNames(M.prototype || {}).join(','));
  if (M.default) log('  M.default type=' + typeof M.default + ' keys=' + Object.keys(M.default).slice(0, 12).join(','));
} catch (e) { log('[min2phase] FAILED: ' + e.message.split('\n')[0]); }

// ---- 2) cube-solver ----
try {
  const t0 = Date.now();
  const CS = require('cube-solver');
  log('[cube-solver] type=' + typeof CS + ' keys=' + Object.keys(CS).slice(0, 12).join(',') + ' loadMs=' + (Date.now() - t0));
  for (const k of Object.keys(CS).slice(0, 12)) {
    const v = CS[k];
    log('  CS.' + k + '=' + typeof v + (v && typeof v === 'object' && v !== null ? '{' + Object.keys(v).slice(0, 8).join(',') + '}' : ''));
  }
  if (typeof CS === 'function') log('  CS proto=' + Object.getOwnPropertyNames(CS.prototype || {}).join(','));
} catch (e) { log('[cube-solver] FAILED: ' + e.message.split('\n')[0]); }

log('DONE');
flush();
