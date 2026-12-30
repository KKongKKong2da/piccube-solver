# S7 배포 상태 (2026-12-30, 태그 v0.7-deploy)

## 배포 정보

| 항목 | 값 |
|---|---|
| 리포지토리 | https://github.com/KKongKKong2da/piccube-solver (main) |
| Pages 소스 | gh-pages 브랜치, 루트 `/` |
| 배포 커밋(gh-pages) | `cc624b513b12015cd5ef6bc9534a125e27ca3689` |
| 배포 커밋(main, 설정) | `f0ddf74` basePath /piccube-solver |
| URL | https://kkongkkong2da.github.io/piccube-solver/ |
| 화면 | `/piccube-solver/` (입력·풀이), `/practice`, `/map`, `/scan` |

## 구성

- `next.config.js`: `output: 'export'` + `basePath: '/piccube-solver'` +
  `images.unoptimized` (GitHub Pages 하위 경로).
- 정적 산출물: `next build` → `out/` (23개 파일, `_next/`, 4개 html,
  `center-orient-table.json`).
- `scripts/_deploy_ghpages.cjs`: `out/`를 gh-pages orphan 브랜치에 복사·`.nojekyll`·
  커밋·`push -f`. 원격 gh-pages가 있으면 fetch 후 갱신.
- `scripts/serve_out.mjs`: 프리뷰에서 `/piccube-solver` 접두사를 벗겨 out/ 루트에 대응.

## 확인 결과 (실측)

- 로컬 프리뷰 4173: `GET /piccube-solver/practice` 200,
  `GET /piccube-solver/center-orient-table.json` 200.
- GitHub Pages 실시간:
  - `practice.html` 200.
  - 섞기 → 54칸 마크 41개가 `rotate(90/180/270deg)`, 되돌리기 → 0개·"푼 상태".
  - 풀기 → 테이블 로딩 성공, "① 색상 해 20수: U B' U2 L2 D F B U R2 B2 L2 D' F2 U2 D F2 D2 B2 R2 D"
    표시, 전개도 54칸 전부 rotate 마크.

## 한계 (배포 단계 기준)

- Pages는 정적 파일만 서빙하므로 404.html은 존재하나 SPA 라우팅 없음 (정적 export라 불필요).
- 배포 파이프라인은 수동 스크립트(`_deploy_ghpages.cjs`)이고 GitHub Actions는 미사용.
- 코드 서명은 GitHub CLI 로그인 없이 git 자격증명(cmdkey `git:https://github.com`)으로 푸시했다.
  gh CLI 미인증이라 Pages 설정 API는 GitHub 기본 설정(브랜치 gh-pages 루트)으로 동작 확인.
