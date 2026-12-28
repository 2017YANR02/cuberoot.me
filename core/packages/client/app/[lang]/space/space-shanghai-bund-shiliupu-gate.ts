import type { Font } from 'three/addons/loaders/FontLoader.js';
import { wordmark, type Face, type Lot } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { box, type Shiliupu } from './space-shanghai-bund-shiliupu-kit';
import { frontage, quay } from './space-shanghai-bund-shiliupu-plan';

// Real gaps between sheared strips. The second diagonal sits just behind
// the first, like the expanded sheet on the metal Shikumen gateway.
function screen({gauze,veil}:Shiliupu['m'],f:Face,left:number,right:number,low:number,high:number,v:number,pitch=.184) {
  const w=right-left,h=high-low;
  const [a,b,c,d]=[f(left,low,v-.017),f(right,low,v-.017),f(right,high,v-.017),f(left,high,v-.017)];
  veil.triangle(a,b,c,0,0,w,-w,h+w,h-w);
  veil.triangle(a,c,d,0,0,h+w,h-w,h,h);
  for(const sign of [-1,1]) {
    const surface=v+sign*.0045;
    const p=(x:number,y:number)=>f(sign>0?left+x:right-x,low+y,surface);
    for(let u=pitch*.5;u<w+h-.018;u+=pitch) {
      const a=Math.max(0,u-h),b=Math.min(w,u);
      if(b-a<.018) continue;
      const d=.011;
      gauze.quad(p(a,u-a),p(b,u-b),p(b,u-b+d),p(a,u-a+d));
    }
  }
}

function portalSign({m,g}:Shiliupu,f:Face,font:Font) {
  // The shared typeface lacks the last character of the name. Fabricate
  // its strokes as channel letters instead of altering the city font.
  for(const [i,letter] of ['十','六'].entries())
    wordmark(g,f,font,letter,[(i-1)*4.76,8.37,3.782],1.76,1.49,m.lamp.material,
      {weight:0,depth:.22,curveSegments:3});
  const brush=(x:number,y:number,u:number,v:number,w=.108)=>{
    m.lamp.strut(f(4.76+x,8.37+y,3.911),f(4.76+u,8.37+v,3.911),.222,4,w);
    const d=Math.atan2(v-y,u-x);
    const dx=Math.sin(d)*w*.5,dy=-Math.cos(d)*w*.5;
    const end=(a:number,b:number,sign:number)=>{
      const p=(h:number,s:number)=>f(4.76+a+s*sign*dx,8.37+b+s*sign*dy,3.911+h);
      m.lamp.quad(p(-.111,-1),p(-.111,1),p(.111,1),p(.111,-1));
    };
    end(x,y,1);end(u,v,-1);
  };
  brush(-.491,.773,-.792,.285);
  for(const h of [.543,.207,-.106]) brush(-.661,h,-.253,h-.014);
  brush(-.514,.175,-.514,-.667);
  brush(-.542,-.682,-.237,-.481);
  brush(-.205,.518,.785,.518);
  brush(.303,.793,.303,-.761);
  brush(.517,.764,.693,.604,.088);
  brush(-.074,.235,-.074,-.754);brush(-.105,.247,.691,.247);
  brush(.659,.266,.659,-.719);brush(.676,-.699,.462,-.711);
  for(const h of [-.045,-.348])brush(-.088,h,.658,h);
  for(const u of [-4.76,0,4.76]) {
    box(m.frame,f,u,7.628,3.792,.104,.236,.182);
    box(m.frame,f,u,7.562,3.507,1.369,.096,.791);
  }
}

