import * as THREE from 'three';
import { type Lot, type Plan, type Face, wall } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { base, bay, belt, coping, archRadius, pitch, estate, frontage, lower, middle, pair, sides, type Estate } from './space-bund-waitanyuan-kit';
import { cornice, portico, windowBay } from './space-bund-waitanyuan-front';
import { residence, WAITANYUAN_ENTRY_CLEAR_WIDTH } from './space-bund-waitanyuan-residence';
import { garden } from './space-bund-waitanyuan-garden';

const east=-4.51, west=-49.14, loggia=east-1.91;
const length=east-west;
const mid=(east+west)*.5;

// The old OSM polygon includes the raised terrace in the outline. Keeping
// that piece at parapet level lets the recessed loggia read behind both
// wings in the lawn view and retains the original frontage on the street.
function mainHouse(h:Estate) {
  const {box,m,plane,move}=h;
  const f=plane(middle,mid);
  box(f,0,(lower-.283)/2,0,frontage*2-.166,lower+.283,length-.157,m.granite);
  // bundConsulateHall retains the two side returns and opens the central stair hall.
  box(f,0,coping-.297,0,frontage*2-.134,.607,length-4.13,m.reveal);
  for(const s of pair) {
    const angle=s<0?Math.PI:0;
    const outer=s<0?west:east;
    const front=plane(middle,s<0?west-1.024:loggia,angle);
    portico(h,front,s<0);
    for(const wing of pair) {
      const u=wing*frontage;
      const cap=plane(middle+wing*(sides+2*bay),outer,angle);
      const w=4*bay;
      box(cap,0,(coping+lower)*.5,-2.861,w-.056,coping-lower,4.461,m.reveal);
      for (let j=0;j<4;j++) {
        const opening=move(cap,(j-1.5)*bay);
        windowBay(h,opening,bay,false,false,j+4+(wing+1)*2,j===2&&s===-1);
        windowBay(h,opening,bay,true,true,j+6+(s+1)*3,j===1&&wing===-1);
      }
      cornice(h,cap,w,belt,false);
      cornice(h,cap,w,coping,true);
      box(cap,0,lower-.146,-.27,w,.316,.664,m.rail);
      box(cap,0,.493,-.296,w,1.061,.63,m.granite);
      const extent=s===1 ? east-loggia:1.024;
      const edge=plane(middle+wing*sides,outer-s*extent*.5,wing*s*Math.PI/2);
      box(edge,0,(coping+lower)/2,-.251,extent,coping-lower,.471,m.ashlar);
      cornice(h,edge,extent,belt,false);
      cornice(h,edge,extent,coping,true);
      // Downpipes return to the inside corners rather than crossing windows.
      const at=plane(middle+wing*(sides+(s<0?.166:-.162)),outer-s*extent+.108*s);
      h.rod(at,[0,.481,0],[0,coping+.043,0],.122,m.copper,true);
      for (const v of [1.14,4.86,7.54,10.83])box(at,0,v,0,.187,.067,.243,m.bronze);
      box(f,u*.996,(coping-.48)*.5,s*length*.49,.434,coping+.288,.876,m.ashlar);
    }
  }
  for(const sign of pair) {
    const flank=plane(middle+sign*frontage,mid,-sign*Math.PI/2);
    const n=13,step=length/n;
    for (let j=0;j<n;j++){
      const aperture=move(flank,(j-(n-1)*.5)*step);
      const centre=j>3&&j<9;
      if(sign>0 && j===1) {
        box(aperture,0,(coping+lower)*.5,-.289,step,coping-lower,.573,m.ashlar);
        continue;
      }
      for(const upper of [false,true]) windowBay(h,aperture,step,upper,!centre&&upper,j+15,((j+1)*5+Number(upper))%8===2);
    }
    box(flank,0,lower-.15,-.191,length,.277,.524,m.rail);
    box(flank,0,.46,-.216,length,1.068,.482,m.granite);
    cornice(h,flank,length,belt,false);
    cornice(h,flank,length,coping,true);
    for (const side of pair) {
      const x=side*(length/2-.228);
      h.rod(flank,[x,.423,.14],[x,coping,.14],.135,m.copper,true);
      for(const y of [1.134,3.082,5.46,9.219])box(flank,x,y,.103,.168,.079,.293,m.copper);
    }
  }
}

