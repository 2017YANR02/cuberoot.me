import { printSign } from './space-bund-chen-square-inscriptions';
import { counterclockwise, front, length, type Face, type Plan, type Point } from './space-shanghai-block';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { offsetPoint } from './space-shanghai-plan-path';
import { sheet } from './space-shanghai-residential';
import { footing, signs, yard } from './space-shanghai-banks31-jiangnan-kit';

export const waimaOrigin: Point = [0, 4848];
export const waimaLots = [700256601, 700246824];

// The district sports hall and office share the deep stone reveals,
// recessed glass floor and glazed junction on the common driveway.
// https://www.justwork.com.cn/products/%E5%A4%96%E6%BB%A91288/
// https://www.tripadvisor.com.au/Attraction_Review-g308272-d16850748-Reviews-Huangpu_Workers_Stadium-Shanghai.html
export const waimaBlock: ShanghaiSite = {
  key: 'bansongWaima1288', ways: waimaLots,
  build(lots, material, font) {
    const k = yard('Waima Road 1288', waimaOrigin, lots, material);
    const { plan, build } = k.axes([0, 0], [1, 0]);
    const { box, foundation, g, paint } = k;
    const stone = paint('Warm limestone', 0xd3cbbd, .093, .658, .187, 'cladding');
    const soffit = paint('Dark bronze', 0x353235, .386, .436, .082);
    const seam = paint('Inset joints', 0x827c71, .144, .713, .094);
    const glass = paint('Silver blue glazing', 0x5a7183, .413, .191, .069, 'glass');
    const dark = paint('Shopfront glass', 0x233843, .318, .177, .056, 'glass');
    const pearl = paint('Pale steel', 0xb9bebf, .485, .368, .091);
    const roof = paint('Roof deck', 0x828586, .071, .784, .064, 'terrace');
    const gravel = paint('Pale aggregate', 0xb8b3a5, .073, .732, .064, 'promenade');
    const planting = paint('Terrace beds', 0x5d763e, .014, .906, .088);
    const red = paint('Red enamel', 0xa92d3b, .274, .376, .384);
    const lamps = paint('Porch lighting', 0xffe6bd, .074, .316, 1.401);
    bedding(planting.material);

    function entry(f: Face, shift: number, count: number) {
      const bay = 1.842, width = count * bay;
      for (const s of signs) {
        box(soffit, shift + s * width/2, 2.326, .268, .271, 4.545, .394, f);
        box(pearl, shift + s * (width/2 - .268), 2.337, .427, .061, 4.46, .089, f);
      }
      for (let i = 0; i < count; i++) {
        const x = shift + bay * (i + .5 - count/2);
        sheet(dark, f, .434, 3.241, x - .898, x + .898, .223, i, 0, i+1, 1);
        box(soffit, x, 3.362, .267, bay, .167, .199, f);
        box(soffit, x, 1.896, .269, .077, 3.092, .161, f);
        for (const s of signs) {
          const u = x + s * .169;
          pearl.strut(f(u, 1.253, .408), f(u, 2.507, .408), .049, 6);
          for (const y of [1.265, 2.493]) pearl.strut(f(u, y, .213), f(u, y, .419), .061);
        }
      }
      box(soffit, shift, 4.469, .538, width + .679, .188, .888, f);
      box(lamps, shift, 4.364, .716, width - .298, .063, .134, f);
      foundation(gravel, shift, .431, .766, width + .711, 1.536, f);
      for (let i = 0; i < 2; i++)
        foundation(gravel, shift, .291 - .143*i, 1.791 + .513*i, width + .795 + .074*i, .517, f);
      for (const s of signs) {
        const u = shift + s * (width / 2 + .481);
        pearl.strut(f(u, 1.319, .824), f(u, 1.082, 2.217), .055, 6);
        for (const t of [0, 1]) pearl.strut(f(u, -.082, .891 + t * 1.26), f(u, 1.31 - .217*t, .891 + t * 1.26), .056);
      }
    }

    function ramp(f: Face, left: number) {
      const right = left + 9.417, d = 1.579;
      gravel.quad(f(left,.427,.187), f(left,.427,d), f(right,.028,d), f(right,.028,.187));
      gravel.quad(f(left,.427,d), f(left,-.102,d), f(right,-.102,d), f(right,.028,d));
      for (const out of [.264, 1.491]) {
        pearl.strut(f(left,1.329,out), f(right,.937,out), .069, 6);
        pearl.strut(f(left,.528,out), f(right,.128,out), .061, 6);
        for (let i = 0; i <= 16; i++) {
          const u = left + i * (right-left)/16, v = .417 - .389*i/16;
          pearl.strut(f(u,v,out), f(u,v+.927,out), i%4 ? .037 : .073);
        }
      }
      foundation(soffit, (left+right)/2, .543, 2.014, right-left+.418, .79, f);
      box(planting, (left+right)/2, .698, 2.014, right-left+.279, .391, .792, f);
    }

    function address(f: Face, u: number) {
      box(stone, u, 6.906, .52, 1.537, 4.844, .231, f);
      printSign(g, f, font, '外滩', [u, 8.816, .683], 1.417, .622, red.material);
      for (let j = 0; j < 4; j++) {
        const y = 7.991 - .831 * j;
        printSign(g, f, font, '1288'[j], [u, y, .699], j === 0 ? .331 : .478, .682, red.material);
      }
    }

    // The window rows sit behind projecting jambs. Opaque spandrels
    // form continuous mitred courses at the very acute north corner.
    function punched(f: Face, w: number, bottom: number, top: number, depth: number,
      start: number, finish: number, dense: boolean) {
      const n = Math.max(1, Math.round((finish - start) / (dense ? 3.671 : 4.421)));
      const pitch = (finish - start) / n;
      const sill = bottom + .522, lintel = top - .591;
      const face = depth + .039, gap = .179;
      const jamb = (a: number, b: number) => {
        const front = depth + .396;
        sheet(stone, f, sill, lintel, a, b, front);
        for (const u of [a,b]) {
          const low = u === a ? front : face, high = u === a ? face : front;
          stone.quad(f(u,sill,low), f(u,lintel,low), f(u,lintel,high), f(u,sill,high));
        }
      };
      let previous = -w / 2;
      for (let i = 0; i < n; i++) {
        const centre = start + pitch * (i + .5);
        const proportion = [.488, .613, .419, .577, .645, .455, .604][i%7];
        const q = Math.min(1.163, pitch * proportion / 2);
        if (q < .613) continue;
        for (const s of signs) {
          const u = centre + s * (q + gap) / 2;
          sheet(glass, f, sill, lintel, u-q/2, u+q/2, face, i, 0, i+1, 1);
          for (const side of signs) {
            const x = u + (q/2 + .015) * side;
            sheet(soffit, f, sill, lintel, x-.046, x+.046, face+.027);
          }
          const y = sill + (lintel-sill) * .739;
          sheet(soffit, f, y, y+.061, u-q/2, u+q/2, face+.058);
        }
        jamb(previous, centre - gap/2 - q);
        jamb(centre - gap/2, centre + gap/2);
        previous = centre + gap/2 + q;
        if (i > 0) {
          const u = start + i * pitch;
          sheet(seam, f, bottom, top, u-.011, u+.011, depth+.431);
        }
      }
      jamb(previous, w / 2);
    }
    function curtain(f: Face, span: number, low: number, high: number, depth: number) {
      const bays = Math.round(span/1.749);
      sheet(low > 6 ? glass : dark, f, low, high, -span/2, span/2, depth, 0, 0, bays, 1);
      for (let i = 0; i <= bays; i++) {
        const u = span * (i/bays - .5);
        box(soffit, u, (low+high)/2, depth+.063, .081, high-low+.017, .133, f);
      }
      box(soffit, 0, high-.108, depth+.047, span, .227, .211, f);
    }

    function block(way: number, gym: boolean) {
      const p = counterclockwise(plan(way));
      if (p.length !== (gym ? 7 : 8)) throw new Error('Waima Road 1288 lot changed');
      const closed = [p[p.length - 1], ...p, p[0]];
      const rim = (d: number) => p.map((_, i) => offsetPoint(closed, i + 1, -d));
      const b = 4.568, second = 9.251, glassTop = gym ? 12.912 : 10.509;
      const fourth = glassTop + 4.229, top = fourth + 4.248;
      const floors = [[b, second, .209], [glassTop, fourth, .544], [fourth, top, .544]];
      g.extrude({ points: p }, footing, top - footing, soffit.material);
      g.extrude({ points: rim(.065) }, -.202, .641, gravel.material);
      for (const [bottom, end, depth] of floors) {
        g.extrude({ points: rim(depth + .396) }, bottom, .522, stone.material);
        g.extrude({ points: rim(depth + .4) }, end-.591, .613, stone.material);
        // Front courses mitre at the projected corners of the actual lot.
        const edge = rim(depth + .396);
        for (let i = 0; i < p.length; i++) {
          const a = p[i], last = p[(i+1)%p.length], f = front(a,last), w = length(a,last);
          for (const s of signs) {
            const [x,z] = edge[s > 0 ? i : (i+1)%p.length];
            const u = (x - (a[0]+last[0])/2)*(a[0]-last[0])/w + (z - (a[1]+last[1])/2)*(a[1]-last[1])/w;
            const v = w*s/2;
            if (s * (u-v) > .003) sheet(stone, f, bottom+.512, end-.581,
              Math.min(u,v), Math.max(u,v), depth+.396);
          }
        }
      }
      g.extrude({ points: rim(.917) }, top + .023, .188, seam.material);
      g.extrude({ points: rim(.446) }, top+.202, .159, roof.material);
      for (let i = 0; i < p.length; i++) {
        const a = p[i], last = p[(i+1)%p.length], w = length(a,last);
        const f = front(a,last), half = w/2;
        const show = gym ? [1,2,3].includes(i) : [3,4,5,6].includes(i);
        const junction = gym ? i === 4 : i === 2;
        const leftSign = !gym && i === 5, rightSign = !gym && i === 6;
        curtain(f, w, .399, b, .072);
        curtain(f, w, second+.016, glassTop+.012, .097);
        if (gym ? i === 2 : i === 5 || i === 6)
          entry(f, i === 6 ? -2.017 : 0, i === 2 ? 3 : 4);
        if (!gym && i === 6) ramp(f, 1.992);
        for (const [bottom, high, depth] of floors) {
          if (junction) {
            curtain(f, w, bottom+.411, high-.458, depth+.154);
            continue;
          }
          const left = bottom === b && leftSign ? 2.384 : .931;
          const right = bottom === b && rightSign ? 2.384 : .931;
          punched(f, w, bottom, high, depth, left-half, half-right, show);
        }
        if (leftSign) address(f, -half + 1.406);
        if (rightSign) address(f, half - 1.406);
        box(gravel, 0, top+.443, .449, w+.047, .439, .334, f);
        box(pearl, 0, top+.698, .454, w+.121, .083, .406, f);
        if (show && w > 19) {
          for (let j = 0; j < 4; j++) box(lamps, (j-1.5)*w/4, b-.026, .326, 1.134, .091, .109, f);
        }
      }

      // The glazed return faces the narrow separation between the two
      // buildings. The raised entrance bay on the southern wing is set
      // between the two stone stacks as seen from the bridge.
      const [a, b0] = gym ? [p[2],p[3]] : [p[4],p[5]];
      const f = front(a,b0);
      const towerWidth = gym ? 5.317 : 4.482;
      const shift = gym ? -length(a,b0) / 2 + 2.847 : length(a,b0)/2 - 2.53;
      box(dark, shift, (top+b)/2, .837, towerWidth, top-b+.977, .734, f);
      box(roof, shift, top+.612, .861, towerWidth+.223, .291, .958, f);
      for (const s of signs) box(soffit, shift + s*towerWidth/2, (top+b)/2, 1.237, .146, top-b+.994, .116, f);
      for (let i = 0; i < 4; i++) {
        const u = shift + (i-1.5)*towerWidth/4;
        sheet(glass, f, b-.398, top+.343, u-towerWidth/8+.027, u+towerWidth/8-.027, 1.246, i, 0, i+1, 4);
      }
      for (const y of [b-.319,second,glassTop,fourth,top+.36])
        box(soffit, shift, y, 1.287, towerWidth, .094, .117, f);
      if (gym) {
        box(gravel, -6.711, top+.438, -25.221, 18.274, .323, 24.677);
        box(roof, -6.709, top+.666, -25.23, 17.678, .156, 24.115);
        const f = front(p[1],p[2]);
        for (let i = 0; i < 9; i++) {
          const x = (i-4)*4.739;
          box(gravel, x, top+.636, -3.674, 3.334, .629, 1.672, f);
          for (const u of signs) box(seam, x + .779*u, top+.996, -3.674, 1.291, .207, 1.38, f);
        }
        for (let i = 0; i < 4; i++) {
          const x = -15.417 + 3.928*i;
          box(pearl, x, top+1.888, -47.28, .119, 3.084+.19*i, .123);
        }
      } else {
        const garden: Plan = [[-12.88, 9.646], [11.818, 9.419], [33.541, 37.548],
          [11.718, 54.193], [-13.551, 22.754]];
        g.extrude({ points: garden }, top+.344, .261, planting.material);
        const f = front(p[6],p[7]);
        for (const z of [-3.561,-6.337]) {
          box(seam, 0, top+.59, z, 29.78, .632, 2.536, f);
          for (let i = -5; i <= 5; i++) {
            const x = i*2.537;
            box(roof, x, top+1.183, z, 1.847, .632, 1.828, f);
            box(pearl, x, top+1.579, z, 1.557, .176, 1.461, f);
          }
        }
        box(gravel, -15.7, top+1.697, 8.894, 10.771, 2.758, 14.998);
        box(roof, -15.7, top+3.18, 8.894, 11.112, .244, 15.379);
        for (let i = 0; i < 6; i++)
          box(soffit, -10.217, top+1.551, 3.248 + 2.114 * i, .238, .967, 1.221);
      }
    }
    block(waimaLots[0], true);
    block(waimaLots[1], false);
    return build();
  },
};
