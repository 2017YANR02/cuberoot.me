import type { Face } from './space-shanghai-block';
import { pi, shift, type Market } from './space-shanghai-bund-fabric-kit';
import type { Members } from './space-shanghai-tower-members';

// Each section gives the height, the two half axes and the displacement
// of its centre. Small changes of centre let the sleeves bend at the elbow.
type Section = [number,number,number,number?,number?];
function revolve(b:Members, f:Face, sections:Section[], sides=8, ends=true) {
  const ring = ([y,w,h,x=0,z=0]:Section,i:number) => {
    const a=i*2*pi/sides;
    return f(x+Math.sin(a)*w,y,z+Math.cos(a)*h);
  };
  for (let i=0;i<sides;i++) {
    for (let j=1;j<sections.length;j++) {
      b.quad(ring(sections[j-1],i),ring(sections[j-1],i+1),ring(sections[j],i+1),ring(sections[j],i));
    }
    if (!ends || i===0 || i===sides-1) continue;
    b.triangle(ring(sections[0],0),ring(sections[0],i+1),ring(sections[0],i));
    const last=sections[sections.length-1];
    b.triangle(ring(last,0),ring(last,i),ring(last,i+1));
  }
}

function pin(b:Members,f:Face,y:number,d:number,u=0,r=.013) {
  b.quad(f(u,y+r,d),f(u-r,y,d),f(u,y-r,d),f(u+r,y,d));
}

export function hat(k:Market,f:Face,u:number,y:number,d:number,cloth:Members) {
  const g=shift(f,u,d);
  revolve(cloth,g,[[y,.185,.159],[y+.022,.181,.161],[y+.032,.103,.11],[y+.131,.092,.106]],9);
  revolve(k.m.steel,g,[[y+.04,.105,.112],[y+.074,.103,.111]],9,false);
}

export function form(k:Market, f:Face, u:number, y:number, d:number, style:number, b:Members) {
  const p=shift(f,u,d), {m}=k;
  const dress=style===2, waistcoat=style===1;
  const trim = b===m.ivory || b===m.taupe ? m.ink : m.ivory;
  const lapel = b===m.navy || b===m.wine ? m.ink : b===m.ink ? m.navy : m.taupe;
  const hem=dress ? .273 : waistcoat ? .942 : .796;
  // Brass trouser stand, upholstered neck and a low splayed base.
  m.gold.strut(p(0,y+.032),p(0,y+hem+.012),.035,6);
  for(const a of [0,2*pi/3,4*pi/3]) m.steel.strut(p(0,y+.092),p(.19*Math.cos(a),y+.012,.19*Math.sin(a)),.037);
  revolve(m.taupe,p,[[y+1.602,.077,.083],[y+1.758,.058,.071]],6);
  const sections:Section[]=dress ?
    [[y+hem,.198,.136],[y+.61,.181,.117],[y+.94,.217,.166],[y+1.193,.163,.119],
      [y+1.431,.205,.172],[y+1.596,.203,.115],[y+1.662,.088,.092]] :
    [[y+hem,.247,.141],[y+1.141,.213,.124],[y+1.435,.247,.164],[y+1.592,.261,.131],[y+1.664,.086,.086]];
  revolve(b,p,sections);
  for (const side of [-1,1]) {
    if (dress) {
      revolve(b,p,[[y+1.327,.068,.096,side*.228,.012],[y+1.565,.089,.096,side*.18]],6);
    } else if (!waistcoat) {
      revolve(b,p,[[y+.886,.063,.062,side*.256,.099],[y+1.183,.074,.069,side*.263,-.008],
        [y+1.523,.088,.093,side*.224],[y+1.595,.059,.084,side*.205]],6);
      k.facePanel(trim,p,side*.252,y+.926,.149,.082,.021);
      pin(m.gold,p,y+.957,.151,side*.25,.009);
    }
  }
  if (dress) {
    // Mandarin collar with a diagonal piped seam and frog fastenings.
    revolve(b,p,[[y+1.632,.099,.094],[y+1.712,.084,.09]],8,false);
    const line=[[0,1.695,.093],[.016,1.609,.125],[.119,1.534,.133],[.164,1.442,.116],[.19,1.34,.056]];
    m.gold.chain(line.map(([x,h,z])=>p(x,y+h,z)),.012);
    for (const [x,h,z] of line.slice(1,4)) {
      m.gold.strut(p(x-.029,y+h+.006,z+.01),p(x+.027,y+h-.009,z+.001),.01);
      pin(m.ivory,p,y+h+.003,z+.017,x,.009);
    }
    for (let i=0;i<3;i++) pin(m.rose,p,y+.443+i*.076,.137,-.086+i*.023,.031-i*.006);
    return;
  }
  const a=p(0,y+1.176,.139), chest=p(0,y+1.426,.181), neck=p(0,y+1.672,.11);
  for (const side of [-1,1]) {
    const upper=p(side*.094,y+1.633,.107), lower=p(side*.067,y+1.437,.161);
    trim.quad(neck,upper,lower,chest);
    trim.triangle(chest,lower,a);
    const point=p(side*.147,y+1.529,.138);
    lapel.quad(upper,p(side*.173,y+1.565,.127),point,lower);
    lapel.quad(lower,p(side*.186,y+1.483,.122),p(side*.032,y+1.173,.14),a);
    m.ivory.triangle(neck,upper,p(side*.067,y+1.538,.154));
    if (!waistcoat) k.facePanel(lapel,p,side*.139,y+.997,.109,.128,.018);
  }
  const tie=b===m.wine ? m.navy : m.wine;
  tie.triangle(p(-.042,y+1.631,.137),p(.042,y+1.631,.137),p(0,y+1.566,.165));
  tie.quad(p(-.019,y+1.593,.159),p(.019,y+1.593,.159),p(.04,y+1.414,.189),p(-.04,y+1.414,.189));
  tie.triangle(p(-.04,y+1.414,.189),p(.04,y+1.414,.189),p(0,y+1.279,.176));
  m.ivory.triangle(p(.123,y+1.419,.139),p(.169,y+1.472,.123),p(.201,y+1.423,.099));
  m.steel.strut(p(.107,y+1.414,.14),p(.209,y+1.434,.088),.014);
  for (let j=0;j<3;j++) pin(m.gold,p,y+1.178-j*.071,.148,.011);
}

