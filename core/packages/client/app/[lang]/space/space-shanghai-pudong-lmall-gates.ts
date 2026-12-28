import { pi, signs, type Shop, type Frame } from './space-shanghai-pudong-lmall-kit';
import { gates } from './space-shanghai-pudong-lmall-skin';

function entrance(k: Shop,f: Frame,width: number,small: boolean) {
  const {m}=k;
  const gap=small?1.244:1.62;
  const doors=(v: number) => {
    f.sheet(m.clear,-width/2,width/2,3.48,5.157,v);
    for (const d of signs) {
      const u=d*(width/2+gap)*.5;
      const w=width/2-gap;
      f.sheet(m.clear,u-w/2,u+w/2,.055,3.48,v);
      const panes=small?1:3;
      for (let j=0;j<=panes;j++) {
        f.box(m.frame,d*(gap+j*w/panes),2.601,v,.078,5.16,.14);
      }
      f.box(m.brass,u,.105,v,w,.197,.145);
      // The bronze sliding leaves are parked behind the fixed sidelights.
      const leaf=d*gap*1.5;
      f.sheet(m.clear,leaf-gap/2,leaf+gap/2,.044,3.383,v-.135);
      f.box(m.bright,d*(gap+.078),1.716,v-.133,.056,3.38,.045);
      f.box(m.frame,leaf,3.387,v-.125,gap,.076,.083);
      f.box(m.frame,leaf,.076,v-.125,gap,.123,.083);
      f.box(m.brass,leaf,1.225,v-.125,gap,.066,.066);
    }
    f.box(m.frame,0,3.519,v,width,.148,.234);
    f.box(m.ink,0,3.591,v+.135,.35,.079,.097);
    f.box(m.ice,.062,3.594,v+.192,.049,.024,.016);
  };
  doors(0);
  doors(-2.878);
  for (const d of signs) {
    f.box(m.clear,d*width/2,2.548,-1.451,.039,5.066,2.872);
    f.box(m.brass,d*width/2,2.55,-1.42,.089,5.09,.126);
    f.box(m.dark,d*width/2,3.362,.114,.342,6.735,.673);
  }
  f.box(m.dark,0,5.62,-1.417,width,.974,2.935);
  f.box(m.frame,0,6.422,-.071,width,.64,.179);
  f.box(m.dark,0,.009,-1.444,width-.42,.018,2.765);
  for (const d of signs) f.box(m.lamp,d*width*.271,5.111,-1.511,.115,.049,2.421);
}

function forecourt(k: Shop,f: Frame,width: number,reach: number,small: boolean) {
  const {m}=k;
  const w=small?width+.28:width+6.28;
  f.box(m.paving,0,-.134,reach*.5,w,.268,reach);
  for (const d of signs) {
    f.box(m.dark,d*w*.406,.008,reach*.499,.23,.016,reach*.985);
    if (small) continue;
    for (let i=0;i<3;i++) {
      const x=d*(4.374+i*1.933), z=reach-.523;
      f.disk(m.frame,x,.343,z,.099,.68,8,.099,true);
      f.disk(m.bright,x,.688,z,.104,.096,8);
    }
  }
  f.box(m.frame,0,.006,reach-.115,w-.336,.012,.178);
  f.box(m.dark,0,.008,.354,width-.31,.016,.288);
  if (small) return;
  const sign=f.at(w*.333,0,reach*.527,-.189);
  sign.box(m.dark,0,.087,0,1.276,.171,.588);
  sign.box(m.brass,0,1.39,0,.978,2.492,.126);
  sign.sheet(m.ink,-.467,.467,.254,2.557,.067);
  sign.sheet(m.ice,-.402,.402,1.904,2.398,.073);
  for (let i=0;i<8;i++) {
    const h=.483+.16*i;
    sign.sheet(m.gold,-.381,-.295,h,h+.043,.071);
    sign.sheet(m.lamp,-.193,.143+.081*Math.sin(i),h,h+.036,.071);
  }
}

function marquee(k: Shop,f: Frame,width: number,reach: number,main: boolean) {
  const {m}=k, w=width+6.92;
  f.box(m.frame,0,5.87,reach/2-.14,w,1.253,reach+.384);
  f.box(m.dark,0,5.869,reach+.071,w+.085,1.347,.218);
  f.box(m.brass,0,6.525,reach/2,w+.123,.052,reach+.383);
  f.box(m.sky,0,5.209,reach/2,w-.318,.085,reach-.371);
  for (let i=-12;i<=12;i++) {
    const u=i*w/26;
    f.line(m.bright,[u,5.135,.274],[u,5.135,reach-.274],.242,4,.086);
    const b=i%3?m.lamp:m.gold;
    b.quad(f.p(u-.057,5.087,.294),f.p(u+.057,5.087,.294),
      f.p(u+.057,5.087,reach-.294),f.p(u-.057,5.087,reach-.294));
  }
  for (const d of signs) {
    f.box(m.dark,d*(w/2-.137),5.863,reach/2,.325,1.26,reach+.133);
    f.box(m.brass,d*(w/2-.329),5.134,reach/2,.109,.142,reach-.384);
  }
  f.text(m.gold,'L+MALL',main?-3.416:0,5.872,reach+.185,5.509,.748,.067);
  if (main) f.text(m.gold,'陆家嘴中心',3.393,5.884,reach+.184,5.635,.751,.065);
}

function fashionEntrance(k: Shop,f: Frame,width: number,reach: number) {
  const {m}=k,w=width+3.874;
  f.box(m.dark,0,5.892,reach*.463,w,1.387,reach*.958);
  f.box(m.brass,0,5.242,reach*.466,w+.088,.167,reach*.998);
  for (let i=-7;i<=7;i++) f.box(m.lamp,i*.976,5.125,reach*.468,.077,.067,reach*.812);
  f.text(m.gold,'Galeries Lafayette',0,5.957,reach*.944,11.123,.952,.064,.165);
  // A bronze portal with rounded shoulders and coloured reveals.
  const colours=[m.brass,m.rose,m.coral,m.azure,m.blue];
  const portal=(r: number,v: number) => {
    const x=width/2-r-.304;
    for (const d of signs) {
      f.box(m.brass,d*(x+r),1.854,v,.139,3.718,.18);
      for (let i=0;i<9;i++) {
        const p=(q: number): [number,number,number] =>
          [d*(x+r*Math.cos(q*pi/18)),3.688+r*Math.sin(q*pi/18),v];
        f.line(m.brass,p(i),p(i+1),.141,4,.176);
      }
    }
    f.box(m.brass,0,3.688+r,v,2*x,.141,.179);
  };
  portal(1.383,.52);
  portal(1.383,reach*.899);
  for (const d of signs) {
    for (let i=0;i<5;i++) {
      f.box(colours[i],d*(width/2-.35),1.826,.926+i*.976,.116,3.654,.916);
    }
  }
}

export function entrances(k: Shop) {
  for (const g of gates) {
    const f=k.faces[g.side].f.at(g.u,0,0);
    const small=g.kind==='south';
    entrance(k,f,g.width,small);
    forecourt(k,f,g.width,g.reach,small);
    if (g.kind==='fashion') fashionEntrance(k,f,g.width,g.reach);
    else if (!small) marquee(k,f,g.width,g.reach,g.kind==='main');
    else {
      f.box(k.m.frame,0,5.236,2.203,g.width+.18,.638,4.661);
      f.box(k.m.lamp,0,4.876,3.843,g.width-.3,.103,.162);
    }
  }
}
