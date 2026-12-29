import inscriptions from './space-shanghai-inscriptions.json';
import { rightToLeft, frame, offset, type Finish, type P, type YFrame, type YuKit } from './space-shanghai-yu-kit';
import { roof } from './space-shanghai-yu-roof';
import { rock, shrub, tree } from './space-shanghai-yu-flora';
import { greatRockery } from './space-shanghai-yu-north-hill';
import { watersideWalks } from './space-shanghai-yu-north-walks';

const sides = [-1,1] as const;
const halfTurn = Math.PI;

function platform(k: YuKit, f:YFrame, w:number, d:number, level:number) {
  k.panel('granite',f,[0,(level-.18)/2,0],[w-.15,level-.04,d-.15]);
  k.panel('stone',f,[0,level-.086,0],[w,.13,d]);
  k.panel('paving',f,[0,level-.021,0],[w-.21,.051,d-.21]);
}

function steps(k: YuKit, f:YFrame, z:number, width:number, rise:number) {
  const n=Math.ceil(rise/.16), run=.34, d=n*run;
  for (let j=0;j<n;j++) {
    const h=(j+1)*rise/n;
    k.panel('stone',f,[0,h/2-.025,z+(n-j-.5)*run],[width,h+.05,run+.012]);
  }
  for (const s of sides) {
    const x=s*(width/2+.066);
    k.beam('marble',f(x,rise+.064,z),f(x,.085,z+d),.155,4,.165);
    k.tri('granite',f(x+.072*s,0,z),f(x+.072*s,0,z+d),f(x+.072*s,rise,z));
  }
}

function lantern(k: YuKit, f:YFrame, x:number, y:number, z:number) {
  k.beam('ebony',f(x,y,z),f(x,y-.33,z),.035);
  k.lantern(f(x,y-.515,z),.169,.423,'silk');
  for (const s of sides) {
    k.beam('wine',f(x+s*.14,y-.335,z),f(x+s*.14,y-.754,z),.02);
    k.beam('red',f(x+s*.14,y-.713,z),f(x+s*.14,y-.942,z),.032,5);
  }
}

// Each opening has a low solid skirt and individual casements. Leave the
// centre bay open so the inner screen reads through the front hall.
function shutters(k: YuKit, f:YFrame, width:number, h:number, count:number, sill:number,
  open = false, light:Finish = 'paper', m:Finish = 'wood') {
  const w=width/count;
  for (let i=0;i<count;i++) {
    if(open && (i===count/2 || i===count/2-1)) continue;
    const x=(i+.5)*w-width/2;
    k.panel(m,f,[x,sill/2,0],[w-.012,sill,.121]);
    k.panel('ebony',f,[x,sill/2,.063],[w-.12,sill-.14,.033]);
    k.panel(m,f,[x,sill/2,.083],[w-.17,sill-.193,.015]);
    k.lattice(f,[x,(sill+h)/2,0],w,h-sill,'grid',m,light);
  }
  k.panel('ebony',f,[0,.038,0],[width,.076,.15]);
  k.panel(m,f,[0,h+.089,0],[width,.18,.208]);
}

function wallBay(k:YuKit, f:YFrame, width:number, height:number, lit:boolean) {
  k.panel('plaster',f,[0,.54,0],[width,1.08,.196]);
  k.panel('granite',f,[0,.126,0],[width,.25,.236]);
  k.panel('plaster',f,[0,height-.19,0],[width,.38,.196]);
  for(const s of sides) k.panel('plaster',f,[s*(width/2-.3),height/2,0],[.6,height,.196]);
  k.lattice(f,[0,.35+height/2,.095],width-1.2,height-1.46,'bar','wood',lit?'paper':'glass');
}

