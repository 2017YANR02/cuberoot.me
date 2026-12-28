import { box, column, deck, disk, frame, span, tau, wall, type Kit, type Station } from './space-shanghai-ocean-aquarium-kit';
import { boulder, fan, grouper, medusa, shoal } from './space-shanghai-ocean-aquarium-marine';
import type { Point } from './space-shanghai-block';

type Habitat = 'sturgeon'|'rainforest'|'lake'|'nile'|'mekong'|'seal'|'penguin'|'coral';

function penguin({m}:Kit,f:Station,x:number,y:number,v:number,scale:number,yaw:number) {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const p=(u:number,h:number,d:number)=>f(x+(u*c-d*s)*scale,y+h*scale,v+(u*s+d*c)*scale);
  const bands=[[.055,.083,.05],[.18,.157,.026],[.347,.146,.021],[.386,.139,.017],[.465,.096,-.008],
    [.495,.084,-.011],[.526,.085,-.021],[.579,.095,-.034],[.625,.082,-.034],[.648,.069,-.034]];
  const sample=([h,r,z]:number[],i:number)=>p(r*Math.cos(i*tau/10),h,z+r*.871*Math.sin(i*tau/10));
  for(let i=0;i<10;i++){
    for(let j=1;j<bands.length;j++){
      const a=bands[j-1],b=bands[j];
      const bib=j<5&&j!==3&&i>=6&&i<=8;
      const stripe=j===6&&i>=5||j===7&&(i===5||i===9)||j===8&&(i===5||i===9);
      const q=bib||stripe?m.pearl:m.belt;
      q.quad(sample(a,i),sample(a,i+1),sample(b,i+1),sample(b,i));
    }
    m.belt.triangle(sample(bands[9],i),sample(bands[9],i+1),p(0,.683,-.035));
  }
  for(const s of [-1,1]){
    m.navy.quad(p(.098*s,.472,.04),p(.184*s,.338,.082),p(.166*s,.176,.145),p(.125*s,.326,.024));
    m.rock.triangle(p(.051*s,.122,.033),p(.114*s,.002,-.097),p(.031*s,.002,-.114));
    m.warm.triangle(p(.065*s,.586,-.093),p(.051*s,.606,-.091),p(.044*s,.588,-.105));
    m.navy.triangle(p(0,.577,-.225),p(.044*s,.602,-.105),p(.046*s,.565,-.1));
  }
}
function seal({m}:Kit,f:Station,x:number,h:number,z:number,yaw:number) {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const p=(u:number,y:number,v:number)=>f(x+c*u-s*v,h+y,z+c*v+s*u);
  const skin=(u:number,y:number,r:number,j:number)=>p(u,y+r*Math.cos(j*tau/10),r*Math.sin(j*tau/10)*.862);
  const bands=[[-.752,-.132,.064],[-.41,-.109,.147],[-.065,-.046,.231],[.257,.035,.217],[.476,.106,.158],[.624,.149,.174],[.77,.145,.087]];
  for(let i=0;i<10;i++){
    for(let j=1;j<bands.length;j++){
      const [a,u,w]=bands[j-1],[b,v,t]=bands[j];
      (i>=4&&i<=6?m.silver:m.shark).quad(skin(a,u,w,i),skin(b,v,t,i),skin(b,v,t,i+1),skin(a,u,w,i+1));
      if(j>1&&j<5&&(i<4||i>6)){
        // Keep the spots on the faceted skin, including the tapered flanks.
        const point=(r:number,s:number)=>{
          const x=skin(a,u,w+.002,i),y=skin(b,v,t+.002,i),z=skin(b,v,t+.002,i+1);
          const c=(k:number)=>x[k]*(1-r-s)+y[k]*r+z[k]*s;
          return [c(0),c(1),c(2)] as ReturnType<Station>;
        };
        const d=.149+.112*Math.cos(3*i+7*j);
        m.rock.triangle(point(.21,d),point(.34,d+.127),point(.156,d+.293));
      }
    }
    m.rock.triangle(skin(.77,.145,.087,i),skin(.77,.145,.087,i+1),p(.826,.179,0));
    m.shark.triangle(skin(-.752,-.132,.064,i),skin(-.752,-.132,.064,i+1),p(-.809,-.153,0));
  }
  for(const s of [-1,1]){
    m.shark.quad(p(.236,.037,.154*s),p(.069,-.124,.318*s),p(-.136,-.2,.342*s),p(.053,-.075,.146*s));
    m.rock.triangle(p(-.697,-.104,.041*s),p(-.902,-.206,.203*s),p(-.977,-.19,0));
    m.navy.triangle(p(.69,.21,.129*s),p(.648,.237,.131*s),p(.643,.187,.137*s));
    for(let j=0;j<3;j++)m.silver.strut(p(.763,.137,.071*s),p(.893,.075+j*.034,.172*s),.006);
  }
}
function sturgeon({m}:Kit,f:Station,x:number,y:number,z:number) {
  const p=(u:number,h:number,d=0)=>f(x+u,y+h,z+d);
  const rings=[[-.81,.013,.049],[-.493,0,.102],[-.1,.017,.153],[.383,.016,.163],[.622,.004,.096],[.872,-.017,.051]];
  for(let i=0;i<8;i++){
    const skin=([u,v,r]:number[],j:number)=>p(u,v+r*Math.cos(j*tau/8),r*Math.sin(j*tau/8));
    for(let j=1;j<rings.length;j++){
      const a=rings[j-1],b=rings[j];
      (i>2&&i<5?m.silver:m.shark).quad(skin(a,i),skin(a,i+1),skin(b,i+1),skin(b,i));
    }
    m.shark.triangle(skin(rings[5],i),p(1.036,-.044),skin(rings[5],i+1));
  }
  m.shark.quad(p(-.699,.054),p(-1.128,.276),p(-.972,-.017),p(-.718,-.057));
  m.fin.triangle(p(-.791,-.025),p(-.956,-.112),p(-.908,.052));
  m.shark.triangle(p(-.268,.115),p(-.619,.311),p(-.572,.086));
  for(const s of [-1,1]){
    m.shark.triangle(p(.442,.01,.109*s),p(.089,-.131,.328*s),p(.142,-.088,.119*s));
    m.belt.triangle(p(.724,.041,.077*s),p(.685,.078,.089*s),p(.68,.022,.089*s));
    for(let j=0;j<3;j++)m.silver.strut(p(.804+j*.033,-.049,.033*s),p(.767+j*.03,-.16,.03*s),.009);
  }
  for(let j=0;j<13;j++){
    const u=-.63+.095*j;
    const d=.154-.186*u*u;
    m.silver.triangle(p(u,.025,-d),p(u+.037,.065,-d-.01),p(u+.079,.013,-d));
  }
}
function mangroves({m}:Kit,f:Station,x:number,y:number,z:number,n:number) {
  for(let i=0;i<n;i++){
    const root=f(x+i*.437,y,z+.098*Math.cos(4*i));
    for(const s of [-1,1]){
      const k=x+i*.437+s*.217;
      m.wood.chain([root,f(k,y-.692,z-.204),f(k+.126*s,y-1.073,z-.133),f(k+.439*s,y-1.54,z-.37)],.048+.011*i,5);
    }
  }
}

