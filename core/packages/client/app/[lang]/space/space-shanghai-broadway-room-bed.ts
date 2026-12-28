import * as THREE from 'three';
import { both, pi, samples } from './space-bund-regent-interiors-kit';
import type { Joinery } from './space-shanghai-broadway-room-kit';
import type { Vec3 } from './space-state';

// The runner and the padded duvet follow exactly the same hem. Work in bed
// coordinates, with +Z from the veneered headboard towards the corner windows.
function covers(k: Joinery) {
  const { m, add, ellipse, place } = k;
  function cover(x:number, v:number): Vec3 {
    const l=Math.abs(x),side=Math.max(0,(l-.897)/.23),foot=Math.max(0,(v-2.09)/.304);
    const drape=Math.max(side,foot)+.165*Math.min(side,foot);
    const crease=Math.sin(x*27+v*3)+.66*Math.cos(x*11-v*13);
    const px=l<.897?l:.897+(.083+.009*Math.sin(v*18))*Math.sin(side*1.61);
    const z=v<2.09?v:2.09+(.107+.012*Math.cos(x*23))*Math.sin(foot*1.619);
    const y=.697-.316*(1-Math.cos(drape*1.497))+.004*crease+.007*Math.cos(v*4.87);
    return [Math.sign(x)*px,y,z];
  }
  // Adjoining strips share literal edge coordinates. A second fabric layer
  // intersected at the turned corners when the two grids had different rows.
  function cloth(mat: THREE.Material, from:number, to:number, steps:number) {
    const geo = new THREE.PlaneGeometry(2,1,36,steps);
    const p = geo.getAttribute('position');
    for(let i=0;i<p.count;i++) {
      const u=(i%37)-18;
      const x=Math.sign(u)*(Math.abs(u)<13?Math.abs(u)*.897/13:.897+.23*(Math.abs(u)-13)/5);
      const v=from+(to-from)*Math.floor(i/37)/steps;
      p.setXYZ(i,...cover(x,v));
    }
    geo.computeVertexNormals();
    add(mat,geo);
  }
  cloth(m.duvet,.207,1.207,12);
  cloth(m.cabernet,1.207,1.265,1);
  cloth(m.gold,1.265,1.271,1);
  cloth(m.ochre,1.271,1.703,7);
  cloth(m.gold,1.703,1.709,1);
  cloth(m.cabernet,1.709,1.772,1);
  cloth(m.duvet,1.772,2.09,4);
  cloth(m.duvet,2.09,2.394,6);

  // Narrow embroidery is conformed to the wavy, turned edge of the cloth.
  for (const s of both) for(let i=0;i<3;i++) for(let j=0;j<5;j++) {
    const x=s*(.528+.145*i), z=1.495+.038*Math.cos(i*pi), a=j*2*pi/5;
    const geo=new THREE.CircleGeometry(1,7).scale(.011,.024,1).rotateZ(a).rotateX(-pi/2);
    const p=geo.getAttribute('position');
    for(let t=0;t<p.count;t++){
      const [u,v,w]=cover(x-.026*Math.sin(a)+p.getX(t),z-.026*Math.cos(a)+p.getZ(t));
      p.setXYZ(t,u,v+.0035,w);
    }
    geo.computeVertexNormals();
    add(m.linen,geo);
  }
  for (const s of both) {
    // Large cotton pillows and embroidered square shams.
    k.cushion(m.duvet,s*.444,.841,.382,.881,.486,.266,-.49,.024*s,.44,18);
    k.cushion(m.ochre,s*.409,.87,.614,.471,.431,.165,-.217,-.061*s,.53,16);
    const seam = samples<Vec3>(32,t=>{
      const u=Math.cos(2*pi*t), v=Math.sin(2*pi*t);
      return [s*.409+.234*Math.sign(u)*Math.abs(u)**.63,
        .87+.209*Math.sign(v)*Math.abs(v)**.63,.625-v*.04];
    }).slice(0,-1);
    k.tube(m.walnut,seam,.005,32,true);
    place(s*.409,.875,.693,0,()=>{
      for(let i=0;i<8;i++) {
        const a=i*pi/4;
        ellipse(m.linen,.036*Math.cos(a),.036*Math.sin(a),.013,.024,.008,a,8);
      }
      ellipse(m.gold,0,0,.014,.018,.018);
    });
  }
}

