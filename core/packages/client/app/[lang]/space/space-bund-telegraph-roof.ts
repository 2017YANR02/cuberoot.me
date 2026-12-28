import * as THREE from 'three';
import { front, length, onFace, planPoint, removeCollinearCaps, ribbon, wall, type Face, type Plan } from './space-shanghai-block';
import { bundFlag } from './space-bund-flag';
import { centreHalf, offset, oval, signs, terrace, trace, type Telegraph } from './space-bund-telegraph-kit';
import { pediment, segment } from './space-bund-telegraph-craft';

function oculus(k:Telegraph,face:Face) {
  const {m,g,box,relief,strip}=k;
  // A shallow bell arch, with the interior coving set back from the rim.
  const shell=(width:number,rise:number,bottom:number)=>trace(30,t=>{
    const q=2*t-1;
    return [width*q,bottom+rise*(1-q*q)**1.586];
  });
  const outline = new THREE.Shape(shell(3.206,2.249,20.167).map(([x,y])=>new THREE.Vector2(x,y)));
  const hole = new THREE.Path();
  hole.absellipse(0,21.146,.572,.341,0,2*Math.PI,false);
  outline.holes.push(hole);
  onFace(g,face,new THREE.ExtrudeGeometry(outline,{bevelEnabled:false,depth:.426,curveSegments:12}).translate(0,0,-.315),m.wall);
  relief(face,oval(0,21.146,.59,.353,24).slice(1),-.187,.045,m.blind);
  const ring=(a:number,b:number,z:number) => oval(0,21.146,a,b,24).map(([x,y])=>face(x,y,z));
  ribbon(g,ring(.627,.396,.179),ring(.679,.441,.109),m.trim);
  ribbon(g,ring(.591,.361,.183),ring(.627,.396,.179),m.aged);
  ribbon(g,ring(.57,.34,-.144),ring(.591,.361,.183),m.trim);
  const arc=(a:number,b:number,y:number,z:number)=>shell(a,b,y).map(([x,v])=>face(x,v,z));
  const lip=arc(3.445,2.169,20.437,.508);
  const inner=arc(3.287,2.101,20.389,.544);
  ribbon(g,lip,inner,m.trim);
  ribbon(g,arc(3.327,2.031,20.441,-.237),lip,m.aged);
  ribbon(g,inner,arc(3.209,2.062,20.321,.487),m.aged);
  ribbon(g,arc(3.209,2.062,20.321,.487),arc(3.138,2.017,20.286,.384),m.trim);
  ribbon(g,arc(3.138,2.017,20.286,.384),arc(2.961,1.883,20.226,.087),m.aged);
  strip(face,shell(2.817,1.721,20.238),.126,.039,m.trim);
  for(const s of signs) {
    const swag = (d:number) => trace(10,t=>[s*(.027+.657*t),21.812+d-.167*Math.sin(Math.PI*t)]);
    strip(face,swag(0),.137,.054,m.aged);
    strip(face,swag(.023),.148,.031,m.trim);
    for(let i=1;i<5;i++) {
      const u=(.027+.657*i/5)*s,y=21.812-.167*Math.sin(Math.PI*i/5);
      strip(face,[[u-.039,y+.041],[u,y-.019],[u+.044,y+.044]],.161,.027,m.trim);
    }
    box(face,s*.717,21.328,.126,.074,.927,.101,m.trim);
    box(face,s*3.148,20.431,.241,.982,.224,.496,m.wall);
    box(face,s*3.147,20.562,.249,1.05,.092,.546,m.trim);
    box(face,s*3.154,20.777,.126,.689,.361,.335,m.wall);
    box(face,s*3.11,20.979,.144,.815,.072,.383,m.aged);
    relief(face,[[s*2.517,20.411],[s*2.836,20.859],[s*3.204,20.867],[s*3.422,20.371]],.24,.19,m.aged);
    strip(face,trace(13,t=>[s*(3.032+(.193-.168*t)*Math.cos(7.613*t)),20.692+(.181-.153*t)*Math.sin(7.613*t)]),.441,.037,m.trim);
  }
  relief(face,[[-.043,21.681],[0,21.612],[.043,21.681],[0,21.841]],.133,.064,m.trim);
  box(face,0,20.757,.128,1.608,.098,.168,m.trim);
  relief(face,[[-.304,20.565],[.304,20.565],[.163,19.386],[-.163,19.386]],.131,.294,m.trim);
  box(face,0,20.184,.346,.418,.093,.278,m.aged);
}

