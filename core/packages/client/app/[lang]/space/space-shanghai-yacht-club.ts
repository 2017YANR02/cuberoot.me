import * as THREE from 'three';
import type { CivicWorks } from './space-shanghai-civic';
import type { Vec3 } from './space-state';
import { belt, front, lettering, localFace, onFace, panel, planPoint, removeCollinearCaps, ribbon, sides, wall, wordmark,
  type Face, type Plan } from './space-shanghai-block';
import { member, railing } from './space-shanghai-walkway';
import { entrance } from './space-shanghai-retail';
import { exteriorFinish } from './space-shanghai-finishes';
import { shrub } from './space-shanghai-furnishing';
import { clubGardens } from './space-shanghai-yacht-deck';
import names from './space-shanghai-inscriptions.json';

// Positive U runs southeast in the model's XZ frame, towards the ferry.
// The long city face reads in reverse: southern core, glazed hall, lifts,
// circular pavilion and the two low terraces in the north.
const f=localFace(21.05,-3.5,42.583*Math.PI/180);
const street:Face=(u,y,d=0)=>f(-u,y,-d);
const decks=[.12,4.59,8.61,12.73,16.79,20.88,25.21];

function roundEnd(x:number,end:number,d:number,r:number,h:number):Plan {
  const points:Plan=[];
  const arc=(cx:number,cz:number,radius:number,j:number)=>{
    const count=radius>3?11:5;
    for(let i=0;i<=count;i++) {
      const a=(j+i/count)*Math.PI/2;
      points.push(planPoint(f,cx+radius*Math.cos(a),cz+radius*Math.sin(a)));
    }
  };
  arc(end-h,-d+h,h,-1);
  arc(end-h,d-h,h,0);
  arc(x+r,d-r,r,1);
  arc(x+r,-d+r,r,2);
  return points;
}

function shell(site:CivicWorks) {
  const {g,surface,finish}=site;
  const white=surface('warm-white-enamel'),navy=surface('dark-navy-metal'),steel=surface('satin-stainless');
  const glass=surface('club-glass'),joint=surface('charcoal'),clear=surface('glass-clear');
  const blue=finish('deep blue seals',0x1c2a31,.44,.162,.116);
  const deck=surface('pale-stone');
  const floors=[
    [-45.585,6.958,6.641,-46.016,7.311],
    [-45.138,6.881,6.413,-45.983,7.538],
    [-35.454,6.689,6.32,-35.887,7.437],
    [-34.747,6.557,6.328,-35.656,7.33],
    [-14.582,6.391,2.81,-35.635,7.255],
    [-13.932,5.946,2.224,-14.853,6.857],
  ];
  floors.forEach(([start,d,r,lo,e],i)=>{
    const base=decks[i], top=decks[i+1];
    const back=i===5?3.53:0;
    const cos=Math.cos(42.583*Math.PI/180),sin=Math.sin(42.583*Math.PI/180);
    const edge=roundEnd(start,45.863,d,r,.168);
    const band=roundEnd(lo,46.018,e,Math.min(e-.122,i===5?3.341:6.835),.226);
    const fascia=i===1||i===3?.759:.517;
    const stop=top-fascia;
    // Open the top storey to the green roof. Its rear glazing sits behind
    // the terrace rail under the white canopy rather than on the slab edge.
    if(back)for(let j=0;j<edge.length;j++) {
      const [x,z]=edge[j];
      const u=(x-21.05)*cos+(z+3.5)*sin;
      const v=-(x-21.05)*sin+(z+3.5)*cos;
      if(v<-2)edge[j]=planPoint(f,u,v+back*Math.min(1,(-v-2)/(d-2)));
    }
    wall(g,edge,base,stop,glass);
    sides(edge,(a,b,_,span)=>{
      const face=front(a,b),n=Math.max(1,Math.round(span/1.467));
      const p=face(0,0,.001);
      const city=(p[2]+3.5)*.7363-(p[0]-21.05)*.6767<-.001;
      for(let k=0;k<n;k++) {
        const u=(k/n-.5)*span;
        panel(g,face,[k%4===0?.121:.073,stop-base,city?.212:.114],[u,(base+stop)/2,.016],joint);
      }
      panel(g,face,[span,.106,.127],[0,base+.151,.031],steel);
      panel(g,face,[span,.079,.114],[0,stop-.735,.033],blue);
    });
    g.extrude({points:band},stop,fascia,white);
    belt(g,band,stop+.032,.097,.061,navy,.018);
    if(i===1||i===3||i===5)belt(g,band,top-.13,.056,.063,surface('warm-linear'),.024);
    if(i>=1&&i<=4){
      const rail=(u:number,z:number):Vec3=>f(u,top,z);
      const at=(z:number)=>roundEnd(lo+.175,45.833,e-.13,Math.min(e-.256,6.715),.15)
        .slice(11).map(([x,v]):Vec3=>[x,z,v]);
      const path=[rail(45.41,e-.13),...at(top).slice(1),rail(lo> -36?-14.45:-34,-e+.13)];
      railing(g,steel,path,1.061,1.874,clear);
    }
    // On the city side the dark spandrels align with each window column.
    if(i!==5)panel(g,street,[37.496,fascia+.117,.207],[-12.635,top-.5*fascia,e+.072],blue);
    if(i===5) {
      g.extrude({points:roundEnd(lo+.147,45.882,e-.168,3.23,.167)},top-.02,.087,deck);
      railing(g,steel,[...band,band[0]].map(([x,z])=>[x,top,z]),1.122,1.785,clear);
    }
  });
  // A nearly black rectangular end face and an exposed aluminium vent bank.
  panel(g,f,[14.775,26.228,14.676],[38.831,13.218,0],blue);
  const end:Face=(u,y,d=0)=>f(46.231+d,y,-u);
  const sidesToSky:[Face,number,number][]=[
    [(u,y,d=0)=>street(-38.831+u,y,7.39+d),14.622,0],
    [(u,y,d=0)=>f(38.831+u,y,7.39+d),14.622,0],[end,14.566,1],
  ];
  for(const [face,w,service] of sidesToSky) {
    for(let i=0;i<6;i++) {
      const b=decks[i]+.113,t=decks[i+1]-.51;
      const line=[planPoint(face,w/2),planPoint(face,-w/2)];
      wall(g,line,b,t,surface('ferry-glass'),line,false);
      for(let j=0;j<11;j++)panel(g,face,[.081,t-b,.123],[w*(j/10-.5),(t+b)/2,.017],joint);
      panel(g,face,[w,.095,.129],[0,t-.764,.008],joint);
      panel(g,face,[w,.595,.098],[0,t+.291,.004],navy);
    }
    if(service) {
      panel(g,face,[11.827,24.691,.196],[1.274,12.586,.16],white);
      panel(g,face,[11.391,19.785,.217],[1.274,14.241,.196],surface('vent-louvre'));
    }
  }
  panel(g,f,[9.775,1.763,8.43],[38.742,26.941,1.11],surface('vent-louvre'));
  panel(g,f,[9.936,.148,8.667],[38.742,27.879,1.11],white);
  for(const s of [-1,1]) {
    const face:Face=(u,y,out=0)=>f(3.614+s*u,y,7.026*s+s*out);
    entrance(g,face,s>0?1.05:.152,6.974,3,2.296,1.491,
      {steel,clear,door:glass,dark:joint,lamps:surface('warm-linear')});
  }
}

