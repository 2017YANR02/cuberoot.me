import * as THREE from 'three';
import {
  front, length, localFace, offsetPoint, onFace, planPoint, wall, type Face, type Point,
} from './space-shanghai-block';
import {
  bayX, bow, door, east, eastJoint, eastLength, frontZ, guestBay, guestRow, halfGate, highRoof,
  lowRoof, pair, pi, podium, round, signs, storey, tiantong, westJoint, type NewAsia,
} from './space-shanghai-bund-new-asia-kit';

type Stack = 'hotel' | 'gate' | 'bow' | 'apartments' | 'west';
type Mat = THREE.Material;

// Black casements sit behind the brick piers and the projecting sill. The
// clear guest bay has a real opening through the spandrel and two-sided
// mullions. All other panes use the city's existing occupied-room finish.
export function windows(k: NewAsia, f: Face, u: number, width: number, count: number,
  column: number, style: Stack, open = false) {
  const {m,pane,relief,box} = k;
  const arc = style==='bow', narrow = arc || style==='gate';
  for (let j=0; j<count; j++) {
    const bottom = podium+j*storey;
    const sill = bottom+(j===0 ? .115 : .688);
    const lintel = arc && !j ? bottom+1.53 : bottom+storey-(j===count-1 ? .74 : .63);
    const h=lintel-sill;
    const clear = open && j===guestRow;
    const occupied = (Math.abs(column*37+j*23+column*j*7)%19)<7;
    const paneMaterial = clear ? m.glass : occupied ? m.lit : m.night;
    pane(f,width+.014,h+.026,[u,(sill+lintel)/2,-.24],paneMaterial);
    const head = lintel-(narrow?.41:.50);
    if (clear) {
      for (const x of [-.5,-.25,.25,.5]) box(f,[.053,h+.04,.104],[u+width*x,sill+h/2,-.228],m.iron);
      for (const y of [sill,head,lintel]) box(f,[width,.053,.093],[u,y,-.213],m.iron);
    } else {
      for (const x of narrow ? [0] : [-.25,.25]) pane(f,.047,h,[u+width*x,sill+h/2,-.211],m.iron);
      pane(f,width,.058,[u,head,-.196],m.iron);
    }
    const edge = j===0 ? bottom-.008 : bottom-.64;
    const surface = style==='apartments' && !j ? m.old : m.cap;
    relief(f,width+.018,sill-edge,[u,(sill+edge)/2,-.079],.307,surface,'sill');
    relief(f,width+.031,.064,[u,sill-.013,.002],.156,m.cap,'sill');
    if (j) {
      if (narrow || style==='west') {
        // Slender split reeds rising through the cream centre spandrels.
        for (const dir of signs) pane(f,.033,.92,[u+dir*.134,bottom+.101,-.067],m.base);
        relief(f,.205,.175,[u,bottom+.530,-.036],.054,m.cap,'sill');
      } else if (style!=='apartments') {
        // Small square escutcheon below each pair of windows.
        pane(f,.425,.345,[u,bottom-.018,-.067],m.base);
        pane(f,.362,.295,[u,bottom-.001,-.056],m.cap);
        for (const dir of signs) {
          const slit = new THREE.PlaneGeometry(.024,.18).rotateZ(dir*.375);
          onFace(k.g,f,slit.translate(u+dir*.056,bottom,-.041),m.base);
        }
      }
    }
    if (j===count-1) {
      relief(f,width+.017,bottom+storey-lintel,[u,(bottom+storey+lintel)/2,-.053],.31,m.cap,'sill');
    }
  }
}

function pilaster(k: NewAsia, f: Face, u: number, width: number, height: number, mat: Mat, strip = false) {
  const {m,relief}=k;
  relief(f,width+.015,height-podium,[u,(height+podium)/2,0],.432,mat,'all');
  if (!strip) return;
  const h=height-podium-.97;
  relief(f,.42,h,[u,podium+h/2,.091],.125,m.cap,'jamb');
  relief(f,.163,h-.24,[u,podium+h/2+.06,.112],.045,m.base,'jamb');
  relief(f,.505,.78,[u,height-.63,.144],.172,m.cap);
}