// Two inset casements on either side of the clipped drum. The blank panel
// is set further back along the roof at both ends of the building.
function drumWindows(k:Telegraph,face:Face,s:number) {
  const {g,box,plane,m}=k;
  const side:Face=(u,v,d=0)=>face(s*(3.414+d),v,-s*u);
  const opening=(x:number,b:number,t:number,w:number) => {
    const p=new THREE.Path();
    p.moveTo(x-w/2,b).lineTo(x+w/2,b).lineTo(x+w/2,t).lineTo(x-w/2,t);
    p.closePath();
    return p;
  };
  const casing=new THREE.Shape(opening(0,20.439,22.643,5.28).getPoints());
  for(const u of [-1.538*s,.055*s]) {
    casing.holes.push(opening(u,20.839,22.135,1.112));
    plane(side,u,21.487,-.261,1.116,1.301,m.glass);
    for(const c of signs) {
      box(side,u+c*.61,21.473,.052,.115,1.543,.148,m.trim);
      box(side,u+c*.521,21.482,-.227,.078,1.311,.103,m.iron);
    }
    box(side,u,22.218,.079,1.473,.178,.207,m.trim);
    box(side,u,20.793,.071,1.42,.101,.193,m.aged);
    box(side,u,21.484,-.216,.067,1.306,.119,m.iron);
  }
  const solid=new THREE.ExtrudeGeometry(casing,{bevelEnabled:false,depth:.401});
  removeCollinearCaps(solid);
  onFace(g,side,solid.translate(0,0,-.401),m.wall);
  box(side,s*1.765,21.423,.011,1.377,1.564,.083,m.aged);
  box(side,s*1.765,21.427,.052,1.249,1.421,.043,m.wall);
}

