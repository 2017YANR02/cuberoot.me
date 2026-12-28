import * as THREE from 'three';
import { ends, foyer, pi, type Kit } from './space-shanghai-insurance-tower-kit';
import { liftDoors, liftLanding, planter } from './space-shanghai-insurance-tower-fixtures';

function sconce(k: Kit, x: number, z: number, side: number, across=false) {
  const { box, m, column, g, point }=k;
  const y=4.888;
  const wall=(dx: number,d: number): [number,number] => across ? [x+d*side,z-dx] : [x+dx,z+d*side];
  const turn=across ? -pi/2 : 0;
  const bowl=new THREE.SphereGeometry(.56,12,4,0,2*pi,pi/2,pi/2);
  g.add(bowl.scale(1,.765,.95),m.light,point(x,y,z));
  column(m.brass,x,z,y-.077,y+.127,.603,.628,16);
  column(m.black,x,z,y+.116,y+.161,.619,.619,16);
  const [u,v]=wall(0,.218);
  box(m.brass,[.463,.833,.214],[u,y+.439,v],turn);
  for (const dx of [-.168,.168]) {
    const [a,b]=wall(dx,.074), [c,d]=wall(dx*.694,-.548);
    box(m.light,[.098,.63,.077],[a,y+.437,b],turn);
    box(m.brass,[.053,1.377,.062],[c,y+.123,d],turn);
  }
}

// The central barrel is higher than the two entry passages. Each passage
// springs between granite piers and has an arched, bronze-trimmed transom.
function vault(k: Kit, a: number, b: number, spring: number, r: number, depth: number, mat: THREE.Material) {
  const { parts, point }=k;
  const p=(i: number,z: number) => point(r*Math.cos(i*pi/20),spring+depth*Math.sin(i*pi/20),z);
  for (let i=0; i<20; i++) parts(mat).quad(p(i,a),p(i,b),p(i+1,b),p(i+1,a));
}

function portal(k: Kit, side: number) {
  const { m, box, parts, point } = k;
  const d=7.79*side, r=3.381, base=11.792;
  const trim=parts(m.brass);
  // Brass strips set flush into the black bands only need a front.
  const inlay=(u: number,h: number,w: number,height: number,off: number) => {
    const v=d-side*off, l=u+side*w/2, right=u-side*w/2;
    trim.quad(point(l,h-height/2,v),point(right,h-height/2,v),point(right,h+height/2,v),point(l,h+height/2,v));
  };
  const pt = (i: number, w: number, h: number, offset: number) =>
    point((r+w)*Math.cos(pi*i/20),h+(2.707+w)*Math.sin(pi*i/20),d-offset*side);
  for (let i=0; i<20; i++) {
    const a=side>0 ? i : i+1, b=side>0 ? i+1 : i;
    const x=(j: number)=>r*Math.cos(pi*j/20);
    parts(m.shadow).quad(pt(a,0,base,0),pt(b,0,base,0),point(x(b),17.864,d),point(x(a),17.864,d));
    trim.quad(pt(a,0,base,.057),pt(b,0,base,.057),pt(b,.327,base,.057),pt(a,.327,base,.057));
    // Radiate from the spring line. A quad here collapses at each end.
    const y=17.864;
    parts(m.shadow).triangle(point(0,y,d),pt(b,0,y,0),pt(a,0,y,0));
    trim.quad(pt(a,0,y,.04),pt(b,0,y,.04),pt(b,.101,y,.04),pt(a,.101,y,.04));
  }
  for (const end of ends) {
    box(m.shadow,[1.228,6.149,.192],[end*3.952,14.857,d+.106*side]);
    box(m.brass,[1.228,.323,.271],[end*3.952,base+.123,d]);
    for (const u of [4.443,3.884,.387])
      box(m.brass,[.106,u<1?6.255:5.895,.134],[end*u,u<1?17.534:14.886,d-side*.085]);
    box(m.brass,[1.604,.091,.083],[end*3.646,13.898,d-side*.103]);
    box(m.paint,[1.21,.366,3.654],[end*3.975,base+.142,d+1.826*side]);
  }
  for (const h of [15.047,15.881,16.934,17.687])
    box(m.brass,[9.04,h===15.047?.335:.068,.126],[0,h,d-side*.12]);
  const lo=Math.min(d,d+3.64*side), hi=Math.max(d,d+3.64*side);
  vault(k,lo,hi,base,r,2.707,m.paint);
  for (const z of [8.153,9.557,10.923])
    vault(k,z*side-.086,z*side+.086,base-.106,r,2.714,m.marble);
  for (const end of ends) {
    const x=7.618*end;
    box(m.marble,[6.136,20.756,3.613],[x,foyer+10.355,d+1.827*side]);
    box(m.black,[6.162,.363,3.662],[x,foyer+.166,d+1.825*side]);
    for (const [i,h] of [3.092,4.88,8.093,9.904,13.15,14.923,18.146,19.927].entries()) {
      box(m.black,[6.199,.47,3.671],[x,h,d+1.811*side]);
      // Narrow brass return-air grilles on alternating stone courses.
      if (!(i%2)) for (const s of ends) {
        const u=x+s*2.23;
        for (let j=-2; j<=2; j++) {
          inlay(u+j*.086,h,.036,.463,.037);
          inlay(u,h+j*.092,.462,.022,.042);
        }
      }
    }
    sconce(k,x,d-side*.339,side);
    for (const j of [0,1,2,3])
      k.column(m.cool,end*4.021,d+side*(.47+j*.874),base-.115,base-.027,.107,.128,8);
  }
  // A lower coffered canopy carries the skylights back to the glazing.
  box(m.paint,[21.21,.463,4.319],[0,10.843,side*13.478]);
  for (let j=-4; j<=4; j++) {
    box(m.marble,[.297,.37,4.252],[j*2.382,10.487,side*13.489]);
    for (const z of [12.287,14.408]) {
      if (j!==4) box(m.cool,[1.511,.052,1.378],[(j+.5)*2.382,10.598,side*z]);
    }
  }
  for (const z of [11.441,13.428,15.515]) box(m.marble,[21.159,.357,.269],[0,10.471,z*side]);
  box(m.shadow,[9.104,7.874,.315],[0,15.253,side*11.524]);
  for (const u of [-3.62,-.332,.332,3.62])
    box(m.brass,[.086,4.314,.133],[u,13.328,side*11.324]);
  box(m.brass,[9.136,.255,.137],[0,11.607,side*11.316]);
  for (const end of ends) {
    box(m.marble,[.253,9.478,4.244],[end*10.495,foyer+4.725,13.502*side]);
    box(m.black,[.275,.341,4.259],[end*10.492,foyer+.156,13.508*side]);
  }
  for (const x of [-8.35,8.35]) {
    box(m.shadow,[4.842,9.326,1.064],[x,15.491,side*12.456]);
    for (const z of [12.537,13.911,15.163])
      box(m.stone,[.476,9.6,.337],[x,15.537,side*z]);
  }
}