function arch({m}:Shiliupu,f:Face,x:number) {
  // Three segmental vaults, open to the pavement. There are two ribs in
  // depth and a chain of little transverse purlins in each arch.
  const rise=(t:number,r:number,v:number)=>
    f(x+(2.178+r)*Math.cos(t),3.725+(1.521+r)*Math.sin(t),v);
  const steps=18;
  // Light transverse trusses span the street and lobby arch rings.
  // The lining bends over the vault while each aisle remains open.
  for(let i=0;i<steps;i++) {
    const a=i*Math.PI/steps,b=(i+1)*Math.PI/steps;
    for(const t of [1.47,2.06,2.65]) {
      m.frame.strut(rise(a,.052,t),rise(b,.052,t),.047,4,.086);
      if(i%2===1) m.alloy.strut(rise(a,.04,t-.59),rise(b,.04,t),.021);
    }
    if(i%2===1) m.alloy.strut(rise(a,.04,2.65),rise(b,.04,3.267),.021);
    const u=i*.328;
    m.veil.quad(rise(a,.082,.864),rise(a,.082,3.264),rise(b,.082,3.264),
      rise(b,.082,.864),u,0,u+.328,2.4);
  }
  for(const [v,w] of [[3.267,4.067],[.325,.863]]) {
    for(let i=0;i<steps;i++) {
      const a=Math.PI*i/steps,b=Math.PI*(i+1)/steps;
      const A=rise(a,0,w),B=rise(b,0,w),C=rise(b,.183,w),D=rise(a,.183,w);
      m.frame.quad(A,D,C,B);
      m.frame.quad(rise(b,0,v),rise(b,.183,v),rise(a,.183,v),rise(a,0,v));
      m.frame.quad(rise(a,0,v),A,B,rise(b,0,v));
      m.alloy.quad(D,rise(a,.183,v),rise(b,.183,v),C);
      m.ice.strut(rise(a,.085,w+.023),rise(b,.085,w+.023),.037);
      if(i%2===0) {
        m.frame.strut(rise(a,.178,w),f(x+2.361*Math.cos(a),5.638,w),.053);
        m.frame.strut(A,rise(a,0,v),.055);
        if(w>2)m.frame.strut(rise(a,.116,v),rise(a,.116,.862),.055);
      }
      for(let j=0;j<3;j++) {
        const t=a+(b-a)*(j+.5)/3, h=3.725+1.704*Math.sin(t);
        const u=x+2.361*Math.cos(t);
        if(5.626-h>.001) m.gauze.quad(f(u,h,w-.078),f(u+.022,h,w-.078),
          f(u+.022,5.626,w-.078),f(u,5.626,w-.078));
      }
    }
  }
}

function pier({m}:Shiliupu,f:Face,u:number,side:boolean) {
  const w=side?1.21:.953,d=side?1.126:.858,z=side?3.709:3.647;
  const end=side?6.302:3.732;
  const front=z+d/2,back=z-d/2;
  box(m.stone,f,u,quay+.073,z,w+.251,.146,d+.26,false);
  for(const [y,offset,depth] of [[.404,.187,.104],[.519,.083,.069],[end-.126,.156,.092],[end,.267,.127]]) {
    box(m.frame,f,u,y,z,w+offset,depth,d+offset);
  }
  for(const v of [front,back]) {
    screen(m,f,u-w/2,u+w/2,.524,end-.139,v,.156);
    for(const h of [1.76,3.02,4.36,5.64]) if(h<end)
      m.alloy.strut(f(u-w/2,h,v),f(u+w/2,h,v),.032);
  }
  for (const sign of [-1,1]) {
    const x=u+sign*w/2;
    const flank:Face=(v,y,offset=0)=>f(x-offset,y,v);
    screen(m,flank,back,front,.524,end-.139,0,.156);
    for(const v of [front,back])
      box(m.frame,f,x,(end+.503)/2,v,.056,end-.503,.058);
    box(m.ice,f,x-sign*.112,(end+.544)/2,z,.055,end-.544,.064);
  }
  // A smaller rear bearing carries each springer. These columns sit
  // between the display and the two entry doors on the outer arch axes.
  box(m.frame,f,u,(end+quay)*.5,.554,.378,end-quay,.421,false);
  box(m.alloy,f,u,end-.01,.554,.858,.154,.653);
  box(m.ice,f,u,(end+quay)*.5,.785,.089,end-quay,.041,false);
}

function crown({m}:Shiliupu,f:Face,x:number,w:number,base:number,top:number,z:number) {
  const a=x-w/2,b=x+w/2;
  screen(m,f,a,b,base,top,z);
  const ribCount=Math.round(w/1.36);
  if(base>4) {
    m.veil.quad(f(a,base+.019,.326),f(a,base+.019,z),f(b,base+.019,z),
      f(b,base+.019,.326),0,0,w,z-.326);
  }
  for(let j=0;j<=ribCount;j++) {
    const u=a+w*j/ribCount;
    box(m.frame,f,u,(base+top)*.5,z,.062,top-base,.088);
    if(base>4) box(m.frame,f,u,base+.016,(z+.311)*.5,.052,.042,z-.31);
    box(m.alloy,f,u,top-.213,(z+.315)*.5,.052,.047,z-.315);
  }
  for(const u of [a,b]) {
    const flank:Face=(v,y,offset=0)=>f(u-offset,y,v);
    screen(m,flank,.315,z,base,top,0);
    box(m.frame,f,u,(base+top)*.5,.323,.101,top-base,.113);
  }
  const course=(y:number,extra:number,h:number,batch:Members)=>{
    for (const v of [.311,z+extra/2]) box(batch,f,x,y,v,w+extra,h,.103+extra*.36);
    for(const u of [a-extra*.5,b+extra*.5]) box(batch,f,u,y,(z+.311)*.5,.086,h,z-.41+extra*.67);
  };
  course(base-.071,.184,.126,m.frame);
  course(base+.072,.267,.079,m.alloy);
  course(base+.164,.081,.052,m.ice);
  course(top-.286,.134,.042,m.ice);
  course(top-.137,.219,.091,m.alloy);
  course(top,.418,.128,m.frame);
  for(const v of [z*.382,z*.692])
    box(m.ice,f,x,top-.472,v,w-.093,.043,.057);
}

