import { localFace, type Face } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { both, floor, level, pi, seq, storey, well, type Pubin } from './space-shanghai-pudong-pubin-kit';

const [[left,far],,[right,near]]=well;
const pitch=7.872;
const steps=22;
const fronts=[-.812,1.112];
const width=1.667;

function rail(k:Pubin,f:Face,a:number,b:number,h:number) {
  const {m,box,pane}=k;
  const n=Math.ceil((b-a)/1.507);
  for(const i of seq(n)){
    const u=a+(b-a)*i/n,v=a+(b-a)*(i+1)/n;
    pane(m.clear,f,u+.017,v-.017,h+.112,h+1.124,0);
    box(m.zinc,u,h+.608,.007,.054,1.042,.056,f);
    for(const y of [.231,1.016])box(m.zinc,u+.063,h+y,.015,.103,.047,.073,f);
  }
  box(m.zinc,b,h+.608,.007,.054,1.042,.056,f);
  box(m.zinc,(a+b)*.5,h+.073,0,b-a,.146,.102,f);
  m.zinc.strut(f(a,h+1.139),f(b,h+1.139),.085,8);
  // A continuous handrail returns on all sides of the void.
  box(m.wood,(a+b)*.5,h-.153,.009,b-a,.483,.137,f);
  box(m.gold,(a+b)*.5,h-.217,.083,b-a,.029,.019,f);
}

function deck(k:Pubin,i:number) {
  const {box,m}=k;
  const y=level(i);
  const z0=fronts[0]-.934, z1=fronts[1]+.934;
  // Level turnbacks connect the offset escalators to the upper balconies.
  for(const d of both) {
    const a=d===-1?left:right, b=4+pitch*.5*d;
    const w=Math.abs(a-b);
    box(m.white,(a+b)/2,y-.175,(z0+z1)/2,w+.046,.35,z1-z0);
    for(const z of [z0,z1])rail(k,localFace(0,z,0),Math.min(a,b),Math.max(a,b),y);
    // Across maps to +Z on this return, matching the slab opening.
    const end=localFace(a,0,pi/2);
    rail(k,end,far+.036,z0-.039,y);
    rail(k,end,z1+.039,near-.036,y);
    if(i===3) {
      // At the top only the two down-going flights meet the landings.
      const stop=localFace(b,0,pi/2);
      if(d===1)rail(k,stop,.154,z1-.041,y);
      else rail(k,stop,z0+.041,.146,y);
    }
  }
  for(const z of [near,far])rail(k,localFace(0,z,0),left,right,y);
  for (const x of [-5.242,13.361]) {
    const t=x<0?-1:1;
    box(m.wood,x,y-.547,near+.45,3.717,.522,.89);
    for(const z of [near+1.619,near+4.673,near+7.724])k.lamp(x+t*.078,y-.346,z,.101);
  }
  // Recessed lobby facing panels only. No invented clinical rooms beyond.
  const v=localFace(4,20.137,pi);
  for(const x of [-7.117,-3.542,0,3.542,7.117]){
    box(m.maple,x,y+1.93,.016,2.732,2.601,.107,v);
    k.pane(m.glass,v,x-1.204,x+1.204,y+.733,y+3.113,.079);
    box(m.light,x,y+1.933,.094,.089,2.386,.058,v);
    box(m.light,x,y+1.636,.095,2.414,.075,.055,v);
  }
}

function disc(m:Members,f:Face,u:number,v:number,d:number,rx:number,ry:number,angle=0,n=10) {
  const point=(i:number)=>{
    const a=i*2*pi/n;
    const x=rx*Math.cos(a), y=ry*Math.sin(a);
    return f(u+x*Math.cos(angle)-y*Math.sin(angle),v+y*Math.cos(angle)+x*Math.sin(angle),d);
  };
  for(const i of seq(n))m.triangle(f(u,v,d),point(i),point(i+1));
}

