import { block, panel, wordmark, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Above the Bund, the residential slab at 18 Haiping Road immediately north
// of Banyan Tree. The 17-storey office block stands on a different footprint.
// https://www.openstreetmap.org/way/534041283
// https://finance.sina.cn/sa/2009-09-24/detail-ikknscsi7730038.d.html
// https://mfang.58.com/sh/loupan/58796495/
// https://tianmen.focus.cn/zixun/f848502ce7334289.html
// https://sh.lizihang.com/xf/lp597995.html
// The photo set shows two recessed loggia stacks widening above the low
// zone, glazed corners, a central notch and twin lift towers at the back.
// 35 storeys, advertised 3.13 m typical pitch. Lobby, setbacks, crown
// heights and stonework spacing are estimated against the surveyed outline.
const pair = [-1, 1] as const;
const half = 34.05, depth = 19.91, pitch = 3.13, base = 7.51, foot = -.412;
const floor = (n: number) => base + (n - 3) * pitch;
const top = floor(36), notch = floor(34);

export const bankM10: ShanghaiSite = {
  key: 'bankM10',
  ways: [534041283],
  build(lots, material, font) {
    const { g, outline, finish, group } = block('Above the Bund residences', [274, 125], lots, material);
    const [sw, nw, ne, se] = outline(534041283);
    // Join all four skins at the actual, slightly skewed survey corners.
    const river: Face = (x, y, z = 0) => {
      const u = x / (half * 2) + .5, v = -z / depth;
      const axis = (i: number) => (1 - v) * ((1 - u) * sw[i] + u * se[i]) + v * ((1 - u) * nw[i] + u * ne[i]);
      return [axis(0), y, axis(1)];
    };
    const city: Face = (x, y, z = 0) => river(-x, y, -depth - z);
    const end = (s: number): Face => (x, y, z = 0) => river(s * (half + z), y, -s * x);
    const stone = new Members(g, exteriorFinish(finish('honed graphite', 0x515157, .132, .48, .112), 'cladding'));
    const pier = new Members(g, exteriorFinish(finish('silver grey stone', 0x767478, .116, .5, .185), 'cladding'));
    const black = new Members(g, finish('recesses', 0x272b32, .181, .56, .083));
    const metal = new Members(g, finish('champagne aluminium', 0xb8aa94, .548, .32, .267));
    const slats = new Members(g, exteriorFinish(finish('vent screens', 0x66615c, .39, .51, .126), 'louvre'));
    const glass = new Members(g, curtain(finish('apartment glass', 0x536676, .361, .208, .032), 'apartment'));
    const blue = new Members(g, curtain(finish('corner windows', 0x819eb1, .446, .182, .056), 'apartment'));
    const warm = new Members(g, curtain(finish('lamplit drapes', 0xc4aa88, .186, .279, .885), 'apartment'));
    const rail = new Members(g, finish('smoked balustrades', 0x3c515b, .451, .228, .072));
    const lamp = new Members(g, finish('lanterns and sconces', 0xffcc7c, .175, .26, 2.62));

    function solid(f: Face, m: Members, a: number, b: number, low: number, high: number, back: number, out: number) {
      panel(g, f, [b-a, high-low, out-back], [(a+b)/2, (low+high)/2, (back+out)/2], m.material);
    }
    function skin(f: Face, m: Members, a: number, b: number, low: number, high: number, out: number,
      col = 0, row = 0, panes = 1) {
      m.quad(f(b,low,out), f(b,high,out), f(a,high,out), f(a,low,out), col+panes,row,col,row+1);
    }
    function ledge(f: Face, m: Members, a: number, b: number, low: number, high: number, back: number, out: number) {
      skin(f,m,a,b,low,high,out);
      m.quad(f(a,high,out), f(b,high,out), f(b,high,back), f(a,high,back));
      m.quad(f(a,low,back), f(b,low,back), f(b,low,out), f(a,low,out));
    }
    const within = (s: number, a: number, b: number): [number,number] => s > 0 ? [a,b] : [-b,-a];
    // A household's windows share a lighting decision. Keep the room index
    // in the apartment shader continuous across panes and different by wing.
    function room(n: number, column: number, day: Members) {
      const phase = Math.sin(7.61 * n + 31.47 * column) * 473.19;
      return phase - Math.floor(phase) < .131 ? warm : day;
    }
    function stack(f: Face, a: number, b: number, first: number, last: number,
      column: number, out: number, balcony = false, tint = glass) {
      const panes = Math.max(1, Math.round((b-a) / 1.29));
      const glazing = out - (balcony ? 1.24 : .209), h = balcony ? .54 : .941;
      for (let n = first; n <= last; n++) {
        const y = floor(n);
        ledge(f,stone,a,b,y,y+h,glazing,out);
        const light = room(n,column,tint);
        const shared = panes >= 4 && light === warm && (n+column)%3 !== 0;
        if (shared) {
          const split = a + (b-a) * 2 / panes;
          skin(f,n%2 ? tint : warm,a,split,y+h,y+pitch,glazing,column*5,n,2);
          skin(f,n%2 ? warm : tint,split,b,y+h,y+pitch,glazing,column*5+2,n,panes-2);
        } else {
          skin(f,light,a,b,y+h,y+pitch,glazing,column*5,n,panes);
        }
        if (balcony) {
          skin(f,rail,a,b,y+h,y+1.356,out-.113);
          skin(f,metal,a,b,y+1.356,y+1.419,out-.113);
          for (let i = 1; i < panes; i++) {
            const x = a + i * (b-a) / panes;
            skin(f,black,x-.029,x+.029,y+h,y+1.375,out-.098);
            skin(f,black,x-.045,x+.045,y+h,y+pitch,glazing+.027);
          }
        } else if (panes > 1) {
          const x = a + (b-a) / panes;
          skin(f,metal,x-.026,x+.026,y+h,y+pitch,glazing+.018);
        }
      }
    }
    // The corner glazing turns uninterrupted onto each short elevation.
    // Two mullions on the return precede four rectangular window bays.
    function corner(f: Face, a: number, b: number, column: number) {
      for (let n = 3; n <= 35; n++) {
        const y = floor(n);
        skin(f,room(n,column,blue),a,b,y,y+pitch,0,column*5,n,3);
        skin(f,rail,a,b,y+.032,y+.482,.022);
        skin(f,black,a,b,y+.487,y+.544,.024);
      }
      for (let i = 1; i < 3; i++) {
        const x = a + (b-a) * i / 3;
        solid(f,rail,x-.028,x+.028,base-.039,top+.04,-.12,.026);
      }
    }

    // From the opposite riverbank the three upper glazed levels of each
    // wing read as two amber lanterns. The stone piers continue between
    // them. Keep the light on the individual transoms and recessed fins.
    function crown(a: number, b: number, column: number) {
      for (let n = 33; n <= 35; n++) {
        const y = floor(n);
        ledge(river,stone,a,b,y,y+.394,-.52,-.077);
        skin(river,blue,a,b,y+.394,y+pitch,-.456,column*5,n,5);
        skin(river,lamp,a,b,y+.394,y+.615,-.351);
        skin(river,warm,a,b,y+2.66,y+pitch,-.372,column*5,n,5);
        for (let i=0; i<5; i++) {
          const x = a + (i+.5)*(b-a)/5;
          skin(river,metal,x-.182,x+.182,y+.394,y+pitch,-.329);
          skin(river,lamp,x-.102,x+.102,y+.394,y+pitch,-.299);
        }
      }
      solid(river,stone,a-.04,b+.035,top-.18,top+.491,-1.774,.062);
      solid(river,lamp,a+.042,b-.042,top+.276,top+.426,.021,.099);
    }

    // The core terminates two floors below the wings. The roof over the
    // centre is visible between the two raised penthouse enclosures.
    solid(river,black,-33.41,33.41,foot,notch,-17.57,-1.61);
    for (const s of pair) {
      const span = (a: number,b: number) => within(s,a,b);
      const band = (a: number,b: number,back: number,out: number,until = top) =>
        solid(river,pier,...span(a,b),foot+.014,until,back,out);
      solid(river,stone,...span(4.53,33.49),notch-.24,top,-17.73,-1.559);
      // Deep stone piers and the distinctive alternating column of square
      // windows, narrow service balconies and larger view terraces.
      band(4.5,5.4,-1.97,.27,top+.81);
      band(6.85,7.82,-1.91,.132,top+.28);
      band(10.13,11.33,-1.94,.341,top+1.13);
      band(16.9,18.01,-1.82,.225,top+.26);
      band(24.49,25.6,-1.93,.294,top+.92);
      band(29.34,30.64,-1.88,.147,top+.21);
      const col = s * 11;
      stack(river,...span(5.4,6.85),3,35,col,-.09);
      stack(river,...span(7.82,10.13),3,35,col+s,-.078,true);
      stack(river,...span(11.33,16.9),3,15,col+2*s,-.14);
      solid(river,slats,...span(11.47,12.14),base-.13,floor(16)+.018,-.397,-.026);
      stack(river,...span(11.33,16.9),16,32,col+2*s,-.122,true);
      stack(river,...span(18.01,24.49),3,32,col+3*s,-.081,true);
      stack(river,...span(25.6,29.34),3,15,col+4*s,-.116,true);
      stack(river,...span(25.6,29.34),16,35,col+4*s,-.193);
      corner(river,...span(30.64,half),col+4*s);

      // The top three floors are glazed across the two big loggia bays.
      crown(...span(11.33,16.9),col+2*s);
      crown(...span(18.01,24.49),col+3*s);
      solid(river,stone,...span(4.68,half-.081),top-.287,top+.183,-17.88,-.026);
      solid(river,blue,...span(12.03,23.66),top+.092,top+1.71,-1.985,-1.838);
      solid(river,metal,...span(11.942,23.744),top+1.643,top+1.85,-2.093,-1.724);
      solid(river,lamp,...span(12.01,23.68),top+1.667,top+1.807,-2.125,-1.71);
      for (let i=0; i<=7; i++) {
        const x = s*(12.03+i*11.63/7);
        solid(river,rail,x-.049,x+.049,top-.017,top+1.79,-2.08,-1.781);
      }
      const side = end(s);
      corner(side,...span(0,3.74),col+4*s);
      for (const [a,b] of [[3.74,4.78],[7.55,8.33],[10.11,11.03],[12.81,13.74],[15.52,18.01]])
        solid(side,stone,...span(a,b),foot+.019,top+.071,-1.15,-.028);
      for (const [i,[a,b]] of [[4.78,7.55],[8.33,10.11],[11.03,12.81],[13.74,15.52]].entries())
        stack(side,...span(a,b),3,35,s*(25+i),-.101);
      solid(side,stone,...span(.074,17.9),foot+.005,base+.024,-1.227,-.044);
      solid(side,glass,...span(.015,3.718),.231,base-.009,-.169,-.006);
      solid(side,stone,...span(.02,17.96),top-.032,top+.306,-1.209,.012);

      // Northern elevation. Each lift core has two pairs of full-height
      // dark reveals flanked by bronze-coloured service screens.
      solid(city,stone,...span(8.174,27.83),foot+.012,top-.008,-2.66,-.681);
      solid(city,pier,...span(13.85,22.17),foot+.027,top+4.19,-6.714,.02);
      for (const a of [15.24,16.07,19.95,20.78]) {
        solid(city,black,...span(a-.152,a+.152),.24,top+4.197,-.11,.062);
        solid(city,metal,...span(a-.029,a+.029),.26,top+4.223,.014,.079);
      }
      for (const a of [8.11,24.15]) {
        solid(city,slats,...span(a,a+3.77),foot+.033,top+.046,-2.771,-.312);
        solid(city,metal,...span(a+1.84,a+1.916),-.003,top+.102,-.518,-.301);
      }
      for (const [i,[a,b]] of [[.52,2.18],[3.28,5.21],[5.98,8.11],[11.88,13.85],[22.17,24.15],[27.92,30.28]].entries())
        stack(city,...span(a,b),3,i < 3 ? 33 : 35,s*(33+i),i < 3 || i===5 ? -1.797 : -.372);
      for (const [a,b] of [[2.18,3.28],[5.21,5.98],[30.28,33.93]])
        solid(city,stone,...span(a,b),foot+.024,b>30 ? top-.047 : notch+.16,-3.26,-1.427);
      solid(city,stone,...span(.523,33.94),foot+.029,base+.021,-2.825,-1.514);
      solid(city,slats,...span(14.23,21.77),top+.25,top+3.79,-6.99,-6.628);
      solid(city,stone,...span(13.74,22.28),top+4.126,top+4.44,-6.81,.109);
      solid(city,slats,...span(10.28,12.86),top+.081,top+1.96,-11.38,-7.39);
    }
    solid(city,stone,-.52,.52,foot+.026,notch+.135,-2.93,-1.49);
    // Slim aluminium framed bay in the recessed, shared centre stack.
    for (let n=3; n<=33; n++) {
      const y = floor(n);
      ledge(river,stone,-4.5,4.5,y,y+.427,-.424,.087);
      for (const s of pair) {
        skin(river,room(n,4*s,blue),...within(s,0,4.5),y+.427,y+pitch,-.036,20*s,n,4);
        for (const x of [1.038,2.907,3.608])
          skin(river,metal,...within(s,x-.041,x+.041),y+.427,y+pitch,-.017);
      }
    }
    solid(river,metal,-.057,.057,base-.117,notch+.016,-.211,.039);
    solid(river,stone,-4.586,4.586,notch-.036,notch+.465,-17.79,.212);
    solid(river,rail,-4.471,4.471,notch+.351,notch+1.365,-.49,-.37);

    // Double-height porte cochere with a suspended six-panel glazed
    // canopy, flat lintel and four bronze wall lanterns visible on Haiping.
    solid(river,stone,-33.824,33.824,foot+.007,base+.035,-2.217,-.624);
    for (const s of pair) {
      for (const [a,b] of [[5.29,9.73],[11.57,16.76],[18.23,24.31],[25.78,29.07],[30.71,33.94]]) {
        for (const y of [.259,3.976]) {
          skin(river,y>3 ? glass : warm,...within(s,a,b),y,y+2.663,-.551,s*a,0,4);
          for (let i=1; i<4; i++) {
            const x = s*(a+i*(b-a)/4);
            solid(river,black,x-.069,x+.069,y-.063,y+2.716,-.695,-.4);
          }
        }
        solid(river,slats,...within(s,a,b),2.855,4.034,-.709,-.316);
      }
      solid(river,stone,...within(s,9.671,11.536),foot+.008,base+.186,-1.152,.84);
      for (const x of [10.61,12.267]) {
        solid(river,black,...within(s,x-.276,x+.276),4.723,6.61,-.812,.986);
        solid(river,lamp,...within(s,x-.165,x+.165),4.851,6.485,.824,1.022);
      }
    }
    solid(river,black,-11.618,11.618,6.739,base+.283,-1.223,1.052);
    solid(river,stone,-33.913,33.913,6.72,base+.105,-1.539,.434);
    solid(river,warm,-5.14,5.14,.152,6.802,-.822,-.49);
    for (let j=-3; j<=3; j++) {
      const x = j*1.64;
      solid(river,metal,x-.063,x+.063,.091,6.868,-.583,-.384);
      solid(river,metal,x-.077,x+.077,4.178,4.381,-.736,4.217);
    }
    solid(river,rail,-4.945,4.945,4.222,4.315,-.596,4.155);
    for (let i=0; i<5; i++)
      solid(river,metal,-5.063,5.063,4.142,4.29,-.447+i*1.128,-.296+i*1.128);
    for (const x of [-4.876,-1.654,1.654,4.876])
      metal.strut(river(x,6.891,.943),river(x,4.311,4.061),.087);
    solid(river,stone,-12.352,12.352,foot+.003,.163,-.866,4.576);
    for (let i=0; i<3; i++)
      solid(river,pier,-12.44-i*.037,12.44+i*.037,foot+.021+i*.003,.044-i*.142,4.481+i*.332,4.919+i*.332);
    // The two raised lines are fixed to the granite screen on the landing.
    solid(river,black,-3.73,3.73,.116,1.987,3.25,3.815);
    solid(river,stone,-2.696,2.696,.136,2.023,3.724,3.879);
    for (const s of pair) for (let i=0; i<4; i++)
      solid(river,metal,...within(s,2.68,3.744),.368+i*.418,.411+i*.418,3.779,3.849);
    solid(river,metal,-1.359,1.359,.899,.936,3.864,3.913);
    const letters = { depth:.039, weight:0, spacing:.113, curveSegments:2 };
    wordmark(g,river,font,'ABOVE THE BUND',[0,1.227,3.865],2.778,.362,metal.material,letters);
    wordmark(g,river,font,'白金湾',[0,.588,3.865],1.758,.418,metal.material,letters);
    for (const m of [stone,pier,black,metal,slats,glass,blue,warm,rail,lamp]) m.flush();
    return group();
  },
};
