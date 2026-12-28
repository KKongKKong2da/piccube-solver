// 정본 테이블을 public 사본으로 동기화 (Next.js 정적 export가 public/를 out/으로 복사)
// run: node scripts/sync_public_table.mjs  (build 전 필수, npm run prebuild에 연결)

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';

const MASTER = 'data/center-orient-table.json';
const TARGET = 'public/center-orient-table.json';

const body = readFileSync(MASTER, 'utf8');
const parsed = JSON.parse(body);
const keys = Object.keys(parsed.table || {});
if (keys.length !== 512) {
  console.log('FAIL: 정본 키 수', keys.length, '(기대 512)');
  process.exit(1);
}
mkdirSync('public', { recursive: true });
writeFileSync(TARGET, body, 'utf8');
console.log('동기화:', TARGET, '(키', keys.length, ', bytes', Buffer.byteLength(body), ')',
  existsSync(TARGET) ? 'OK' : 'FAIL');
