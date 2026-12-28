import * as THREE from 'three';
import { front, length, offsetPoint, onFace, planPoint, between, type Face, type Plan } from './space-shanghai-block';
import { court, courtReveal, flat, offices, pavement, quarters, signs, terrace, threshold, trading, turn, type PostOffice } from './space-shanghai-bund-post-kit';
import { stairwell } from './space-shanghai-bund-post-stairs';

// The building's U opens toward the party wall. Do not cover the old
// marshalling yard with upper floor plates. The barrel lantern has its own
// perimeter, clear of both the roof garden and the public stairwell.
export function postFloors(k: PostOffice) {
  const {g,ring,m,door,box}=k;
  g.extrude({points:ring},0,pavement,m.granite);
  // Keep the slab edges inside the glazed spandrels and brick reveals. A
  // slab extruded to the OSM line would replace the copper panels with a
  // stripe of marble and coincide with the interior brickwork.
  const perimeter=[ring.at(-1)!,...ring,ring[0]];
  const inset=ring.map((_,i)=>offsetPoint(perimeter,i+1,-.438));
  const opening:Plan=court.map(([x,z],i)=>[
    x+(i===0||i===3?-.164:.161), z+(i<2?-courtReveal:courtReveal),
  ]);
  const raised:Plan=[...inset.slice(0,3),[-41,-61.636],[-41,-42],...court.slice(1),court[0],
    [-48,-42],[-48,-61.638],...inset.slice(3)];
  box(door,0,.627,-.268,3.488,.906,.563,m.marble);
  g.extrude({points:raised},pavement-.03,threshold-pavement+.03,m.marble);
  g.extrude({points:inset,holes:[opening,stairwell(door)]},trading-.336,.336,m.marble);
  for(const [y,h] of [[offices,.287],[quarters,.348],[terrace,.517]])
    g.extrude({points:y===terrace?ring:inset,holes:[opening]},y-h,h,y===offices?m.white:m.stone);
  // West party wall: all thickness within the postal lot. Adjacent
  // way/744268775 retains its own independent footprint and roof.
  const west=front(ring[5],ring[4]),w=length(ring[5],ring[4]);
  box(west,0,10.66,-.328,w-.157,20.924,.544,m.brick);
  box(west,0,20.832,-.34,w-.32,.258,.643,m.light);
  // Partition the public rooms from the unmodelled administrative areas.
  box(flat,-77.236,8.714,-9.915,.477,5.47,17.59,m.white);
  box(flat,-68.18,10.615,-30.47,.41,20.889,23.135,m.brick);
  box(flat,-10.83,10.619,-30.475,.403,20.871,23.137,m.brick);
  box(flat,-69.1,8.658,-51.856,.358,5.34,20.236,m.ink);
  box(flat,2.136,8.713,-37.05,.297,5.376,34.64,m.white);
  box(flat,8.171,8.71,-19.764,12.32,5.35,.341,m.white);
  // The centre of the Tiantong Road passage is set out from the cornice
  // grid. The tile floor stays at street level through to the courtyard.
  for(const s of signs) {
    box(flat,-44.5+s*3.669,2.985,-52.11,.33,5.728,20.27,m.marble);
    box(flat,-44.5+s*3.457,1.104,-52.09,.165,1.781,20.054,m.granite);
    for(let j=0;j<5;j++) box(flat,-44.5+s*3.358,3.489,-44.24-j*3.82,.419,4.584,.512,m.light);
  }
  k.inlay([[-47.974,-62.099],[-41.034,-62.099],[-41.034,-41.926],[-47.974,-41.926]],
    pavement+.012,m.stone);
  for(const s of signs) {
    const x=-44.5+s*2.768;
    k.inlay([[x,-62.083],[x+.091,-62.083],[x+.091,-41.977],[x,-41.977]],pavement+.015,m.granite);
  }
  for(let j=0;j<4;j++) {
    box(flat,-44.5,5.709,-45.035-4.68*j,6.888,.272,.46,m.light);
    box(flat,-44.5,5.539,-45.02-4.68*j,1.137,.159,.506,m.lamp);
  }
}

function serviceRow(k: PostOffice,f: Face,span: number,n: number,start: number,gate: boolean) {
  const {sheet,m}=k;
  const pitch=span/n;
  for(let i=0;i<n;i++) {
    const x=start+(i+.5)*pitch;
    const entrance=gate&&Math.abs(x-24.13)<5.04;
    // Red machinery brick on the north facade, steel frames with individual
    // lintels. Back offices keep their occupied and unoccupied night panes.
    for(let j=0;j<4;j++) {
      if (!j&&entrance) continue;
      const y=[3.31,8.667,13.968,18.611][j],h=j===3?1.865:2.845;
      const w=pitch*(j===3?.663:.619);
      sheet(f,x,y,.027,w,h,(i*7+j*3)%6===0?m.lit:m.pane);
      sheet(f,x,y,.044,.083,h,m.metal);
      sheet(f,x,y+h*.224,.049,w,.086,m.metal);
      sheet(f,x,y+h/2+.097,.096,w+.498,.231,m.light);
      sheet(f,x,y-h/2-.057,.067,w+.311,.131,m.shaft);
    }
    if(!entrance) {
      sheet(f,x,.66,.057,pitch*.437,.475,m.metal);
      for(let j=0;j<3;j++) sheet(f,x,.539+j*.109,.081,pitch*.426,.024,m.granite);
    }
  }
}