// The spotted seals swim over one side of a half tunnel. Roll the
// vertical panel into the soffit, leaving the other side of the aisle open.
function halfTunnel({m}:Kit,f:Station,len:number,h:number,ledge:number,top:number) {
  const spring=h+.927;
  const arc=(x:number,i:number,t=0)=>{
    const a=i*Math.PI/24;
    return f(x,spring+(1.218+t)*Math.sin(a),-1.822+(1.822+t)*Math.cos(a));
  };
  wall(m.glass,f,0,len,0,ledge,spring);
  for(let i=0;i<12;i++){
    m.glass.quad(arc(0,i),arc(0,i+1),arc(len,i+1),arc(len,i));
    for(const x of [0,len]){
      const cap=(j:number)=>f(x,top+.054,-1.822+1.822*Math.cos(j*Math.PI/24));
      m.water.quad(arc(x,i),cap(i),cap(i+1),arc(x,i+1));
    }
    for(let j=0;j<5;j++) {
      const x=j*len/4,w=j===0||j===4?.061:.016;
      m.steel.quad(arc(x-w,i,-.012),arc(x+w,i,-.012),arc(x+w,i+1,-.012),arc(x-w,i+1,-.012));
    }
  }
  deck(m.surf,f,0,len,-1.822,0,top+.054);
  wall(m.navy,f,0,len,-1.822,spring+1.218,top+.118);
  m.cyan.strut(f(0,spring+1.219,-1.85),f(len,spring+1.219,-1.85),.033);
  for(let i=0;i<24;i++) {
    const a=(i+.19)*len/25,v=-.61-.43*Math.cos(i*2.4),y=top+.026;
    m.cyan.triangle(f(a,y,v),f(a+.34,y,v+.125),f(a+.367,y,v+.093));
  }
}
export function tank(q:Kit,a:Point,b:Point,h:number,habitat:Habitat,d=1.53) {
  const {m}=q,{f,len}=span(a,b);
  const polar=habitat==='penguin',cold=habitat==='seal',sea=habitat==='coral';
  const ledge=h+(cold?.204:polar?.368:.507);
  const top=h+(h>8?2.663:2.273);
  const body=polar?m.pearl:cold?m.slate:habitat==='lake'?m.stone:m.navy;
  const colour=cold||polar?m.surf:sea||habitat==='lake'?m.water:habitat==='mekong'?m.grass:m.deep;
  if(cold)halfTunnel(q,f,len,h,ledge,top);
  else wall(m.glass,f,0,len,0,ledge,top);
  wall(body,f,0,len,0,h,ledge);
  wall(body,f,0,len,0,top,top+.115);
  wall(colour,f,0,len,d,h,top+.115);
  deck(body,f,0,len,0,d,h+.076);
  deck(colour,f,0,len,0,d,top+.054);
  for(const x of [0,len]){
    body.quad(f(x,h,0),f(x,top+.115,0),f(x,top+.115,d),f(x,h,d));
    m.steel.strut(f(x,h,-.034),f(x,top+.125,-.034),.099);
  }
  box(m.steel,f,len/2,ledge,0,len,.057,.232);
  box(m.navy,f,len/2,top,0,len,.118,.167);
  box(m.cyan,f,len/2,top-.074,.138,len-.22,.023,.053);
  if(!polar) {
    box(m.blue,f,len*.218,ledge+.047,-.149,.671,.131,.058);
    box(m.cyan,f,len*.191,ledge+.064,-.186,.302,.022,.014);
    box(m.warm,f,len*.191,ledge+.02,-.186,.22,.015,.014);
  }
  const n=Math.ceil(len/.575);
  for(let i=0;i<n;i++) {
    const t=len*(i+.45)/n;
    const size=.422+.115*Math.sin(4*i+len);
    boulder(q,f,t,ledge-.117,d-.358,size,i*3+len,i%3===0||sea);
    if(!polar&&!cold&&i%2===1)fan(q,f,t,ledge+.109,d-.658,.428+.146*Math.cos(i),i,!sea);
    if(sea&&i%2===0)fan(q,f,t,ledge+.109,d-.913,.26+.14*Math.cos(i),i);
    if(!polar&&!cold&&habitat!=='sturgeon') {
      for(let j=0;j<2;j++)shoal(q,f,t,ledge+.61+j*.478+.162*Math.sin(5*i+j),.45+.17*Math.sin(i),.245+.039*Math.cos(i),j?3.097:-.034,sea?'gold':i%3?'silver':'fin');
      if(i%3===1)grouper(q,f,t,ledge+.788+.349*Math.sin(i),.671,.4+.121*Math.sin(i),i%2?.218:2.82,sea?'rust':habitat==='lake'?'gold':'shark');
    }
  }
  if(habitat==='sturgeon')sturgeon(q,f,len*.45,ledge+.784,.576);
  if(habitat==='mekong'||habitat==='rainforest')mangroves(q,f,.4,top+.046,d-.431,Math.floor(len*.84));
  if(cold){
    seal(q,f,1.86,h+1.178,.951,.06);
    seal(q,f,len-2.194,h+1.912,.122,3.29);
  }
  if(polar){
    for(let j=0;j<8;j++){
      const t=(j+.5)*len/8;
      const y=h+1.038+.073*Math.sin(3.08*j);
      box(m.pearl,f,t,y-.307,1.225,len*.126,.608,1.376);
      if(j!==2&&j!==4)penguin(q,f,t,y,1.11+.198*Math.sin(j),.948+.07*Math.sin(j*3.77),1.04*Math.sin(j*4.143));
    }
    deck(m.surf,f,0,len,.025,.525,h+.533);
    wall(m.tread,f,0,len,d-.028,h+1.11,top);
    for(let j=0;j<16;j++){
      const u=len*(j+.13)/16;
      m.pearl.triangle(f(u,top,d-.092),f(u+.27,top-.368-.273*Math.cos(j),d-.051),f(u+.43,top,d-.091));
    }
  }
}
export function jellyCylinder(q:Kit,x:number,z:number,h:number,r:number,seed:number) {
  const {m}=q,f=frame(x,z);
  column(m.navy,f,0,0,h,h+.473,r+.075,20);
  column(m.belt,f,0,0,h,h+.071,r+.172,20,r+.138);
  column(m.deep,f,0,0,h+.071,h+.128,r+.138,20,r+.084);
  column(m.surf,f,0,0,h+.128,h+.153,r+.084,20,r+.076);
  disk(m.steel,f,0,h+.472,0,r+.075,20);
  column(m.glass,f,0,0,h+.474,h+2.154,r,20);
  column(seed%2===0?m.blue:m.deep,f,0,0,h+.474,h+2.189,r*.218,14);
  column(m.navy,f,0,0,h+2.15,h+2.403,r+.075,20);
  disk(m.steel,f,0,h+2.148,0,r+.075,20);
  disk(m.surf,f,0,h+2.146,0,r-.04,20);
  column(m.deep,f,0,0,h+2.336,h+2.45,r+.084,20,r+.172);
  for(const y of [h+.449,h+2.132])column(m.cyan,f,0,0,y,y+.035,r+.035,20);
  disk(m.water,f,0,h+.475,0,r,20);
  for(let i=0;i<11;i++) {
    const t=.733*i+seed*2.38;
    const size=.263+.061*Math.cos(seed-i);
    medusa(q,f,.604*r*Math.cos(t),h+.957+i*.1,.604*r*Math.sin(t),size,i,seed);
  }
}
export function koiPool(q:Kit){
  const {m}=q,f=frame(1.487,2.618);
  column(m.stone,f,0,0,8.54,9.161,2.408,30);
  column(m.glass,f,0,0,9.16,9.611,2.392,30);
  column(m.steel,f,0,0,9.6,9.651,2.422,30);
  disk(m.surf,f,0,8.733,0,2.393,30);
  disk(m.glass,f,0,9.485,0,2.391,30);
  for(let i=0;i<17;i++) {
    const t=i*tau/17, r=1.845+.142*Math.cos(i*.78);
    grouper(q,f,r*Math.cos(t),9.241+.087*Math.sin(i*1.436),r*Math.sin(t),.445+.108*Math.cos(i*2.287),t+1.31,i%4===0?'pearl':i%2?'gold':'rust');
  }
  for(let i=0;i<11;i++){
    const a=tau*i/11;
    boulder(q,f,Math.cos(a)*.827,8.974,.744*Math.sin(a),.682+.299*Math.cos(a*4),i+11,true);
    fan(q,f,Math.cos(a)*.837,9.291,.732*Math.sin(a),.72+.431*Math.sin(i),i,true);
  }
  boulder(q,f,0,9.43,0,1.079,34);
  for(let i=0;i<7;i++){
    const v=Math.sin(i*4.259);
    const a=f(-.463+i*.116,10.19+.083*v,.456);
    const b=f(-.63+i*.172,9.429,1.37+.176*v);
    m.cyan.strut(a,b,.049+.016*v);
    m.pearl.strut(b,f(-.51+i*.16,9.534,1.503+.177*v),.038);
  }
}
