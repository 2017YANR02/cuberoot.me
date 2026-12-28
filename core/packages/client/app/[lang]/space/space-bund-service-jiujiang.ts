import * as THREE from 'three';
import { onFace, planPoint, type Face, type Point } from './space-shanghai-block';
import { pavement, type Service } from './space-bund-service-kit';

const axes = [2.838,6.347];
const bay = (axes[0]+axes[1])/2;
const signs = [-1,1];

// The narrow Jiujiang Road head of the L is the retained historic front,
// with a pair of rounded oriels and a fourth-storey iron balcony. The
// modern curtain wall resumes behind a setback above its cornice.
export function jiujiang(k: Service, east: Point, west: Point, end: Point, rear: Point) {
  const {box, m, line} = k;
  const street = line(east,west), w = street.w;
  const f: Face = (x,y,z) => street.f(x+w/2,y,z);
  const back = line(end,rear);
  k.curtain(back.f,.048,back.w-.054,18.844,22.507,.053,10,4);
  box(back.f,back.w/2,22.482,22.762,.144,back.w,.292,m.grey);
  box(f,0,2.346,10.479,.017,w-.211,2.798,m.plaster);
  box(f,0,10.45,18.593,.014,w-.126,.181,m.plaster);
  passage(k,f,w);
  for(const side of signs) {
    oriel(k,f,side*bay);
    for(const axis of axes) pilaster(k,f,axis*side);
    for(let i=0;i<3;i++) sash(k,f,side*bay+(i-1)*.972,14.62,17.731,.877,.063);
    box(f,side*(w/2-.144),pavement-.041,18.688,.09,.303,.428,m.plaster);
  }

  // Two flights of tall centre windows sit between continuous slender
  // ribs. Shallow panels are recessed into the waist between the lights.
  const pitch=.991;
  for (let i=-2;i<=2;i++) {
    const x=i*pitch;
    sash(k,f,x,6.147,9.579,.86,.051);
    sash(k,f,x,10.844,13.683,.86,.051);
    sash(k,f,x,14.574,17.749,.827,.066);
    panel(k,f,x,9.606,10.82,.892,.141);
    for(const y of [17.731,17.797]) box(f,x,y,y+.047,.183,.964,.185,m.trim);
  }
  for (let i=0;i<=5;i++) {
    const x=(i-2.5)*pitch;
    box(f,x,6.063,13.916,.32,.136,.342,m.trim);
    box(f,x,13.57,13.918,.581,.184,.422,m.trim);
    box(f,x,13.783,14.013,.851,.237,.546,m.plaster);
    box(f,x,14.5,17.941,.239,.133,.227,m.trim);
  }
  // Low stone balustrade above the carriage entrance.
  for(const [y,h,d] of [[5.31,.081,.206],[5.385,.123,.312],[5.493,.067,.351],[5.55,.063,.393]])
    box(f,0,y,y+h,d,5.891,.413,m.trim);
  box(f,0,5.512,5.727,.828,5.326,.913,m.plaster);
  for(let j=-10;j<=10;j++) {
    const x=j*.244;
    box(f,x,5.721,6.124,.749,.085,.176,m.trim);
    box(f,x,5.787,5.928,.778,.128,.21,m.trim);
    box(f,x,6.039,6.141,.791,.157,.236,m.trim);
  }
  box(f,0,6.119,6.221,.818,5.365,.274,m.trim);
  box(f,0,6.205,6.273,.872,5.41,.341,m.plaster);
  balcony(k,f);

  for (let i=-11;i<=11;i++) {
    const x=i*.59;
    box(f,x,17.889,18.173,.355,.178,.352,m.trim);
    box(f,x,18.027,18.287,.542,.206,.262,m.trim);
    box(f,x,18.187,18.392,.793,.245,.402,m.trim);
  }
  for(const [y,h,d] of [[17.767,.074,.243],[17.834,.089,.309],[18.346,.127,.779],
    [18.453,.066,.861],[18.512,.142,.895],[18.628,.087,.737],[18.692,.231,.452],[18.906,.092,.547]]) {
    box(f,0,y,y+h,d,w+.04,.143+d,m.trim);
  }
}