export function garments(k:Market,f:Face,u:number,y:number,d:number,width:number,seed:number,count=5,detail=false) {
  const {m,cloth,across}=k;
  const pitch=width/count;
  across(m.steel,f,u-width/2,u+width/2,y+1.92,d,.033);
  for(let j=0;j<count;j++) {
    const x=u+(j+.5-count*.5)*pitch;
    const b=cloth[(seed+3*j)%cloth.length],p=shift(f,x,d+.087*(j%2));
    const w=Math.min(.309,pitch*.547), hem=y+.58+.064*((j+seed)%4);
    const shade=(j+seed)%3 ? m.ink : m.taupe;
    const l=p(-w,y+1.624),r=p(w,y+1.624);
    // Different falls and colours for overcoats, shirts and cropped jackets.
    b.quad(l,p(-w*.91,hem,.055),p(w*.91,hem,.055),r);
    b.quad(p(-w*.4,y+1.78),l,r,p(w*.4,y+1.78));
    shade.quad(r,p(w*.91,hem,.055),p(w*.84,hem,-.146),p(w*.92,y+1.593,-.126));
    m.ivory.triangle(p(-w*.383,y+1.78,.011),p(0,y+1.329,.051),p(w*.383,y+1.78,.011));
    shade.triangle(p(-w*.702,y+1.666,.014),p(.012,y+1.243,.057),p(-.009,y+1.471,.057));
    if(detail) {
      m.silver.strut(f(x,y+1.922,d),p(0,y+1.774),.014);
      m.wood.strut(p(-w*.768,y+1.688,.005),p(0,y+1.79),.021);
      m.wood.strut(p(w*.768,y+1.688,.005),p(0,y+1.79),.021);
    } else m.gold.triangle(p(-.018,y+1.78),p(.012,y+1.78),f(x,y+1.935,d));
  }
}

export function bolts(k:Market,f:Face,u:number,y:number,d:number,n:number,seed:number) {
  const {m,cloth,box}=k;
  box(m.wood,f,u,y+.122,d,n*.159+.059,.244,.334);
  for(let j=0;j<n;j++) {
    const p=shift(f,u+(j+.5-n/2)*.159,d+.031*(j%2));
    const h=y+1.36+.121*((j+seed)%4);
    const b=cloth[(seed+3*j)%cloth.length];
    revolve(b,p,[[y+.231,.074,.074],[h,.074,.074]],7);
    revolve(m.taupe,p,[[h-.004,.033,.033],[h+.03,.033,.033]],5);
    k.facePanel(m.box,p,0,h-.179,.078,.085,.057);
    if ((j+seed)%3===1) {
      const trim=b===m.ivory ? m.wine : m.ivory;
      const r=.077;
      for(let n=0;n<4;n++) {
        const v=y+.369+.213*n, a=.023*Math.cos(n*pi),z=.077;
        for(let i=0;i<5;i++) {
          const leaf=(s:number,h:number)=>p(a+h*Math.sin(s*2*pi/5),v+h*Math.cos(s*2*pi/5),z);
          trim.quad(p(a,v,z),leaf(i-.483,.019),leaf(i,.038),leaf(i+.483,.019));
        }
        k.facePanel(m.gold,p,a,v,r+.002,.012,.012);
      }
    }
  }
}

export function swatches(k:Market,f:Face,u:number,y:number,d:number,seed:number,n=7) {
  const {cloth,box}=k;
  for (let j=0;j<n;j++) box(cloth[(seed+2*j)%cloth.length],f,u+.033*Math.sin(1.85*j),y+.018+.039*j,
    d+.012*Math.cos(j*2.17),.604-.031*(j%3),.038,.409);
}