function cuixiu(k: YuKit) {
  // Way 428179909. Its single, comparatively low roof is almost the full
  // width of the northern court. The steps sit between two long planters.
  const f=frame(-1113.7,2637,-.04636), floor=.66, eave=4.49;
  platform(k,f,17.74,8.67,floor);
  steps(k,f,4.325,4.21,floor);
  roof(k,f,19.45,10.28,eave,2.26,{style:'xie',kick:.42,detail:1,wood:'ebony'});
  const bays=[-8.39,-5.86,-2.41,2.41,5.86,8.39];
  for (const s of sides) {
    const face=offset(f,0,floor,s*3.72,s===1?0:halfTurn);
    k.panel('wood',face,[0,3.574,0],[17.06,.442,.238]);
    for (const x of bays) {
      k.post('granite',face(x,0,0),.218,.16,8,.185);
      k.post('ebony',face(x,.149,0),.15,3.64,8);
      k.panel('wood',face,[x,3.59,.154],[.34,.269,.8]);
    }
    for(let i=0;i<5;i++) {
      const w=bays[i+1]-bays[i], x=(bays[i+1]+bays[i])/2;
      const bay=offset(face,x,0,0);
      if(i===0 || i===4 || s===-1) wallBay(k,bay,w,3.37,i%2===1);
      else shutters(k,bay,w-.15,3.21,i===2?6:4,i===2?.67:1.1,i===2,i===2?'glass':'paper','ebony');
      if(s===1) lantern(k,face,x,3.74,.512);
    }
    const end=offset(f,s*8.4,floor,0,-s*Math.PI/2);
    k.panel('plaster',end,[0,1.9,0],[7.34,3.8,.26]);
    k.panel('granite',end,[0,.174,0],[7.41,.34,.304]);
    const x=s*5.32;
    k.panel('granite',f,[x,.38,4.46],[5.93,.76,.747]);
    k.panel('stone',f,[x,.737,4.46],[6.05,.087,.816]);
    for (let i=0;i<6;i++) {
      k.panel('paving',f,[x+i-2.5,.423,4.842],[.9,.452,.045]);
      shrub(k,f(x+i-2.5,.762,4.48),.415+.13*Math.cos(i*3.6),.928,i+101+s*31);
    }
  }
  for (let i=0;i<58;i++) {
    const x=(i-28.5)*.283;
    k.beam('wood',f(x,eave-.185,4.98),f(x,eave-.064,3.59),.069);
  }
  k.panel('ebony',f,[0,2.365,-1.68],[5.28,3.41,.184]);
  k.panel('jade',f,[0,2.6,-1.569],[3.01,1.98,.065]);
  k.panel('lime',f,[0,2.58,-1.519],[2.91,1.87,.047]);
  k.sign(f,'堂秀萃',[0,3.625,-1.373],2.21,.597);
  k.panel('wood',f,[0,1.534,-.93],[3.29,.129,.93]);
  for (const s of sides) for(const u of sides) {
    k.panel('ebony',f,[s*1.4,1.083,-.93+u*.325],[.124,.854,.124]);
  }
  // Low layered boulders and the mature canopy frame the sightline
  // through the east doorway without occupying path 428179942.
  tree(k,[-1122.36,0,2643.32],7.33,5.26,'camphor',383);
  tree(k,[-1105.21,0,2647.15],6.99,4.7,'pine',384);
  rock(k,[-1104.1,.83,2647.9],[1.11,.94,.91],378,1);
  shrub(k,[-1105.99,0,2647.12],.87,1.56,393);
}

// Thin horizontal slot above the rail and a repeated stepped fret. The
// two elevations share mullion spacing, but the lower edge bends upwards.
function fret(k:YuKit, f:YFrame, length:number, h:number, arch=false) {
  const n=Math.max(2,Math.round(length/.42)), pitch=length/n;
  const p=(i:number,v:number)=>f(-length/2+i*pitch,v*h-(arch?.39*(2*i/n-1)**4:0),0);
  k.beam('ebony',f(-length/2,h,0),f(length/2,h,0),.063,4,.093);
  for(let i=0;i<n;i++) {
    k.beam('wood',p(i,0),p(i+1,0),.073);
    k.beam('wine',p(i,0),p(i,1),.041);
    k.line('wine',[p(i,.42),p(i+.29,.42),p(i+.29,.73),p(i+.72,.73),p(i+.72,.42),p(i+1,.42)],.039,3);
    if (arch) k.beam('ebony',p(i,1),f(-length/2+i*pitch,h+.035,0),.055);
  }
}