function passage(k: Service, f: Face, w: number) {
  const {box,m,rod}=k;
  const y=pavement;
  // A recessed central gate with stone returns. The narrower lateral
  // doors are set back behind round masonry piers on rusticated plinths.
  box(f,0,y-.164,y+.009,.066,w,2.836,m.floor);
  box(f,0,y+.002,2.376,-2.227,5.46,.412,m.black);
  for (let i=0;i<20;i++) {
    const low=y+.044+i*.141;
    box(f,0,low,low+.126,-2.194,5.163,.077,m.transom);
  }
  for(const s of signs) {
    box(f,2.583*s,y+.001,2.354,-.051,.175,2.445,m.grey);
    box(f,6.417*s,y-.032,2.365,.006,.789,2.561,m.plaster);
    box(f,2.929*s,y-.012,2.38,.023,.784,2.639,m.plaster);
    box(f,bay*s,y-.012,2.417,-.393,2.759,.362,m.bronze);
    for(const t of signs) {
      const x=bay*s+.654*t;
      box(f,x,y+.113,2.272,-.369,1.207,.088,m.transom);
      box(f,x,y+.182,2.183,-.341,1.112,.048,m.bronze);
      for (const dx of [-.324,0,.324]) box(f,x+dx,y+.273,2.101,-.325,.021,.033,m.transom);
      rod(f,bay*s+.126*t,.443,1.189,-.302,.02,m.metal,8);
    }
    box(f,bay*s,2.315,4.028,.073,2.807,.172,m.trim);
    for (let i=-4;i<=4;i++) {
      const x=bay*s+i*.318;
      rod(f,x,2.554,4.042,.066,.159,m.plaster,12);
      box(f,x,2.377,2.566,.181,.206,.173,m.plaster);
      box(f,x,2.398,2.51,.205,.111,.051,m.trim);
    }
    box(f,bay*s,5.015,5.094,.094,3.272,.114,m.joints);
    for(let i=-14;i<=14;i++) box(f,bay*s+i*.111,5.016,5.097,.158,.059,.098,m.trim);
  }
  for(let i=-2;i<=2;i++) {
    const x=i*1.028;
    panel(k,f,x,2.717,4.051,.848,.09);
    for(const t of [-.353,0,.353]) box(f,x+t,2.372,2.548,.133,.199,.15,m.trim);
  }
  for (const x of [-1.795,1.795]) box(f,x,2.338,2.351,-1.045,.137,.319,m.light);
}

function panel({box,m}:Service,f:Face,x:number,y:number,top:number,w:number,d:number) {
  for(const s of signs) box(f,x+s*(w/2-.041),y,top,d,.088,d+.056,m.trim);
  for(const low of [y,top-.069]) box(f,x,low,low+.069,d+.009,w-.126,d+.065,m.trim);
  box(f,x,y+.107,top-.11,d-.044,w-.238,d,m.plaster);
}

function pilaster({box,m,rod,g}:Service,f:Face,x:number) {
  for (let i=0;i<5;i++) {
    const y=pavement+.584*i;
    box(f,x,y+.002,y+.579,.273,.721,.497,m.grey);
  }
  box(f,x,2.385,2.472,.301,.742,.604,m.joints);
  rod(f,x,2.433,5.412,.066,.328,m.stone,20);
  for (const y of [2.502,3.272,4.047,4.821,5.258]) rod(f,x,y,y+.011,.066,.331,m.grey,20);
  for(const [y,top,r] of [[5.231,5.31,.351],[5.298,5.455,.39],[5.44,5.573,.439]])
    rod(f,x,y,top,.064,r,m.trim,16);
  for(let i=-3;i<=3;i++) {
    const a=i*.377;
    box(f,x+.364*Math.sin(a),5.392,5.52,.08+.371*Math.cos(a),.08,.111,m.plaster);
  }
  box(f,x,5.516,18.339,.28,.626,.347,m.plaster);
  for(const s of signs) for(const i of [0,1])
    box(f,x+s*(.278-.072*i),5.522,18.269,.336+.021*i,.049,.104,m.trim);
  box(f,x,17.964,18.223,.433,.689,.441,m.trim);
  box(f,x,18.201,18.395,.588,.757,.614,m.plaster);
  // A dark uplight fixed to each pilaster at the capital.
  g.beam(f(x,5.702,.235),f(x,5.748,.567),.05,m.black,.05);
  box(f,x,5.714,5.859,.673,.221,.255,m.black);
  box(f,x,5.849,5.87,.631,.153,.146,m.light);
}

function sash(k:Service,f:Face,x:number,y:number,top:number,w:number,z:number) {
  const {box,pane,m}=k;
  pane(f,x,y,top,z,w,x<-.8 && top<12 ? m.lit:m.glass);
  for(const s of signs) box(f,x+s*(w-.065)/2,y,top,z+.065,.074,.147,m.bronze);
  for(const low of [y,top-.847,top-.077]) box(f,x,low,low+.077,z+.077,w-.091,.134,m.bronze);
  for(const s of signs) box(f,x+s*w*.17,y+.042,top-.029,z+.019,.017,.031,m.black);
  for(let i=1;i<4;i++) box(f,x,y+i*.566,y+i*.566+.018,z+.017,w-.08,.042,m.black);
}

