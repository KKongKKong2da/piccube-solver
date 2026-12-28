// S4 입력 · 검증 정본 (PLAN §4-D2/D3, §5-S4)
//
// 입력 정의 (E1/E2)
//   사용자가 십자가 전개도의 큐브 칸 p에 "지도 조각 번호" q를 대응시킨다.
//   → facelets[p] = q (cubeEngine.mjs의 상태 정의와 동일).
//   두 번 탭 방식은 UI(pages)가 하고, 이 파일은 완성된 54칸 배열을 받아 검증한다.
//
// 검증 3종 (D3, 위반 칸을 모두 반환 → 입력 화면에서 즉시 표시)
//   ① 0~53 중복·누락
//   ② 조각 종류-자리 일치 (중심은 중심 자리, 코너는 코너 자리, 모서리는 모서리 자리)
//      중심 조각끼리의 자리 순환(슬라이스·통째회전 결과)은 1차 입력 범위 밖 → 위반 처리.
//   ③ 물리 규칙 (D2), ①② 통과 후 계산
//      a) 모서리 뒤집힘 합 짝수
//      b) 코너 꼬임 합 3 divisibility
//      c) 자리배치 홀짝 (코너 자리순열 홀짝 == 모서리 자리순열 홀짝)
//      위반 → "분해해서 정위치에 조립하세요"
//
// 로직 중복 금지 (규칙 4): 이동 적용·재생·풀림 판정은 cubeEngine.mjs만 사용한다.
//   이 파일은 큐브 이동을 계산하지 않고 입력 해석과 규칙 검사만 한다.

import {
  CORNER_FACELETS, EDGE_FACELETS, CENTER_FACELET, KIND_OF, CORNER_OF, EDGE_OF,
} from './cubeEngine.mjs';

const KIND_NAME = ['중심', '코너', '모서리'];

// raw: 길이 54 배열 (칸 p → 조각 번호 q). 미매핑은 null/undefined/정수 아닌 값.
export function validateInput(raw) {
  const violations = [];
  const cells = Array.isArray(raw) ? raw.slice(0, 54) : [];
  const facelets = new Array(54).fill(null);

  // ① 0~53 중복·누락
  const seen = new Map();
  for (let p = 0; p < 54; p++) {
    const q = cells[p];
    if (!Number.isInteger(q) || q < 0 || q > 53) {
      violations.push({ cell: p, rule: 'missing', detail: '칸 ' + (p + 1) + '에 매핑된 조각이 없습니다' });
      continue;
    }
    facelets[p] = q;
    if (seen.has(q)) {
      violations.push({
        cell: p, rule: 'dup',
        detail: '칸 ' + (p + 1) + ': 조각 ' + (q + 1) + '이 칸 ' + (seen.get(q) + 1) + '와 중복',
      });
    } else {
      seen.set(q, p);
    }
  }
  for (let q = 0; q < 54; q++) {
    if (!seen.has(q)) {
      violations.push({ cell: -1, rule: 'absent', detail: '조각 ' + (q + 1) + '이 어느 칸에도 없습니다' });
    }
  }
  if (violations.length) return finish(facelets, violations, false);

  // ② 조각 종류-자리 일치
  for (let p = 0; p < 54; p++) {
    const q = facelets[p];
    if (KIND_OF[q] !== KIND_OF[p]) {
      violations.push({
        cell: p, rule: 'kind',
        detail: '칸 ' + (p + 1) + '은 ' + KIND_NAME[KIND_OF[p]] + ' 자리인데 조각 ' + (q + 1) +
          '(' + KIND_NAME[KIND_OF[q]] + ')이 왔습니다',
      });
    }
  }
  // 중심 조각 자리 정렬 (슬라이스·통째회전으로 중심 캡이 순환한 입력 차단)
  for (let i = 0; i < 6; i++) {
    if (facelets[CENTER_FACELET[i]] !== CENTER_FACELET[i]) {
      violations.push({
        cell: CENTER_FACELET[i], rule: 'centerSlot',
        detail: '칸 ' + (CENTER_FACELET[i] + 1) + '의 중심 조각이 순환했습니다 (정위치 캡끼리 자리바꿈)',
      });
    }
  }
  if (violations.length) return finish(facelets, violations, false);

  // ③ 물리 규칙
  const flip = edgeFlip(facelets);
  const twist = cornerTwist(facelets);
  const perm = parityCheck(facelets);
  violations.push(...flip.violations, ...twist.violations, ...perm.violations);

  const disassembly = violations.length > 0;
  return finish(facelets, violations, disassembly);
}

