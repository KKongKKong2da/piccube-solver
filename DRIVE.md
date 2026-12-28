# PicCube Solver 자율주행 실행 지침 (DRIVE)

새 채팅에서 이 파일과 현재 마일스톤 파일만 읽히고, prompts/SX.md 를 그대로 전달한다.

## 공통 프롬프트 (매 세션 맨 앞에 붙여넣기)

```
C:/Users/PRINCESS-PC/Documents/piccube-solver 프로젝트에서 작업한다.
먼저 PLAN.md와 milestones/<현재 마일스톤>.md를 읽고 따를 것.
규칙:
1. 현재 마일스톤 밖 기능을 만들지 않는다 (과구현 금지).
2. 모든 구현은 자체 검증 스크립트를 작성·실행해 통과할 때까지 반복한다.
   "동작해 보인다"로 멈추지 않는다. 검증 출력 원문을 보고에 붙인다.
3. 검증 상태는 푼 상태에서 랜덤 이동 N회로만 생성한다.
4. 로직 중복 금지: 이동 적용·재생·검사는 시뮬레이터(라이브러리) 1곳에서만.
5. git 커밋 시 마일스톤 접두어(v0.x). 커밋 메시지에 검증 결과 요약 포함.
6. 막히면 임의 우회·스텁으로 통과 조작을 하지 말고 막힌 지점을 보고한다.
완료 신고 조건: 아래 과제의 검증 기준을 전량 통과한 출력을 보여주고 멈춘다.
과제:
<여기에 prompts/SX.md 내용 붙여넣기>
```

## 마일스톤 순서

| 순서 | 프롬프트 | 검증 기준 (요약) |
|---|---|---|
| S1 | prompts/S1.md | 랜덤20수→역순→원복 1000회 ✅ (v0.1-skeleton) |
| S2 | prompts/S2.md | 랜덤100종 솔버 100/100 ✅ (v0.2-solver) |
| S3-0 | prompts/S3-0-center.md | 중심각 단일 엔진: oracle 일치+왕복 1000회 (재개 지점) |
| S3a | prompts/S3-1.md | commutator 테이블 생성·종류 분포 보고 |
| S3b | prompts/S3-2.md | 후처리 난상태 100종 100/100 |
| S4 | prompts/S4.md | 엔드투엔드 20회 + 오입력 50종 차단 |
| S5 | prompts/S5.md | 도안 편집 + 사진 45/54 정확 |

## 현재 상태 (2026-12-28)

- main = v0.2-solver (S1·S2 green). 중심 모델 실험은 브랜치
  chatbox/s3-center-model-wip에만 있음 (green 아님).
- 중단 지점·미해결 문제·재개 절차 = notes/S3_CENTER_STATUS.md.
- 새 채팅 재개 순서: PLAN.md + milestones/S3.md + notes/S3_CENTER_STATUS.md
  읽히고 prompts/S3-0-center.md를 과제로 전달.

## 주의

- S3은 3-1, 3-2 반드시 분리 실행.
- 한 채팅에서 1마일스톤만. 통과·커밋 후 새 채팅.
- PLAN.md 정본, milestones/는 발췌. 충돌 시 PLAN.md 우선.
