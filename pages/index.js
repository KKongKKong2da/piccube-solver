// S4 사용자 앱 화면 (PLAN §5-S4, §4-D3, §4-E1/E2, §4-G1/G2)
//
// 흐름
//   ① 전개도 입력: 정답 지도(도안 ㄴ) 칸 ↔ 내 큐브 칸 두 번 탭 → facelets 54칸
//   ② 검증 3종: 위반 칸 즉시 표시 (input.mjs 정본)
//   ③ 풀기: 색상 해(54칸 정답까지) + 중심 복원 안내 (postProcess.mjs 정본)
//   ④ 풀이 화면: 공식 문자열 + 다음/이전 1수 단위 + 초기로, 단계마다 격자 갱신
//   ⑤ 풀림 표시: 54칸 정답 + 중심 캡 정렬 안내
//   ⑥ localStorage 저장·복구
//
// 로직 중복 금지 (규칙 4): 이 파일은 이동을 계산하지 않는다.
//   이동 적용·재생·풀림 판정 = cubeEngine.mjs, 입력 검증 = input.mjs, 해 = postProcess.mjs.

import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  applyMove, solvedFacelets, solvedCenters, isFaceletsSolved,
} from '../src/lib/cubeEngine.mjs';
import { pieceRenderRots } from '../src/lib/pieceModel.mjs';
import { fullSolve, formatAlg } from '../src/lib/postProcess.mjs';
import { validateInput } from '../src/lib/input.mjs';
import { netCells, arrowForRotation } from '../src/lib/net.mjs';
import { saveState, loadState } from '../src/lib/storage.mjs';
import { setCenterTable, hasCenterTable } from '../src/lib/centerTable.mjs';

const FACE_INDEX = { U: 0, R: 1, F: 2, D: 3, L: 4, B: 5 };
const getStorage = () => (typeof window === 'undefined' ? null : window.localStorage);

