import * as THREE from 'three';
import { ribbon, type Face } from './space-shanghai-block';
import { move, pair, seq } from './space-bund-indochine-kit';
import { columns, marble, type HallKit } from './space-shanghai-bund-29-hall-kit';

function palm(k: HallKit, f: Face, seed: number) {
  const { m, lathe, g }=k;
  lathe(f,0,marble,0,[
    [.186,0],[.229,.025],[.216,.067],[.314,.449],[.317,.487],[.334,.496],
    [.338,.532],[.32,.551],[.296,.545],[.301,.487],
  ],m.ink,14);
  lathe(f,0,marble,0,[[.31,.407],[.319,.411],[.321,.43],[.313,.435]],m.brass,14);
  g.add(new THREE.CylinderGeometry(.309,.297,.026,14),m.mahogany,f(0,marble+.479,0));
  for (const j of seq(3)) {
    const a=j*2.094+seed, x=.134*Math.cos(a), z=.125*Math.sin(a);
    const crown=1.468+j*.289+.059*Math.sin(seed+j);
    g.beam(f(x*.465,marble+.461,z*.63),f(x,crown,z),.041,m.umber,.049,true);
    for (const i of seq(15)) {
      const angle=i*2.399+j*.739+seed, c=Math.cos(angle),s=Math.sin(angle);
      const reach=.48+.102*Math.cos(i*5.081)+.086*Math.sin(seed*1.37+i);
      const rise=.33+.268*Math.sin(i*4.26+seed), droop=.552+.362*Math.cos(i*.697+j);
      const span=.048+.023*Math.sin(i*3.179+seed);
      const leaf=(side:number)=>seq(6).map(l=>{
        const t=l/5,r=reach*Math.sin(t*1.421)+.057*t;
        const w=side*(.0017+span*Math.sin(t*Math.PI));
        const h=crown-.021*i+rise*t-droop*t*t*t-Math.abs(w)*.491;
        return f(x+c*r-s*w,h,z+s*r+c*w);
      });
      const fold=leaf(0);
      ribbon(g,leaf(-1),fold,i%4===2?m.jade:m.green);
      ribbon(g,fold,leaf(1),i%7===0?m.jade:m.green);
    }
  }
}

export function seating(k: HallKit, f: Face) {
  const { box, cushion, place, m }=k;
  // Retain the original ten seats and orchid arrangement. Upholster
  // the existing visible front and back panels below the flowers.
  for (const s of pair) {
    for (const i of seq(5)) {
      const z=-16.561+(i-2)*1.463;
      const seat=move(f,s*.536,z,-s*Math.PI/2);
      cushion(seat,0,1.137,.018,1.211,.47,.092,.041,m.leather,.107);
      cushion(seat,0,.815,.648,1.194,.145,.045,.021);
      for (const u of [-.367,0,.367])
        place(seat,new THREE.SphereGeometry(.021,5,3).scale(1,1,.47),[u,1.149,.064],m.bronze);
      box(seat,0,.452,.632,1.241,.057,.083,m.mahogany);
      for (const q of pair) box(seat,q*.563,.404,.615,.067,.085,.072,m.brass);
    }
    for (const sign of pair) {
      const z=sign>0?columns[0]-.934:columns[2]+.951;
      palm(k,move(f,3.214*s,z),2.97*s+sign*1.849);
    }
  }
}
