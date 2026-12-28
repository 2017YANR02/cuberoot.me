import * as THREE from 'three';
import { localFace, onFace, type Face, type Plan } from './space-shanghai-block';
import { across, along, firstPier, series, sides, span, tau, type HallKit, type Surface } from './space-bund-chartered-hall-kit';

// A double leaf, each wing parked inside the patisserie. The radial
// transom, red-on-black lettering and checkerboard follow the 2026 shop.
function shopDoors(k:HallKit) {
  const {g,m,panel,sheet,inscription}=k;
  const face=along(2.977);
  for(const z of [6.23,8.77]) {
    panel(face,z,3.209,0,1.958,.444,.193,m.black);
    for(const s of sides)panel(face,z+.908*s,1.558,0,.116,3.124,.166,m.black);
    panel(face,z,2.416,0,1.769,.074,.092,m.black);
    sheet(face,z,2.711,0,1.751,.58,m.glass);
    for(const r of [.546,.813]) {
      const pts=series(15).map(i=>{
        const a=Math.PI*i/14;
        return face(z+r*Math.cos(a),2.417+.71*r*Math.sin(a),.028);
      });
      k.tube(pts,.021,m.black,14,4);
    }
    for(const dx of [-.574,0,.574]) {
      g.beam(face(z,2.443,.026),face(z+dx,dx?2.828:2.986,.026),.034,m.black);
    }
    // Dark spandrels occupy the two corners above the shallow fanlight.
    for(const s of sides) {
      const shape=new THREE.Shape().moveTo(s*.887,2.396).lineTo(s*.887,3.021).lineTo(0,3.021);
      for(let i=0;i<=8;i++) {
        const a=Math.PI*i/16;
        shape.lineTo(s*.813*Math.sin(a),2.418+.577*Math.cos(a));
      }
      shape.closePath();
      onFace(g,face,new THREE.ExtrudeGeometry(shape,{depth:.059,bevelEnabled:false}).translate(z,0,-.026),m.black);
    }
    if(z<7) {
      inscription(face,'LE JARDIN',z,3.277,.102,.965,.122,m.scarlet);
      inscription(face,'de Joel Robuchon',z,3.135,.103,.93,.084,m.scarlet);
    }
    for(const s of sides) {
      const leaf=z<7 ? localFace(3.396,z+.814*s,.039*s) : localFace(2.984,z+.423*s,Math.PI/2);
      for(const u of [-.402,0,.402])panel(leaf,u,1.198,0,u?.043:.021,2.375,.038,m.iron);
      for(const y of [.052,1.103,2.355])panel(leaf,0,y,0,.838,y===1.103?.029:.076,.036,m.black);
      sheet(leaf,0,1.209,0,.803,2.313,m.glass);
      panel(leaf,z<7?.296:-.337*s,1.153,.052,.039,.487,.082,m.brass);
    }
  }
}

function palmiers(k:HallKit,f:Face,x:number,y:number,z:number,chocolate:boolean) {
  const {g,m}=k;
  // Two coiled halves meet at a point at the front of each palmier.
  for(const side of sides) {
    const p=series(10).map(i=>{
      const t=i/9,a=tau*1.13*t,rad=.047*(1-.798*t);
      return f(x+side*(.039+Math.sin(a)*rad),y,z+.006-Math.cos(a)*rad);
    });
    k.tube([f(x,y,z+.068),f(x+side*.067,y,z+.026),...p],.0116,
      chocolate&&side<0?m.wood:m.pastry,12,3);
  }
  g.add(new THREE.CylinderGeometry(.017,.017,.009,6),m.pastry,f(x,y-.008,z+.052));
}

