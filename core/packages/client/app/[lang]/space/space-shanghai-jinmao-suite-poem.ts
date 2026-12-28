import * as THREE from 'three';
import type { Studio } from './space-bund-regent-interiors-kit';

// Li Bai, To Meng Haoran, on the SHAGH-P190 headwall. Original brush
// centre lines in a 16-unit square. Each hex pair is (x,y) from upper
// left, a space lifts the brush. Columns read top to bottom, right to left.
const strokes: Record<string, string> = {
  吾: '21c1 716446 3454a4a7 0757e7 3a4f 3abbbe 4ebd',
  愛: 'c18121 2334 6374 c2a4 1517 2565e5d7 575958b8 7778 a7b8 4738 c8e9 695b2c 5abb8d5e1f 6bcf',
  孟: '31b175 65788b5a 1666d6 391e 39c9ce 696e 999e 0efe',
  夫: '2373c3 0878e8 817666491c0e 87acfe',
  子: '3181c173 64778b7e4c 2767e6',
  風: '22261b0e 2282c2ccdeeeeb 9455 3639 36a6a939 757c 2d6cbb aade',
  流: '1123 0416 1d48 7182 43a3f3 837553a7c6 a4d8 686b3f 999e c9ccdeeeec',
  天: '2161c1 0676e6 7278674b1e 87bcfe',
  下: '0272e2 72797f 8799bc',
  聞: '121f 126266 1464 1666 9296 92d2dddfbc 94d4 96d6 38c8 585d 5aaa 5cac 3dcd a8af',
  紅: '411344 62270655 4658 193b 3a4c 5a6c 83e3 b3bc 6dbddd',
  顏: '3142 0363 2446 6346 1666 25190e 6749 785b 7b4e 81f1 c1a4 849b 84d4db 86d6 89d9 9bdb ab6f dbef',
  棄: '7271 2373d3 745666b6 94b6 2878d8 575a9aaa a7aa 0b7bfb 797f 6b4d1f 8bbdef',
  軒: '1363 313f 1419 14646919 1666 0b6b 8ae9 83e3 b3bf',
  冕: '3135 31b1b535 33b3 5638 56a689 383b 38c8cb3b 797b4d1f 9b9dceeeeb',
  白: '716235 343e 34b4bd 38b8 3dbd',
  首: '2233 b183 0474d4 7356 363f 36b6bf 38b8 3bb9 3ebd',
  臥: '71111d7d 4145 15656818 484d c29a6e b7cbfe',
  松: '0464 313f 34371a0b 3458 9267 b2d5f7 997dcc b9df',
  雲: '41b1 1315 1363d3c5 7377 3565 3767 95b5 97b7 39b9 0b7beb 7b4ebe a9df',
  醉: '0161 21251a 414657 141e 14646e 1b6b 1e6e a1b2 73f3 9688 96a8 d6b8 d6f8 6afa b8bf',
  月: '3339200e 33b2be9d 46b6 49ba',
  頻: '3337 3565 1517 0767 474c 290c 586a 6a4d0f 81e1 b1a4 848b 84d4db 86d6 89d9 8bdb 9b6f cbef',
  中: '242a 2484c4ca 2aca 717f',
  聖: '0171 2228 2464 2666 0887 6268 9397 93d3d797 2ac9 2cbc 7a7e 0eee',
  迷: '1123 0525371a 0c2b7ded 5364 e3b6 919c 4696e6 875a a7dc',
  花: '0373e3 4255 9286 653919 484e 979b9ddeefeb c79a',
  不: '1161d1 9166471a 757f 98bbec',
  事: '0373e3 2527 25b5b627 39c9cc 0af9 3dcd 717c7f4e',
  君: '32b2b737 0575e5 72684b1e 494f 49c9ce4e',
  高: '6172 2373d3 4547 45a5a747 292f 29c9cedfcd 5b5d 5b9b9d5d',
  山: '717c 24291d7dcc c6cf',
  安: '6172 2315 2373d3c5 755977acee 0666e6 a6a88b5d1e',
  可: '0171e1 252b 2575792a b1b8bf8e',
  仰: '5208 343f 84655b78 94d4dcbb 949f',
  徒: '4214 651a 484e 6292d2 9386 5696e6 999d 99c9 7a4e 7b9dceee',
  此: '242c 515c 5474 0c7b 929a9dceeeec e497',
  揖: '0363 313e1d 0866 7274 72c2c474 56e6 767c 78c8 7aca 4cfc c6cf',
  清: '1123 0326 083c4a 6393d3 65c5 4797f7 9197 696f 69c9cfbe 6bcb 6dcd',
  芬: '1373d3 4145 a194 653818 96c8e9 49b9ae8d 797a4d2f',
};
const poem = '吾愛孟夫子風流天下聞紅顏棄軒冕白首臥松雲醉月頻中聖迷花不事君高山安可仰徒此揖清芬';

export function inscription(k: Studio) {
  const xyz: number[] = [], indices: number[] = [];
  let stroke = 0;
  for (const [i, character] of [...poem].entries()) {
    const col = Math.floor(i/4);
    const scale = .0097 + .0007 * Math.sin(1.5 * i);
    const centreX = (4.5 - col) * .224 + .012 * Math.cos(i * 3.9);
    const centreY = 2.202 - .183 * (i % 4) + .012 * Math.sin(i * 2.22);
    for (const line of strokes[character].split(' ')) {
      const pts = line.match(/../g)!.map(pair => {
        const x = parseInt(pair[0],16) - 7.5, y = 7.5 - parseInt(pair[1],16);
        return new THREE.Vector2(centreX + scale * (x + .107*y), centreY + scale * (y + .078*x));
      });
      const curve = new THREE.SplineCurve(pts);
      const steps = pts.length === 2 ? 3 : pts.length * 2;
      const width = .0056 + .0013 * Math.cos(7.41 * stroke);
      const offset = .003 + .000112 * (stroke++ % 17);
      for (let n = 0; n <= steps; ++n) {
        const t = n / steps;
        const pos = curve.getPoint(t), dir = curve.getTangent(t);
        const radius = width * (.68 + .52 * Math.sin(5.15*t) + .29 * Math.sin(2.7*t));
        const j = xyz.length / 3;
        xyz.push(pos.x + dir.y * radius, pos.y - dir.x * radius, offset,
          pos.x - dir.y * radius, pos.y + dir.x * radius, offset);
        if (n) {
          for (const [a,b,c] of [[j-2,j,j-1],[j-1,j,j+1]]) {
            const area = (xyz[3*b]-xyz[3*a])*(xyz[3*c+1]-xyz[3*a+1])
              - (xyz[3*c]-xyz[3*a])*(xyz[3*b+1]-xyz[3*a+1]);
            if (Math.abs(area) > .00000005) indices.push(a, area>0 ? b:c, area>0 ? c:b);
          }
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(xyz.map((_,i)=>i%3===2?1:0),3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(Array(xyz.length / 3 * 2).fill(0),2));
  geo.setIndex(indices);
  k.add(k.m.gold,geo);
}
