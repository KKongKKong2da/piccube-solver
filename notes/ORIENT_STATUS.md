# 조각 방향(사진 회전) 진행 상태 (2026-12-30 갱신)

## 현재 상태: S6 완료 (G1~G7 ALL PASS, 태그 v0.6-orient)

```
_out/v31.txt
G1 자리순열 == movePermutation : 33 / 33
G1 중심각 == centerModel       : 33 / 33
G2 방향 90단위 : 1000 / 1000
G3 왕복 facelets+rots : 1000 / 1000
G4 4수 전수: 상태 46741 충돌 쌍 58235 rots 상이 0
G4 5수 랜덤 120000종: 충돌 쌍 15785 rots 상이 0
G4 항등 확장 경로 동치: 2400 / 2400
G5 face turn 18종 자기면 규칙 : 18 / 18
G6 slice 포함 중심각 일치 : 1000 / 1000
G7 렌더(facelets 전용) == 엔진 조각48칸 : 1000 / 1000
PIECE-ORIENT GATES: ALL PASS

_out/vr2.txt
H1 렌더 각 == 스티커 엔진 조각 48칸 : 1000 / 1000
H2 90단위 + 중심칸==centers : 300 / 300
H3 왕복 렌더각 원상 : 300 / 300
H4 pages index/practice/map/scan + pieceModel rotate 반영
RENDER-ORIENT: ALL PASS
```

## G3(왕복) 잔여의 뿌리 (2026-12-30 해소)

- 원인은 `applyCubieMove`의 합성 **방향**이었다 (파생 cubieOf는 정상이었다).
  - `cubiePermOf(token)`의 P.cp[i] = "이동 후 자리 i에 오는 (이전 상태의) 자리"이며,
    이는 facelet `perm`과 같은 방향이다. 그래서 현재 상태를 옮길 때는
    `new.cp[i] = st.cp[P.cp[i]]` (facelet `next[p] = facelets[perm[p]]`와 동일 구조)로
    읽어야 한다. `cp[i] = P.cp[i]`(단일 이동을 상태로 덮어쓰는 방향)는 cubie가 매 이동마다
    한 칸씩 미끄러져 왕복 후 cp·ep에 잔여 순열이 남았다 (`_out/rt1.txt`).
  - 꼬임·뒤집힘은 이동 P의 값을 **더한다**: `co[i] = (st.co[P.cp[i]] + P.co[i]) % 3`.
    빼면 왕복 facelets·자리는 항등인데 co/eo 값만 전 종에서 부호 반전됐다 (`_out/g3root.txt`).
- 확정 검사 (`scripts/_diag_g3root.mjs` → `_out/g3root.txt`):
  단일 이동 33종 facelet 파생 == cubiePermOf 33/33, 알고리즘 20수 200종 파생==합성 200/200,
  왕복 3종 시드 facelets 항등·rots 전부 0.
- 렌더 중심칸 규약: 조각 48칸은 배치에서 결정(`pieceRenderRots`), 중심 6칸 각은
  `centers`(캡)가 정본 → `renderRots(facelets, centers)`가 그 두 개를 합친 정본.
  `pieceRenderRots`는 중심칸 0을 반환하므로 중심칸을 그것과 직접 비교하면 안 된다.
- 미사용 중복 로직 `src/lib/renderAngles.mjs`(축 9종 회전 탐색)는 폐기 → `_trash/20261230-s6/`.
  방향 계산은 `pieceModel.mjs`의 `stickerAngle`(ROT24 24종) 1곳만 쓴다 (규칙 4).

## 브라우저 확인 (정적 프리뷰 4173)

- practice: 섞기 → 54칸 마크 중 41개가 rotate(90/180/270deg), 되돌리기 → rotate 0개·"푼 상태".
- 빌드: `npm.cmd run build` 정적 export 6페이지 green.

## 실행 주의 (이 PC, S6 중 재확인)

- `node <runner> script.mjs out.txt`로 만든 out 파일은 sandbox read_file에 안 보이는 경우가 많다.
 filesystem MCP(read_text_file)로 읽으면 실재가 확인된다. Test-Path도 False를 반환한다.
  → 판정은 파일 내용 읽기로 할 것 (파일은 실제로 생성됨).