function longWing(k: NewAsia) {
  const {m,box,relief,sign,monogram}=k;
  const f = tiantong;
  const w=1.78, spacing=1.339;
  for (let i=-6;i<=6;i++) {
    const x=bayX(i);
    if (i===0) {
      for (let j=-1;j<=1;j++) {
        const u=door+j*1.294;
        windows(k,f,u,.979,8,j+21,'gate');
        if (j<1) pilaster(k,f,u+.647,.315,highRoof,m.brick);
      }
      const edge=1.294+.979/2;
      for (const d of signs) {
        pilaster(k,f,door+d*(edge+halfGate)/2,halfGate-edge,highRoof,m.brick,true);
        relief(f,.20,highRoof-podium,[door+d*1.937,(highRoof+podium)/2,.062],.084,m.cap,'jamb');
      }
      continue;
    }
    for (const d of signs) windows(k,f,x+d*spacing,w,8,i*2+(d+1)/2,'hotel',i===guestBay);
    pilaster(k,f,x,spacing*2-w,highRoof,m.brick);
    const gap=pair/2-spacing-w/2;
    for (const d of signs) {
      const edge = x+d*pair/2;
      if (d===1 && i!==-1 && i!==6) continue;
      const half = Math.abs(i)===6 && d===Math.sign(i) || Math.abs(i)===1 && d===-Math.sign(i);
      pilaster(k,f,edge-(half?d*gap*.5:0),gap*(half?1:2),highRoof,m.brick,true);
      if (half && Math.abs(i)===6) {
        relief(f,.37,highRoof-podium+.31,[edge-.19*d,(podium+highRoof+.31)/2,.185],.261,m.cap);
      }
    }
  }
  // The two upper central bays form the broad light-coloured sign panel.
  relief(f,2*halfGate+.17,4.81,[door,highRoof-1.99,.178],.379,m.base);
  for (const d of signs) relief(f,.19,4.85,[door+d*4.10,highRoof-1.957,.24],.133,m.cap);
  box(f,[11.36,1.35,.16],[door,highRoof+.76,.301],m.fascia);
  box(f,[11.41,.07,.21],[door,highRoof+.109,.322],m.iron);
  for (let i=-3;i<=3;i++) {
    const x=door+i*1.64;
    box(f,[.094,1.82,.096],[x,highRoof+.584,.15],m.iron);
    k.g.beam(f(x,highRoof+1.31,.18),f(x,highRoof+.14,-1.43),.071,m.iron);
  }
  sign(f,'GOLDEN TULIP',[door-.669,highRoof+.755,.395],9.28,.706);
  monogram(f,door+4.79,highRoof+.763,.443,1.06);
}

// Narrower rhythm, metal cages, projecting cooling units and striped hoods
// distinguish the inhabited northern return from the refinished hotel.
function appliance(k: NewAsia, f: Face, x: number, y: number, canopy: boolean) {
  const {g,m,box,pane}=k;
  box(f,[.844,.57,.365],[x,y,.133],m.cap);
  const fan = new THREE.CircleGeometry(.217,9).translate(x-.151,y,.328);
  onFace(g,f,fan,m.roof);
  for (let j=-2;j<=2;j++) {
    const r=.069*j;
    pane(f,2*Math.sqrt(.217**2-r*r),.024,[x-.151,y+r,.339],m.cap);
  }
  for (const d of signs) {
    box(f,[.054,.064,.55],[x+d*.313,y-.31,.118],m.iron);
    pane(f,.218,.041,[x+.243,y+.135*d,.331],m.roof);
  }
  if (!canopy) return;
  for (let j=-2;j<=2;j++) {
    const awning = new THREE.BoxGeometry(.386,.043,.798).rotateX(.392);
    onFace(g,f,awning.translate(x+.386*j,y+2.274,.284),j%2?m.base:m.cap);
  }
}

