// localStorage 저장·복구 (S1).
// 키: piccube.state.v1 = JSON { facelets: number[54], centers: number[6] }
// localStorage가 없는 환경(node 검증)에서는 인jected storage를 쓴다.

export const STORAGE_KEY = 'piccube.state.v1';

const isValidFacelets = (a) =>
  Array.isArray(a) && a.length === 54 &&
  a.every((v) => Number.isInteger(v) && v >= 0 && v < 54) &&
  new Set(a).size === 54;

const isValidCenters = (a) =>
  Array.isArray(a) && a.length === 6 &&
  a.every((v) => [0, 90, 180, 270].includes(v));

export function saveState(storage, facelets, centers) {
  const payload = JSON.stringify({ facelets, centers });
  storage.setItem(STORAGE_KEY, payload);
  return payload;
}

// 복구: 없거나 손상되면 null 반환 (호출측에서 푼 상태로 초기화)
export function loadState(storage) {
  let raw = null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch (e) {
    return null;
  }
  if (!raw) return null;
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    return null;
  }
  if (!parsed || typeof parsed !== 'object') return null;
  if (!isValidFacelets(parsed.facelets)) return null;
  if (!isValidCenters(parsed.centers)) return null;
  return { facelets: parsed.facelets.slice(), centers: parsed.centers.slice() };
}

export function clearState(storage) {
  storage.removeItem(STORAGE_KEY);
}

// node에서 쓰는 최소 localStorage 호환 스텁 (검증용, 앱에서는 브라우저 구현 사용)
export function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}
