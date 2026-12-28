import * as THREE from 'three';
import { sides, tau, type Fixture, type Lobby } from './space-shanghai-mandarin-lobby-kit';

const { sin, cos, PI }=Math;
type Paint = THREE.Material;

// The back splays towards the head and each cushion is pinched along the
// welt. Only cloth is deformed. The plinth, legs and table stay rigid.
function cushion(f: Fixture, mat: Paint, x: number, y: number, z: number, w: number, h: number,
  d: number, tilt = 0, roll = 0, roundness = .35) {
  const soft = new THREE.SphereGeometry(1,12,6);
  const p = soft.getAttribute('position');
  const shape = (u: number) => Math.abs(u)<1e-6 ? 0 : Math.sign(u)*Math.abs(u)**roundness;
  for (let i=0;i<p.count;i++) {
    const a=shape(p.getX(i)), b=shape(p.getY(i)), c=shape(p.getZ(i));
    const pinched = 1-.077*Math.abs(b*a);
    p.setXYZ(i,.5*w*a*(1+.053*b),.5*h*b*(1+.032*a*a),.5*d*c*(pinched+.041*sin(14*a+9*b)*b*b));
  }
  soft.computeVertexNormals();
  f.add(mat,soft.rotateX(tilt).rotateZ(roll),x,y,z);
}

function sofa(k: Lobby, f: Fixture, fabric: Paint, cushionMat: Paint) {
  const { m } = k;
  k.contact(f,1.986,.664);
  f.box(m.rosewood,0,.151,0,2.116,.116,.858);
  for(const side of sides) {
    for(const z of [-.316,.316]) f.rod(m.bronze,[side*.972,.012,z],[side*.899,.135,z*.86],.07);
    f.box(m.brass,side*1.056,.176,0,.018,.029,.813);
    cushion(f,fabric,side*1.043,.45,-.016,.222,.539,.932,0,-.047*side);
    cushion(f,fabric,side*.473,.302,.038,.976,.284,.889);
    cushion(f,fabric,side*.497,.623,-.334,1.06,.682,.256,-.173);
    cushion(f,side===1 ? cushionMat : m.russet,side*.734,.64,-.061,.461,.441,.233,-.268,-.25*side,.52);
  }
  f.box(m.ebon,0,.149,.432,2.06,.035,.029);
}

// A horseshoe tub chair, including the inside of the arms and the rounded
// drop at the front, in the striped and plain fabrics of the Riviera lounge.
function tub(k: Lobby, f: Fixture, striped: boolean) {
  const { m, batch }=k;
  k.contact(f,.507,.471);
  const skin=striped ? m.russet : m.linen;
  const arc=(i: number) => {
    const t=4.41*(i/18-.5), top=.764+.19*cos(t);
    const p=(r: number,y: number) => f.p(.476*r*sin(t),y,-.476*r*cos(t));
    return [p(.88,.208),p(1,.38),p(1.026,top-.048),p(.968,top),p(.804,top-.023),
      p(.753,.448),p(.763,.246)];
  };
  for(let i=0;i<18;i++) {
    const a=arc(i), b=arc(i+1);
    const coat = striped && i%2 ? m.ruby : skin;
    for (let j=0;j<6;j++) batch(j===2 ? m.linen : coat).quad(a[j],a[j+1],b[j+1],b[j]);
    if (i===0 || i===17) {
      const edge = i===0 ? a.slice().reverse() : b;
      for(let j=1;j<edge.length-1;j++) batch(coat).triangle(edge[0],edge[j],edge[j+1]);
    }
  }
  for(const s of sides) for (const t of sides)
    f.rod(m.rosewood,[.302*s,.01,.277*t],[.242*s,.269,.254*t],.048);
  f.disc(m.rosewood,0,.236,.026,.381,.073,.41,12,.945);
  cushion(f,skin,0,.356,.083,.842,.236,.772,0,0,.61);
}

