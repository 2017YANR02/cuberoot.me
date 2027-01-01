import { localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { curvedSign, signs } from './space-shanghai-banks31-jiangnan-kit';
import { landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { baseBuildings, baseKey, baseOrigin, sportsAngle } from './space-shanghai-banks31-jiangnan-plan';

// The project sheet shows the original eight bays, deep white returns,
// an open crown and the two-bay entrance at the narrow end. No. 20 is
// missing in the footprint layer, south of the Nanpu viaduct.
// https://www.shanghaichuangyiyuan.com/6835.html
// https://www.justwork.com.cn/products/base%E5%8D%8A%E6%B7%9E%E5%9B%AD%E8%B7%AF/
export const baseOffice: ShanghaiSite = {
  key: baseKey,
  ways: [],
  requires: [1287055055, 1287055056],
  build(lots, material, font, roads) {
    const k = landscape('Bansongyuan Road No 20', baseOrigin, sportsAngle, lots, material, roads);
    const { box, paint, foundation, lawn, granite, light, paving } = k;
    const white = paint('Porcelain', 0xedece7, .112, .559, .115, 'cladding');
    const silver = paint('Satin aluminium', 0xbdc4c4, .336, .458, .077, 'aluminium');
    const dark = paint('Blackened steel', 0x252831, .416, .334, .067);
    const window = paint('Black frames', 0x354856, .441, .215, .057, 'glass');
    const tile = paint('Red tile', 0x904d40, .054, .779, .063, 'terrace');
    const [tower, annex, west] = baseBuildings;
    const at = localFace(tower.x, tower.z, tower.angle);
    const { w, d, h } = tower;
    const setback = 1.419, corner = 1.118;
    const podium = 4.896, pitch = 3.256;
    const terrace = podium + pitch*9;
    foundation(white, 0, terrace, 0, w - 2*setback, d - 2*setback, at);
    box(granite, 0, terrace + .074, 0, w - .896, .156, d - .896, at);
    for (const s of signs) {
      box(white, 10.68*s, terrace + .764, 0, 4.821, 1.532, 5.806, at);
      box(silver, 10.68*s, terrace + 1.553, 0, 5.093, .132, 6.272, at);
    }
    box(silver, 0, terrace + .317, 0, 2.811, .661, d - 1.047, at);
    for (let i = 0; i < 4; i++) box(dark, .624*i - .936, terrace + .717, 0, .103, .137, d - 1.243, at);

    const narrow = (s: number): Face => (u, y, v = 0) => at(s*(w/2 + v), y, -s*u);
    const broad = (s: number): Face => (u, y, v = 0) => at(s*u, y, s*(d/2 + v));

    function rails(f: Face, u: number, w: number, y: number, apron: boolean) {
      const dz = apron ? .373 : -.294;
      if (apron) box(dark, u, y - .158, -.416, w, .322, 1.894, f);
      for (const dy of [.129,.996]) box(dark, u, y + dy, dz, w, .064, .068, f);
      const n = Math.ceil(w / .383);
      for (let i = 0; i <= n; i++) {
        const x = u + w * (i/n - .5);
        dark.strut(f(x,y,dz), f(x,y + 1.017,dz), .036, 3);
      }
    }
    function elevation(f: Face, span: number, count: number, side: number, end: boolean) {
      const bay = (span - corner) / count;
      const face = span - (end ? 2*corner : 0);
      const pier = end ? 1.024 : .873;
      const north = !end && side < 0;
      for (let i = 1; i < count; i++) {
        if (north && i < 3) continue;
        if (end && side > 0) box(white, 0, (podium+h)/2, -.772, pier, h - podium, 1.544, f);
        else foundation(white, bay*(i - count/2), h - .143, -.766, pier, 1.532, f);
      }
      if (north) {
        const width = bay * 3 + corner/2;
        foundation(white, -span/2 + width/2, h - .116, -.748, width, 1.496, f);
        const logo: Face = (u,y,v=0) => f(u,y,v + .094);
        curvedSign(dark, logo, font, 'base', -span/2 + width/2, h - 3.527, 6.481, 1.941);
      }
      if (!end) {
        for (const s of signs)
          foundation(white, s*(span - corner)/2, h - .083, -.778, corner, 1.556, f);
      }
      for (let r = 0; r <= 10; r++) {
        const sill = r===10 ? h : podium + r*pitch;
        const top = r===10 ? h : sill + .075;
        const edge = r===10 ? .617 : .676;
        box(white, 0, top - edge/2, -.771, face, edge, 1.611, f);
        if (r === 10) break;
        for (let i = 0; i < count; i++) {
          if (north && i < 3) continue;
          const u = bay * (i + .5 - count/2);
          const clear = bay - pier + .003;
          const left = u - clear/2, right = u + clear/2;
          if (r === 9) {
            if (!end) rails(f, u, clear, sill, false);
            continue;
          }
          const n = end ? 5 : 4;
          const y = sill + .049, high = sill + pitch - .436;
          sheet(window, f, y, high, left, right, -setback + .045, 0, 0, n, 1);
          for (let j = 1; j < n; j++) {
            const x = left + clear * j/n;
            sheet(dark, f, y, high, x - .061, x + .061, -setback + .101);
          }
          const balcony = !end && side > 0 && (i===2 || i===5) && r >= 4 && r <= 7;
          if (north || balcony) rails(f, u, clear - .207, sill + .071, balcony);
          else {
            box(white, u, sill + .257, -.237, clear + .134, .394, .453, f);
            box(silver, u, sill + .482, -.234, clear + .148, .065, .483, f);
          }
        }
      }
      if (end && side > 0) return;
      for (let i = 0; i < count; i++) {
        if (north && i < 3) continue;
        const u = bay * (i + .5 - count/2);
        sheet(window, f, .416, 4.239, u - bay*.434, u + bay*.434, -setback + .052, 0,0,3,1);
        for (const s of signs)
          box(dark, u + s*bay*.141, 2.297, -setback + .085, .091, 3.854, .144, f);
      }
    }
    for (const s of signs) {
      elevation(broad(s), w, 8, s, false);
      elevation(narrow(s), d, 2, s, true);
    }

    const entrance = narrow(1);
    for (const s of signs) {
      foundation(white, s*6.228, 4.742, -.963, 2.693, 1.937, entrance);
      box(dark, s*2.344, 2.094, -1.157, 4.686, 3.814, .682, entrance);
    }
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5)*1.542;
      sheet(window, entrance,.304,3.688,x - .722,x + .722,-.769);
      if (i===2 || i===3) box(silver, (i - 2.5)*.391, 1.424, -.634, .079, 1.296, .156, entrance);
    }
    box(dark, 0, 3.977, .561, d + .152, 1.362, 3.576, entrance);
    const fascia: Face = (u,y,v=0) => entrance(u,y,v + 2.397);
    curvedSign(white, fascia, font, 'base', -6.326, 3.988, 1.516, .534);
    box(light, 0, 3.264, 1.421, 6.703, .084, .093, entrance);
    foundation(paving, 0, .271, .642, d + .282, 4.316, entrance);
    for (let i = 0; i < 2; i++) {
      foundation(granite, 0, .154 - i*.115, 3.035 + i*.457, d + .516 + i*.386, .463, entrance);
    }

    // The long low wing beside the entrance has a green roof and white
    // wall-mounted AC housings. The shopfronts sit below a dark fascia.
    const side = localFace(annex.x, annex.z, annex.angle);
    foundation(white, 0, annex.h, 0, annex.w, annex.d, side);
    box(lawn, 0, annex.h + .036, 0, annex.w - 1.103, .123, annex.d - .942, side);
    box(silver, .11, annex.h + .363, 1.863, 5.419, .647, 4.74, side);
    for (const s of signs) {
      const f: Face = (u,y,v = 0) => side(s * (annex.w/2 + v), y, -s*u);
      const bay = (annex.d - 2.168)/10;
      for (let i = 0; i < 10; i++) {
        const u = (i - 4.5) * bay;
        sheet(window, f,.214,3.278,u - 1.529,u + 1.529,.063,0,0,3,1);
        for (const x of [-.541,.541]) box(dark,u + x,1.753,.148,.114,3.102,.116,f);
        for (const y of [4.981,8.556]) {
          sheet(window, f,y,y + 1.869,u - 1.373,u + 1.373,.081,0,0,3,1);
          for (const x of [-.472,.472]) box(silver,u + x,y + .934,.097,.079,1.878,.132,f);
          if ((i + s)%3===0 || s < 0) continue;
          box(white,u + .427,y - .465,.302,.968,.652,.597,f);
          box(dark,u + .437,y - .465,.627,.778,.511,.094,f);
          for (let j=0;j<4;j++)
            sheet(silver,f,y - .646 + j*.118,y - .595 + j*.118,u + .019,u + .865,.704);
        }
      }
      box(dark, 0, 3.611, .428, annex.d + .323, .587, 1.147, f);
      box(white, 0, annex.h - .261, .082, annex.d + .428, .683, .269, f);
    }
    // The tile roof opposite the annex sits on the rotated block between
    // the footpath and the short service road, separate from the tower.
    const low = localFace(west.x,west.z,west.angle);
    foundation(white, 0, west.h, 0, west.w, west.d, low);
    box(white, 0, west.h - .227, 0, west.w + .63, .472, west.d + .64, low);
    for (const s of signs) {
      const end: Face = (u,y,v = 0) => low(u*s, y, s*(west.d/2 + v));
      const flank: Face = (u,y,v = 0) => low(s*(west.w/2 + v), y, -u*s);
      for (const [f,n] of [[end,6], [flank,10]] as const) {
        for (let row = 0; row < 3; row++) {
          const y = 1.181 + row*3.312;
          for (let i=0;i<n;i++) {
            const u = 2.711 * (i + .5 - n/2);
            if (f === flank && s > 0 && !row && i === 4) {
              box(tile,u,1.55,.146,2.327,3.191,.308,f);
              for (const sign of signs) box(window,u + sign*.544,1.557,.283,1,2.909,.167,f);
              box(white,u,3.343,.706,3.483,.261,1.774,f);
              continue;
            }
            sheet(tile,f,y-.114,y+1.897,u-.822,u+.823,.053);
            sheet(window,f,y,y+1.799,u-.745,u+.745,.087,0,0,2,1);
            sheet(tile,f,y,y+1.799,u-.044,u+.044,.128);
            box(silver,u,y-.113,.127,1.781,.087,.316,f);
          }
        }
      }
      const w = west.w/2 + .386, d = west.d/2 + .398;
      const a = low(0,west.h + 1.712,s*(d-5.278)), b = low(0,west.h + 1.712,-s*(d-5.278));
      const c = low(s*w,west.h+.046,s*d), e = low(s*w,west.h+.046,-s*d);
      tile.quad(b,a,c,e,0,0,1,3);
      tile.triangle(a,low(-s*w,west.h+.046,s*d),c);
      tile.strut(a,c,.162);
      tile.strut(b,e,.162);
    }
    tile.strut(low(0,west.h + 1.77,-9.78),low(0,west.h + 1.77,9.78),.188,6);

    const { pad, fill, shrubs, alley } = k;
    pad(granite, [[-19.592,3.518],[-9.493,-15.672],[20.296,-36.033],[46.218,-36.639],
      [44.792,26.931],[-17.132,25.875]], -.047);
    pad(granite, [[-7.81,31.664],[32.472,34.837],[35.929,68.624],[7.392,68.373],[-7.289,65.714]], -.043);
    fill(lawn, [[22.541,36.538],[33.721,37.738],[32.506,58.189],[24.781,57.61]], .042);
    alley([27.712,37.039],[30.489,57.436],4,6.721);
    shrubs([26.171,37.628],[28.94,56.354], 1.661);
    fill(paving, [[29.752,8.738],[41.97,8.056],[41.221,22.312],[30.174,23.457]], .017);
    fill(lawn, [[34.942,4.054],[40.821,-29.856],[46.321,-29.273],[40.952,4.051]],.037);
    alley([38.382,1.712],[43.384,-28.711],5,6.687);
    shrubs([38.232,1.716],[43.203,-27.397],1.418);
    fill(lawn, [[-7.701,-12.276],[17.824,-19.716],[15.627,1.71],[-4.322,3.713]],.029);
    alley([-3.961,-6.074],[16.438,-10.683],4,7.023);
    return k.build();
  },
};