function tower(site:Shiliupu,f:Face,font:Font) {
  const {m,g}=site;
  const x=-18.253,z=3.685,w=4.011;
  for(const u of [x-w/2,x+w/2])for(const v of [.468,z])
    box(m.frame,f,u,(12.521+quay)/2,v,.102,12.521-quay,.106,false);
  for(const [lo,hi] of [[quay+.08,4.725],[4.929,8.032],[8.23,12.54]])
    crown(site,f,x,w,lo,hi,z);
  for(let i=0;i<2;i++) {
    const d=i===0?1.557:1.083, h=12.628+i*.723;
    for(const u of [x-d,x+d]) for(const v of [2.06-d*.74,2.06+d*.74])
      m.frame.strut(f(u,h-.067,v),f(u,h+.794,v),.077);
    for(const v of [2.06-d*.74,2.06,2.06+d*.74])
      m.ice.strut(f(x-d,h+.731,v),f(x+d,h+.731,v),.064);
    for(const u of [x-d,x,x+d])
      m.ice.strut(f(u,h+.731,2.06-d*.74),f(u,h+.731,2.06+d*.74),.064);
  }
  // Roundel and wave of the pier operator; die-cut SHILIUPU and No. 1.
  const sweep=Array.from({length:23},(_,i)=>{
    const a=-.644+i*(Math.PI+1.288)/22;
    return f(x+.59*Math.cos(a),11.637+.493*Math.sin(a),3.788);
  });
  m.lamp.chain(sweep,.091);
  for(let i=0;i<2;i++)m.lamp.chain(Array.from({length:12},(_,j)=>
    f(x-.716+j*.13,11.324+.132*i+.099*Math.sin(j*.54),3.79)),.058);
  wordmark(g,f,font,'SHILIUPU',[x,10.716,3.736],2.863,.363,m.lamp.material,
    {depth:.089,weight:0,curveSegments:2});
  wordmark(g,f,font,'1',[x,9.484,3.74],1.271,1.568,m.lamp.material,{depth:.119,weight:0});
}

export function timeGate(site:Shiliupu,lots:Lot,font:Font) {
  const {m}=site;
  const plan=lots.get('way/515758765')!.points;
  const [a,b]=[plan[5],plan[4]];
  const f=frontage((a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(b[1]-a[1],b[0]-a[0]));
  for(const u of [-14.37,-8.16,-2.72,2.72,8.16,14.37])pier(site,f,u,Math.abs(u)>6);
  for(const u of [-5.44,0,5.44])arch(site,f,u);
  crown(site,f,0,15.406,5.693,7.465,4.015);
  for(const sign of [-1,1]) {
    const u=sign*11.295;
    crown(site,f,u,7.019,6.447,9.273,4.283);
    box(m.frame,f,u,6.283,.555,6.312,.116,.115);
    for(const s of [-1,1]) {
      const left=u+s*2.23;
      m.frame.strut(f(left,6.28,3.947),f(left,6.28,.514),.116);
      m.frame.chain(Array.from({length:10},(_,i)=>{
        const a=Math.PI*i/18;
        return f(left+s*.468*Math.cos(a),4.68+1.564*Math.sin(a),2.352+1.464*Math.cos(a));
      }),.079);
    }
    for(const j of [0,1,2]) {
      const w=4.751-j*.154;
      box(m.frame,f,u,6.302-j*.139,3.748,w,.125,.917);
      box(m.ice,f,u,6.242-j*.136,4.234,w-.065,.041,.059);
      for (const side of [-1,1]) {
        const x=u+side*(w/2-.073);
        box(m.frame,f,x,5.568+j*.128,4.188,.082,1.281-j*.285,.077);
        box(m.alloy,f,x+side*.061,4.928+j*.277,4.188,.186,.056,.079);
      }
    }
  }
  portalSign(site,f,font);
  tower(site,f,font);
  return f;
}
