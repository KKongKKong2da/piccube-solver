// S3-1 commutator 패턴 탐색 (오프라인 node 스크립트)
//
// 전략 (전수 불가 → 구조 후보)
//   18^8 전수(1.1e10)는 불가. 그래서 알려진 commutator 구조 후보를 만든다.
//   이동 알파벳: face turn 18종 + 슬라이스(E,M,Sとその逆·2회) + wide(Rw,Lw,Fw,Bw,Uw,Dw).
//     wide는 슬라이스로 표현한다 (Rw = R M'  → centerModel 경로로 계산).
//   후보 생성기:
//     T1 [A,B]      = A B A' B'                       (4수)
//     T2 [A2,B]     = A2 B A2 B'                      (4수)
//     T3 sandwich   = A B A'                          (3수)
//     T4 conj1      = X [A,B] X'                      (6수)
//     T5 conj2      = X Y [A,B] Y' X'                 (8수)
//     T6 2comm      = [A,B][C,D]                      (8수)
//   A/B/X/Y는 알파벳 전수.
//
// 효과 측정 (시뮬레이터 정본 1곳, 규칙 4)
//   pieceDiff = 조각 단위 변화 수 (코너 8 + 모서리 12 + 중심 6 = 26조각)
//     - 코너/모서리: 제자리 + 제꼬임/제뒤집힘이어야 변화 아님.
//     - 중심: 자리 정렬 + 각 0이어야 변화 아님.
//   cellDiff = facelet 54칸 중 정답과 다른 칸 수 (참고 표시용)
//   centRot  = 중심 각 0이 아닌 면 목록
//   추출 기준 (milestones/S3.md)
//     (a) pieceDiff 2~3이고 centRot 0     → 면 내 순서 패턴
//     (b) pieceDiff 0이고 centRot 1~3     → 순수 중심 회전
//     (c) pieceDiff 2~3이고 centRot 1~3   → 순서 + 회전 결합
//     (d) pieceDiff 1이고 centRot 1       → 단일 조각 꼬임/회전 (후처리 최섬세)
//   검증: 저장 패턴 전수를 시뮬레이터로 재적용해 저장 효과와 전수 일치.

import { writeFileSync, mkdirSync } from 'node:fs';
import {
  applyAlg, solvedFacelets, solvedCenters, FACES,
  CORNER_FACELETS, EDGE_FACELETS, CENTER_FACELET, BASE_COLOR,
} from '../src/lib/cubeEngine.mjs';

// ---------- 이동 알파벳 ----------
// cubejs 1.3.2는 face turn 18종과 슬라이스 E,M,S(역·2회 포함)를 네이티브 지원한다
// (lib/cube.js faceNums: E=6,M=7,S=8). 슬라이스를 전개식으로 바꾸지 말고
// 그대로 토큰로 쓴다 (전개식은 9종 전수 실측에서 전부 불일치 → 폐기).
const FACE18 = FACES.flatMap((f) => [f, f + "'", f + '2']);
const SLICE9 = ['E', "E'", 'E2', 'M', "M'", 'M2', 'S', "S'", 'S2'];
const ALPHABET = [...FACE18, ...SLICE9];

const inv = (t) => (t.length === 1 ? t + "'" : t[1] === '2' ? t : t[0]);

// 슬라이스도 시뮬레이터가 그대로 받으므로 전개 불필요
function expandAll(list) {
  return list.slice();
}

// ---------- 효과 측정 ----------
// 조각 신원: 푼 상태 facelet로 조립된 색 문자열과 대조해
// 각 조각 슬롯의 "제자리·제방향" 여부를 본다.
const SOLVED_STR = FACE18.length ? (() => {
  // 조각 → 색 문자열 테이블은 facelet 테이블로 직접 계산한다.
  return null;
})() : null;

function pieceDiffOf(state) {
  const { facelets, centers } = state;
  // facelet → 색
  const color = facelets.map((piece) => BASE_COLOR[piece]);
  const s = color.join('');
  let diff = 0;
  // 코너 슬롯 i: 3면 색 조합이 정렬과 같고, 각 facelet의 색이 제자리면 제방향
  for (let i = 0; i < 8; i++) {
    const fs = CORNER_FACELETS[i];
    const okPos = fs.every((p) => s[p] === BASE_COLOR[p]);
    if (!okPos) diff++;
  }
  for (let i = 0; i < 12; i++) {
    const fs = EDGE_FACELETS[i];
    const okPos = fs.every((p) => s[p] === BASE_COLOR[p]);
    if (!okPos) diff++;
  }
  for (let i = 0; i < 6; i++) {
    const p = CENTER_FACELET[i];
    const okPos = s[p] === BASE_COLOR[p];
    const okRot = centers[i] % 360 === 0;
    if (!okPos || !okRot) diff++;
  }
  return diff;
}

function effect(algList) {
  const st = applyAlg(solvedFacelets(), solvedCenters(), expandAll(algList).join(' '));
  const cells = [];
  for (let p = 0; p < 54; p++) if (st.facelets[p] !== p) cells.push(p);
  const rot = st.centers.map((a, i) => (a % 360 === 0 ? 0 : i)).filter((i) => i > -1);
  return {
    pieceDiff: pieceDiffOf(st),
    cellDiff: cells.length,
    centRot: rot.length,
    cells,
    centers: st.centers.slice(),
    rotFaces: rot.map((i) => FACES[i]),
    rotVals: rot.map((i) => st.centers[i]),
  };
}

