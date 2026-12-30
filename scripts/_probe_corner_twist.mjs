// 코너 꼬임 120도 → 전개도 사진각 90도 매핑 확정 (직접 계산)
//
// 코너 cubie pos = (±1,±1,±1). 꼬임 = cubie를 body diagonal 축으로 120도 회전.
//   이 회전은 3개 법선을 순환시키고, 각 스티커 사진의 up 벡터도 같이 돈다.
//   회전 후 각 스티커가 놓인 면의 "정면에서 본 시계각"(faceAngle)을 측정하면
//   0/90/180/270 중 하나가 나온다 → 그것이 렌더 사진각.
//
// 표를 8개 코너 전부 × 꼬임 3종 × 슬롯 3종으로 뽑는다.
import './_logto.mjs';
import { FACES, FACE_NORMAL, FACE_UP_ANGLE, faceAngle, faceletCoordOf, cross, dot } from '../src/lib/geom3d.mjs';

// body diagonal 120도 회전: v' = (v·d̂)d̂ + (d̂×v) + ((v - (v·d̂)d̂) rotated 120 about d̂)
//   간단히: 축 (1,1,1)/√3 기준 +120도右手계 = 순열 (x,y,z) → (z,x,y)
const twist = (v, k) => {
  for (let i = 0; i < k; i++) v = [v[2], v[0], v[1]]; // +120 about (1,1,1)
  return v;
};

// 코너 home index → (pos, 면3개, 전개도 슬롯)
//   cubejs CORNER_FACELETS[i] 순서 = [U/D 슬롯, 면2, 면3]
const CORNER_FACELETS = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
];

// 각 코너 cubie의 3스티커: (면, 칸) = facelet 번호 → pos·normal·up
function cornerStickers(i) {
  return CORNER_FACELETS[i].map((q) => {
    const fi = Math.floor(q / 9), face = FACES[fi], cell = q % 9;
    return {
      q, face, cell,
      pos: faceletCoordOf(face, cell),
      normal: FACE_NORMAL[face].slice(),
      up: FACE_UP_ANGLE[face].slice(),
    };
  });
}

// 꼬임 k 후 스티커 s가 놓인 면에서 본 사진각
function angleAfterTwist(st, s, k) {
  const normal = twist(st[s].normal, k);
  const up = twist(st[s].up, k);
  const face = FACES.find((g) => dot(FACE_NORMAL[g], normal) === 1);
  if (!face) throw new Error('no face for normal ' + normal.join(','));
  return faceAngle(FACES.indexOf(face), up);
}

for (let i = 0; i < 8; i++) {
  const st = cornerStickers(i);
  const out = [];
  for (let k = 0; k < 3; k++) {
    const perSlot = [];
    for (let s = 0; s < 3; s++) perSlot.push(`${st[s].face}${st[s].cell}:${angleAfterTwist(st, s, k)}`);
    out.push('꼬임' + k + ' ' + perSlot.join(' '));
  }
  console.log('코너', i, JSON.stringify(st.map((x) => x.face + x.cell)), out.join(' | '));
}
process.exit(0);
