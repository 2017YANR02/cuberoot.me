import * as THREE from 'three';
import { type Atelier,both,pi,soffit,topCeiling } from './space-shanghai-bund-33-hall-kit';
import { arcadeDoor,entry,openings,rise,station,terraceDoor } from './space-shanghai-bund-33-hall-layout';

function frenchDoors(k:Atelier,r:number,sill:number,head:number) {
  const {m,bar,place,pane,trim,disc,add}=k;
  const transom=sill+2.61;
  const height=transom-sill-.074;
  const width=r-.113;
  for(const s of both) {
    bar(m.walnut,s*(r-.061),.5*(sill+head),-.352,.125,head-sill+.035,.195);
    bar(m.gold,s*(r-.128),.5*(sill+head),-.451,.012,head-sill,.015);
    for(const y of [.28,1.31,2.31])disc(m.gold,s*width,sill+y,-.472,.022,.162,.022,1,8);
    // Each leaf pivots inward on its own hinge. The fixed upper light is
    // separate, leaving a full-height through opening even to collision rays.
    place(s*width,sill,-.487,s*1.448,()=>{
      const x=-s*width/2;
      trim(m.walnut,x,height/2+.006,0,width,height,.079,.079);
      bar(m.walnut,x,.264,0,width-.113,.394,.075);
      for(const t of both)trim(m.maple,x,.268,t*.042,width-.219,.29,.028,.021);
      for(const y of [.482,1.035,1.55,2.041])bar(m.walnut,x,y,0,width-.147,.039,.048);
      bar(m.walnut,x,1.464,-.005,.029,1.971,.052);
      pane(x,1.464,0,width-.135,1.986);
      const latch=-s*(width-.069);
      for(const t of both) {
        bar(m.gold,latch,1.113,.046*t,.057,.303,.027);
        bar(m.gold,latch+s*.059,1.128,.096*t,.143,.024,.032);
        bar(m.gold,latch,1.128,.076*t,.026,.033,.056);
      }
    });
  }
  for (const y of [transom-.029,head-.029])
    bar(m.walnut,0,y,-.333,r*2-.107,.11,.138);
  const ht=head-transom-.046;
  pane(0,(transom+head)/2,-.346,2*r-.172,ht);
  for(const x of [-.471,0,.471])bar(m.walnut,x*r,.5*(transom+head),-.341,x?.035:.072,ht,.084);
  bar(m.walnut,0,.5*(transom+head),-.335,2*r-.195,.041,.088);
  if(sill>4) {
    bar(m.shell,0,sill-.072,-.286,2*r+.032,.139,.61);
    add(m.gold,new THREE.CylinderGeometry(.014,.014,2*r,8).rotateZ(pi/2),0,sill-.012,-.001);
  }
}

function drapes(k:Atelier,r:number,y:number) {
  const {m,bar,strip}=k;
  bar(m.walnut,0,y-.174,-.753,2*r+1.092,.283,.412);
  bar(m.ochre,0,y-.214,-.967,2*r+1.06,.222,.036);
  for(const level of [.108,.313])bar(m.gold,0,y-level,-.988,2*r+1.115,.027,.033);
  for(const s of both) {
    const drops=[.024,1.279,y-.302];
    for(let j=0;j<2;j++) {
      const fold=(u:number,top:boolean):[number,number,number]=>{
        const i=j+Number(top), pinch=i===1;
        const wave=2*pi*4*u+.078*i;
        return [s*(r+(pinch?.16:.081))+(.50-(pinch?.258:0))*(.5-u),
          drops[i]+(i===0?.018*Math.cos(wave):0),-.851-.06*Math.sin(wave)+(pinch?.056:-.034)];
      };
      strip(m.ochre,20,fold);
    }
    bar(m.gold,s*(r+.16),1.276,-.802,.27,.078,.154);
    k.mark(m.ochre,s*(r+.085),1.138,-.904,.041,.132,.046);
  }
}

