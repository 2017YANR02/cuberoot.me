import { localFace, planPoint } from './space-shanghai-block';

// Way 730656925, the two Expo landings and the promenade share the
// frame in quay-plan. The halls were absent from the base footprints.
// https://mt1.google.com/vt/lyrs=s&x=439061&y=214286&z=19
export const palaceKey='jiangnanLubinHall',eastKey='jiangnanJumenHall',westOfficeKey='jiangnanJumenWest';
function hall(l:number,r:number,n:number,s:number,h:number) {
  return {l,r,n,s,h,x:(l+r)/2,z:(n+s)/2,w:r-l,d:s-n,angle:0};
}

export const palace=hall(-77.809,-35.171,-106.536,-55.462,16.789);
export const westService=hall(-74.991,-40.017,-115.708,palace.n,12.378);
export const gallery=hall(palace.l,palace.r,palace.s,-52.003,3.178);
export const sideStair=hall(palace.l-1.866,palace.l,-58.066,-52.17,gallery.h);
export const romanAxis=localFace(palace.l,palace.z,Math.PI/2);
export const porticoRadius=7.321, porticoArc=[-1.057,-.351,.351,1.057];
export const sillHeight=.071,sillSpan=40,sillRadius=porticoRadius+1.228;
export const sillOutline=Array.from({length:sillSpan+1},(_,i)=>{
  const a=Math.PI*(i/sillSpan-.5);
  return planPoint(romanAxis,sillRadius*Math.sin(a),sillRadius*Math.cos(a));
});
export const colonnade=porticoArc.map(a=>{
  const [x,z]=planPoint(romanAxis,porticoRadius*Math.sin(a),porticoRadius*Math.cos(a));
  return {x,z,w:1.612,d:1.612,h:14.683,angle:-a};
});
export const northTent=Array.from({length:5},(_,i)=>({
  x:-77.156+i*9.871,z:-123.608,w:.198,d:.187,h:4.923,angle:0,
}));
export const palaceFeet=[palace,westService,gallery,sideStair,...colonnade,...northTent];

export const eastHall=hall(palace.r,28.516,-104.081,-54.664,20.672);
export const eastRear=hall(-14.848,eastHall.r,-121.27,eastHall.n,15.741);
export const plantRoom=hall(-29.774,eastRear.l,-121.218,eastHall.n,6.817);
export const lantern=hall(eastHall.r,31.771,-91.521,-87.081,23.716);
export const eastColumns=Array.from({length:15},(_,i)=>({
  x:eastHall.r+2.126,z:-119.484+4.479*i,w:.518,d:.521,h:5.583,angle:0,
})).filter(p=>Math.abs(p.z-lantern.z)>3);
export const entrancePiers=[-97.871,-85.032].map(z=>({
  x:33.913,z,w:.647,d:.657,h:5.87,angle:0,
}));
export const southColumns=Array.from({length:9},(_,i)=>({
  x:eastHall.l+2.171+7.326*i,z:eastHall.s+2.255,w:.551,d:.551,h:5.576,angle:0,
}));
export const eastFeet=[eastHall,eastRear,plantRoom,lantern,...eastColumns,...entrancePiers,...southColumns];
export const westHall=hall(-355.784,-268.941,-129.378,-103.665,25.734);
export const leadDoors=[-1,1].map(s=>({
  x:westHall.x,z:westHall.z+s*(westHall.d/2+.941),w:3.356,d:1.947,h:3.518,angle:0,
}));
export const westFeet=[westHall,...leadDoors];