- PowerShell `>` 리다이렉트는 0바이트. `_go.cjs`/`_run_bg2.cjs`/`_spawn5.cjs` 사용.
- `verify_s5.mjs`는 실행에 30초 이상 (사진 생성·매칭) → 120초 상한 안에서 단일 호출로 실행.

## 사용자 지적 (정본 기록)

> "섞기를 눌렀을 때 숫자는 있는데 방향이 없다. 중심을 제외한 숫자의 방향도 0/90/180/270도로
> 돌려야 그림 퍼즐과 비슷해진다. 숫자만 맞추는 거라면 기존 큐브 솔버와 다를 바가 없다.
> 목적과 목표 둘 다 틀렸다."

인정된 결함: 렌더가 `String(조각번호+1)`만 출력하고 칸마다 사진 회전각을 보여주지 않는다.
중심 6칸만 방향(centers)을 갖고, 코너·모서리 48칸의 방향이 화면과 검증에서 사라져 있었다.

## 결정 (2026-12-28 사용자 확정)

- **A안 채택: 3D 물리 방향.** 그 칸 면을 정면에서 봤을 때 사진이 시계 0/90/180/270도.
  중심 캡과 54칸 전부가 같은 좌표계를 갖는다 (faceAngle 규칙의 확장).
- B안(코너 120/240 꼬임 값)은 정사각형 칸 렌더와 맞지 않아 기각.
- 숫자가 돌아가는 것 자체가 목적. 평색큐브 솔버와 차별점은 "조각 방향" 추적·표시·검증.

## 물리 구조 (구현 정의)

- 상태는 facelet 54칸 = 사진 조각 배치 + 각 조각 사진의 회전각.
- 회전각의 출처는 cubie orientation.
  - 모서리 뒤집힘 2종 → 사진 0/180
  - 코너 꼬임 3종 → 사진 3면이 한 축 주위로 90도 단위 회전 (0/90/180/270 중 물리적으로 도달 가능한 조합)
  - 중심 캡 4종 → 0/90/180/270 (기존 centers 정본, 검증 완료)
- 이동은 90도 단위뿐이므로 모든 방향은 90의 배수.

## 현재 코드 상태

| 파일 | 상태 |
|---|---|
| `src/lib/geom3d.mjs` | 신규 (3D 기하 정본: FACES, FACE_NORMAL, FACE_UP, FACE_RIGHT, rot90of, faceAngle, TOKEN_AXIS, faceletCoord) |
| `src/lib/pieceModel.mjs` | cubie 단위 정본 (cp/co/ep/eo/center/capRot, `stickerAngle`(ROT24), `pieceRenderRots`, `renderRots`) |
| `src/lib/centerModel.mjs` | 기하 상수를 geom3d로 이전 (규칙 4: 정의 한 곳) |
| `src/lib/cubeEngine.mjs` | `pieceRotAt/pieceRots` 추가 (면 인덱스 차 기반, 임시 정의) |
| `scripts/verify_piece_orient.mjs` | 신규 게이트 G1~G6 |
| `scripts/_probe_faceperm.mjs` · `_out/probe_faceperm.txt` | 기존 정본 perm의 면 9칸 순열 실측 (표 보정 근거) |

**[해결됨 2026-12-30] (역사) 전개도 표 G1 실패**:
`geom3d`의 전개도 표(FACE_UP/FACE_RIGHT)가
기존 정본 `cubeEngine.movePermutation`과 면 9칸 순열에서 어긋남 → G1 실패.
→ 표 후보 8^6 = 262,144종 전수 탐색으로 현행 표가 정확히 1종임을 확정 (`_out/table8c.txt`).

```
_out/v_orient3.txt
FAIL G1 slot perm mismatch U: got 6,3,0,7,4,1,8,5,2,51,52,53,...
```

원인은 표가 아니라 "면 내 9칸 회전 방향 정의"가 기존 순열 규약과 다른 것.
`FACE_RIGHT` 6면을 실측 순열에 맞춰 결정하면 사라진다 (표 후보 4^6 = 4096종,
G1 전수 30종 대조로 자동 탐색 가능).

## 재개 순서 (S6 완료 → S7 배포)

1. 읽을 파일: `PLAN.md`, `milestones/S7.md`(신설 시) 또는 PLAN §4-H1, `notes/DEPLOY_STATUS.md`
2. 과제: `next build` 정적 export → GitHub Pages → 태그 `v0.7-deploy`
3. git 확인: 태그 v0.1~v0.6 존재

