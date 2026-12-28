// S1 검증 2: localStorage 저장·복구 + 전개도 매핑 + UI 상태 흐름
import {
  applyMove, randomMoves, inverseTokens, isSolved, solvedFacelets, solvedCenters,
} from '../src/lib/cubeEngine.mjs';
import { saveState, loadState, clearState, makeMemoryStorage, STORAGE_KEY } from '../src/lib/storage.mjs';
import { NET_ROWS, netCells, BUTTON_MOVES, markDesignB, arrowForRotation } from '../src/lib/net.mjs';

let fails = 0;
const fail = (m) => { fails++; console.log('FAIL ' + m); };

// ---- 1) 저장·복구 왕복 ----
{
  const st = makeMemoryStorage();
  let cur = { facelets: solvedFacelets(), centers: solvedCenters() };
  const alg = randomMoves(25);
  for (const t of alg) cur = applyMove(cur.facelets, cur.centers, t);
  saveState(st, cur.facelets, cur.centers);
  const back = loadState(st);
  if (!back) fail('loadState null after save');
  else {
    if (JSON.stringify(back.facelets) !== JSON.stringify(cur.facelets)) fail('facelets mismatch after restore');
    if (JSON.stringify(back.centers) !== JSON.stringify(cur.centers)) fail('centers mismatch after restore');
  }
  // 키 이름 확인
  if (!st.getItem(STORAGE_KEY)) fail('storage key not written');
}

// ---- 2) 손상 데이터는 복구를 거부하고 null ----
{
  const st = makeMemoryStorage();
  const bad = [
    'not json',
    '{}',
    JSON.stringify({ facelets: [1, 2, 3] }),
    JSON.stringify({ facelets: Array(54).fill(0), centers: [0, 0, 0, 0, 0, 0] }), // 중복
    JSON.stringify({ facelets: Array.from({ length: 54 }, (_, i) => (i + 1) % 54), centers: [0, 0, 0, 0, 0, 45] }),
    JSON.stringify({ facelets: Array.from({ length: 53 }, (_, i) => i), centers: [0, 0, 0, 0, 0, 0] }),
    JSON.stringify({ facelets: Array.from({ length: 54 }, (_, i) => i), centers: [0, 90, 180, 270, 45, 0] }),
    JSON.stringify({ centers: [0, 0, 0, 0, 0, 0] }),
    JSON.stringify([1, 2, 3]),
    'null',
    '"astring"',
    JSON.stringify({ facelets: Array.from({ length: 54 }, (_, i) => String(i)), centers: [0, 0, 0, 0, 0, 0] }),
  ];
  let rejected = 0;
  for (const b of bad) {
    st.setItem(STORAGE_KEY, b);
    if (loadState(st) === null) rejected++;
    else fail('accepted bad payload: ' + b.slice(0, 60));
  }
  if (rejected !== bad.length) fail('reject count ' + rejected + '/' + bad.length);
  st.setItem(STORAGE_KEY, JSON.stringify({ facelets: Array.from({ length: 54 }, (_, i) => i), centers: [0, 0, 0, 0, 0, 0] }));
  if (loadState(st) === null) fail('valid payload rejected');
  console.log('storage rejects ' + rejected + '/' + bad.length + ' bad payloads, accepts valid payload');
}

// ---- 3) 빈 storage / clearState ----
{
  const st = makeMemoryStorage();
  if (loadState(st) !== null) fail('empty storage should return null');
  let cur = { facelets: solvedFacelets(), centers: solvedCenters() };
  const alg = randomMoves(12);
  for (const t of alg) cur = applyMove(cur.facelets, cur.centers, t);
  saveState(st, cur.facelets, cur.centers);
  clearState(st);
  if (loadState(st) !== null) fail('after clearState should return null');
}

// ---- 4) 저장된 상태로 복구 후 되돌리기 (UI 흐름: 섞기→저장→복구→되돌리기) ----
{
  const st = makeMemoryStorage();
  const alg = randomMoves(20);
  let cur = { facelets: solvedFacelets(), centers: solvedCenters() };
  for (const t of alg) cur = applyMove(cur.facelets, cur.centers, t);
  saveState(st, cur.facelets, cur.centers);
  const restored = loadState(st);
  const inv = inverseTokens(alg);
  let back = { facelets: restored.facelets, centers: restored.centers };
  for (const t of inv) back = applyMove(back.facelets, back.centers, t);
  if (!isSolved(back.facelets, back.centers)) fail('restore+undo not solved');
}

// ---- 5) 전개도 매핑: 54칸 전부 한 번씩, 십자가 배치 규칙 ----
{
  const seen = new Set();
  let cellCount = 0;
  for (const row of NET_ROWS) {
    for (const block of row) {
      const face = block[0];
      for (const cell of block.slice(1)) {
        cellCount++;
        seen.add(face + '-' + cell);
      }
    }
  }
  if (cellCount !== 54) fail('NET_ROWS has ' + cellCount + ' cells, want 54');
  if (seen.size !== 54) fail('NET_ROWS cells not unique: ' + seen.size);
  // 십자가 배치 (9행): 행0-2 = U, 행3-5 = L F R B, 행6-8 = D
  if (NET_ROWS.length !== 9) fail('NET_ROWS length = ' + NET_ROWS.length + ' want 9');
  const rowFaceSet = NET_ROWS.map((row) => row.map((b) => b[0]).sort().join(''));
  const wantRows = ['U', 'U', 'U', 'BFLR', 'BFLR', 'BFLR', 'D', 'D', 'D'];
  if (rowFaceSet.join('|') !== wantRows.join('|')) {
    fail('NET_ROWS faces = ' + rowFaceSet.join('|') + ' want ' + wantRows.join('|'));
  }
  // 면당 9칸
  const perFace = {};
  for (const row of NET_ROWS) for (const b of row) perFace[b[0]] = (perFace[b[0]] || 0) + b.length - 1;
  for (const f of ['U', 'R', 'F', 'D', 'L', 'B']) {
    if (perFace[f] !== 9) fail('face ' + f + ' has ' + perFace[f] + ' cells');
  }
}

