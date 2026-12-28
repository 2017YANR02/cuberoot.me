import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { between,corners,front,length,localFace,panel,planPoint,ribbon,wall,
  type Plan,type Point } from './space-shanghai-block';
import { type BrandKit,eave } from './space-shanghai-super-cladding';
import { airHandler } from './space-shanghai-roofs';

export function superRoof(g:CityGeometry,west:Point,c:Point,p:Plan,low:Plan,north:Plan,east:Plan,
  link:Plan,kit:BrandKit) {
  const {metal,grey,stone,cream,brass,gold,dark,steel,bronze}=kit;
  // Keep the large eastern drum behind this upper screen, open to daylight
  // through the centre. Two long clerestories link the roofs.
  const roof:Plan=[...p.slice(0,5),low[11],...east.slice(9,17).reverse(),p[23]];
  g.extrude({points:corners(roof)},eave-.718,.711,stone);
  for(let j=4;j<roof.length;j++){
    const a=roof[j],b=roof[(j+1)%roof.length];
    wall(g,[b,a],37.133,eave-.471,j<5||j>=roof.length-2?cream:grey,undefined,false);
    if(length(a,b)>12.24){
      const f=front(b,a),w=length(a,b);
      panel(g,f,[w,.394,.429],[0,eave-.596,.186],gold);
      for(let k=0;k<3;k++)panel(g,f,[w,.307,.433],[0,39.712+2.144*k,.182],metal);
    }
  }
  g.extrude({points:north},37.27,3.402,stone);
  const a=north[2],b=north[3],axis=front(a,b),lengthN=length(a,b);
  panel(g,axis,[lengthN-.932,1.664,1.716],[0,40.286,-1.363],steel);
  for(let i=0;i<5;i++){
    airHandler(g,axis,(i-2)*16.388,40.651,-12.546,11.638,2.817,6.361,metal,dark);
  }
  // Small banks of louvres, vents and access covers break up the upper
  // plant screen. Its parapet stays at the published building height.
  const control=front(p[3],p[1]);
  for(let j=-2;j<=2;j++){
    const u=j*6.837;
    for(const h of [-6.41,-16.31])panel(g,control,[5.981,.322,8.344],[u,eave+.033,h],metal);
    g.add(new THREE.CylinderGeometry(.467,.508,1.112,16),cream,control(u+.994,eave+.49,-10.428));
    g.add(new THREE.CylinderGeometry(.523,.522,.106,16),steel,control(u+.994,eave+1.075,-10.428));
  }
  const plant=front(p[1],p[0]);
  for(let j=-2;j<=2;j++){
    const u=j*13.641;
    panel(g,plant,[12.975,.243,8.865],[u,eave+.056,-12],metal);
    if(j%2)airHandler(g,plant,u,eave+.176,-12.893,8.634,1.363,5.423,steel,dark);
    else for(let k=-3;k<=3;k++)panel(g,plant,[.46,.381,6.797],[u+k*1.457,eave+.308,-12],steel);
  }
  const hub=localFace(...c,-.464);
  const n=64,r=19.892;
  const ring:Plan=Array.from({length:n},(_,i)=>planPoint(hub,r*Math.cos(2*Math.PI*i/n),r*Math.sin(2*Math.PI*i/n)));
  g.extrude({points:ring},37.16,5.462,cream);
  wall(g,ring,42.449,45.713,grey);
  g.add(new THREE.CylinderGeometry(r+.093,r+.216,.354,n),metal,[c[0],45.71,c[1]]);
  for(let i=0;i<n;i++){
    const a=ring[i],b=ring[(i+1)%n],f=front(a,b);
    panel(g,f,[.091,3.228,.16],[length(a,b)/2,44.142,.073],brass);
  }
  for(let i=0;i<3;i++)airHandler(g,hub,(i-1)*9.117,45.873,-2.314,6.171,2.37,4.81,metal,dark);
  clerestory(g,link,kit);

  const bay=front(p[22],p[21]);
  const span=length(p[21],p[22]);
  panel(g,bay,[span,4.534,16.787],[0,39.444,-7.898],steel);
  panel(g,bay,[span-.165,.371,16.542],[0,41.623,-7.96],stone);
  for(let i=-1;i<=1;i++){
    airHandler(g,bay,i*16.7,41.807,-8.263,10.069,1.372,4.219,metal,dark);
  }
  panel(g,bay,[8.01,8.461,7.674],[-.573,46.,-13.56],bronze);
  panel(g,bay,[8.16,.347,7.828],[-.573,50.004,-13.56],dark);
  for(let i=0;i<7;i++)panel(g,bay,[7.318,.336,.329],[-.566,47.38+.332*i,-9.659],steel);
  // A pair of light-coloured dishes is visible behind the circular parapet.
  for(const s of [-1,1]){
    const x=west[0]+s*3.091,z=west[1]-17.288;
    g.add(new THREE.CylinderGeometry(.205,.324,1.327,8),steel,[x,eave+.66,z]);
    const dish=new THREE.SphereGeometry(2.54,28,9,0,Math.PI*2,0,.865).rotateZ(-.672);
    g.add(dish,cream,[x,eave+.015,z]);
  }
}

function clerestory(g:CityGeometry,p:Plan,kit:BrandKit) {
  const {metal,grey,steel,brass,blue}=kit;
  // The two long rims are different arcs. Sample both by their own length,
  // then bridge corresponding stations with shallow, folded rafters.
  const sample=(line:Plan)=>{
    const curve=new THREE.CatmullRomCurve3(line.map(([x,z])=>new THREE.Vector3(x,0,z)));
    const samples=curve.getSpacedPoints(40);
    return samples.map(({x,z}):Point=>[x,z]);
  };
  const inner=sample(p.slice(7,12)),outer=sample(p.slice(0,5).reverse());
  const rows:Vec3[][]=[];
  for(let j=0;j<inner.length;j++){
    const a=inner[j],b=outer[j],n=length(a,b);
    const row=[0,.193,.38,.52,.713,.858,1].map((t):Vec3=>{
      const [x,z]=between(a,b,t);
      return [x,40.588+Math.sin(Math.PI*t)*n*.095,z];
    });
    for(let i=1;i<row.length;i++)g.beam(row[i-1],row[i],.099,metal);
    if(j>0){
      const previous=rows[j-1];
      // Clear panes above the indoor walk. Retain the two blue end bays,
      // the pressed-metal fascia and every existing glazing bar.
      ribbon(g,row,previous,j>=14 && j<=39?kit.clear:blue);
      for(let i=0;i<row.length;i++)g.beam(row[i],previous[i],.138,steel);
    }
    rows.push(row);
  }
  for(const side of [inner,outer.slice().reverse()]){
    wall(g,side,37.134,40.609,grey,undefined,false);
    for(let i=1;i<side.length;i++){
      const a=side[i-1],b=side[i];
      panel(g,front(a,b),[length(a,b),.198,.291],[0,40.563,.053],brass);
    }
  }
}
