# S3-1 중단 지점 상태 (2026-12-28)

## 태그·브랜치

| 것 | 값 |
|---|---|
| main HEAD | `9eef7a7` (v0.2-solver) — S1·S2 검증 green |
| WIP 브랜치 | `chatbox/s3-center-model-wip` HEAD `eb80bdf` |
| 태그 | v0.1-skeleton, v0.2-solver (둘 다 유효) |

main은 안전합니다. 중심 모델 실험은 전부 WIP 브랜치에만 있습니다.
WIP 브랜치는 green이 아닙니다 (아래 "현재 깨진 것" 참조).

## green인 것 (main, v0.2-solver)

- S1: 랜덤20수→역순→원복 1000/1000. `npm run verify:s1` (v0.2 커밋 기준 재확인 통과).
- S2: 랜덤20수 100종 솔버 54칸 복원 100/100, 예외 0. `npm run verify:s2`.
- 엔진 facelet 번역 꼬임 부호 버그 수정 완료 (`(n+ori)` → `(n-ori)`, cubejs asString 전수 대조).
- 중심 facelet 자리 순열: engine == cubejs.center 26종 전수 일치.

## 현재 깨진 것 (WIP 브랜치)

- `applyCenterMove`에 origin 추적 도입 중. 왕복 660/1000으로 깨짐. 완성 전 상태.
- `verify_s1.mjs`의 "슬라이스 차단" 기대가 무너짐 (WIP 엔진이 슬라이스를 막지 않음).
  의도한 변화다. 중심 모델 확장으로 차단이 풀린 것이므로 게이트 문구를
  "face turn 범위"로 갱신해야 함 (main은 차단 유지).
- `verify_center_model.mjs`의 ③ 경로무관성: probe의 slot 추적 로직이 centerRot과
  다른 가정을 씀 → 6종 DIFF. centerRot 자체의 문제인지 probe의 문제인지 미분리.

## 핵심 미해결: 중심 그림각 좌표계 정의

중심 스티커 각도를 계산하는 규칙이 3개 존재, 슬라이스 연속 적용에서 불일치:

1. 엔진 면간 합산 (cubeEngine.centerRotToCenters): 면 자리 각 복사 + delta 합산.
2. centerRot 절대방향: 스티커 up 벡터를 3D로 추적 → 도착 면 정면축으로 재측정.
3. 3D 참조 probe (`scripts/_center_truth.mjs` refModel): 스티커·자리 분리 추적 기하.

확인된 사실:
- 슬라이스를 2회 이상 연속 적용하면 스티커의 원면 ≠ 자리. 자리 이름으로
  순열을 적용하면 추적이 파손된다 (centerRot의 기존 구현이 이 방식이었음).
- 왕복·경로무관성 검사는 "규칙의 자체 일관성"만 본다. 세 규칙 모두 왕복을
  지킬 수 있어 정답 판별력이 없다.
- 슬라이스는 "면 이동 + 통째회전" 조합과 중심 그림이 다르다. 통째회전은 관찰
  좌표 변경이므로 난상태 생성에 쓰지 않기로 함.

## 다음 단계로 합의된 것 (A안 격상)

절대방향 규칙(2번)을 정론으로 고정하고, 그 규칙을 재현하는 단일 엔진을
신규 작성 (`src/lib/centerModel.mjs` 등) → cubeEngine의 중심 각은 그 엔진
하나로만 계산 → centerRot.mjs와 probe 로직은 참고용으로 강등.

게이트 (모두 전수):
- G1: 3D 기하 참조(refModel 방식, 스티커/자리 분리 추적)와 엔진 출력 완전 일치
      (face/slice 랜덤 1000종 × 길이 3종).
- G2: 왕복(face+slice) 1000/1000.
- G3: face turn 18종 = 자기 면 90*p, 자리 불변 (S1 규칙 재현).
- G4: 통째회전 x/y/z는 "모든 스티커 절대방향 회전 + 자리 순환"으로 관찰 좌표
      변경만 만들고, 풀림 판정(54칸+각 0)에 영향을 주지 않음을 확인.
- G5: verify_s1의 슬라이스 차단 기대를 "face turn 범위"로 갱신 (S1 게이트 문구 수정).

G1~G5 통과 후 S3-1 commutator 테이블 생성으로 진행.

## 재개 방법 (새 채팅)

1. 이 파일과 PLAN.md, milestones/S3.md를 읽힌다.
2. `prompts/S3-0-center.md`를 과제 프롬프트로 전달한다.
3. git 분기 확인: `git log --oneline -3`로 main이 9eef7a7인지,
   WIP 브랜치 HEAD가 eb80bdf인지 확인.

## 주요 파일 위치

| 파일 | 역할 |
|---|---|
| `src/lib/cubeEngine.mjs` | 시뮬레이터 정본 (facelet 54칸+centers). WIP에서 중심각 합산 도입 |
| `src/lib/centerRot.mjs` | 절대방향 중심 모델 (수정 중, origin 추적 추가) |
| `src/lib/solver.mjs` | facelets→cubejs 색 변환 + solve (main green) |
| `scripts/verify_center_model.mjs` | 중심 모델 4종 검증 (현재 FAILS=7, WIP) |
| `scripts/verify_center_engine.mjs` | 엔진↔centerRot 대조 (현재 faceslice 72/400) |
| `scripts/_center_truth.mjs` | 3D 참조 모델 vs centerRot (5/15) |
| `scripts/_go.cjs` | 검증 러너 (절대경로 인자 필수) |
| `notes/center_model.md` | 중심 모델 설계 노트 |

## 실행 주의 (이 PC 환경)

- PowerShell이 node console stdout을 삼키는 경우가 잦다. 검증은 반드시
  `node <절대경로>/scripts/_go.cjs <절대경로 script> <절대경로 out.txt>`로
  실행하고 out.txt를 read_file로 볼 것.
- `cd`가 run_command 호출 사이에 유지되지 않는다. 절대경로만 사용.
