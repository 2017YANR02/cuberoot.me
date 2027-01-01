import { plantedRail, portalDecks, portals, type Portal } from './space-shanghai-huabin-garden-portal-plan';
import type { Vec3 } from './space-state';
import { leaf, type Plants } from './space-xuhui-botany';
import type { Plot } from './space-xuhui-plot';

function section(p:Plot,portal:Portal) {
  function at(u:number,y:number,v:number):Vec3 {
    const [x,z]=portal.at(u,v);
    return [x,y,z];
  }
  function box(k:string,u:number,y:number,v:number,length:number,h:number,w:number) {
    p.box(k,...at(u,y,v),length,h,w,portal.yaw);
  }
  return {at,box};
}

// Each pair of inclined louvers has a shallow crown and a chevron in
// plan. Keep the gaps open to daylight and finish the underside as well.
function louvers(p:Plot,portal:Portal) {
  const {north,south,start}=portal,{at,box}=section(p,portal);
  const end=portal.end-4.28;
  const centre=(north+south)/2,half=(south-north)/2;
  const pitch=(end-start-5.2)/7;
  for(let i=0;i<8;i++) {
    const left=start+i*pitch;
    const chord=(t:number)=>{
      const u=left+3.22*Math.abs(t),v=centre+half*t,y=5.64-.743*t*t;
      const right=i===7?end:u+2.6;
      return [at(u,y,v),at(right,y,v),at(right,y-.307,v),at(u,y-.307,v)];
    };
    let a=chord(-1);
    for(let j=1;j<=8;j++) {
      const b=chord(j/4-1);
      p.quad('pearl',a[0],b[0],b[1],a[1]);
      p.quad('liner',a[3],a[2],b[2],b[3]);
      p.quad('steel',a[0],a[3],b[3],b[0]);
      p.quad('steel',a[1],b[1],b[2],a[2]);
      a=b;
    }
    const u=left+3.62;
    for(const v of [north+.173,south-.173]) {
      box('steel',u,4.322,v,.275,.54,.282);
      box('lamp',u,4.484,v+Math.sign(centre-v)*.17,.68,.069,.079);
    }
  }
  for(const v of [north,south]) box('pearl',(start+end)/2,4.779,v,end-start,.469,.406);
  box('steel',(start+end)/2,5.253,centre,end-start,.202,.303);
}

// OSM stops before the enclosed section. A short recessed, unlit rear
// wall closes the view without cutting through the city ground. Even the
// west return is over 7 m beyond the last centreline sample.
function throat(p:Plot,portal:Portal) {
  const {end,north,south}=portal,{box}=section(p,portal);
  const span=south-north,centre=(north+south)/2;
  box('curb',end-4.252,5.036,centre,.226,1.312,span+.368);
  box('stone',end-2.069,5.391,centre,4.138,.284,span+.18);
  box('liner',end-2.069,4.829,centre,4.138,.854,span-.33);
  box('stone',end-.122,2.274,centre,.244,6.178,span-.24);
  box('bore',end-.257,1.84,centre,.028,5.11,span-.526);
  p.slab('liner',portal.rect(end-4.118,end-.249,north+.177,south-.177),-.833,-.644);
  box('liner',end-2.28,1.869,centre,4.06,5.114,.467);
  box('curb',end-4.255,1.885,centre,.161,5.151,.472);
  for(const side of [-1,1]) {
    const v=centre+side*(span/2-.23);
    box('liner',end-2.194,1.872,v,3.898,5.083,.132);
    for(const edge of [v-side*.072,centre+side*.234]) {
      box('stone',end-2.068,-.304,edge,3.624,.636,.236);
      box('steel',end-2.068,.022,edge,3.624,.047,.264);
    }
    for(let i=0;i<3;i++) {
      const u=end-3.68+i*1.337;
      for(const d of [.117,.386])box('lamp',u,4.383,centre+span*d*side,.637,.052,.119);
      for(const edge of [v-side*.075,centre+side*.234]) {
        box('lamp',u,.248,edge,.263,.074,.054);
        box('steel',u,2.18,edge,.043,4.34,.079);
      }
    }
  }
}