export default function App() {
  const router = useRouter();
  const [tableReady, setTableReady] = useState(false);
  const [map, setMap] = useState(() => solvedFacelets().map(() => null));
  const [pickedMapCell, setPickedMapCell] = useState(null);
  const [centerAngles, setCenterAngles] = useState(solvedCenters());
  const [stage, setStage] = useState('input');
  const [solution, setSolution] = useState(null);
  const [step, setStep] = useState(0);
  const [notice, setNotice] = useState('');
  const hydrated = useRef(false);

  useEffect(() => {
    fetch(router.basePath + '/center-orient-table.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('http ' + r.status))))
      .then((json) => setTableReady(setCenterTable(json) === 512))
      .catch(() => setTableReady(false));
  }, [router.basePath]);

  // localStorage 복구 (저장 포맷: 미매핑 칸은 -1, loadState는 0..53 순열만 받아들임)
  useEffect(() => {
    if (hydrated.current) return;
    hydrated.current = true;
    const storage = getStorage();
    if (!storage) return;
    const saved = loadState(storage);
    if (saved) {
      setMap(saved.facelets.slice());
      setCenterAngles(saved.centers.slice());
      setNotice('저장에서 입력을 복구했습니다.');
    }
  }, []);

  const verdict = useMemo(() => validateInput(map), [map]);
  const violationCells = useMemo(() => {
    const s = new Set();
    verdict.violations.forEach((v) => { if (v.cell >= 0) s.add(v.cell); });
    return s;
  }, [verdict]);

  const persist = useCallback((facelets, centers) => {
    const storage = getStorage();
    if (!storage) return;
    if (facelets.every((v) => Number.isInteger(v) && v >= 0 && v < 54) &&
        new Set(facelets).size === 54) {
      saveState(storage, facelets, centers);
    }
  }, []);

  const pickMap = useCallback((idx) => {
    setPickedMapCell(idx);
    setNotice('정답 지도 칸 ' + (idx + 1) + ' 선택 → 내 큐브에서 같은 조각 칸을 탭하세요.');
  }, []);

  const pickCube = useCallback((idx) => {
    if (pickedMapCell === null) {
      setNotice('먼저 정답 지도의 칸을 탭하세요.');
      return;
    }
    const next = map.slice();
    const owner = next.indexOf(pickedMapCell);
    if (owner >= 0) next[owner] = null;
    next[idx] = pickedMapCell;
    setMap(next);
    setPickedMapCell(null);
    setSolution(null);
    setStage('input');
    persist(next, centerAngles);
    setNotice('내 큐브 칸 ' + (idx + 1) + ' ← 조각 ' + (pickedMapCell + 1));
  }, [map, pickedMapCell, centerAngles, persist]);

  const clearMap = useCallback(() => {
    setMap(solvedFacelets().map(() => null));
    setPickedMapCell(null);
    setSolution(null);
    setStage('input');
    setNotice('입력을 모두 지웠습니다.');
  }, []);

  const fillSolved = useCallback(() => {
    const filled = solvedFacelets();
    setMap(filled);
    setCenterAngles(solvedCenters());
    persist(filled, solvedCenters());
    setNotice('정답 지도 그대로 채웠습니다. 칸을 탭해 고치세요.');
  }, [persist]);

  const solveNow = useCallback(() => {
    if (!verdict.ok) { setNotice(verdict.message); return; }
    if (!hasCenterTable()) { setNotice('중심 테이블을 불러오는 중입니다.'); return; }
    try {
      const res = fullSolve(verdict.facelets, centerAngles);
      setSolution(res);
      setStep(0);
      setStage('solve');
      setNotice('');
    } catch (e) {
      setNotice('풀이 실패: ' + (e.message || e));
    }
  }, [verdict, centerAngles]);

  // 단계 상태 재생: cubeEngine.applyMove 1수씩 (여기서 이동 규칙을 다시 정의하지 않는다)
  const steps = useMemo(() => {
    if (!solution || !verdict.facelets) return null;
    const out = [{ facelets: verdict.facelets.slice(), centers: centerAngles.slice() }];
    for (const t of solution.colour) {
      const prev = out[out.length - 1];
      const nx = applyMove(prev.facelets, prev.centers, t);
      out.push({ facelets: nx.facelets, centers: nx.centers });
    }
    return out;
  }, [solution, verdict.facelets, centerAngles]);

  const stepState = steps ? steps[Math.min(step, steps.length - 1)] : null;
  // S6: 단계별 조각 사진 각 (조각 48칸 = 배치 결정, 중심 6칸은 centers 정본)
  const stepRots = stepState ? pieceRenderRots(stepState.facelets) : null;
  const atEnd = stepState ? isFaceletsSolved(stepState.facelets) : false;
  const centerGuide = solution ? solution.restore : null;
  const fullySolvedByEyes = centerGuide ? centerGuide.perFace.every((p) => p.angle === 0) : false;

  return (
    <>
      <Head>
        <title>PicCube Solver — 입력·풀이</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <main className="page">
        <h1>PicCube Solver — 입력 · 풀이</h1>

        <div className="tabs">
          <button className={stage === 'input' ? 'on' : ''} onClick={() => setStage('input')}>
            전개도 입력
          </button>
          <button className={stage === 'solve' ? 'on' : ''} onClick={() => setStage('solve')}
            disabled={!solution}>
            풀이
          </button>
          <Link href="/map"><button>정답 지도 편집</button></Link>
          <Link href="/scan"><button>사진 인식</button></Link>
          <Link href="/practice"><button>연습기</button></Link>
        </div>

        {stage === 'input' && (
          <section className="layout">
            <div className="nets">
              <div>
                <h2>정답 지도 (도안 ㄴ)</h2>
                <Net cells={netCells()}
                  label={(c) => (c.cell === 4 ? '\u2b06' : String(c.idx + 1))}
                  onPick={pickMap}
                  pickedSet={pickedMapCell === null ? null : new Set([pickedMapCell])}
                  pickMode="map" />
              </div>
              <div>
                <h2>내 큐브</h2>
                <Net cells={netCells()}
                  label={(c) => (map[c.idx] === null || map[c.idx] === undefined
                    ? '?' : String(map[c.idx] + 1))}
                  onPick={pickCube}
                  violations={violationCells} />
              </div>
            </div>

            <section className="panel">
              <div className={verdict.ok ? 'badge solved' : 'badge scrambled'}>
                {verdict.ok ? '입력 검증 통과' : '위반 ' + verdict.violations.length + '개'}
              </div>
              <ul className="violations">
                {verdict.violations.slice(0, 12).map((v, i) => (<li key={i}>{v.detail}</li>))}
              </ul>
              {verdict.disassembly && <p className="alg error">{verdict.message}</p>}

              <div className="centers">
                중심 그림 회전 (눈으로 보고 면을 클릭해 각을 맞춥니다):
                {['U', 'R', 'F', 'D', 'L', 'B'].map((f, i) => (
                  <button key={f} onClick={() => {
                    const next = centerAngles.slice();
                    next[i] = (next[i] + 90) % 360;
                    setCenterAngles(next);
                    persist(map, next);
                  }}>
                    {f} {arrowForRotation(centerAngles[i])} {centerAngles[i]}도
                  </button>
                ))}
              </div>

              <div className="actions">
                <button onClick={fillSolved}>정답으로 채우기</button>
                <button onClick={clearMap}>전체 지우기</button>
                <button className="solve-btn" onClick={solveNow}
                  disabled={!verdict.ok || !tableReady}>
                  {tableReady ? '풀기' : '풀기 (테이블 로딩…)'}
                </button>
              </div>
              <p className="note">
                사용법: 정답 지도 칸을 한 번 탭 → 내 큐브에서 같은 조각 칸을 한 번 탭.
                칸 숫자는 조각 번호 1~54. 중심 칸(⬆)은 각도 버튼으로 입력합니다.
              </p>
              <p className="alg">{notice}</p>
            </section>
          </section>
        )}

        {stage === 'solve' && solution && steps && stepState && (
          <section className="layout">
            <div>
              <h2>단계 {step} / {solution.colour.length}</h2>
              <Net cells={netCells()}
                label={(c) => (c.cell === 4
                  ? '\u2b06'
                  : String(stepState.facelets[c.idx] + 1))}
                angleFn={(c) => (c.cell === 4
                  ? stepState.centers[FACE_INDEX[c.face]]
                  : stepRots[c.idx])} />
            </div>
            <section className="panel">
              <p className="alg">공식 ({solution.colour.length}수): {formatAlg(solution.colour)}</p>
              <p className="alg">
                적용한 수: {step === 0 ? '(시작)' : solution.colour.slice(0, step).join(' ') || '(없음)'}
              </p>
              <div className="actions">
                <button onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
                  이전
                </button>
                <button onClick={() => setStep((s) => Math.min(solution.colour.length, s + 1))}
                  disabled={step >= solution.colour.length}>
                  다음
                </button>
                <button onClick={() => setStep(0)}>초기로</button>
              </div>

              <p className={atEnd ? 'badge solved' : 'badge scrambled'}>
                {atEnd ? '54칸 정답 도달' : '54칸 정답 전 (' + step + '/' + solution.colour.length + ')'}
              </p>

              {atEnd && centerGuide && (
                <div className="center-guide">
                  {fullySolvedByEyes ? (
                    <p className="badge solved">완전히 풀렸습니다 (중심 회전 0)</p>
                  ) : (
                    <>
                      <p className="note">
                        중심 그림: 아래 면의 캡을 반시계로 합계 {centerGuide.twistSum}도 돌리면
                        완전히 풀립니다.
                      </p>
                      <ul>
                        {centerGuide.perFace.filter((p) => p.angle !== 0).map((p) => (
                          <li key={p.face}>면 {p.face} {p.angle}도 → 캡 {p.capTwist}도 되돌림</li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              )}
              <p className="note">일일정지 확인 버튼은 없습니다. 자기 큐브와 눈으로 대조하세요.</p>
            </section>
          </section>
        )}
      </main>
    </>
  );
}

function Net({ cells, label, angleFn, onPick, pickedSet, violations }) {
  return (
    <div className="net">
      {cells.map((row, ri) => (
        <div key={ri} className="netrow">
          {row.map((c, ci) => {
            if (!c) return <div key={ci} className="cell blank" />;
            const isCenter = c.cell === 4;
            const bad = violations && violations.has(c.idx);
            const pickedHere = pickedSet && pickedSet.has(c.idx);
            const angle = angleFn ? angleFn(c) : 0;
            return (
              <div
                key={c.face + '-' + c.cell}
                className={'cell face' + c.face + (isCenter ? ' center' : '') +
                  (bad ? ' bad' : '') + (pickedHere ? ' picked' : '')}
                onClick={onPick ? () => onPick(c.idx) : undefined}
                title={'칸 ' + (c.idx + 1) + (angle ? ' 회전 ' + angle + '도' : '')}>
                <span className="mark" style={angle ? { transform: 'rotate(' + angle + 'deg)' } : undefined}>{label(c)}</span>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
