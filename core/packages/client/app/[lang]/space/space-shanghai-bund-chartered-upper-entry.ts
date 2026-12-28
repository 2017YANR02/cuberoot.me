import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { both,height,pi,seq,type Frame,type Room } from './space-shanghai-bund-chartered-upper-kit';
import { votive } from './space-shanghai-bund-chartered-upper-tables';

function sign(k: Room, font: Font, f: Frame) {
  const name='MR & MRS BUND';
  for (const letter of name) if(!font.data.glyphs[letter]) throw Error('Check Bund 18 lettering '+letter);
  const face=new THREE.ShapeGeometry(font.generateShapes(name,1),2);
  face.computeBoundingBox();
  const dims=face.boundingBox!.getSize(new THREE.Vector3());
  face.center().scale(1.913/dims.x,.162/dims.y,1);
  const p=face.attributes.position, indices=face.index!.array,keep:number[]=[];
  for(let i=0;i<indices.length;i+=3) {
    const a=indices[i],b=indices[i+1],c=indices[i+2];
    const area=(p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a))-(p.getX(c)-p.getX(a))*(p.getY(b)-p.getY(a));
    if(Math.abs(area)>.00000029) keep.push(a,b,c);
  }
  face.setIndex(keep);
  f.add(face,0,2.758,.21,k.m.gilt);
}

function doubleDoor(k: Room,font:Font) {
  const { face,box,m }=k;
  const x=-8.459,z=8.05;
  const portal=face(x,z,pi/2);
  for (const [a,b] of [[4.75,6.97],[9.13,11.93]]) {
    const mid=(a+b)/2;
    box(x,1.622,mid,.217,3.25,b-a,m.wall);
    box(x,.115,mid,.287,.232,b-a,m.marble);
    for(const side of both) {
      for(const h of [.361,2.621]) box(x+side*.119,h,mid,.031,.032,b-a-.387,m.stone);
      for(const u of [a+.189,b-.189])box(x+side*.12,1.49,u,.035,2.277,.032,m.stone);
    }
  }
  portal.box(0,2.883,0,2.166,.751,.217,m.wall);
  portal.box(0,2.737,.133,2.512,.407,.128,m.ash);
  portal.box(0,2.964,.126,2.712,.079,.188,m.gilt);
  portal.box(0,2.516,.084,2.429,.066,.252,m.marble);
  sign(k,font,portal);
  for(const s of both) {
    const tint=s>0?m.green:m.vermilion;
    portal.box(s*1.112,1.245,.06,.131,2.489,.255,m.ash);
    portal.box(s*1.158,1.245,.194,.039,2.506,.028,m.gilt);
    // Open leaves have solid panel mouldings on both faces and a real
    // gap. The architrave carries the name above the leaf sweep.
    const a=.481, yaw=s<0?a:pi-a;
    const f=face(x+.46*Math.cos(a),z+s*(1.035-.46*Math.sin(a)),yaw);
    f.box(0,1.244,0,.991,2.457,.082,tint);
    for (const t of both) {
      for(const [y,h] of [[.544,.701],[1.716,1.122]]) {
        f.box(0,y,.043*t,.713,h,.026,tint);
        for(const sign of both) {
          f.box(sign*.377,y,.061*t,.038,h+.089,.039,tint);
          f.box(0,y+sign*(h/2+.022),.062*t,.715,.034,.038,tint);
        }
      }
      f.box(-s*.424,1.046,t*.051,.095,.219,.032,m.gilt);
      f.add(new THREE.SphereGeometry(.057,8,5),-s*.425,1.067,t*.107,m.ash);
    }
    for(const y of [.27,1.21,2.188]) k.cup(f.at(s*.493,y,0),.028,.145,m.gilt,.028,6);
    portal.box(s*1.628,1.658,.129,.122,.582,.083,m.ash);
    portal.box(s*1.628,1.695,.191,.119,.463,.091,m.opal);
    k.light(...portal.at(s*1.628,1.7,.317),.319);
  }
}

function landing(k: Room) {
  const { face,spot,m,box }=k;
  const lift=face(-13.54,7.415,-pi/2);
  for (const s of both) {
    const x=s*1.043;
    lift.box(x,1.273,.062,1.828,2.538,.148,m.ash);
    for(const t of both) {
      lift.box(x+t*.375,1.122,.139,.736,2.249,.052,m.gilt);
      lift.box(x+t*.737,1.131,.184,.051,2.27,.057,m.olive);
    }
    lift.box(x,2.358,.147,.328,.156,.055,m.marble);
    lift.box(x,2.358,.179,.073,.021,.028,m.bulb);
    spot(-12.37,height,7.456+x,.61);
    box(-10.46,3.211,7.414+x,2.44,.081,.071,m.olive);
    for (const a of both) spot(-10.46+a*.813,3.166,7.414+x,.381);
  }
  lift.box(0,1.082,.067,.13,.426,.058,m.gilt);
  for(const i of both)lift.box(0,1.087+i*.064,.102,.065,.046,.031,m.ash);
}

function reception(k: Room) {
  const { face,m,box }=k;
  const f=face(-6.96,5.979,pi/2);
  f.box(0,.078,0,1.53,.159,.559,m.marble);
  f.box(0,.557,0,1.625,.863,.633,m.olive);
  for(const i of seq(10)) f.box(0,.186+.082*i,.308,1.622,.049,.074,i%3===0?m.gilt:m.nickel);
  f.box(0,.999,0,1.737,.072,.742,m.marble);
  f.box(.328,1.058,0,.421,.038,.326,m.walnut);
  for(const s of both) f.box(.33+s*.094,1.079,0,.178,.009,.289,m.linen);
  votive(k,f.at(-.587,1.035,.093));
  box(-6.957,3.19,5.94,.088,.119,1.955,m.ash);
  for(const s of both) k.spot(-6.957,3.127,5.94+s*.602,.925);
}

export function entrance(k: Room,font: Font) {
  landing(k);
  doubleDoor(k,font);
  reception(k);
}
