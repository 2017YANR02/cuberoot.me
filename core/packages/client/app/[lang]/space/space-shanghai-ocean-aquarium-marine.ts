import { tau, type Kit, type Station, type Surface } from './space-shanghai-ocean-aquarium-kit';

const wobble=(k:number)=>Math.sin(k*27.9+2.13)*Math.cos(k*12.913-5.04);
type Colour='silver'|'gold'|'fin'|'shark'|'rust'|'pearl'|'surf'|'cyan'|'warm'|'blue';

// These frames are relative to the swim direction. Pointed noses, forked
// tails and tapered peduncles remain legible against the upper water.
function swim(f:Station,x:number,y:number,z:number,size:number,yaw:number,pitch=0):Station {
  const c=Math.cos(yaw),s=Math.sin(yaw),u=Math.cos(pitch),v=Math.sin(pitch);
  return (a,b,d=0)=>f(x+size*((a*u-b*v)*c-d*s),y+size*(b*u+a*v),z+size*((a*u-b*v)*s+d*c));
}
export function shoal({m}:Kit,f:Station,x:number,y:number,z:number,size:number,yaw:number,colour:Colour='silver',pitch=0) {
  const p=swim(f,x,y,z,size,yaw,pitch);
  const head=p(.52,0),tail=p(-.29,.016),a=p(.112,.152),b=p(.1,-.146);
  for(const sign of [-1,1]) {
    const side=p(.081,-.024,.079*sign);
    m[colour].triangle(head,a,side);m[colour].triangle(tail,side,a);
    m.silver.triangle(head,side,b);m.silver.triangle(b,side,tail);
  }
  m.fin.triangle(tail,p(-.516,.157),p(-.424,0));
  m[colour].triangle(tail,p(-.424,0),p(-.49,-.124));
}

function flank(back:Surface,belly:Surface,p:Station,bands:number[][],n:number) {
  const ray=([x,h,r,z,w]:number[],i:number)=>p(x,h+r*Math.cos(i*tau/n),z+w*Math.sin(i*tau/n));
  for(let j=1;j<bands.length;j++) {
    for(let i=0;i<n;i++){
      const a=bands[j-1],b=bands[j],q=Math.cos((i+.5)*tau/n)<-.35?belly:back;
      if(!a[2])q.triangle(ray(a,0),ray(b,i),ray(b,i+1));
      else if(!b[2])q.triangle(ray(a,i),ray(b,0),ray(a,i+1));
      else q.quad(ray(a,i),ray(b,i),ray(b,i+1),ray(a,i+1));
    }
  }
}

export function grouper({m}:Kit,f:Station,x:number,y:number,z:number,size:number,yaw:number,colour:Colour='gold',pitch=0) {
  const p=swim(f,x,y,z,size,yaw,pitch);
  const q=m[colour];
  flank(q,m.silver,p,[[.5,0,0,0,0],[.294,.021,.129,0,.081],[.054,.021,.19,0,.104],
    [-.178,.006,.126,.032,.066],[-.329,.02,.042,.065,.023]],6);
  q.quad(p(-.324,.056,.065),p(-.56,.165,.104),p(-.531,-.119,.101),p(-.324,-.019,.065));
  m.fin.triangle(p(.177,.157),p(-.17,.231,.031),p(-.281,.076,.06));
  for(const s of [-1,1]){
    const d=s*.078;
    m.navy.triangle(p(.341,.059,d),p(.282,.096,d),p(.287,.029,d));
    q.triangle(p(.201,.006,s*.081),p(-.123,-.097,s*.192),p(.145,-.069,s*.069));
  }
}

