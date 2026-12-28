import { applyAlg, solvedFacelets, solvedCenters, FACES } from '../src/lib/cubeEngine.mjs';
const s = applyAlg(solvedFacelets(), solvedCenters(), 'U');
console.log('centers', JSON.stringify(s.centers), s.centers.map((v) => typeof v).join(','));
const want = FACES.map((g) => (g === 'U' ? (90 * 1) % 360 : 0));
console.log('want', JSON.stringify(want), want.map((v) => typeof v).join(','));
console.log('eq', s.centers.join(',') === want.join(','));
console.log('codes got', [...s.centers.join(',')].map((c) => c.charCodeAt(0)).join(' '));
console.log('codes want', [...want.join(',')].map((c) => c.charCodeAt(0)).join(' '));