// The arcades run past the two trees towards Liangyi and the dragon wall.
// Their open ends preserve the east and west branches of way 428186440.
function flanks(k:YuKit,f:YFrame) {
  for (const s of sides) {
    const length=s===1?9.91:12.62;
    const walk=offset(f,8.207*s,0,length/2-4.7);
    roof(k,offset(walk,0,0,0,halfTurn/2),length+.28,2.829,2.811,.856,
      {style:'gable',kick:.11,detail:0,wood:'ebony'});
    k.panel('stone',walk,[0,.039,0],[2.158,.149,length]);
    const n=4, pitch=length/n;
    for(const t of sides) {
      k.panel('wood',walk,[t*.993,2.609,0],[.171,.249,length]);
      const outer=s===t;
      for (let i=0;i<=n;i++) {
        const z=(i-n/2)*pitch;
        k.post('stone',walk(t*.973,.111,z),.144,.133,7);
        k.post('wood',walk(t*.973,.234,z),.091,2.454,7);
        if(!i) continue;
        const bay=offset(walk,t*.973,.107,z-pitch/2,t*halfTurn/2);
        if (outer && i!==2) wallBay(k,bay,pitch,2.488,false);
        else if (!outer && i<=2) k.panel('plaster',bay,[0,1.249,0],[pitch,2.499,.133]);
      }
    }
    lantern(k,walk,0,2.748,length/2-.749);
  }
}

