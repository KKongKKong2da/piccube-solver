// 스티커 상태 ↔ (facelets 중심칸, centers[면]) 환산 정합 probe
//
// 스티커 상태 S = [{slot, up}] 6개 (index = 스티커 원면 index 0..5)
// 표현 P = (perm, angles):
//   perm[i]   = 면 자리 i에 온 스티커의 원면 index (engine facelets 중심칸 = 동일)
//   angles[i] = 면 자리 i의 스티커 화살표의 면 i 기준 시계각 (engine centers[i])
//
// 복원: 면 자리 i의 스티커 화살표는 "면 i 정면 기준 각 = angles[i]"인
//   면 평면 축정렬 벡터로 유일하다 → up = angleVec(i, angles[i]).
//   스티커 index = perm[i]인 스티커가 slot i에 있다.
//
// 검증 (랜덤 10000종, face/slice/whole)
//   A) 스티커 → P → 스티커가 항등 (표현이 정보를 다 담는다)
//   B) engine(facelets,centers) → P → 스티커 → centerModel centers == engine centers
//      (환산이 엔진과 양방향 정합)
import {
  applyCenterMove, solvedCenterStickers, centersFromStickers, centerSlotPerm,
  FACES, FACE_NORMAL, FACE_UP,
} from '../src/lib/centerModel.mjs';
import { applyAlg, solvedFacelets, solvedCenters, CENTER_FACELET } from '../src/lib/cubeEngine.mjs';

const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const angleVec = (faceIdx, deg) => {
  // faceAngle의 측정 규칙과 같은 방향: 시계 90도 회전 R(v) = cross(v, n).
  const n = FACE_NORMAL[FACES[faceIdx]];
  let v = FACE_UP[FACES[faceIdx]].slice();
  for (let k = 0; k < deg / 90; k++) v = cross(v, n);
  return v;
};

const toP = (stickers) => ({
  perm: centerSlotPerm(stickers).map((f) => FACES.indexOf(f)),
  angles: centersFromStickers(stickers),
});

const fromP = (perm, angles) => {
  const out = new Array(6);
  for (let slot = 0; slot < 6; slot++) {
    out[perm[slot]] = { slot: FACES[slot], up: angleVec(slot, angles[slot]) };
  }
  return out;
};

const key = (st) => st.map((s) => s.slot + ':' + s.up.join(',')).join('|');

const POOL = ['U', 'R', 'F', 'D', 'L', 'B', 'E', 'M', 'S', 'x', 'y', 'z'];
const SFX = ['', "'", '2'];

let idOk = 0, total = 0, engineOk = 0;
const seen = new Set();
const samples = [];
for (let i = 0; i < 10000; i++) {
  const seq = [];
  let last = '';
  const n = 1 + Math.floor(Math.random() * 25);
  for (let k = 0; k < n; k++) {
    let f;
    do { f = POOL[Math.floor(Math.random() * POOL.length)]; } while (f === last);
    last = f;
    seq.push(f + SFX[Math.floor(Math.random() * 3)]);
  }
  const alg = seq.join(' ');

  let st = solvedCenterStickers();
  for (const t of seq) st = applyCenterMove(st, t);
  const p = toP(st);
  const rt = fromP(p.perm, p.angles);
  total++;
  if (key(rt) === key(st)) idOk++;
  else if (samples.length < 3) samples.push({ alg, a: key(st), b: key(rt) });
  seen.add(key(rt));

  const fs = applyAlg(solvedFacelets(), solvedCenters(), alg);
  const perm = CENTER_FACELET.map((pp) => Math.floor(fs.facelets[pp] / 9));
  const st2 = fromP(perm, fs.centers);
  const c2 = centersFromStickers(st2);
  if (c2.join(',') === fs.centers.join(',')) engineOk++;
  else if (samples.length < 3) samples.push({ alg, engine: fs.centers.join(','), roundtrip: c2.join(',') });
}

console.log('스티커→P→스티커 환산 항등 :', idOk, '/', total);
console.log('engine→P→스티커→centerModel == engine centers :', engineOk, '/', total);
console.log('관측된 서로 다른 스티커 상태 수 :', seen.size);
samples.slice(0, 4).forEach((s) => console.log(' sample', JSON.stringify(s)));
console.log(idOk === total && engineOk === total ? 'PAIR 1:1: ALL PASS' : 'PAIR 1:1: FAIL');
process.exit(idOk === total && engineOk === total ? 0 : 1);
