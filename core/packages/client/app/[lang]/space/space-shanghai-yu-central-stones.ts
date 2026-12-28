import { ShapeUtils, Vector2 } from 'three';
import { frame, type Finish, type P, type V, type YFrame, type YuKit } from './space-shanghai-yu-kit';
import { rock, shrub } from './space-shanghai-yu-flora';

// Elevation survey from the study side. Use the same measuring grid for
// all three peaks so the slits, the projecting shelves and the two saddles
// stay in register. 246 divisions correspond to the main stone's 3 m.
const crown:P[] = [
  [316,270],[308,261],[305,248],[302,243],[304,237],[298,226],[299,206],[292,208],
  [288,201],[280,202],[274,197],[277,185],[272,179],[274,169],[271,163],[274,152],
  [278,144],[277,133],[281,126],[278,118],[283,113],[279,105],[287,103],[290,96],
  [288,87],[295,83],[298,74],[296,64],[304,60],[307,49],[298,43],[301,36],[309,29],
  [320,35],[330,33],[337,37],[342,30],[350,28],[358,23],[356,39],[362,48],
  [367,42],[370,45],[372,40],[376,51],[373,57],[381,56],[379,63],[388,65],[383,71],
  [378,74],[375,82],[380,88],[394,89],[397,93],[404,94],[401,103],[395,110],[399,119],
  [393,126],[397,136],[393,145],[399,153],[398,161],[402,166],[397,174],[389,181],
  [379,179],[375,185],[382,191],[379,196],[389,202],[392,211],[382,209],[383,218],
  [378,220],[384,227],[377,235],[371,238],[367,245],[372,246],[369,257],[371,265],
  [360,269],[351,266],[348,271],[338,269],[330,272],
];

// Positive depth marks daylight. Negative values cut blind pools reaching
// different depths in the stone. The last number skews the mouth sideways.
type Pocket = [x:number,y:number,rx:number,ry:number,depth:number,lean?:number];
const hollows:Pocket[] = [
  [315,46,5,4,-.36],[331,49,4,8,-.66,.38],[349,46,4,6,-.57,-.43],
  [315,67,6,10,-.94,-.11],[325,76,3,3,-.53],[343,64,5,6,-.44,.34],
  [354,61,5,4,.57,-.37],[360,70,2.4,3.9,.52],[368,65,4,6,-.71,.21],
  [303,82,3,3,-.52],[310,92,3.4,6.5,.74],[329,94,8.7,9.6,.91,-.16],
  [343,83,4,5,-.28],[356,86,7,7,-.59,.3],[369,96,7,4,-.33],
  [297,104,5,3,-.33],[320,105,3,5,-.36,.14],[346,104,7,3,-.81],
  [367,117,11,7,-.90,.54],[388,111,4,5,-.32],[305,120,6,8,-.82,-.13],
  [320,120,3,5,-.72],[328,130,5,7,-.59,.24],[341,128,4.4,7.8,-.83,.12],
  [291,130,5,7,-.74,.28],[354,137,7,5,-.81,-.26],[385,135,5,8,-.77,-.23],
  [284,148,3,5,-.58],[307,156,17,16,-.97,-.31],[329,148,2.6,4,-.61],
  [347,160,10,8,-.96,-.1],[365,147,6,6,-.81,-.21],[375,162,4,6,-.8],
  [390,166,4,4,-.66],[286,173,4.9,7,-.87,-.21],[320,180,10,6,-.74,-.24],
  [337,177,3.5,4,-.47],[349,179,7,6,-.72],[366,178,6,10,-.97,.12],
  [286,192,5,4,-.68],[300,189,3,5,-.47],[315,195,5,7,-.85,.4],
  [331,191,5,4,-.48],[346,195,4,4,-.77],[363,194,4,5,-.55,.1],
  [306,210,3.5,6,-.62,-.2],[323,206,5,5,-.69,.17],[335,202,2,3,-.55],
  [341,214,4,6,-.62],[358,212,8,6,-.71,-.23],[372,215,5,4,-.76],
  [326,225,11,3.4,-.41,.16],[365,228,10,6,-.94,-.21],[348,234,4,6,-.47,.33],
  [318,241,4,4,-.37],[333,246,7,8,-.55],[355,249,7,6,-.78,.56],
  [316,256,3,4,-.61],[345,259,4,5,-.56],
];

