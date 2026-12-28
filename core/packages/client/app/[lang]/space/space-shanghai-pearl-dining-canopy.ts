import { at, coreAxis, turn, type Dining } from './space-shanghai-pearl-dining-kit';

function canopy(k:Dining) {
  const {m,ring,skin,arc,station,cylinder,box}=k;
  // Dark peripheral baffles leave the diagonal window grid visible above
  // the curved white soffit. Lights are part of the ceiling, never cameras.
  for(let i=0;i<216;i++) {
    station((i+.5)*turn/216,21.207,()=>box(m.black,0,3.727,0,1.93,.217,.047,2));
  }
  for(let i=0;i<144;i++)
    station(i*turn/144,13.082,()=>box(m.ash,0,3.432,0,1.354,.122,.066,2));
  skin(m.ash,13.725,3.154,3.49,72,true);
  ring(m.ivory,13.725,14.925,3.154,72,true,0,turn,3.198);
  ring(m.black,14.925,15.06,3.198,72,true);
  ring(m.ivory,15.06,16.348,3.198,72,true,0,turn,3.237);
  ring(m.black,16.348,16.497,3.237,72,true);
  ring(m.ivory,16.497,18.894,3.237,72,true,0,turn,3.307);
  ring(m.black,18.894,18.954,3.307,72,true);
  ring(m.ivory,18.954,20.25,3.307,72,true,0,turn,3.53);
  skin(m.ivory,20.25,3.53,3.746);
  skin(m.lamp,20.211,3.749,3.789);
  arc(m.black,13.7,13.76,3.084,3.153);
  ring(m.lamp,13.77,13.836,3.149,72,true);
  for(const [r,y,n] of [[15,3.198,48],[18.23,3.284,54],[19.72,3.427,36]]) {
    for(let i=0;i<n;i++)station(coreAxis+(i+.5)*turn/n,r,()=>{
      cylinder(m.chrome,0,y-.012,0,.076,.076,.036,8,2);
      k.cap(m.glow,k.circle(0,y-.031,0,.053,.053,8),true);
    });
  }
  // Cable-suspended shards over the two entries nearest the host counter.
  for(const angle of [60,180]) {
    const a=coreAxis+angle*turn/360;
    k.arc(m.chrome,15.733,16.134,3.121,3.202,10,a-.084,a+.084);
    for(let j=-7;j<=7;j++) {
      const b=a+j*.0108;
      const y=2.536+.176*Math.sin(j*1.731)+.23*Math.abs(j/7);
      const r=15.93+.093*Math.cos(j*2.27);
      k.bar(m.chrome,at(r,b,y),at(r,b,3.16),.006);
      const delta=.011*Math.sin(j*2.35);
      k.bar(j%4===0?m.lamp:m.gem,at(r-.061,b-delta,y-.108),at(r+.061,b+delta,y+.108),.044,.04);
    }
  }
}

function guard(k:Dining) {
  const {m,skin,arc,station,box,cylinder}=k;
  // The openings are in the same rotating frame as the two seating bands.
  for(let j=1;j<18;j++) {
    const left=coreAxis+turn*j/18+.042, right=coreAxis+turn*(j+1)/18-.042;
    skin(m.glass,15.267,.093,.891,6,false,left,right);
    arc(m.black,15.224,15.309,.017,.103,6,left,right);
    arc(m.chrome,15.232,15.302,.878,.926,6,left,right);
    for(const angle of [left,right])station(angle,15.267,()=>{
      box(m.chrome,0,.477,0,.058,.9,.039,0);
    });
    station((left+right)/2,15.265,()=>{
      box(m.ash,0,.248,0,.24,.493,.56,1);
      for(const s of [-1,1]) {
        cylinder(m.brass,0,.516,s*.123,.069,.069,.043,8,1);
        cylinder(m.lantern,0,.595,s*.123,.087,.087,.118,8,0,.52);
        cylinder(m.lantern,0,.715,s*.123,.045,.045,.122,8,1,1.83);
      }
    });
  }
}

function diningRooms(k:Dining) {
  const {m,station,box,quad,arc,bar}=k;
  for(const angle of [0,10,20]) {
    station(coreAxis+angle*turn/360,18.196,()=>{
      box(m.ash,0,.349,0,5.748,.698,.068,1);
      box(m.brass,0,.721,0,5.759,.046,.073);
      quad(m.glass,[-2.867,.74,0],[2.867,.74,0],[2.867,2.437,0],[-2.867,2.437,0]);
      box(m.ash,0,2.479,0,5.735,.103,.068);
      for(let i=-2;i<=2;i++)box(m.brass,i*1.431,1.589,0,.043,1.694,.061,0);
      for(const x of [-2.874,2.874])box(m.ash,x,1.265,0,.066,2.529,.093,0);
    });
  }
  for(const angle of [5,15]) {
    const a=coreAxis+angle*turn/360;
    for(const side of [-1,1]){
      const left=a+(side<0?-.087:.038)+.0006;
      const right=a+(side<0?-.038:.087)-.0006;
      k.skin(m.glass,15.337,.038,2.494,3,false,left,right);
      arc(m.brass,15.299,15.369,.01,.073,3,left,right);
      station(a+side*.038,15.34,()=>box(m.ash,0,1.255,0,.1,2.51,.09,1));
    }
    arc(m.ash,15.293,15.375,2.476,2.559,8,a-.087,a+.087);
    station(a,19.21,()=>{
      arc(m.brass,.597,.641,2.334,2.436,20);
      k.ring(m.lamp,.516,.603,2.348,20,true);
      k.skin(m.gem,.515,2.345,2.428,20,true);
      for(let j=0;j<3;j++)bar(m.brass,at(.62,j*turn/3,2.43),at(.34,j*turn/3,3.56),.018);
    });
  }
}

export function diningCanopy(k:Dining) {
  canopy(k);
  guard(k);
  diningRooms(k);
}
