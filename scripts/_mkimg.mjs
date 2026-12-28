// S5 검증용 이미지 생성
//  - testimg/face0.png   90x90 정사각형 (정상 업로드)
//  - testimg/nonsquare.png 120x90 (1:1 아님 → 거부 확인)
//  - testimg/guide0..5.png / testimg/cube0..5.png : 54색 6면 세트 (매칭·정정 테스트)
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { faceColor, facePixels } from './_ppm.mjs';

const CRC = (() => { const t = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; })();
const crc32 = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const t = Buffer.from(type, 'ascii'); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(Buffer.concat([t, data]))); return Buffer.concat([l, t, data, c]); };

function png(w, h, px) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const s = w * 3, raw = Buffer.alloc(h * (s + 1));
  for (let y = 0; y < h; y++) { raw[y * (s + 1)] = 0; for (let i = 0; i < s; i++) raw[y * (s + 1) + 1 + i] = px[y * s + i]; }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

mkdirSync('testimg', { recursive: true });

function grid(w, h, colors) {
  const px = new Uint8Array(w * h * 3), cw = w / 3, ch = h / 3;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const [R, G, B] = colors[r * 3 + c];
    for (let y = Math.floor(r * ch); y < Math.floor((r + 1) * ch); y++)
      for (let x = Math.floor(c * cw); x < Math.floor((c + 1) * cw); x++) {
        const k = (y * w + x) * 3; px[k] = R; px[k + 1] = G; px[k + 2] = B;
      }
  }
  return px;
}

const C9 = [[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 0], [255, 0, 255], [0, 255, 255], [128, 0, 0], [0, 128, 0], [0, 0, 128]];
writeFileSync('testimg/face0.png', png(90, 90, grid(90, 90, C9)));
writeFileSync('testimg/nonsquare.png', png(120, 90, grid(120, 90, C9)));

// 54색 6면 세트: guide = 정답(조각 p가 칸 p), cube = facelets 인자 상태
const FC = faceColor();
export function writeFaceSet(prefix, faceletsByFace, tag = '') {
  const paths = [];
  for (let f = 0; f < 6; f++) {
    const colors = new Array(9);
    for (let c = 0; c < 9; c++) {
      const q = faceletsByFace[f][c];
      colors[c] = FC[Math.floor(q / 9)][q % 9];
    }
    const p = `testimg/${prefix}${tag}${f}.png`;
    writeFileSync(p, png(90, 90, grid(90, 90, colors)));
    paths.push(p);
  }
  return paths;
}

// 기본 세트 (정답 상태 = 정답 지도 + 정답 큐브)
if (process.argv[1] && process.argv[1].includes('_mkimg.mjs')) {
  const solved = [];
  for (let f = 0; f < 6; f++) solved.push(Array.from({ length: 9 }, (_, c) => f * 9 + c));
  writeFaceSet('guide', solved);
  writeFaceSet('cube', solved);
  console.log('생성: face0.png, nonsquare.png, guide0..5.png, cube0..5.png (정답 세트)');
}
