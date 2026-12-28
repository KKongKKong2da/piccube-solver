# 새 채팅 첫 프롬프트 (합본 · 완주용)

아래 블록을 그대로 복사해 붙여넣는다.

```
C:/Users/PRINCESS-PC/Documents/piccube-solver 프로젝트의 남은 마일스톤을 자율주행으로 완주하라.
먼저 PLAN.md와 DRIVE.md를 읽고, 이후 각 단계는 milestones/SX.md만 추가로 읽으며 진행하라.
PLAN.md와 milestones/prompts가 충돌하면 PLAN.md가 정본이다.

■ 현재 상태 (2026-12-28)
- S1~S5 완료·green. 태그: v0.1-skeleton, v0.2-solver, v0.3-orient, v0.4-app, v0.5-picture.
- 재개 지점 = S6 조각 방향 (A안 채택 확정).
  근거·미해결·게이트 = notes/ORIENT_STATUS.md + milestones/S6.md + prompts/S6-orient.md.
  첫 작업: src/lib/geom3d.mjs의 전개도 표(FACE_UP/FACE_RIGHT) 보정
  → scripts/verify_piece_orient.mjs G1 통과 (근거 _out/probe_faceperm.txt).
- S3-2 판정은 PLAN §3-개정2가 정본: 1차 해 = 54칸 정답까지,
  중심 후처리는 캡 정렬(centerCapTwist) 안내. 마일스톤 문구의 "루프 100/100"은 폐기됨.

■ 전역 규칙 (전 단계 적용)
1. 현재 단계 밖 기능을 만들지 않는다. 과구현 금지.
2. 모든 구현은 자체 검증 스크립트를 작성·실행해 전량 통과할 때까지 반복한다.
   "동작해 보인다"에서 멈추지 않는다. 검증 출력 원문을 보고에 붙인다.
3. 테스트 상태는 푼 상태에서 랜덤 이동 N회로만 생성한다.
4. 로직 중복 금지: 이동 적용·재생·검사는 시뮬레이터(라이브러리) 1곳에서만 가져쓴다.
   (정본: src/lib/cubeEngine.mjs, 기하: src/lib/geom3d.mjs)
5. 각 단계 검증 통과 즉시 git 커밋 후 태그. 커밋 메시지에 검증 결과 요약 포함.
6. 막히면 스텁·우회로 검사를 통과 조작하지 말고, 막힌 지점·시도한 방법을 보고한다.
7. 각 단계 끝난 뒤 반드시: 검증 결과 요약 + 다음 단계 인계 노트(생성된 파일,
   사용법, 알려진 한계)를 채팅에 출력하고 다음 단계로 진행한다.

■ 기술 스택
Next.js(React) 순수 프론트엔드, 서버 없음, localStorage 저장.
큐브 엔진·솔버는 JS 오픈소스(cubejs / min2phase-js)를 그대로 사용.
표기 Singmaster(U U' F F'…). 상태: facelet 54칸 + 조각 사진 회전 54개(0/90/180/270)
+ 중심 캡 회전 6개. 전개도: 십자가 (1 / 2345 / 6, 중심 F).
화면: / (입력·풀이), /practice (연습기), /map (지도 편집), /scan (사진 인식).

■ 남은 단계와 완료 판정 (전량 통과 전까지 다음 단계 이동 금지)
[S6 조각 방향] milestones/S6.md, prompts/S6-orient.md
  54칸 전부에 사진 회전각, 렌더 rotate 반영.
  판정: G1 자리순열==movePermutation 30종 + 중심각==centerModel /
        G2 방향 90단위 1000종 / G3 왕복 1000회(facelets+rots) /
        G4 경로무관 / G5 face turn 18종 자기면 규칙 / G6 slice 중심각 1000종,
        회귀 s1·s2·table·s3·s4·s5 ALL PASS. → 태그 v0.6-orient
[S7 배포] PLAN §4-H1
  next build 정적 export(out/)를 GitHub Pages에 배포, 동작 확인.
  → 태그 v0.7-deploy

■ 실행 주의 (이 PC)
- node stdout이 삼켜지는 일 발생. 검증은 절대경로로:
  node C:/Users/PRINCESS-PC/Documents/piccube-solver/scripts/_go.cjs
  <절대경로 스크립트> <절대경로 out.txt>  →  _out/*.txt를 read_file로 확인.
- npm은 npm.cmd로 호출 (PowerShell 실행정책). cd는 호출 사이에 유지되지 않음 → 절대경로.
- 정적 프리뷰: 프로젝트 루트에서 node scripts/serve_out.mjs 4173 → http://127.0.0.1:4173

■ 완주 후 최종 보고
각 태그별 검증 수치 표(v0.1~v0.7), 남은 known issues 목록(notes/ORIENT_STATUS.md §남은
known issues 갱신), GitHub Pages 배포 커밋(hash·URL·최종 확인 화면).
```
