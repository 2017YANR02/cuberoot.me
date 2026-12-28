import inscriptions from './space-shanghai-inscriptions.json';
import { rightToLeft, frame, offset, type Finish, type P, type YFrame, type YuKit } from './space-shanghai-yu-kit';
import { roof } from './space-shanghai-yu-roof';
import { rock, tree } from './space-shanghai-yu-flora';

// The nine bends end between two very different waterfronts. The west shops
// share covered lanes at grade. South of the bridge, the dining rooms at
// Lübolang step out over the bank on a row of short stone piers.
const turn = Math.PI/2;

function frontage(a:P,b:P) {
  return frame(a[0],a[1],Math.atan2(b[1]-a[1],b[0]-a[0]));
}

// A folding casement, with clear centres, narrow fanlights and a pair of
// interrupted horizontal glazing bars. All the rails seat into the stiles.
function sashes(k:YuKit,f:YFrame,x:number,y:number,w:number,h:number,n:number,
  timber:Finish,pane:Finish|null,fine=false) {
  const l=x-w/2,r=x+w/2,d=w/n;
  if (pane) k.panel(pane,f,[x,y+h/2,.024],[w,h,.065]);
  else k.panel('glass',f,[x,y+h*.902,.018],[w,h*.196,.052]);
  for (const t of [0,h]) k.panel(timber,f,[x,y+t,.095],[w+.09,.104,.19]);
  for (let i=0;i<=n;i++) {
    const u=l+i*d;
    k.beam(timber,f(u,y,.106),f(u,y+h,.106),i&&i<n ? .071 : .095);
  }
  const top=y+h*.8;
  k.beam(timber,f(l,top,.112),f(r,top,.112),.073);
  if (!fine) return;
  const mid=y+h*.43;
  for (const t of [mid-.058,mid+.058,y+.12]) {
    k.beam(timber,f(l,t,.083),f(r,t,.083),.03);
  }
  for (let i=0;i<n;i++) for (const s of [-1,1]) {
    const u=l+d*(i+.5+s*.32);
    k.beam(timber,f(u,y+.105,.092),f(u,top,.092),.026);
  }
}

function steamers(k:YuKit,f:YFrame,layers:number) {
  for (let i=0;i<layers;i++) {
    const y=.102*i;
    k.post('cedar',f(0,y,0),.186,.096,12,.185);
    k.post('gold',f(0,y+.081,0),.195,.023,12);
  }
  if (layers>2) {
    k.post('cedar',f(0,layers*.102,0),.191,.038,12,.165);
    k.panel('wood',f,[0,layers*.102+.055,0],[.129,.043,.053]);
    return;
  }
  const y=layers*.102;
  k.post('wood',f(0,y-.002,0),.169,.007,12);
  for (let i=0;i<5;i++) {
    const a=i*Math.PI*.4, x=.099*Math.cos(a), z=.099*Math.sin(a);
    k.ball('lime',f(x,y+.035,z),[.055,.037,.055],6,3);
    k.post('flower',f(x,y+.057,z),.027,.026,5,.011);
  }
}

// Open window bays have two metres of actual depth. The rear illuminated
// screens, pendants, chairs and porcelain survive parallax from the bridge.
function diningBay(k:YuKit,f:YFrame,w:number,h:number,sill:number,top:number,index:number) {
  const bright=index%3===1, warm=index%2===0;
  const tone=warm?'ebony':'wood';
  k.panel('wood',f,[0,.058,-1.12],[w,.122,2.41]);
  k.panel('ebony',f,[0,h-.08,-1.12],[w,.166,2.5]);
  k.panel(bright?'lime':'wood',f,[0,h*.5,-2.214],[w,h,.158]);
  k.panel('wood',f,[0,sill/2,-.067],[w,sill,.201]);
  k.panel(tone,f,[0,(h+top)/2,-.035],[w,h-top,.194]);
  k.panel('amber',f,[0,h-.216,-1.877],[w-.48,.059,.164]);
  k.panel(tone,f,[0,sill,.059],[w-.18,.118,.341]);
  for (const s of [-1,1]) {
    const u=s*w*.238;
    k.panel('wood',f,[s*(w/2-.048),h/2,-1.039],[.111,h,2.35]);
    const pane=bright||s===1?'paper':'glass';
    k.panel(pane,f,[u,1.66,-2.104],[w*.394,1.99,.086]);
    for (const v of [-1,0,1]) {
      k.beam(tone,f(u+v*w*.141,.622,-2.05),f(u+v*w*.141,2.69,-2.05),.077);
    }
    for (const y of [.73,1.2,2.31,2.67]) k.panel(tone,f,[u,y,-2.04],[w*.427,.074,.109]);
  }
  const lampX=warm ? -.38 : .337;
  k.beam('black',f(lampX,h-.14,-1.12),f(lampX,2.38,-1.12),.026);
  k.post('light',f(lampX,2.031,-1.12),.192,.351,8,.137);
  k.post('wood',f(lampX,2.357,-1.12),.146,.054,8);
  k.post('gold',f(lampX,2.013,-1.12),.193,.044,8);
  const table=offset(f,warm ? .173 : -.176,.113,-1.156,warm ? .11 : -.245);
  k.post('wood',table(0,0,0),.247,.675,8,.166);
  k.post(tone,table(0,.656,0),.625,.072,14);
  k.post(bright?'marble':'cedar',table(0,.723,0),.614,.032,14);
  for (const s of [-1,1]) {
    const x=s*.823;
    k.panel(tone,table,[x,.439,0],[.496,.11,.57]);
    k.panel('wine',table,[x,.505,0],[.456,.053,.472]);
    for (const v of [-1,1]) {
      k.panel(tone,table,[s*1.042,.533,v*.209],[.072,1.075,.065]);
      k.panel(tone,table,[s*.644,.208,v*.209],[.064,.415,.066]);
    }
    k.panel(tone,table,[s*1.042,.989,0],[.095,.113,.541]);
    k.panel('wood',table,[s*1.042,.762,0],[.052,.478,.224]);
    k.post('marble',table(s*.436,.755,.025),.079,.04,9,.116);
    k.post('flower',table(s*.356,.759,.226),.044,.095,8,.053);
    for (const dx of [0,.029]) k.panel('ebony',table,[s*(.328+dx),.795,.013],[.013,.016,.243]);
  }
  if (warm) steamers(k,offset(table,0,.754,0),bright?2:1);
  else {
    k.ball('flower',table(0,.869,0),[.14,.124,.14],8,4);
    k.post('jade',table(0,.97,0),.094,.055,8,.038);
    k.beam('flower',table(.093,.873,0),table(.22,.997,0),.061,6);
    k.line('jade',[table(-.093,.907,0),table(-.182,.944,0),table(-.201,.844,0),table(-.126,.836,0)],.034);
  }
  // Fold back an outer leaf of the longer dining-room windows. The
  // recessed reveals and a continuous sill remain visible from oblique views.
  const clear=w-.249,n=clear>3.2?6:5,leaf=clear/n;
  if (index%3===0) {
    const hinge=offset(f,-clear/2,0,.026,-.719);
    sashes(k,hinge,leaf/2,sill,leaf,top-sill,1,tone,'glass',true);
    sashes(k,f,leaf/2,sill,clear-leaf,top-sill,n-1,tone,null);
  } else {
    sashes(k,f,0,sill,clear,top-sill,n,tone,null,index%3===2);
  }
}