function wanHua(k: YuKit) {
  const f=frame(-1079,2643.8,-.06606), base=.3, ledge=4.33, eave=7.36;
  flanks(k,f);
  platform(k,f,12.87,8.05,base);
  steps(k,f,4,3.94,base);
  // Lower roof stops at the upper sill. It does not pass through the
  // glazed storey, so sun and lamplight can reach the gallery underneath.
  roof(k,f,13.9,8.98,3.506,.891,{style:'hip',kick:.716,wood:'ebony',detail:1});
  roof(k,f,12.59,7.76,eave,2.15,{kick:.89,detail:1,wood:'ebony'});
  k.panel('ebony',f,[0,4.094,0],[10.66,.604,6.12]);
  const axes=[-5.696,-1.998,1.998,5.696];
  for (const s of sides) {
    const side=offset(f,0,0,0,s===1?0:halfTurn);
    const face=offset(side,0,base,3.445);
    for (const x of axes) {
      k.post('stone',face(x,0,0),.187,.165,8,.141);
      k.post('wood',face(x,.156,0),.134,3.07,10);
      k.panel('ebony',face,[x,2.996,0],[.348,.3,.667]);
    }
    k.panel('ebony',face,[0,3.055,0],[11.69,.287,.212]);
    for(let i=0;i<3;i++) {
      const w=axes[i+1]-axes[i], x=(axes[i]+axes[i+1])/2;
      const centre=i===1;
      const front=offset(face,x,0,-1.02);
      if(s===1) {
        shutters(k,front,w-.222,2.858,centre?6:4,centre?.67:.871,centre,centre?'ebony':'paper');
        if(!centre) fret(k,offset(face,x,.071,0),w-.15,.818);
        fret(k,offset(face,x,2.61,.038),w-.172,.315,true);
      } else {
        wallBay(k,front,w,3.248,!centre);
        k.rail(side,[axes[i],3.44],[axes[i+1],3.44],base,.832,'wood');
      }
      const bay=offset(side,x*.905,ledge,2.45);
      shutters(k,bay,w*.899,2.654,4,.547,false,s===1 && !centre?'paper':'glass','ebony');
      fret(k,offset(bay,0,.109,.539),w*.905,.631);
      if(s===1) lantern(k,bay,0,2.964,.335);
    }
    k.panel('wood',side,[0,4.361,2.97],[10.71,.194,.377]);
    k.panel('wood',side,[0,7.204,2.89],[10.74,.209,.244]);
    for(const x of axes) k.post('wood',side(x*.905,ledge,2.962),.106,3.026,8);
    const end=offset(f,s*5.184,0,0,-s*Math.PI/2);
    k.panel('plaster',end,[0,1.928,-.333],[4.92,3.246,.233]);
    shutters(k,offset(end,0,ledge,0),5.84,2.716,6,.72,false,'glass','wood');
    k.rail(end,[-2.94,.108],[2.94,.108],ledge,.773,'ebony');
    for(const t of sides) {
      const bay=offset(end,t*1.435,base,.538);
      k.panel('plaster',bay,[0,.473,0],[2.87,.946,.189]);
      k.panel('plaster',bay,[0,2.696,0],[2.87,.995,.189]);
      for(const q of sides) k.panel('plaster',bay,[q*.999,1.572,0],[.871,1.268,.189]);
      k.lattice(bay,[0,1.571,.017],1.17,1.278,'diamond','ebony',null);
      for(let i=0;i<4;i++) {
        const x=(i-1.5)*.188, h=1.62+.359*Math.sin(i*2.7+t+s*.7);
        k.line('jade',[bay(-.16,1.012,.084),bay(x*.82,1.37,.09),bay(x,h,.091)],.033);
        if(t===1) k.ball(i%2?'flower':'pink',bay(x,h,.093),[.076,.067,.041],5,3);
        else k.beam('jade',bay(x,h,.097),bay(x+.153,h+.108,.104),.085,4,.03);
      }
    }
  }
  k.panel('wood',f,[0,1.983,-1.08],[4.34,3.39,.157]);
  k.lattice(f,[0,1.638,-.967],2.596,1.57,'diamond','ebony','paper');
  k.sign(f,rightToLeft(inscriptions.yuFlowers),[0,2.91,-.947],2.26,.65);
  k.panel('wood',f,[0,.956,-.33],[2.992,.108,.679]);
  for (const s of sides) k.panel('ebony',f,[s*1.201,.62,-.33],[.12,.652,.463]);
  k.post('jade',f(0,1.021,-.315),.106,.259,8,.189);
  k.post('jade',f(0,1.276,-.315),.189,.122,8,.093);
  k.post('jade',f(0,1.395,-.315),.088,.131,8,.115);
  // The two tree enclosures stand just behind this low, double-aperture
  // stone balustrade. Keep the centre route between it and their rims.
  const rail=frame(-1078.63,2656.78,-.111);
  for(let i=0;i<9;i++) {
    const x=(i-4)*1.623;
    k.panel('stone',rail,[x,.353,0],[.168,.692,.174]);
    k.panel('marble',rail,[x,.69,0],[.199,.091,.204]);
    if(i===8) continue;
    for (const y of [.155,.529]) k.panel('stone',rail,[x+.812,y,0],[1.512,.144,.134]);
    for (const dx of [.208,.812,1.415]) k.panel('stone',rail,[x+dx,.33,0],[.144,.289,.128]);
  }
  const stones = [
    [-1086.7,1.4,2659,1.37,1.57,1.15],[-1084.68,.96,2658.91,1.52,1.13,1.05],
    [-1083.02,.51,2658.72,1.06,.69,.76],[-1080.83,.39,2658.36,1.37,.63,.77],
    [-1077.16,.47,2658.04,1.49,.54,.69],[-1074.1,.37,2657.92,1.19,.54,.72],
    [-1071.8,.61,2658.56,1.44,.64,.75],
  ];
  stones.forEach(([x,y,z,w,h,d],i)=>rock(k,[x,y,z],[w,h,d],539+i,i<2?2:0));
  tree(k,[-1084.6,0,2658.72],4.37,2.55,'bamboo',643);
}

