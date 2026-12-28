// S2 어댑터 규명 v3: kpuzzle 조각 인덱스 ↔ facelet 54 매핑 계산
//
// 원리:
//  - 내 엔진(=cubejs)은 facelet permutation으로 이동 효과를 정확히 계산한다 (S1 검증 1000/1000).
//  - kpuzzle Transformation은 "조각 순서(Reid) + 정향" 인코딩이다.
//  - 양 쪽 모두 18개 이동의 permutation/orientation을 가진다.
//  - "같은 이동"에 대해 두 인코딩이 같은 변환이 되도록 매핑(조각 순서 대응 + 정향 규칙)을
//    전수 탐색으로 찾는다.
//
// 매핑 후보:
//   E_ORDER: my edge slot (UR,UF,UL,UB,DR,DF,DL,DB,FR,FL,BL,BR)
//            → kpuzzle EDGE index 0..11 (bijection, 12! 중 유한 후보)
//   탐색을 좁히기 위해: kpuzzle U,CORNperm=[1,2,3,0,...] 와 cubejs U cp=[3,0,1,2,...] 비교.
//   cubejs 코너 순서: URF, UFL, ULB, UBR, DFR, DLF, DBL, DRB  (lib/cube.js)
//   kpuzzle U가 0→1→2→3→0 순환 = U레이어 4조각.
//   cubejs U는 3→0→1→2 (cp[0]=UBR=3: 칸 0(URF자리)에 조각3이 옴) → 0←3,1←0,2←1,3←2.
//   kpuzzle U는 0←3? (perm[0]=1 → "slot 0에 piece 1"? kpuzzle convention: permutation[i] =
//     "piece i가 position permutation[i]로 간다" 또는 "position i에 piece permutation[i]".
//   두 관습을 모두 시험:
//     A: pos i ← piece perm[i]  → kpuzzle U: pos0←1,pos1←2,pos2←3,pos3←0 (0←3의 역: 0←3이 되려면 perm=[3,0,1,2])
//     B: piece i → pos perm[i]  → kpuzzle U: piece0→pos1, piece1→pos2, piece2→pos3, piece3→pos0
//
//   내 엔진의 U: facelet에서 U레이어 코너 8,9,20(UFR) → ... 계산으로 얻은 cp = [3,0,1,2,...]
//   (cubejs asString 방식) = 관습 A로 읽으면 pos0←piece3.
//   → kpuzzle U를 관습 B로 읽으면 piece0→pos1, 즉 pos1←piece0. kpuzzle perm=[1,2,3,0]을
//     관습 B로 해석하면 pos: piece0→1, piece1→2, piece2→3, piece3→0 ⇒ pos0←piece3, pos1←piece0...
//     = 관습 A의 [3,0,1,2]와 동일! 그러니 kpuzzle 관습 B == cubejs 관습 A.
//
//   따라서: kpuzzle의 코너/모서리 "인덱스 순서"만 알면 매핑 결정.
//   kpuzzle 코너 순서 후보 (Reid 표준): [UFR, URB, UBR, ULB, DFR, DRB, DBL, DLF]
//   kpuzzle 모서리 순서 후보 (Reid 표준): [UF, UR, UB, UL, DF, DR, DB, DL, FR, FL, BR, BL]
//
// 검증: 18개 이동 전부에 대해 "kpuzzle 이동의 cubie(위 순서 해석) == cubejs cubie(내 순서)"가
//       bijection 하에 일치하는가. 일치하면 그 bijection이 어댑터 정본.
const P = 'C:/Users/PRINCESS-PC/Documents/piccube-solver/';
const fs = require('fs');
const L = [];
const flush = () => fs.writeFileSync(P + 'out_map3.txt', L.join('\n') + '\n', 'utf8');
const log = (s) => { L.push(s); flush(); };
log('START');

const Cube = require(P + 'node_modules/cubejs');
const { Puzzles } = require(P + 'node_modules/kpuzzle');
const def = Puzzles['333'];

// 내 엔진(facelet) 기준으로 18개 이동의 cubie 상태 생성 (cubejs 내부 사용)
const myCubie = (token) => {
  const q = new Cube();
  q.move(token);
  return { cp: q.cp.slice(), co: q.co.slice(), ep: q.ep.slice(), eo: q.eo.slice(), center: q.center.slice() };
};