## 완료 게이트 (S6, 2026-12-30 전량 통과)

- G1 자리 순열 == `cubeEngine.movePermutation` (face turn 18 + slice 9 + 통째 3 = 30종 전수)
  + 중심 6칸 각 == `centerModel` 출력
- G2 방향 54개 전부 90 단위 (랜덤 30수 1000종)
- G3 왕복 1000회: 랜덤 20수 + 역순 → facelets 54칸 + rots 54개 원상
- G4 경로무관: 같은 facelet 자리 배치 → 같은 rots
- G5 face turn 18종: 자기 면 9칸 자리 불변 + rots = 90*p
- G6 slice 포함 12수 1000종: 중심 6칸 각 == centerModel
- 회귀: `verify:s1` `verify:s2` `table:verify` `verify:s3` `verify:s4` `verify:s5` 전부 PASS
- 렌더: 4개 화면(practice/index/map/scan) 마크에 `transform: rotate(각)` 반영
- 커밋 후 태그 `v0.6-orient`

## 실행 주의 (이 PC)

- node stdout이 삼켜지는 일 발생. 검증은 절대경로로
  `node C:/Users/PRINCESS-PC/Documents/piccube-solver/scripts/_go.cjs <절대경로 스크립트> <절대경로 out.txt>`
  실행 후 `_out/*.txt`를 read_file로 볼 것. `_go.cjs`를 상대경로로 호출하면 out 파일이 안 만들어짐.
- `npm`은 `npm.cmd`로 호출 (PowerShell 실행정책).
- `cd`는 호출 사이에 유지되지 않음 → 절대경로.
- 정적 빌드 프리뷰: `node scripts/serve_out.mjs 4173` (반드시 프로젝트에서 실행, testimg는 프로젝트 루트에 생성됨).

## 태그 현황

| 태그 | 내용 |
|---|---|
| v0.1-skeleton | S1 엔진+전개도+18이동+섞기+localStorage |
| v0.2-solver | S2 min2phase 색상 해 100/100 |
| v0.3-orient | S3-0 중심각 엔진 + S3-1 테이블 512키 + S3-2 색상해 54칸/캡 정렬 300/300 |
| v0.4-app | S4 전개도 입력·검증 3종·1수 단위 재생·브라우저 왕복 |
| v0.5-picture | S5-1 지도 편집 + S5-2 사진 인식 54/54·정정 20/20 |
| v0.6-orient | 조각 방향 54칸: G1~G7 ALL PASS + 렌더 H1~H4 + 회귀 6종 PASS (2026-12-30) |

## 남은 known issues (2026-12-30 갱신)

1. ~~조각 방향 54칸 미구현~~ → S6 완료. 54칸 전부 0/90/180/270 렌더, 근거:
   `_out/table8c.txt` (칸 표 8^6 전수 유일) · `_out/k3.txt` (중심칸 자리이동 규약 33/33) ·
   `_out/g5base.txt` (전개도 면내 보정 불필요) · `_out/throw2.txt` (C 유일한 해 19200짝) ·
   `_out/v31.txt` (G1~G7) · `_out/vr2.txt` (렌더 H1~H4).
2. 사진 인식은 색 특징만 쓰고 사진 회전(방향)을 판별하지 않음 → S5 매칭 화면에는 각을
   렌더로 보여주지만, 업로드 사진에서 조각 방향을 읽는 기능은 미구현 (2차 후보).
3. A안 루프(색상 해 ↔ face turn 중심 복원)는 진동으로 종결 불가 → PLAN §3-개정2 확정, 캡 정렬 안내로 대체.
4. 큐브 분해 없이 도달하는 (facelets, cubie방향) 조립은 물리 법칙 3종 이내이며,
   사용자가 입력한전개도에서 방향이 법칙 위반인 경우의 화면 안내는 미구현 (입력 검증은 54칸·종류·3종까지).
5. ~~GitHub Pages 배포 커밋 미실행~~ → S7에서 수행 (태그 v0.7-deploy).
6. `verify:s4`·`verify:s5` npm script가 package.json에 없다 (정본은
   `scripts/verify_s4.mjs`·`scripts/verify_s5.mjs`를 `_go.cjs`로 실행).
