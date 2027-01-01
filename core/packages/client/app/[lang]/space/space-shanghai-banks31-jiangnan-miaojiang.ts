import { front, length, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { footing, lattice, signs } from './space-shanghai-banks31-jiangnan-kit';
import { landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { baseOrigin, sportsAngle } from './space-shanghai-banks31-jiangnan-plan';

// Pitched roofs on the corner of Miaojiang Road. These two rectangles
// belong to different street grids and do not include the ten-storey
// office to the north. The roof colours and outlines are from imagery.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107132/219542
export const miaojiangHalls: ShanghaiSite = {
  key: 'bansongMiaojiangHalls',
  ways: [1287055054, 1287055055],
  build(lots, material, _font, roads) {
    const k = landscape('Miaojiang Road Halls', baseOrigin, sportsAngle, lots, material, roads);
    const { box, g, paint, steel, granite, light } = k;
    const wall = paint('Painted concrete', 0xd6d3cc, .097, .648, .122, 'cladding');
    const clay = paint('Terracotta ridges', 0x854c3c, .072, .726, .071, 'terrace');
    const dark = paint('Graphite sheets', 0x3d4245, .264, .689, .054, 'terrace');
    const glass = paint('Transom glazing', 0x436371, .318, .196, .078, 'glass');
    const metal = paint('Pale grey metal', 0xb7bbba, .391, .379, .087, 'aluminium');

    function roller(f: Face, u: number, w: number) {
      box(steel, u, 2.431, .081, w + .229, 4.969, .197, f);
      box(metal, u, 2.303, .171, w - .186, 4.657, .146, f);
      for (let i=0; i<18; i++)
        sheet(steel,f,.198 + i*.251,.231 + i*.251,u-w/2+.091,u+w/2-.091,.294);
      for (const s of signs) {
        box(wall, u + s*w/2, 2.659, .224, .259, 5.414, .517, f);
        steel.strut(f(u + s*w*.436,6.106,.083),f(u + s*w*.436,5.224,1.569),.066);
      }
      box(metal, u, 5.211, .679, w + 1.083, .246, 1.934, f);
      box(light, u, 5.067, 1.044, .996, .087, .163, f);
    }
    function wallBays(f: Face,w: number,h: number,long: boolean,loading: boolean) {
      const n = Math.round((w - 1.5)/(long ? 8.26 : 5.643));
      const step = (w - 1.36)/n;
      box(granite, 0, .427, .048, w, .983, .128, f);
      box(wall, 0, h-.146, .149, w + .539, .392, .315, f);
      box(metal, 0, h+.073, .13, w + .638, .118, .432, f);
      for (let j=0; j<n; j++) {
        const u = step * (j + .5 - n/2);
        const door = loading && (long ? j===1 || j===n-2 : j===Math.floor(n/2));
        if (door) roller(f,u,Math.min(4.49,step-.739));
        for (let row=0; row<(long ? 1 : 3); row++) {
          if (door && row !== 0) continue;
          const y = h - (long ? 3.182 : 2.537) - row*3.283;
          const width = step - (long ? 1.593 : 1.314), high = y + (long ? 1.696 : 1.523);
          const left = u - width/2, right = u + width/2, panes = long ? 5 : 3;
          sheet(steel,f,y-.113,high+.108,left-.089,right+.089,.062);
          sheet(glass,f,y,high,left,right,.104,0,0,panes,1);
          for (let i=1; i<panes; i++) {
            const x = u + width*(i/panes - .5);
            sheet(metal,f,y,high,x-.058,x+.058,.162);
          }
          sheet(metal,f,high-.537,high-.454,left,right,.197);
          box(wall,u,y-.123,.128,width+.423,.138,.331,f);
        }
        if (long && !door && !(j%3)) {
          box(dark,u,2.431,.114,2.038,1.511,.196,f);
          for (let i=0;i<6;i++)
            sheet(metal,f,1.769+i*.231,1.895+i*.231,u-.959,u+.959,.261);
        }
      }
      for (let i=0; i<=n; i++) {
        const u = step*(i - n/2);
        box(wall,u,h/2,.154,.343,h+.065,.37,f);
        if (long && i%3===1)
          metal.strut(f(u,.073,.419), f(u,h+.081,.419), .173, 6);
      }
    }
    function hall(id: number, long: boolean) {
      const raw = k.plan(id);
      if (raw.length !== 4) throw new Error('Recheck Miaojiang lot ' + id);
      const p: Plan = long ? raw : [raw[1],raw[2],raw[3],raw[0]];
      const w = Math.min(length(p[0],p[1]),length(p[2],p[3]));
      const d = Math.min(length(p[1],p[2]),length(p[3],p[0]));
      const h = long ? 9.339 : 10.683;
      g.extrude({points:p},footing,h-footing,wall.material);
      for (let i=0;i<4;i++) {
        const a=p[i], b=p[(i+1)%4];
        wallBays(front(a,b),length(a,b),h,long,long ? i!==3 : i===0 || i===1);
      }
      const edge = front(p[2],p[3]);
      const at: Face = (x,y,z=0) => edge(x,y,z-d/2);
      const panels = long ? 26 : 13;
      for (const side of signs) {
        const centre = side * d/4;
        const top = h + (long ? 2.639 : 1.283);
        const roof = long ? dark : clay;
        for (const flank of signs) {
          const l = -(w/2 + .244)*flank, r = -l;
          const near = centre - flank*d/4, y = h + .127;
          const a=at(l,y,near), b=at(r,y,near), c=at(r,top,centre), e=at(l,top,centre);
          roof.quad(a,e,c,b,0,0,d/4,w);
          wall.quad(a,at(l,h-.068,near),at(l,h-.068,centre),e);
          wall.quad(b,c,at(r,h-.068,centre),at(r,h-.068,near));
          for (let j=0;j<=panels;j++) {
            const u = w * (j/panels-.5);
            lattice(steel, at(u,y+.041,near), at(u,top+.041,centre), .116,[0,1,0]);
          }
        }
        box(roof,0,top+.059,centre,w+.663,.179,.446,at);
        box(metal,0,h+.147,side*(d/2+.203),w+.832,.239,.644,at);
      }
      if (long) {
        box(steel,0,h+.242,0,w+.692,.339,1.183,at);
        for (let i=0;i<7;i++) box(metal,15.478*(i-3),h+.507,0,1.762,.303,.871,at);
      } else {
        box(wall,0,h+.693,0,w*.891,1.836,4.621,at);
        box(metal,0,h+1.697,0,w*.902,.161,4.866,at);
        for (let i=0;i<8;i++) {
          const x = w*.105*(i-3.5);
          box(granite,x,h+2.129,-.571,1.124,.722,1.432,at);
          box(steel,x,h+2.526,-.571,.966,.156,1.29,at);
        }
      }
    }
    hall(1287055054,false);
    hall(1287055055,true);
    k.pad(granite,[[-116.561,73.412],[-84.252,77.823],[33.746,80.331],[35.176,158.712],
      [-114.89,161.378],[-143.243,143.365]],-.074);
    k.fill(k.lawn, [[-88.153,151.452],[20.178,150.344],[20.293,158.496],[-87.764,158.898]],.032);
    k.alley([-87.162,155.571],[20.38,155.164],15,7.381,1.648);
    k.shrubs([-86.816,153.213],[17.19,153.181],1.831);
    for (const z of [94.221,116.418,136.823])
      k.lamp([31.448,z], 5.079);
    return k.build();
  },
};
