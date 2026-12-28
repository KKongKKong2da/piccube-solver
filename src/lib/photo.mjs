// S5-2 사진 인식 (PLAN §5-S5 5-2, §4-B1/B3, §4-F1~F3)
//
// 흐름
//   6장 업로드 → 1:1 정사각형만 허용 (그 외 거부)
//   면당 3x3 분할 → 54칸 특징 벡터 → 정답 지도 특징과 매칭 → 54칸 확정
//   신뢰도 낮은 칸 → 점멸 표시 → 탭 정정 → S4 흐름 재진입
//
// 특징 = 9칸 분할 각 칸의 평균색 (r,g,b). 정답 지도는 "지도 편집(S5-1)된
//   map/rot"에서 파생한 특징 테이블을 쓴다. 매칭은 전역 비용을 최소화하는
//   그리디 + 2-교환 개선 (Hungarian까지 필요하지 않다: 54개, 정답이 명확한
//   자연 사진 격자).
//
// 신뢰도 = 한 칸의 특징이 최적 후보와 얼마나 떨어졌는지 + 경쟁 후보와의 여유.
//   낮으면 "점멸" 표시 후보로 반환한다.
//
// 순수 로직만 있다. 픽셀 배열을 받는 경계(pixelGrid)가 이미지 디코더와 접점이며,
// node 검증에서는 PPM 파서(scripts/_ppm.mjs)로 픽셀을 만든다.
// 브라우저에서는 pages가 canvas로 픽셀을 만든다. 큐브 이동 계산은 없다 (규칙 4).

const FACE_ORDER = ['U', 'R', 'F', 'D', 'L', 'B'];
export { FACE_ORDER };

// ── 업로드 규격 (B1/B3) ───────────────────────────────────────────
// 1:1 정사각형만 허용. 그 외는 거부 (B3의 크롭을 적용하는 것은 S5 범위 밖:
//PLAN B3는 "정사각형이 아닌 이미지는 정중앙 사각형 크롭"을 정답 지도 촬영
// 항목으로 규정했고, 5-2는 1:1 정사각형만 허용으로 규정 → 거부한다.)
export function checkSquare(w, h, tol = 0.02) {
  if (!(w > 0 && h > 0)) return { ok: false, why: '이미지 크기가 없습니다' };
  const ratio = w / h;
  if (Math.abs(ratio - 1) > tol) {
    return { ok: false, why: `1:1 정사각형만 허용 (현재 ${w}x${h})` };
  }
  return { ok: true, w, h };
}

// ── 면 이미지 → 9칸 평균색 (B1: 면당 1장 9칸 분할) ────────────────
// pixels: 길이 w*h*3 (r,g,b 순, row-major). 정사각형이므로 칸변 = w/3.
export function splitFace(pixels, w, h) {
  if (pixels.length !== w * h * 3) throw new Error('pixel buffer length mismatch');
  const cell = w / 3;
  if (!Number.isInteger(cell)) throw new Error('면 이미지는 3으로 나누어떨어져야 합니다: ' + w);
  const out = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      let sr = 0, sg = 0, sb = 0, n = 0;
      const y0 = Math.floor(r * cell), y1 = Math.floor((r + 1) * cell);
      const x0 = Math.floor(c * cell), x1 = Math.floor((c + 1) * cell);
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = (y * w + x) * 3;
          sr += pixels[i]; sg += pixels[i + 1]; sb += pixels[i + 2];
          n++;
        }
      }
      out.push([sr / n, sg / n, sb / n]);
    }
  }
  return out; // 9칸, 면 전개도 순서 (row-major)
}

// ── 정답 지도 특징 테이블 ────────────────────────────────────────
// map/rot (S5-1 편집 결과)과 면별 9칸 기본색 faceColor[faceIndex][cell] = [r,g,b]로
// "정답 시딩 칸 특징"을 만든다. 여기서 특징은 색만 쓴다 (그림 회전의 색 인코딩은
// 사진 인식의 1차 범위 밖: 회전까지 구분하는 특징은 후속).
export function mapFeatures(map, faceColor) {
  const out = new Array(54);
  for (let p = 0; p < 54; p++) {
    const piece = map[p];
    out[p] = faceColor[Math.floor(piece / 9)][piece % 9];
  }
  return out;
}