export function sortingWing(k: PostOffice) {
  const {ring,m,box,print,sheet}=k;
  const north=front(ring[3],ring[2]), w=length(ring[3],ring[2]);
  const returnFace=front(ring[4],ring[3]),w2=length(ring[4],ring[3]);
  const gate=24.13;
  box(north,gate,pavement/2,1.539,11.714,pavement,3.089,m.granite);
  box(returnFace,0,10.692,-.323,w2+.025,21.135,.646,m.brick);
  serviceRow(k,returnFace,w2,7,-w2/2,false);
  box(north,0,13.522,-.322,w,15.647,.645,m.brick);
  for (const s of signs) {
    const a=gate+3.52*s,b=s*w/2;
    box(north,(a+b)/2,2.89,-.317,Math.abs(a-b),5.665,.641,m.brick);
    box(north,(a+b)/2,1.038,.249,Math.abs(a-b),.123,.631,m.light);
    box(north,a,3.224,.157,.787,6.083,.73,m.shaft);
    box(north,a,1.116,.196,1.004,1.871,.871,m.granite);
    box(north,a,5.338,.186,1.093,.416,.951,m.light);
    for (let n=0;n<10;n++) sheet(north,a,1.648+n*.36,.535,.748,.031,m.granite);
  }
  box(north,gate,5.968,.258,8.717,.984,.96,m.light);
  box(north,gate,6.562,.226,9.332,.299,1.295,m.stone);
  print(north,'395',[gate,5.971,.756],1.143,.428,m.teak);
  serviceRow(k,north,w,20,-w/2,true);
}

export function postalRoof(k: PostOffice) {
  const {m,g,ring,box,lathe}=k;
  // Timber boardwalk and planted roof, set back behind the existing parapet.
  const walk=turn(flat,-40.442,-9.082);
  const deck=new THREE.BoxGeometry(68.946,.157,13.981);
  const {position,normal,uv}=deck.attributes;
  for(let i=0;i<position.count;i++) {
    const u=Math.abs(normal.getX(i))>.5?position.getZ(i):position.getX(i);
    const v=Math.abs(normal.getY(i))>.5?position.getZ(i):position.getY(i);
    uv.setXY(i,u,v);
  }
  onFace(g,walk,deck.translate(0,terrace+.073,0),m.deck);
  for(let j=0;j<9;j++) {
    const x=31.034-j*7.701;
    box(walk,x,terrace+.457,5.458,5.971,.626,1.371,m.granite);
    box(walk,x,terrace+.945,5.459,5.773,.461,1.167,m.post);
    const tuft=(u: number,y: number,v: number,a: number,size: number,light=false)=>{
      const geo=new THREE.OctahedronGeometry(1).scale(1.091,.92,.787).rotateY(a).rotateZ(.42*Math.sin(a));
      g.add(geo.scale(size,size,size),light?m.bronze:m.post,walk(x+u,terrace+y,5.463+v));
    };
    for(let i=0;i<7;i++) {
      const a=i*2.371+j;
      tuft((i-3)*.723,1.104,.161*Math.sin(a),a,.414+.088*Math.cos(a));
    }
    if (j%2===0) {
      lathe(walk(x,terrace,5.46),[[.125,.54],[.056,2.84]],m.teak,6);
      for(let i=0;i<14;i++) {
        const a=i*2.399+j*.617,r=.823*Math.sqrt(1-i/14);
        tuft(r*Math.cos(a),1.918+i*.091+.166*Math.sin(2*a),r*Math.sin(a),
          a,.668+.144*Math.cos(a+.415),i===7||i===12);
      }
    }
  }
  for(const i of [0,1,3,4,6]) {
    const a=ring[i],b=ring[i?i-1:6],w=length(a,b);
    const face=front(a,b);
    const n=Math.ceil(w/2.864);
    for(let j=0;j<n;j++) {
      const p=between(a,b,(j+.5)/n);
      g.box([.056,1.024,.056],[p[0],terrace+.482,p[1]],m.metal);
    }
    for(const y of [.347,.923]) box(face,0,terrace+y,0,w,.053,.047,m.metal);
  }
  // Set-back circulation cores follow the kink in Tiantong Road.
  for (const [x,z,a,w,d] of [[-74,-30,.024,7.867,16.451],[-49,-51,0,13.144,6.835],
    [5,-38,-1.193,17.475,6.327]]) {
    const f=turn(flat,x,z,a);
    box(f,0,terrace+1.378,0,w,2.771,d,m.stone);
    box(f,0,terrace+2.848,0,w+.434,.201,d+.387,m.light);
    for(const s of signs) {
      const facade=turn(f,0,s*d/2,s===1?0:Math.PI);
      for(let i=0;i<5;i++) k.sheet(facade,(i-2)*w/5,terrace+1.379,.016,.714,1.019,m.pane);
    }
    const [tx,tz]=planPoint(f,0,d/2+.064);
    g.box([.074,3.061,.074],[tx,terrace+1.502,tz],m.metal);
  }
}