export function windows(k:Atelier) {
  const {m,bar,pane,place}=k;
  for (const opening of openings) {
    const {x,z,yaw,r,sill,head,upper,door}=station(opening);
    place(x,0,z,yaw,()=>{
      if(door)frenchDoors(k,r,sill,head);
      else pane(0,(sill+head)/2,-.317,2*r-.044,head-sill);
      if(opening.edge===8 && !upper && door)return;
      // Recessed inner liners sit behind the original dark timber edges.
      for(const s of both) {
        bar(m.walnut,s*(r-.035),(sill+head)/2,-.53,.068,head-sill+.061,.357);
        bar(m.maple,s*(r+.033),(sill+head)/2,-.709,.129,head-sill+.137,.058);
      }
      bar(m.walnut,0,head-.009,-.527,2*r+.188,.099,.385);
      bar(m.gold,0,head+.072,-.715,2*r+.319,.044,.048);
      if(upper&&!door)bar(m.shell,0,sill-.072,-.55,2*r+.269,.115,.409);
      if(opening.edge===9 || (opening.edge===8&&!upper) ||
         opening.edge===3 || (opening.edge===6&&upper)) {
        place(0,upper?rise:0,0,0,()=>drapes(k,r,upper?topCeiling:soffit));
      }
    });
  }
  // Verify the three walking portals against the retained two-house axes.
  const doors=openings.filter(o=>o.door).map(station);
  if(!doors.some(p=>!p.upper && Math.abs(p.x-entry)<.001) ||
     !doors.some(p=>!p.upper && Math.abs(p.z-arcadeDoor)<.001) ||
     !doors.some(p=>p.upper && Math.abs(p.x-terraceDoor)<.001))
    throw Error('Waitanyuan residence door stations have shifted');
}

// The southern entrance and the turn from the steps retain a patterned
// glazed tile threshold. Only applied ornament lies above the old granite.
export function porch(k:Atelier) {
  const {m,bar,matting,place}=k;
  const y=-.029;
  bar(m.terrazzo,-1.953,y-.015,12.49,20.721,.03,2.747);
  bar(m.terrazzo,10.175,y-.014,8.957,2.411,.028,10.209);
  for(const z of [11.365,13.587]) {
    matting(m.wenge,-1.93,y+.003,z,20.587,.071);
    matting(m.maple,-1.93,y+.004,z+(z<12?.071:-.071),20.586,.035);
  }
  for(const x of [9.313,11.026]) {
    matting(m.wenge,x,y+.003,8.52,.054,8.702);
    matting(m.maple,x-.056,y+.004,8.52,.026,8.688);
  }
  for(const s of both)for(let i=0;i<24;i++){
    const x=-11.724+i*.846,z=12.492+s*.849;
    place(x,y+.003,z,pi/4,()=>{
      matting(m.shale,0,0,0,.173,.173);
      matting(m.ochre,0,.002,0,.112,.112);
    });
  }
  // Continue the coloured paving between the columns of the seven-bay
  // arcade. The border and lozenges interpret the preserved ceramic work.
  // The granite support, all seven lights and both far leaves remain.
  const axis=-9.659,run=26.548,centre=14.525+run/2,pitch=(run-.83)/7;
  bar(m.terrazzo,axis,-.056,centre,2.91,.022,run-.612);
  for(const s of both) {
    matting(m.wenge,axis+s*1.31,-.043,centre,.079,run-.73,1.49);
    matting(m.maple,axis+s*1.23,-.042,centre,.043,run-.831,1.49);
    matting(m.wenge,axis,-.043,centre+s*(run-.811)/2,2.536,.063);
    matting(m.maple,axis,-.042,centre+s*(run-.975)/2,2.386,.045);
  }
  for(let i=-3;i<=3;i++)place(axis,0,centre+i*pitch,pi/4,()=>{
    matting(m.shale,0,-.043,0,.591,.591);
    matting(m.maple,0,-.042,0,.506,.506);
    matting(m.terrazzo,0,-.041,0,.387,.387);
    for(const s of both)for(const t of both){
      matting(m.wenge,.11*s,-.04,.11*t,.105,.105);
      matting(m.maple,.29*s,-.043,.29*t,.091,.091);
    }
    matting(m.ochre,0,-.04,0,.13,.13);
  });
  // The existing east and south galleries turn at the jamb. A strip
  // of tile links the two floor finishes instead of remaking the steps.
  matting(m.terrazzo,8.709,y+.001,arcadeDoor,.632,1.88);
  bar(m.shell,entry,-.03,10.826,2.019,.063,.725);
  // The retained cornice crests 336 mm above the connecting walk.
  // Return the stone nosing with one intermediate 168 mm tread.
  bar(m.shell,-10.413,4.867,15.111,1.777,.175,.481);
  bar(m.maple,-10.413,4.943,15.351,1.781,.024,.037);
}
