import type { Lot } from './space-shanghai-block';
import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, roundedPlan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { arrivalKit, at, lobbyFloor as floor, type ArrivalKit } from './space-shanghai-map-arrival-kit';
import { mobilityServices } from './space-shanghai-map-services-mobility';
import plan from './space-shanghai-map-plan.json';

const face=-Math.PI/2;

// The east desk has a placard explaining how to ask staff for assistance.
// It sits on the low return of the existing desk, next to the ticket printer.
// The pictogram remains readable without adding glyphs to the city font.
function accessPanel({g,m,box,bar,label}:ArrivalKit) {
  const u=3.738,d=13.033,y=1.235;
  box(m.steel,u,d,1.063,.183,.407,.018);
  box(m.white,u,d,1.223,.027,.403,.304);
  box(m.blue,u+.015,d-.098,y,.006,.173,.186);
  const x=u+.021,z=d-.098;
  const line=(a:number,b:number,c:number,h:number,w=.012)=>
    bar(m.page,at(x,z+a,y+b),at(x,z+c,y+h),.005,w);
  const ring=new THREE.TorusGeometry(.041,.006,5,24,Math.PI*1.486)
    .rotateZ(1.986).rotateY(Math.PI/2);
  g.add(ring,m.page,at(x,z-.016,y-.029));
  g.add(new THREE.CircleGeometry(.015,14).rotateY(Math.PI/2),m.page,at(x+.003,z-.024,y+.057));
  line(-.022,.037,-.016,-.009,.014);
  line(-.022,.017,.013,.015);
  line(-.022,-.007,.027,-.007);
  line(.023,-.004,.047,-.054);
  line(.042,-.051,.062,-.047);
  label('咨询',u+.015,d+.094,1.281,face,.126,.051,m.dark,.005);
  label('Access',u+.015,d+.094,1.207,face,.174,.038,m.dark,.005);
  box(m.blue,u+.015,d+.095,1.158,.006,.17,.005);
  // Keep the original desk front and all of its hardware.
  label('服务台',3.992,13.812,.78,face,.584,.161,m.dark,.009);
  label('Visitor services',3.992,13.812,.557,face,1.351,.109,m.dark,.008);
}

// This is a bank of loan batteries at the end of the east desk. Slots,
// colours and availability illustrate the service, without a live QR code.
function charger({g,m,box,slab,label}:ArrivalKit) {
  const u=3.597,d=26.344;
  const base=localFace(u,-d,0);
  const cap=(w:number,l:number,b:number,h:number,mat:THREE.Material)=>{
    const points=roundedPlan(base,w,l,3.6,20);
    g.extrude({points},b,h,mat);
  };
  cap(.319,.441,floor,.043,m.steel);
  cap(.232,.336,.175,.04,m.dark);
  cap(.193,.327,.211,.527,m.white);
  cap(.266,.404,.727,.046,m.steel);
  box(m.shadow,u+.193,d,.509,.008,.424,.212);
  for(let j=0;j<6;j++) box(m.recess,u+.198,d,.452+j*.024,.008,.359,.011);
  slab(m.white,u-.243,u+.211,d-.389,d+.389,.752,1.641);
  for(const s of [-1,1]) {
    box(m.steel,u-.01,d+.385*s,1.198,.467,.021,.887);
    box(m.recess,u+.229,d+.372*s,1.037,.04,.041,.512);
  }
  cap(.256,.402,1.627,.047,m.white);
  box(m.recess,u+.212,d,1.036,.04,.728,.539);
  for(let row=0;row<3;row++) {
    const y=.871+.164*row;
    box(m.shadow,u+.238,d,y-.068,.053,.709,.023);
    for(let col=0;col<4;col++) {
      const z=d+(col-1.5)*.173;
      box(m.dark,u+.245,z,y,.036,.157,.103);
      if((row===0&&col===2)||(row===2&&col===1)) {
        box(m.steel,u+.266,z,y-.037,.013,.084,.008);
        continue;
      }
      const edge=u+.277+(row===1&&col===2?.056:0);
      box(m.grey,edge-.032,z,y,.067,.141,.077);
      box(m.white,edge+.002,z,y,.014,.138,.069);
      box(m.teal,edge+.01,z-.029,y,.004,.056,.013);
      box(m.green,edge+.011,z+.042,y+.009,.005,.013,.009);
    }
  }
  // Inset status panel with a battery symbol. No working scanner.
  box(m.recess,u+.218,d-.167,1.469,.036,.333,.228);
  box(m.blue,u+.237,d-.167,1.468,.008,.31,.203);
  const z=d-.176;
  for(const s of [-1,1]) {
    box(m.page,u+.242,z,1.466+.051*s,.005,.188,.009);
    box(m.page,u+.242,z+.089*s,1.466,.005,.009,.098);
  }
  box(m.page,u+.243,z+.098,1.465,.007,.019,.043);
  for(let j=0;j<3;j++)box(m.green,u+.243,z-.061+.041*j,1.466,.006,.033,.073);
  label('借用',u+.212,d+.179,1.505,face,.156,.063,m.dark,.006);
  label('Power bank',u+.212,d+.179,1.413,face,.264,.042,m.dark,.006);
}

export function mapServices(lots:Lot,material:MaterialFactory,font:Font) {
  const site=block('MAP east visitor services',[-680,1464],lots,material);
  const k=arrivalKit(site,font);
  mobilityServices(k);
  accessPanel(k);
  charger(k);
  const group=site.group();
  const [a,b]=plan.outline[12],[c,d]=plan.outline[13];
  const yaw=Math.atan2(b-d,c-a);
  for(const mesh of group.children as THREE.Mesh[]) mesh.geometry.rotateY(yaw).translate(a,0,b);
  return group;
}
