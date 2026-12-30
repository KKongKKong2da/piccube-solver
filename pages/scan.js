// S5-2 사진 인식 화면 (PLAN §5-S5 5-2, §4-F1/F3)
//
// 6장 업로드(1:1 정사각형만) → 9칸 분할 → 54칸 자동 매칭 → 신뢰도 낮은 칸 점멸
// → 칸 탭 정정 → localStorage 저장 → /index.html (S4 흐름) 재진입.
//
// 로직 중복 금지 (규칙 4): 이 파일은 픽셀 추출과 파일 규격 검사만 한다.
//   분할·매칭·신뢰도 = src/lib/photo.mjs, 입력 검증 = src/lib/input.mjs,
//   풀이 = src/lib/postProcess.mjs.

import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useCallback, useRef, useState } from 'react';
import { netCells } from '../src/lib/net.mjs';
import { checkSquare, splitFace, matchCells, toFacelets } from '../src/lib/photo.mjs';
import { validateInput } from '../src/lib/input.mjs';
import { solvedCenters } from '../src/lib/cubeEngine.mjs';
import { pieceRenderRots } from '../src/lib/pieceModel.mjs';
import { saveState, loadState } from '../src/lib/storage.mjs';

const getStorage = () => (typeof window === 'undefined' ? null : window.localStorage);
const FACE_NAMES = ['U', 'R', 'F', 'D', 'L', 'B'];
const SIZE = 90;

// 이미지 파일 → 90x90 정사각형 검사 → 픽셀 버퍼
async function readSquare(file) {
  const bmp = await createImageBitmap(file);
  const sq = checkSquare(bmp.width, bmp.height);
  if (!sq.ok) { bmp.close(); return { ok: false, why: sq.why, w: bmp.width, h: bmp.height }; }
  const canvas = document.createElement('canvas');
  canvas.width = SIZE; canvas.height = SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bmp, 0, 0, SIZE, SIZE);
  bmp.close();
  const d = ctx.getImageData(0, 0, SIZE, SIZE);
  const px = new Uint8Array(SIZE * SIZE * 3);
  for (let i = 0, k = 0; i < d.data.length; i += 4, k += 3) {
    px[k] = d.data[i]; px[k + 1] = d.data[i + 1]; px[k + 2] = d.data[i + 2];
  }
  return { ok: true, w: SIZE, h: SIZE, px };
}