function pastryCase(k:HallKit,f:Face,length:number,pans:number) {
  const {g,m,panel,sheet,light}=k;
  panel(f,0,.371,0,length,.736,.743,m.black);
  panel(f,0,.733,0,length+.015,.059,.788,m.marble);
  panel(f,0,.084,.378,length-.035,.029,.014,m.brass);
  const pitch=(length-.103)/pans;
  for(const s of sides) {
    panel(f,0,1.234,s*.358,length,.043,.036,m.iron);
    panel(f,0,1.209,s*.339,length-.061,.017,.025,m.silk);
    sheet(f,0,.986,s*.361,length,.466,m.glass);
    for(const j of sides)panel(f,j*(length/2-.018),.997,.351*s,.033,.498,.038,m.iron);
  }
  const top=new THREE.PlaneGeometry(length,.699).rotateX(-Math.PI/2).translate(0,1.235,0);
  onFace(g,f,top,m.glass);
  for(const i of series(pans)) {
    const x=(i+.5-pans/2)*pitch;
    panel(f,x,.773,0,pitch-.025,.024,.555,m.silk);
    panel(f,x,.821,.301,.148,.093,.009,m.lime);
    if(i)panel(f,x-pitch/2,.386,.377,.016,.527,.019,m.iron);
    light(...f(x,1.044,.172),.246);
    for(const j of [-1,0,1])for(const side of sides) {
      const u=x+j*(pitch-.185)*.43,v=side*.129;
      if(i%4===0)palmiers(k,f,u,.807,v,i===0);
      else if(i%4===1) {
        const [cx,cy,cz]=f(u,.826,v);
        k.round(cx,cy,cz,.07,.069,m.wood,.065,9);
        k.round(cx,cy+.036,cz,.067,.014,m.silk,.059,8);
        g.add(new THREE.OctahedronGeometry(.025),m.scarlet,[cx+.018,cy+.058,cz]);
      } else if(i%4===2) {
        const bread=new THREE.SphereGeometry(1,6,4).scale(.091,.044,.053).rotateY(.301*side);
        onFace(g,f,bread.translate(u,.814,v),m.pastry);
      } else {
        const [cx,cy,cz]=f(u,.804,v);
        k.round(cx,cy,cz,.061,.036,m.pastry,.082,9);
        k.disc(cx,cy+.019,cz,.062,m.silk,true,8);
      }
    }
  }
}

