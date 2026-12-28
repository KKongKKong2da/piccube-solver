# S3-0 중심각 엔진 확정 (S3-1의 사전 단계, 재개용)

배경: PLAN.md §4-A3/C3, milestones/S3.md.
정본 상태와 중단 지점은 notes/S3_CENTER_STATUS.md에 있다. 그 파일부터 읽을 것.

## 목표

중심 그림 회전각(centers[6]) 계산을 "절대방향 단일 엔진"으로 확정한다.
현재 중심각 규칙이 3종(엔진 면간 합산 / centerRot 절대방향 / 3D 참조 probe)이
슬라이스 연속 적용에서 서로 다른 값을 낸다. 왕복·경로무관성 검사는 자체 일관성만
보여 정답을 못 고른다. 그래서 3D 기하 참조를 기준(oracle)으로 삼고, 그 기준을
재현하는 엔진 하나만 남긴다.

## 규칙 (DRIVE.md 공통 + 아래 추가)

1. `src/lib/centerModel.mjs`를 신규 작성한다. 상태 = 6개 중심 스티커 각각의
   {원면, 현재 자리, 화살표 세계벡터}. 이동(U,R,F,D,L,B,E,M,S,x,y,z와
   역회전·2회전)마다 스티커의 화살표 벡터를 3D 회전하고 자리를 이동한다.
   출력 = 면 자리별 시계 각(0/90/180/270) + 자리 순열.
   - 90도 회전은 Rodrigues: v' = dir*(axis×v) + axis*(axis·v).
   - 자리 이동은 스티커의 현재 자리 기준(원면 기준 아님). face turn은 자기 자리만,
     슬라이스는 축 정면 2면의 자리 제외 4자리 순환, 통째회전은 6자리 전부 순환.
   - 화살표 벡터 회전은 스티커의 원면·자리와 무관하게 이동의 축·부호로만 결정한다.
2. cubeEngine.mjs의 중심각 계산은 centerModel.mjs 호출 하나로 대체한다
   (centerRotToCenters 합산 로직 삭제). 로직 중복 금지(규칙 4).
3. centerRot.mjs와 _center_truth.mjs는 참고용으로 남기고 앱 코드는 참조하지 않는다.
4. 검증은 scripts/verify_center_v2.mjs를 새로 작성해 아래 G1~G5 전수 통과까지 반복.
   실패 케이스를 원문 출력하고 원인 분석·수정을 반복한다. 스텁·우회 금지.
5. 통과하면 WIP 브랜치(chatbox/s3-center-model-wip)에 커밋하고
   notes/S3_CENTER_STATUS.md의 상태 표를 갱신한다. 이 단계에는 태그를 붙이지 않는다
   (태그는 S3-1 테이블 생성 완료 시 v0.3-orient).
6. main(v0.2-solver)를 망가뜨리지 않는다. 작업은 WIP 브랜치에서만.

## 검증 게이트

- G1 (oracle 일치): 3D 기하 참조(스티커·자리 분리 추적, scripts/_center_truth.mjs의
  refModel 방식)와 centerModel.mjs 출력이 face/slice 랜덤 1000종 × 길이 5/10/20
  전부 완전 일치. 자리 순열은 engine facelets 중심칸 == centerModel 자리 출력 일치.
- G2 (왕복): face+slice 랜덤 20수 → 역순 20수 → 54칸+centers 원상복귀 1000/1000.
  (통째회전 x,y,z는 왕복 검사에 포함하지 않는다. 이유: 통째회전은 관찰 좌표 변경이라
  facelet+centers 상태로 되돌려도 큐브 전체 방향이 바뀌어 "정렬 복귀" 판정과 어긋난다.
  통째회전은 G4로 따로 검사한다.)
- G3 (S1 재현): face turn 18종 = 자기 면 각 90*p, 스티커 자리 전부 불변.
- G4 (통째회전 성격): x,y,z 각 1회는 6 스티커 전부 절대방향 회전 + 자리 순환,
  4회는 원상. 통째회전으로 만든 상태는 "눈으로 본 큐브"의 후처리 난상태가 아니므로
  난상태 생성에 쓰지 않음을 코드注释로 명시.
- G5 (게이트 문구): verify_s1.mjs의 "슬라이스 차단" 기대를 face turn 18종 범위
  검사로 갱신하고 S1 1000회 왕복을 재통과.

## 산출물

- src/lib/centerModel.mjs (신규 정본)
- scripts/verify_center_v2.mjs (G1~G5)
- cubeEngine.mjs 중심각 경로 교체
- 커밋: "S3-0 center engine: absolute-direction oracle match" + 검증 수치 요약
- notes/S3_CENTER_STATUS.md 갱신 (green/남은 문제)

## 완료 신고

G1~G5 전수 통과 출력 원문 + 변경 파일 목록 + S3-1(commutator 테이블 생성) 인계 노트.
통과 전에는 보고하지 않고 반복한다. 3회 반복 후에도 실패하면 실패 케이스 원문과
시도 방법을 보고하고 멈춘다 (DRIVE 규칙 6).