function screen(p:Plot,portal:Portal,side:number) {
  const {north,south,flank,end}=portal,{at,box}=section(p,portal);
  const v=side<0?north:south,len=end-flank,mid=(end+flank)/2;
  const joints=Math.round(len/2.57);
  box('curb',mid,.637,v,len,2.977,.348);
  // Formwork seams in the pale lower panels and a ledge on each face.
  for(let i=1;i<5;i++) box('stone',mid,-.548+i*.535,v,len,.022,.357);
  for(let i=0;i<=joints*2;i++) {
    const u=flank+.034+(len-.068)*i/(joints*2);
    box('stone',u,.777,v,.022,2.671,.359);
  }
  box('stone',mid,2.155,v,len,.118,.422);
  box('screen',mid,3.157,v,len,1.915,.101);
  for(const y of [2.793,3.453,4.09]) box('steel',mid,y,v,len,.042,.158);
  // Pale angled deflectors turn back over the tunnel side.
  const inner=v-.307*side;
  const a=at(flank,4.086,v),b=at(end,4.086,v);
  const c=at(end,4.698,inner),d=at(flank,4.698,inner);
  p.quad('pearl',a,b,c,d);
  p.quad('pearl',d,c,b,a);
  for(let i=0;i<=joints;i++) {
    const u=flank+.063+(len-.126)*i/joints;
    box('steel',u,3.16,v,.104,1.947,.167);
    p.beam('steel',at(u,4.078,v),at(u,4.727,inner),.108,4);
  }
}

function archLamp(p:Plot,portal:Portal,u:number,v:number) {
  const {at,box}=section(p,portal);
  let foot=at(u,-.58,v);
  for(let j=1;j<=7;j++) {
    const t=j*Math.PI/14,tip=at(u,-.58+8.7*Math.sin(t),v+3.87*(1-Math.cos(t)));
    p.beam('pearl',foot,tip,.193-.112*j/7,6);
    foot=tip;
  }
  box('liner',u,8.1,v+4.07,.31,.116,.806);
  box('lamp',u,8.038,v+4.07,.253,.049,.677);
}

function lanes(p:Plot,plants:Plants) {
  const [west,east]=portals;
  // The low planting ends just before the west canopy. Linework on
  // either side follows the separate mapped approach axes.
  p.slab('curb',plantedRail,-.854,-.074);
  for(let u=west.flank+.3;u<west.start-.7;u+=.436) {
    const [x,z]=west.at(u,0);
    plants.tuft(leaf.privet,x,-.084,z,.875,.552+.091*p.random(),4,.15);
  }
  for(const side of [-1,1]) {
    for(const v of [.86,8.12]) p.strip('white',[west.at(-63,v*side),west.at(2,v*side)],-.605,.121);
    for(let u=-59;u<0;u+=8.44) {
      const [x,z]=west.at(u,side*4.56);
      p.box('white',x,-.605,z,3.63,.01,.128,west.yaw);
    }
  }
  const axis=(u:number)=>-5.35+Math.min(0,.0187*u);
  for(const d of [-3.52,3.52]) p.strip('white',[-78,0,29].map(u=>east.at(u,axis(u)+d)),-.605,.121);
  for(let u=-73;u<28;u+=8.44) {
    const [x,z]=east.at(u,axis(u));
    p.box('white',x,-.605,z,3.63,.01,.128,east.yaw+.0187);
  }
  // A narrow trimmed hedge separates the school-side screen from
  // the outside lane. The trees themselves stand east of the portal.
  for(let u=-63.5;u<west.end-.39;u+=.55) {
    const [x,z]=west.at(u,-9.92);
    plants.tuft(leaf.privet,x,-.65,z,.696,.827+.09*p.random(),4,.112);
  }
  p.line('curb',[west.at(-64,-10.12),west.at(west.end,-10.023)],-.594,.101,.212);
}

export function shangzhongPortals(p:Plot,plants:Plants) {
  p.surface('pearl','enamel',0xd7d9ce,.12,.52,.023);
  p.surface('screen','aluminium',0x61666c,.26,.63,.009);
  p.paint('liner',0x4d5351,.18,.76,.014);
  p.paint('bore',0x0b1114,.02,.96,.002);
  for(const deck of portalDecks) p.slab('asphalt-base',deck,-.874,-.648);
  for(const portal of portals) {
    louvers(p,portal);
    throat(p,portal);
    for(const side of [-1,1]) screen(p,portal,side);
  }
  const [west,east]=portals;
  lanes(p,plants);
  const row=(portal:Portal,from:number,to:number,v:number,width:number)=>{
    for(let u=from;u<to;u+=1.03){
      const [x,z]=portal.at(u,v+.108*Math.sin(u));
      plants.tuft(leaf.privet,x,-.57,z,width,.91+.15*p.random(),4,.18);
    }
  };
  row(west,-63.1,west.end-.65,10.88,2.32);
  row(east,-78.1,-14.57,-17.39,2.57);
  row(east,-78.1,29.5,-21.06,2.53);
  for(const portal of portals) {
    for(const station of [2.48,4.36])for(let v=portal.north+1;v<portal.south-.52;v+=1.44) {
      const [x,z]=portal.at(portal.end+station,v);
      plants.tuft(leaf.privet,x,-.593,z,2.42,1.3+.81*p.random(),5,.26);
    }
  }
  // White arching lamps rise from the retaining wall. No pole foot
  // projects into the motorway or either of the surface carriageways.
  for(const u of [-58,-24]) archLamp(p,west,u,west.north);
  for(const u of [-66,-32,2]) archLamp(p,east,u,east.south);
}