function ceiling(k: Kit) {
  const { m, box, column }=k;
  vault(k,-7.822,7.822,17.89,3.434,2.81,m.paint);
  for (const z of [-6.544,-3.271,0,3.271,6.544]) {
    vault(k,z-.123,z+.123,17.761,3.452,2.807,m.marble);
    box(m.paint,[17.114,.238,.224],[0,20.813,z]);
  }
  for (const s of ends) {
    box(m.paint,[7.457,.312,15.731],[s*7.148,18.028,0]);
    box(m.marble,[.325,.223,15.762],[s*3.438,17.885,0]);
    box(m.cool,[.125,.061,15.658],[s*3.77,17.861,0]);
    for (let j=-3; j<=3; j++) for (const d of [4.937,7.12,9.327])
      column(m.cool,s*d,j*2.294,17.763,17.917,.135,.147,8);
  }
}

function sideGallery(k: Kit, side: number) {
  const { box, m, glass, column }=k;
  box(m.marble,[.729,14.212,15.731],[side*10.765,14.182,0]);
  for (const e of ends) {
    box(m.marble,[.94,6.083,3.154],[side*10.727,4.152,e*6.275]);
    box(m.marble,[3.618,6.04,.395],[side*12.253,4.152,e*4.794]);
    box(m.black,[3.801,.437,.414],[side*12.254,1.476,e*4.777]);
    for (const h of [3.092,4.882])
      box(m.black,[.99,.465,3.145],[side*10.712,h,e*6.269]);
    sconce(k,side*9.89,e*5.951,side,true);
    for (const u of [12.075,12.636])
      column(m.cool,u*side,e*3.605,6.913,7.122,.091,.116,8);
  }
  for (const h of [8.093,9.904,13.15,14.923]) box(m.black,[.821,.47,15.736],[side*10.784,h,0]);
  // Match the arch opposite the entrance, returned over each lift lobby.
  const arch=(i: number,w: number,x: number) =>
    k.point(side*x,11.792+(2.707+w)*Math.sin(pi*i/20),-side*(3.38+w)*Math.cos(pi*i/20));
  const high=(i: number) => k.point(side*10.294,17.918,-side*3.38*Math.cos(pi*i/20));
  for (let i=0; i<20; i++) {
    k.parts(m.shadow).quad(arch(i,0,10.294),arch(i+1,0,10.294),high(i+1),high(i));
    k.parts(m.brass).quad(arch(i,0,10.181),arch(i+1,0,10.181),arch(i+1,.323,10.181),arch(i,.323,10.181));
    k.parts(m.paint).quad(arch(i,0,10.181),arch(i,0,10.406),arch(i+1,0,10.406),arch(i+1,0,10.181));
  }
  for (const e of ends) {
    box(m.shadow,[.166,6.081,.754],[side*10.388,14.831,e*3.755]);
    box(m.brass,[.243,.349,.853],[side*10.267,11.946,e*3.769]);
    box(m.brass,[.131,5.788,.107],[side*10.251,14.929,e*3.908]);
    box(m.brass,[.131,3.383,.107],[side*10.241,16.169,e*.335]);
  }
  for (const h of [15.083,15.882,16.935,17.725])
    box(m.brass,[.161,h===15.083?.329:.104,8.197],[side*10.201,h,0]);
  box(m.paint,[3.657,.253,9.513],[side*12.155,7.123,0]);
  box(m.black,[.713,.318,9.713],[side*10.511,7.115,0]);
  // Seven normal lanes and one wider, open lane on each side.
  const separators=[-4.362,-3.336,-2.31,-1.284,-.258,.768,1.794,2.82,4.374];
  for (const [i,v] of separators.entries()) {
    box(m.steel,[1.398,.876,.156],[side*9.944,foyer+.463,v]);
    box(m.shadow,[1.436,.099,.204],[side*9.944,foyer+.913,v]);
    box(m.cool,[.113,.021,.069],[side*9.373,foyer+.966,v]);
    if (i<separators.length-1) {
      glass(m.clear,[side*9.771,v+.092],[side*10.31,v+.125],foyer+.186,foyer+.808);
      box(m.steel,[.036,.637,.041],[side*10.312,foyer+.497,v+.123]);
    }
  }
  for (const end of ends) {
    box(m.marble,[9.056,4.542,2.804],[side*17.991,3.537,end*3.248]);
    box(m.marble,[1.12,4.642,2.948],[side*13.796,3.573,end*3.258]);
    box(m.black,[.159,2.989,.185],[side*13.196,foyer+1.481,end*1.889]);
    box(m.brass,[.048,2.962,.063],[side*13.107,foyer+1.483,end*1.835]);
    for (let j=-1; j<=1; j++) {
      if (side>0 && end>0 && j===1) continue;
      liftDoors(k,side*(17.941+j*2.699),foyer,end*1.842,end>0?pi:0,side>0);
    }
  }
  box(m.marble,[.876,4.521,4.009],[side*22.141,3.513,0]);
  box(m.black,[.187,.259,4.011],[side*13.192,foyer+2.877,0]);
  box(m.brass,[.073,.054,3.861],[side*13.103,foyer+2.94,0]);
  for (const h of [4.879,6.231]) box(m.black,[.159,.226,9.122],[side*13.296,h,0]);
  box(m.paint,[9.571,.378,3.743],[side*17.41,foyer+2.864,0]);
  box(m.marble,[.241,3.338,9.138],[side*13.414,foyer+4.182,0]);
  liftLanding(k,side*17.625,foyer,0,pi/2);
  planter(k,side*21.041,foyer,-1.154,1.66,true);
}