function peak(k:YuKit,f:YFrame,outline:P[],pockets:Pocket[],cx:number,breadth:number) {
  const scale=3/246;
  const world=([x,y,z]:V):V=>f((x-338)*scale,1.535+(270-y)*scale,z);
  const holes=pockets.map(([x,y,rx,ry,,lean=0],i) => {
    const count=rx*ry>65?13:8;
    return Array.from({length:count},(_,j):P=>{
      const a=2*Math.PI*j/count+.33*i, r=.886+.096*Math.sin(j*7+i)+.081*Math.cos(j*4-i);
      return [x+rx*r*(Math.cos(a)+lean*Math.sin(a)),y+ry*r*Math.sin(a)];
    });
  });
  const flat=(ring:P[])=>ring.map(([x,y])=>new Vector2(x,y));
  const faces=ShapeUtils.triangulateShape(flat(outline),holes.map(flat));
  const boundary=outline.concat(...holes);
  const lip=(x:number,y:number,s:number,edge:boolean):V=>{
    const kink=.032*Math.sin(.15*y)+.021*Math.sin((x+y)*.17);
    const slope=Math.min(1,Math.abs((x-cx)/breadth));
    const depth=(edge?.207:.337)*(1-.42*slope**2)+.049*Math.sin(.24*x+s*y*.124)+.023*Math.sin(y*.69+s*.351*x);
    return [x,y,kink+s*Math.max(.081,depth)];
  };
  const side=(s:number)=>boundary.map(([x,y],j)=>lip(x,y,s,j<outline.length));
  const a=side(1), b=side(-1);
  for(const sheet of [a,b]) {
    for(const [i,j,l] of faces) {
      const p=sheet[i],q=sheet[j],r=sheet[l];
      const area=Math.abs((p[0]-r[0])*(q[1]-r[1])-(q[0]-r[0])*(p[1]-r[1]));
      if(area<61) {
        k.tri(area<9?'rockDark':'rock',world(p),world(q),world(r));
      } else {
        const x=(p[0]+q[0]+r[0])/3, y=(p[1]+q[1]+r[1])/3;
        const sample=lip(x,y,sheet===a?1:-1,false);
        sample[2]=.46*sample[2]+.18*(p[2]+q[2]+r[2]);
        const m=world(sample);
        k.tri('rock',world(p),world(q),m);
        k.tri((i+j)%6?'rock':'rockLight',world(q),world(r),m);
        k.tri((j+l)%9?'rock':'rockDark',world(r),world(p),m);
      }
    }
  }
  // Round the outside over a second, craggy silhouette. The side contour
  // is independent of the cavities and remains broken in profile.
  const rim=outline.map(([x,y],j):V=>[x+(x-cx)*.048+2.4*Math.sin(j*3.4),y+1.83*Math.sin(j),.047*Math.sin(j*.7)]);
  for(let i=0;i<outline.length;i++) {
    const j=(i+1)%outline.length;
    for(const sheet of [a,b]) k.quad((i%4)?'rock':'rockLight',world(sheet[i]),world(sheet[j]),world(rim[j]),world(rim[i]));
  }
  let start=outline.length;
  for(const [index,[x,y,,,depth]] of pockets.entries()) {
    const count=holes[index].length;
    const waist=depth>0?holes[index].map(([u,v],j):V=>[x+(u-x)*depth,y+(v-y)*depth,.018*Math.sin(j*3)]):[];
    for(const sheet of [a,b]) {
      const s=sheet===a?1:-1;
      const pool=lip(x,y,s,false);
      const inside=holes[index].map(([u,v],j):V=>{
        const t=.796+.091*Math.sin(j*7+index*.59);
        return [x+(u-x)*t,y+(v-y)*t,sheet[start+j][2]*(1-.38*Math.abs(depth))];
      });
      pool[2]*=1+depth;
      for(let i=0;i<count;i++) {
        const j=(i+1)%count, p=world(inside[i]), q=world(inside[j]);
        const upper=inside[i][1]<y;
        k.quad(upper?'rockDark':'rock',world(sheet[start+i]),world(sheet[start+j]),q,p);
        if(depth>0) k.quad('rockDark',p,q,world(waist[j]),world(waist[i]));
        else k.tri(upper && depth<-.65?'shadow':'rockDark',p,q,world(pool));
      }
    }
    start+=count;
  }
}