// Orthogonal interlocking fret below the glass. At Nanxiang this glows
// through an ivory backing. The projecting balconies have open woodwork.
function fret(k:YuKit,f:YFrame,x:number,y:number,w:number,h:number,timber:Finish,
  back:Finish|null=null) {
  const n=Math.max(2,Math.round(w/(h*1.23))), pitch=w/n;
  if (back) k.panel(back,f,[x,y+h*.5,-.057],[w,h,.06]);
  for (const t of [0,.5,1]) {
    k.panel(timber,f,[x,y+h*t,0],[w,t===.5 ? .057 : .099,t===.5 ? .062 : .14]);
  }
  for (let i=0;i<n;i++) {
    const u=x-w*.5+(i+.5)*pitch;
    for (const s of [-1,1]) {
      k.line(timber,[f(u-s*pitch*.25,y+h*(.5+s*.5),0),f(u-s*pitch*.25,y+h*(.5+s*.24),0),
        f(u+s*pitch*.25,y+h*(.5+s*.24),0),f(u+s*pitch*.25,y+h*.5,0)],.056);
    }
    if (i) k.beam(timber,f(u-pitch*.5,y,0),f(u-pitch*.5,y+h,0),.055);
  }
}

// Octagonal lights are recessed in a pale wall with a dark stone lining.
function octagon(k:YuKit,f:YFrame,x:number,y:number,r:number) {
  const ring=Array.from({length:8},(_,i)=>{
    const a=(i+.5)*Math.PI/4;
    return [Math.cos(a)*r,Math.sin(a)*r*1.14];
  });
  const loop=(size:number,z:number)=>ring.map(([u,v])=>f(x+u*size,y+v*size,z));
  const inner=loop(.81,.08),outer=loop(1,.12);
  for (let i=0;i<8;i++) {
    const j=(i+1)%8;
    k.tri('glass',f(x,y,.08),inner[i],inner[j]);
    k.quad('ebony',inner[i],inner[j],outer[j],outer[i]);
  }
  k.line('granite',outer,.13,4,true);
  k.line('wine',inner,.077,4,true);
  k.line('wine',loop(.57,.11),.041,4,true);
  for (const [u,v] of ring) k.beam('wine',f(x+u*.57,y+v*.57,.11),f(x+u*.84,y+v*.84,.11),.038);
}

// A pent roof fixed to a wall. Build the concave slope, tile reeds, fascia,
// soffit and raised hips together, so lights follow the actual lifted tips.
function visor(k:YuKit,f:YFrame,w:number,z:number,y:number,kick:number) {
  const at=(u:number,t:number,h=0)=>f(u*w/2,
    y+.5*z*(1-t)**2+kick*Math.abs(u)**6*t+h,z*t);
  const n=Math.ceil(w/.35);
  for (let i=0;i<n;i++) {
    const a=2*i/n-1,b=2*(i+1)/n-1;
    for (const t of [0,.5]) {
      k.quad('tile',at(a,t),at(a,t+.5),at(b,t+.5),at(b,t));
      k.quad('ebony',at(a,t,-.145),at(b,t,-.145),at(b,t+.5,-.145),at(a,t+.5,-.145));
    }
    k.line(i%3?'tileEdge':'tileLight',[at(a,0),at(a,.5),at(a,1)],.084,5);
    k.quad('tileEdge',at(a,1),at(a,1,-.145),at(b,1,-.145),at(b,1));
    k.beam('light',at(a,1,-.147),at(b,1,-.147),.043);
  }
  for (const s of [-1,1]) {
    k.line('tileLight',[at(s,0),at(s,.5),at(s,1),f(s*(w/2+.08),y+kick+.21,z+.12)],.175);
    for (const t of [0,.5]) k.quad('tile',at(s,t),at(s,t+.5),at(s,t+.5,-.145),at(s,t,-.145));
  }
}

// Simpler screens for the side alleys. Keep the same sill and head heights
// around each corner; at the shop floor the glass extends to a low plinth.
function lane(k:YuKit,f:YFrame,w:number,bays:number,levels:number[],wood:Finish='wine') {
  const b=w/bays;
  for (let i=0;i<=bays;i++) {
    k.panel(wood,f,[i*b,(levels[0]+levels[levels.length-1])/2,.071],
      [.18,levels[levels.length-1]-levels[0],.19]);
  }
  for (let j=1;j<levels.length;j++) {
    const y=levels[j-1],ground=y<.5, top=levels[j];
    const lo=y+(ground ? .18 : .8), hi=top-(ground ? .84 : .59);
    k.panel('ebony',f,[w/2,top-.19,.085],[w+.04,.37,.23]);
    k.panel('gold',f,[w/2,top-.32,.21],[w,.045,.042]);
    if (ground) k.panel('light',f,[w/2,hi+.09,.135],[w,.055,.115]);
    for (let i=0;i<bays;i++) {
      const x=(i+.5)*b;
      const glass:Finish=(2*i+j)%5<2?'glass':'paper';
      k.panel(glass,f,[x,(lo+hi)/2,.025],[b-.2,hi-lo,.08]);
      k.panel(glass==='paper'?'lime':'paper',f,[x,hi-.18,.069],[b-.2,.337,.031]);
      for (const t of [lo,hi,hi-.37]) k.panel(wood,f,[x,t,.083],[b-.16,.089,.13]);
      for (let q=1;q<=4;q++) {
        const u=i*b+b*q/5;
        k.beam(wood,f(u,lo,.105),f(u,hi,.105),.073);
      }
      if (ground) k.panel('wood',f,[x,top-.58,.095],[b-.2,.34,.2]);
    }
  }
}

