// S1 검증: 엔진 일관성 + 랜덤 20수 → 역순 20수 → 원상복귀 1000회
import {
  applyAlg, applyMove, inverseTokens, randomMoves, isSolved,
  solvedFacelets, solvedCenters, tokens, Cube,
  CORNER_FACELETS, EDGE_FACELETS, CENTER_FACELET, BASE_COLOR, FACES,
} from '../src/lib/cubeEngine.mjs';

let fails = 0;
const fail = (msg) => { fails++; console.log('FAIL ' + msg); };
const id = { facelets: solvedFacelets(), centers: solvedCenters() };

// ---- 0) facelet 테이블 정합 ----
{
  const all = [...CENTER_FACELET, ...CORNER_FACELETS.flat(), ...EDGE_FACELETS.flat()];
  if (all.length !== 54) fail('facelet table size ' + all.length);
  if (new Set(all).size !== 54) fail('facelet table not 54 unique');
  const s = new Cube().asString();
  for (let p = 0; p < 54; p++) {
    if (s[p] !== BASE_COLOR[p]) { fail('BASE_COLOR[' + p + ']=' + s[p] + '!=' + BASE_COLOR[p]); break; }
  }
  // 조각 자리 테이블이 실제 큐브 색과 맞는지: 푼 상태 asString에서
  // 모서리 i의 세 색 = cornerColor[i]와 일치해야 한다 (cubejs源码 cornerColor)
  const cornerColor = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
  for (let i = 0; i < 8; i++) {
    const got = CORNER_FACELETS[i].map((p) => s[p]).join('');
    if (got !== cornerColor[i]) fail('corner ' + i + ' facelets give ' + got + ' want ' + cornerColor[i]);
  }
  const edgeColor = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];
  for (let i = 0; i < 12; i++) {
    const got = EDGE_FACELETS[i].map((p) => s[p]).join('');
    if (got !== edgeColor[i]) fail('edge ' + i + ' facelets give ' + got + ' want ' + edgeColor[i]);
  }
}

// ---- 1) 군 법칙 ----
{
  const s = applyAlg(id.facelets, id.centers, "U U'");
  if (!isSolved(s.facelets, s.centers)) fail("U U' not identity");
}
{
  let s = applyAlg(id.facelets, id.centers, "U R U' R'");
  for (let i = 0; i < 5; i++) s = applyAlg(s.facelets, s.centers, "U R U' R'");
  if (!isSolved(s.facelets, s.centers)) fail("(U R U' R')^6 not identity");
}
{
  const s = applyAlg(id.facelets, id.centers, 'U2 U2');
  if (!isSolved(s.facelets, s.centers)) fail('U2 U2 not identity');
}
{
  for (const f of FACES) {
    const s4 = applyAlg(id.facelets, id.centers, `${f} ${f} ${f} ${f}`);
    if (!isSolved(s4.facelets, s4.centers)) fail(f + '^4 not identity centers=' + s4.centers.join(','));
    const s2 = applyAlg(id.facelets, id.centers, `${f}2 ${f}2`);
    if (!isSolved(s2.facelets, s2.centers)) fail(f + '2^2 not identity');
    const s1 = applyAlg(id.facelets, id.centers, `${f} ${f} ${f}`);
    const inv = applyAlg(id.facelets, id.centers, f + "'");
    if (JSON.stringify(s1) !== JSON.stringify(inv)) fail(f + '^3 != ' + f + "'");
  }
}
{
  // 18개 이동 각각이 54칸 순열을 유지
  for (const f of FACES) {
    for (const t of [f, f + "'", f + '2']) {
      const s = applyAlg(id.facelets, id.centers, t);
      const sorted = s.facelets.slice().sort((a, b) => a - b);
      if (!sorted.every((v, i) => v === i)) fail(t + ' breaks permutation');
    }
  }
}
{
  // inverse가 진짜 역: 랜덤 40수 + 역 = identity
  for (let t = 0; t < 50; t++) {
    const alg = randomMoves(40);
    const inv = inverseTokens(alg);
    const r = applyAlg(id.facelets, id.centers, alg.join(' ') + ' ' + inv.join(' '));
    if (!isSolved(r.facelets, r.centers)) { fail('inverse not inverse: ' + alg.join(' ')); break; }
  }
}
{
  // applyAlg == applyMove 반복 (재생 정본 1개)
  const alg = randomMoves(15);
  const a = applyAlg(id.facelets, id.centers, alg.join(' '));
  let b = { facelets: id.facelets.slice(), centers: id.centers.slice() };
  for (const tk of tokens(alg.join(' '))) b = applyMove(b.facelets, b.centers, tk);
  if (JSON.stringify(a) !== JSON.stringify(b)) fail('applyAlg != applyMove loop');
}

