// S5-1 정답 지도 편집 (PLAN §5-S5 5-1, §4-B4)
//
// 지도 = 두 테이블의 쌍
//   map[54] : 큐브 칸 p에 정답으로 오는 조각 번호 (validateInput의 입력과 같은 정의)
//   rot[54] : 그 조각 그림의 회전각 0/90/180/270 (면 정면 시계)
//
// 편집 조작 (B4)
//   칸 탭        = 그 칸의 조각 그림 90도 회전 (rot[p] += 90, 4번이면 원상)
//   두 칸 선택   = 두 칸의 (조각, 회전) 쌍을 통째 교환
//   저장·재사용  = localStorage (piccube.map.v1)
//
// 위치 교환은 조각 자리 스왑과 그 조각의 각을 같이 옮긴다 (칸이 각도를保有하므로
// 칸 단위로 교환하면 자동으로 함께 이동한다).
//
// 로직 중복 금지 (규칙 4): 큐브 이동 계산은 cubeEngine.mjs만. 지도 편집은
// 순열 조작만 다루므로 큐브 이동을 호출하지 않는다.

import { KIND_OF } from './cubeEngine.mjs';

export const MAP_KEY = 'piccube.map.v1';

export const solvedMap = () => Array.from({ length: 54 }, (_, i) => i);
export const solvedRot = () => new Array(54).fill(0);

// 칸 탭 = 조각 90도 회전
export function rotateCell(map, rot, cell) {
  const next = rot.slice();
  next[cell] = (next[cell] + 90) % 360;
  return { map: map.slice(), rot: next };
}

// 두 칸 선택 = (조각, 회전) 쌍 통째 교환
export function swapCells(map, rot, a, b) {
  const nm = map.slice(), nr = rot.slice();
  nm[a] = map[b]; nm[b] = map[a];
  nr[a] = rot[b]; nr[b] = rot[a];
  return { map: nm, rot: nr };
}

// 편집 후 상태가 유효한지 (조각 0~53 중복·누락 없고 회전각은 90 단위)
export function validateMap(map, rot) {
  const problems = [];
  if (!Array.isArray(map) || map.length !== 54) problems.push('map length');
  if (!Array.isArray(rot) || rot.length !== 54) problems.push('rot length');
  if (problems.length) return { ok: false, problems };
  const seen = new Set();
  for (let p = 0; p < 54; p++) {
    const q = map[p];
    if (!Number.isInteger(q) || q < 0 || q > 53) problems.push('map cell ' + (p + 1) + ' = ' + q);
    else if (seen.has(q)) problems.push('map duplicate piece ' + (q + 1));
    else seen.add(q);
    if (![0, 90, 180, 270].includes(rot[p])) problems.push('rot cell ' + (p + 1) + ' = ' + rot[p]);
  }
  for (let q = 0; q < 54; q++) if (!seen.has(q)) problems.push('map missing piece ' + (q + 1));
  return { ok: problems.length === 0, problems };
}

// 저장 · 복구 (저장 포맷: { map: number[54], rot: number[54] })
export function saveMap(storage, map, rot) {
  const v = validateMap(map, rot);
  if (!v.ok) throw new Error('saveMap: invalid map (' + v.problems[0] + ')');
  storage.setItem(MAP_KEY, JSON.stringify({ map, rot }));
  return true;
}

export function loadMap(storage) {
  let raw = null;
  try { raw = storage.getItem(MAP_KEY); } catch (e) { return null; }
  if (!raw) return null;
  let parsed;
  try { parsed = JSON.parse(raw); } catch (e) { return null; }
  if (!parsed || !Array.isArray(parsed.map) || !Array.isArray(parsed.rot)) return null;
  const v = validateMap(parsed.map, parsed.rot);
  if (!v.ok) return null;
  return { map: parsed.map.slice(), rot: parsed.rot.slice() };
}

// B4: 유사 칸 검사 = 경고만, 차단 없음 (54칸 평균색 비교). node 검증용 순수 함수.
// colors[p] = 0..255의 밝기/색 정수. 면마다 평균을 비교해 평균에서 먼 칸을 반환한다.
export function flagSimilarCells(colors, thresholdRatio = 0.15) {
  if (!Array.isArray(colors) || colors.length !== 54) return [];
  const faces = [];
  for (let f = 0; f < 6; f++) faces.push(colors.slice(f * 9, f * 9 + 9));
  const flagged = [];
  for (let f = 0; f < 6; f++) {
    const face = faces[f];
    const mean = face.reduce((a, b) => a + b, 0) / face.length;
    const spread = face.map((c) => Math.abs(c - mean));
    const maxSpread = Math.max(...spread, 1);
    const thr = Math.max(mean * thresholdRatio, maxSpread * 0.6);
    face.forEach((c, i) => {
      if (Math.abs(c - mean) > thr) flagged.push({ cell: f * 9 + i, dev: Math.abs(c - mean), mean });
    });
  }
  return flagged;
}
