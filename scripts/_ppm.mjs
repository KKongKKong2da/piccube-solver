// S5 테스트 이미지 생성기 (PPM P6, 면당 1장 정사각형)
//
// 도안 ㄴ(숫자 1~54)의 색 버전: 조각 번호마다 고유 색 54종.
// 면 기본색 테이블 faceColor[6][9]를 정하고, 이미지 칸 (면 f, 칸 c)의 색 =
// faceColor[f][c] (정답 상태 = 조각 p가 칸 p에 있으므로 색 = faceColor[f][c]).
//
// 노이즈(disturb)로 일부 칸 색을 흔들어서 신뢰도 낮은 칸 → 점멸 → 정정 흐름을
// 테스트한다. 순수 JS, node 내장 모듈만 사용.

import { writeFileSync } from 'node:fs';

export const FACE_ORDER = ['U', 'R', 'F', 'D', 'L', 'B'];

// HSL → RGB
export function hsl(h, s, l) {
  const cc = (1 - Math.abs(2 * l - 1)) * s;
  const x = cc * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - cc / 2;
  let r, g, b;
  if (h < 60) [r, g, b] = [cc, x, 0];
  else if (h < 120) [r, g, b] = [x, cc, 0];
  else if (h < 180) [r, g, b] = [0, cc, x];
  else if (h < 240) [r, g, b] = [0, x, cc];
  else if (h < 300) [r, g, b] = [x, 0, cc];
  else [r, g, b] = [cc, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

// 면 f의 9칸 색 (전개도 순서 row-major): 조각 f*9+c → 고유 색
// 54색 분리도: golden-angle hue 137.507° 로 순환 + 채도/밝기 3단 조합.
// 인접 조각 색간 거리를 키워 사진 인식 테스트가 색 중첩으로 붕괴하지 않게 한다.
const SAT = [0.90, 0.55, 0.75];
const LIG = [0.50, 0.72, 0.34];
export function faceColor() {
  const out = [];
  for (let f = 0; f < 6; f++) {
    const row = [];
    for (let c = 0; c < 9; c++) {
      const piece = f * 9 + c;
      const hue = (piece * 137.507) % 360;
      const s = SAT[piece % 3];
      const l = LIG[Math.floor(piece / 3) % 3];
      row.push(hsl(hue, s, l));
    }
    out.push(row);
  }
  return out;
}

// 면 이미지 픽셀 (w×h 정사각형, 9칸 분할)
// colors: 9칸 색. disturb: {칸인덱스: [dr,dg,db]} 노이즈.
export function facePixels(w, h, colors, disturb = {}) {
  const px = new Uint8Array(w * h * 3);
  const cell = w / 3;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const i = r * 3 + c;
      let [rr, gg, bb] = colors[i];
      const d = disturb[i];
      if (d) { rr = clamp(rr + d[0]); gg = clamp(gg + d[1]); bb = clamp(bb + d[2]); }
      for (let y = Math.floor(r * cell); y < Math.floor((r + 1) * cell); y++) {
        for (let x = Math.floor(c * cell); x < Math.floor((c + 1) * cell); x++) {
          const k = (y * w + x) * 3;
          px[k] = rr; px[k + 1] = gg; px[k + 2] = bb;
        }
      }
    }
  }
  return px;
}

const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));

export function writePPM(path, w, h, px) {
  const header = Buffer.from('P6\n' + w + ' ' + h + '\n255\n', 'ascii');
  writeFileSync(path, Buffer.concat([header, Buffer.from(px)]));
  return path;
}

// PPM 읽기 → { w, h, px: Uint8Array }
import { readFileSync } from 'node:fs';
export function readPPM(path) {
  const buf = readFileSync(path);
  let pos = 0;
  const readToken = () => {
    while (pos < buf.length && (buf[pos] === 32 || buf[pos] === 10 || buf[pos] === 9)) pos++;
    let s = '';
    while (pos < buf.length && buf[pos] !== 32 && buf[pos] !== 10 && buf[pos] !== 9) s += String.fromCharCode(buf[pos++]);
    return s;
  };
  const magic = readToken();
  if (magic !== 'P6') throw new Error('not P6 PPM: ' + magic);
  const w = Number(readToken());
  const h = Number(readToken());
  const maxv = Number(readToken());
  if (maxv !== 255) throw new Error('PPM maxval ' + maxv);
  pos++; // single whitespace after maxval
  const px = new Uint8Array(buf.subarray(pos, pos + w * h * 3));
  return { w, h, px };
}