function screen(k:YuKit,f:YFrame) {
  // The side facing the stones is plain white. The opposite elevation
  // carries four separate tablets on a field of diagonal grey brick.
  k.panel('plaster',f,[0,1.55,0],[7.42,3.18,.36]);
  k.panel('granite',f,[0,1.64,.185],[7.34,2.35,.04]);
  const pitch=.35;
  for(let j=-4;j<=4;j++) for(let i=-9;i<=9;i++) {
    if((i+j)%2) continue;
    const x=i*pitch, y=1.64+j*pitch;
    const dx=.343, dy=.333, y0=Math.max(.56,y-dy), y1=Math.min(2.72,y+dy);
    if(y1<=y0) continue;
    const z=.208;
    const m:Finish=(i*7+j*3)%5===0 ? 'stone':'paving';
    for(const s of [-1,1]) {
      const v=Math.max(y0,Math.min(y1,y));
      const width=(h:number)=>s*dx*(1-Math.abs(h-y)/dy);
      const side = (a:number,b:number) => {
        if(b>a) k.quad(m,f(x,a,z),f(x+width(a),a,z),f(x+width(b),b,z),f(x,b,z));
      };
      side(y0,v); side(v,y1);
    }
  }
  for(const s of [-1,1]) k.panel('stone',f,[s*3.55,1.56,0],[.39,3.12,.48]);
  for(const [y,h,w,d] of [[.15,.35,7.57,.54],[.43,.21,7.51,.49],[2.8,.16,7.5,.5],[3,.24,7.64,.58]]) {
    k.panel('stone',f,[0,y,0],[w,h,d]);
    k.panel('granite',f,[0,y+.5*h,0],[w+.03,.036,d+.04]);
  }
  for(const [i,ch] of [...'寰中大快'].entries()) {
    const x=(1.5-i)*1.16;
    k.panel('granite',f,[x,1.64,.23],[.62,.64,.07]);
    k.panel('marble',f,[x,1.64,.265],[.54,.56,.046]);
    k.sign(f,ch,[x,1.64,.289],.34,.36,'granite',null);
  }
  k.panel('tileEdge',f,[0,3.45,0],[7.98,.18,.19]);
  for(const s of [-1,1]) {
    k.beam('tile',f(-3.94,3.24,s*.19),f(3.94,3.24,s*.19),.41,4,.23);
    for(let i=-19;i<=19;i++) k.beam('tileEdge',f(i*.2,3.42,0),f(i*.2,3.21,s*.46),.14,6);
    k.beam('tile',f(-3.95,3.17,s*.46),f(3.95,3.17,s*.46),.09);
  }
}