// The paired upright end-scrolls are plaster relief, silhouetted against
// the sky. They occur on both halves of the south restaurant.
function dragonRidge(k:YuKit,f:YFrame,w:number,y:number) {
  const half=w/2;
  k.panel('tile',f,[0,y+.39,0],[w,.89,.44]);
  k.panel('tileEdge',f,[0,y+.85,0],[w+.08,.12,.51]);
  for (const s of [-1,1]) {
    const face=offset(f,0,0,s*.23,s<0?Math.PI:0);
    for (let i=-1;i<=1;i++) {
      const step=(w-1.5)/3;
      k.panel('marble',face,[i*step,y+.4,0],[step*.79,.55,.06]);
      const cloud:P[]=[[-.36,-.04],[-.24,.08],[-.14,.02],[-.06,.14],[.06,.09],[.12,-.05],[.34,.03]];
      k.line('stone',cloud.map(([a,h])=>face((i+a)*step,y+.4+h,.05)),.064);
    }
    k.panel('light',face,[0,y+.082,.021],[w-.12,.047,.051]);
    for (const side of [-1,1]) {
      const tip=offset(face,side*(half-.15),y,0);
      const scroll:P[]=[[-.79,.23],[-.4,.15],[.02,.31],[.25,.59],[.26,.94],[.2,1.22],[-.07,1.38],[-.23,1.21],[-.12,1.1]];
      k.line('marble',scroll.map(([a,h])=>tip(side*a,h,.017)),.16,6);
      k.line('marble',[tip(-side*.62,.32,.027),tip(0,.61,.027),tip(.18*side,.89,.027)],.115);
      k.beam('marble',tip(.19*side,1.21,0),tip(.39*side,1.52,0),.086);
    }
  }
}

function piers(k:YuKit,f:YFrame,w:number,n:number,depth:number) {
  k.panel('granite',f,[w/2,1.16,-depth/2],[w,.28,depth+.18]);
  k.panel('marble',f,[w/2,1.03,-.05],[w,.19,.26]);
  k.panel('amber',f,[w/2,.94,-.21],[w-.28,.058,.072]);
  // The ends return to the bank. Expose the soffit and the second line
  // of piers in the view along the water from the entrance steps.
  for (const x of [.12,w-.12]) {
    const z=-depth*.704;
    k.panel('stone',f,[x,.987,-depth/2],[.26,.172,depth]);
    k.panel('granite',f,[x,-.17,z],[.415,.85,.45]);
    k.panel('stone',f,[x,.569,z],[.292,.764,.32]);
    k.panel('stone',f,[x,.885,z],[.347,.127,.536]);
    for (const s of [-1,1]) k.beam('stone',f(x,.47,z),f(x,.967,z+s*.546),.175,4,.208);
    k.beam('stone',f(x,.532,-.19),f(x,.97,-.787),.182);
  }
  for (let i=0;i<=n;i++) {
    const u=i*w/n;
    k.panel('granite',f,[u,-.17,-.19],[.42,.82,.46]);
    k.panel('stone',f,[u,.6,-.19],[.29,.82,.35]);
    for (const s of [-1,1]) if (i+s>=0 && i+s<=n) {
      k.beam('stone',f(u,.63,-.17),f(u+s*.39,1.04,-.17),.18,4,.25);
    }
  }
}

// Bronze letters cast on three separate circular plaques above the square.
// Keep them in relief so the illuminated outlines also read from the bridge.
function roundel(k:YuKit,f:YFrame,y:number,letter:string) {
  const point=(i:number,r:number,z:number)=>f(r*Math.cos(i*Math.PI/12),y+r*Math.sin(i*Math.PI/12),z);
  const rim=Array.from({length:24},(_,i)=>point(i,.664,.616));
  for (let i=0;i<24;i++) {
    const j=(i+1)%24;
    k.tri('wood',f(0,y,.616),rim[i],rim[j]);
    k.quad('gold',rim[i],point(i,.72,.5),point(j,.72,.5),rim[j]);
  }
  k.line('gold',rim,.064,4,true);
  k.sign(f,letter,[0,y,.624],.877,.874,'light',null);
}

function westDoor(k:YuKit,f:YFrame) {
  const lintel=offset(f,0,0,1.93);
  k.panel('plaster',f,[0,2.12,.106],[12.45,4.31,.4]);
  k.panel('granite',f,[0,.146,.26],[12.48,.32,.47]);
  k.panel('wine',f,[0,8.37,.163],[12.48,8.52,.38]);
  k.panel('plaster',f,[0,8.34,.42],[3.71,7.63,.194]);
  for (const s of [-1,1]) {
    k.panel('gold',f,[s*1.65,8.405,.528],[.041,7.073,.043]);
    k.panel('gold',f,[0,8.405+s*3.521,.528],[3.31,.041,.043]);
    for (const t of [-1,1]) {
      const y=8.405+3.521*t;
      k.line('gold',[f(s*1.11,y,.535),f(s*1.11,y-t*.19,.535),f(s*1.39,y-t*.19,.535),
        f(s*1.39,y-t*.454,.535),f(s*1.65,y-t*.454,.535)],.066);
    }
  }
  for (let i=0;i<3;i++) roundel(k,f,10.54-2.02*i,inscriptions.yuLubolang[i]);
  k.panel('ebony',f,[0,1.72,.412],[3.84,3.27,.21]);
  sashes(k,offset(f,0,0,.514),0,1.39,3.46,1.72,6,'wood','glass',true);
  k.panel('amber',f,[0,3.24,.642],[3.58,.067,.053]);
  k.panel('stone',f,[0,.04,1.97],[4.65,.123,2.93]);
  k.panel('granite',f,[0,.157,1.68],[4.08,.129,2.84]);
  for (const s of [-1,1]) {
    const x=3.43*s;
    for (const c of [1.91,4.98,6.12]) {
      k.panel('wood',f,[s*c,8.34,.468],[.34,8.65,.47]);
      k.panel('gold',f,[s*c,8.182,.713],[.263,.081,.047]);
    }
    for (const y of [4.36,8.36]) {
      k.panel('lime',f,[s*4.04,y+.534,.388],[3.96,1.08,.12]);
      fret(k,offset(f,0,0,.596),x,y+.19,2.82,.81,'wood','plaster');
      sashes(k,offset(f,0,0,.345),x,y+1.19,2.81,2.22,5,'wood',y>6?'glass':'paper',true);
      sashes(k,offset(f,0,0,.352),s*5.57,y+1.19,.879,2.22,2,'wood','glass');
      k.panel('gold',f,[s*4.04,y+.02,.462],[4.19,.095,.222]);
    }
    const grille=offset(f,0,0,.33);
    k.lattice(grille,[s*3.15,2.02,.086],1.68,1.67,'grid','wood','glass');
    k.panel('wood',f,[s*3.15,2.02,.486],[.69,.71,.112]);
    k.sign(f,'福',[s*3.15,2.02,.549],.54,.54,'gold',null);
    k.panel('wine',f,[s*5.22,2.04,.396],[1.89,3.74,.227]);
    sashes(k,offset(f,0,0,.488),s*5.24,1.27,1.53,2.06,3,'ebony','glass');
    k.panel('gold',f,[s*.13,1.18,.709],[.049,.456,.06]);
    for (const y of [1.012,1.347]) k.panel('gold',f,[s*.13,y,.608],[.051,.046,.221]);
    for (const u of [.326,.873,1.448]) {
      k.panel('wood',f,[s*u,.79,.531],[.505,.984,.059]);
      k.panel('ebony',f,[s*u,.79,.57],[.413,.886,.042]);
    }
    k.panel('wine',lintel,[s*2.16,1.976,0],[.31,3.75,.34]);
    k.panel('granite',lintel,[s*2.16,.298,0],[.42,.43,.46]);
    k.rail(lintel,[s*2.16,.075],[s*2.16,1.28],.127,.6,'stone','stone');
    k.panel('black',lintel,[s*2.16,2.026,.184],[.232,2.56,.077]);
    for (const u of [2.18,3.37]) {
      k.panel('wine',lintel,[s*u,3.681,0],[.342,.67,.464]);
      k.post('gold',lintel(s*u,3.087,0),.111,.29,8,.235);
      k.post('gold',lintel(s*u,3.373,0),.25,.059,8,.213);
    }
    k.beam('gold',lintel(s*2.77,3.186,.049),lintel(s*2.77,3.83,.049),.049);
    k.lantern(lintel(s*2.77,3.018,.049),.315,.443);
    visor(k,offset(f,s*5.32,0,.37),2.64,1.07,3.742,.57);
  }
  k.panel('wine',lintel,[0,3.893,-.691],[6.92,.543,1.885]);
  k.lattice(lintel,[0,3.889,.278],6.74,.306,'diamond','gold','ebony');
  k.panel('amber',lintel,[0,3.56,-.09],[4.15,.083,.168]);
  roof(k,offset(f,0,0,1.497),8.05,3.52,4.18,1.13,{kick:.92,wood:'wood',lit:true});
  roof(k,offset(f,0,0,-.824),12.85,5.81,12.58,1.6,{kick:1.23,wood:'wood',lit:true});
  dragonRidge(k,offset(f,0,0,-.824),8.13,14.04);
  const bamboo=offset(f,-5.382,0,2.184);
  k.panel('granite',bamboo,[0,.086,0],[1.92,.224,1.36]);
  tree(k,bamboo(-.16,.19,0),6.64,3.79,'bamboo',115);
  tree(k,bamboo(.29,.19,-.24),5.67,3.42,'bamboo',782);
  for (let i=-2;i<=2;i++) rock(k,bamboo(i*.417,.337,.527),[.33,.315,.335],476+i,0);
}

