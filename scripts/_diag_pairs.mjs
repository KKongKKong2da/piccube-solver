// 실측: movePermutation이 만드는 코너 짝 (slot i, 면 n) <- (조각 j,Home면 m)과 꼬임 o
// pieceModel.stickerAngle의 throw 원인을 짝 단위 전수 조사로 규명한다.
import '../scripts/_logto.mjs';
import { FACES, movePermutation, randomMoves } from '../src/lib/cubeEngine.mjs';
import { CORNER_FACELETS, EDGE_FACELETS, CORNER_OF, EDGE_OF } from '../src/lib/geom3d.mjs';
import { solvedCubies, applyCubieMove, stickerAngle } from '../src/lib/pieceModel.mjs';

const SLICES = ['E', "E'", 'E2', 'M', "M'", 'M2', 'S', "S'", 'S2'];
const WHOLE = ['x', "x'", 'y', "y'", 'z', "z'"];
const TOKENS = [...FACES.flatMap((f) => [f, f + "'", f + '2']), ...SLICES, ...WHOLE];

const cornerPairs = new Map();
const edgePairs = new Map();
for (const t of TOKENS) {
  const perm = movePermutation(t);
  for (let i = 0; i < 8; i++) for (let n = 0; n < 3; n++) {
    const src = perm[CORNER_FACELETS[i][n]];
    const j = CORNER_OF[src];
    const m = CORNER_FACELETS[j].indexOf(src);
    const o = (((n - m) % 3) + 3) % 3;
    const k = i + ',' + n + ',' + j + ',' + m;
    if (!cornerPairs.has(k)) cornerPairs.set(k, new Set());
    cornerPairs.get(k).add(o);
  }
  for (let i = 0; i < 12; i++) for (let n = 0; n < 2; n++) {
    const src = perm[EDGE_FACELETS[i][n]];
    const j = EDGE_OF[src];
    const m = EDGE_FACELETS[j].indexOf(src);
    const o = (((n - m) % 2) + 2) % 2;
    const k = i + ',' + n + ',' + j + ',' + m;
    if (!edgePairs.has(k)) edgePairs.set(k, new Set());
    edgePairs.get(k).add(o);
  }
}
const size = (m) => { const c = { 1: 0, 2: 0, 3: 0 }; m.forEach((s) => { c[s.size]++; }); return c; };
console.log('perm 코너 짝', cornerPairs.size, '꼬임종수분포', JSON.stringify(size(cornerPairs)));
console.log('perm 모서리 짝', edgePairs.size, '종수분포', JSON.stringify(size(edgePairs)));

const liveC = new Map();
for (let s = 0; s < 300; s++) {
  let st = solvedCubies();
  for (const t of randomMoves(20)) st = applyCubieMove(st, t);
  for (let i = 0; i < 8; i++) {
    const j = st.cp[i], o = st.co[i];
    for (let n = 0; n < 3; n++) {
      const m = (((n - o) % 3) + 3) % 3;
      const k = i + ',' + n + ',' + j + ',' + m;
      if (!liveC.has(k)) liveC.set(k, new Set());
      liveC.get(k).add(o);
    }
  }
}
let missing = 0, conflict = 0;
liveC.forEach((set, k) => {
  const allowed = cornerPairs.get(k);
  if (!allowed) { missing++; if (missing < 6) console.log('perm에 없는 짝', k, 'o=', [...set].join('/')); return; }
  for (const o of set) if (!allowed.has(o)) { conflict++; if (conflict < 6) console.log('꼬임 불일치', k, 'live', o, 'allowed', [...allowed].join('/')); }
});
console.log('알짜 코너 짝', liveC.size, 'perm에 없는 짝', missing, '꼬임 불일치', conflict);

let thrown = 0, ok = 0;
const seen = new Set();
for (let s = 0; s < 200; s++) {
  let st = solvedCubies();
  for (const t of randomMoves(20)) st = applyCubieMove(st, t);
  for (let i = 0; i < 8; i++) {
    const j = st.cp[i], o = st.co[i];
    for (let n = 0; n < 3; n++) {
      const m = (((n - o) % 3) + 3) % 3;
      const q = CORNER_FACELETS[j][m], p = CORNER_FACELETS[i][n];
      const key = q * 54 + p;
      if (seen.has(key)) continue;
      seen.add(key);
      try { stickerAngle(q, p); ok++; }
      catch (e) { thrown++; if (thrown < 8) console.log('THROW', e.message, '| i=' + i, 'n=' + n, 'j=' + j, 'm=' + m, 'o=' + o, 'q=' + q, 'p=' + p); }
    }
  }
}
console.log('코너 stickerAngle 짝 전수: 성공', ok, 'throw', thrown);

let thrownE = 0, okE = 0;
const seenE = new Set();
for (let s = 0; s < 200; s++) {
  let st = solvedCubies();
  for (const t of randomMoves(20)) st = applyCubieMove(st, t);
  for (let i = 0; i < 12; i++) {
    const j = st.ep[i], o = st.eo[i];
    for (let n = 0; n < 2; n++) {
      const m = (((n - o) % 2) + 2) % 2;
      const q = EDGE_FACELETS[j][m], p = EDGE_FACELETS[i][n];
      const key = q * 54 + p;
      if (seenE.has(key)) continue;
      seenE.add(key);
      try { stickerAngle(q, p); okE++; }
      catch (e) { thrownE++; if (thrownE < 8) console.log('THROW-E', e.message, '| i=' + i, 'n=' + n, 'j=' + j, 'm=' + m, 'q=' + q, 'p=' + p); }
    }
  }
}
console.log('모서리 stickerAngle 짝 전수: 성공', okE, 'throw', thrownE);
console.log('done');
