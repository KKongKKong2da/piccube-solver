# 조각 방향(사진 회전) 진행 상태 (2026-12-28)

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
| `src/lib/pieceModel.mjs` | 신규 (스티커 54개 pos/normal/up 추적, `pieceState` → {facelets, rots}) |
| `src/lib/centerModel.mjs` | 기하 상수를 geom3d로 이전 (규칙 4: 정의 한 곳) |
| `src/lib/cubeEngine.mjs` | `pieceRotAt/pieceRots` 추가 (면 인덱스 차 기반, 임시 정의) |
| `scripts/verify_piece_orient.mjs` | 신규 게이트 G1~G6 |
| `scripts/_probe_faceperm.mjs` · `_out/probe_faceperm.txt` | 기존 정본 perm의 면 9칸 순열 실측 (표 보정 근거) |

**미해결 (다음 작업의 첫 단계)**: `geom3d`의 전개도 표(FACE_UP/FACE_RIGHT)가
기존 정본 `cubeEngine.movePermutation`과 면 9칸 순열에서 어긋남 → G1 실패.

```
_out/v_orient3.txt
FAIL G1 slot perm mismatch U: got 6,3,0,7,4,1,8,5,2,51,52,53,...
```

원인은 표가 아니라 "면 내 9칸 회전 방향 정의"가 기존 순열 규약과 다른 것.
`FACE_RIGHT` 6면을 실측 순열에 맞춰 결정하면 사라진다 (표 후보 4^6 = 4096종,
G1 전수 30종 대조로 자동 탐색 가능).

## 재개 순서 (새 채팅)

1. 읽을 파일: `PLAN.md`, `notes/ORIENT_STATUS.md` (이 파일), `milestones/S6.md`
2. 과제 프롬프트: `prompts/S6-orient.md`
3. git 확인: `git log --oneline -3` (main HEAD `af95c0d`), 태그 v0.1~v0.5 존재

## 완료 게이트 (재개 시 전량 통과해야 다음 단계)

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
| v0.6-orient | (미착수) 조각 방향 54칸 |

## 남은 known issues

1. 조각 방향 54칸 미구현 (이 노트의 주제).
2. 사진 인식은 색 특징만 쓰고 사진 회전(방향)을 판별하지 않음 → 방향 도입 후 확장 필요.
3. A안 루프(색상 해 ↔ face turn 중심 복원)는 진동으로 종결 불가 →PLAN §3-개정2 확정, 캡 정렬 안내로 대체.
4. 90도 정사각형 슬라이스 사진 큐브의 물리 자유도 3^7·2^11 중 렌더 90도 단위 매핑 표는 G1 확정 후 문서화.
5. GitHub Pages 배포 커밋 미실행 (전 게이트 통과 후).
