// facelet 테이블 계산 (cubejs lib/cube.js 헬퍼 재현) + 엔진과 대조
import { CORNER_FACELETS, EDGE_FACELETS, CENTER_FACELET } from '../src/lib/cubeEngine.mjs';

const U = (x) => x - 1;
const R = (x) => U(9) + x;
const F = (x) => R(9) + x;
const D = (x) => F(9) + x;
const L = (x) => D(9) + x;
const B = (x) => L(9) + x;

const centerFacelet = [4, 13, 22, 31, 40, 49];
const cornerFacelet = [
  [U(9), R(1), F(3)], [U(7), F(1), L(3)], [U(1), L(1), B(3)], [U(3), B(1), R(3)],
  [D(3), F(9), R(7)], [D(1), L(9), F(7)], [D(7), B(9), L(7)], [D(9), R(9), B(7)],
];
const edgeFacelet = [
  [U(6), R(2)], [U(8), F(2)], [U(4), L(2)], [U(2), B(2)],
  [D(6), R(8)], [D(2), F(8)], [D(4), L(8)], [D(8), B(8)],
  [F(6), R(4)], [F(4), L(6)], [B(6), L(4)], [B(4), R(6)],
];

console.log('expected centers = ' + JSON.stringify(centerFacelet));
console.log('engine   centers = ' + JSON.stringify(CENTER_FACELET));
console.log('expected corners = ' + JSON.stringify(cornerFacelet));
console.log('engine   corners = ' + JSON.stringify(CORNER_FACELETS));
console.log('expected edges   = ' + JSON.stringify(edgeFacelet));
console.log('engine   edges   = ' + JSON.stringify(EDGE_FACELETS));

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const c1 = same(centerFacelet, CENTER_FACELET);
const c2 = same(cornerFacelet, CORNER_FACELETS);
const c3 = same(edgeFacelet, EDGE_FACELETS);

const all = [...centerFacelet, ...cornerFacelet.flat(), ...edgeFacelet.flat()];
console.log('coverage total=' + all.length + ' unique=' + new Set(all).size);
console.log('MATCH centers=' + c1 + ' corners=' + c2 + ' edges=' + c3);
console.log(c1 && c2 && c3 && new Set(all).size === 54 ? 'FACELET TABLE: ALL PASS' : 'FACELET TABLE: FAIL');
