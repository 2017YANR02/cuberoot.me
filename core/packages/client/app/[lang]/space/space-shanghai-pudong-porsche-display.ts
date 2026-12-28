import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { type Batch, type Kit, type Frame, pi, signs } from './space-shanghai-pudong-porsche-kit';

// Display car dimensions from Porsche's 2017 LMP1 press
// kit: 4650 × 1900 × 1050 mm, 310/710-18 slicks. The display car's livery,
// panel joints, cockpit and the exact fore-aft placement of the axles are
// inferred from the published HQ photographs.
export function prototype(k: Kit, mount: Frame) {
  const {m}=k;
  mount.rounded(m.ink,0,.052,0,5.832,.104,2.835,.368,4);
  mount.rounded(m.lamp,0,.103,0,5.75,.032,2.765,.337,4);
  mount.rounded(m.pearl,0,.146,0,5.976,.063,2.928,.384,4);
  const f=mount.at(0,.1775,0);
  f.rounded(m.ink,-.002,.081,0,4.646,.04,1.887,.147,3);
  f.box(m.graphite,2.195,.161,0,.26,.146,1.74);
  f.box(m.ink,2.183,.967,0,.284,.049,1.837);
  f.box(m.red,2.306,1.005,0,.037,.04,1.832);
  for(const s of signs) {
    const face=(batch:Batch, a:Vec3,b:Vec3,c:Vec3,d:Vec3) => {
      const q=([x,y,z]:Vec3)=>f.p(x,y,z*s);
      if (s===1) batch.quad(q(a),q(b),q(c),q(d)); else batch.quad(q(a),q(d),q(c),q(b));
    };
    // Centre spine, then separate outboard wheel fairings. The longitudinal
    // ducts behind the headlamp pods stay visually open.
    const spine = [
      [-2.296,.201,.199,.31],[-2.097,.263,.181,.32],[-1.56,.348,.185,.365],
      [-1.014,.432,.261,.447],[-.823,.468,.342,.497],[-.415,.512,.387,.538],
      [.227,.526,.399,.582],[.69,.563,.407,.594],[1.38,.598,.307,.573],
      [2.019,.52,.21,.398],[2.19,.411,.154,.368],
    ];
    const central=([x,h,a,b]:number[]):Vec3[] => [
      [x,h,0],[x,h-.009,a*.69],[x,h-.038,a],[x,.216+(h-.31)*.37,b],[x,.093,b*.927],
    ];
    for (let i=1;i<spine.length;i++) {
      const a=central(spine[i-1]), b=central(spine[i]);
      for (let j=0;j<4;j++) {
        const bdy=j===3 ? m.ink : j===1 && (i===3 || i===4 || i===8) ? m.red : m.pearl;
        face(bdy,a[j],a[j+1],b[j+1],b[j]);
      }
    }
    const start=central(spine[0]);
    face(m.ink,start[0],[start[0][0],.096,0],start[4],start[2]);
    // The y value at the lower lip traces the wheel opening. The tyres and
    // the spokes are visible through the recess, never drawn on the side.
    const pods = [
      [-2.214,.339,.27,.868,.144],[-2.119,.524,.351,.911,.171],[-1.984,.651,.441,.927,.191],
      [-1.831,.735,.473,.946,.207],[-1.785,.758,.485,.947,.451],[-1.71,.788,.479,.948,.611],
      [-1.587,.815,.475,.948,.697],[-1.439,.822,.463,.949,.727],[-1.285,.801,.448,.948,.695],
      [-1.161,.773,.422,.948,.603],[-1.091,.724,.406,.947,.464],[-1.036,.713,.399,.943,.253],
      [-.824,.584,.411,.912,.235],[-.667,.398,.425,.881,.166],[-.413,.356,.443,.86,.152],
      [.105,.417,.437,.88,.127],[.692,.526,.432,.907,.116],[.978,.644,.427,.937,.163],
      [1.073,.744,.435,.945,.373],[1.121,.767,.441,.948,.539],[1.197,.79,.454,.948,.636],
      [1.308,.811,.456,.949,.708],[1.443,.824,.45,.949,.727],[1.581,.814,.446,.949,.701],
      [1.701,.799,.448,.948,.627],[1.772,.786,.439,.948,.534],[1.82,.763,.418,.947,.357],
      [1.867,.752,.398,.947,.229],[2.109,.697,.394,.925,.244],[2.235,.591,.386,.898,.24],
    ];
    const fairing=([x,y,b,e,t]:number[]):Vec3[] => [
      [x,Math.max(.122,y-.36),b-.019],[x,y-.061,b+.054],[x,y,b+(e-b)*.45],
      [x,y-.007,e-.11],[x,y-.041,e],[x,t,e],[x,Math.min(y-.09,t),e-.057],
    ];
    for(let i=1;i<pods.length;i++) {
      const a=fairing(pods[i-1]), b=fairing(pods[i]);
      for(let j=0;j<6;j++) {
        const paint=j===5 ? m.ink : i<=2 && j>0 && j<4 ? m.ink
          : j===2 && (i>=3 && i<11 || i>18 && i<=26) ? m.red
          : i>=14 && i<=16 && j===4 ? m.ink : m.pearl;
        face(paint,a[j],a[j+1],b[j+1],b[j]);
      }
    }
    for (const j of [0,1]) for (const q of [0,1]) {
      const x=-2.174+j*.061, z=s*(.513+.135*q);
      const lamp=new THREE.BoxGeometry(.024,.093,.109).rotateZ(-.53);
      f.add(m.lamp,lamp,x,.468+j*.109,z);
    }
    // Lower dive planes and cooling ducts under the outboard headlamps.
    face(m.ink,[-2.215,.341,.27],[-2.224,.265,.44],[-2.224,.263,.812],[-2.214,.34,.817]);
    face(m.graphite,[-2.221,.271,.349],[-2.214,.103,.327],[-2.213,.104,.86],[-2.221,.271,.854]);
    f.box(m.ink,-2.132,.217,s*.911,.116,.225,.042);
    f.box(m.red,-2.267,.124,s*.657,.101,.039,.511);
    for (const q of [0,1,2]) f.box(m.chrome,-2.222,.143+q*.043,s*.636,.016,.012,.351);
    f.box(m.red,-.132,.282,s*.887,.539,.059,.028);
    f.box(m.pearl,.359,.272,s*.885,.324,.091,.026);
    // Double-curvature canopy. Dark pillars, a separate white roof skin and
    // the dorsal fin are visible above the lower white engine cover.
    const arch=[
      [-.933,.44,.447,.174],[-.775,.451,.563,.253],[-.527,.458,.756,.324],[-.272,.466,.917,.345],
      [-.074,.476,.992,.354],[.237,.48,1.008,.357],[.447,.481,.963,.348],[.702,.495,.813,.309],
      [.984,.506,.684,.293],[1.345,.522,.612,.237],
    ];
    const glass=([x,h,roof,r]:number[]):Vec3[]=>[
      [x,roof,0],[x,roof-.007,r*.48],[x,roof-(roof-h)*.145,r*.77],
      [x,roof-(roof-h)*.36,r*.938],[x,h,r*1.07],
    ];
    for(let i=1;i<arch.length;i++){
      const a=glass(arch[i-1]),b=glass(arch[i]);
      for(let j=0;j<4;j++){
        const roof=j===0 && i>=4 && i<7;
        face(roof||i>=7 ? m.pearl : i===6 ? m.graphite : m.ink,a[j],a[j+1],b[j+1],b[j]);
      }
    }
    f.line(m.ink,[-.287,.679,s*.356],[-.352,.776,s*.636],.031,6);
    f.rounded(m.red,-.356,.794,s*.665,.165,.078,.144,.048);
    f.box(m.graphite,2.175,.811,s*.887,.293,.412,.038);
    f.box(m.red,2.21,.639,s*.909,.201,.074,.021);
    f.line(m.ink,[1.67,.545,s*.294],[2.097,.957,s*.284],.071);
    f.box(m.red,2.243,.489,s*.661,.033,.036,.481);
    f.box(m.ink,.1,.178,s*.911,1.826,.091,.065);
    for (const x of [-1.439,1.443]) {
      const wheel=(part: Batch,z:number,r:number,d:number,n=20)=>{
        f.add(part,new THREE.CylinderGeometry(r,r,d,n).rotateX(pi/2),x,.355,z*s);
      };
      wheel(m.ink,.761,.355,.31,24);
      wheel(m.chrome,.919,.231,.017);
      wheel(m.graphite,.93,.209,.012);
      wheel(m.edge,.934,.054,.03,10);
      for(let i=0; i<9; i++) {
        const a=i*2*pi/9, v:Vec3=[x+.204*Math.cos(a),.355+.204*Math.sin(a),s*.941];
        f.line(m.chrome,[x+.038*Math.cos(a-.162),.355+.038*Math.sin(a-.162),s*.944],v,.026,4,.015);
      }
    }
  }
  f.box(m.ink,.201,1.019,0,.286,.041,.134);
  f.box(m.pearl,1.371,.723,0,1.506,.319,.031);
  const side=(s:number) => {
    const a=f.p(.372,.886,.016*s),b=f.p(2.066,.877,.016*s),c=f.p(2.066,.95,.016*s),d=f.p(.363,1.013,.016*s);
    if(s>0)m.red.quad(a,b,c,d); else m.red.quad(a,d,c,b);
  };
  signs.forEach(side);
  const label=mount.at(2.685,0,1.681);
  label.box(m.chrome,0,.398,0,.071,.792,.09);
  label.box(m.ink,0,.811,0,.627,.272,.055);
  label.text(m.pearl,'919',0,.838,.028,.297,.096,.006);
  label.box(m.red,0,.722,.035,.478,.012,.011);
}