function stones(k:YuKit) {
  const f=frame(-1054.7,2752.02,Math.PI-.22);
  screen(k,frame(-1054.1,2754.82,-.22));
  // A low shelf of broken limestone stepping down to the channel.
  for(let i=-5;i<=5;i++) {
    const h=.86+.16*Math.cos(i*2), x=i*.68;
    rock(k,f(x,.29,.97+.27*Math.cos(i)),[.767,h,.81],308+i,i%3===0?1:0);
    rock(k,f(x,.605,.05),[.91,.71,.95],711+i,0);
    rock(k,f(x-.107,.5+.21*Math.cos(i*2),1.637),[.57,.46,.397],313+i,1);
    if(i%2===0) shrub(k,f(x,h,.97),.471,1.164,380+i);
  }
  rock(k,f(0,1.21,0),[.711,.293,.566],970,1);
  rock(k,f(0,1.437,0),[.89,.184,.579],998,0);
  peak(k,f,crown,hollows,338,64);
  // The eastern peak has a hooked nose. The lower, western one has
  // horizontal undercuts and an overhanging table-like head.
  peak(k,f,[
    [142,331],[135,318],[141,296],[137,280],[129,264],[109,261],[115,248],[117,224],
    [128,216],[143,216],[148,211],[157,208],[163,190],[169,181],[156,182],[151,195],
    [147,205],[132,205],[118,194],[119,174],[125,165],[129,149],[142,146],[151,131],
    [167,134],[182,143],[196,150],[201,177],[206,195],[219,213],[210,222],[211,232],
    [228,246],[225,256],[217,263],[220,290],[207,303],[202,321],[177,333],
  ],[[144,170,9,5,-.28],[183,175,7,13,-.21],[145,239,8,12,-.46],
    [185,240,22,5,-.84],[157,264,6,13,-.34],[194,283,9,7,-.32]],169,58);
  peak(k,f,[
    [503,328],[500,311],[490,296],[495,274],[486,256],[463,255],[460,241],[468,223],
    [477,217],[481,206],[493,199],[517,195],[532,180],[547,184],[542,194],[559,213],
    [571,217],[576,229],[595,238],[583,246],[581,257],[594,265],[584,272],[575,285],
    [587,298],[586,322],[562,334],
  ],[[520,203,10,4,-.31],[493,223,11,6,-.42,-.27],[516,238,13,12,-.89,.54],
    [546,229,12,3.5,-.51],[566,240,10,4,-.6],[550,254,24,5,-.82,-.63],[548,270,33,4,-.69],
    [517,286,12,6,-.83],[555,289,9,7,-.47],[541,301,10,4,-.66]],536,65);
  for(const s of [-1,1]) {
    shrub(k,f(1.31*s,1.08,.6),.48,.94,547+s);
    for(let i=0;i<7;i++) k.ball('pink',f(s*(1.1+.36*Math.sin(i*2)),1.42+.09*Math.cos(i),.94+.1*Math.cos(i*2)),[.054,.051,.053],5,3);
  }
  for(let i=0;i<31;i++) {
    const a=i*2.4, x=.61+.53*Math.sin(a), h=1.12+.14*Math.cos(a);
    k.line(i%3?'grass':'moss',[f(.52,1.01,1.16),f(x,h,1.46),f(x+.11*Math.cos(a),h-.21,1.912),f(x,h-.793+.28*Math.sin(2*a),2.031)],.038);
  }
  for(const [x,y,z,s] of [[-2.48,.72,1.927,.46],[-1.29,.746,1.726,.36],[1.429,.705,1.82,.57],[2.825,.636,1.707,.35]]) {
    shrub(k,f(x,y,z),s,s*1.97,127+x);
  }
}