export function shark({m}:Kit,f:Station,x:number,y:number,z:number,size:number,yaw:number,pitch=0) {
  const p=swim(f,x,y,z,size,yaw,pitch);
  flank(m.shark,m.silver,p,[[.516,-.012,0,0,0],[.454,-.002,.04,0,.051],[.307,.007,.067,.003,.072],
    [.126,.012,.078,.012,.079],[-.071,.014,.061,.021,.059],[-.228,.005,.036,.05,.037],
    [-.361,.004,.022,.067,.018],[-.411,.015,.018,.082,.011]],10);
  m.shark.quad(p(-.362,.022,.069),p(-.557,.185,.132),p(-.51,.083,.112),p(-.427,-.015,.08));
  m.shark.triangle(p(-.379,-.012,.069),p(-.521,-.096,.09),p(-.431,.026,.085));
  m.shark.quad(p(.176,.078,.011),p(.041,.193,.018),p(.035,.131,.018),p(-.031,.069,.02));
  m.shark.triangle(p(-.168,.043,.043),p(-.264,.115,.061),p(-.289,.029,.063));
  for(const s of [-1,1]) {
    m.shark.quad(p(.27,.007,.076*s),p(.042,-.08,.253*s),p(.101,-.062,.145*s),p(.117,-.002,.066*s));
    m.shark.triangle(p(-.086,-.022,.053*s),p(-.185,-.059,.11*s),p(-.146,-.023,.046*s));
    const eye=s*.056;
    m.belt.quad(p(.459,.011,eye),p(.441,.025,eye),p(.426,.014,eye),p(.444,-.002,eye));
    m.pearl.triangle(p(.451,.014,s*.057),p(.447,.019,s*.057),p(.444,.013,s*.057));
    m.belt.triangle(p(.49,-.024,.027*s),p(.394,-.036,.051*s),p(.453,-.031,.048*s));
    for(let j=0;j<5;j++){
      const a=.342-j*.012,v=s*(.074+j*.0007)+.006;
      m.fin.triangle(p(a,.025,v),p(a-.013,-.022,v),p(a-.006,.022,v));
    }
  }
}

export function turtle({m}:Kit,f:Station,x:number,y:number,z:number,size:number,yaw:number,pitch:number) {
  const p=swim(f,x,y,z,size,yaw,pitch);
  const shell=(i:number,r:number,h:number)=>{
    const a=i*tau/16;
    return p(.376*r*Math.cos(a),h,.301*r*Math.sin(a)*(1+.219*Math.cos(a)));
  };
  for(let i=0;i<16;i++){
    const e=shell(i,1,0),g=shell(i+1,1,0);
    const a=shell(i,.754,.101),b=shell(i+1,.754,.101);
    const c=shell(i,.416,.136),d=shell(i+1,.416,.136);
    (i%4===2?m.stone:m.grass).quad(e,g,b,a);
    (i%4===3?m.grass:m.rock).quad(a,b,d,c);
    m.grass.triangle(c,d,p(.021,.155,0));
    m.warm.triangle(e,g,p(-.025,-.081,0));
  }
  flank(m.grass,m.warm,p,[[.225,.007,.05,0,.07],[.401,.041,.06,0,.056],
    [.464,.071,.073,0,.071],[.542,.072,.053,0,.049],[.581,.046,0,0,0]],8);
  for(const s of [-1,1]){
    const fin=(u:number,h:number,d:number)=>p(u,h,s*d);
    m.belt.triangle(fin(.532,.092,.057),fin(.488,.114,.061),fin(.493,.073,.068));
    const a=fin(.294,.016,.148),b=fin(.322,.025,.351),c=fin(.176,-.028,.566),d=fin(-.057,-.106,.605);
    const e=fin(.109,-.042,.464),g=fin(.161,-.026,.351);
    m.grass.quad(a,b,g,fin(.092,-.033,.202));
    m.shark.quad(b,c,e,g);
    m.grass.triangle(c,d,e);
    m.grass.quad(fin(-.196,-.026,.115),fin(-.264,-.04,.282),fin(-.443,-.071,.269),fin(-.311,-.025,.126));
    for(let i=0;i<3;i++) {
      const q=i*.042;
      m.stone.triangle(fin(.21+q,.008,.333-q),fin(.194+q,.013,.309-q),fin(.222+q,.012,.306-q));
    }
  }
}

export function ray({m}:Kit,f:Station,x:number,y:number,z:number,size:number,yaw:number,phase=0) {
  const p=swim(f,x,y,z,size,yaw,.024);
  flank(m.shark,m.silver,p,[[.275,-.007,0,0,0],[.2,.015,.051,0,.079],
    [.056,.017,.066,0,.091],[-.128,0,.029,0,.052],[-.22,.002,0,0,0]],6);
  for(const sign of [-1,1]){
    function wing(t:number,k:number) {
      const lift=.155*Math.sin(phase+.8*k*(1-t))*t*t;
      return p(.206-.3*t-k*.378*(1-t*t),lift+(.039*Math.cos(k*Math.PI)-.027)*(1-t),sign*(.026+.502*t));
    }
    for(let j=0;j<4;j++)for(let i=0;i<3;i++) {
      const t=j*.25,u=(j+1)*.25,a=i/3,b=(i+1)/3;
      if(j===3)m.silver.triangle(wing(t,a),wing(1,a),wing(t,b));
      else (i===0?m.shark:m.silver).quad(wing(t,a),wing(u,a),wing(u,b),wing(t,b));
    }
    m.navy.triangle(p(.208,.054,.056*sign),p(.153,.071,.075*sign),p(.159,.044,.082*sign));
  }
  m.fin.chain([p(-.177,.004),p(-.47,.016,.015),p(-.75,-.04,.031)],.009*size);
}

