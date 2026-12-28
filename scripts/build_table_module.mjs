// data/center-orient-table.json (정본) → data/center-table.mjs (브라우저 번들용)
// 이유: postProcess.mjs는 브라우저에서 돌린다. node:fs readFileSync는
//       Next.js 정적 export에서 동작하지 않으므로 테이블을 ES 모듈로 변환한다.
//       json이 정본이고 mjs는 산출물이다. scripts/verify_table_module.mjs로 항등 확인한다.

import { readFileSync, writeFileSync } from 'node:fs';

const json = JSON.parse(readFileSync('data/center-orient-table.json', 'utf8'));
const body = JSON.stringify(json);
writeFileSync(
  'data/center-table.mjs',
  '// 자동 생성: scripts/build_table_module.mjs\n' +
  '// 정본: data/center-orient-table.json (이 파일과 항등, verify_table_module.mjs로 확인)\n' +
  'export const CENTER_TABLE = ' + body + ';\n',
  'utf8'
);
console.log('생성: data/center-table.mjs (키', Object.keys(json.table).length, '종)');