function sideWing(k: NewAsia) {
  const {m,relief}=k;
  const start = bow.at(0)[0];
  const shoulder = start-eastJoint;
  windows(k,tiantong,eastJoint+shoulder/2,1.86,7,31,'hotel');
  windows(k,east,2.05,1.86,7,32,'hotel');
  for (const [f,x,width] of [[tiantong,eastJoint,shoulder],[east,0,4.1]] as const) {
    const pier=(width-1.86)/2;
    for (const d of signs) pilaster(k,f,x+width/2+d*(width-pier)/2,pier,lowRoof,m.brick);
    // Deep brick shoulders mark the step down from the corner tower.
    relief(f,width,.37,[x+width/2,lowRoof+.057,.047],.411,m.cap);
    relief(f,width+.132,.709,[x+width/2,lowRoof-.196,.098],.561,m.brick);
    relief(f,width+.212,.117,[x+width/2,lowRoof+.202,.143],.676,m.cap);
    for (const d of signs) {
      const edge=x+width/2+d*(width-.284)/2;
      relief(f,.301,lowRoof-podium+.142,[edge,(lowRoof+podium+.142)/2,.093],.228,m.brick,'jamb');
    }
  }
  const bays=7, module=(eastLength-4.1)/bays;
  for (let i=0;i<bays;i++) {
    const x=4.1+module*(i+.5), w=i<2?1.663:1.53;
    windows(k,east,x,w,7,33+i,i<2?'hotel':'apartments');
    const mat=i<2 ? m.brick : k.m.old;
    const side=(module-w)/2;
    for (const d of signs) {
      pilaster(k,east,x+d*(module-side)/2,side,lowRoof,mat);
    }
    if (i===1 || i===4) {
      relief(east,.29,lowRoof-podium-.44,[x-module/2,(lowRoof+podium-.44)/2,.092],.12,m.cap,'jamb');
    }
    if (i<2) continue;
    for (let j=1;j<=6;j++) {
      const y=podium+j*storey;
      if ((i*3+j)%5<3) appliance(k,east,x+.137*(j%2?1:-1),y+.024,(j+i*2)%5===1);
      if ((i+j)%4===0) {
        for (const h of [.62,1.36]) relief(east,1.834,.064,[x,y+h,.294],.442,m.roof,'sill');
        for (let j=-4;j<=4;j++) relief(east,.032,.706,[x+.209*j,y+.98,.263],.037,m.iron,'jamb');
      }
    }
    for (const j of [1,3,6]) {
      relief(east,.054,storey*2.008,[x+.944,podium+storey*j,.068],.077,m.roof,'jamb');
    }
  }
  relief(east,eastLength-4.1,.316,[(eastLength+4.1)/2,lowRoof+.029,.061],.448,m.cap);
  for (let i=1;i<bays;i++) {
    const x=4.1+module*i;
    relief(east,.559,.59,[x,lowRoof+.091,.116],.543,m.brick);
    relief(east,.653,.083,[x,lowRoof+.414,.131],.61,m.cap);
  }
  // Narrow iron frame behind the north shoulder, with no billboard.
  for (const y of [lowRoof+.43,lowRoof+1.644,lowRoof+2.848]) {
    k.box(east,[4.156,.054,.064],[6.312,y,-.731],m.roof);
  }
  for (let i=-2;i<=2;i++) {
    const u=6.312+i*.996;
    k.box(east,[.063,3.116,.082],[u,lowRoof+1.482,-.733],m.iron);
    k.g.beam(east(u,lowRoof+.071,-2.045),east(u,lowRoof+1.739,-.723),.064,m.iron);
  }
}

function westEnd(k: NewAsia) {
  const {m,g,box,relief,sign,monogram}=k;
  const a: Point=[westJoint,frontZ], b=round.at(round.to), side=front(a,b);
  const span=length(a,b);
  for (let i=-1;i<=1;i++) {
    const x=span*i/3, w=1.462;
    windows(k,side,x,w,8,48+i,'hotel');
    for (const d of signs) pilaster(k,side,x+d*(span/3+w)/4,(span/3-w)/2,highRoof,m.brick);
  }
  const count=7, step=(round.to-round.from)/count;
  for (let i=0;i<count;i++) {
    const f=round.chord(round.from+i*step,round.from+(i+1)*step);
    const width=2*round.radius*Math.sin(step/2), w=1.214;
    windows(k,f,0,w,8,55+i,'west');
    const h=i<1 ? podium+storey*6 : highRoof;
    for (const d of signs) {
      const x=d*(width+w)/4;
      pilaster(k,f,x,(width-w)/2,h,i>0&&i<5 ? m.cap:m.brick);
      if (h<highRoof) relief(f,(width-w)/2+.011,highRoof-h+.041,[x,(h+highRoof)/2,.034],.481,m.cap,'jamb');
    }
    relief(f,width+.023,.212,[0,highRoof-.074,.085],.467,m.cap);
  }
  const t=round.from+step*.991;
  const f = localFace(...round.at(t,.148),-t);
  box(f,[1.489,7.39,.17],[0,highRoof-2.73,0],m.fascia);
  [...'新亚大酒店'].forEach((ch,i)=>sign(f,ch,[0,highRoof+.041-i*1.365,.099],1.195,1.038));
  const short=front(k.rear[0],k.rear[1]), breadth=length(k.rear[0],k.rear[1]);
  const signWidth=breadth+2.6;
  box(short,[signWidth,1.36,.162],[1.18,highRoof+.813,.156],m.fascia);
  for (let i=-2;i<=2;i++) {
    const x=1.18+i*signWidth/5;
    box(short,[.082,1.55,.127],[x,highRoof+.675,.011],m.iron);
    g.beam(short(x,highRoof+1.27,.043),short(x,highRoof+.131,-1.221),.066,m.iron);
  }
  sign(short,'GOLDEN TULIP',[.59,highRoof+.829,.251],signWidth-1.63,.587);
  monogram(short,1.18+signWidth/2-.737,highRoof+.815,.29,.918);
}

