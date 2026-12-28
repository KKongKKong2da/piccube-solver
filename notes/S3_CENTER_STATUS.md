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

---

## S3-0 완료 (2026-12-28, WIP 브랜치 커밋)

G1~G5 전수 통과. 검증 원문 `_out/g0_v2.txt`.

| 게이트 | 결과 |
|---|---|
| G1 oracle 일치 | face / faceslice / all × len 5·10·20 = 9조합 전부 각 1000/1000, 자리 1000/1000 |
| G2 왕복(face+slice) | 1000 / 1000 |
| G3 face turn 18종 | 18 / 18 |
| G4 통째회전 x,y/z | oracle==engine, 4회원상, 각 90단위 전부 true |
| G5 verify_s1 문구 갱신 | 슬라이스 차단 기대 → face turn 18종 범위 + UI BUTTON_MOVES 검사. S1 ALL PASS, 왕복 1000/1000 |
| S2 재확인 | 54칸 원복 100/100 (A·B), 예외 0 |

`centerRot.mjs`, `_center_truth.mjs`는 참고용으로 강등(앱 코드 미참조). 태그 없음(프롬프트 지정).

## S3-1에서 확정된 물리 장애 (PLAN 수정 필요, 진행 중단)

PLAN §3·milestones/S3.md의 "조각 2~3개만 변화하고 나머지 51칸+중심 원상" 패턴은
3×3 큐브에 존재하지 않는다. 세 실측으로 확정:

1. `_out/s31_build3.txt` — face turn 18종 + 슬라이스 9종으로
   `[A,B]` / `[A2,B]` / `A B A'` / `X[A,B]X'` / `XY[A,B]Y'X'` / `[A,B][C,D]`
   후보 11,952종 전수 적용 → 변화 조각 2~3개 패턴 **0종**.
2. `_out/probe_incolor.txt` — S2 잔여(완전정위치+중심각 섞임) 상태에
   face turn 18종 적용 → 전 경우 **변화칸 20개**, 색 정렬 유지 false.
3. `_out/probe_resid.txt` — 잔여 6종에서 색 정렬 유지 전선 BFS 깊이 12
   → 전선 0, **미발견 6/6종**.

원인은 PLAN §4-D2의 물리 법칙 3종(꼬임 합 3 / 뒤집힘 합 짝수 / 자리배치 홀짝).
2-스왑·3-순환은 법칙 위반이라 도달 불가능한 상태다.
→ "면 내 순서 후처리"는 3×3에서 성립하지 않는다. 후처리 실질은 중심 그림 회전 6개.

추가 실측 사실:
- S2 잔여 중심각 벡터는 실재한다. 랜덤20수→min2phase 200표본 188종, 전부 각 합 짝수
  (`_out/probe_residual.txt`). 합 홀수 2048종은 facelets 정위치와 양립 불가.
- cubejs 1.3.2는 E/M/S(역·2회) 네이티브 지원(faceNums 6,7,8).
  슬라이스 전개식(E=D L' R 등)은 9종 전수 불일치 → 사용 금지 (`_out/slice_expand.txt`).

## 재개 승인 필요 (PLAN 정본 수정 결정)

- A안(권장): 후처리 대상 = 중심 회전 6개만. 테이블을 `중심 각 벡터 → 복원 alg`로 정의하고
  복원 alg 적용 후 S2 색상 해를 2차로 재적용하는 루프로 100/100 달성.
- B안: 슬라이스를 알파벳에 포함해 중심 자리 순환까지 처리.
  solver.mjs가 center-permutation 입력을 받게 해야 하므로 범위 확대.

승인 전에는 S3-2 이후 단계를 진행하지 않는다(DRIVE 규칙 1·6).

---

## 결정 기록 (2026-12-28, 사용자 승인)

- 승인: "A안으로 해보자. 추천·권장대로 쭉 진행."
- PLAN.md §3에 §3-개정 반영 완료 (후처리 대상 = 중심 회전 6개 / 루프 구조 명문화).
- S3-1 과제를 "중심 회전 6개 벡터 → 복원 alg 테이블(face turn 4^6 전수)"로 재정의.
  - 산출 파일: `data/center-orient-table.json`
  - 생성 스크립트: `scripts/build_center_table.mjs`
  - 유효 키는 면별 각 합이 짝수인 2048종 (합 홀수는 facelets 정위치와 양립 불가).
- S3-2 과제는 루프 연결: 색상 해 → 테이블 fixAlg → 색상 해 재적용 → 잔여 0.
  - 앱 코드: `src/lib/postProcess.mjs` (규칙 4: 이동 적용·검사는 cubeEngine.mjs만).
  - 판정: 후처리 난상태 100종 → 54칸 정답 + 중심 6개 0도 100/100.
- S3 완료 시 태그 `v0.3-orient`, 그 이후 S4 → S5 → GitHub Pages.
