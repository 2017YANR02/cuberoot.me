// FTO后二中心公式.pdf, pages 1–6. Read clockwise from the upper-left sector.
// Each hexagon alternates edge and centre. X = grey, G = green.
// Page 1 also labels the three outer edge stickers on each face, in the same order.
export const l2cFile = 'FTO后二中心公式.pdf';
// Swatches sampled from the source, independent of the website's renderer.
export const l2cInk: Record<string, string> = {
  X: '#808080', G: '#00b050', B: '#0070c0', Y: '#ffff00', R: '#ff0000', P: '#7030a0',
};
export const solvedL2c = ['XXXXXX', 'GGGGGG', 'BYRRYP'] as const;
export type L2cDiagram = readonly [page: number, top: string, bottom: string, alg: string, outer?: string];
export const l2cDiagrams: readonly L2cDiagram[] = [
  // p.1, row 1
  [1, 'GXXXXG', 'GGXXGG', "R U R'", 'YYBRRP'],
  [1, 'GXXXXG', 'GGXXGG', "U r U R' U' R", 'RRBYYP'],
  [1, 'XXXXGG', 'GXXGGG', "R U' R'", 'RYYRBP'],
  [1, 'XXXXGG', 'GXXGGG', "U' r U' R' U R", 'RBPRYY'],
  // p.2, row 1
  [2, 'XXXXXX', 'GGGGGG', "R U R'"],
  [2, 'XXXXXG', 'GXGGGG', "R U R' U' R U R'"],
  [2, 'XXXGXG', 'GXGXGG', "R U R'"],
  [2, 'XGXGXG', 'GXGXGX', "R U' R' U R U' R' r U R' U R"],
  // p.2, row 2
  [2, 'GGGGGG', 'XXXXXX', "R U' R2' r U R"],
  [2, 'GGGGGX', 'XXXXXG', "r R' U R r' U' R U' R'"],
  [2, 'GXGGGX', 'XGXGXX', "R U R2' r U R"],
  [2, 'GXGXGX', 'XGXGXG', "(R U R' U')2 r U R' U R"],
  // p.3, row 1
  [3, 'XXGXXX', 'GGXGGG', "R U R' U' R U' R'"],
  [3, 'XXXGGG', 'GXXXGG', "(R U R' U')2"],
  [3, 'XGGXXG', 'GXXXGG', "R U R'"],
  [3, 'XXGGXG', 'GXXXGG', "R U' R'"],
  // p.3, row 2
  [3, 'XXGGXX', 'GGXXGG', "R U R'"],
  [3, 'XGGXXX', 'GXXGGG', "R U' R'"],
  [3, 'XGXXGX', 'GGXXGG', "R U R'"],
  [3, 'GXXGXX', 'GXXGGG', "R U' R'"],
  // p.3, row 3
  [3, 'GXXXXG', 'GXGGXG', "R U R'"],
  [3, 'XXXXGG', 'XGGXGG', "R U' R'"],
  [3, 'XGXXGX', 'GXGGXG', "R U' R'"],
  [3, 'XGXGGG', 'GXXXGX', "R U' R2' r U' R"],
  // p.4, row 1
  [4, 'GGXGXX', 'GGXXGX', "R U R2' r U' R"],
  [4, 'XGXGGX', 'GXXGGX', "R U' R2' r U R"],
  [4, 'XGGXXG', 'GGXXGX', "R U R' r U' R' U' R"],
  [4, 'XXGGXG', 'GXXGGX', "R U' R' r U R' U R"],
  // p.4, row 2
  [4, 'XGGGXX', 'GGXXGX', "r R' U' R"],
  [4, 'XGGGXX', 'GXXGGX', "r R' U R"],
  // p.5, row 1
  [5, 'GXGXXX', 'XGGGXG', "r R' U R"],
  [5, 'GXGGXG', 'GXXXXG', "R U R'"],
  [5, 'XGGXGG', 'XXXXGG', "R U' R'"],
  [5, 'GXGGXG', 'XGXXGX', "R U R'"],
  // p.5, row 2
  [5, 'GGXXGG', 'GXXXXG', "R U R'"],
  [5, 'GXXGGG', 'XXXXGG', "R U' R'"],
  [5, 'GXXGGG', 'GXXXXG', "R U' R' U R U R'"],
  [5, 'GGXXGG', 'XXXXGG', "R U R' U' R U' R'"],
  // p.5, row 3
  [5, 'GGXXGG', 'XGXXGX', "R U R'"],
  [5, 'GXXGGG', 'GXXGXX', "R U' R'"],
  [5, 'GGXGGG', 'XXGXXX', "R U R' U' r R' U' R"],
  [5, 'GGGXXX', 'XGGGXX', "R U R' U' r R' U R"],
  // p.6, row 1
  [6, 'XXGXGG', 'XGGGXX', "r R' U R"],
  [6, 'GXGXXG', 'XGGGXX', "r R' U' R"],
  [6, 'GXXXGG', 'GGXGXX', "R U R'"],
  [6, 'GXXXGG', 'XGXGGX', "R U' R'"],
  // p.6, row 2
  [6, 'GXGXXG', 'XGGXXG', "R U R2' r U' R"],
  [6, 'XXGXGG', 'XXGGXG', "R U' R2' r U R"],
  [6, 'GXGGXX', 'XGGXXG', "r R' U R r' U' R U' R'"],
  [6, 'XGGXGX', 'XXGGXG', "r R' U' R r' U R U R'"],
];
