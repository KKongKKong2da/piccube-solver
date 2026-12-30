import Head from 'next/head';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  applyMove, randomMoves, inverseTokens, isSolved, solvedFacelets, solvedCenters,
} from '../src/lib/cubeEngine.mjs';
import { pieceRenderRots } from '../src/lib/pieceModel.mjs';
import { fullSolve, formatAlg } from '../src/lib/postProcess.mjs';
import { netCells, BUTTON_MOVES, markDesignA, markDesignB, ROT_MARK, arrowForRotation,
} from '../src/lib/net.mjs';
import { saveState, loadState } from '../src/lib/storage.mjs';
import { setCenterTable, hasCenterTable } from '../src/lib/centerTable.mjs';

const FACE_INDEX = { U: 0, R: 1, F: 2, D: 3, L: 4, B: 5 };
const getStorage = () => (typeof window === 'undefined' ? null : window.localStorage);

export default function Home() {
  const router = useRouter();
  const [facelets, setFacelets] = useState(solvedFacelets);
  const [centers, setCenters] = useState(solvedCenters);
  const [lastAlg, setLastAlg] = useState('');
  const [scrambleCount, setScrambleCount] = useState(10);
  const [design, setDesign] = useState('B');
  const [restored, setRestored] = useState(false);
  const [solution, setSolution] = useState(null);
  const [solveError, setSolveError] = useState('');
  const hydrated = useRef(false);
  const [tableReady, setTableReady] = useState(false);

  useEffect(() => {
    // S3-1 테이블 적재 (public 사본 fetch). GitHub Pages 하위 경로 배포 대응으로 basePath 사용.
    fetch(router.basePath + '/center-orient-table.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('http ' + r.status))))
      .then((json) => setTableReady(setCenterTable(json) === 512))
      .catch(() => setTableReady(false));
  }, [router.basePath]);

  useEffect(() => {
    if (hydrated.current) return;
    hydrated.current = true;
    const storage = getStorage();
    if (!storage) return;
    const saved = loadState(storage);
    if (saved) {
      setFacelets(saved.facelets);
      setCenters(saved.centers);
      setRestored(true);
    }
  }, []);

  const commit = useCallback((nf, nc, label) => {
    setFacelets(nf);
    setCenters(nc);
    setLastAlg(label);
    setSolution(null);
    setSolveError('');
    const storage = getStorage();
    if (storage) saveState(storage, nf, nc);
  }, []);

  const doSolve = useCallback(() => {
    if (!hasCenterTable()) {
      setSolution(null);
      setSolveError('중심 테이블 미적재: 테이블을 불러올 때까지 잠시 후 다시 시도하세요.');
      return;
    }
    try {
      const res = fullSolve(facelets, centers);
      setSolution(res);
      setSolveError('');
    } catch (e) {
      setSolution(null);
      setSolveError(String(e.message || e));
    }
  }, [facelets, centers]);

  const pressMove = useCallback((token) => {
    const next = applyMove(facelets, centers, token);
    commit(next.facelets, next.centers, token);
  }, [facelets, centers, commit]);

  const scramble = useCallback(() => {
    const n = Math.max(1, Math.min(100, Number(scrambleCount) || 10));
    const moves = randomMoves(n);
    let st = { facelets: facelets.slice(), centers: centers.slice() };
    for (const t of moves) st = applyMove(st.facelets, st.centers, t);
    commit(st.facelets, st.centers, '@SCR ' + moves.join(' '));
  }, [facelets, centers, scrambleCount, commit]);

  const unscramble = useCallback(() => {
    if (!lastAlg.startsWith('@SCR ')) return;
    const parts = lastAlg.slice(5).trim().split(/\s+/).filter(Boolean);
    const inv = inverseTokens(parts);
    let st = { facelets: facelets.slice(), centers: centers.slice() };
    for (const t of inv) st = applyMove(st.facelets, st.centers, t);
    commit(st.facelets, st.centers, '되돌리기 ' + inv.join(' '));
  }, [facelets, centers, lastAlg, commit]);

  const reset = useCallback(() => commit(solvedFacelets(), solvedCenters(), '초기화'), [commit]);

  const solved = useMemo(() => isSolved(facelets, centers), [facelets, centers]);
  const shownAlg = lastAlg.startsWith('@SCR ') ? lastAlg.slice(5) : lastAlg;

  return (
    <>
      <Head>
        <title>PicCube Solver S1 (연습기)</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <main className="page">
        <h1>PicCube Solver — S1 뼈대 (연습기)</h1>
        <p className="hint">십자가 전개도 1 / 2345 / 6 (중심 F). 칸 숫자는 조각 번호 1~54.</p>

        <div className="layout">
          <Net facelets={facelets} centers={centers} design={design} />
          <section className="panel">
            <div className="status">
              <span className={solved ? 'badge solved' : 'badge scrambled'}>
                {solved ? '푼 상태' : '섞임'}
              </span>
              <span className="restored">{restored ? '저장에서 복구' : '신규'}</span>
            </div>

            <div className="moves">
              {BUTTON_MOVES.map((t) => (
                <button key={t} className="move" onClick={() => pressMove(t)}>{t}</button>
              ))}
            </div>

            <div className="scramble">
              <label>
                랜덤 N수
                <input
                  type="number" min="1" max="100" value={scrambleCount}
                  onChange={(e) => setScrambleCount(e.target.value)}
                />
              </label>
              <button onClick={scramble}>섞기</button>
              <button onClick={unscramble} disabled={!lastAlg.startsWith('@SCR ')}>
                되돌리기
              </button>
              <button onClick={reset}>초기화</button>
            </div>

            <div className="design">
              도안
              <button className={design === 'B' ? 'on' : ''} onClick={() => setDesign('B')}>
                ㄴ 숫자+화살표
              </button>
              <button className={design === 'A' ? 'on' : ''} onClick={() => setDesign('A')}>
                ㄱ 면당 표식
              </button>
            </div>

            <div className="solve">
              <button className="solve-btn" onClick={doSolve} disabled={!tableReady}>
                {tableReady ? '풀기' : '풀기 (테이블 로딩…)'}
              </button>
              {solution && (
                <div className="solution">
                  <p className="alg">
                    ① 색상 해 {solution.colour.length}수: {formatAlg(solution.colour)}
                  </p>
                  <p className="note">
                    이 해를 순서대로 돌리면 54칸 정답입니다 (총 {solution.colour.length}수).
                  </p>
                  <CenterGuide restore={solution.restore} />
                </div>
              )}
              {solveError && <p className="alg error">오류: {solveError}</p>}
            </div>

            <p className="alg">최근: {shownAlg || '(없음)'}</p>
            <p className="note">localStorage 자동 저장, 새로고침 시 복구. 입력화면·이미지 없음.</p>
          </section>
        </div>
      </main>
    </>
  );
}

function CenterGuide({ restore }) {
  const need = restore.perFace.filter((p) => p.angle !== 0);
  if (!need.length) {
    return <p className="note">② 중심 그림: 회전 없음. 색상 해만으로 완전히 풀립니다.</p>;
  }
  return (
    <div className="center-guide">
      <p className="note">
        ② 중심 그림 복원: 아래 면의 중심 캡을 반시계로 합계 {restore.twistSum}도
        돌리면 완전히 풀립니다.
      </p>
      <ul>
        {need.map((p) => (
          <li key={p.face}>
            면 <b>{p.face}</b> 현재 {p.angle}도 → 캡을 {p.capTwist}도 되돌림
          </li>
        ))}
      </ul>
      {restore.faceAlg && (
        <p className="alg">
          (선택) 면 회전으로만 돌리기: {formatAlg(restore.faceAlg)}
          {'  → 이 이동 후 색상 해를 한 번 더 돌립니다.'}
        </p>
      )}
    </div>
  );
}

function Net({ facelets, centers, design }) {
  const rows = netCells();
  // S6: 54칸 전부의 사진 회전각 (조각 48칸 = 배치에서 결정, 중심 6칸 = centers 정본)
  const rots = pieceRenderRots(facelets);
  return (
    <div className="net">
      {rows.map((row, ri) => (
        <div key={ri} className="netrow">
          {row.map((c, ci) => {
            if (!c) return <div key={ci} className="cell blank" />;
            const isCenter = c.cell === 4;
            const rot = centers[FACE_INDEX[c.face]];
            const mark = design === 'B'
              ? (isCenter ? '\u2b06' : markDesignB(facelets[c.idx], false))
              : markDesignA(facelets[c.idx]);
            // 중심 칸은 캡 각(centers), 조각 칸은 사진 각(rots)만큼 마크를 돌린다
            const angle = isCenter ? rot : rots[c.idx];
            return (
              <div
                key={c.face + '-' + c.cell}
                className={'cell face' + c.face + (isCenter ? ' center' : '')}
                title={'facelet ' + c.idx + ' 조각 ' + facelets[c.idx] + ' 회전 ' + angle + '도'}
              >
                <span className="mark" style={{ transform: 'rotate(' + angle + 'deg)' }}>{mark}</span>
                {isCenter && design === 'A' && rot !== 0 ? (
                  <span className="rot">{ROT_MARK[rot]}</span>
                ) : null}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
