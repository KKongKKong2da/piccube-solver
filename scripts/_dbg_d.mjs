import { fullSolve } from '../src/lib/postProcess.mjs';
import { solvedFacelets, solvedCenters } from '../src/lib/cubeEngine.mjs';
const r = fullSolve(solvedFacelets(), solvedCenters());
console.log('colour len =', r.colour.length, JSON.stringify(r.colour));
console.log('faceAlg =', JSON.stringify(r.restore.faceAlg));
console.log('twistSum =', r.restore.twistSum);
console.log('key =', r.restore.key);
