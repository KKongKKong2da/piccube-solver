// S3-1 테이블 적재 (정본: data/center-orient-table.json, 512키 · 565KB)
//
// 테이블이 크므로 번들에 인라인하지 않고 런타임에 주입한다.
//   - 브라우저: pages/index.js가 /center-orient-table.json 을 fetch해 setCenterTable
//   - node 검증: 스크립트가 readFileSync한 JSON을 setCenterTable
// 조회·조립 로직은 postProcess.mjs 한 곳에만 있다 (규칙 4).

let TABLE = null;

export function setCenterTable(json) {
  const table = json && json.table;
  if (!table || typeof table !== 'object') throw new Error('center table: bad payload');
  const keys = Object.keys(table);
  if (!keys.length) throw new Error('center table: empty');
  TABLE = table;
  return keys.length;
}

export function getCenterTable() {
  if (!TABLE) throw new Error('center table not loaded (call setCenterTable first)');
  return TABLE;
}

export const hasCenterTable = () => TABLE !== null;