// ── 54칸 자동 매칭 ───────────────────────────────────────────────
// observed[54] = 관측 칸 p의 색, target[54] = 정답 지도 칸 q의 색
// 반환
//   assign[p] = 매칭된 조각 번호 q
//   conf[p]   = 0..1 신뢰도
//   lowConf   = 신뢰도 낮아 "점멸" 표시할 칸 목록
//   candidates[p] = 칸 p의 후보 조각 목록 (비용 순 상위 6개) — 탭 정정 순환용
export function matchCells(observed, target, lowThreshold = 0.6) {
  const N = observed.length;
  if (N !== 54 || target.length !== 54) throw new Error('matchCells: 54 required');

  // 비용 행렬 (정수: 색 거리 제곱의 합)
  const cost = new Array(N);
  for (let p = 0; p < N; p++) {
    const row = new Int32Array(N);
    const [r, g, b] = observed[p];
    for (let q = 0; q < N; q++) {
      const [tr, tg, tb] = target[q];
      const dr = r - tr, dg = g - tg, db = b - tb;
      row[q] = dr * dr + dg * dg + db * db;
    }
    cost[p] = row;
  }

  // 그리디 2단계:
  //  1단계 "상호 최저" 쌍 확정 — p의 최고 후보 q가 q의 최고 후보 p인 쌍.
  //      노이즈·그림자 칸이 남의 자리를 빼앗는 전파를 막는다.
  //  2단계 잔여만 전역 비용 순 그리디.
  const rowMin = new Array(N);   // p의 최고 후보 열
  const rowMinC = new Int32Array(N);
  const colMin = new Array(N);   // q의 최고 후보 행
  const colMinC = new Int32Array(N);
  for (let p = 0; p < N; p++) {
    let bq = -1, bc = Infinity;
    for (let q = 0; q < N; q++) if (cost[p][q] < bc) { bc = cost[p][q]; bq = q; }
    rowMin[p] = bq; rowMinC[p] = bc;
  }
  for (let q = 0; q < N; q++) {
    let bp = -1, bc = Infinity;
    for (let p = 0; p < N; p++) if (cost[p][q] < bc) { bc = cost[p][q]; bp = p; }
    colMin[q] = bp; colMinC[q] = bc;
  }

  const rowUsed = new Array(N).fill(false);
  const colUsed = new Array(N).fill(false);
  const assign = new Array(N).fill(-1);

  const mutual = [];
  for (let p = 0; p < N; p++) {
    const q = rowMin[p];
    if (colMin[q] === p) mutual.push([cost[p][q], p, q]);
  }
  mutual.sort((a, b) => a[0] - b[0]);
  for (const [c, p, q] of mutual) {
    if (rowUsed[p] || colUsed[q]) continue;
    rowUsed[p] = true; colUsed[q] = true; assign[p] = q;
  }

  const pairs = [];
  for (let p = 0; p < N; p++) {
    if (rowUsed[p]) continue;
    for (let q = 0; q < N; q++) if (!colUsed[q]) pairs.push([cost[p][q], p, q]);
  }
  pairs.sort((a, b) => a[0] - b[0]);
  for (const [c, p, q] of pairs) {
    if (rowUsed[p] || colUsed[q]) continue;
    rowUsed[p] = true; colUsed[q] = true;
    assign[p] = q;
  }

  // 2-교환 개선 (전역 비용 감소 시 계속)
  let improved = true;
  let guard = 0;
  while (improved && guard < 400) {
    improved = false; guard++;
    for (let p = 0; p < N; p++) {
      for (let p2 = p + 1; p2 < N; p2++) {
        const q = assign[p], q2 = assign[p2];
        const cur = cost[p][q] + cost[p2][q2];
        const alt = cost[p][q2] + cost[p2][q];
        if (alt < cur) { assign[p] = q2; assign[p2] = q; improved = true; }
      }
    }
  }

  // 신뢰도: 상호 최저면 1, 잔여는 열 제약 하한 대비 열림 비율. 낮으면 점멸.
  const conf = new Array(N);
  const lowConf = [];
  for (let p = 0; p < N; p++) {
    const q = assign[p];
    let c;
    if (rowMin[p] === q && colMin[q] === p) {
      c = 1;
    } else {
      const mine = cost[p][q];
      // 나열 제약 하한: 이 열이 이미 썼으므로 "두 번째로 좋은 열"을 하한으로 쓴다
      const second = mine === rowMinC[p]
        ? (() => { let s = Infinity; for (let k = 0; k < N; k++) if (k !== q && cost[p][k] < s) s = cost[p][k]; return s; })()
        : rowMinC[p];
      c = (second + mine) === 0 ? 1 : second / (second + mine);
    }
    conf[p] = Math.max(0, Math.min(1, c));
    if (conf[p] < lowThreshold) lowConf.push({ cell: p, conf: conf[p], cost: cost[p][q] });
  }

  // 탭 정정용 후보: 각 칸의 비용 순 상위 6개 열 (중심은 조각 6종만 해당하지 않고
  // 종류 규칙은 S4 입력 검증이 잡는다 — 여기는 색 후보만 낸다)
  const candidates = new Array(N);
  for (let p = 0; p < N; p++) {
    const order = [];
    for (let q = 0; q < N; q++) order.push([cost[p][q], q]);
    order.sort((a, b) => a[0] - b[0]);
    candidates[p] = order.slice(0, 6).map((x) => x[1]);
  }

  return { assign, conf, lowConf, candidates };
}

// ── S4 재진입용 정제 ─────────────────────────────────────────────
// 인식 결과를 facelets 54칸으로 확정 (미매핑은 null)
export function toFacelets(assign) {
  const out = new Array(54);
  for (let p = 0; p < 54; p++) out[p] = assign[p] === -1 ? null : assign[p];
  return out;
}