// 모서리 12·코너 8 "물리 조각" 정의 (내 엔진 순서):
//  cubejs 코너 i = 조각 이름 (lib/cube.js): URF, UFL, ULB, UBR, DFR, DLF, DBL, DRB
//  cubejs 모서리 i = UR, UF, UL, UB, DR, DF, DL, DB, FR, FL, BL, BR
const MY_CORNERS = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const MY_EDGES = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];

// kpuzzle 이동 permutation을 "pos ← piece" (관습 A) 로 해석한 cubie:
const kpMoveA = (name) => {
  const t = def.moves[name];
  return { cp: t.CORNER.permutation.slice(), co: t.CORNER.orientation.slice(),
           ep: t.EDGE.permutation.slice(), eo: t.EDGE.orientation.slice() };
};
// kpuzzle 코너/모서리 이름 (추정): Reid 순서
const KP_CORNERS = ['UFR', 'URB', 'UBR', 'ULB', 'DFR', 'DRB', 'DBL', 'DLF'];
const KP_EDGES = ['UF', 'UR', 'UB', 'UL', 'DF', 'DR', 'DB', 'DL', 'FR', 'FL', 'BR', 'BL'];

// bijection: 내 조각 i → kpuzzle 인덱스 map[i]
function buildMap(namesMy, namesKp) {
  const map = new Array(namesMy.length).fill(-1);
  for (let i = 0; i < namesMy.length; i++) {
    const key = namesMy[i];
    const rot = key.slice(1) + key[0];
    const j = namesKp.indexOf(key) >= 0 ? namesKp.indexOf(key) : namesKp.indexOf(rot);
    if (j < 0) return null;
    map[i] = j;
  }
  if (new Set(map).size !== namesMy.length) return null;
  return map;
}

const cornerMap = buildMap(MY_CORNERS, KP_CORNERS);
const edgeMap = buildMap(MY_EDGES, KP_EDGES);
log('cornerMap=' + (cornerMap ? cornerMap.join(',') : 'FAIL'));
log('edgeMap=' + (edgeMap ? edgeMap.join(',') : 'FAIL'));

// 이동 18종 대조: 내 cubie를 kpuzzle 인코딩으로 변환한 것 == kpuzzle 이동 permutation?
const BASE = new Cube(); // identity cubie (cp=0..7)
const baseC = { cp: [0,1,2,3,4,5,6,7], co: [0,0,0,0,0,0,0,0], ep: [0,1,2,3,4,5,6,7,8,9,10,11], eo: new Array(12).fill(0) };

function toKp(cubie) {
  // 이동 permutation 변환: kp_perm[j] = cornerMap[ my_perm[i] ] where j = cornerMap[i]
  const kpCp = new Array(8).fill(-1), kpCo = new Array(8).fill(0);
  for (let i = 0; i < 8; i++) {
    const j = cornerMap[i];
    if (j < 0) return null;
    kpCp[j] = cornerMap[cubie.cp[i]];
    kpCo[j] = cubie.co[i];
  }
  const kpEp = new Array(12).fill(-1), kpEo = new Array(12).fill(0);
  for (let i = 0; i < 12; i++) {
    const j = edgeMap[i];
    if (j < 0) return null;
    kpEp[j] = edgeMap[cubie.ep[i]];
    kpEo[j] = cubie.eo[i];
  }
  return { cp: kpCp, co: kpCo, ep: kpEp, eo: kpEo };
}

let mism = 0, details = [];
for (const name of ['U', 'R', 'F', 'D', 'L', 'B', "U'", "R'", "F'", "D'", "L'", "B'", 'U2', 'R2', 'F2', 'D2', 'L2', 'B2']) {
  const mine = myCubie(name);
  const kp = kpMoveA(name);
  const t = toKp(mine);
  const okC = t && t.cp.join(',') === kp.cp.join(',') && t.co.join(',') === kp.co.join(',');
  const okE = t && t.ep.join(',') === kp.ep.join(',') && t.eo.join(',') === kp.eo.join(',');
  if (!okC || !okE) {
    mism++;
    if (details.length < 6) details.push(name + ' mine=' + JSON.stringify(t) + ' kp=' + JSON.stringify(kp));
  }
}
log('move permutation match over 18 tokens: mismatches=' + mism);
for (const d of details) log('  ' + d);
log('DONE');
flush();