// ---- 5b) netCells 9행×12열 렌더 정본 ----
{
  const rows = netCells();
  if (rows.length !== 9) fail('netCells rows = ' + rows.length + ' want 9');
  const idxs = new Set();
  let filled = 0;
  rows.forEach((row, ri) => {
    if (row.length !== 12) fail('row ' + ri + ' width ' + row.length);
    row.forEach((c) => {
      if (c) { filled++; idxs.add(c.idx); }
    });
  });
  if (filled !== 54) fail('netCells filled = ' + filled);
  if (idxs.size !== 54) fail('netCells idx unique = ' + idxs.size);
  for (let i = 0; i < 54; i++) if (!idxs.has(i)) fail('netCells missing idx ' + i);
  // 십자가 기하: U는 열 3-5, L 0-2, F 3-5, R 6-8, B 9-11, D 3-5
  const colOf = {};
  rows.forEach((row) => row.forEach((c, ci) => {
    if (!c) return;
    if (colOf[c.face] === undefined || ci < colOf[c.face]) colOf[c.face] = ci;
  }));
  const want = { U: 3, L: 0, F: 3, R: 6, B: 9, D: 3 };
  for (const f of Object.keys(want)) {
    if (colOf[f] !== want[f]) fail('face ' + f + ' starts col ' + colOf[f] + ' want ' + want[f]);
  }
  // 행 배치: 행0-2 = U, 행3-5 = L F R B, 행6-8 = D
  const rowFaces = rows.map((row) => [...new Set(row.filter(Boolean).map((c) => c.face))].sort().join(''));
  const wantRows = ['U', 'U', 'U', 'BFLR', 'BFLR', 'BFLR', 'D', 'D', 'D'];
  if (rowFaces.join('|') !== wantRows.join('|')) {
    fail('row faces = ' + rowFaces.join('|') + ' want ' + wantRows.join('|'));
  }
  // 중심 칸: 면당 cell 4 하나
  const centers = new Set();
  rows.forEach((row) => row.forEach((c) => { if (c && c.cell === 4) centers.add(c.face); }));
  if (centers.size !== 6) fail('center cells = ' + centers.size);
}

// ---- 6) 18개 버튼 명세 ----
{
  if (BUTTON_MOVES.length !== 18) fail('buttons = ' + BUTTON_MOVES.length + ' want 18');
  const want = new Set(['U', "U'", 'U2', 'D', "D'", 'D2', 'F', "F'", 'F2',
    'B', "B'", 'B2', 'L', "L'", 'L2', 'R', "R'", 'R2']);
  for (const t of BUTTON_MOVES) if (!want.has(t)) fail('unexpected button ' + t);
  for (const t of want) if (!BUTTON_MOVES.includes(t)) fail('missing button ' + t);
  // 모든 버튼이 엔진에서 예외 없이 동작
  for (const t of BUTTON_MOVES) {
    try { applyMove(solvedFacelets(), solvedCenters(), t); }
    catch (e) { fail('button ' + t + ' throws: ' + e.message); }
  }
}

// ---- 7) 도안 ㄴ 라벨: 54칸 전부 다른 숫자 1~54 ----
{
  const labels = new Set();
  for (let p = 0; p < 54; p++) labels.add(markDesignB(p, false));
  if (labels.size !== 54) fail('design B labels unique = ' + labels.size);
  const nums = [...labels].map(Number).sort((a, b) => a - b);
  if (nums[0] !== 1 || nums[53] !== 54) fail('design B range ' + nums[0] + '..' + nums[53]);
  // 중심 화살표는 회전각 4종 모두 다른 기호
  const arrows = new Set([0, 90, 180, 270].map(arrowForRotation));
  if (arrows.size !== 4) fail('arrow symbols unique = ' + arrows.size);
}

// ---- 8) 랜덤 저장 200회: save→load 왕복 완전 일치 ----
{
  const st = makeMemoryStorage();
  let ok = 0;
  for (let i = 0; i < 200; i++) {
    const alg = randomMoves(4 + Math.floor(Math.random() * 30));
    let cur = { facelets: solvedFacelets(), centers: solvedCenters() };
    for (const t of alg) cur = applyMove(cur.facelets, cur.centers, t);
    saveState(st, cur.facelets, cur.centers);
    const b = loadState(st);
    if (b && JSON.stringify(b) === JSON.stringify({ facelets: cur.facelets, centers: cur.centers })) ok++;
    else fail('save/load roundtrip ' + i);
  }
  console.log('STORAGE roundtrip: ' + ok + '/200');
}

console.log(fails === 0 ? 'S1 STORAGE/NET VERIFY: ALL PASS' : 'S1 STORAGE/NET VERIFY: FAILS=' + fails);
process.exit(fails === 0 ? 0 : 1);
