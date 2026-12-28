import * as THREE from 'three';
import { belt, front, panel, sides, wall, type Plan, type Point } from './space-shanghai-block';
import { disc, gallery, lago, octagon, pane, spire, type Hotel } from './space-shanghai-bellagio-kit';
import type { Vec3 } from './space-state';

const y=lago+.018;
const around=(angle:number,r:number,height:number): Vec3 => [
  spire[0]+r*Math.cos(angle),height,spire[1]+r*Math.sin(angle),
];

function pavilion({g,m}: Hotel) {
  const base=octagon(spire,6.69);
  g.extrude({points:base},.014,.205,m.pier);
  g.extrude({points:base},lago-.382,.4,m.black);
  // The hotel turns the corner in three tiers. Each one is modelled on
  // eight true faces so the stone arrises remain sharp along the river.
  sides(base,(a,b,i,w)=>{
    if (i===7) return;
    const f=front(a,b);
    for (const [bottom,top,width] of [[.206,gallery,2.9],[gallery,14.31,2.881],[14.31,lago,2.673]]) {
      const h=top-bottom;
      panel(g,f,[w+.012,h+.016,.354],[0,bottom+h/2,-.604],m.stone);
      panel(g,f,[width+.17,h-1.018,.32],[0,bottom+h/2,-.267],m.iron);
      for (const s of [-1,1]) {
        const span=(w-width)/2;
        panel(g,f,[span,h-.026,.864],[s*(w-span)/2,bottom+h/2,-.345],m.stone);
        panel(g,f,[.212,h-.241,.33],[s*(w/2-.49),bottom+h/2,.118],m.pier);
      }
      const rows=bottom<1?1:2;
      for (let row=0;row<rows;row++) {
        const level=bottom+h*(row+.5)/rows;
        pane(g,f,width,h/rows-1.151,[0,level,-.074],row===0?m.night:m.lit);
        pane(g,f,.063,h/rows-1.167,[0,level,-.028],m.iron);
        pane(g,f,width,.064,[0,level+1.013,-.022],m.iron);
      }
      if (bottom===14.31) {
        panel(g,f,[width+.275,.156,.849],[0,18.536,.264],m.pier);
        panel(g,f,[width+.193,.843,.069],[0,18.991,.571],m.glass);
        panel(g,f,[width+.26,.086,.088],[0,19.433,.574],m.iron);
      }
    }
    panel(g,f,[.418,.201,.248],[w/2-.495,5.836,.262],m.amber);
  });
  for(const v of [gallery,14.31,lago-.257]) {
    g.extrude({points:octagon(spire,7.022)},v-.187,.283,m.trim);
    belt(g,octagon(spire,7.024),v-.205,.09,.046,m.amber);
  }
}

function cupola({g,m}:Hotel) {
  const [cx,cz]=spire;
  const body=octagon(spire,4.571);
  const brim=octagon(spire,6.217);
  g.extrude({points:brim},y+5.124,.307,m.trim);
  wall(g,brim,y+5.42,y+6.134,m.pier,body);
  sides(body,(a,b,_,w)=>{
    const f=front(a,b);
    panel(g,f,[w+.05,3.405,.336],[0,y+7.747,-.212],m.iron);
    for (let i=-1;i<=1;++i) {
      const u=i*w*.24;
      pane(g,f,w*.19,2.79,[u,y+7.587,-.01],m.amber);
      panel(g,f,[.19,3.027,.36],[u+w*.121,y+7.604,.091],m.trim);
    }
    for (const s of [-1,1]) {
      panel(g,f,[.489,3.651,.561],[s*(w/2-.151),y+7.649,.066],m.pier);
    }
    panel(g,f,[.137,3.517,.129],[w/2-.155,y+7.719,.341],m.gold);
  });
  g.extrude({points:octagon(spire,4.766)},y+9.232,.269,m.trim);
  // Stepped ribbed glass, not a hemisphere. Each smaller tier rises above
  // the previous one and ends in the single central needle.
  const radii=[4.18,3.32,2.455,1.624,.756];
  for (let i=0;i<radii.length;i++) {
    const r=radii[i], bottom=y+9.496+i*.51;
    disc(g,[cx,bottom+.269,cz],r,.56,m.violet,24,r-.128);
    g.add(new THREE.CylinderGeometry(r-.066,r+.012,.079,24,1,true),m.iron,[cx,bottom+.541,cz]);
    const n=24-4*i;
    for(let j=0;j<n;j++) g.box([.09,.844,.086],around(j*2*Math.PI/n,r-.045,bottom+.378),m.iron);
  }
  disc(g,[cx,y+12.675,cz],.375,1.232,m.iron,12,.142);
  disc(g,[cx,y+13.465,cz],.164,.479,m.violet,12,.093);
  disc(g,[cx,y+14.193,cz],.089,1.066,m.gold,8,.039);
}

