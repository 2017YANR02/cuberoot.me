import type { Face } from './space-shanghai-block';
import { level, orient, pair, seq, terrace, type Hotel } from './space-shanghai-bund-hyatt-kit';
import { stair, type Wing } from './space-shanghai-bund-hyatt-towers';
import { chair, roundEnd } from './space-shanghai-bund-hyatt-room';

function climb(s: Hotel, f: Face) {
  const { g,m,box,face,over,quad }=s;
  const { x,w,start,end }=stair;
  const rise=terrace-level(28), run=end-start, n=20;
  const pitch=run/n, step=rise/n, z=(start+end)/2;
  // These treads are real support surfaces. The upper deck and its
  // underside are separately triangulated around the same opening.
  for(const i of seq(n)) {
    const h=(i+1)*step, v=start+pitch*i;
    over(f,x,h,v+pitch/2,w,pitch,m.wood);
    face(f,x,h-step,h,-w,v,m.bronze);
    face(f,x,h-.051,h-.017,-w,v-.012,m.glow);
    for(const side of pair) {
      const u=x+side*w/2;
      const a=f(u,h-step-.192,v),b=f(u,h-.192,v+pitch);
      const c=f(u,h,v+pitch),d=f(u,h,v);
      if(side===1) quad(m.bronze,d,c,b,a);
      else quad(m.bronze,a,b,c,d);
    }
  }
  quad(m.bronze,f(x-w/2,-.192,start),f(x+w/2,-.192,start),
    f(x+w/2,rise-.192,end),f(x-w/2,rise-.192,end));
  for (const side of pair) {
    const u=x+side*(w/2-.036);
    box(f,x+side*(w/2+.019),rise-.127,z,.044,.257,run+.044,m.bronze);
    box(f,x,rise-.126,z+side*(run/2+.015),w,.258,.037,m.bronze);
    const a=f(u,0,start), b=f(u,rise,end);
    quad(m.clear,a,b,f(u,rise+.942,end),f(u,.942,start));
    g.beam(f(u,.974,start),f(u,rise+.974,end),.062,m.gold);
    g.beam(f(u,-.072,start),f(u,rise-.072,end),.137,m.bronze);
    for (const i of seq(5)) {
      box(f,u,.469+rise*i/4,start+i*run/4,.063,1.021,.059,m.gold);
    }
    const guard=orient(f,x+side*(w/2+.096),z,side*Math.PI/2);
    face(guard,0,rise-.017,rise+1.09,run+.143,0,m.clear);
    box(guard,0,rise+1.104,0,run+.219,.067,.068,m.bronze);
    for (const k of seq(4)) box(guard,run*(k/3-.5),rise+.531,0,.055,1.149,.053,m.bronze);
  }
  face(f,x,rise-.04,rise+1.088,w+.169,start-.05,m.clear);
  box(f,x,rise+1.104,start-.05,w+.257,.071,.071,m.bronze);
}

function bottle(s: Hotel, f: Face, h: number, size: number, dark: boolean) {
  const {m,drum}=s;
  const glass=dark?m.bronze:m.leaf;
  drum(f,0,h+size/2,0,.048,size,glass,.048,8,true);
  drum(f,0,h+size+.033,0,.048,.066,glass,.018,8,true);
  drum(f,0,h+size+.117,0,.018,.102,m.gold,.018,8);
  drum(f,0,h+size*.506,0,.05,.081,dark ? m.ivory : m.crimson,.05,8,true);
}

function flute(s: Hotel, f: Face) {
  const {m,drum}=s;
  drum(f,0,.007,0,.048,.014,m.pale,.048,8);
  drum(f,0,.075,0,.006,.134,m.gold,.006,6,true);
  drum(f,0,.202,0,.026,.136,m.clear,.048,10,true);
  drum(f,0,.167,0,.023,.069,m.glow,.034,10);
}

function aperitif(s: Hotel, f: Face) {
  const { m,drum,box,oval }=s;
  drum(f,0,.361,0,.114,.722,m.gold,.05);
  drum(f,0,.732,0,.491,.057,m.wood,.491,20);
  for (const d of pair) flute(s,orient(f,d*.129,.119,0,.76));
  drum(f,0,.877,-.161,.115,.204,m.pale,.144);
  const bottle=orient(f,.013,-.159,.414);
  drum(bottle,0,1.036,0,.046,.163,m.leaf);
  drum(bottle,0,1.149,0,.047,.087,m.leaf,.018);
  drum(bottle,0,1.217,0,.018,.091,m.gold);
  box(f,0,1.257,-.162,.051,.041,.048,m.glow);
  oval(f,.186,.813,-.101,.064,.069,.063,m.crimson);
}