function lubolang(k:YuKit) {
  const ring=k.outline(553893873);
  const f=frontage(ring[3],ring[4]);
  const split=16.36, end=32.89;
  // The rear eave stops at the party wall with the adjoining shop.
  k.panel('wine',f,[15.28,6.27,-7.49],[30.12,12.62,14.64]);
  k.panel('wood',f,[31.59,6.25,-6.7],[2.6,12.58,12.83]);
  k.panel('shadow',f,[16.51,.438,-.183],[32.73,1.254,.379]);
  lane(k,offset(f,30.27,0,-14.81,Math.PI),29.96,9,[.08,4.32,8.44,12.53]);
  lane(k,offset(f,.22,0,-9.85,turn),9.55,3,[.08,4.32,8.44,12.51]);
  roof(k,offset(f,15.47,0,-9.57),30.42,11.94,12.55,2.46,{detail:0,kick:.81,lit:true,wood:'wine'});
  westDoor(k,offset(f,end,0,-6.59,-turn));

  for (const east of [true,false]) {
    const left=east ? .31 : split;
    const w=(east?split:end)-left,b=w/4;
    const reach=east?3.24:3.72;
    const face=offset(f,left,0,reach);
    const eave=east?13.08:13.86;
    const timber=east?'wood':'wine';
    const cap=offset(face,w/2,0,-3.52);
    k.panel('ebony',face,[w/2,(eave+4.83)/2,-(reach+.29)/2],[w,eave-4.83,reach+.29]);
    k.panel('wood',face,[w/2,3.12,-(reach+2.49)/2],[w,3.7,reach-1.89]);
    k.panel('wine',face,[w/2,(eave+12.5)/2,-reach-2.08],[w-.13,eave-12.5,3.85]);
    piers(k,face,w,4,reach+.21);
    lane(k,east?offset(face,0,0,-reach,turn):offset(face,w,0,0,-turn),
      reach,1,[1.33,5.22,9.3,eave-.09],timber);
    for (const y of [1.37,5.1,9.2,eave-.33]) {
      k.panel(timber,face,[w/2,y,.107],[w,.32,.34]);
      k.panel('gold',face,[w/2,y-.08,.29],[w,.034,.041]);
    }
    for (let i=0;i<=4;i++) {
      const u=b*i;
      k.panel(timber,face,[u,(1.28+eave)/2,.18],[.36,eave-1.28,.42]);
      for (const y of [4.93,eave-.52]) {
        k.panel('wine',face,[u,y,.32],[.49,.36,.62]);
        k.panel(timber,face,[u,y+.16,.45],[.88,.16,.83]);
        k.panel('gold',face,[u,y-.13,.645],[.19,.065,.051]);
      }
      if (i===4) continue;
      const x=u+b/2;
      if (east||i>1) diningBay(k,offset(face,x,1.27,0),b,3.69,.55,3.26,i+(east?0:1));
      else {
        k.panel('wood',face,[x,3.113,-1.08],[b,3.61,2.16]);
        sashes(k,face,x,1.71,b-.38,2.74,6,'wine','paper');
      }
      sashes(k,face,x,5.51,b-.38,2.97,6,timber,i===1||i===3?'glass':'paper',true);
      sashes(k,face,x,eave-3.22,b-.38,2.38,6,timber,(east?i===1:i%2===0)?'paper':'glass');
      fret(k,offset(face,0,0,.36),x,5.38,b-.25,.93,'wine');
      if (!east) {
        k.panel('tileLight',face,[x,9.66,.07],[b-.35,.57,.13]);
        fret(k,offset(face,0,0,.265),x,9.96,b-.36,.61,'wood');
      }
      k.panel('amber',face,[x,eave-.81,.172],[b-.42,.044,.085]);
      for (const j of [-2,-1,0,1,2]) {
        const u=x+j*b*.183;
        k.panel('wood',face,[u,eave-.163,.496],[.093,.141,1.1]);
      }
    }
    roof(k,cap,w+1.73,9.24,eave,2.72,{kick:1.01,lit:true,wood:timber});
    dragonRidge(k,cap,w-1.9,eave+2.59);
    if (east) {
      visor(k,offset(face,w/2,0,.23),w+.86,1.53,8.82,.81);
      for (let i=1;i<=3;i++) {
        const x=b*i;
        k.panel('black',face,[x,5.88,.49],[1.72,1.12,.12]);
        k.panel('tile',face,[x,6.44,.57],[1.45,.08,.11]);
        k.sign(face,inscriptions.yuLubolang[i-1],[x,5.88,.555],1.05,.865,'light',null);
      }
      // Four short rail panels on a two-bay hanging gallery.
      const ledge=offset(face,w*.75,0,1.28);
      k.panel('wood',ledge,[0,1.27,-.53],[2*b,.26,1.53]);
      for (let i=-2;i<=2;i++) {
        const x=i*b/2;
        k.panel('ebony',ledge,[x,1.113,-.56],[.181,.158,1.551]);
        if (i%2===0) k.beam('wood',ledge(x,.426,-1.434),ledge(x,1.086,-.024),.152);
        k.panel('wine',ledge,[x,1.86,.1],[.172,1.82,.19]);
        k.panel('gold',ledge,[x,2.68,.1],[.18,.052,.2]);
        if (i<2) fret(k,offset(ledge,0,0,.1),x+b/4,1.52,b/2-.14,.91,'wine');
      }
      for (const s of [-1,1]) k.rail(ledge,[s*b,-.96],[s*b,.06],1.37,1.09,'wine');
    } else {
      const pavilion=offset(face,5.88,0,2.28);
      piers(k,offset(pavilion,-3.53,0,0),7.06,4,2.22);
      k.panel('wine',pavilion,[0,4.618,-1.075],[7.02,.177,2.15]);
      for (const s of [-1,1]) {
        k.panel('red',pavilion,[3.51*s,3,.04],[.23,3.51,.27]);
        diningBay(k,offset(pavilion,s*1.745,1.282,0),3.49,3.334,.61,2.91,s<0?2:3);
        const flank=s<0?offset(pavilion,-3.51,0,-2.17,turn):offset(pavilion,3.51,0,0,-turn);
        sashes(k,flank,1.06,1.82,1.92,2.24,3,'wine','glass');
      }
      roof(k,offset(pavilion,0,0,-.91),8.77,4.02,4.69,1.52,{kick:.83,lit:true,wood:'red'});
      visor(k,offset(face,5.88,0,.31),4.43,1.17,9.36,.61);
    }
  }
}