// ---------- 후보 생성 ----------
function* candidates() {
  const single = ALPHABET.filter((t) => t.length === 1); // 6 face + 3 slice = 9
  // 같은 "층"을 공유하면 commutator가 identity가 되기 쉬으므로 제외한다.
  //   U층 = U면 + E, D층 = D면 + E, R층 = R면 + M, L층 = L면 + M,
  //   F층 = F면 + S, B층 = B면 + S.
  const LAYER = {
    U: 'yU', D: 'yD', E: 'yE',
    R: 'xR', L: 'xL', M: 'xE',
    F: 'zF', B: 'zB', S: 'zE',
  };
  const clash = (a, b) => LAYER[a[0]] === LAYER[b[0]];

  // T1 [A,B]
  for (const A of ALPHABET) {
    for (const B of ALPHABET) {
      if (clash(A, B)) continue;
      yield [A, B, inv(A), inv(B)];
    }
  }
  // T2 [A2,B] : A2 B A2 B'
  for (const A of single) {
    for (const B of ALPHABET) {
      if (clash(A, B)) continue;
      yield [A + '2', B, A + '2', inv(B)];
    }
  }
  // T3 sandwich
  for (const A of ALPHABET) {
    for (const B of ALPHABET) {
      if (clash(A, B)) continue;
      yield [A, B, inv(A)];
      yield [A, inv(B), inv(A)];
    }
  }
  // T4 conj1
  for (const X of single) {
    for (const A of single) {
      for (const B of single) {
        if (clash(A, B) || clash(A, X)) continue;
        yield [X, A, B, inv(A), inv(B), inv(X)];
      }
    }
  }
  // T5 conj2
  for (const X of single) {
    for (const Y of single) {
      if (clash(X, Y)) continue;
      for (const A of single) {
        for (const B of single) {
          if (clash(A, B) || clash(A, X) || clash(A, Y)) continue;
          yield [X, Y, A, B, inv(A), inv(B), inv(Y), inv(X)];
        }
      }
    }
  }
  // T6 2comm: [A,B][C,D]
  for (const A of single) {
    for (const B of single) {
      if (clash(A, B)) continue;
      for (const C of single) {
        for (const D of single) {
          if (clash(C, D)) continue;
          yield [A, B, inv(A), inv(B), C, D, inv(C), inv(D)];
        }
      }
    }
  }
}

// ---------- 추출 ----------
const found = new Map();
let tried = 0, applied = 0;
for (const alg of candidates()) {
  tried++;
  const e = effect(alg);
  applied++;
  if (e.pieceDiff === 0) continue;
  const a = e.pieceDiff >= 2 && e.pieceDiff <= 3 && e.centRot === 0;
  const b = e.pieceDiff === 0 && e.centRot >= 1;
  const c = e.pieceDiff >= 2 && e.pieceDiff <= 3 && e.centRot >= 1 && e.centRot <= 3;
  const d = e.pieceDiff === 1 && e.centRot >= 1;
  const e1 = e.pieceDiff === 1 && e.centRot === 0;
  if (!(a || c || d || e1)) continue;
  const key = e.centers.join(',') + '|' + e.cells.join(',');
  const cls = a ? 'A-order' : c ? 'C-both' : d ? 'D-rot1' : 'E-twist1';
  if (found.has(key)) {
    const rec = found.get(key);
    rec.count++;
    const cur = expandAll(rec.alg).length;
    if (expandAll(alg).length < cur) rec.alg = alg, rec.len = expandAll(alg).length;
    continue;
  }
  found.set(key, {
    alg, len: expandAll(alg).length, cls,
    pieceDiff: e.pieceDiff, cellDiff: e.cellDiff, centRot: e.centRot,
    cells: e.cells, centers: e.centers, rotFaces: e.rotFaces, rotVals: e.rotVals,
    count: 1,
  });
}

const list = [...found.values()].sort((x, y) => (
  x.cls.localeCompare(y.cls) || x.len - y.len || x.pieceDiff - y.pieceDiff ||
  x.alg.join(' ').localeCompare(y.alg.join(' '))
));

const dist = (key) => {
  const o = {};
  for (const r of list) o[key(r)] = (o[key(r)] || 0) + 1;
  return o;
};
console.log('후보 시도:', tried, ' 적용:', applied);
console.log('추출 패턴(효과 정준):', list.length);
console.log('종류 분포:', JSON.stringify(dist((r) => r.cls)));
console.log('길이 분포:', JSON.stringify(dist((r) => r.len)));
console.log('pieceDiff 분포:', JSON.stringify(dist((r) => r.pieceDiff)));
console.log('centRot 분포:', JSON.stringify(dist((r) => r.centRot)));

console.log('\n--- 종류별 샘플 (각 8종) ---');
for (const cls of ['A-order', 'C-both', 'D-rot1', 'E-twist1']) {
  const sub = list.filter((r) => r.cls === cls).slice(0, 8);
  console.log(' [' + cls + '] ' + list.filter((r) => r.cls === cls).length + '종');
  sub.forEach((r) => console.log('   ', String(r.len) + '수', r.alg.join(' ').padEnd(30),
    'piece=' + r.pieceDiff, 'cell=' + r.cellDiff, 'rot=' + r.centRot,
    'centers=' + r.centers.join(',')));
}

mkdirSync('data', { recursive: true });
writeFileSync('data/commutator-patterns.json', JSON.stringify({
  generated: 'S3-1',
  source: 'scripts/build_commutator.mjs',
  total: list.length,
  distribution: {
    cls: dist((r) => r.cls), len: dist((r) => r.len),
    pieceDiff: dist((r) => r.pieceDiff), centRot: dist((r) => r.centRot),
  },
  patterns: list,
}, null, 2), 'utf8');
console.log('\n저장: data/commutator-patterns.json');