// A boat hall on dry land. The axis follows way 428179910 from the raised
// north cabin to the southern bow, leaving the bend of the double passage.
function yiFang(k:YuKit) {
  const f=frame(-1094.6,2644.7,-.0568);
  platform(k,f,5.84,14.42,.365);
  const prow:P[]=[[-2.9,5.9],[-2.82,6.73],[-2.22,7.53],[0,7.98],[2.22,7.53],[2.82,6.73],[2.9,5.9]];
  const ring:P[]=prow.map(([x,z])=>{const [u,,v]=f(x,0,z);return [u,v];});
  k.slab('granite',ring,-.07,.445);
  k.slab('stone',ring,.37,.16);
  for(let i=1;i<prow.length;i++) {
    const [x,z]=prow[i-1],[u,v]=prow[i];
    for(const h of [.62,.98,1.12]) k.beam(h===.62?'granite':'ebony',f(x,h,z),f(u,h,v),.076);
    k.post('wood',f(x,.5,z),.071,.71,6);
  }
  k.post('wood',f(2.9,.5,5.9),.07,.71,6);
  // Transverse front roof, longer rolled roof over the cabin. Their
  // different pitches mark the change of level above the stone foredeck.
  roof(k,offset(f,0,0,-1.7,halfTurn/2),12.29,7.05,3.86,1.71,{style:'roundXie',kick:.43});
  roof(k,offset(f,0,0,5.896),6.79,3.404,3.364,.918,{style:'roundXie',kick:.591,detail:0});
  for (const s of sides) {
    const side=offset(f,s*2.49,.365,0,-s*halfTurn/2);
    for(const z of [-6.738,-3.87,-1.002,1.866,4.734,6.294]) {
      k.post('granite',f(s*2.49,.357,z),.17,.16,8,.148);
      k.post('wood',f(s*2.49,.509,z),.123,z>=4.7?2.81:3.32,8);
    }
    for(let i=0;i<4;i++) {
      const bay=offset(side,s*(-5.304+i*2.868),0,0), h=i===3?2.87:3.274;
      shutters(k,bay,2.735,h-.158,3,1.052,false,i%2?'paper':'glass','wood');
    }
    k.panel('ebony',f,[s*2.488,3.65,-1.57],[.185,.297,10.34]);
    k.panel('wood',f,[s*2.48,3.18,4.908],[.197,.23,2.99]);
    k.rail(f,[s*2.49,4.728],[s*2.49,6.264],.365,.84,'wood','beauty');
    const end=offset(f,0,.365,s===1?4.697:-6.738,s===1?0:halfTurn);
    shutters(k,end,4.86,s===1?2.603:3.186,6,.637,s===1,s===1?'paper':'glass','ebony');
    lantern(k,f,s*1.744,3.328,6.04);
  }
  // Yellow paving tiles, a darker stone coaming and paired helm chairs.
  for (let i=0;i<7;i++) for (let j=0;j<2;j++) {
    k.panel('stone',f,[(j-.5)*2.42,.372,4.435-i*1.427],[2.402,.026,1.406]);
  }
  k.panel('wood',f,[0,1.22,1.059],[1.496,.124,.898]);
  for(const s of sides) for(const t of sides) k.panel('ebony',f,[s*.62,.777,1.06+t*.326],[.111,.798,.102]);
  for(const s of sides) {
    k.panel('wood',f,[s*1.311,.797,1.051],[.494,.107,.539]);
    k.panel('wood',f,[s*1.573,1.079,1.051],[.073,.704,.533]);
    for(const t of sides) k.panel('ebony',f,[s*1.311,.57,1.051+t*.187],[.406,.39,.086]);
  }
  k.sign(f,'舫亦',[0,3.119,4.909],1.14,.454);
}

export function north(k: YuKit): void {
  greatRockery(k);
  cuixiu(k);
  yiFang(k);
  wanHua(k);
  watersideWalks(k);
}
