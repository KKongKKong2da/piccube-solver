// 슬라이스(E,M,S)·통째회전(x,y,z)의 중심 스티커 순환과
// "중심 그림 회전각" 정의 실측.
//
// 엔진은 facelets[p]=칸 p의 facelet 번호를 쓴다.
// 중심 facelet은 CENTER_FACELET=[4,13,22,31,40,49] (면순서 U,R,F,D,L,B).
// 슬라이스 이동은 중심 facelet 4개(중심열을 관통하는 4면)를 순환시킨다.
//
// 중심 "그림 회전각"(centers[face]) 은 중심 스티커가 자기 면에 남아 있을 때
// 그 면 그림이 시계방향으로 몇 도 돌았는가를 뜻한다.
//   - face turn U는 U면 중심 그림을 90도 돌린다 (S1에서 확정).
//   - 슬라이스·통째회전은 중심 스티커 자체를 순환시키므로,
//     스티커가 다른 면으로 간다. 스티커가 자기 면에 돌아오는 순환의 합성에서만
//     그림 회전각이 생긴다.
//
// 이 조사는 "facelets가 정위치이고 중심 회전각이 0인 상태에서
//  슬라이스/통째이동을 적용하면 center facelet과 그림각이 어떻게 되는가"를
//  cubejs의 center 값(스티커 순환)과 대조한다.
import Cube from 'cubejs';
import { CENTER_FACELET, FACES, faceIndex, movePermutation } from '../src/lib/cubeEngine.mjs';

const TOKENS = ['E', "E'", 'E2', 'M', "M'", 'M2', 'S', "S'", 'S2',
  'x', "x'", 'x2', 'y', "y'", 'y2', 'z', "z'", 'z2'];

console.log('token | cubejs center(U,R,F,D,L,B) | facelet perm on center cells');
for (const t of TOKENS) {
  const c = new Cube().move(t);
  const perm = movePermutation(t);
  const centerPerm = CENTER_FACELET.map((p) => perm[p]);
  console.log(
    t.padEnd(3),
    '| center=' + c.center.join(','),
    '| perm=' + centerPerm.map((p) => FACES[faceIndex(p)]).join(','),
    '| fixed=' + CENTER_FACELET.filter((p, i) => perm[p] === p).map((p) => FACES[faceIndex(p)]).join('')
  );
}

// 4-cycle 순환에서 "그림 회전각"이 정의되는지 확인:
//   슬라이스 E는 U,F,D,B 중심을 순환 (중심 4칸이 4-cycle).
//   이 이동은 자기 면 중심 그림을 돌리지 않는다 → 각 면 그림은 순환만.
//   4-cycle의 4회 적용 = 원상 (그림각 0).
//   M은 B,U,F,D 순환. S은 U,R,D,L 순환.
//   통째회전 x = R M' L' : U,B 면 중심을 순환하고 R,L,F,D 중심은 자기 면에 남는다.
//     R,L,F,D 중심에 남은 스티커가 자기 면에 남으므로 그림 회전각이 생긴다.
//   → 통째회전은 면 중심을 순환시키지 않는 축의 4개 중심 그림을 90도 돌린다.
for (const t of ['x', 'y', 'z']) {
  const c = new Cube().move(t);
  const perm = movePermutation(t);
  const fixed = CENTER_FACELET.map((p, i) => (perm[p] === p ? FACES[i] : null)).filter(Boolean);
  console.log(t, 'fixed faces=', fixed.join(''), 'cubejs center=', c.center.join(','));
  const p2 = [1, 2, 3].map((k) => {
    let f = Array.from({ length: 54 }, (_, i) => i);
    for (let n = 0; n < k; n++) {
      const pk = movePermutation(t);
      const nf = new Array(54);
      for (let p = 0; p < 54; p++) nf[p] = f[pk[p]];
      f = nf;
    }
    return CENTER_FACELET.map((p, i) => (f[p] === p ? FACES[i] : null)).filter(Boolean).join('');
  });
  console.log('  power1..3 fixed:', p2.join(' / '));
}