export function patisserie(k:HallKit) {
  const {g,m,box,deck,sheet,panel,inscription,light,spot,round}=k;
  const right=13.59;
  deck(3,right,1.25,10,0,m.checker,false,.376);
  deck(3,right,1.25,10,4.116,m.lime,true,.655);
  box(2.947,2.074,3.125,.109,4.168,3.75,m.black);
  box(right+.035,2.072,5.635,.091,4.172,8.77,m.black);
  box(8.295,2.063,10.053,10.601,4.131,.127,m.black);
  box(8.294,.276,1.288,10.602,.558,.074,m.black);
  // Clear returns on both south shop windows. The glazing and the trays
  // before the 1.25 m line already belong to the riverside facade.
  for(const [left,end] of [[3,3.53],[6.68,9.763],[12.96,right]]) {
    box((left+end)/2,2.064,1.309,end-left,4.161,.111,m.black);
  }
  shopDoors(k);
  const f=along(right-.009);
  for(const dz of [-3.134,3.134]) {
    const z=5.585+dz;
    panel(f,z,1.63,.061,1.693,3.151,.211,m.iron);
    for(let i=0;i<4;i++) {
      const y=.724+i*.415;
      panel(f,z,y,.307,1.683,.041,.394,m.black);
      panel(f,z,y-.028,.412,1.562,.019,.052,m.silk);
      for(let j=-2;j<=2;j++) {
        const pkg=new THREE.BoxGeometry(.177,.191,.21).rotateZ(.746);
        onFace(g,f,pkg.translate(z+j*.299,y+.161,.318),m.scarlet);
        panel(f,z+j*.299,y+.153,.431,.041,.044,.009,m.silk);
      }
    }
  }
  panel(f,5.564,1.98,.043,4.169,3.708,.118,m.black);
  for(const r of [1.532,1.591])for(const s of sides) {
    panel(f,5.564+s*(r+.158),1.986,.113,.015,2*r-.54,.011,m.scarlet);
    panel(f,5.564,1.986+s*r,.113,2*r-.224,.015,.011,m.scarlet);
    for(const t of sides) {
      const arc=series(7).map(i=>{
        const a=tau*i/24;
        return f(5.564+s*(r-.112+.27*Math.cos(a)),1.986+t*(r-.27+.27*Math.sin(a)),.113);
      });
      k.tube(arc,.009,m.scarlet,6,3);
    }
  }
  inscription(f,'J',5.438,2.395,.131,.197,.833,m.scarlet);
  inscription(f,'R',5.711,2.446,.131,.287,.736,m.scarlet);
  inscription(f,'LE JARDIN',5.564,1.746,.131,1.336,.146,m.scarlet);
  inscription(f,'de Joel Robuchon',5.564,1.54,.132,1.01,.094,m.scarlet);
  panel(f,5.564,.553,.37,4.196,1.105,.679,m.black);
  panel(f,5.564,1.116,.372,4.24,.051,.707,m.marble);
  for(const s of sides)for(let j=0;j<3;j++) {
    const z=5.564+s*(.97+.337*j);
    for(let i=0;i<j+3;i++) {
      panel(f,z,1.212+i*.127,.414,.318,.119,.288,m.scarlet);
      panel(f,z,1.247+i*.127,.561,.319,.014,.01,m.metal);
    }
  }
  pastryCase(k,localFace(10.978,5.48,Math.PI/2),5.057,6);
  pastryCase(k,localFace(6.619,8.657,Math.PI),3.592,4);
  const rear=across(9.96,true);
  for(let i=0;i<5;i++) {
    const x=-4.44-1.869*i;
    panel(rear,x,2.04,.019,1.802,3.829,.103,m.iron);
    panel(rear,x,2.04,.089,1.711,3.726,.08,m.black);
    panel(rear,x,2.04,.136,1.545,3.52,.024,m.iron);
    sheet(rear,x,2.04,.153,1.498,3.455,m.black);
  }
  round(7.31,2.059,3.447,.38,4.145,m.black,.38,20);
  round(7.31,.158,3.447,.42,.317,m.iron,.409,20);
  round(7.31,3.996,3.447,.445,.078,m.brass,.445,20);
  // Suspended brass sprays over the pastry cases.
  for(const [x,z] of [[10.91,4.212],[10.91,6.659],[6.624,8.615]]) {
    round(x,3.561,z,.009,1.134,m.brass,.009,6);
    for(let i=0;i<11;i++) {
      const a=2.4*i,r=.169+.049*i;
      const px=x+r*Math.sin(a),pz=z+r*Math.cos(a),py=2.971+.106*Math.sin(1.51*i);
      g.beam([x,2.996,z],[px,py,pz],.012,m.metal);
      const bud=new THREE.OctahedronGeometry(1).scale(.054,.096,.046).rotateZ(a);
      g.add(bud,m.silk,[px,py,pz]);
    }
    light(x,2.841,z,.637);
  }
  for(const x of [4.522,8.49,12.685])for(const z of [2.517,5.728,8.87]) {
    spot(x,4.116,z,.069,false,.671);
  }
  for(const [x,z] of [[4.31,3.233],[5.74,3.263],[8.096,4.902]]) {
    round(x,.372,z,.03,.741,m.iron,.032,8);
    round(x,.051,z,.205,.081,m.black,.175,10);
    round(x,.763,z,.383,.063,m.black,.383,16);
    for(const s of sides) {
      round(x,.334,z+.536*s,.026,.639,m.iron,.026,7);
      round(x,.047,z+.536*s,.157,.068,m.iron,.12,8);
      round(x,.619,z+.536*s,.176,.096,m.cloth,.174,12);
    }
  }
}

function setting(k:HallKit,side:number,z:number,variation:number) {
  const {g,m,box,round,disc}=k;
  const x=side*1.385;
  box(x,.72,z,.769,.068,.772,m.wood);
  box(x,.748,z,.754,.027,.759,m.black);
  round(x,.381,z,.049,.664,m.iron,.058,8);
  round(x,.07,z,.232,.068,m.black,.204,10);
  for(const s of sides) {
    disc(x+.212*s,.764,z,.122,m.lime,true,10);
    round(x+.215*s,.797,z,.039,.054,m.silk,.048,8);
    disc(x+.215*s,.827,z,.037,m.wood,true,8);
    box(x+.208*s,.768,z+.205*s,.164,.011,.089,m.lime);
  }
  // Low armless dining chair on the aisle side.
  const cx=.732*side;
  box(cx,.454,z,.441,.097,.419,m.black);
  box(cx-.209*side,.673,z,.066,.431,.431,m.iron);
  for(const dx of sides)for(const dz of sides) {
    g.beam([cx+.191*dx,.037,z+.187*dz],[cx+.16*dx,.443,z+.157*dz],.036,m.black);
  }
  if(variation%2) {
    round(x,.871,z+.261,.027,.207,m.metal,.017,6);
    round(x,1.026,z+.261,.099,.138,m.silk,.066,8);
  } else {
    box(x,.869,z-.267,.164,.219,.036,m.wood);
    box(x,.873,z-.241,.14,.174,.016,m.lime);
  }
}

