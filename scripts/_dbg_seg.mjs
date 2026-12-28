// cubejs의 move 파서 토큰 지원 범위 확인
import { readFileSync } from 'node:fs';
const s = readFileSync('C:/Users/PRINCESS-PC/Documents/piccube-solver/node_modules/cubejs/lib/cube.js', 'utf8');
const i = s.indexOf('Invalid move');
console.log(s.slice(i - 2400, i + 60));