function finish(facelets, violations, disassembly) {
  const complete = facelets.every((v) => Number.isInteger(v));
  return {
    ok: complete && violations.length === 0,
    facelets: complete ? facelets : null,
    centers: [0, 0, 0, 0, 0, 0],
    violations,
    disassembly,
    message: disassembly
      ? '이 상태는 물리 규칙을 위반합니다. 큐브를 분해해서 정위치에 조립하세요.'
      : (violations.length ? '입력에 위반 ' + violations.length + '개가 있습니다.' : '입력 검증 통과'),
  };
}

// ── 물리 규칙 계산 (큐브 이론 지수, 이동 계산 아님) ──────────────────

// 모서리 뒤집힘: 조각 j의 facelet (a,b)=EDGE_FACELETS[j]가
//   자리 i의 (slot[0],slot[1])에 그대로면 0, 순서가 뒤집히면 1.
export function edgeFlip(facelets) {
  let sum = 0;
  const flips = [];
  for (let i = 0; i < 12; i++) {
    const slot = EDGE_FACELETS[i];
    const q = facelets[slot[0]];
    const j = EDGE_OF[q];
    const [a, b] = EDGE_FACELETS[j];
    let flip;
    if (q === a) flip = 0;
    else if (q === b) flip = 1;
    else return { sum: -1, violations: [{ cell: slot[0], rule: 'edgeKind', detail: '모서리 자리 기하 불일치' }], flips: [] };
    sum += flip;
    if (flip) flips.push({ cell: slot[0], rule: 'flipItem', detail: '모서리 조각 ' + (a + 1) + '/' + (b + 1) + ' 자리 ' + (slot[0] + 1) + '에서 뒤집힘' });
  }
  const violations = sum % 2 === 0 ? [] : [{
    cell: -1, rule: 'flip', detail: '모서리 뒤집힘 합 ' + sum + ' (짝수여야 함)',
  }];
  return { sum, violations, flips };
}

// 코너 꼬임: 자리 i의 facelet 0에 온 조각 j의 facelet이 j의 home에서 몇 번째인지
//   (cubejs/Kociemba 관례: facelets[home_i[0]] = home_j[o] → 꼬임 o)
export function cornerTwist(facelets) {
  let sum = 0;
  const twists = [];
  for (let i = 0; i < 8; i++) {
    const home = CORNER_FACELETS[i];
    const q = facelets[home[0]];
    const j = CORNER_OF[q];
    const origin = CORNER_FACELETS[j];
    const o = origin.indexOf(q);
    sum += o;
    if (o) twists.push({ cell: home[0], rule: 'twistItem', detail: '코너 조각 꼬임 ' + o + ' (칸 ' + (home[0] + 1) + ')' });
  }
  const violations = sum % 3 === 0 ? [] : [{
    cell: -1, rule: 'twist', detail: '코너 꼬임 합 ' + sum + ' (3으로 나누어떨어져야 함)',
  }];
  return { sum, violations, twists };
}

// 자리배치 홀짝: 코너 자리순열 홀짝 == 모서리 자리순열 홀짝
export function parityCheck(facelets) {
  const cornerPerm = CORNER_FACELETS.map((home) => CORNER_OF[facelets[home[0]]]);
  const edgePerm = EDGE_FACELETS.map((home) => EDGE_OF[facelets[home[0]]]);
  const cp = permutationParity(cornerPerm);
  const ep = permutationParity(edgePerm);
  const violations = cp === ep ? [] : [{
    cell: -1, rule: 'parity',
    detail: '자리배치 홀짝 불일치 (코너 ' + (cp ? '홀' : '짝') + ' / 모서리 ' + (ep ? '홀' : '짝') + ')',
  }];
  return { cornerParity: cp, edgeParity: ep, violations };
}

export function permutationParity(perm) {
  const a = perm.slice();
  let inv = 0;
  for (let i = 0; i < a.length; i++)
    for (let j = i + 1; j < a.length; j++)
      if (a[i] > a[j]) inv++;
  return inv % 2;
}

// 검증 통과 시에만 facelets를 돌려준다 (실패 시 message와 함께 throw)
export function requireValid(raw) {
  const r = validateInput(raw);
  if (!r.ok) {
    const err = new Error(r.message);
    err.violations = r.violations;
    err.disassembly = r.disassembly;
    throw err;
  }
  return r.facelets;
}
