import type { Face } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { box, type Shiliupu } from './space-shanghai-bund-shiliupu-kit';
import { quay } from './space-shanghai-bund-shiliupu-plan';

// The two story walls flank the Shikumen. Five small harbour reliefs per
// side evoke successive periods in the terminal's history. These original
// silhouettes are geometry, not copies of the archival photographs.
function scene({m}:Shiliupu,f:Face,centre:number,period:number) {
  const p=(u:number,y:number,v=0)=>f(centre+u,y,1.091+v);
  const slat=(ink:Members,x:number,y:number,w:number,h:number,v=0)=>{
    const a=x-w/2,b=x+w/2;
    ink.quad(p(a,y,v),p(b,y,v),p(b,y+h,v),p(a,y+h,v));
  };
  const line=(x:number,y:number,u:number,h:number,width=.029)=>{
    const dx=x-u,dy=y-h,w=width/(2*Math.hypot(dx,dy));
    const a=dy*w,b=-dx*w;
    m.gauze.quad(p(x-a,y-b,.04),p(x+a,y+b,.04),p(u+a,h+b,.04),p(u-a,h-b,.04));
  };
  const horizon=1.336;
  for(let i=0;i<11;i++) {
    const x=(i-5)*.466;
    const h=.219+.109*((i*7+period*3)%4)+(period>2?.138*(i%3):0);
    slat(m.alloy,x,horizon,.426,h);
    if(period<3) m.alloy.triangle(p(x-.216,horizon+h),p(x+.216,horizon+h),p(x,horizon+h+.143));
    else {
      slat(m.alloy,x,horizon+h,.291,.083,.006);
      if(i%2===0) slat(m.alloy,x,horizon+h+.083,.031,.286,.005);
    }
    for(let row=0;row<2;row++) for(const s of [-1,1]) {
      slat(m.patina,x+s*.081,horizon+h*(row*.394+.122),.062,h*.227,.013);
    }
    slat(m.alloy,x-.039,horizon-.171-(i%3)*.131,.295,.043,.025);
    slat(m.frame,x+.037,horizon-.407-(i%3)*.092,.315,.029,.029);
  }
  slat(m.dark,0,horizon-.061,5.173,.061,.018);
  const l=period===0?-1.97:-.813;
  const r=period===0?-.042:2.263;
  m.patina.quad(p(l+.283,1.113,.059),p(r-.414,1.113,.059),p(r,1.434,.059),p(l,1.404,.059));
  if(period<=1) {
    for(const x of [l+.537,l+1.24]) {
      slat(m.patina,x,1.344,.039,1.24,.078);
      m.frame.triangle(p(x+.036,1.465,.067),p(x+.621,1.552,.067),p(x+.036,2.483,.067));
      line(x,2.528,x-.471,1.425,.024);
    }
  } else {
    slat(m.frame,.722,1.406,2.217,.261,.086);
    slat(m.frame,.746,1.696,1.736,.173,.078);
    for(let i=0;i<9;i++)slat(m.dark,-.247+i*.237,1.504,.149,.095,.105);
    for(const x of [.293,.699]) {
      slat(m.patina,x,1.869,.158,.372,.089);
      slat(m.letters,x,2.159,.171,.052,.099);
    }
    line(1.556,1.867,1.556,2.328,.031);line(1.556,2.328,2.124,1.43,.021);
  }
  if(period>2) {
    const x=-1.436;
    for(const s of [-1,1])line(x,2.253,x+s*.32,horizon);
    slat(m.frame,x,horizon,.093,1.542,.088);
    for(const [y,r] of [[1.977,.217],[2.526,.149]])for(let i=0;i<10;i++) {
      const edge=(j:number)=>p(x+r*Math.cos(j*Math.PI/5),y+r*Math.sin(j*Math.PI/5),.09);
      m.alloy.triangle(p(x,y,.09),edge(i),edge(i+1));
    }
  }
}

export function storyWalls(site:Shiliupu,f:Face) {
  const {m}=site;
  for(const sign of [-1,1]) {
    const start=sign===1?15.29:-45.29;
    box(m.alloy,f,start+15,quay+.148,.911,29.997,.298,.317,false);
    box(m.relief,f,start+15,1.796,.938,29.979,2.654,.265);
    box(m.frame,f,start+15,3.171,.918,30.083,.111,.354);
    for(let i=0;i<5;i++) {
      const a=start+i*6, x=a+3;
      scene(site,f,x,sign===1?i:4-i);
      for(const side of [-1,1]) {
        const b=x+side*2.772;
        box(m.frame,f,b,1.801,1.117,.065,2.653,.097);
        for(let j=0;j<6;j++) {
          const y=.536+j*.415,v=1.173;
          m.gauze.quad(f(b-.193,y,v),f(b-.17,y,v),f(b+.187,y+.372,v),f(b+.164,y+.372,v));
          m.gauze.quad(f(b+.17,y,v+.005),f(b+.193,y,v+.005),f(b-.164,y+.372,v+.005),f(b-.187,y+.372,v+.005));
        }
      }
      for(let j=0;j<54;j++) {
        const h=.529+j*.047;
        m.gauze.quad(f(x-2.697,h,1.216),f(x+2.697,h,1.216),f(x+2.697,h+.009,1.216),f(x-2.697,h+.009,1.216));
      }
      box(m.lamp,f,x,3.097,1.147,5.525,.028,.061);
      if(sign===-1 && i===4)continue; // base of the north sign tower
      box(m.stone,f,x,quay+.174,1.831,5.86,.351,1.064,false);
      box(m.hedge,f,x,quay+.421,1.857,5.653,.225,.881,false);
      box(m.blooms,f,x-.144,quay+.518,1.868,4.351,.102,.648,false);
      if(i%2===0) {
        for(let j=0;j<4;j++)box(m.teak,f,x,quay+.434,2.417+j*.098,3.823,.066,.087);
        for(const s of [-1,1])box(m.dark,f,x+s*1.391,quay+.212,2.524,.119,.393,.42,false);
      }
    }
  }
}
