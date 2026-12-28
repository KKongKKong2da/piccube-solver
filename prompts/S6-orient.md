# S6 조각 방향 (사진 회전) 54칸 — A안 (3D 물리 방향)

## 목표

54칸 전부에 사진 회전각 0/90/180/270을 도입한다. 중심 캡과 같은 좌표계(면 정면 시계 각).
렌더는 그 각만큼 마크를 돌려서, 섞으면 숫자가 실제로 돕니다.
이 자유도가 없는 앱은 평색큐브 솔버와 같다는 사용 판정을 해소하는 것이 목적.

## 정의 (확정)

- 방향 각도 = "그 칸 면의 정면을 바라볼 때, 그 칸 사진의 위쪽 화살표가 시계 몇 도"
- 90도 단위만 존재 (모든 이동이 90도 단위)
- 이동 효과: 붙어 있는 cubie와 함께 pos·normal·up이 같이 돈다
- 상태 결정: facelet 배치(54칸) + cubie orientation → 방향 48개, 중심 6개는 centers
- 경로무관: 같은 (facelets, centers) → 같은 rots

## 작업 순서

1. `src/lib/geom3d.mjs` 전개도 표(FACE_UP/FACE_RIGHT)를 실측 근거로 확정
   - 근거: `_out/probe_faceperm.txt` (기존 정본 perm의 면 9칸 순열 30종)
   - 표 후보 4^6종 자동 탐색으로 G1 전수 일치하는 표 확정 (스크립트로 수행)
2. `src/lib/pieceModel.mjs` 스티커 54개 엔진 완성 → `pieceState` = {facelets, rots}
3. `src/lib/cubeEngine.mjs`가 방향을 단일 경로로 제공:
   - `applyMove`가 rots를 갱신하고, 면 9칸 자리 순열이 기존 `movePermutation`과
     매 이동 단언 일치해야 한다 (규칙 4: 로직 1곳)
4. 렌더: `net.mjs`/4개 화면 마크에 `transform: rotate(각)` (중심 칸은 centers 각 유지)
5. 검증: `scripts/verify_piece_orient.mjs` G1~G6 전수 통과까지 반복
6. 회귀: s1/s2/table/s3/s4/s5 전부 재실행 PASS
7. 브라우저 확인(serve_out 4173): 섞기 → 숫자 회전 실재, 왕복 → 원상

## 게이트 (전량 통과 필요)

| 게이트 | 기준 |
|---|---|
| G1 | 자리 순열 == movePermutation (face 18·slice 9·통째 3 = 30종), 중심각 == centerModel |
| G2 | 방향 54개 전부 90 단위 (랜덤 30수 1000종) |
| G3 | 왕복 1000회: 랜덤20수+역순 → facelets+rots 원상 |
| G4 | 경로무관: 같은 facelets → 같은 rots |
| G5 | face turn 18종: 자기 면 9칸 자리 불변 + rots = 90*p |
| G6 | slice 포함 12수 1000종 중심각 == centerModel |
| 회귀 | s1·s2·table·s3·s4·s5 ALL PASS |
| 렌더 | 정적 HTML 마크에 rotate 반영 확인 |

## 금지

- 현재 단계 밖 기능 (새 UI, 배포) 만들지 않는다.
- 스텁·우회로 통과 조작 금지. G1 표가 안 맞으면 표 탐색으로 정정하고,
  안 되면 막힌 지점·시도 방법을 보고한다.
- 로직 중복 금지: 방향 계산은 pieceModel 1곳, 앱·검증은 cubeEngine을 통해서만접근.

## 완료 신고

- 태그 `v0.6-orient` 커밋 (커밋 메시지에 G1~G6 수치 + 회귀 결과).
- 인계 노트: 생성·수정 파일, 사용법, 알려진 한계(사진 인식 방향 미포함 등).
