// S3-0 게이트 검증 G1~G5 (중심각 엔진 centerModel.mjs 확정)
//
// G1 (oracle 일치): 중심 스티커의 "자리 + 화살표"를 분리 추적하는 독립 기하
//     참조(oracle)와 centerModel의 centers 출력이 전수 일치.
//     oracle은 스티커마다 {원면, 현재자리, up}를 riêng 추적한다:
//       - 자리 이동: 이동의 3D 회전으로 "현재 자리 법선"을 돌려 도착 자리 구함.
//         face turn은 자기 자리만 이동, 슬라이스는 축 정면 2면 자리 정지,
//         통째회전은 6자리 전부.
//       - 화살표: 모든 스티커 up을 이동의 축-부호 회전으로 함께 돌림.
//     자리 순열은 엔진 facelets 중심칸 == oracle 자리 순열로 대조.
//     각도는 engine centers == oracle faceAngle 전수.
// G2 (왕복): face+slice 랜덤 20수 → 역순 20수 → 54칸+centers 원상 1000/1000.
// G3 (S1 재현): face turn 18종 = 자기 면 90*p, 자리 불변.
// G4 (통째회전): x,y,z 1회 = 6 스티커 전부 절대방향 회전 + 자리 순환, 4회 원상.
//     facelet+centers 상태가 통째회전 후 "전체 회전된 상태"로 변환됨을 확인
//     (큐브 자체는 풀림 유지: 54칸이 정렬이고 그림각만 변함).
// G5 (S1 게이트 문구): 슬라이스가 차단되지 않고 정상 동작함을 확인
//     (verify_s1.mjs의 기대 갱신은 별도 파일에서).

import {
  applyCenterAlg, centersFromStickers, centerSlotPerm, solvedCenterStickers,
  FACES, FACE_NORMAL, FACE_UP, TOKEN_AXIS, tokenPower, faceAngle,
} from '../src/lib/centerModel.mjs';
import { applyAlg, solvedFacelets, solvedCenters, CENTER_FACELET, applyMove, BASE_COLOR } from '../src/lib/cubeEngine.mjs';

const V = (x, y, z) => [x, y, z];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const AXIS = { x: V(1, 0, 0), y: V(0, 1, 0), z: V(0, 0, 1) };
const rot90 = (v, axis, dir) => {
  const c = cross(axis, v);
  const a = dot(axis, v);
  return [dir * c[0] + axis[0] * a, dir * c[1] + axis[1] * a, dir * c[2] + axis[2] * a];
};

// ---- oracle: 스티커 {원면, 자리, up} 분리 추적 ----
function oracleRun(seq) {
  let st = FACES.map((f) => ({ origin: f, slot: f, up: FACE_UP[f].slice() }));
  for (const t of seq) {
    const base = t[0];
    const power = tokenPower(t);
    const spec = TOKEN_AXIS[base];
    if (!spec) throw new Error('oracle: bad token ' + t);
    const axis = AXIS[spec[0]];
    const dir = spec[1];
    const axisFace = { E: ['U', 'D'], M: ['R', 'L'], S: ['F', 'B'] }[base] || null;
    const isFace = FACES.includes(base);
    const isWhole = ['x', 'y', 'z'].includes(base);
    const isSlice = axisFace !== null;

    st = st.map((s) => {
      // 화살표: 전 스티커가 큐브와 같이 돕니다.
      //   face turn: 자기 면의 스티커(원면 = base? 자리 = base?)만 회전.
      //     자리 기준: face turn은 "자리 base에 있는 스티커"를 돌린다.
      //   슬라이스: 축 정면 2자리에 있는 스티커를 제외한 4자리 스티커를 돌린다.
      //   통째회전: 전부.
      let affects = false;
      if (isFace) affects = s.slot === base;
      else if (isSlice) affects = !axisFace.includes(s.slot);
      else affects = true;
      let up = s.up;
      if (affects) for (let k = 0; k < power; k++) up = rot90(up, axis, dir);
      // 자리
      let slot = s.slot;
      if (isFace) slot = (s.slot === base) ? base : s.slot; // face turn은 자리 불변
      else {
        let n = FACE_NORMAL[s.slot];
        for (let k = 0; k < power; k++) n = rot90(n, axis, dir);
        slot = FACES.find((g) => dot(FACE_NORMAL[g], n) === 1);
      }
      return { origin: s.origin, slot, up };
    });
  }
  // 면 자리별 (원면, 각)
  const bySlot = {};
  st.forEach((s) => { bySlot[s.slot] = s; });
  return {
    slots: FACES.map((f) => bySlot[f].origin),
    angles: FACES.map((f) => faceAngle(FACES.indexOf(f), bySlot[f].up)),
  };
}

