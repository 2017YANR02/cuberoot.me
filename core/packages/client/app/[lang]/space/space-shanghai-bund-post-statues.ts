import * as THREE from 'three';
import type { Vec3 } from './space-state';
import type { Face } from './space-shanghai-block';
import { signs, turn, type PostOffice } from './space-shanghai-bund-post-kit';

// The two reinstated bronzes are seated groups. The side figures twist out
// towards the rail and one knee can lie across the plinth, unlike the two
// dropped shins of the larger, central messenger. Work in the statue's axes.
function seated(k: PostOffice,f: Face,side: number,messenger: boolean) {
  const {g,m,bead,lathe,relief,disc,box}=k;
  const central=!side, dressed=messenger?!!side:central;
  const bronze=m.bronze;
  const sign=side||1;
  const body=turn(f,side*1.653,central?5.083:4.933,side*.38);
  const at=(x: number,y: number,z: number)=>body(x*sign,34.731+y+(central?.286:0),z);
  const link=(p: Vec3,q: Vec3,base: number,tip: number,n=7)=>{
    const a=new THREE.Vector3(...p),b=new THREE.Vector3(...q),dir=b.clone().sub(a);
    const cylinder=new THREE.CylinderGeometry(tip,base,dir.length(),n,1,true);
    g.add(cylinder,bronze,a.add(b).multiplyScalar(.5).toArray(),
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize()));
  };
  const cloth=(points: [number, number, number, number][],folds: number)=>{
    const geo=new THREE.PlaneGeometry(1,1,folds*2,points.length-1);
    const p=geo.getAttribute('position');
    for(let i=0;i<p.count;i++) {
      const [z,y,a,b]=points[Math.floor(i/(folds*2+1))];
      const t=i%(folds*2+1), u=t*Math.PI/folds+Math.sin(y)*.221;
      const r=t%2===0?1:.84;
      p.setXYZ(i,...at(sign*a*Math.sin(u)*r,y,z+r*b*Math.cos(u)));
    }
    geo.computeVertexNormals();
    g.add(geo,bronze);
  };
  bead(at(0,.287,0),.548,.384,.396,bronze,8);
  cloth([[-.056,1.615,.264,.193],[-.056,1.493,.585,.279],[.004,1.214,.546,.363],
    [.012,.876,.415,.319],[.027,.624,.457,.334],[.065,.32,.512,.35]],dressed?7:5);
  link(at(.013,1.468,0),at(.014,1.809,.013),.187,.167);
  // Brow, nose, jaw and curls read in profile from the adjacent roof.
  const face=turn(body,0,.013,-side*.29+(messenger?.17:-.14));
  const hy=central?36.997:36.666;
  const skull=new THREE.SphereGeometry(1,12,9);
  const v=skull.getAttribute('position');
  for(let j=0;j<v.count;j++) {
    const u=v.getX(j),h=v.getY(j),w=v.getZ(j);
    const brow=(h-.027)**2+.37*(Math.abs(u)-.36)**2;
    const nose=Math.exp(-31*u*u-6.7*(h+.174)**2);
    const chisel=.098*nose+.044*Math.exp(-26*brow)+.037*Math.exp(-81*(h+.559)**2-6*u*u);
    v.setXYZ(j,...face(u*.253*(1+Math.min(0,h)*.321),hy+.347*h,.259*w+Math.max(0,w)*chisel));
  }
  skull.computeVertexNormals();
  g.add(skull,bronze);
  bead(face(.009,hy+.15,-.092),.278,.242,.255,bronze,8);
  for(const s of signs) {
    bead(face(s*.239,hy-.043,-.03),.057,.095,.046,bronze,5);
    bead(face(s*.139,hy+.219,.071),.122,.092,.119,bronze,6);
    const eye=hy+.014;
    relief(face,[[s*.049,eye],[s*.107,eye+.021],[s*.161,eye+.01],
      [s*.131,eye-.012],[s*.085,eye-.016]],.254,.009,m.copper);
    relief(face,[[0,hy-.143],[s*.096,hy-.159],[s*.036,hy-.171],[0,hy-.164]],.276,0,m.copper);
    const shoulder=at(s*.502,1.398,-.015);
    const elbow=at(s*.621,.842,s<0?.184:-.186);
    const hand=central&&messenger&&s<0?at(-.579,1.392,.332)
      :s>0&&!central?at(.652,.391,-.05):at(s*.49,.593,.639);
    bead(shoulder,.162,.179,.171,bronze,6);
    link(shoulder,elbow,.171,.116);
    bead(elbow,.115,.115,.116,bronze,6);
    link(elbow,hand,.124,.084);
    bead(hand,.113,.133,.099,bronze,6);

    const hip=at(.25*s,.318,.052);
    const knee=at(.397*s,.467+(s>0&&!central?.201:0),.867);
    const ankle=s>0&&!central?at(-.509,.115,.955):at(.378*s,-.448,1.076);
    link(hip,knee,.264,.193,8);
    bead(knee,.199,.206,.209,bronze,6);
    link(knee,ankle,.181,.094);
    bead([ankle[0],ankle[1]-.034,ankle[2]],.139,.122,.184,bronze,6);
  }
  if(dressed) {
    for(let i=0;i<3;i++) {
      const n=i*.074;
      link(at(-.385,1.525-n,.192),at(.172,1.188-n,.347),.049,.059,5);
      link(at(.172,1.188-n,.347),at(.441,1.078-n,.187),.061,.043,5);
    }
    cloth([[.121,.837,.434,.338],[.276,.608,.596,.476],[.457,.506,.715,.548],
      [.42,.239,.696,.691],[.433,.028,.701,.728]],10);
    if(central) cloth([[.879,.492,.565,.234],[.985,.201,.557,.233],
      [1.021,-.113,.514,.215],[1.093,-.482,.598,.23]],8);
  }
  if(central&&messenger) {
    lathe(face(0,hy,0),[[.333,.155],[.368,.177],[.261,.227],[.181,.385],[.034,.471]],m.copper,10);
    for(const s of signs) {
      relief(face,[[s*.188,hy+.183],[s*.382,hy+.264],[s*.5,hy+.563],[s*.196,hy+.413]],-.118,.141,bronze);
    }
    const staff=at(-.579,1.39,.33);
    const baton=turn(body,-.579,.33);
    g.beam(at(-.579,.316,.33),at(-.579,2.541,.33),.053,m.copper);
    for(let j=0;j<8;j++) {
      const x=(j%2?1:-1)*.087;
      g.beam(baton(x,staff[1]+j*.107,.018),baton(-x,staff[1]+(j+1)*.107,.018),.034,bronze);
    }
    for(const s of signs) relief(baton,[[0,37.31],[s*.308,37.419],[s*.394,37.602],[0,37.434]],-.053,.107,bronze);
  }
  if(messenger&&side<0) {
    const p=at(.819,.317,-.058);
    bead(p,.398,.395,.397,bronze,10);
    for(let j=0;j<3;j++) lathe(p,[[.387-.037*Math.abs(j-1),.17*(j-1)-.016],
      [.388-.037*Math.abs(j-1),.17*(j-1)+.016]],m.copper,10);
  }
  if(central&&!messenger) {
    // The transport group is described with an aircraft between the
    // cable and locomotive. Its exact outline is unclear in the archive.
    const plane=turn(body,-.467,.768,-.45);
    link(plane(0,35.817,-.329),plane(0,35.531,.455),.032,.087,7);
    box(plane,0,35.627,.187,.886,.041,.179,bronze);
    box(plane,0,35.8,-.292,.339,.038,.109,bronze);
    box(plane,0,35.865,-.303,.031,.146,.079,bronze);
    disc(plane,0,35.533,.464,.076,.044,m.copper,7);
  }
  if(!messenger&&side>0) {
    // Locomotive carried on the right; the curved smokebox and cowcatcher
    // also form a small diagonal brace against the seated bronze.
    const train=turn(body,.739,.148,-.29);
    box(train,0,34.865,.12,.624,.134,.765,bronze);
    disc(train,0,35.114,.093,.264,.679,m.copper,10);
    disc(train,0,35.114,.452,.195,.071,bronze,9);
    lathe(train(0,35.308,.17),[[.09,0],[.083,.162],[.184,.204],[.178,.259]],bronze,8);
    for(let j=-2;j<=2;j++) g.beam(train(j*.102,34.87,.405),train(j*.128,34.641,.712),.036,bronze);
  }
  if(!messenger&&side<0) {
    for(let j=0;j<3;j++) g.add(new THREE.TorusGeometry(.292,.036,4,10).rotateY(.415),
      m.copper,at(.618,.306+j*.074,-.041));
  }
}

export function allegories(k: PostOffice,f: Face) {
  for(const s of signs) {
    const stage=turn(f,0,0,-s*Math.PI/2);
    k.box(stage,0,34.579,5.279,4.883,.445,1.301,k.m.stone);
    k.box(stage,0,34.881,5.108,1.446,.321,1.405,k.m.shaft);
    for(const i of [-1,0,1]) seated(k,stage,i,s<0);
  }
}

