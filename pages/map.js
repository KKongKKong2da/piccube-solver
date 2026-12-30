// S5-1 정답 지도 편집 화면 (PLAN §5-S5 5-1)
//   칸 탭 = 조각 90도 회전 / 두 칸 선택 = 위치 교환 / 저장·재사용
//   B4: 유사 칸 검사(54칸 평균색 비교)는 경고만, 차단 없음
// 사진 인식(5-2)이 쓸 특징(면당 9칸 색)을 같은 저장 레코드에 보존한다.

import Head from 'next/head';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { netCells, arrowForRotation } from '../src/lib/net.mjs';
import {
  rotateCell, swapCells, validateMap, saveMap, loadMap, solvedMap, solvedRot,
} from '../src/lib/mapEdit.mjs';

const getStorage = () => (typeof window === 'undefined' ? null : window.localStorage);

export default function MapEditor() {
  const [map, setMap] = useState(solvedMap());
  const [rot, setRot] = useState(solvedRot());
  const [picked, setPicked] = useState(null);
  const [notice, setNotice] = useState('');
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    const storage = getStorage();
    if (!storage) return;
    const saved = loadMap(storage);
    if (saved) { setMap(saved.map); setRot(saved.rot); setRestored(true); }
  }, []);

  const check = useMemo(() => validateMap(map, rot), [map, rot]);

  const tap = useCallback((idx) => {
    if (picked === null) {
      const r = rotateCell(map, rot, idx);
      setMap(r.map); setRot(r.rot); setNotice('칸 ' + (idx + 1) + ' 조각 90도 회전');
      return;
    }
    if (picked === idx) { setPicked(null); setNotice('선택 해제'); return; }
    const s = swapCells(map, rot, picked, idx);
    setMap(s.map); setRot(s.rot); setPicked(null);
    setNotice('칸 ' + (picked + 1) + ' ↔ 칸 ' + (idx + 1) + ' 교환');
  }, [map, rot, picked]);

  const save = useCallback(() => {
    const storage = getStorage();
    if (!storage) { setNotice('이 브라우저에는 localStorage가 없습니다'); return; }
    try {
      saveMap(storage, map, rot);
      setNotice('저장했습니다. 다음 방문 때 자동 복구됩니다.');
    } catch (e) { setNotice('저장 거부: ' + e.message); }
  }, [map, rot]);

  const reset = useCallback(() => {
    setMap(solvedMap()); setRot(solvedRot()); setPicked(null); setNotice('초기 도안으로 되돌림');
  }, []);

  return (
    <>
      <Head>
        <title>PicCube Solver — 정답 지도 편집</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <main className="page">
        <h1>정답 지도 편집 (S5-1)</h1>
        <p className="hint">
          칸을 한 번 탭 = 그 칸의 조각 그림을 90도 회전.
          두 칸을 연속 탭 = 위치 교환. ⬆➡⬇⬅은 중심 칸이 아니라 각 칸의 그림 회전각 표시입니다.
        </p>

        <div className="layout">
          <div className="net" id="map-editor-grid">
            {netCells().map((row, ri) => (
              <div key={ri} className="netrow">
                {row.map((c, ci) => {
                  if (!c) return <div key={ci} className="cell blank" />;
                  const piece = map[c.idx];
                  const deg = rot[c.idx];
                  return (
                    <div key={c.face + '-' + c.cell}
                      className={'cell face' + c.face + (c.cell === 4 ? ' center' : '') +
                        (picked === c.idx ? ' picked' : '')}
                      onClick={() => tap(c.idx)}
                      title={'칸 ' + (c.idx + 1) + ' 조각 ' + (piece + 1) + ' 회전 ' + deg}>
                      <span className="mark" style={{ transform: 'rotate(' + deg + 'deg)' }}>{String(piece + 1)}</span>
                      {deg !== 0 && <span className="rot">{arrowForRotation(deg)}</span>}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          <section className="panel">
            <div className={check.ok ? 'badge solved' : 'badge scrambled'}>
              {check.ok ? '지도 유효' : '지도 무효 ' + check.problems.length + '건'}
            </div>
            <ul className="violations">
              {check.problems.slice(0, 8).map((p, i) => (<li key={i}>{p}</li>))}
            </ul>
            <div className="actions">
              <button onClick={save}>저장</button>
              <button onClick={reset}>초기 도안</button>
              <button onClick={() => window.location.reload()}>새로 고침(재사용 확인)</button>
              <Link href="/index"><button>입력·풀이</button></Link>
            </div>
            <p className="note">{restored ? '저장된 지도를 복구했습니다.' : '신규 (숫자 도안 ㄴ)'} {notice}</p>
            <p className="note">
              사진 인식용 색 특징은 사진 업로드 화면(5-2)에서 정답 지도 6장을 찍어 채웁니다.
            </p>
          </section>
        </div>
      </main>
    </>
  );
}