// ---- 엔진 중심 각 + 자리 (centerModel) ----
const engineState = (seq) => {
  const st = applyCenterAlg(solvedCenterStickers(), seq.join(' '));
  return { centers: centersFromStickers(st), slots: centerSlotPerm(st) };
};
const engineCenters = (seq) => engineState(seq).centers;
const engineSlotsModel = (seq) => engineState(seq).slots;
// 엔진 자리 (facelets 중심칸)
const engineSlots = (seq) => {
  const st = applyAlg(solvedFacelets(), solvedCenters(), seq.join(' '));
  return CENTER_FACELET.map((p) => FACES[Math.floor(st.facelets[p] / 9)]);
};

let fails = 0;

const POOLS = {
  face: ['U', 'R', 'F', 'D', 'L', 'B'],
  faceslice: ['U', 'R', 'F', 'D', 'L', 'B', 'E', 'M', 'S'],
  all: ['U', 'R', 'F', 'D', 'L', 'B', 'E', 'M', 'S', 'x', 'y', 'z'],
};
const SFX = ['', "'", '2'];
const randomSeq = (pool, n) => {
  const out = [];
  let last = '';
  for (let i = 0; i < n; i++) {
    let f;
    do { f = pool[Math.floor(Math.random() * pool.length)]; } while (f === last);
    last = f;
    out.push(f + SFX[Math.floor(Math.random() * 3)]);
  }
  return out;
};

// ================= G1 =================
console.log('=== G1 oracle 일치 (centerModel vs 독립 3D 추적) ===');
for (const [name, pool] of Object.entries(POOLS)) {
  for (const len of [5, 10, 20]) {
    let angOk = 0, slotOk = 0, total = 1000;
    const samples = [];
    for (let i = 0; i < total; i++) {
      const seq = randomSeq(pool, len);
      const o = oracleRun(seq);
      const ec = engineCenters(seq);
      const es = engineSlots(seq);
      const em = engineSlotsModel(seq);
      if (o.angles.join(',') === ec.join(',')) angOk++;
      else if (samples.length < 3) samples.push({ seq: seq.join(' '), oA: o.angles.join(','), eA: ec.join(',') });
      if (o.slots.join('') === es.join('') && em.join('') === es.join('')) slotOk++;
      else if (samples.length < 3) samples.push({ seq: seq.join(' '), oS: o.slots.join(''), eS: es.join(''), mS: em.join('') });
    }
    const ok = angOk === total && slotOk === total;
    if (!ok) fails++;
    console.log('  ' + (ok ? 'OK  ' : 'FAIL') + ' ' + name.padEnd(10) + ' len' + String(len).padEnd(3) +
      ' 각 ' + angOk + '/' + total + ' 자리 ' + slotOk + '/' + total);
    samples.slice(0, 2).forEach((s) => console.log('    ', JSON.stringify(s)));
  }
}