// The top board reads right-to-left. The three balcony bays below have
// stepped stone sills, projecting brackets and inverted gilded pendants.
function yixiu(k:YuKit,f:YFrame) {
  const w=14.38, b=w/5, d=17.24;
  const storeys=[3.88,7.6,11.32,15.04];
  k.panel('ebony',f,[w/2,9.36,-d/2],[w,11.36,d]);
  k.panel('wine',f,[4.69,1.84,-d/2],[9.38,3.82,d]);
  lane(k,offset(f,0,0,-d,turn),d,5,[.06,...storeys]);
  lane(k,offset(f,w,0,-d,Math.PI),w,4,storeys);
  lane(k,offset(f,9.38,0,-d,Math.PI),9.38,3,[.06,3.68]);
  lane(k,offset(f,9.38,0,0,-turn),d,5,[.06,3.68]);
  lane(k,f,9.38,3,[.06,3.76]);
  // The east-west lane is open through the northmost five metres.
  for (const z of [-.21,-4.51,-8.76,-13.01,-17]) {
    k.panel('wine',f,[w-.14,1.9,z],[.34,3.8,.34]);
    k.panel('stone',f,[w-.14,.17,z],[.46,.35,.46]);
    k.panel('wood',f,[11.8,3.54,z],[5,.26,.25]);
    k.panel('amber',f,[11.8,3.394,z],[1.26,.044,.12]);
  }
  for (let i=0;i<=5;i++) {
    const u=i*b;
    k.panel('wine',f,[u,9.4,.11],[.24,11.38,.29]);
    if (i===5) continue;
    const x=u+b/2;
    for (let j=0;j<3;j++) {
      const y=storeys[j], z=[.26,1.06,1.88,1.06,.26][i];
      const rail=offset(f,x,0,z);
      k.panel('stone',rail,[0,y-.1,-z*.5],[b,.27,z+.17]);
      k.panel('wine',rail,[0,y+.08,0],[b,.13,.24]);
      k.panel('gold',rail,[0,y+.14,.13],[b,.029,.03]);
      sashes(k,f,x,y+.51,b-.28,2.68,5,'wine',(i+j)%4?'paper':'glass',j===0);
      fret(k,offset(rail,0,0,.052),0,y+.19,b-.17,.87,'wine',i===0||i===4?'paper':null);
      k.panel('gold',rail,[0,y+.61,.099],[.21,.24,.058]);
      if (i===1||i===2||i===3) {
        for (const s of [-1,1]) {
          const u=s*(b/2-.1);
          k.panel('wine',rail,[u,y+1.56,0],[.17,4.05,.205]);
          k.panel('wood',rail,[u,y+3.22,0],[.31,.22,.35]);
          k.beam('wood',rail(u,y+2.73,0),rail(u-s*.58,y+3.33,0),.094);
          k.post('gold',rail(u,y-.71,0),.066,.235,8,.171);
          k.post('amber',rail(u,y-.49,0),.166,.095,8,.115);
          if (i===2||i===2+s) {
            k.panel('wine',rail,[u,y-.078,-.44],[.174,.26,.96]);
            k.rail(rail,[u,-.77],[u,0],y+.09,.94,'wine');
          }
        }
        k.panel('wine',rail,[0,y+3.4,0],[b,.19,.23]);
        k.panel('amber',rail,[0,y+3.28,-.105],[b-.39,.056,.065]);
      }
    }
  }
  for (const s of [-1,1]) {
    visor(k,offset(f,w/2+s*2*b,0,.15),b+.93,1.11,11.12,.71);
    const wing=offset(f,w/2+s*b,0,.55);
    k.panel('wine',wing,[0,14.82,0],[b,.38,1.24]);
    roof(k,wing,b+.8,3.81,14.97,1.29,{kick:.86,lit:true,wood:'wine',detail:0});
  }
  const centre=offset(f,w/2,0,1.87);
  roof(k,offset(f,w/2,0,.53),b+1.027,5.69,15.51,1.48,{kick:1.14,lit:true,wood:'wine'});
  k.panel('wine',centre,[0,15.08,-.93],[b,.88,2.02]);
  k.panel('wine',centre,[0,15.28,.39],[b+.29,.31,1.5]);
  k.sign(centre,rightToLeft(inscriptions.yuYixiu),[0,14.77,1.156],3.41,1.29,'light');
  for (let i=-5;i<=5;i++) k.beam('lime',centre(i*.25,14.621,-1.59),centre(i*.25,14.621,1.11),.069);
  for (const s of [-1,1]) {
    k.panel('wine',centre,[s*1.32,14.95,.58],[.18,.19,1.24]);
    k.post('gold',centre(s*1.32,14.08,.975),.08,.6,8,.18);
  }
  roof(k,offset(f,w/2,0,-8.65,turn),18.52,16.84,15.04,3.38,{kick:1.28,wood:'wine',lit:true});
  for (let i=0;i<2;i++) {
    const hood=offset(f,3.15+i*3.82,0,.05+i*.68);
    k.panel('black',hood,[0,3.05,.12],[3.92,.8,.7]);
    k.lattice(hood,[0,3.03,.49],3.65,.58,'diamond','gold','wood');
    visor(k,hood,4.31,1.43,3.48,.74);
  }
  visor(k,offset(f,0,0,-8.44,turn),15.43,1.14,3.45,.68);
}