function bridge(k:YuKit) {
  // Way 428186461. Work along the axis from the screen to the Inner Garden.
  const f=frame(-1050.45,2762.2,Math.atan2(6.2,1.9));
  const end=Math.hypot(6.2,1.9)/2, landing=.86, tread=(end-landing)/8, rise=.149;
  const bed=(x:number)=>1.037-Math.max(0,Math.abs(x)-landing)*rise/tread;
  const strip=(m:Finish,x:number,y:number,u:number,v:number,z:number,w:number,h:number)=>{
    const a=(s:number,t:number)=>f(x,y+t*h,z+s*w/2);
    const b=(s:number,t:number)=>f(u,v+t*h,z+s*w/2);
    for(const s of [-1,1]) k.quad(m,a(s,0),b(s,0),b(s,1),a(s,1));
    for(const t of [0,1]) k.quad(m,a(-1,t),b(-1,t),b(1,t),a(1,t));
    k.quad(m,a(-1,0),a(1,0),a(1,1),a(-1,1));
    k.quad(m,b(-1,0),b(1,0),b(1,1),b(-1,1));
  };
  const half=1.25;
  const arch=(i:number,z:number,r:number):V=>{
    const a=Math.PI*i/18;
    return f((1.18+r)*Math.cos(a),-.18+(1.015+r)*Math.sin(a),z);
  };
  // Visible intrados, radial arch stones and a slightly proud outer course.
  for(let i=0;i<18;i++) {
    const m=i%3?'stone':'paving';
    k.quad('granite',arch(i,-half,0),arch(i+1,-half,0),arch(i+1,half,0),arch(i,half,0));
    const top=(j:number,z:number)=>{
      const x=1.35*Math.cos(j*Math.PI/18);
      return f(x,bed(x),z);
    };
    for (const s of [-1,1]) {
      const z=half*s, edge=z+s*.033;
      k.quad('paving',arch(i,z,.17),arch(i+1,z,.17),top(i+1,z),top(i,z));
      k.quad(m,arch(i,edge,0),arch(i+1,edge,0),arch(i+1,edge,.17),arch(i,edge,.17));
      for(const r of [0,.17]) k.quad(m,arch(i,z,r),arch(i+1,z,r),arch(i+1,edge,r),arch(i,edge,r));
    }
  }
  k.panel('stone',f,[0,1.106,0],[2*landing,.172,2*half]);
  for(const s of [-1,1]) {
    for(let i=0;i<8;i++) {
      const x=landing+tread*i, y=(8-i)*rise;
      k.panel(i%3?'stone':'paving',f,[s*(x+tread/2),y-.157,0],[tread,.314,2*half-.079]);
      k.panel('marble',f,[s*(x+tread-.024),y-.025,0],[.058,.044,2.16]);
    }
    k.panel('granite',f,[s*2.16,-.405,0],[1.96,.46,2*half]);
    for(const side of [-1,1]) {
      const z=side*half;
      k.quad('paving',f(1.35*s,-.18,z),f(1.35*s,bed(1.35),z),f(end*s,bed(end),z),f(end*s,-.18,z));
      for(let i=0;i<4;i++) {
        const h=-.132+i*.239, reach=landing+(1.037-h)*tread/rise;
        if(reach>1.35) k.beam('granite',f(1.35*s,h,z),f(reach*s,h,z),.014);
      }
    }
    // Solid low stone parapets with a level centre and scalloped tails.
    const z=s*1.16;
    strip('stone',-landing,1.09,landing,1.09,z,.17,.54);
    for(const side of [-1,1]) {
      const cap=(x:number)=>bed(x)+.578;
      strip('paving',side*landing,1,side*end,bed(end)-.037,z,.268,.192);
      strip('stone',side*landing,1.127,side*2.81,bed(2.81)+.09,z,.171,.49);
      const tail = [[2.81,.69],[2.93,.66],[3.03,.55],[3.06,.4],[3.19,.33],[end,.15]];
      for(let t=1;t<tail.length;t++) {
        const [x,h]=tail[t-1], [u,y]=tail[t];
        strip('stone',side*x,h-.33,side*u,y-.33,z,.176,.33);
      }
      for(const x of [landing,1.85,2.81]) {
        const y=cap(x);
        k.panel('stone',f,[side*x,y-.15,z],[.218,.7,.224]);
        k.post('paving',f(side*x,y+.194,z),.116,.09,8,.141);
        k.post('stone',f(side*x,y+.275,z),.144,.108,8,.118);
        for(let p=0;p<7;p++) {
          const a=Math.PI*2*p/7;
          k.ball('stone',f(side*x+.115*Math.cos(a),y+.278,z+.115*Math.sin(a)),[.042,.075,.042],5,3);
        }
      }
    }
  }
}

export function jadeCourt(k:YuKit) {
  stones(k);
  bridge(k);
}