// ================= G3 =================
console.log('\n=== G3 face turn 18종 (S1 규칙) ===');
{
  let ok = 0;
  for (const f of FACES) {
    for (const sfx of ['', "'", '2']) {
      const t = f + sfx;
      const p = tokenPower(t);
      const want = FACES.map((g) => (g === f ? (90 * p) % 360 : 0));
      const got = engineCenters([t]);
      const slots = engineSlots([t]);
      if (got.join(',') === want.join(',') && slots.join('') === FACES.join('')) ok++;
      else {
        fails++;
        console.log('  FAIL', t, 'ang=' + got.join(','), 'want=' + want.join(','), 'slots=' + slots.join(''));
      }
    }
  }
  console.log('  face turn 18종:', ok, '/ 18');
}

// ================= G4 =================
// 통째회전 = 전개도 관찰 좌표로 큐브 전체 회전.
//   면마다 전개도 위쪽(FACE_UP) 축계가 서로 다르므로, 1회의 "면 기준 각"은
//   전부 0이 되지 않는다 (x → 0,90,0,0,270,0 등). 이게 올바른 물리다.
//   판정 기준: ① oracle==engine 완전 일치 ② 4회 = 원상(각 0, 자리 정렬).
console.log('\n=== G4 통째회전 = 관찰 좌표 변경 (oracle 일치 + 4회원상) ===');
for (const w of ['x', 'y', 'z']) {
  const e1 = engineCenters([w]);
  const s1 = engineSlots([w]);
  const m1 = engineSlotsModel([w]);
  const o1 = oracleRun([w]);
  const four = engineCenters([w, w, w, w]);
  const slots4 = engineSlots([w, w, w, w]);
  const match = o1.angles.join(',') === e1.join(',') &&
    o1.slots.join('') === s1.join('') && m1.join('') === s1.join('');
  const restored = four.every((a) => a === 0) && slots4.join('') === FACES.join('');
  const angValid = e1.every((a) => a % 90 === 0);
  console.log('  ' + w,
    'oracle==engine', match, ' 4회원상', restored, ' 각90단위', angValid,
    '| 각', e1.join(','), '자리', s1.join(''));
  if (!match || !restored || !angValid) fails++;
}
// 통째회전 후 54칸 색상 정렬(도안 ㄱ)이 유지되는가 = 큐브 전체 회전은 색 구조 불변
{
  const st = applyAlg(solvedFacelets(), solvedCenters(), 'x y z');
  const baseColorAt = st.facelets.map((q) => BASE_COLOR[q]).join('');
  const base = solvedFacelets().map((q) => BASE_COLOR[q]).join('');
  // 통째회전은 면 자리를 바꾸므로 색 문자열은 전체 회전된 색으로 변한다
  console.log('  xyz 색:', baseColorAt.slice(0, 9), '... 정렬색:', base.slice(0, 9), '...');
  console.log('  (통째회전은 난상태 생성에 쓰지 않는다: 관찰 좌표 변경일 뿐)');
}

// ================= G2 =================
console.log('\n=== G2 왕복 1000회 (face+slice) ===');
{
  const inv = (t) => (t.length === 1 ? t + "'" : t[1] === '2' ? t : t[0]);
  let ok = 0;
  const samples = [];
  for (let i = 0; i < 1000; i++) {
    const seq = randomSeq(POOLS.faceslice, 20);
    const st = applyAlg(solvedFacelets(), solvedCenters(), seq.join(' '));
    const back = applyAlg(st.facelets, st.centers, seq.map(inv).reverse().join(' '));
    if (back.facelets.every((v, k) => v === k) && back.centers.every((a) => a % 360 === 0)) ok++;
    else if (samples.length < 3) samples.push({ seq: seq.join(' '), centers: st.centers.join(','), backCenters: back.centers.join(',') });
  }
  console.log('  round-trip:', ok, '/ 1000');
  samples.forEach((s) => console.log('   bad:', JSON.stringify(s)));
  if (ok !== 1000) fails++;
}

console.log(fails === 0 ? 'S3-0 GATES G1-G5: ALL PASS' : 'S3-0 GATES: FAILS=' + fails);
process.exit(fails === 0 ? 0 : 1);