// Low curved crest above the entry at the end of the Nine-Bend Bridge
// and the white two-character board at the north end of the water.
function gableScroll(k:YuKit,f:YFrame,w:number,y:number) {
  const moulding:P[]=[[-1,0],[-.62,.21],[-.32,.6],[-.21,1.04],[-.1,1.18],[0,1.21],
    [.1,1.18],[.21,1.04],[.32,.6],[.62,.21],[1,0]];
  const path=moulding.map(([x,h])=>f(x*w/2,y+h,0));
  for (let i=1;i<path.length;i++) {
    const [a,u]=moulding[i-1], [b,v]=moulding[i];
    const x=a*w/2, z=b*w/2;
    for (const s of [-1,1]) {
      k.quad('tileEdge',f(x,y-.22,s*.13),f(z,y-.22,s*.13),f(z,y+v,s*.13),f(x,y+u,s*.13));
    }
    k.quad('stone',f(x,y+u,-.13),f(z,y+v,-.13),f(z,y+v,.13),f(x,y+u,.13));
  }
  k.line('marble',path,.157,6);
  for (const s of [-1,1]) {
    k.line('light',[f(0,y+.23,.148),f(.16*s,y+.42,.148),f(.34*s,y+.48,.148),
      f(.41*s,y+.36,.148),f(.3*s,y+.29,.148)],.052);
    k.beam('light',f(0,y+.71,.154),f(.2*s,y+.62,.154),.055);
  }
}

function nanxiangDoor(k:YuKit,f:YFrame) {
  // A narrow single bay with six folding leaves above a recessed stone door.
  k.panel('stone',f,[0,1.92,-1.17],[3.86,3.91,.3]);
  k.panel('ebony',f,[0,1.37,-1.016],[2.21,2.78,.19]);
  sashes(k,offset(f,0,0,-.93),0,.1,1.91,2.37,4,'wine','paper',true);
  for (const s of [-1,1]) {
    k.panel('stone',f,[s*1.51,1.9,-.48],[.94,3.83,1.14]);
    k.panel('marble',f,[s*1.096,1.38,.059],[.185,2.71,.21]);
    k.panel('gold',f,[s*.14,1.24,-.72],[.033,.55,.041]);
    for (const y of [1.034,1.469]) k.panel('gold',f,[s*.14,y,-.813],[.039,.034,.212]);
    k.panel('wine',f,[s*1.91,4.22,.11],[.31,8.46,.29]);
    k.panel('granite',f,[s*1.91,.17,.11],[.38,.34,.36]);
    k.panel('gold',f,[s*1.59,3.06,.153],[.36,.21,.146]);
    k.beam('gold',f(s*1.72,2.96,.15),f(s*1.25,3.24,.15),.083);
  }
  k.panel('marble',f,[0,2.86,-.452],[2.17,.35,1.19]);
  k.panel('stone',f,[0,3.34,-.43],[3.87,.65,1.19]);
  k.panel('light',f,[0,3.15,.166],[2.65,.052,.11]);
  k.panel('granite',f,[0,.051,-.43],[2.15,.11,1.22]);
  const signY=7.37;
  k.panel('plaster',f,[0,5.94,-2.85],[4.01,4.99,5.7]);
  k.panel('tileEdge',f,[0,4.05,.072],[3.59,.48,.21]);
  for (let i=-3;i<=3;i++) {
    const p=i*.221;
    k.line('light',[f(p-.116,4.05,.195),f(p,4.151,.195),f(p+.116,4.05,.195),f(p,3.949,.195)],.025,4,true);
  }
  for (const s of [-1,1]) {
    k.line('light',[f(s*.82,3.993,.191),f(s*1.03,4.107,.191),f(s*1.2,4.034,.191),f(s*1.46,4.137,.191)],.028);
  }
  visor(k,offset(f,0,0,.16),3.65,1.15,3.268,.085);
  sashes(k,f,0,4.57,3.57,1.96,6,'wine','paper',true);
  k.sign(f,inscriptions.yuNanxiang,[0,signY,.197],3.99,1.11,'light');
  k.panel('light',f,[0,signY+.531,.25],[3.81,.038,.034]);
  for (const u of [-1.21,1.21]) k.panel('gold',f,[u,6.883,.27],[.295,.148,.083]);
  for (const s of [-1,1]) {
    const flank=s<0?offset(f,-2.005,0,-5.65,turn):offset(f,2.005,0,0,-turn);
    for (const u of [1.41,4.21]) octagon(k,flank,u,5.72,.68);
    for (const u of [.07,2.81,5.53]) k.panel('wine',flank,[u,5.93,.079],[.19,4.95,.21]);
    k.panel('wood',flank,[2.82,3.59,.122],[5.68,.36,.26]);
  }
  const cap=offset(f,0,0,-2.77);
  roof(k,cap,6.06,7.83,8.41,1.42,{kick:1.11,lit:true,wood:'wine'});
  gableScroll(k,cap,3.72,9.71);
}