function insignia({g,surface,font}:CivicWorks) {
  const enamel=surface('white-steel-girder'),gold=surface('light-brass-letter'),black=surface('charcoal');
  const mast:Face=(u,y,d=0)=>street(9.876+u,y,8.019+d);
  panel(g,mast,[6.966,25.148,3.741],[0,12.924,-1.816],enamel);
  for (let i=0;i<9;i++)panel(g,mast,[6.914,.031,.056],[0,9.246+1.856*i,.069],surface('satin-stainless'));
  panel(g,mast,[4.217,16.965,1.984],[5.582,16.736,-1.705],enamel);
  panel(g,mast,[.327,16.963,.336],[3.584,16.707,-.074],black);
  for(const side of [-1,1])panel(g,mast,[.092,16.24,.115],[side*3.295,16.852,.114],gold);
  const sail=(x:number,b:number,w:number,h:number,tack:number)=>{
    const shape=new THREE.Shape();
    shape.moveTo(x,b);
    shape.lineTo(x+w,b+.153);
    shape.quadraticCurveTo(x+w*.128,b+h*.479,x+tack,b+h);
    shape.quadraticCurveTo(x+tack*.767,b+h*.466,x,b);
    onFace(g,mast,new THREE.ExtrudeGeometry(shape,{depth:.173,bevelEnabled:false}).translate(0,0,.152),gold);
  };
  sail(-.674,20.224,2.245,2.887,.613);
  sail(-1.576,20.123,.694,2.1,.736);
  member(g,gold,mast(-1.835,19.997,.259),mast(1.886,20.117,.259),.096);
  wordmark(g,mast,font,names.noahsNyc,[0,18.944,.157],3.855,1.133,gold,{spacing:.083,depth:.122});
  const wing:Face=(u,y,d=0)=>street(24.381+u,y,7.491+d);
  panel(g,wing,[16.754,1.313,.499],[0,16.332,-.133],enamel);
  lettering(g,wing,font,names.noahsZh,[0,16.362,.172],11.414,1.013,gold,.135);
  const letters:Face=(u,y,d=0)=>f(7.51+u,y,d+7.484);
  wordmark(g,letters,font,names.marinaSign1,[0,20.576,.027],17.901,.565,enamel,{weight:.004,depth:.081});
}

