import type { Studio } from './space-bund-regent-interiors-kit';
import { at, bay, ceiling, downlight, net, panel, radians } from './space-shanghai-jhotel-dining-plan';
import { diningTable } from './space-shanghai-jhotel-dining-tables';

// The public room opens to a single glazed dining bay. Its private table
// sits between the extant structural columns at 123.75 and 146.25 degrees.
export function privateBay(k: Studio) {
  const {m} = k;
  const a = 139.25, half = 6*radians;
  const inside = 18.092, outer = 22.292;
  const w = Math.tan(half)*outer, h = ceiling;
  bay(k,a,inside,()=>{
    const d=2*inside*Math.tan(half);
    panel(k, m.walnut, 0,h/2,0,d+.09,h,.142);
    // Flamed bronze bands over the gold glass backdrop. Offset every
    // contour so that the fluted relief remains legible in raking light.
    for (let i=0; i<14; i++) net(k, i%4===0 ? m.gold : i%4===1 ? m.terrazzo : m.bronze, 29, 1,(u,v)=>{
      const x=2*u-1, y=(i+v)/14;
      const wave = Math.sin(Math.PI*y)*(.311*Math.sin(4.245*x+1.68*y)+.146*Math.sin(9*x-4.271*y));
      return [-x*d*.497,.106+3.238*y+wave,-.109-.033*Math.cos(x*6+y*1.62)-.009*Math.sin(y*14*Math.PI)];
    });
    panel(k,m.gold,0,.085,-.081,d,.142,.076);
    panel(k,m.glow,0,3.36,-.107,d,.03,.063);
  });
  for (const side of [-1,1]) {
    const angle=a+side*6;
    const radialWall = (r0: number,r1: number,glass: boolean) => {
      const p=at(angle,r0/Math.cos(half)),q=at(angle,r1/Math.cos(half));
      k.span(p,q,width=>{
        if (glass) {
          k.pane(0,h/2,0,width,h);
          for (const y of [.06,h-.11]) panel(k,m.gold,0,y,0,width,.111,.054);
        } else panel(k,m.shell,0,h/2,0,width+.02,h,.087);
      });
    };
    radialWall(inside,19.47,false);
    radialWall(19.47,outer,true);
    bay(k,angle,19.576,()=>panel(k,m.bronze,0,h/2,0,.087,h,.083));
  }
  // The last leaf is slid left, leaving a full 1.16 m approach.
  bay(k,a,outer,()=>{
    const leaf=w/2;
    for (let i=0; i<3; i++) k.pane(-w+leaf*(i+.5), h/2, 0, leaf,h);
    k.pane(.492*leaf,h/2,.055,leaf,h-.016);
    for (const x of [-w, -leaf,0,leaf,w]) panel(k,m.bronze,x,h/2,.004,.024,h,.044);
    for (const y of [.038,h-.084]) panel(k,m.gold,-leaf/2,y,.003,3*leaf,.072,.051);
    panel(k,m.terrazzo,0,h-.071,0,w*2,.141,.099);
    panel(k,m.gold,.9*leaf,1.186,-.062,.035,.751,.03);
    for (const y of [.887,1.48]) panel(k,m.gold,.9*leaf,y,-.017,.036,.023,.124);
  });
  bay(k,a,20.12,()=>diningTable(k,'private',m.boucle,true));
  for (const a0 of [135.37,138.63,142.54]) downlight(k,a0,18.783);
  for (const r of [19.15,19.48,19.81,20.14,20.47,20.8,21.13]) bay(k,a,r,()=>{
    panel(k,m.bronze,0,3.487,0,2.823,.087,.067);
    panel(k,m.glow,0,3.439,0,2.802,.016,.051);
  });
}

// Open pass with a pair of warmers and the exposed preparation bench.
export function chefPass(k: Studio) {
  const {m}=k;
  const a = 152.885, half = 5.335*radians;
  const inside=18.09, outer=20.069;
  for (const side of [-1,1]) {
    const angle=a+side*5.335;
    k.span(at(angle,inside),at(angle,20.161),w=>{
      panel(k,m.walnut,0,ceiling/2,0,w,ceiling,.102);
      panel(k,m.gold,w/2,ceiling/2,0,.023,ceiling,.124);
    });
  }
  bay(k,a,inside,()=>{
    const w=2*inside*Math.tan(half);
    panel(k,m.smoke,0,ceiling/2,0,w,ceiling,.117);
    panel(k,m.walnut,0,.456,-.341,w,.905,.585);
    panel(k,m.shell,0,.931,-.346,w+.014,.062,.641);
    for (let j=-2;j<=2;j++) {
      panel(k,m.silver,.606*j,.866,-.647,.341,.014,.018);
      panel(k,m.bronze,.606*j,.49,-.639,.585,.591,.019);
    }
    for (const y of [1.568,1.956]) {
      panel(k,m.silver,0,y,-.205,w,.051,.348);
      panel(k,m.glow,0,y-.033,-.295,w-.056,.017,.028);
      for (let i=-4;i<=4;i++) k.disc(i%2 ? m.aqua : m.satin,.342*i,y+.095,-.236,.066,.141,.066,1.47,9);
    }
    panel(k,m.smoke,0,2.937,-.756,w+.111,1.19,1.418);
    panel(k,m.silver,0,2.392,-.808,w+.182,.16,1.495);
    for(let i=-10;i<=10;i++) panel(k,m.piano,i*.144,2.303,-.727,.071,.024,1.081);
    for (const x of [-1.04,.0,1.04]) {
      k.disc(m.piano,x,1.151,-.301,.117,.357,.108,1,9);
      k.disc(m.gold,x,1.359,-.301,.058,.062,.051,1,9);
    }
  });
  bay(k,a,outer,()=>{
    const w = 2*outer*Math.tan(half);
    panel(k,m.walnut,0,.506,0,w,1.009,.547);
    panel(k,m.shell,0,1.041,0,w+.025,.074,.627);
    panel(k,m.glow,0,.986,-.289,w-.012,.032,.036);
    panel(k,m.gold,0,.13,-.277,w-.016,.082,.031);
    for (let i=-15;i<=15;i++) panel(k,m.bronze,i*.113,.571,-.289,.046,.781,.032);
    for(const x of [-1.071,1.071]) {
      k.disc(m.piano,x,(ceiling+1.738)/2,.031,.015,ceiling-1.738,.015,1,6);
      k.disc(m.bronze,x,1.671,.031,.162,.194,.162,.28,13);
      k.disc(m.wick,x,1.571,.031,.156,.014,.156,.992,12);
      for (let i=0;i<5;i++) k.disc(m.satin,x,1.091+i*.023,.019,.105,.023,.105,1.308,11);
    }
    for(const x of [-.347,.381]) {
      k.disc(m.gold,x,1.184,0,.169,.219,.169,1.013,14);
      k.disc(m.silver,x,1.298,0,.179,.038,.179,.87,14);
      k.disc(m.bronze,x,1.343,0,.033,.056,.033,1.13,7);
      for(const side of [-1,1])panel(k,m.silver,x+side*.204,1.25,0,.084,.024,.079);
    }
  });
}