function salonDesk(k:HallKit) {
  const {g,m,box,round,turned}=k;
  const z=12.492,top=.943;
  const drum=(r:number,base:number,height:number,mat:Surface)=>{
    const points:Plan=[];
    for(const s of sides)for(let i=0;i<=8;i++) {
      const a=Math.PI*(i/8-.5);
      points.push([s*(.908+r*Math.cos(a)),z+s*r*Math.sin(a)]);
    }
    g.extrude({points},base,height,mat);
  };
  drum(.289,.015,.093,m.brass);
  drum(.278,.104,.801,m.black);
  drum(.312,.898,top-.898,m.ebony);
  for(const s of sides) {
    for(let j=0;j<9;j++) {
      const angle=Math.PI*(j/9-.463);
      const x=s*(.908+.28*Math.cos(angle)),d=z+.28*Math.sin(angle);
      g.add(new THREE.CylinderGeometry(.013,.013,.811,5,1,true),m.iron,[x,.503,d]);
    }
    turned(.32*s,top,z,[
      [.054,.0],[.056,.121],[.053,.166],[.026,.217],[.019,.263],[.019,.296],
    ],m.black,9);
    round(.32*s,top+.084,z,.057,.078,m.brass,.057,9);
    round(.32*s,top+.286,z,.024,.065,m.metal,.02,8);
    round(.32*s,top+.321,z,.024,.019,m.black,.024,8);
    const x=.848*s;
    for(let i=0;i<3;i++) {
      const y=top+.047+i*.094;
      const w=.28-.059*i, d=.242-.046*i, cx=x+s*.027*i;
      box(cx,y,z,w,.091,d,m.scarlet);
      box(cx,y+.031,z,w+.003,.016,d+.003,m.cloth);
      box(cx+.041,y,z,.014,.094,d+.008,m.silk);
      box(cx,y,z+.031,w+.007,.095,.011,m.silk);
    }
    box(x-s*.217,top+.079,z-.124,.149,.138,.016,m.wood);
    box(x-s*.217,top+.121,z-.133,.111,.013,.01,m.metal);
  }
  for(let i=0;i<2;i++) {
    round(0,top+.113+i*.209,z,.165-i*.029,.214,m.scarlet,.165-i*.029,15);
    round(0,top+.189+i*.209,z,.167-i*.029,.016,m.cloth,.167-i*.029,15);
  }
  for(const s of sides) {
    k.tube([[0,1.364,z],[.076*s,1.423,z-.01],[.122*s,1.383,z],[0,1.369,z]],
      .012,m.black,6,4);
  }
}

export function teaRoom(k:HallKit) {
  const {m,box,deck}=k;
  // A continuous route remains on both sides of the carpet and down its
  // centre. The dark desk sits inside the first bay, away from the door.
  deck(-2.653,2.653,12.131,27.651,.016,m.wool,false,.418);
  salonDesk(k);
  for(const side of sides) {
    for(let i=0;i<4;i++) {
      const z=firstPier+(i+.5)*span;
      const count=i?2:1,centre=z+(i?0:.962);
      const l=i?2.968:1.198;
      box(2.069*side,.237,centre,.596,.444,l,m.black);
      box(2.292*side,.657,centre,.149,.827,l+.058,m.cloth);
      box(2.379*side,.578,centre,.065,1.044,l+.118,m.black);
      for(const s of sides) {
        box(2.047*side,.522,centre+s*(l/2+.036),.732,.621,.097,m.black);
        box(2.047*side,.843,centre+s*(l/2+.036),.717,.037,.095,m.cloth);
      }
      for(let j=0;j<count;j++) {
        const at=centre+(j-(count-1)/2)*l/count;
        box(1.972*side,.461,at,.521,.137,l/count-.021,m.cloth);
        setting(k,side,at,j+i+side);
      }
    }
  }
}