// The ridge is short but not a single point. Each clipped octagonal drum
// carries a barrel-like zinc cap and a wrought crest between two finials.
function dome(k:Telegraph,s:number) {
  const {g,east,wing,box,m,turning,strip}=k;
  const x=s*wing;
  const face=offset(east,x,-4.021);
  const drum = (d:number) => {
    const a=3.414+d,b=3.718+d,c=1.078+d*.4;
    const ring:Plan=[[a-c,b],[0,b],[-a+c,b],[-a,b-c],[-a,0],[-a,-b+c],
      [-a+c,-b],[0,-b],[a-c,-b],[a,-b+c],[a,0],[a,b-c]];
    return ring;
  };
  const plan=(ring:Plan)=>ring.map(([u,z])=>planPoint(face,u,z));
  const base=drum(0);
  for(const arc of [[base[11],...base.slice(0,4)],base.slice(5,10)])
    wall(g,plan(arc),20.436,22.64,m.wall,undefined,false);
  for (const [y,h,d,mat] of [
    [22.537,.181,.048,m.aged],[22.714,.109,.136,m.trim],
    [22.823,.09,.211,m.roof],[22.913,.074,.156,m.zinc],
  ] as const) g.extrude({points:plan(drum(d))},y,h,mat);
  const roofring = drum(.092);
  const root=plan(drum(.034));
  for(let i=0;i<root.length;i++) {
    const a=root[i],b=root[(i+1)%root.length];
    const width=length(a,b), n=Math.ceil(width/.431);
    const edge=front(a,b);
    for(let j=0;j<n;j++) {
      const t=(j+.5)/n;
      k.dentil(edge,width*(.5-t),22.675,0,.178,.154,.18);
    }
  }
  const tiers=Array.from({length:13},(_,j)=>{
    const angle=Math.PI*.5*j/12;
    const scale=.019+.981*Math.cos(angle);
    const y=22.974+1.498*Math.sin(angle);
    const outline: Plan=roofring.map(([u,d])=>[u*scale,d*scale+1.371*Math.sign(d)*(1-scale)]);
    return {angle,y,outline};
  });
  for(let j=0;j<tiers.length-1;j++) {
    const lo=tiers[j],hi=tiers[j+1];
    wall(g,plan(lo.outline),lo.y,hi.y,m.roof,plan(hi.outline));
  }
  // Each standing seam follows the curve without end caps between tiers.
  roofring.forEach(([u,d],i)=>{
    const a=Math.atan2(d,u), sn=Math.sin(a), cs=Math.cos(a);
    const edge=(sign:number)=>tiers.map(({angle,y,outline})=>{
      const [x,z]=outline[i];
      const h=sign?-.017:.052;
      const back=h*Math.cos(angle);
      const w=sign*(.023+.043*Math.cos(angle));
      return face(x+back*cs-w*sn,y+h*Math.sin(angle),z+back*sn+w*cs);
    });
    const crest=edge(0);
    const mat=i%3===1?m.roof:m.zinc;
    ribbon(g,edge(1),crest,mat);
    ribbon(g,crest,edge(-1),mat);
  });
  box(face,0,24.469,0,.159,.094,2.911,m.roof);
  const ridge:Face=(u,v,d=0)=>face(s*d,v,-s*u);
  for(const j of signs) {
    const z=j*1.363;
    turning(face,0,24.438,z,[[.189,0],[.181,.106],[.082,.163],[.107,.239],[.201,.367],[.183,.472],
      [.083,.536],[.02,.603]],m.roof,10);
    g.add(new THREE.SphereGeometry(.056,8,4),m.zinc,face(0,25.031,z));
    drumWindows(k,face,j);
    for(const d of [3.754,-3.784]) {
      box(face,j*1.148,22.932,d,.141,.123,.154,m.zinc);
      box(face,j*1.148,23.067,d,.319,.162,.191,m.roof);
      box(face,j*1.148,23.147,d,.241,.02,.11,m.lamp);
    }
  }
  for(const y of [24.538,24.861]) box(ridge,0,y,0,2.754,.037,.05,m.iron);
  for(let i=-3;i<=3;i++) {
    const u=.348*i;
    strip(ridge,oval(u,24.694,.142,.144,10),.021,.028,m.iron);
    g.beam(ridge(u+.171,24.495),ridge(u+.171,24.937),.029,m.iron);
  }
  oculus(k,offset(east,x));
}

function dormer(k: Telegraph,face: Face,x:number,width:number,round:boolean) {
  const {box,relief,m}=k;
  const f=offset(face,x,-.154),t=22.02,b=21.004;
  box(f,0,21.484,.013,width+.172,1.164,.631,m.tin);
  box(f,0,(b+t)/2,.352,width+.032,t-b+.08,.137,m.iron);
  box(f,0,(b+t)/2,.418,width-.047,t-b-.043,.063,m.glass);
  box(f,0,(b+t)/2,.478,.059,t-b,.076,m.iron);
  box(f,0,b-.047,.162,width+.241,.125,.827,m.aged);
  if(round) {
    const arc = (w:number,h:number,drop=0)=>{
      const top=segment(w,t+h,h+drop);
      return trace(14,p=>[w*(p-.5),top(w*(p-.5))]);
    };
    relief(f,arc(width+.18,.578),-.234,.703,m.trim);
    relief(f,[...arc(width+.248,.624,.016),...arc(width+.102,.535,.016).reverse()],-.238,.769,m.tin);
    relief(f,[...arc(width+.144,.573,.008),...arc(width-.114,.453,.008).reverse()],.442,.104,m.trim);
    for(const s of signs) box(f,s*(width+.081)/2,t-.02,.197,.247,.106,.718,m.trim);
  } else {
    relief(f,[[-width/2-.19,t],[0,t+.691],[width/2+.19,t]],-.241,.611,m.wall);
    pediment(k,f,0,t+.087,width+.265,.681,false);
  }
}

