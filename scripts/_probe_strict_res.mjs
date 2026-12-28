// facelets 정위치 + 중심 각 섞임 상태의 생성 가능성 조사 (S3 설계 판단용)
//
// 배경
//   S2 경로(랜덤 20수 face turn → min2phase 해) 적용 후 잔여는
//   "facelets 정위치(도안 ㄱ 색 정렬) + 중심 각 섞임" 188종/200표본 (probe_residual ②).
//   그 잔여 상태를 "facelets 정위치를 유지한 채 face turn으로만" 만들 수 있는지,
//   알려진 중심 회전 공식의 facelets 상태를 실측한다.
//
// 조사
//   3: 알려진 공식들의 facelets 상태를 도안 ㄴ 기준(완전 정위치)으로 실측
//   2: face turn 6수 이내(면당 power 0..3, 총 4^6) 전수 → 완전 정위치 + 중심 섞임 존재 여부
//   1: 그 상태로 만든 뒤 face turn 1수를 더했을 때 완전 정위치를 유지하는 경우 수

import { applyAlg, solvedFacelets, solvedCenters, FACES } from '../src/lib/cubeEngine.mjs';

const TOKENS = FACES.flatMap((f) => [f, f + "'", f + '2']);
const strict = (fl) => fl.every((v, i) => v === i);
const centerKey = (c) => c.map((x) => ((x % 360) + 360) % 360).join(',');

const known = [
  ['R U2 R2 F R U2 R2 F R', '알려진: U,R 중심 180'],
  ['R U2 R2 F R U2 R2 F R U2', '위에 U 90 추가'],
  ['R U2 R2 F R U2 R2 F R U2 R2 F R U2 R2 F R', '180 공식 반복'],
  ['M2 E2 S2 M2 E2 S2', '슬라이스 중심 순환'],
  ['R U R U R U R U R U R U', 'sexy 6회'],
  ['U2 R2 L2 B2 F2 D2', '전면 2회 조합'],
];
console.log('--- 조사 3: 알려진 공식 실측 (도안 ㄴ 완전 정위치 여부) ---');
for (const [alg, label] of known) {
  const st = applyAlg(solvedFacelets(), solvedCenters(), alg);
  const moved = [];
  for (let i = 0; i < 54; i++) if (st.facelets[i] !== i) moved.push(i + '<' + st.facelets[i]);
  console.log(' ' + label.padEnd(22) + alg.padEnd(36));
  console.log('   완전정위치=' + strict(st.facelets) + ' centers=' + centerKey(st.centers) +
    ' 변화칸=' + moved.length);
}

const POW = [0, 1, 2, 3];
const SFX = ['', "'", '2', "'"];
const algOf = (pow) => pow.flatMap((p, i) => (p === 0 ? [] : [FACES[i] + SFX[p]]));

console.log('\n--- 조사 2: face turn 면당 power 0..3 (4^6=4096조합) 완전정위치+중심섞임 ---');
let hit = 0, tot = 0;
const samples = [];
const base = [];
for (const a of POW) for (const b of POW) for (const c of POW) for (const d of POW) for (const e of POW) for (const f of POW) {
  const alg = algOf([a, b, c, d, e, f]);
  if (!alg.length) continue;
  tot++;
  const st = applyAlg(solvedFacelets(), solvedCenters(), alg.join(' '));
  const ck = centerKey(st.centers);
  if (strict(st.facelets)) {
    if (ck !== '0,0,0,0,0,0') {
      hit++;
      base.push({ alg: alg.join(' '), ck });
      if (samples.length < 6) samples.push(alg.join(' ') + ' -> ' + ck);
    }
  }
}
console.log('  조합 ' + tot + ' 중 완전정위치+중심섞임: ' + hit);
samples.forEach((s) => console.log('    ' + s));

console.log('\n--- 조사 1: 완전정위치 상태에 face turn 1수 추가 후 완전정위치 유지 ---');
let ok = 0, n = 0;
for (const b of base.slice(0, 30)) {
  const st = applyAlg(solvedFacelets(), solvedCenters(), b.alg);
  for (const t of TOKENS) {
    n++;
    const s2 = applyAlg(st.facelets, st.centers, t);
    if (strict(s2.facelets)) ok++;
  }
}
console.log('  base ' + Math.min(base.length, 30) + '종 × 18수 = ' + n + ' 적용 중 유지: ' + ok);

// 조사 4: 면 내 순환까지 허용한 "색 정렬" 상태(도안 ㄱ)에서 중심 각 분포
console.log('\n--- 조사 4: 4^6 조합 중 색 정렬(면내순환 허용) 상태의 중심 각 분포 ---');
const inColor = (fl) => fl.every((v, i) => Math.floor(v / 9) === Math.floor(i / 9));
const seen = new Map();
for (const a of POW) for (const b of POW) for (const c of POW) for (const d of POW) for (const e of POW) for (const f of POW) {
  const alg = algOf([a, b, c, d, e, f]);
  if (!alg.length) continue;
  const st = applyAlg(solvedFacelets(), solvedCenters(), alg.join(' '));
  if (!inColor(st.facelets)) continue;
  const ck = centerKey(st.centers);
  if (!seen.has(ck)) seen.set(ck, alg.join(' '));
}
let odd = 0;
for (const k of seen.keys()) {
  const s = k.split(',').reduce((acc, x) => acc + Number(x) / 90, 0);
  if (s % 2 === 1) odd++;
}
console.log('  색정렬 상태 중심 각 벡터 종류:', seen.size, '(합 홀수', odd + '종)');
console.log('  샘플:', [...seen.keys()].slice(0, 6).join(' | '));