// The hotel photograph shows a pair of folded bath towels on the runner.
// The necks are tapered rolls, not a pair of freestanding bird figurines.
function swans(k:Joinery) {
  const {m,cushion,add,ball,rod}=k;
  for(const s of both) {
    cushion(m.duvet,.275*s,.732,1.484,.466,.073,.216,.008,.066*s,.57,16);
    cushion(m.duvet,.243*s,.765,1.477,.413,.055,.18,.014,-.087*s,.61,14);
    const fan=new THREE.PlaneGeometry(1,1,10,24), p0=fan.getAttribute('position');
    for(let i=0;i<p0.count;i++) {
      const u=p0.getX(i)+.5, v=2*p0.getY(i);
      const fold=.027*Math.cos(v*3.9*pi+.44*u);
      const x=.114+.428*u-.052*Math.abs(v)**1.72;
      const z=1.481+(.06+.079*u)*v;
      const y=.759+.044*Math.sin(pi*u)+.033*u+.043*u*u+u*fold-.019*Math.abs(v);
      p0.setXYZ(i,s*x,y,z);
    }
    fan.computeVertexNormals();
    add(m.duvet,fan);
    const curve=new THREE.CatmullRomCurve3([
      [.221,.777,1.487],[.143,.814,1.482],[.101,.923,1.48],[.112,1.075,1.475],
      [.093,1.136,1.468],[.046,1.147,1.46],[.017,1.117,1.455],[.009,1.088,1.459]
    ].map(([x,y,z])=>new THREE.Vector3(s*x,y,z)));
    const geo=new THREE.TubeGeometry(curve,20,.036,9,false);
    const p=geo.getAttribute('position'), axis=new THREE.Vector3();
    for(let i=0;i<p.count;i++) {
      const t=Math.floor(i/10)/20;
      const point=curve.getPointAt(t);
      const scale=(1.706-1.76*t+.343*Math.exp(-((t-.807)**2)*75))*(1+.037*Math.cos(i*2.094));
      axis.fromBufferAttribute(p,i).sub(point).multiplyScalar(Math.max(.22,scale)).add(point);
      p.setXYZ(i,axis.x,axis.y,axis.z);
    }
    geo.computeVertexNormals();
    add(m.duvet,geo);
  }
  rod(m.leaf,[.003,.717,1.454],[.003,1.028,1.456],.004);
  for(const t of both) ball(m.leaf,.023*t,.976,1.456,.012,.042,.007,8,0,-t*.499);
  for(let j=0;j<7;j++) {
    const a=j*2*pi/7;
    ball(m.ochre,.019*Math.cos(a),1.047,.019*Math.sin(a)+1.452,.014,.033,.009,8,.28*Math.sin(a),-.44*Math.cos(a));
  }
  ball(m.gold,0,1.053,1.454,.015,.012,.014,7);
}

function bedside(k:Joinery) {
  const { m,piece,rect,disc,rod }=k;
  for(const s of both) {
    const x=1.233*s;
    piece(m.wenge,x,.073,.233,.462,.138,.363);
    piece(m.walnut,x,.299,.252,.536,.438,.448,.017);
    piece(m.maple,x,.565,.252,.567,.071,.473,.015);
    for(const y of [.232,.429]) {
      piece(m.maple,x,y,.483,.477,.158,.022,.005);
      rect(m.walnut,x,y,.496,.429,.115,.009,.005);
      rod(m.gold,[x,y,.491],[x,y,.524],.015);
      rod(m.gold,[x-.042,y,.524],[x+.042,y,.524],.012);
    }
    piece(m.wenge,x,.779,.022,.393,.118,.042);
    for(let i=0;i<4;i++) {
      const u=x+(i-1.5)*.086;
      piece(i===0?m.gold:m.bronze,u,.775,.047,.074,.079,.011);
      piece(m.satin,u,.798,.056,.015,.006,.003);
    }
    piece(m.wenge,x+s*.052,.619,.209,.201,.038,.171,.007);
    piece(m.gold,x+s*.052,.639,.208,.165,.008,.138);
    piece(m.wenge,x+s*.052,.826,.205,.081,.375,.072);
    for(const y of [.721,.828,.935])piece(m.bronze,x+s*.052,y,.205,.085,.01,.075);
    piece(m.glow,x+s*.052,1.131,.205,.223,.321,.195,.009);
    for(const y of [.967,1.295])piece(m.bronze,x+s*.052,y,.205,.225,.008,.197);
    disc(m.gold,x+s*.052,1.307,.205,.012,.023);
    if(s<0) {
      // A small leather notepad, pen and a row of alarm controls.
      piece(m.wenge,x+.11,.61,.367,.186,.017,.124);
      piece(m.satin,x+.105,.62,.367,.132,.007,.109);
      rod(m.gold,[x+.04,.626,.41],[x+.146,.626,.307],.007);
      piece(m.piano,x-.147,.645,.393,.125,.088,.049,.012);
      for(let i=0;i<4;i++)piece(m.linen,x-.185+.025*i,.649,.419,.013,.032,.004);
    } else {
      disc(m.shell,x-.132,.61,.337,.076,.016);
      k.turn(m.glass,x-.132,.618,.337,[[.026,.001],[.034,.009],[.036,.087],[.033,.088],[.031,.015]],1,12);
    }
  }
}