function forecourt(site:CivicWorks) {
  const {g,finish,surface,font}=site;
  const stone=exteriorFinish(finish('forecourt granite',0x848182,.083,.66,.093),'promenade');
  const white=surface('white-granite'),blue=surface('dark-navy-metal'),black=surface('charcoal');
  const steel=surface('satin-stainless'),lamp=surface('warm-linear'),gold=surface('light-brass-letter');
  const hall:Face=(u,y,d=0)=>street(12.621+u,y,13.677+d);
  panel(g,street,[90.989,.473,10.619],[0,-.132,12.363],stone);
  panel(g,hall,[36.551,.241,7.62],[0,.17,-2.733],surface('river-stone'));
  const outline=[planPoint(hall,18.103),planPoint(hall,-18.103),planPoint(hall,-18.103,-6.956),planPoint(hall,18.103,-6.956)];
  wall(g,outline,.297,8.071,surface('club-glass'));
  sides(outline,(a,b,_,w)=>{
    const face=front(a,b);
    const n=Math.max(1,Math.round(w/1.393));
    for(let j=0;j<n;j++)panel(g,face,[.104,7.721,.227],[(j/n-.5)*w,4.131,.028],black);
    for(const y of [.445,3.402,4.919,6.856,7.852])panel(g,face,[w,.088,.188],[0,y,.072],steel);
  });
  panel(g,hall,[36.884,.745,7.251],[0,8.153,-3.312],blue);
  panel(g,hall,[36.542,.132,7.035],[0,8.553,-3.327],white);
  panel(g,hall,[36.291,.074,1.105],[0,8.661,-5.975],surface('dark-turf'));
  panel(g,hall,[36.291,.073,.476],[0,8.668,-.177],surface('dark-turf'));
  for(let j=0;j<=54;j++) {
    const u=-17.817+j*.657;
    shrub(site,planPoint(hall,u,-5.949),8.824,.458+.061*Math.sin(j*3.56),'boxwood');
  }
  // Readable from the elevated walk. The blue ring is set into the
  // horizontal roof, so its normal is vertical even at extreme azimuths.
  const cap=finish('roof blue',0x2866b7,.24,.412,.229);
  [...names.noahsRoof].forEach((c,j)=>{
    const geom=new THREE.ExtrudeGeometry(font.generateShapes(c,1),{depth:.115,bevelEnabled:false,curveSegments:5});
    removeCollinearCaps(geom);
    geom.computeBoundingBox();
    const box=geom.boundingBox!,size=box.getSize(new THREE.Vector3());
    const middle=box.getCenter(new THREE.Vector3());
    geom.translate(-middle.x,-middle.y,0).scale(3.686/size.x,4.247/size.y,1).rotateX(-Math.PI/2);
    g.add(geom.rotateY(Math.PI-42.583*Math.PI/180),j===1?cap:black,hall((j-2)*4.422,8.636,-2.922));
  });
  const entry:Face=(u,y,d=0)=>hall(u-5.019,y,d);
  entrance(g,entry,.314,8.311,3,3.207,3.24,{steel,dark:black,clear:surface('glass-clear'),door:surface('club-glass'),lamps:lamp});
  panel(g,entry,[4.983,.137,5.427],[0,.247,2.75],surface('dark-burgundy'));
  for(const side of [-1,1]) {
    for(let i=0;i<4;i++) {
      const x=side*2.41,d=1.426+i*1.184;
      member(g,gold,entry(x,.293,d),entry(x,1.41,d),.084,.084,true);
      g.add(new THREE.SphereGeometry(.098,9,5),gold,entry(x,1.437,d));
      if(i===0)continue;
      member(g,surface('parasol-burgundy'),entry(x,1.253,d),entry(x,1.098,d-.592),.054);
      member(g,surface('parasol-burgundy'),entry(x,1.098,d-.592),entry(x,1.253,d-1.184),.054);
    }
    for(let j=0;j<5;j++) {
      const base=side*(3.989+j*1.38), top=side*(4.84+j*1.474);
      member(g,steel,entry(base,3.971,.161),entry(top,4.425,3.148),.113,.168);
      member(g,gold,entry(base,3.935,.253),entry(top,4.366,3.111),.044);
    }
    const row=(v:number)=>[3.921,9.884].map(x=>entry(x*side,3.957+v*.144,v));
    const a=row(.082),b=row(3.184);
    ribbon(g,side>0?a:b,side>0?b:a,surface('glass-clear'));
  }
}

export function yachtClub(site:CivicWorks) {
  shell(site);
  forecourt(site);
  insignia(site);
  clubGardens(site,f);
}
