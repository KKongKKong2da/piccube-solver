import { readFileSync } from 'node:fs';
const s = readFileSync('C:/Users/PRINCESS-PC/Documents/piccube-solver/scripts/verify_s1.mjs', 'utf8');
const i = s.indexOf('G5 (S3-0)');
console.log('idx', i);
console.log(s.slice(i - 260, i + 1500));