export default function PhotoScan() {
  const router = useRouter();
  const [guideFiles, setGuideFiles] = useState([]);
  const [cubeFiles, setCubeFiles] = useState([]);
  const [result, setResult] = useState(null);
  const [fixed, setFixed] = useState(null);
  const [notice, setNotice] = useState('');
  const guideRef = useRef(null);
  const cubeRef = useRef(null);

  const onFiles = useCallback((setter) => (e) => {
    setter(Array.from(e.target.files || []));
    setResult(null); setFixed(null);
  }, []);

  const runMatch = useCallback(async () => {
    if (guideFiles.length !== 6 || cubeFiles.length !== 6) {
      setNotice('정답 지도 6장과 내 큐브 6장을 모두 올려주세요. 1:1 정사각형만 허용합니다.');
      return;
    }
    const guideCells = [];
    const cubeCells = [];
    for (let f = 0; f < 6; f++) {
      const g = await readSquare(guideFiles[f]);
      if (!g.ok) { setNotice('정답 지도 면 ' + FACE_NAMES[f] + ': ' + g.why); return; }
      guideCells.push(...splitFace(g.px, g.w, g.h));
      const c = await readSquare(cubeFiles[f]);
      if (!c.ok) { setNotice('내 큐브 면 ' + FACE_NAMES[f] + ': ' + c.why); return; }
      cubeCells.push(...splitFace(c.px, c.w, c.h));
    }
    const m = matchCells(cubeCells, guideCells);
    setResult(m);
    setFixed(m.assign.slice());
    setNotice('자동 매칭 완료. 점멸하는 칸을 눌러 정정하세요.');
  }, [guideFiles, cubeFiles]);

  // 낮은 신뢰도 칸 탭 정정: 관측에 가장 가까운 후보 순서로 순환
  const cycleCell = useCallback((cell) => {
    if (!result || !fixed) return;
    const candidates = result.candidates ? result.candidates[cell] : null;
    const order = candidates || result.assign.map((q) => q);
    const cur = fixed[cell];
    let next = (order.indexOf(cur) + 1) % order.length;
    const piece = order[next];
    const nf = fixed.slice();
    const swapWith = nf.indexOf(piece);
    if (swapWith >= 0 && swapWith !== cell) { const t = nf[cell]; nf[cell] = piece; nf[swapWith] = t; }
    setFixed(nf);
    setNotice('칸 ' + (cell + 1) + ' → 조각 ' + (piece + 1));
  }, [result, fixed]);

  const useResult = useCallback(() => {
    const facelets = toFacelets(fixed);
    const v = validateInput(facelets);
    if (!v.ok) {
      setNotice('정정 필요: ' + v.violations.slice(0, 3).map((x) => x.detail).join(' / '));
      return;
    }
    const centers = (loadState(getStorage()) || { centers: solvedCenters() }).centers;
    if (getStorage()) saveState(getStorage(), v.facelets, centers);
    router.push('/index');
  }, [fixed]);

  const lowSet = new Set(result ? result.lowConf.map((x) => x.cell) : []);
  const shown = fixed || (result ? result.assign : null);

  return (
    <>
      <Head>
        <title>PicCube Solver — 사진 인식</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <main className="page">
        <h1>사진 인식 (S5-2)</h1>
        <p className="hint">
          면당 1장씩 6장. 1:1 정사각형만 허용 (그 외는 거부). 촬영 격자 가이드는 ⓘ 참조.
        </p>

        <div className="layout">
          <section className="panel">
            <label>정답 지도 사진 6장 (U R F D L B 순)
              <input ref={guideRef} type="file" accept="image/*" multiple onChange={onFiles(setGuideFiles)} />
            </label>
            <label>내 큐브 사진 6장 (U R F D L B 순)
              <input ref={cubeRef} type="file" accept="image/*" multiple onChange={onFiles(setCubeFiles)} />
            </label>
            <div className="actions">
              <button className="solve-btn" onClick={runMatch}>54칸 자동 매칭</button>
              <button onClick={useResult} disabled={!fixed}>이대로 풀이 화면 열기</button>
              <Link href="/index"><button>입력·풀이</button></Link>
            </div>
            <p className="note">{notice}</p>
            <p className="note">
              인식 결과가 불확실하면 신뢰도 낮은 칸이 점멸합니다. 칸을 눌러 정정하고
              "이대로 풀이 화면 열기"로 입력 검증·풀이 흐름에 합류합니다.
            </p>
          </section>

          {shown && (
            <div className="net" id="scan-grid">
              {(() => {
                // S6: 인식된 배치(facelets)로 조각 사진 각 계산 (미인식 칸은 각 0)
                const complete = shown.every((v) => v >= 0);
                const rots = complete ? pieceRenderRots(shown) : new Array(54).fill(0);
                return netCells().map((row, ri) => (
                  <div key={ri} className="netrow">
                    {row.map((c, ci) => {
                      if (!c) return <div key={ci} className="cell blank" />;
                      const piece = shown[c.idx];
                      const low = lowSet.has(c.idx);
                      const deg = rots[c.idx] || 0;
                      return (
                        <div key={c.face + '-' + c.cell}
                          className={'cell face' + c.face + (c.cell === 4 ? ' center' : '') +
                            (low ? ' blink' : '')}
                          onClick={() => cycleCell(c.idx)}
                          title={'칸 ' + (c.idx + 1) + ' → 조각 ' + (piece + 1) +
                            ' 회전 ' + deg + '도' +
                            (low ? ' (신뢰도 낮음, 눌러 정정)' : '')}>
                          <span className="mark" style={{ transform: 'rotate(' + deg + 'deg)' }}>{piece === null || piece < 0 ? '?' : String(piece + 1)}</span>
                        </div>
                      );
                    })}
                  </div>
                ));
              })()}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