// Horizontal six-cylinder display with opposed banks, cooling pipes,
// paired headers and the flywheel. It sits clear of the stair landing.
export function flatSix({m}: Kit, f: Frame) {
  f.rounded(m.pearl,0,.463,0,1.912,.926,1.093,.095);
  f.box(m.ink,0,.917,0,1.764,.049,.938);
  f.box(m.chrome,0,1.152,0,.473,.426,.687);
  for(const s of signs) {
    f.box(m.graphite,s*.412,1.123,0,.372,.287,.765);
    f.box(m.chrome,s*.579,1.167,0,.208,.269,.813);
    for (const z of [-.261,0,.261]) {
      f.disk(m.chrome,s*.422,1.33,z,.085,.199,8);
      f.line(m.edge,[s*.422,1.409,z],[s*.21,1.521,z],.108,8);
      f.line(m.chrome,[s*.193,1.513,z],[s*.131,1.292,z],.094,8);
      f.line(m.edge,[s*.586,1.136,z],[s*.657,1.009,z+.071],.061,6);
      f.line(m.edge,[s*.657,1.009,z+.071],[s*.527,1.014,.374],.052,6);
      for(let i=0;i<3;i++) f.box(m.graphite,s*.68,1.116+i*.062,z,.027,.025,.18);
    }
    f.line(m.red,[s*.109,1.492,-.362],[s*.109,1.492,.362],.054,6);
  }
  f.line(m.graphite,[0,1.218,.347],[0,1.218,.402],.385,16);
  f.line(m.chrome,[0,1.218,.401],[0,1.218,.417],.266,12);
  for (let i=0; i<10; i++) {
    const a=2*pi*i/10,b=a+pi/8;
    const p=(r:number,t:number)=>f.p(r*Math.cos(t),1.218+r*Math.sin(t),.421);
    m.edge.quad(p(.045,a-.12),p(.163,a),p(.161,b),p(.059,b-.138));
  }
  f.add(m.chrome,new THREE.CylinderGeometry(.053,.053,.073,10).rotateX(pi/2),0,1.218,.431);
  f.disk(m.ink,0,1.543,0,.161,.135,12);
  f.disk(m.chrome,0,1.627,0,.182,.041,12);
}
