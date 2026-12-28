// (perm, angles) → 스티커 환산 결함의 최소 사례 탐색
import {
  applyCenterMove, solvedCenterStickers, centersFromStickers, centerSlotPerm,
  FACES, FACE_NORMAL, FACE_UP,
} from '../src/lib/centerModel.mjs';

const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const angleVec = (faceIdx, deg) => {
  // faceAngle의 측정 규칙과 같은 방향: 시계 90도 회전 R(v) = cross(v, n).
  // 검증: U면 ref=(0,0,-1), n=(0,1,0) → cross(ref, n) = (1,0,0) = right = 시계90 지점.
  const n = FACE_NORMAL[FACES[faceIdx]];
  let v = FACE_UP[FACES[faceIdx]].slice();
  for (let k = 0; k < deg / 90; k++) v = cross(v, n);
  return v;
};
const fromP = (perm, angles) => {
  const out = new Array(6);
  for (let slot = 0; slot < 6; slot++) {
    out[perm[slot]] = { slot: FACES[slot], up: angleVec(slot, angles[slot]) };
  }
  return out;
};

// 각도 측정이 스티커 화살표를 정확히 재현하는가 (면 i = slot인 스티커에 대해)
const TOKENS = ['U', "U'", 'U2', 'R', 'F', 'D', 'L', 'B', 'E', 'M', 'S',
  'x', 'y', 'z', 'M E', "M E M' E'", 'E M', 'R U', "R U R' U'"];
let ok = 0, bad = 0;
const badSamples = [];
for (const alg of TOKENS) {
  let st = solvedCenterStickers();
  for (const t of alg.split(' ')) st = applyCenterMove(st, t);
  const perm = centerSlotPerm(st).map((f) => FACES.indexOf(f));   // 자리 → 원면
  const angles = centersFromStickers(st);                          // 자리 → 각
  const rt = fromP(perm, angles);
  // rt는 index = 원면. st와 slot/up 비교
  let allOk = true;
  for (let i = 0; i < 6; i++) {
    if (rt[i].slot !== st[i].slot || rt[i].up.join(',') !== st[i].up.join(',')) allOk = false;
  }
  if (allOk) ok++;
  else {
    bad++;
    if (badSamples.length < 6) {
      const details = [];
      for (let i = 0; i < 6; i++) {
        if (rt[i].slot !== st[i].slot || rt[i].up.join(',') !== st[i].up.join(',')) {
          details.push(`원면${FACES[i]}: 정답 slot=${st[i].slot} up=${st[i].up.join(',')} / 환산 slot=${rt[i].slot} up=${rt[i].up.join(',')}`);
        }
      }
      badSamples.push(alg + '  ' + details.join(' ; '));
    }
  }
}
console.log('환산 정합 (단일·조합 alg):', ok, '/', ok + bad);
badSamples.forEach((b) => console.log('  ', b));
