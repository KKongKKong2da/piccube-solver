// S6 렌더 각 정본 경로 (규칙 4: 방향 계산은 pieceModel 1곳, 앱·검증은 cubeEngine을 통해서만 접근)
//
// pieceModel의 스티커 엔진이 만든 방향 54칸을 "facelets 배치 54칸"에서만 재현한다.
//   스티커 q가 자리 p에 있는 배치(facelets[p] = q)가 정해지면,
//   그 facelet의 사진 각은 경로와 무관하게 결정된다 (verify_piece_orient G4 4수 전수
//   + 5수 랜덤 12만종 + 항등 확장 동치로 실측 확인).
//   그래서 "facelets 배치 → 각 48칸" 함수가 존재하고, 중심 6칸은 centers가 정본이다.
//
// 방법: 자리 p의 전개도 좌표体系中, p의 면·칸을 알고 있고 facelet q가 왔다.
//   q의 정방향 up(FACE_UP_ANGLE[face(q)])을 "q의 cubie가 p로 간 3D 회전"만큼 돌리면
//   그 면 정면 기준 사진 각이 나온다.
//   cubie 회전은 이동 경로와 무관하게 (pos, normal) 변화로 결정된다:
//     q의 home (면 fq, 칸 cq) → p (면 fp, 칸 cp) 로의 회전을,
//     3D에서 home cubie 좌표 → p cubie 좌표로 보내는 90도 단위 회전으로 복원한다.
//   90도 단위 3D 회전은 (home cubie의 세 면 법선 중 fq가 fp에 오는 축 대응)으로
//   유일하게 정해진다: 회전 R은 R(normal_q) = normal_p이고,
//   R은 home pos를 p pos로 보낸다.

import { FACE_NORMAL, FACE_UP_ANGLE, FACES, faceIndexOf, faceletCoord, dot, cross } from './geom3d.mjs';

const AXIS_LIST = [
  ['x', 1], ['x', -1], ['y', 1], ['y', -1], ['z', 1], ['z', -1],
  ['x', 2], ['y', 2], ['z', 2],
];
const AXIS = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
const rot90 = (v, axis, dir) => {
  const c = cross(axis, v);
  const a = dot(axis, v);
  return [dir * c[0] + axis[0] * a, dir * c[1] + axis[1] * a, dir * c[2] + axis[2] * a];
};

const rotCache = new Map();

// facelet q가 자리 p에 왔을 때 적용될 3D 회전 (축·수) 찾기
function rotationOf(q, p) {
  const key = q * 54 + p;
  const hit = rotCache.get(key);
  if (hit !== undefined) return hit;
  const fq = FACES[Math.floor(q / 9)], fp = FACES[Math.floor(p / 9)];
  const posQ = faceletCoord(q), posP = faceletCoord(p);
  const nQ = FACE_NORMAL[fq], nP = FACE_NORMAL[fp];
  for (const [ak, dir] of AXIS_LIST) {
    const axis = AXIS[ak];
    const power = dir === 2 ? 2 : 1;
    let v = posQ.slice();
    for (let k = 0; k < power; k++) v = rot90(v, axis, dir === 2 ? 1 : dir);
    if (v[0] !== posP[0] || v[1] !== posP[1] || v[2] !== posP[2]) continue;
    let n = nQ.slice();
    for (let k = 0; k < power; k++) n = rot90(n, axis, dir === 2 ? 1 : dir);
    if (n[0] !== nP[0] || n[1] !== nP[1] || n[2] !== nP[2]) continue;
    const rec = { ak, power, sign: dir === 2 ? 1 : dir };
    rotCache.set(key, rec);
    return rec;
  }
  throw new Error('renderAngles: no 90-degree rotation maps facelet ' + q + ' to slot ' + p);
}

// 면 정면 기준 시계 각 (centerModel faceAngle과 동일 규약)
function clockAngle(face, up) {
  const n = FACE_NORMAL[face];
  const ref = FACE_UP_ANGLE[face];
  const right = cross(ref, n);
  const deg = Math.round((Math.atan2(dot(up, right), dot(up, ref)) * 180) / Math.PI);
  const a = ((deg % 360) + 360) % 360;
  if (a % 90 !== 0) throw new Error('renderAngles non-90 angle ' + a + ' on ' + face);
  return a;
}

// 정본: facelets 54칸 → 사진 각 54칸 (중심 6칸은 centers가 정본이라 여기서도 계산되지만
//   앱은 중심칸에 centers를 쓴다; 값은 G1 검증으로 centerModel과 일치)
export function renderRotsFromFacelets(facelets) {
  const rots = new Array(54).fill(0);
  for (let p = 0; p < 54; p++) {
    const q = facelets[p];
    const fp = FACES[Math.floor(p / 9)];
    const r = rotationOf(q, p);
    let up = FACE_UP_ANGLE[FACES[Math.floor(q / 9)]].slice();
    for (let k = 0; k < r.power; k++) up = rot90(up, AXIS[r.ak], r.sign);
    rots[p] = clockAngle(fp, up);
  }
  return rots;
}