function mansard(k:Telegraph) {
  const {g,m,east,flank,half,box,west,depth}=k;
  // The central fifth floor was enlarged in the 1994 restoration. The
  // four barrel hoods flank a pointed one, behind an open garden terrace.
  const shape = (inset:number): Plan => {
    const outer=half-1.773-inset;
    const inner=7.295-inset, rear=-depth+1.589+inset;
    const pts:Plan=[[inner,-3.714-inset],[-inner,-3.714-inset],[-inner,-7.928-inset],
      [-outer,-7.928-inset],[-outer,rear],[outer,rear],[outer,-7.928-inset],[inner,-7.928-inset]];
    return pts.map(([x,z])=>planPoint(east,x,z));
  };
  wall(g,shape(0),terrace,22.773,m.tin,shape(.338));
  g.extrude({points:shape(.179)},22.772,.088,m.trim);
  g.extrude({points:shape(.116)},22.858,.048,m.roof);
  // The 2012 view from the Financial Centre shows a pale blue two-plane
  // metal roof in the middle, with lower, darker returns on both sides.
  const front=3.697, rear=depth-1.632, ridge=(front+rear)/2;
  k.relief(offset(flank(1),0,-half-7.313),
    [[front,22.865],[front,22.981],[ridge,23.431],[rear,22.981],[rear,22.865]],0,14.626,m.tin);
  box(east,0,23.421,-ridge,14.633,.077,.287,m.zinc);
  for(let j=-13;j<=13;j++) {
    const fold=(s:number)=>{
      const u=j*.56+s*.019, dy=s?-.007:.039;
      return [east(u,22.981+dy,-front),east(u,23.431+dy,-ridge),east(u,22.981+dy,-rear)];
    };
    const crest=fold(0);
    ribbon(g,fold(-1),crest,m.zinc);
    ribbon(g,crest,fold(1),m.zinc);
  }
  for(const s of signs) {
    box(east,s*9.996,22.878,-15.154,5.463,.073,14.039,m.zinc);
    for(let i=0;i<9;i++) box(east,s*(7.711+i*.572),22.917,-15.154,.042,.029,14.041,m.roof);
  }
  const river=offset(east,0,-3.622);
  for(const i of [-2,-1,0,1,2]) dormer(k,river,i*2.983,i===0?1.291:1.168,!!i);
  for(const s of signs) {
    const side=offset(flank(s),s*12.684,-1.669);
    dormer(k,side,0,2.814,false);
    for(const j of [-1,1]) dormer(k,offset(west,0,-1.512),s*(4.044+2.399*j),1.35,true);
  }
  for(const s of signs) {
    const x=s*2.214;
    bundFlag(g,k.finish,east(x,20.541,-.933),5.892,1.534,.036);
    box(east,x,20.639,-.931,.43,.247,.47,m.base);
  }
}

export function telegraphRoof(k:Telegraph) {
  const {g,box,strip,m,east,depth,half}=k;
  box(east,0,20.492,-depth/2,2*half-.762,.108,depth-.762,m.aged);
  const deck=(d:number)=>signs.map(s=>east(s*7.361,20.553,d));
  ribbon(g,deck(-3.764),deck(-.631),m.deck,(u,v)=>[u,v*3.133]);
  box(east,0,20.799,-.548,2*centreHalf+.54,.647,.631,m.wall);
  box(east,0,21.124,-.537,2*centreHalf+.65,.117,.763,m.aged);
  box(east,0,21.689,-.462,13.951,.041,.066,m.iron);
  for(let i=-20;i<=20;i++) {
    const x=i*.337;
    box(east,x,21.436,-.46,.033,.511,.039,m.iron);
    if(i!==20) strip(east,oval(x+.165,21.422,.153,.162,10),-.439,.018,m.iron);
  }
  pediment(k,offset(east,0,-.032),0,20.401,3.111,1.074,false);
  box(east,0,21.091,.365,.676,.483,.303,m.aged);
  box(east,0,21.331,.401,.718,.083,.337,m.trim);
  for (const s of signs) {
    dome(k,s);
    for(const d of [2.31,3.43]) {
      box(east,s*k.wing+s*d,20.675,.419,.064,.233,.237,m.zinc);
      box(east,s*k.wing+s*d,20.789,.499,.238,.184,.166,m.zinc);
      box(east,s*k.wing+s*d,20.871,.527,.195,.034,.106,m.lamp);
    }
  }
  mansard(k);
}
