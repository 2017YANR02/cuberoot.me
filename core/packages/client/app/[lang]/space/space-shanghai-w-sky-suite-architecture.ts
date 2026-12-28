import type { Point } from './space-shanghai-block';
import { arc, both, radial, rear, sector, soffit, upper, type Suite } from './space-shanghai-w-sky-suite-kit';

// Street side of the fan. A short, closed stretch of corridor is retained
// beyond the open pair of entry leaves. The lift is not simulated.
function vestibule(k: Suite) {
  const { m, bar, place, slab, view, span, coin, end } = k;
  const a = -.125, b = -.012, left = -.236, right = .102;
  const door = (b-a)*(rear+.07);
  const landing = sector(left,right,14.28,16.026,11);
  slab(m.sand,landing,-.122,.12);
  slab(m.plaster,landing,2.931,.19);
  slab(m.walnut,sector(left,right,14.28,14.406,10),-.004,2.947);
  for (const side of [left,right]) span(radial(side,14.28),radial(side,rear),w => {
    bar(m.gunmetal,0,1.481,0,w,2.97,.113);
  });
  for (const [start,stop] of [[-end,a],[b,end]]) {
    const n = Math.ceil((stop-start)*29);
    slab(m.walnut,sector(start,stop,rear,rear+.136,n),0,soffit);
    slab(m.nero,sector(start,stop,rear+.137,rear+.16,n),.012,.103);
    slab(m.gold,sector(start,stop,rear+.135,rear+.151,n),2.917,.024);
  }
  slab(m.walnut,sector(a,b,rear,rear+.136,4),2.534,soffit-2.534);
  slab(m.walnut,sector(-end,end,rear,rear+.139,29),upper,soffit);
  view((a+b)/2,rear+.068,() => {
    bar(m.gold,0,2.51,0,door+.092,.066,.219);
    bar(m.piano,0,2.46,0,door,.026,.22);
    for (const side of both) {
      const hinge = side*(door*.5-.044);
      bar(m.gold,hinge,1.237,.006,.07,2.477,.212);
      place(hinge,0,.061,-side*1.416,() => {
        const mid=-side*.413;
        bar(m.mauve,mid,1.234,0,.826,2.405,.069);
        for (const sign of both) {
          bar(m.gold,mid,1.202,sign*.038,.727,.016,.011);
          bar(m.gold,mid,2.332,sign*.038,.727,.016,.011);
          bar(m.gold,mid*1.844,1.154,sign*.065,.039,.412,.045);
          bar(m.piano,mid*1.796,1.078,sign*.074,.059,.118,.028);
          bar(m.gold,mid*1.65,1.012,sign*.115,.157,.029,.036);
        }
      });
    }
  });
  for (const a of [-.175,-.07,.055]) view(a,15.21,() => {
    coin(m.gold,0,2.918,0,.095,.023,10);
    coin(m.wick,0,2.901,0,.078,.011,10);
  });
}

