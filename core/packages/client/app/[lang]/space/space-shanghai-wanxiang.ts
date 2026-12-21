import * as THREE from 'three';
import { belt, block, front, length, localFace, panel, planPoint, sides, wall, type Lot, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { retailFinishes } from './space-shanghai-ifc-mall';
import { apron } from './space-shanghai-plaza';
import { plantMaterial, tree } from './space-shanghai-planting';
import { entrance, guardRail } from './space-shanghai-retail';
import { airHandler } from './space-shanghai-roofs';

// gmp's west elevation shows ten bays, eight pairs of floors, a blind
// attic, and a triple-height hall. The circular core stays inside the box.
export function wanxiang(lots: Lot, material: MaterialFactory) {
  const { g, group, outline, finish } = block('Wanxiang Plaza', [-537.1,1529.05], lots, material);
  const frame = localFace(0,0,-26*Math.PI/180);
  const plan = (coords: Plan) => coords.map(([x,z]) => planPoint(frame,x,z));
  const stone = exteriorFinish(finish('pale stone',0xe1dfd9,.068,.553,.185),'ashlar');
  const jamb = finish('shadow reveal',0x736c64,.073,.614,.069);
  const glass = curtain(finish('insulated units',0x394e60,.455,.227,.001),'wanxiang');
  const bronze = exteriorFinish(finish('ventilator grilles',0x544941,.653,.328,.033),'bronze');
  const transom = finish('powder coating',0x232124,.436,.336,.039);
  const top = finish('roof',0x837d76,.112,.69,.094);
  const hedge = finish('clipped holly',0x46552b,.023,.788,.067);
  const leaves = plantMaterial(finish('white fig sprays',0xffffff,0,.81,.02));
  const kit = retailFinishes(finish);
  const { steel, warm, clear, paving, dark } = kit;
  const podium = outline(520990203);
  const hall = 14.37, pitch = 7.226, attic = hall+pitch*8;
  const tower = plan([[-19.365,-17.754],[19.365,-17.754],[19.365,17.754],[-19.365,17.754]]);
  const core = plan([[-18.5,-16.889],[18.5,-16.889],[18.5,16.889],[-18.5,16.889]]);
  wall(g,core,hall-.2,attic+.2,glass);
  wall(g,core,0,hall-.2,kit.glass);
  g.extrude({points:tower},attic-.05,77.73-attic,stone);
  g.extrude({points:core},77.662,.134,top);
  belt(g,tower,78.339,1.322,.341,stone,-.17);
  belt(g,tower,78.943,.111,.412,steel,-.15);
  panel(g,frame,[14,.54,18],[1,78,0],jamb);
  for(const u of [-8,9]) for(const d of [-9,0,9]) airHandler(g,frame,u,77.79,d,5.52,1.03,2.41,steel,dark);
  sides(tower,(a,b,side,w)=>{
    const face=front(a,b);
    const step=(w-1.321)/10;
    // A return, a face stone and an intrados share the same axes. Keep
    // the thinner intermediate slab behind the leading edge of the jamb.
    for(let j=0;j<=10;j++){
      const u=step*(j-5), edge=j===0||j===10;
      const x=edge ? u+Math.sign(u)*.102 : u;
      const breadth=edge?1.107:.897;
      panel(g,face,[breadth,attic,.91],[x,attic/2,-.504],jamb);
      panel(g,face,[breadth,attic,.158],[x,attic/2,-.032],stone);
      if(j===10)continue;
      const v=u+step-.714;
      panel(g,face,[.524,attic-hall,.103],[v,(attic+hall)/2,-.794],bronze);
      panel(g,face,[.079,attic-hall,.15],[v-.292,(attic+hall)/2,-.761],transom);
      panel(g,face,[.088,hall,.214],[u+step*.5,hall/2,-.797],transom);
    }
    for(let i=0;i<=8;i++){
      const y=hall+i*pitch;
      panel(g,face,[w-.078,.93,.868],[0,y,-.457],jamb);
      panel(g,face,[w-.031,.912,.154],[0,y,-.011],stone);
      if(i<8) {
        panel(g,face,[w-1.6,.465,.15],[0,y+pitch/2,-.751],transom);
        for(const offset of [-.52,.52])panel(g,face,[w-1.6,.061,.089],[0,y+pitch/2+offset,-.7],transom);
      }
    }
    for(const h of [4.87,9.44])panel(g,face,[w-1,.157,.173],[0,h,-.779],transom);
    panel(g,face,[w-.08,.532,.892],[0,.312,-.417],stone);
    if(side===1||side===0){
      for(let i=0;i<10;i++)panel(g,face,[2.1,.08,.17],[step*(i-4.5),.598,-.143],warm);
    }
  });

  // The two wings of the L sit around the south corner. Cut the glazed
  // lobby on a diagonal and let the stone order turn in front of it.
  apron(g,frame,paving,-44.813,22.08,-21.96,41.469,.16,7.397,39,8);
  apron(g,frame,paving,-48.79,-44.73,-17.95,40.92,.094,8.07,38,8);
  apron(g,frame,paving,-43.75,-20.53,41.45,42.39,.082,11.68,43,4);
  apron(g,frame,paving,22.05,31.842,-18.69,39.71,.113,9.01,32.2,3);
  for (let i=0;i<17;i++) {
    const d=-16.2+3.29*i;
    panel(g,frame,[5.07,.038,.101],[28.91,.134,d],kit.white);
    panel(g,frame,[.201,.16,1.64],[27.2,.18,d+1.631],jamb);
  }
  const lobby=plan([[-36.92,-2.53],[-19.11,-2.53],[-19.11,17.62],[4.167,17.62],
    [4.167,37.571],[-18.87,37.571],[-36.92,19.52]]);
  wall(g,lobby,.16,hall-.71,kit.glass);
  sides(lobby,(a,b,i,w)=>{
    if(i===1||i===2)return;
    const face=front(a,b);
    const n=Math.round(w/1.75);
    for(let j=0;j<=n;j++)panel(g,face,[.118,13.1,.194],[(j/n-.5)*w,6.667,.062],transom);
    for(const y of [.31,4.3,8.95,12.86])panel(g,face,[w,.152,.221],[0,y,.097],transom);
    if(i===5){
      entrance(g,face,.158,8.29,3,3.6,3.96,kit);
      for(const sign of [-1,1]){
        const centre=face(sign*7.16,1.957,1.29);
        g.add(new THREE.CylinderGeometry(1.781,1.781,3.59,24,1,true),clear,centre);
        for(const y of [.246,3.74])g.add(new THREE.CylinderGeometry(1.82,1.82,.176,24),steel,face(sign*7.16,y,1.29));
        for(const angle of [.3,1.871]){
          const spindle=localFace(centre[0],centre[2],angle);
          panel(g,spindle,[3.41,3.46,.054],[0,1.946,0],clear);
          for(const u of [-1.69,1.69])panel(g,spindle,[.077,3.52,.061],[u,1.963,0],steel);
        }
      }
    }
  });
  g.extrude({points:podium},12.811,1.115,stone);
  g.extrude({points:podium},13.898,.182,top);
  for(let i=0;i<4;i++){
    const a=podium[i+1], b=podium[i],face=front(a,b),w=length(a,b);
    const n=[5,12,12,6][i];
    panel(g,face,[w,1.731,.483],[0,13.608,-.237],stone);
    for(let j=0;j<n;j++){
      // The main corner has two open spans on each side for drop-off.
      if((i===2 && (j===1||j===3))||(i===1&&(j===11||j===9)))continue;
      const u=((j+.16)/n-.5)*w;
      panel(g,face,[1.046,12.702,1.074],[u,6.48,-.59],stone);
      panel(g,face,[.667,.07,.263],[u,.213,.089],warm);
      panel(g,face,[.47,.131,.475],[u,12.762,-1.87],warm);
    }
    guardRail(g,face,w-1.87,14.08,clear,steel,-1.07,.84);
  }
  // The skylight and planted deck are exposed from the observation ring.
  for(let i=0;i<5;i++)for(let j=0;j<4;j++){
    const u=-36.54+i*3.144, d=24.547+j*3.672;
    panel(g,frame,[3.116,.274,3.643],[u,14.215,d],transom);
    panel(g,frame,[2.986,.098,3.539],[u,14.381,d],kit.grey);
  }
  panel(g,frame,[11.58,.235,21.04],[-29.47,14.191,10.37],hedge);
  for(let j=0;j<4;j++){
    const u=-17.9+j*5.86;
    panel(g,frame,[4.22,.522,14.18],[u,14.325,27.916],stone);
    panel(g,frame,[3.857,.54,13.844],[u,14.848,27.916],hedge);
    for(const v of [23.8,28,32.2])tree(g,frame(u,15.05,v),1.813,1.264,dark,leaves);
  }
  for(const d of [-9,4,17,30]){
    panel(g,frame,[2.24,.46,8.3],[-42.21,.361,d],jamb);
    panel(g,frame,[2.03,.58,8.14],[-42.21,.843,d],hedge);
  }
  for(const u of [-14.6,-10.72,-6.84,-2.96,.92,4.8]){
    panel(g,frame,[3.43,.33,.786],[u,.291,40.93],jamb);
    panel(g,frame,[3.197,.423,.652],[u,.658,40.93],hedge);
  }
  for(const [u,d] of [[-39,9],[-39,17],[-15,39],[-8,39],[3,39]]){
    panel(g,frame,[1.11,.531,1.11],[u,.414,d],jamb);
    tree(g,frame(u,.528,d),3.85,1.183,dark,leaves);
  }
  for(const [u,d] of [[-46,-15],[-46,-7],[11,33],[11,22],[23.93,-12],[23.93,4],[23.93,21],[23.93,36]]){
    panel(g,frame,[1.878,.208,2.547],[u,.167,d],top);
    tree(g,frame(u,.247,d),6.86+Math.cos(u+d)*1.224,2.429,dark,leaves);
  }
  for(let i=0;i<6;i++){
    const u=-38.51+3.202*i;
    for(const y of [.412,.737]){
      g.add(new THREE.CylinderGeometry(y===.412?.087:.096,.105,y===.412?.513:.136,10),
        y===.412?steel:warm,frame(u,y,41.079));
    }
  }
  return group();
}