function oriel(k:Service, f:Face, x:number) {
  const {box,g,m}=k;
  const span=1.126, centre=-.649;
  const radial = (a:number):Face => (u,y,r=0) =>
    f(x+u*Math.cos(a)+r*Math.sin(a),y,centre+r*Math.cos(a)-u*Math.sin(a));
  const moulding = (profile:Point[], flutes=false) => {
    const lathe = new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),
      flutes?72:24,-span,span*2);
    if(flutes) {
      const p=lathe.getAttribute('position');
      for(let i=0;i<p.count;i++) {
        const y=p.getY(i);
        if(y<9.35 || y>10.83) continue;
        const a=Math.atan2(p.getX(i),p.getZ(i));
        const r=Math.hypot(p.getX(i),p.getZ(i))+.022*(1+Math.cos(a*2*Math.PI/.245));
        p.setXYZ(i,Math.sin(a)*r,y,Math.cos(a)*r);
      }
      lathe.computeVertexNormals();
    }
    onFace(g,f,lathe.translate(x,0,centre),m.trim);
  };
  // Rounded pendant corbel, a narrow bead and a checker dentil course.
  moulding([[.638,5.274],[.836,5.303],[1.039,5.406],[1.13,5.524],[1.18,5.643],
    [1.214,5.707],[1.215,5.779],[1.262,5.815],[1.363,5.842],[1.487,5.886],
    [1.501,5.947],[1.463,5.974],[1.456,6.184],[1.508,6.215],[1.519,6.266],[.617,6.267]]);
  for(let i=-9;i<=9;i++) {
    const plane=radial(i*.118);
    box(plane,0,5.686,5.797,1.223,.083,.128,m.plaster);
    box(plane,0,5.974,6.061,1.497,.093,.082,m.plaster);
    box(plane,.073,6.084,6.181,1.503,.092,.074,m.plaster);
  }
  for(const [low,high] of [[6.239,9.414],[10.837,13.795]]) {
    // Three flat sashes inside each curved hood. A short return on
    // either side links the chords back to the two outer shafts.
    for(let i=-1;i<=1;i++) sash(k,radial(i*span*2/3),0,low,high,.915,1.338);
    for(let i=0;i<=3;i++)
      box(radial((2*i/3-1)*span),0,low-.017,high+.033,1.486,.169,.423,m.trim);
  }
  moulding([[.654,9.347],[1.452,9.358],[1.473,9.391],[1.467,10.827],
    [1.511,10.868],[1.523,10.916],[.606,10.923]],true);
  for (let i=-4;i<=4;i++) {
    const plane=radial(i*.245);
    box(plane,0,10.471,10.827,1.527,.034,.077,m.trim);
    for (const s of signs) {
      for(let j=0;j<2;j++) {
        const leaf=new THREE.OctahedronGeometry(1).scale(.055,.102,.036)
          .rotateZ(-s*(.61+.34*j)).translate(s*(.055+.032*j),10.581+j*.124,1.498);
        onFace(g,plane,leaf,m.trim);
      }
      g.beam(plane(.017*s,10.787,1.517),plane(.17*s,10.819,1.487),.023,m.trim);
    }
    onFace(g,plane,new THREE.OctahedronGeometry(1).scale(.064,.096,.052).translate(0,10.486,1.51),m.trim);
  }
  moulding([[.631,13.743],[1.394,13.761],[1.469,13.85],[1.481,14.061],
    [1.514,14.089],[1.524,14.167],[1.473,14.21],[1.483,14.347],[1.536,14.388],[1.536,14.497],[.606,14.5]]);
  for(let i=-8;i<=8;i++) box(radial(i*.132),0,13.802,14.058,1.517,.112,.126,m.plaster);
}

function balcony(k: Service, f:Face) {
  const {box,m,g}=k;
  box(f,0,13.959,14.247,.809,6.652,.874,m.plaster);
  box(f,0,14.226,14.372,.867,6.729,.89,m.trim);
  box(f,0,14.35,14.503,.893,6.847,.899,m.plaster);
  const depth = (x:number) => {
    const t=Math.max(0,(Math.abs(x)-2.69)/3.298);
    return .844-.487*t*t;
  };
  const point = (x:number,y:number) => f(x,y,depth(x));
  // Close-spaced iron rings in a finer grid of uprights.
  const pitch=.465;
  const curve=[-13,-12,-11,-10,-9,-8,-7,-6,6,7,8,9,10,11,12,13];
  const points=curve.map(i=>planPoint(f,i*pitch,depth(i*pitch)+.067));
  points.push(planPoint(f,13*pitch,-.036),planPoint(f,-13*pitch,-.036));
  g.extrude({points},14.468+k.datum,.061,m.trim);
  for(let i=-13;i<13;i++) {
    const x=i*pitch;
    for (const y of [14.601,14.979,15.202,15.296])
      g.beam(point(x,y),point(x+pitch,y),y>15.28?.052:.027,m.black);
    for(const dx of [0,pitch/2]) g.beam(point(x+dx,14.471),point(x+dx,15.311),.026,m.black);
    const u=x+pitch/2;
    const [a,b,c]=point(u,14.793);
    const yaw= Math.atan2(point(x,0)[2]-point(x+pitch,0)[2],point(x+pitch,0)[0]-point(x,0)[0]);
    g.add(new THREE.TorusGeometry(.152,.016,4,10).rotateY(yaw),m.black,[a,b,c]);
  }
  g.beam(point(13*pitch,14.472),point(13*pitch,15.319),.042,m.black);
}
