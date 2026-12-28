// S3 전제 조사: S2 잔여(완전정위치 + 중심 각) 상태를 face turn으로 0에 돌릴 수 있는가
//
// 배경 (실측 확정)
//   face turn 1수는 코너 4·모서리 4를 움직여 facelets 완전정위치를 유지하지 못한다
//   (probe_strict: 4^6 정방형 4095종 중 완전정위치+중심섞임 0종).
//   S2 경로(랜덤 20수 → min2phase 해) 잔여는 실재한다 (200표본 188종, 각 합 짝수).
//
// 질문
//   잔여 상태에서 색 정렬(도안 ㄱ: 면 내 순환 허용)을 유지한 채
//   중심 각을 전부 0으로 만드는 face turn alg가 있는가?
//
// 방법
//   잔여 6종 수집 → 색 정렬 유지 전선 BFS (face turn 18종, 깊이 12).
//   상태 키는 facelets 전체 + 중심 각 (면 내 순환 구분).

import { applyAlg, randomMoves, solvedFacelets, solvedCenters, FACES } from '../src/lib/cubeEngine.mjs';
import { solve, initSolver } from '../src/lib/solver.mjs';

initSolver();
const TOKENS = FACES.flatMap((f) => [f, f + "'", f + '2']);
const strict = (fl) => fl.every((v, i) => v === i);
const inColor = (fl) => fl.every((v, i) => Math.floor(v / 9) === Math.floor(i / 9));
const centerKey = (c) => c.map((x) => ((x % 360) + 360) % 360).join(',');
const fullKey = (fl, c) => fl.join(',') + '|' + centerKey(c);

const residuals = [];
for (let i = 0; i < 80 && residuals.length < 6; i++) {
  const sc = randomMoves(20);
  const st = applyAlg(solvedFacelets(), solvedCenters(), sc.join(' '));
  const sol = solve(st.facelets, st.centers);
  const after = applyAlg(st.facelets, st.centers, sol.join(' '));
  if (!strict(after.facelets)) continue;
  const ck = centerKey(after.centers);
  if (ck === '0,0,0,0,0,0') continue;
  residuals.push({ fl: after.facelets.slice(), c: after.centers.slice(), ck });
}
console.log('잔여 상태 수집:', residuals.length, '종');

const MAXD = 12;
for (const r of residuals) {
  let frontier = [{ fl: r.fl, c: r.c, alg: [] }];
  const seen = new Set([fullKey(r.fl, r.c)]);
  let found = null;
  for (let d = 1; d <= MAXD && !found; d++) {
    const next = [];
    outer:
    for (const s of frontier) {
      for (const t of TOKENS) {
        const n = applyAlg(s.fl, s.c, t);
        if (!inColor(n.facelets)) continue;
        const alg = s.alg.concat([t]);
        if (centerKey(n.centers) === '0,0,0,0,0,0') {
          found = { alg, strictFacelets: strict(n.facelets) };
          break outer;
        }
        const k = fullKey(n.facelets, n.centers);
        if (seen.has(k)) continue;
        seen.add(k);
        next.push({ fl: n.facelets, c: n.centers, alg });
      }
    }
    console.log('  ck=' + r.ck.padEnd(22), 'depth' + String(d).padEnd(3),
      '전선', next.length, '누적', seen.size, found ? '도달 ' + JSON.stringify(found) : '');
    if (!next.length) break;
    frontier = next;
  }
  if (!found) console.log('  ck=' + r.ck.padEnd(22), '미발견 (깊이 ' + MAXD + ', 색정렬 유지)');
}