function armoire(k:Joinery) {
  const { m, piece, place, rect, handle }=k;
  // The corner cabinet with two square brass escutcheons sits diagonally
  // between the two existing windows, just below the transoms.
  place(1.156,0,8.642,-2.356,()=>{
    piece(m.walnut,0,.092,0,.976,.175,.47);
    piece(m.maple,0,.965,0,1.044,1.672,.482,.017);
    piece(m.walnut,0,1.775,0,1.048,.043,.494);
    for(const s of both) {
      const x=s*.251;
      piece(m.maple,x,.954,.247,.49,1.568,.03,.007);
      rect(m.walnut,x,.954,.263,.478,1.55,.009,.006);
      piece(m.gold,s*.058,1.131,.271,.095,.224,.018,.006);
      handle(s*.046,1.134,.28,.073,m.bronze);
    }
  });
}

function armchair(k:Joinery) {
  const {m,place,piece,cushion,drumLamp}=k;
  place(1.114,0,7.363,-1.285,()=>{
    for(const s of both)for(const t of both)
      piece(m.walnut,s*.314,.092,t*.292,.061,.183,.064);
    piece(m.boucle,0,.233,0,.791,.236,.741,.051);
    cushion(m.boucle,0,.672,-.311,.775,.762,.199,-.11,0,.42);
    cushion(m.boucle,0,.395,.073,.673,.195,.637,.033,0,.37);
    for(const s of both) piece(m.boucle,s*.352,.467,.014,.133,.309,.68,.052);
  });
  drumLamp(.831,0,7.958,1.611,.228);
}

export function bedroom(k:Joinery) {
  const {m,place,piece,rect,disc,ring,picture}=k;
  place(5.052,0,7.67,pi/2,()=>{
    // Official double bed size 1.80 x 2.00 metres.
    piece(m.wenge,0,.137,1.188,1.71,.249,1.899,.049);
    piece(m.walnut,0,.284,1.154,1.829,.107,2.011,.045);
    piece(m.duvet,0,.467,1.15,1.8,.341,2,.071);
    piece(m.duvet,0,.615,1.142,1.791,.121,1.971,.052);
    piece(m.maple,0,.709,.067,2.132,1.211,.139,.027);
    rect(m.walnut,0,.769,.141,2.062,1.041,.013,.01);
    for (const s of both) piece(m.gold,s*1.039,.827,.151,.013,.93,.013);
    place(0,2.041,.001,0,()=>picture('pattern',1.702,.537));
    covers(k);
    swans(k);
    bedside(k);
  });

  armoire(k);
  armchair(k);
  disc(m.bronze,2.652,2.899,7.73,.102,.04);
  disc(m.bronze,2.652,2.772,7.73,.011,.236);
  disc(m.glow,2.652,2.622,7.73,.288,.213,.288,1,32);
  for(const s of both) ring(m.gold,2.652,2.622+s*.108,7.73,.289,.006);
  disc(m.satin,2.652,2.509,7.73,.282,.009,.282,1,32);
  disc(m.gold,2.652,2.497,7.73,.027,.021);
}