// The public photos show a separate grass, leaf and sky band. Use small
// vector inlays on the actual sloped apron instead of a photographic decal.
function motifs(k:Pubin,f:Face,i:number,rise:(x:number)=>number,z:number) {
  const {m}=k;
  for(const j of seq(11)) {
    const x=.389+j*.705;
    const y=rise(x)-.419,theta=-pi*.145;
    if(i===0) {
      for(const d of both)disc(j%3===0?m.lime:m.green,f,x+d*.109,y-.215-d*.063,z+.012,.22,.109,theta-.229*d,7);
      if(j===3){
        // A long-necked animal and a small two-colour kite.
        const s=.177;
        m.amber.quad(f(x-.084,y-.198,z+.028),f(x+.129,y-.292,z+.028),f(x+.101,y+.322,z+.028),f(x-.091,y+.311,z+.028));
        disc(m.amber,f,x-.109,y+.318,z+.039,.238,.137,-.106);
        disc(m.plum,f,x-.258,y+.291,z+.046,.135,.093);
        disc(m.shadow,f,x-.067,y+.357,z+.054,.028,.029);
        for(const sign of both)disc(m.shadow,f,x+.034+sign*.044,y+.444,z+.047,.016,.07,-.214*sign,6);
        for(const v of seq(3))disc(m.wood,f,x+.049*(v%2?1:-1),y+.157-.134*v,z+.044,.053,.037,0,6);
        const q=x-1.431,t=rise(q)-.264;
        m.amber.triangle(f(q-s,t,z+.031),f(q,t-s,z+.031),f(q,t+s,z+.031));
        m.flag.triangle(f(q,t-s,z+.031),f(q+s,t,z+.031),f(q,t+s,z+.031));
      }else if(j===8) {
        disc(m.white,f,x,y,z+.028,.204,.177);
        for(const d of both){
          disc(m.shadow,f,x+d*.125,y+.121,z+.031,.068,.07);
          disc(m.shadow,f,x+d*.075,y+.017,z+.038,.055,.039,d*.446,8);
        }
        disc(m.shadow,f,x,y-.049,z+.032,.032,.021);
      }
    } else if(i===1){
      for(const d of both) {
        disc(j%3?m.green:m.lime,f,x+.114*d,y+.096*d,z+.011,.176,.086,.901*d,7);
        disc(m.mint,f,x-.234*d,y+.167*d,z+.021,.157,.072,.809*d,7);
      }
      if(j%3===1) {
        disc(m.white,f,x+.156,y-.027,z+.039,.059,.037,.32,8);
        k.pane(m.white,f,x+.188,x+.211,y-.024,y+.139,z+.037);
        disc(m.white,f,x+.247,y+.121,z+.039,.069,.027,-.43,6);
      }
    } else if(j%3!==0) {
      for(const d of [-1,0,1]){
        const h=d===0?.163:.113;
        disc(m.white,f,x+.117*d,y+.006-h*.097,z+.013+d*.002,.145,h,theta,8);
      }
    } else if(j===3) {
      disc(m.amber,f,x,y,z+.029,.154,.154);
      for(const n of seq(9)){
        const a=2*pi*n/9;
        disc(m.amber,f,x+.227*Math.cos(a),y+.227*Math.sin(a),z+.029,.054,.014,a,5);
      }
    }else{
      disc(m.white,f,x,y,z+.018,.183,.071,.391);
      disc(m.white,f,x-.092,y+.064,z+.021,.122,.053,-.816);
    }
  }
}