function sunburst({g,m}:Hotel) {
  const [x,z]=spire;
  const medallion:Point=[x,z];
  g.extrude({points:octagon(medallion,4.703)},y+.001,.017,m.flax);
  for (let i=0;i<16;i++) {
    const a=i*Math.PI/8;
    const tip=(angle:number,r:number):Point => [x+r*Math.cos(angle),z+r*Math.sin(angle)];
    const p:Plan=[tip(a-.147,1.083),tip(a,4.567),tip(a+.144,1.084),tip(a,1.779)];
    g.extrude({points:p},y+.02,.005,i%2===0?m.walnut:m.orange);
  }
  // The brass light is a ring of crossed folded tubes suspended from
  // the clerestory. A second, smaller crossing forms the central star.
  for (let i=0;i<12;i++) {
    const a=i*Math.PI/6;
    const outer=around(a,3.122,y+3.624);
    for (const s of [-1,1]) g.beam(outer,around(a+s*.788,1.238,y+3.207),.064,m.lamp);
    g.beam(outer,around(a,.631,y+4.558),.041,m.iron);
    g.beam(around(a,.631,y+4.558),around(a,.631,y+5.172),.03,m.chrome);
  }
  disc(g,[x,y+4.579,z],.715,.131,m.gold,16);
  disc(g,[x,y+.397,z],.569,.787,m.walnut,18,.851);
  disc(g,[x,y+.798,z],1.825,.11,m.black,24);
  disc(g,[x,y+.868,z],.58,.044,m.glass,18);
  for (let i=0;i<10;++i) {
    const a=i*Math.PI/5;
    disc(g,around(a,1.566,y+.873),.157,.031,m.marble,10);
    disc(g,around(a,1.341,y+.93),.05,.156,m.aqua,6,.068);
    const seat=around(a,2.205,y+.26);
    disc(g,seat,.317,.466,m.wine,10);
    disc(g,around(a,2.205,y+.505),.331,.073,m.flax,10);
    const arc=new THREE.CylinderGeometry(.336,.317,.531,10,1,true,Math.PI/2-a-1.671,3.342);
    g.add(arc,m.flax,around(a,2.205,y+.755));
    const binding=new THREE.RingGeometry(.301,.336,10,1,a-1.671,3.342).rotateX(-Math.PI/2).rotateY(-2*a);
    g.add(binding,m.gold,around(a,2.205,y+1.022));
    const inside=new THREE.CylinderGeometry(.283,.303,.536,10,1,true,Math.PI/2-a-1.671,3.342).scale(1,-1,1);
    inside.computeVertexNormals();
    g.add(inside,m.wine,around(a,2.205,y+.755));
  }
}

export function lantern(h:Hotel) {
  const {g,m}=h;
  pavilion(h);
  // The west portal opens straight onto LAGO. The continuous floor is
  // slightly higher than the terrace, with no closed collision sheet.
  sides(octagon(spire,5.817),(a,b,i,w)=>{
    const f=front(a,b);
    for (const s of [-1,1]) {
      panel(g,f,[.627,5.226,.757],[s*(w/2-.281),y+2.614,-.087],m.stone);
      panel(g,f,[.477,3.385,.336],[s*(w/2-.303),y+1.746,-.589],m.black);
      panel(g,f,[.102,1.723,.097],[s*(w/2-.33),y+2.161,-.838],m.amber);
    }
    if (i!==6) {
      pane(g,f,w-1.122,3.297,[0,y+1.696,-.038],m.glass);
      panel(g,f,[.096,3.314,.154],[0,y+1.692,-.037],m.iron);
      panel(g,f,[w-.907,.39,.498],[0,y+.208,-.058],m.iron);
      panel(g,f,[w-.94,.078,.061],[0,y+1.216,-.119],m.iron);
    }
    panel(g,f,[w+.034,1.791,.398],[0,y+4.248,-.036],m.pier);
    panel(g,f,[w+.061,.43,.45],[0,y+3.508,-.537],m.wine);
    panel(g,f,[w+.063,.087,.269],[0,y+3.288,-.654],m.amber);
    panel(g,f,[w+.009,1.39,.144],[0,y+4.411,-.491],m.ivory);
    for (let j=-4;j<=4;j++) panel(g,f,[.071,1.378,.058],[j*.499,y+4.388,-.586],m.flax);
  });
  sunburst(h);
  cupola(h);
}