function nanxiang(k:YuKit,f:YFrame) {
  // Behind the straight waterside facade, follow both turns of the lane.
  // The ground floor steps in beneath a continuous upper gallery.
  const rear:P[]=[[28.95,-11.46],[17,-9.88],[9.39,-5.59],[5.69,-4.43],[1.19,-3.67]];
  const ground:P[]=[[1.19,-.04],[5.74,-.04],[5.74,-2.19],[28.95,-2.19],...rear];
  k.slab('ebony',ground.map(([u,v])=>{
    const [x,,z]=f(u,0,v);
    return [x,z];
  }),-.24,4.03);
  for (let i=1;i<rear.length;i++) {
    const [x,z]=rear[i-1], [u,v]=rear[i];
    const width=Math.hypot(u-x,v-z);
    lane(k,offset(f,x,0,z,Math.atan2(v-z,u-x)),width,Math.round(width/3.83),[.08,3.63]);
  }
  const door=offset(f,0,0,-2.04,turn);
  nanxiangDoor(k,door);
  k.panel('plaster',f,[17.18,6.093,-4.019],[23.09,4.889,3.482]);
  k.panel('plaster',f,[17.18,7.968,-1.16],[23.09,1.139,2.32]);
  k.panel('plaster',f,[17.18,3.864,-1.16],[23.09,.675,2.32]);
  k.panel('plaster',f,[21.974,5.878,-1.16],[13.431,3.473,2.32]);
  k.panel('wood',f,[28.749,4.19,-2.171],[.52,8.5,4.36]);
  k.panel('wine',f,[16.92,6.038,-8.532],[22.37,4.61,5.666]);
  // Narrow, recessed bay in the inside corner where the facade turns
  // toward Hubin. Keep the angle of the through street behind it open.
  const joint:P[]=[[28.9,-.298],[31.89,-.298],[35.842,-2.48],[35.804,-2.846],[28.9,-3.27]];
  const corner=joint.map(([u,v]):P=>{
    const [x,,z]=f(u,0,v);
    return [x,z];
  });
  k.slab('lime',corner,-.241,8.496);
  k.slab('tile',corner,8.24,.247);
  const reveal=offset(f,30.336,0,-.297);
  for (const y of [.65,4.82]) {
    sashes(k,reveal,0,y,2.53,2.237,4,'wood','glass',true);
    k.panel('wine',reveal,[0,y+2.36,.116],[2.79,.196,.261]);
    k.panel('amber',reveal,[0,y+2.282,.258],[2.56,.047,.038]);
  }
  for (const x of [-1.305,1.305]) k.panel('wood',reveal,[x,4.11,.062],[.21,8.24,.235]);
  fret(k,offset(reveal,0,0,.198),0,3.968,2.46,.7,'wine','plaster');
  visor(k,offset(reveal,0,0,.012),2.931,1.016,7.923,.213);
  lane(k,offset(f,28,0,-11.365,Math.PI),22.07,6,[3.76,8.29]);
  roof(k,offset(f,16.94,0,-8.54),23.3,6.27,8.36,1.42,{style:'gable',lit:true,detail:0,kick:.05});
  k.panel('stone',f,[15.2,.18,-.18],[30.22,.64,.56]);
  k.panel('lime',f,[15.2,.58,-.068],[30.22,.25,.24]);
  k.panel('amber',f,[15.2,.317,.111],[30.17,.05,.062]);
  for (const x of [.16,2.73,5.61]) k.panel('wine',f,[x,1.89,0],[.226,3.78,.26]);
  sashes(k,f,3.43,.82,4.32,2.23,6,'wood','paper');
  k.panel('wine',f,[3.13,3.28,0],[5.84,.29,.4]);
  for (const [left,right] of [[5.67,15.25],[18.55,28.48]]) {
    const w=right-left, b=w/3;
    const face=offset(f,left,0,.059);
    for (let i=0;i<=3;i++) {
      const u=b*i;
      k.panel('wine',face,[u,4.31,.088],[.247,8.55,.29]);
      k.panel('wood',face,[u,3.52,.145],[.33,.24,.39]);
      if (i===3) continue;
      const x=u+b/2;
      diningBay(k,offset(face,x,.045,0),b,3.57,.778,3.084,i+(left<10?0:3));
      if (left<10) diningBay(k,offset(face,x,4.028,0),b,3.462,.864,2.907,i+2);
      else sashes(k,face,x,4.87,b-.25,2.05,5,'wood',i===1?'glass':'paper',true);
      sashes(k,face,x,7.48,b-.25,.701,4,'wood',i===0?'glass':'paper');
      fret(k,offset(face,0,0,.147),x,3.98,b-.22,.706,'wine','paper');
      if (left>10) fret(k,offset(face,0,0,.122),x,.22,b-.24,.62,'wood','plaster');
      k.panel('amber',face,[x,6.984,.173],[b-.28,.029,.039]);
      k.panel('wood',face,[x,3.295,.035],[b-.14,.248,.24]);
      k.panel('gold',face,[x,3.32,.173],[b-.55,.041,.052]);
    }
    for (const t of [3.62,4.74,7.097,8.356]) {
      k.panel('ebony',face,[w/2,t,.12],[w+.15,.132,.224]);
    }
    const ridge=offset(face,w/2,0,-2.74);
    roof(k,ridge,w+.16,7.65,8.57,1.96,{style:'gable',kick:.17,wood:'wine',lit:true});
    k.panel('tile',ridge,[0,10.63,0],[w,.306,.31]);
    k.panel('marble',ridge,[0,10.68,.17],[w,.058,.046]);
    for (const s of [-1,1]) {
      const u=s*(w/2-.49);
      k.line('marble',[ridge(u-.39,10.54,.17),ridge(u-.39,10.815,.17),ridge(u+.36,10.815,.17),
        ridge(u+.36,10.56,.17),ridge(u-.1,10.56,.17),ridge(u-.1,10.712,.17)],.063);
    }
  }
  k.sign(f,inscriptions.yuNanxiang,[10.48,7.85,.359],4.71,1.039,'light');
  k.panel('light',f,[10.48,8.343,.416],[4.67,.037,.061]);
  for (const x of [8.94,12.02]) k.panel('gold',f,[x,7.34,.406],[.247,.097,.067]);
  k.panel('plaster',f,[16.9,1.94,-1.119],[3.28,3.32,2.329]);
  octagon(k,f,16.9,2.094,.734);
  sashes(k,f,16.9,4.83,3.08,2.09,5,'wine','glass');
  fret(k,offset(f,0,0,.22),16.9,3.97,3.12,.69,'wood','lime');
  k.lattice(f,[16.9,7.29,.148],3.14,.381,'diamond','gold','ebony');
  for (const x of [15.46,18.34]) {
    k.post('gold',f(x,6.75,.28),.072,.36,8,.14);
    k.panel('wine',f,[x,7.09,.22],[.23,.4,.3]);
  }
  // Short connecting ridge behind the lower intermediate eave.
  roof(k,offset(f,16.9,0,-2.72),3.33,6.62,8.49,1.4,{style:'gable',detail:0,lit:true});
  visor(k,offset(f,16.9,0,.126),3.29,1.36,7.72,.06);
}