// Party wall, service windows and the separately capped eighth and ninth
// floors. The short wing drops a storey before meeting the lantern.
function roofscape(k: NewAsia) {
  const {g,m,rear,outline,upper,pane,relief,box}=k;
  g.extrude({points:outline},0,.211,m.paver);
  const inset=(plan: Point[])=>{
    const ring=[plan[plan.length-1],...plan,plan[0]];
    return plan.map((_,i)=>offsetPoint(ring,i+1,.32));
  };
  g.extrude({points:inset(outline)},podium-.326,.322,m.roof);
  const shortWing: Point[]=[...rear.slice(2),...bow.arc(),[eastJoint-.434,frontZ],[eastJoint-.434,rear[2][1]]];
  g.extrude({points:inset(shortWing)},lowRoof-.168,.187,m.roof);
  g.extrude({points:upper},highRoof-.179,.183,m.roof);
  wall(g,rear,0,lowRoof,m.base,rear,false);
  const step: Point[]=[rear[0],rear[1],rear[2],[eastJoint,rear[2][1]],[eastJoint,frontZ]];
  wall(g,step,lowRoof-.05,highRoof,m.cap,step,false);
  for (let i=0; i<rear.length-1;i++) {
    const a=rear[i], b=rear[i+1], f=front(a,b);
    const w=length(a,b), n=Math.max(1,Math.floor(w/3.22));
    const levels=i<2?8:7;
    const top=podium+levels*storey;
    relief(f,w,.32,[0,top+.068,.119],.337,m.cap);
    for (let col=0;col<n;col++) {
      const x=w*((col+.5)/n-.5);
      const width=Math.min(w/n*.62,i===0 ? 1.07 : 1.387);
      const cut = i===1 && col%6===3;
      if (cut) relief(f,.176,top-.054,[x,top/2,.113],.163,m.roof,'jamb');
      for (let j=0;j<levels;j++) {
        const y=podium+storey*j+1.537;
        if (cut || (j===0 && i===1)) continue;
        pane(f,width,1.733,[x,y,.037],(col*3+j*7+i)%12<4?m.lit:m.night);
        pane(f,.049,1.737,[x,y,.056],m.iron);
        pane(f,width,.061,[x,y+.397,.061],m.iron);
        relief(f,width+.107,.092,[x,y-.872,.115],.157,m.cap,'sill');
      }
    }
  }
  for (const x of [-52.5,-31.2,7.46,27.22]) {
    const z=-10.92;
    const w=x>0 ? 6.7:5.28, h=x>0 ? 2.37:1.88;
    g.box([w,h,4.22],[x,highRoof+h/2,z],m.base);
    g.box([w+.31,.21,4.49],[x,highRoof+h+.044,z],m.roof);
    const vent=localFace(x,z+2.11,0);
    box(vent,[w*.74,.98,.14],[0,highRoof+.932,.052],m.iron);
    for (let i=0;i<6;i++) relief(vent,w*.763,.06,[0,highRoof+.579+i*.142,.192],.087,m.roof,'sill');
    for (const d of signs) {
      const ax=x+d*w*.27;
      k.cylinder([ax,highRoof+h+.279,z],.794,.27,m.roof,12);
      k.cylinder([ax,highRoof+h+.424,z],.674,.046,m.iron,12);
      for (let i=0;i<4;i++) {
        const rib=localFace(ax,z,i*pi/4);
        box(rib,[1.48,.026,.024],[0,highRoof+h+.46+i*.007,0],m.roof);
      }
    }
  }
  for (const v of [-12.9,-12.27]) {
    g.beam([-58,highRoof+.31,v],[37,highRoof+.31,v],.236,m.roof);
  }
  for (let i=-55; i<38; i+=5.35) g.box([.21,.236,1.36],[i,highRoof+.117,-12.594],m.base);

  // Parapet following North Sichuan Road and a recessed roof penthouse.
  const foot = [planPoint(east,5.6,-4.1),planPoint(east,18.2,-4.1),
    planPoint(east,18.2,-10.05),planPoint(east,5.6,-10.05)];
  g.extrude({points:foot},lowRoof-.013,1.937,m.base);
  g.extrude({points:foot},lowRoof+1.913,.171,m.roof);
  const edge=front(foot[1],foot[0]);
  for (let j=-2;j<=2;j++) pane(edge,1.29,.68,[j*2.2,lowRoof+.823,.04],m.night);
}

export function facade(k: NewAsia) {
  roofscape(k);
  longWing(k);
  sideWing(k);
  westEnd(k);
}