// Low palms in glazed tubs. Each drooping frond is made of paired,
// outward-facing pins on a continuous rib, with the top buds still furled.
function terracePalm(h:Estate,f:Face,x:number,z:number) {
  const {g,m,rod,lathe}=h;
  const y=lower+.046;
  lathe(f,x,y,z,[[.492,.012],[.531,.086],[.484,.183],[.586,.63],[.645,.722],
    [.644,.803],[.528,.813],[.51,.721]],m.pots,12);
  lathe(f,x,y,z,[[.099,.669],[.115,1.463],[.082,2.183],[.165,2.231]],m.bark,9);
  const leaves:number[]=[];
  for(let j=0;j<21;j++) {
    const a=j*2.4, b=.386+.72*(j%7)/6, c=Math.cos(a), s=Math.sin(a);
    const d=(u:number,t=0):[number,number,number]=>[x+c*u*b+t*s,
      y+2.147+1.58*u*(1.19-.396*b)-1.337*u*u*b-Math.abs(t)*.68,z+s*u*b-t*c];
    for(let k=0;k<3;k++)rod(f,d(k/3),d((k+1)/3),.018,m.young);
    for(let k=0;k<12;k++) {
      const u=.073+k*.071;
      for(const side of pair) {
        const w=(.124+.108*Math.sin(u*3.14))*(1-.38*u);
        const tip=d(u+.21,side*w);
        tip[1]-=.103+.038*Math.sin(k+j*2.318);
        leaves.push(...f(...d(u)),...f(...d(u+.066)),...f(...tip));
      }
    }
  }
  const fans=new THREE.BufferGeometry();
  fans.setAttribute('position',new THREE.Float32BufferAttribute(leaves,3));
  fans.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(leaves.length/3*2),2));
  fans.computeVertexNormals();
  g.add(fans,m.hedge);

}

function terrace(h:Estate) {
  const {m,box,plane,rod,lathe}=h;
  const wall=plane(middle,loggia);
  const depth=-loggia+.037, width=20.202;
  box(wall,0,(lower-.187)*.5,depth*.5,width,lower+.187,depth,m.granite);
  box(wall,0,lower+.022,depth*.5,width+.054,.046,depth+.087,m.path);
  const plank=(width-2.288)/103;
  for(let j=-51;j<=51;j++)box(wall,j*plank,lower+.052,depth*.5,
    plank-.007,.016,depth-.488,m.bark);
  box(wall,0,lower-.126,depth,width+.19,.148,.182,m.carved);
  box(wall,0,lower+.642,depth-.072,width+.099,.127,.288,m.carved);
  for(let j=-11;j<=11;j++) {
    const u=j*(width-.296)/22;
    for (const s of pair)box(wall,u+s*.083,lower+.318,depth-.071,.108,.559,.235,m.rail);
    if (j%3===1)box(wall,u,lower+.329,depth-.064,.098,.552,.161,m.carved);
  }
  for(const s of pair) {
    // Both flights descend towards the lawn. The handrails return
    // perpendicular to the terrace, flanking the stone risers.
    const run=2.499;
    const landing=depth-run;
    const side=plane(middle+s*(width/2+1.446),loggia);
    box(side,0,.514,landing-1.084,2.892,1.25,2.184,m.granite);
    box(side,0,lower+.021,landing-1.075,2.892,.056,2.153,m.path);
    for(let j=0;j<7;j++) {
      const step=run/7,d=landing+j*step,top=lower+.044-.165*j;
      box(side,0,(top-.114)*.5,d+step/2,2.724,top+.114,step+.004,m.granite);
      box(side,0,top-.015,d+step,2.739,.051,.093,m.carved);
    }
    for(const t of pair) {
      const x=t*1.37;
      box(side,x,.536,depth-2.24,.213,1.234,4.49,m.granite);
      box(side,x,lower+.055,depth-2.24,.233,.082,4.524,m.carved);
      box(side,x,lower+.649,depth-2.24,.257,.121,4.535,m.carved);
      for(let n=0;n<6;n++)box(side,x,lower+.344,depth-.14-.836*n,.201,.586,.219,m.rail);
    }
    box(side,0,.038,depth+.462,2.998,.086,.923,m.path);
    terracePalm(h,wall,s*8.831,3.166);
  }
  // The glazed patio heaters stand clear of both the French doors and
  // the side stair landings. The top shade has a rolled metal edge.
  for(const u of [-6.11,0,6.11]){
    const z=5.509;
    lathe(wall,u,lower+.046,z,[[.233,.008],[.273,.046],[.225,.084],[.219,.642],[.192,.692],
      [.076,.716],[.047,.783],[.045,1.694],[.107,1.759],[.101,1.94],[.174,1.978]],m.copper,10);
    lathe(wall,u,lower+.046,z,[[.107,1.894],[.162,1.941],[.162,2.145],[.189,2.171]],m.bronze,10);
    lathe(wall,u,lower+.046,z,[[.161,2.099],[.527,2.157],[.528,2.192],[.163,2.256],[.031,2.26]],m.granite,16);
  }
  for(const s of pair)for (let k=0;k<2;k++) {
    const x=s*(3.053+k*3.36);
    box(wall,x,lower+.744,depth-.098,2.62,.201,.232,m.pots);
    for(let i=0;i<11;i++) {
      const p=x+.239*(i-5);
      h.ellipsoid(wall,p,lower+.842+.021*Math.sin(i*3.7),depth-.073,.177,.126,.154,m.young,1);
    }
  }
  // Small terrace tables and bent metal chairs in the arcade.
  for (const x of [-5.46,-1.93,1.93,5.46]) {
    const y=lower+.059,z=3.69;
    lathe(wall,x,y,z,[[.23,.013],[.228,.055],[.068,.12],[.059,.702],[.286,.724]],m.gate,8);
    h.g.add(new THREE.CylinderGeometry(.529,.516,.057,20),m.carved,wall(x,y+.762,z));
    for (const side of pair) {
      const p=x+side*.831;
      box(wall,p,y+.441,z,.433,.046,.436,m.pots);
      for(const k of pair) {
        for(const t of pair)rod(wall,[p+t*.197,y,z+k*.195],[p+t*.163,y+.431,z+k*.165],.028,m.gate,true);
        rod(wall,[p+side*.165,y+.431,z+k*.165],[p+side*.243,y+.914,z+k*.184],.03,m.gate,true);
      }
      for(const n of [.67,.778,.9])rod(wall,[p+side*.227,y+n,z-.18],[p+side*.227,y+n,z+.18],.023,m.gate);
    }
  }
  const westPorch=plane(middle,west-1.024,Math.PI);
  for(let j=0;j<7;j++){
    const height=lower-j*.164,d=(j+.5)*.338,w=9.71+j*.273;
    box(westPorch,0,height*.5-.031,d,w,height+.062,.335,m.granite);
    box(westPorch,0,height-.016,d+.126,w+.068,.044,.116,m.carved);
  }
}