function flight(k:Pubin,i:number,rear:boolean) {
  const {m,box}=k;
  const dir=rear?-1:1;
  const z=fronts[rear?0:1];
  const f=localFace(4-dir*pitch*.5,z,rear?pi:0);
  const y=level(i);
  const rise=(x:number)=>y+storey*(1-x/pitch);
  const dy=storey/steps,dx=pitch/steps;
  const r=width*.5;
  for (const j of seq(steps)) {
    const x=dx*j, top=rise(x)-dy;
    m.zinc.quad(f(x,top,r),f(x+dx,top,r),f(x+dx,top,-r),f(x,top,-r));
    m.grey.quad(f(x,top,-r),f(x,top,r),f(x,top+dy,r),f(x,top+dy,-r));
    m.amber.quad(f(x+.004,top+.002,r-.142),f(x+.031,top+.002,r-.142),f(x+.031,top+.002,-r+.142),f(x+.004,top+.002,-r+.142));
    for(const side of both){
      const d=(r-.196)*side;
      const a=d+side*.055;
      m.shadow.quad(f(x+.113,top+.002,a+.055),f(x+.198,top+.002,a+.055),f(x+.198,top+.002,a-.055),f(x+.113,top+.002,a-.055));
    }
  }
  // Underside, two stainless-steel stringers, full-height clear sides.
  m.grey.quad(f(0,rise(0)-.802,-r),f(pitch,y-.802,-r),f(pitch,y-.802,r),f(0,rise(0)-.802,r));
  for(const side of both){
    const d=r*side;
    const panel=rear?m.zinc:[m.lime,m.mint,m.pool][i];
    const seg=[[-.699,y+storey],[0,y+storey],[pitch,y],[pitch+.699,y]];
    for(const n of seq(3)) {
      const [a,ay]=seg[n],[b,by]=seg[n+1];
      const a1=side>0?a:b,b1=side>0?b:a,t=side>0?ay:by,u=side>0?by:ay;
      panel.quad(f(a1,t-.825,d),f(b1,u-.825,d),f(b1,u+.053,d),f(a1,t+.053,d));
      m.zinc.strut(f(a,ay-.826,d),f(b,by-.826,d),.049);
      m.zinc.strut(f(a,ay+.062,d),f(b,by+.062,d),.103,4,.113);
      m.clear.quad(f(a,ay+.074,d),f(b,by+.074,d),f(b,by+.99,d),f(a,ay+.99,d));
      m.shadow.strut(f(a,ay+1.031,d),f(b,by+1.031,d),.11,8);
    }
    for(const j of seq(8)) {
      const a=j*pitch/7;
      m.zinc.strut(f(a,rise(a)+.083,d),f(a,rise(a)+.982,d),.032);
    }
    for(const a of [-.699,pitch+.699]){
      const h=a<0?y+storey:y;
      const side=a<0?-1:1;
      m.shadow.chain(seq(7).map(t=>f(a+side*.471*Math.sin(t*pi/6),h+.556+.477*Math.cos(t*pi/6),d)),.114,6);
    }
  }
  for(const a of [0,pitch]){
    const b=a===0?a-.894:a+.894;
    box(m.zinc,(a+b)/2,rise(a)-.019,0,.887,.044,width-.193,f);
    box(m.amber,a===0?a-.044:a+.044,rise(a)+.005,0,.072,.008,width-.281,f);
  }
  if(!rear)motifs(k,f,i,rise,r);
}

function mural(k:Pubin) {
  const {m,box}=k;
  const face=localFace(4,-6.821,0);
  k.pane(m.green,face,-9.46,9.46,floor+.146,16.651,.024);
  for(const i of seq(12)) {
    const x=(i-5.5)*1.557;
    const y=10.498+3.227*Math.sin(i*4.167);
    box(m.wood,x,(floor+y)/2,.037,.217+(i%4)*.018,y-floor,.018,face);
    for(const j of seq(6)){
      const side=(j%2)*2-1, base=1.707+.946*j+.137*Math.sin(i);
      const bend=side*.48, u=x+side*.6;
      m.wood.triangle(face(x,base,.052),face(u,base+.75,.052),face(x,base+.25,.052));
      disc(j%3?m.leaf:m.lime,face,u,base+.714,.082+.004*j,.504,.241,bend,7);
      disc(j%3?m.lime:m.green,face,u-.315*side,base+.774,.103+.004*j,.323,.159,1.8*bend,7);
    }
    for(const j of seq(6)){
      const a=j*2.399;
      disc((i+j)%2?m.lime:m.leaf,face,x+.501*Math.sin(a),y+.744*Math.cos(a),.067+.003*j,
        .914,.386,a+.347,9);
    }
  }
  // Thin pale clouds and bands of foliage at the skylight end.
  for(const j of seq(9)){
    const x=-8.213+j*2.079;
    disc(m.leaf,face,x,15.713,.037,.876,.396,.35,8);
    disc(m.lime,face,x+.225,15.968,.052,.536,.272,-.445,8);
  }
  for(const j of seq(4)){
    const x=-6.834+j*3.463;
    for(const p of [-1,0,1])disc(m.white,face,x+.629*p,16.288-.073*p*p,.136-.003*p,.554,.166,.146*p,9);
  }
}

export function atrium(k:Pubin) {
  for(const i of [1,2,3])deck(k,i);
  for(const i of seq(3)){
    flight(k,i,false);
    flight(k,i,true);
  }
  mural(k);
}