// A ring of basalt with uneven shoulders. Individual pieces have no
// hidden bottom fan, so overlapping reef formations stay inexpensive.
export function boulder({m}:Kit,f:Station,x:number,y:number,z:number,size:number,seed:number,limestone=false) {
  const crown=f(x+.13*size,y+size*(.96+.16*wobble(seed)),z-.105*size);
  const rim=(i:number,r:number,h:number)=>{
    const angle=tau*(i%6)/6+.117*seed;
    const w=size*(1+.326*wobble(seed+i%6+3));
    return f(x+r*w*Math.cos(angle),y+size*(h+.206*wobble(seed+i%6)),z+.68*r*w*Math.sin(angle));
  };
  for(let i=0;i<6;i++) {
    const a=rim(i,.816,.53),b=rim(i+1,.816,.53);
    (limestone||i%4===1?m.stone:m.rock).triangle(a,crown,b);
    (limestone&&i%3===0?m.stone:m.rock).quad(rim(i,1,-.27),a,b,rim(i+1,1,-.27));
  }
}

export function fan({m}:Kit,f:Station,x:number,y:number,z:number,h:number,seed:number,kelp=false) {
  const branch=(s:number,t:number,d:number)=>f(x+s*h,y+t*h,z+d*h);
  for(let i=-2;i<=2;i++){
    const q=kelp?m.grass:(i+seed)%3===0?m.gold:m.rust;
    const u=i*.187,v=.84+.15*wobble(i+seed),d=.18*wobble(i+seed*.65);
    const a=branch(u*.19,.04,d*.25),b=branch(u*.54,.49,d*.7),c=branch(u+.07,v,d);
    const w=kelp?.1:.065;
    q.quad(a,branch(u*.19+w,.04,d*.25),branch(u*.54+w,.49,d*.7),b);
    q.triangle(b,branch(u*.54+w,.49,d*.7),c);
    if(!kelp){
      q.triangle(branch(u*.23,.218,d*.4),branch(u*.33,.412,d*.5),branch(u*.7-.129,.677,d-.047));
      q.triangle(branch(u*.54,.49,d*.7),branch(u*.54+.057,.49,d*.7),branch(u+.189,v-.042,d+.08));
    }
  }
}

export function medusa({m}:Kit,f:Station,x:number,y:number,z:number,size:number,seed:number,group:number) {
  const p=swim(f,x,y,z,size,0,.103*wobble(seed));
  const nettle=group%4===0;
  const spotted=group%4===2;
  const cap=nettle?m.gold:spotted?m.silver:m.cyan;
  const taper=nettle?m.rust:spotted?m.cyan:m.surf;
  const skirt=(j:number)=>p(.455*Math.cos(j*tau/10),-.09-.066*Math.sin(j*tau*.3),.455*Math.sin(j*tau/10));
  const crown=(j:number)=>p(.341*Math.cos(j*tau/10),spotted?.267:.189,.341*Math.sin(j*tau/10));
  for(let j=0;j<10;j++){
    const b=crown(j),c=crown(j+1),d=skirt(j),e=skirt(j+1);
    (j%3===0?m.pearl:cap).triangle(p(0,spotted?.369:.244),b,c);
    (j%3===0?cap:taper).quad(b,d,e,c);
    cap.triangle(d,e,p(.39*Math.cos((j+.5)*tau/10),-.18,.39*Math.sin((j+.5)*tau/10)));
    if(spotted){
      const t=j*tau/10,mark=(r:number,s:number,h:number)=>p(r*Math.cos(t+s),h,r*Math.sin(t+s));
      m.pearl.triangle(mark(.398,0,.111),mark(.39,.198,.14),mark(.434,.155,.054));
    }
    if(j%2===0){
      let a=p(.238*Math.sin(j),0,.194*Math.cos(j));
      let prev=p(.238*Math.sin(j)+.056,0,.194*Math.cos(j));
      const drop=(nettle?.337:spotted?.164:.199)+.045*wobble(j+seed);
      for(let k=1;k<=4;k++) {
        const x=.238*Math.sin(j)+.098*Math.sin(j+k+seed);
        const z=.194*Math.cos(j)+.069*Math.cos(j+k+seed);
        const b=p(x,-k*drop,z),next=p(x+.061-.01*k,-k*drop,z+.023);
        (nettle?m.gold:m.silver).quad(a,b,next,prev);
        a=b;prev=next;
      }
    }
  }
}