function club(s: Hotel, f: Face) {
  const { m,box,drum,mark }=s;
  const bar=orient(f,-3.369,-8.657,-Math.PI/2);
  box(bar,0,1.507,.136,7.51,3.174,.171,m.iron);
  box(bar,0,.566,1.461,6.945,1.097,.687,m.bronze);
  box(bar,0,1.122,1.48,7.083,.091,.88,m.marble);
  box(bar,0,1.032,1.811,6.88,.038,.059,m.glow);
  box(bar,0,.108,1.852,6.812,.143,.106,m.gold);
  for (const sign of pair) {
    const x=sign*2.287;
    box(bar,x,1.606,.24,2.287,2.677,.128,m.oak);
    for (const i of seq(3)) {
      const h=.933+i*.638;
      box(bar,x,h,.449,2.318,.079,.541,m.wood);
      box(bar,x,h+.058,.377,2.162,.047,.097,m.glow);
      for(const j of seq(6)) {
        const u=x+(j-2.5)*.348, height=.175+.073*Math.cos(j+i)**2;
        bottle(s,orient(bar,u,.543),h+.039,height,j%3===0);
        if(j%2) s.lamp(bar(u,h+.291,.726),.104);
      }
    }
  }
  mark(bar,'VUE',2.01,.233,1.594,.581,m.opal);
  for (const j of seq(5)) {
    const x=(j-2)*1.289;
    drum(bar,x,.374,2.451,.057,.719,m.gold,.043,8);
    drum(bar,x,.036,2.451,.247,.074,m.bronze);
    drum(bar,x,.747,2.451,.301,.136,m.rose,.288);
    drum(bar,x,2.687,1.416,.012,1.141,m.gold,.012,6);
    drum(bar,x,2.129,1.416,.197,.346,m.opal,.083,10);
    s.lamp(bar(x,1.979,1.434),.377);
    if(j%2===0) {
      for(const side of pair) flute(s,orient(bar,x+side*.114,1.606,0,1.168));
      box(bar,x,1.175,1.311,.358,.015,.246,m.linen);
    }
  }
  for(const sign of pair) {
    const place=orient(f,sign*2.437,1.663,sign*.653);
    aperitif(s,place);
    for (const d of pair) chair(s,orient(place,d*.943,0,d*Math.PI/2),m.rose);
  }
  for (const d of pair) {
    const c=orient(f,d*2.649,-1.826,d*Math.PI/2);
    box(c,0,.089,0,2.591,.181,1.024,m.wood);
    s.soft(c,0,.345,0,2.713,.564,1.105,.125,m.rose);
    s.soft(c,0,.754,-.469,2.759,.924,.273,.111,m.wood);
    drum(c,0,.353,1.244,.24,.71,m.bronze,.112);
    drum(c,0,.746,1.244,.483,.076,m.marble,.483,16);
  }
}

function roofBar(s: Hotel, f: Face) {
  const { m,drum,g }=s;
  const centre=orient(f,0,1.389);
  drum(centre,0,.071,0,1.183,.142,m.bronze,1.209,32);
  drum(centre,0,.117,0,1.219,.037,m.glow,1.219,32);
  drum(centre,0,.558,0,1.192,.849,m.onyx,1.404,32);
  drum(centre,0,.978,0,1.41,.043,m.gold,1.41,32);
  drum(centre,0,1.014,0,1.416,.051,m.marble,1.416,32);
  drum(centre,0,1.149,0,1.218,.22,m.onyx,1.201,32);
  drum(centre,0,1.303,0,1.188,.096,m.charcoal,1.188,32);
  for (const i of seq(16)) {
    const a=i*Math.PI/8;
    const service=orient(centre,1.209*Math.sin(a),1.209*Math.cos(a),-a);
    const edge=(k:number,r:number,h:number) => centre(r*Math.sin(k),h,r*Math.cos(k));
    drum(service,0,1.257,0,.023,.437,m.gold,.023,6);
    g.beam(edge(a,1.209,1.468),edge(a+Math.PI/8,1.209,1.468),.025,m.gold);
    g.beam(edge(a,1.576,.279),edge(a+Math.PI/8,1.576,.279),.034,m.gold);
    if(i%2) {
      bottle(s,orient(service,.174,.091),1.04,.189,i%3===1);
      g.beam(service(0,.233,.008),service(0,.279,.367),.026,m.bronze);
    } else {
      flute(s,orient(service,.193,.092,0,1.041));
      s.lamp(service(0,1.484,.537),.128);
    }
    if(i%4===0) {
      drum(service,.181,1.451,-.277,.128,.202,m.pale,.143,10);
      drum(service,.181,1.613,-.277,.061,.143,m.bronze,.027,8);
      drum(service,.181,1.721,-.277,.026,.106,m.gold,.026,8);
    }
  }
  for (const side of pair) {
    const seating=orient(f,side*3.438,.864,side*1.312);
    for (const d of pair) {
      chair(s,orient(seating,d*.928,0,d*.773),m.linen,true);
      const cushion=orient(seating,d*.928,0,d*.773);
      s.soft(cushion,0,.557,-.197,.416,.287,.113,.051,m.rose,.207);
      s.lamp(cushion(0,.918,.397),.187);
    }
    drum(seating,0,.287,.372,.171,.576,m.bronze,.089,10);
    drum(seating,0,.599,.372,.383,.079,m.marble,.383,16);
    drum(seating,0,.705,.282,.085,.139,m.onyx,.083);
    for(const d of pair) flute(s,orient(seating,d*.164,.463,0,.641));
    for(const k of [0,1]) {
      const x=side*(k ? 4.522 : 2.661), z=k ? 1.923 : 4.16;
      drum(f,x,.838,z,.034,1.669,m.gold,.034,8);
      drum(f,x,1.631,z,.228,.064,m.opal,.292);
      drum(f,x,1.708,z,.36,.115,m.bronze,.079);
    }
  }
}

export function vue(s: Hotel, w: Wing) {
  const f=roundEnd(s,w,28);
  climb(s,f);
  club(s,f);
  roofBar(s,orient(w.tip,0,0,0,terrace));
}