export function blossoms(k: Lobby, f: Fixture, at: number, scale = 1) {
  const { m }=k;
  f.disc(m.ebon,0,at+.071*scale,0,.067*scale,.142*scale,.086*scale,10);
  f.disc(m.brass,0,at+.141*scale,0,.087*scale,.013*scale,.087*scale,10);
  for(let i=0;i<9;i++) {
    const a=2.39996*i, r=.037*scale*Math.sqrt(i);
    const x=cos(a)*r, z=sin(a)*r, y=at+(.289-.011*i)*scale;
    if (i%2===0) f.rod(m.green,[0,at+.133*scale,0],[x,y,z],.009*scale);
    f.add(i%3 ? m.ruby : m.umber,new THREE.IcosahedronGeometry(.058*scale).scale(1,.928,1),x,y,z);
    if (i>5) f.add(m.green,new THREE.OctahedronGeometry(.062*scale).scale(1.6,.35,.74).rotateY(-a),x*1.22,y-.04*scale,z*1.22);
  }
}

function cup(k: Lobby, f: Fixture, y: number) {
  const { m }=k;
  f.disc(m.ivory,0,y+.007,0,.081,.014,.092,10);
  f.disc(m.chalk,0,y+.047,0,.033,.077,.052,10);
  f.disc(m.rosewood,0,y+.086,0,.045,.002,.045,10);
  f.add(m.ivory,new THREE.TorusGeometry(.025,.005,4,7,3.54).rotateZ(-1.79),.043,y+.052,0);
}

function pastries(k: Lobby, f: Fixture, y: number) {
  const { m }=k;
  f.rod(m.brass,[0,y,0],[0,y+.452,0],.013,6);
  for (let level=0;level<3;level++) {
    const radius=.181-level*.023, h=y+.051+.148*level;
    f.disc(m.ivory,0,h,0,radius-.014,.024,radius,16);
    for(let i=0;i<5;i++) {
      const a=i*tau/5, x=.616*radius*sin(a), z=.616*radius*cos(a);
      const color=[m.citrine,m.umber,m.ruby,m.rosewood,m.fern][(i+level)%5];
      f.disc(color,x,h+.032,z,.032,.041,.029,7);
      if (i%2) f.add(m.ivory,new THREE.OctahedronGeometry(.023).scale(1,.83,1),x,h+.056,z);
    }
  }
  f.add(m.brass,new THREE.TorusGeometry(.036,.005,4,10),0,y+.479,0);
}

export function teaPot(k: Lobby, f: Fixture, y: number, ornate: boolean) {
  const { m }=k;
  const glaze=ornate ? m.mint : m.chalk;
  f.add(glaze,new THREE.SphereGeometry(.093,10,5).scale(1,.804,1),0,y+.072,0);
  f.disc(m.brass,0,y+.14,0,.057,.022,.043,10);
  f.disc(m.bronze,0,y+.161,0,.018,.019,.012,8);
  f.rod(glaze,[.059,y+.069,0],[.131,y+.141,0],.037,6);
  f.add(glaze,new THREE.TorusGeometry(.046,.009,4,8,3.53).rotateZ(1.41),-.071,y+.084,0);
}

export function lamp(k: Lobby, f: Fixture, surface: number, tall = false) {
  const { m }=k, pole=tall ? 1.32 : .412;
  f.disc(m.bronze,0,surface+.021,0,.16,.042,.126);
  f.disc(m.brass,0,surface+pole/2,0,.022,pole,.019,8);
  if (!tall) {
    f.turned(m.mint,[[.059,surface+.0435],[.102,surface+.2245],[.035,surface+.3415]]);
  }
  f.disc(m.amber,0,surface+pole+.121,0,.243,.304,.181,16);
  f.disc(m.brass,0,surface+pole+.274,0,.183,.014,.183,16);
  f.disc(m.bronze,0,surface+pole-.03,0,.247,.013,.247,16);
  k.lamp(f.p(0,surface+pole-.068,0));
}

