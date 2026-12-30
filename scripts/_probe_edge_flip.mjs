// 모서리 뒤집힘 180도 → 전개도 사진각 매핑 (직접 계산)
//
// 모서리 cubie pos = 0 한 개, ±1 두 개. 뒤집힘 = cubie를 pos 평면의 수직축(=0인 축)
//   기준으로 180도 회전. 2개 법선·up이 같이 돈다.
import './_logto.mjs';
import { FACES, FACE_NORMAL, FACE_UP_ANGLE, faceAngle, faceletCoordOf, dot } from '../src/lib/geom3d.mjs';

const EDGE_FACELETS = [
  [5, 10], [7, 19], [3, 37], [1, 46],
  [32, 16], [28, 25], [30, 43], [34, 52],
  [23, 12], [21, 41], [50, 39], [48, 14],
];

// 180도 회전(축 ak)로 법선·up을 돌린 뒤 그 면 정면 기준 각
function flipAngle(normal, up, axisKey) {
  const ax = axisKey === 'x' ? [1, 0, 0] : axisKey === 'y' ? [0, 1, 0] : [0, 0, 1];
  const rot180 = (v) => [2 * ax[0] * (ax[0] * v[0] + ax[1] * v[1] + ax[2] * v[2]) - v[0],
    2 * ax[1] * (ax[0] * v[0] + ax[1] * v[1] + ax[2] * v[2]) - v[1],
    2 * ax[2] * (ax[0] * v[0] + ax[1] * v[1] + ax[2] * v[2]) - v[2]];
  const n = rot180(normal);
  const u = rot180(up);
  const face = FACES.find((g) => dot(FACE_NORMAL[g], n) === 1);
  if (!face) throw new Error('no face for normal ' + n.join(','));
  return faceAngle(FACES.indexOf(face), u);
}

for (let i = 0; i < 12; i++) {
  const st = EDGE_FACELETS[i].map((q) => {
    const face = FACES[Math.floor(q / 9)], cell = q % 9;
    return { q, face, cell, pos: faceletCoordOf(face, cell), normal: FACE_NORMAL[face].slice(), up: FACE_UP_ANGLE[face].slice() };
  });
  const pos = st[0].pos;
  const axisKey = pos[0] === 0 ? 'x' : pos[1] === 0 ? 'y' : 'z';
  const out = st.map((s, m) => `${s.face}${s.cell}:${flipAngle(s.normal, s.up, axisKey)}`);
  console.log('모서리', i, '축', axisKey, '뒤집힘1 각:', out.join(' '), '| 뒤집힘0: 0 0');
}
process.exit(0);
