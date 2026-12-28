import type { Vec3 } from './space-state';
import { vec, type Museum, type Axis } from './space-shanghai-long-museum-kit';

// The tracks below the vaults are linked to the soffit by short exposed
// rods. The light-zone origins lie a few centimetres below selected heads.
function track(k:Museum,axis:Axis,a:number,b:number,s:number,y:number,ceiling:number,count:number) {
  const {m,panel}=k;
  const p=(t:number,h:number)=>vec(axis,t,h,s);
  panel(m.zinc,axis,a,b,s,.054,y,y+.074);
  const hangers=Math.ceil((b-a)/5.66);
  for(let j=0;j<=hangers;j++){
    const t=a+.143+(b-a-.286)*j/hangers;
    m.zinc.strut(p(t,y+.056),p(t,ceiling+.037),.029);
  }
  for(let i=0;i<count;i++){
    const t=(a+b)/2+(i-(count-1)/2)*(b-a)/count;
    m.black.strut(p(t,y+.006),p(t,y-.113),.043);
    m.black.strut(p(t,y-.078),p(t,y-.283),.162,8);
    const at=(j:number):Vec3=>vec(axis,t+.079*Math.cos(Math.PI*j/4),y-.282,s+.079*Math.sin(Math.PI*j/4));
    for(let j=1;j<7;j++) {
      if(axis==='u')m.lamp.triangle(at(0),at(j),at(j+1));
      else m.lamp.triangle(at(0),at(j+1),at(j));
    }
  }
}

function pendant(k:Museum,x:number,z:number,y:number,ceiling:number) {
  const {m,post}=k;
  m.black.strut([x,y+.249,z],[x,ceiling+.032,z],.018);
  post(m.black,x,z,y+.201,y+.314,.044,8);
  post(m.bronze,x,z,y+.034,y+.231,.201,12,.063);
  post(m.warm,x,z,y,y+.038,.179,12);
}

export function museumLighting(k:Museum) {
  const {m,box}=k;
  // Main gallery and its two secondary courts.
  for(const z of [18.043,31.63,35.362])
    track(k,'u',17.65,31.07,z,11.643,12.15,7);
  track(k,'v',17.57,40.89,13.76,5.736,6.014,8);
  track(k,'v',17.32,40.82,12.77,11.486,12.148,8);
  track(k,'v',17.51,39.98,45.95,5.697,6.013,7);
  track(k,'v',17.78,38.27,46.62,11.431,12.147,7);
  track(k,'u',34.58,52.91,13.74,11.63,12.152,9);
  track(k,'u',49.17,56.42,29.56,5.332,5.83,3);
  track(k,'v',1.22,15.22,20.48,11.156,12.145,6);
  track(k,'u',34.72,52.93,3.04,11.51,12.161,6);
  // A wood-edged sign light and suspended pendants above the counter.
  for(const z of [43.516,45.02,46.53])pendant(k,25.82,z,3.116,6.011);
  box(m.steel,23.38,27.022,42.251,42.413,4.421,4.497);
  box(m.lamp,23.418,26.992,42.28,42.376,4.394,4.425);
  for(const x of [24.427,26.856])m.steel.strut([x,4.492,42.343],[x,6.032,42.343],.021);

  // Café and bookshop. The lower shop has its own smaller vault.
  for(const z of [33.37,35.46,37.55])pendant(k,66.88,z,9.507,11.58);
  for(const z of [27.43,31.27,35.42,39.36,43.25,47.21])pendant(k,71.45,z,9.16,12.15);
  for(const v of [35.91,39.29,45.53])pendant(k,58.32,v,9.397,12.15);
  track(k,'v',72.14,84.42,20.186,5.281,5.822,5);
  track(k,'v',72.14,84.42,28.91,5.276,5.827,5);
  track(k,'v',72.04,84.39,28.32,11.569,12.15,5);
  for(const z of [77.83,79.68,81.53])pendant(k,54.57,z,3.197,6.011);
  track(k,'v',73.66,83.72,61.4,11.199,12.09,5);
  for(const z of [72.114,84.784])box(m.warm,50.052,63.43,z-.018,z+.018,7.17,7.197);
}