export function settee(k: Lobby, f: Fixture, style: number) {
  const { m }=k;
  // Flush carpet insert and a narrow bound edge.
  f.add(m.rug,new THREE.PlaneGeometry(4.44,4.011,12,11).rotateX(-PI/2),0,.021,0);
  k.contact(f,.719,.503);
  for (const s of sides) {
    f.pane(m.rug,-2.22*s,2.22*s,0,.021,2.0055*s);
    f.offset(2.22*s,0,-PI/2*s).pane(m.rug,-2.0055,2.0055,0,.021,0);
    f.box(m.burl,2.132*s,.021,0,.016,.003,3.856);
    f.box(m.burl,0,.021,1.927*s,4.28,.003,.016);
  }
  sofa(k,f.offset(0,-1.32),style%2 ? m.indigo : m.linen,style%2 ? m.linen : m.indigo);
  for (const side of sides) {
    const chair=f.offset(side*.951,1.154,PI-.53*side);
    tub(k,chair,style%2===1);
  }
  // A broad oval table with a brass reveal and a lower nesting table.
  f.disc(m.ebon,0,.049,0,.457,.056,.442,16,.73);
  f.disc(m.burl,0,.255,0,.392,.347,.296,16,.73);
  f.disc(m.brass,0,.424,0,.615,.028,.624,18,.732);
  f.disc(m.ivory,0,.466,0,.643,.067,.641,18,.732);
  f.disc(m.rosewood,-.683,.182,.016,.241,.326,.17,12);
  f.disc(m.bronze,-.683,.36,.016,.303,.042,.31,12);
  blossoms(k,f.offset(-.683,.016),.381,.918);
  if(style<3) {
    pastries(k,f.offset(-.208,0),.4995);
    teaPot(k,f.offset(.183,-.151,.583),.4995,false);
    cup(k,f.offset(.282,.178,.091),.4995);
    cup(k,f.offset(-.085,.255,-.35),.4995);
  } else {
    for(let i=0;i<3;i++) {
      const b=f.offset(-.104+.017*i,.079,i*.163);
      b.box(m.linen,0,.521+.045*i,0,.357,.042,.243);
      b.box([m.rosewood,m.indigo,m.russet][i],0,.542+.045*i,0,.368,.006,.253);
    }
    cup(k,f.offset(.348,-.076,.1),.4995);
  }
  for (const side of sides) {
    const sideTable=f.offset(side*1.716,-1.26);
    k.contact(sideTable,.316,.306);
    sideTable.disc(m.bronze,0,.05,0,.261,.058,.236);
    sideTable.disc(m.brass,0,.301,0,.044,.461,.038,8);
    sideTable.disc(m.rosewood,0,.536,0,.349,.058,.358,16);
    if (side===1) lamp(k,sideTable,.565);
    else sideTable.box(m.linen,0,.58,0,.242,.032,.18);
  }
}

export function planter(k: Lobby, f: Fixture, size = 1) {
  const { m,batch }=k;
  k.contact(f,.412*size,.412*size);
  f.disc(m.ebon,0,.331*size-.006,0,.203*size,.662*size+.012,.298*size,14);
  f.disc(m.brass,0,.65*size,0,.303*size,.026*size,.303*size,14);
  for (let i=0;i<23;i++) {
    const h=(1.374+.782*cos(i*29.776))*size;
    const a=2.4*i, r=(.318+.194*sin(i*14.71))*size;
    const leaf=(t: number, w: number) => f.p(
      (r*(t+.05))*sin(a)+w*cos(a),.635*size+h*t*(1.428-.764*t)-Math.abs(w)*.35,
      (r*(t+.05))*cos(a)-w*sin(a));
    for(let j=0;j<3;j++) {
      const t=j/3, u=(j+1)/3, w=.084*size;
      const w0=.003+w*sin(t*PI), w1=.003+w*sin(u*PI);
      for (const sign of sides) {
        const stem=leaf(t,0), tip=leaf(u,0), left=leaf(t,w0*sign), right=leaf(u,w1*sign);
        const mat=batch(i%5 ? m.green : m.fern);
        if (sign===1) mat.quad(stem,left,right,tip);
        else mat.quad(stem,tip,right,left);
      }
    }
  }
}