function roof(h:Estate) {
  const {g,place,plane,m,box,rod}=h;
  const ridge=coping+3.21;
  const f=plane(middle,0);
  // Three pitched ranges around the glazed light well. Return hips share
  // the exact long valleys of the main east roof. A few paired flues rise
  // along either ridge as seen from the creek.
  const run=(left:number,right:number,back:number,front:number,hip:number,y:number,top:number) => {
    const ring=(d:number):Plan=>[
      [left+d,back+d],[right-d,back+d],[right-d,front-d],[left+d,front-d],
    ].map(([x,z])=>[-x-middle,-z]);
    const a=ring(0),b=ring(hip);
    wall(g,a,y+base,top+base,m.tiles,b);
    g.extrude({points:b},top+base-.054,.051,m.tiles);
    for(let j=0;j<4;j++) {
      const i=(j+1)%4;
      g.beam([a[j][0],y+base,a[j][1]],[b[j][0],top+base,b[j][1]],.165,m.tiles,.165,true);
      g.beam([b[j][0],top+base,b[j][1]],[b[i][0],top+base,b[i][1]],.174,m.tiles,.174,true);
    }
  };
  box(f,0,coping+.083,mid,43.275,.212,length+1.314,m.tiles);
  box(f,0,coping+.104,west-.685,23.782,.205,2.254,m.tiles);
  run(-21.78,21.78,-21.446,east+.609,8.287,coping+.166,ridge);
  for(const s of pair) {
    const x=s*15.989;
    run(x-5.783,x+5.783,-37.85,-13.779,5.545,coping+.169,ridge-.307);
    run(x-5.736,x+5.736,-13.788,east+.673,4.705,coping+.171,ridge-.91);
  }
  // The two western corners are low service decks. Their short parapets
  // follow the original gutter line. Keep the barrels of the skylight
  // clear of the ventilation ducts in a vertical view.
  run(-10.77,10.77,west-1.686,-38.992,5.227,coping+.164,ridge-.534);
  for(const s of pair) {
    const x=s*16.165;
    box(f,x,12.085,-43.17,11.014,.349,12.93,m.granite);
    box(f,x,12.47,-49.598,11.089,.569,.193,m.rail);
    box(f,x,12.803,-49.598,11.197,.12,.29,m.copper);
    box(f,s*21.518,12.47,-43.252,.209,.568,12.86,m.rail);
    box(f,s*21.518,12.801,-43.252,.301,.126,12.932,m.copper);
    box(f,s*10.917,12.354,-43.576,.223,.269,11.412,m.tiles);
    for (let i=0;i<(s<0?4:2);i++) {
      const x=s*(12.772+i*1.815);
      box(f,x,12.378,-47.343,1.741,.219,1.886,m.copper);
      box(f,x,12.956,-47.343,1.664,.963,1.803,m.carved);
      box(f,x,13.471,-47.343,1.692,.098,1.824,m.granite);
      box(f,x,12.989,-46.425,1.494,.783,.043,m.reveal);
      for(let b=0;b<8;b++)box(f,x,12.653+b*.093,-46.397,1.461,.027,.056,m.rail);
      g.add(new THREE.CylinderGeometry(.568,.568,.042,16),m.reveal,f(x,13.54,-47.343));
      for(let b=-3;b<=3;b++)box(f,x+b*.14,13.572,-47.343,.021,.025,
        2*Math.sqrt(.568**2-(.14*b)**2),m.granite);
      rod(f,[x,12.445,-46.55],[x,12.445,-45.849],.12,m.copper,true);
    }
    rod(f,[x-s*4.853,12.443,-45.853],[x+s*2.351,12.443,-45.853],.146,m.copper,true);
    box(f,x-s*3.807,12.598,-41.69,1.012,.71,7.743,m.granite);
    for(let i=0;i<7;i++)box(f,x-s*3.807,12.954,-45.354+i*1.137,1.052,.05,.061,m.copper);
  }
  const sky=plane(middle,-29.12);
  box(sky,0,12.28,0,20.71,1.162,16.546,m.granite);
  box(sky,0,12.888,0,20.714,.074,16.544,m.granite);
  box(sky,0,13.074,-.145,14.71,.423,8.914,m.rail);
  const positions=Array.from({length:15},(_,j)=>j*.641-4.487);
  const crown=(z:number)=>13.281+1.383*Math.sqrt(Math.max(0,1-(z/4.501)**2));
  for (let i=1;i<positions.length;i++) {
    const z=positions[i-1],d=positions[i],a=crown(z),b=crown(d);
    const strip=new THREE.BoxGeometry(14.297,.063,Math.hypot(d-z,b-a)).rotateX(-Math.atan2(b-a,d-z));
    g.add(strip,m.clear,sky(0,(a+b)/2,(z+d)/2));
    if(i%2)rod(sky,[-7.125,a+.04,z],[7.125,a+.04,z],.045,m.copper);
    for(let j=-4;j<=4;j++)rod(sky,[j*1.783,a+.039,z],[j*1.783,b+.039,d],.062,m.copper);
  }
  for (const x of pair) {
    const end=plane(middle+7.121*x,-29.12,-x*Math.PI/2);
    h.slab(end,[[-4.51,13.25],...positions.map((z):[number,number]=>[z,crown(z)]),[4.51,13.25]],-.038,.059,m.clear);
  }
  for(const s of pair) {
    for(const [x,z,y] of [[7.821,-12.37,16.662],[15.832,-20.312,16.116],[15.644,-31.831,16.027],[8.951,-44.401,15.792]]) {
      box(f,s*x,(y+12)/2,z,1.603,y-12,.803,m.ashlar);
      box(f,s*x,y-.286,z,1.744,.113,.928,m.rail);
      box(f,s*x,y-.017,z,1.904,.181,1.073,m.granite);
      for (const t of pair)box(f,s*x+t*.397,y+.081,z,.539,.031,.509,m.dark);
    }
    const x=s*(frontage+.472);
    g.beam(place(middle+x,coping+.123,west),place(middle+x,coping+.123,east),.135,m.copper,.131,true);
  }
}

// OSM ways 160152535 and 160152533 share an existing Blender root. Do
// not generate a second generic mass beneath the elevated galleries.
export function waitanyuan(lots:Lot,material:MaterialFactory) {
  const h=estate(lots,material);
  mainHouse(h);
  terrace(h);
  roof(h);
  if(lots.has('way/160152533'))residence(h);
  garden(h);
  const estateRoot=h.group();
  // Geometry, frame metadata and Blender's review pass share the five
  // openings and the complete two-wing elevation, not one OSM wall edge.
  Object.assign(estateRoot.userData, {
    frontage:2*frontage, groundBayPitch:pitch, groundOpeningWidth:2*archRadius,
    facadeLighting:{width:2*frontage, height:coping},
    spaceWalkClearance:{entryWidth:WAITANYUAN_ENTRY_CLEAR_WIDTH, doorLeaves:'jamb-open', thresholdHeight:.086},
    reconstruction:'Former British Consulate compound. Arcade, timber shutters, residence and landscaped grounds from photographs. Estimated dimensions.',
  });
  return estateRoot;
}