function welcome(k: Kit) {
  const { box, m, column }=k;
  // The polished banding turns back at the vestibule rather than simply
  // painting a line through the threshold and the circular flower bed.
  for (const side of ends) {
    for (const [u,w] of [[2.802,.046],[3.076,.133],[3.878,.314],[4.238,.091]])
      box(m.black,[w,.021,30.964],[side*u,foyer-.002,0]);
    for (const v of [3.18,3.889])
      box(m.black,[8.011,.013,.169],[side*8.498,foyer+.002,-v]);
    for (const z of ends)
      box(m.black,[5.91,.012,.208],[side*7.46,foyer+.003,z*7.457]);
    for (const z of [-11.6,11.6]) {
      box(m.black,[1.073,.541,5.389],[side*3.787,foyer+.258,z]);
      for (let i=-2; i<=2; i++) {
        const leaf=new THREE.IcosahedronGeometry(1,0).scale(.542,.471,.788).rotateY(i*.263);
        k.g.add(leaf,i%2?m.leaf:m.hedge,k.point(side*3.787,foyer+.733,z+i*.984));
      }
    }
    planter(k,side*8.698,foyer,-6.66,2.051,true);
  }
  column(m.steel,0,11.329,foyer,foyer+.781,1.207,1.229,24);
  for (const h of [.119,.652]) column(m.shadow,0,11.329,foyer+h,foyer+h+.075,1.239,1.239,24);
  planter(k,0,foyer+.781,11.329,1.768,true);
  // Black return desk, inset brass rail and flanking bonsai.
  box(m.black,[4.132,1.074,.713],[-6.854,foyer+.528,5.714]);
  box(m.marble,[4.338,.092,.875],[-6.854,foyer+1.069,5.676]);
  box(m.brass,[4.133,.058,.071],[-6.854,foyer+.229,5.347]);
  box(m.black,[.754,1.112,1.689],[-8.712,foyer+.548,6.625]);
  for (const x of [-7.467,-6.133]) {
    box(m.shadow,[.531,.306,.044],[x,foyer+1.288,5.822]);
    box(m.steel,[.083,.194,.093],[x,foyer+1.174,5.798]);
  }
  planter(k,-8.604,foyer+1.107,6.146,.812,true);
  box(m.wood,[1.741,.154,.777],[7.39,foyer+.672,6.746]);
  for (const s of ends) for (const e of ends)
    box(m.black,[.075,.711,.075],[7.39+s*.713,foyer+.349,6.746+e*.252]);
  planter(k,7.39,foyer+.742,6.746,1.169);
}

export function insuranceHall(k: Kit) {
  ceiling(k);
  for (const s of ends) {
    portal(k,s);
    sideGallery(k,s);
  }
  welcome(k);
}