// ---- 1i) 중심 회전 규칙 (S1 범위: face turn만) ----
{
  const s = applyAlg(id.facelets, id.centers, 'U');
  const want = '90,0,0,0,0,0';
  if (s.centers.join(',') !== want) fail('U centers=' + s.centers.join(',') + ' want=' + want);
}
{
  const s = applyAlg(id.facelets, id.centers, "F'");
  const want = '0,0,270,0,0,0';
  if (s.centers.join(',') !== want) fail("F' centers=" + s.centers.join(',') + ' want=' + want);
}
{
  const s = applyAlg(id.facelets, id.centers, 'R2 L2');
  const want = '0,180,0,0,180,0';
  if (s.centers.join(',') !== want) fail('R2 L2 centers=' + s.centers.join(',') + ' want=' + want);
}
{
  // G5 (S3-0) 게이트 문구 갱신:
  //   S1 화면의 사용자 입력은 face turn 18종만 내보낸다 (pages/index.jsx MOVE_KEYS).
  //   슬라이스·통째 회전은 S1이 만들지 않는 입력이므로 여기서 막지 않는다
  //   (중심 모델이 S3-0에서 확정되어 M/x를 정상 계산한다).
  //   대신 "S1이 실제로 쓰는 이동은 face turn 18종뿐"임을 명시 검사한다.
  const S1_TOKENS = FACES.flatMap((f) => [f, f + "'", f + '2']);
  if (S1_TOKENS.length !== 18) fail('S1 move set size ' + S1_TOKENS.length);
  for (const t of S1_TOKENS) {
    const s = applyAlg(id.facelets, id.centers, t);
    // face turn: 자리 불변, 자기 면 각만 90*p
    const p = t.length === 1 ? 1 : (t[1] === '2' ? 2 : 3);
    const wantStr = FACES.map((g) => (g === t[0] ? (90 * p) % 360 : 0)).join(',');
    if (s.centers.join(',') !== wantStr) {
      fail('S1 token ' + t + ' centers=' + s.centers.join(',') + ' want=' + wantStr);
    }
    if (CENTER_FACELET.map((p) => s.facelets[p]).join(',') !== CENTER_FACELET.join(',')) {
      fail('S1 token ' + t + ' moved center slots');
    }
  }
  // 슬라이스는 S1 UI가 내보내지 않음을 실제 UI 테이블에서 확인 (pages/index.js BUTTON_MOVES)
  const { BUTTON_MOVES } = await import('../src/lib/net.mjs');
  if (BUTTON_MOVES.length !== 18) fail('UI move table size ' + BUTTON_MOVES.length);
  for (const t of BUTTON_MOVES) {
    if (!FACES.includes(t[0])) fail('UI emits non-face turn ' + t);
    if (t.length > 2) fail('UI emits wide/slice token ' + t);
  }
}

// ---- 2) S1 완료 판정: 랜덤 20수 → 역순 20수 → 원상복귀 1000회 ----
let roundTrips = 0;
const N = 1000;
for (let i = 0; i < N; i++) {
  const alg = randomMoves(20);
  const inv = inverseTokens(alg);
  const sc = applyAlg(id.facelets, id.centers, alg.join(' '));
  const back = applyAlg(sc.facelets, sc.centers, inv.join(' '));
  if (!isSolved(back.facelets, back.centers)) {
    if (fails < 12) fail('roundtrip ' + i + ': ' + alg.join(' ') + ' centers=' + back.centers.join(','));
  } else roundTrips++;
}

// ---- 3) 섞으면 실제로 섞임 ----
{
  const alg = randomMoves(20);
  const st = applyAlg(id.facelets, id.centers, alg.join(' '));
  if (isSolved(st.facelets, st.centers)) fail('random 20 produced solved state');
}

// ---- 4) 30수 후에도 54칸 순열 ----
{
  const alg = randomMoves(30);
  const st = applyAlg(id.facelets, id.centers, alg.join(' '));
  const sorted = st.facelets.slice().sort((a, b) => a - b);
  if (!sorted.every((v, i) => v === i)) fail('facelets not permutation after 30 moves');
}

console.log('facelet table + group law + center rule: fails=' + fails);
console.log('ROUNDTRIP random20 -> inv20 : pass=' + roundTrips + '/' + N);
console.log(fails === 0 ? 'S1 VERIFY: ALL PASS' : 'S1 VERIFY: FAILS=' + fails);
process.exit(fails === 0 ? 0 : 1);
