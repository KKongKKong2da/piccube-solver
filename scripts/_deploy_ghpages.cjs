// out/ 정적 export를 gh-pages orphan 브랜치로 푸시 (S7 배포)
//   - gh-pages 브랜치가 없으면 새로 만든다 (orphan)
//   - out/ 내용을 루트에 복사 (.nojekyll 포함)
//   - 커밋 후 push
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = 'C:/Users/PRINCESS-PC/Documents/piccube-solver';
const OUT = path.join(ROOT, 'out');
const LOG = path.join(ROOT, '_out', 'ghpages.txt');
const lines = [];
const log = (m) => { lines.push(m); };
const git = (args, cwd) => execFileSync('git', args, { cwd: cwd || ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

try {
  if (!fs.existsSync(path.join(OUT, 'index.html'))) { log('ABORT: out/index.html 없음 (빌드 먼저)'); }
  else {
    // 1) gh-pages 워크트리 준비:临时 폴더에 복사
    const work = path.join(ROOT, '_out', 'ghpages-work');
    fs.rmSync(work, { recursive: true, force: true });
    fs.mkdirSync(work, { recursive: true });
    git(['init'], work);
    git(['remote', 'add', 'origin', 'https://github.com/KKongKKong2da/piccube-solver.git'], work);
    // gh-pages가 원격에 있으면 가져와 브랜치 생성, 없으면 orphan
    let hasRemote = false;
    try { git(['fetch', 'origin', 'gh-pages'], work); hasRemote = true; } catch (e) { hasRemote = false; }
    if (hasRemote) git(['checkout', '-B', 'gh-pages', 'origin/gh-pages'], work);
    else git(['checkout', '--orphan', 'gh-pages'], work);
    // 2) 기존 트리와 무관하게: 워크트리 루트의 out/ 아닌 파일 정리
    for (const name of fs.readdirSync(work)) {
      if (name === '.git') continue;
      fs.rmSync(path.join(work, name), { recursive: true, force: true });
    }
    // 3) out/ 복사
    const copy = (src, dst) => {
      for (const e of fs.readdirSync(src, { withFileTypes: true })) {
        const s = path.join(src, e.name), d = path.join(dst, e.name);
        if (e.isDirectory()) { fs.mkdirSync(d, { recursive: true }); copy(s, d); }
        else fs.copyFileSync(s, d);
      }
    };
    copy(OUT, work);
    fs.writeFileSync(path.join(work, '.nojekyll'), '');
    log('files copied: ' + fs.readdirSync(work).join(', '));
    // 4) 커밋
    git(['add', '-A'], work);
    git(['-c', 'user.name=PRINCESS', '-c', 'user.email=PRINCESS@localhost',
      'commit', '-m', 'S7 deploy: static export (out/) — Next.js export, 4 pages + center-orient-table.json\n\nCo-authored-by: Chatbox <chatbox@chatboxai.com>'], work);
    const sha = git(['rev-parse', 'HEAD'], work).trim();
    log('commit ' + sha);
    // 5) push
    git(['push', '-f', '-u', 'origin', 'gh-pages'], work);
    log('pushed gh-pages');
  }
} catch (e) {
  log('ERROR ' + (e.message || e));
  if (e.stdout) log('stdout: ' + e.stdout);
  if (e.stderr) log('stderr: ' + e.stderr);
}
fs.writeFileSync(LOG, lines.join('\n'), 'utf8');