function hubin(k:YuKit,f:YFrame) {
  // This wall turns towards the statue, rather than continuing due east.
  // A second covered lane bends behind it towards the garden entrance.
  const face=offset(f,-.14,0,-1.17);
  const w=10.04,b=w/3;
  k.panel('plaster',face,[w/2,6.296,-2.265],[w,6.04,4.53]);
  k.panel('wood',face,[w/2,1.694,-3.324],[w,3.477,2.412]);
  k.panel('granite',face,[w/2,.18,-2.28],[w+.14,.55,4.76]);
  lane(k,offset(face,w,0,0,-turn),4.5,1,[.12,3.56,6.74,9.25]);
  lane(k,offset(face,w,0,-4.53,Math.PI),w,3,[.12,3.56]);
  for (let i=0;i<=3;i++) {
    const u=i*b;
    k.panel('wood',face,[u,4.69,.057],[.246,9.23,.281]);
    if (i===3) continue;
    const x=u+b/2;
    diningBay(k,offset(face,x,.028,0),b,3.346,.656,2.657,i+3);
    sashes(k,face,x,3.92,b-.27,1.93,5,'wood','paper',true);
    sashes(k,face,x,7.21,b-.27,1.23,5,'wood',i===1?'glass':'paper');
    for (const y of [2.85,5.98,7.029,8.55]) {
      k.panel('ebony',face,[x,y,.071],[b-.169,.15,.203]);
      k.panel('amber',face,[x,y-.058,.183],[b-.265,.04,.026]);
    }
    k.panel('wood',face,[x,8.858,.069],[b-.121,.45,.185]);
    for (let j=-1;j<=1;j++) {
      const px=x+j*.923;
      k.line('gold',[face(px-.372,8.732,.181),face(px-.372,8.884,.181),
        face(px-.308,8.948,.181),face(px+.313,8.948,.181),face(px+.372,8.884,.181),
        face(px+.372,8.732,.181)],.038);
    }
  }
  for (const s of [-1,1]) {
    const u=w/2+s*.89;
    k.panel('lime',face,[u,6.495,.052],[1,.943,.124]);
    k.sign(face,s===-1?'湖':inscriptions.yuLakeside[1],[u,6.496,.12],.805,.77,'gold',null);
  }
  const cap=offset(face,w/2,0,-2.41);
  roof(k,cap,12.14,7.53,9.27,1.64,{kick:.93,lit:true,wood:'ebony'});
  gableScroll(k,cap,6.37,10.79);
  const porch=offset(face,w/2,0,1.73);
  k.panel('wood',porch,[0,.282,-.78],[4.83,.48,2.09]);
  k.panel('ebony',porch,[0,1.94,-.786],[4.5,2.92,1.573]);
  sashes(k,porch,0,1.063,4.43,1.88,6,'ebony','paper',true);
  fret(k,offset(porch,0,0,.185),0,.577,4.51,.408,'wood','paper');
  k.panel('amber',porch,[0,3.17,.057],[4.26,.196,.081]);
  k.lattice(porch,[0,3.17,.159],4.32,.254,'diamond','wood',null);
  for (const s of [-1,1]) {
    k.post('ebony',porch(s*2.302,.37,.093),.14,3.13);
    const side=s<0?offset(porch,-2.25,0,-1.58,turn):offset(porch,2.25,0,0,-turn);
    sashes(k,side,.795,.964,1.37,2.023,2,'wood','glass');
  }
  roof(k,offset(porch,0,0,-.72),6.58,3.07,3.48,1.02,{kick:.96,wood:'ebony',lit:true});
  k.panel('wine',f,[6.86,1.89,-15.61],[16.78,3.94,4.43]);
  lane(k,offset(f,-1.53,0,-13.395),16.74,5,[.08,3.55]);
  k.panel('plaster',f,[6.58,6.35,-11.785],[16.88,5.41,12.37]);
  lane(k,offset(f,15.02,0,-5.69,-turn),12.19,3,[3.75,6.32,9.08]);
  lane(k,offset(f,-1.86,0,-17.81,turn),11.93,3,[3.75,6.32,9.08]);
  lane(k,offset(f,10.01,0,-5.6),4.87,2,[3.75,6.32,9.08]);
  for (const x of [-.36,3.47,7.3,11.13,14.49]) {
    k.panel('ebony',f,[x,3.582,-9.48],[.24,.219,7.77]);
    k.panel('light',f,[x,3.468,-10.29],[.069,.039,1.33]);
  }
  roof(k,offset(f,6.59,0,-11.91),17.78,12.32,9.04,2.37,{lit:true,detail:0,kick:.75});
}

// The higher west block forms the skyline behind the low twin gables.
// Leave the main cross street open beneath the gallery at its north end.
function arcade(k:YuKit,f:YFrame) {
  k.panel('wine',f,[7.22,1.81,-15.12],[13.57,3.84,29.88]);
  k.panel('wood',f,[9.13,8.58,-18.33],[17.58,9.93,35.95]);
  lane(k,offset(f,.435,0,-.18),13.57,4,[.08,3.6]);
  lane(k,offset(f,.435,0,-30.02,turn),29.75,8,[.08,3.6]);
  lane(k,offset(f,14.005,0,-.23,-turn),29.75,8,[.08,3.6]);
  lane(k,offset(f,13.9,0,-30.06,Math.PI),13.38,4,[.08,3.6]);
  lane(k,offset(f,.34,0,-36.21,turn),35.75,10,[3.78,7.55,10.8,13.52]);
  lane(k,offset(f,17.92,0,-.46,-turn),35.75,10,[3.78,7.55,10.8,13.52]);
  lane(k,offset(f,17.88,0,-36.305,Math.PI),17.37,5,[3.78,7.55,10.8,13.52]);
  lane(k,offset(f,.4,0,-.355),17.37,5,[3.78,7.55,10.8,13.52]);
  for (let i=0;i<=4;i++) {
    const u=.76+i*4.122;
    k.panel('ebony',f,[u,3.55,-33.03],[.22,.23,6.59]);
    k.panel('amber',f,[u,3.428,-32.79],[.11,.057,1.35]);
    if (i===2||i===4) continue;
    k.panel('wine',f,[u,1.821,-35.72],[.29,3.68,.29]);
    k.panel('stone',f,[u,.144,-35.72],[.432,.31,.432]);
  }
  for (const x of [15.66,17.48]) {
    k.panel('wine',f,[x,1.849,-1.053],[.288,3.7,.288]);
    k.panel('granite',f,[x,.152,-1.053],[.4,.31,.4]);
  }
  for (let i=0;i<6;i++) {
    const z=-2.55-4.83*i;
    k.panel('wood',f,[15.98,3.55,z],[4.25,.23,.2]);
    k.panel('light',f,[16.466,3.437,z],[1.33,.051,.116]);
  }
  roof(k,offset(f,9.11,0,-18.34,-turn),36.82,19.21,13.54,3.41,{lit:true,kick:1.16,wood:'wine'});
  visor(k,offset(f,17.92,0,-12.52,-turn),21.98,1.17,10.479,.665);
  visor(k,offset(f,.34,0,-18.75,turn),29.3,1.16,7.555,.591);
}

export function bazaar(k:YuKit):void {
  const west=k.outline(428202606), square=k.outline(553893872);
  const row=frontage(square[5],square[4]);
  arcade(k,row);
  yixiu(k,offset(row,17.41,0,14.477,-turn));
  nanxiang(k,frontage(west[13],west[12]));
  hubin(k,frontage(west[12],west[11]));
  lubolang(k);
}