// Slim doubled tracks and pleated, gathered drapes. The live glass in the
// tower remains the only pane on every segment, including at the mullions.
function windows(k: Suite) {
  const { m, bar, facade, span, place, strip, box } = k;
  const count = facade.length-1;
  for (const y of [0,upper]) {
    for (let i=0; i<count; ++i) span(facade[i],facade[i+1],w => {
      bar(m.piano,0,y+.087,.087,w,.168,.123);
      bar(m.gold,0,y+.182,.081,w,.019,.139);
      bar(m.piano,0,y+.921,.095,w+.018,.032,.048);
      bar(m.silver,0,y+.945,.096,w+.009,.019,.053);
      bar(m.plaster,0,y+soffit-.111,.524,w+.019,.23,1.009);
      bar(m.gold,0,y+soffit-.065,1.035,w,.081,.041);
      bar(m.wick,0,y+soffit-.023,1.066,w+.008,.031,.022);
      for (const z of [.24,.38]) bar(m.silver,0,y+soffit-.247,z,w,.026,.034);
      if (i>0) bar(m.piano,-w*.5,y+1.633,.052,.068,3.227,.095);
      if (i===0 || i===count-1 || i===4 && y===upper || i===8 && y===upper) {
        const side = i===count-1 || (i===4 && y>0) ? 1 : -1;
        const at = side*(w*.5-.34);
        place(at,y,.37,0,() => {
          for (const back of [false,true]) {
            const mat = back ? m.duvet : m.mink;
            strip(mat,44,(u,hi) => {
              const t=back ? 1-u : u;
              const hem=.027+.017*Math.sin(37*u);
              return [(t-.5)*(hi?.455:.538),hi?3.141:hem,
                (back?-.107:.071)+.068*Math.cos(42.8*t)+(hi?0:.019*Math.sin(31*t))];
            });
          }
          bar(m.gold,0,1.071,.071,.509,.044,.172);
        });
      }
      if (i===0 || i===count-1 || (y>0 && i<9)) return;
      bar(m.walnut,0,y+.169,.487,w-.064,.334,.543);
      bar(m.gold,0,y+.067,.771,w-.061,.053,.022);
      box(m.fuchsia,0,y+.411,.489,w-.049,.155,.661,.06);
      if ([1,5,8,13,14].includes(i)) {
        box(m.mauve,-.23,y+.662,.319,.552,.369,.268,.102,.183);
        box(m.pattern,.254,y+.717,.386,.496,.499,.214,.077,.194,.128);
      }
    });
  }
  for (const angle of [-.266,0,.266]) k.view(angle,24.08,() => {
    for (const y of [0,upper]) {
      bar(m.tin,0,y+soffit/2,0,.87,soffit,1.215);
      bar(m.nero,0,y+.068,0,.91,.132,1.252);
      bar(m.gold,0,y+.147,0,.899,.017,1.239);
      if (y===upper && angle<=0) continue;
      bar(m.gold,0,y+1.784,.64,.248,.34,.067);
      bar(m.piano,0,y+1.784,.718,.213,.286,.123);
      for (const sign of both) bar(m.wick,0,y+1.784+sign*.151,.699,.18,.021,.091);
      for (let i=-2; i<=2; ++i) bar(m.gold,i*.034,y+1.784,.785,.008,.25,.013);
    }
  });
}

export function enclosure(k: Suite) {
  const { m, floor, slab, span, bar, end, facade, spot, view } = k;
  slab(m.oak,floor,-.326,.326);
  k.mezzanine();
  slab(m.plaster,floor,upper+soffit,.252);
  for (const sign of both) {
    const corner = facade[sign<0 ? 0 : facade.length-1];
    const pair: [Point,Point] = [corner,radial(sign*end,rear)];
    if (sign<0) pair.reverse();
    span(...pair,w => {
      // Pull the straight return inside the two oblique end panes.
      const shift = sign*.022;
      for (const y of [0,upper]) {
        bar(sign>0?m.gunmetal:m.tin,shift,y+soffit*.5,.074,w-.044,soffit,.147);
        bar(m.nero,shift,y+.064,.164,w-.044,.115,.039);
        bar(m.gold,shift,y+.133,.161,w-.044,.014,.041);
        bar(m.gold,shift,y+soffit-.119,.151,w-.044,.028,.049);
        for (let u=-4.5; u<4.7; u+=.722) bar(m.silver,u,y+soffit-.05,.24,.073,.104,.156);
      }
    });
  }
  vestibule(k);
  windows(k);
  for (const y of [0,upper]) {
    for (const a of [-.428,-.316,-.202,-.095,.037,.168,.305,.428]) {
      view(a,23.84,()=>spot(0,0,y+soffit));
      if (y===upper || a<.09) {
        view(a,20.87,()=>spot(0,0,y+soffit));
        view(a,17.66,()=>spot(0,0,y+soffit));
      }
    }
    const front=arc(25.057,-end+.009,end-.009,24);
    for (let i=1; i<front.length; ++i) span(front[i-1],front[i],w => {
      bar(m.wick,0,y+soffit-.014,.004,w+.005,.023,.042);
    });
  }
}
