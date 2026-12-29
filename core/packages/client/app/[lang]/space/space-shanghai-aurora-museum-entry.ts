import * as THREE from 'three';
import { localFace, panel, ribbon, wall, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { levels, turn, type Atelier } from './space-shanghai-aurora-museum-kit';

// Fit the portal to the drop-off rather than the slightly oblique museum
// grid. Hold the two leaves of the drum parallel, leaving both aisles clear.
export function vestibule(k: Atelier) {
  const {g,m,box,slab,post,solid,text,profile} = k;
  const a=1.16-turn, c=Math.cos(turn), s=Math.sin(turn);
  const f=localFace(-9.35*c+23.11*s,9.35*s+23.11*c,a);
  const at=f(-2.008,0,.29), [x,,z]=at;
  solid([[12.03,15.24],[15.17,15.24],[15.17,17.47],[16.06,18.2],[16.06,20.93],
    [11.61,20.59],[11.61,17.95],[12.03,17.39]],4.015,.073,m.limestone);
  for (const sign of [-1,1]) {
    panel(g,f,[.116,3.28,.34],[-2.008+1.886*sign,5.65,.009],m.bronze);
    panel(g,f,[.19,3.28,.092],[-2.008+1.806*sign,5.65,.18],m.steel);
    const jamb=sign<0?12.126:15.081;
    box(jamb,5.65,16.65,.154,3.27,.96,m.limestone);
    box(jamb,5.67,17.142,.205,3.16,.046,m.bronze);
    box(jamb,6.772,17.163,.263,.125,.122,m.limestone);
    const a0=sign>0?-.96:Math.PI-.96, arc=(r:number,h:number): Vec3[] =>
      Array.from({length:19},(_,j)=>[x+r*Math.cos(a0+j*1.92/18),h,z+r*Math.sin(a0+j*1.92/18)]);
    const sweep=arc(1.76,4.022), path=sweep.map(([u,,v]):Point=>[u,v]);
    wall(g,path,4.022,6.84,m.pane,undefined,false);
    for(const y of [4.037,5.03,6.782]) {
      const p=arc(1.765,y);
      for(let i=1;i<p.length;i++)g.beam(p[i-1],p[i],.029,m.bronze,y===5.03?.023:.065);
    }
    for(const j of [0,6,12,18]) post(sweep[j][0],5.431,sweep[j][2],.023,2.818,m.bronze,8);
    const swing=(w:number,h:number,offset=0)=>f(-2.008+sign*(.064-offset),h,.29+sign*w);
    const p=swing(.826,5.405);
    k.panel(p,1.64,2.73,a+Math.PI/2,m.pane);
    for(const h of [4.09,5.08,6.724])g.beam(swing(.04,h),swing(1.64,h),.038,m.bronze);
    g.beam(swing(1.623,4.051),swing(1.623,6.762),.043,m.bronze);
    // Return each pull to the glass, clear of the rail passing behind it.
    for(const h of [4.865,5.432]){
      g.beam(swing(1.295,h,-.014),swing(1.295,h,.018),.066,m.bronze,.066,true);
      g.beam(swing(1.295,h,.018),swing(1.295,h,.094),.026,m.steel,.026,true);
    }
    g.beam(swing(1.295,4.834,.094),swing(1.295,5.463,.094),.034,m.steel,.034,true);
  }
  // Fit the threshold to the existing drum, bridging the small difference
  // between the granite apron and vestibule. Profiles are visual estimates.
  post(x,3.993,z,1.681,.056,m.slate,40);
  profile(x,0,z,[[1.823,3.958],[1.823,3.99],[1.774,4.021],[1.681,4.021]],m.steel,40);
  post(x,5.423,z,.064,2.816,m.bronze,14);
  // A stepped brass fascia cups the recessed ceiling of the revolving
  // door. Keep the underside above the moving leaves and below the dome.
  post(x,6.855,z,1.864,.072,m.bronze,40);
  profile(x,0,z,[[1.542,6.825],[1.542,6.793],[1.564,6.774],[1.705,6.774],
    [1.705,6.798],[1.8,6.798],[1.8,6.744],[1.839,6.744],[1.864,6.769],[1.864,6.819]],m.bronze,40);
  post(x,6.811,z,1.544,.017,m.track,40);
  profile(x,0,z,[[.064,6.65],[.121,6.673],[.121,6.743],[.231,6.776],[.231,6.81]],m.steel,20);
  g.add(new THREE.SphereGeometry(1,32,8,0,Math.PI*2,0,Math.PI/2).scale(1.81,.41,1.81),m.bronze,[x,6.876,z]);
  panel(g,f,[4.11,.094,.36],[-2.008,7.253,.11],m.bronze);
  panel(g,f,[.76,3.117,.198],[-4.39,5.618,.012],m.ink);
  panel(g,f,[.76,3.123,.207],[4.391,5.622,.012],m.ink);
  // Continuous head and inner reveals across the wall thickness.
  slab(12.05,15.16,15.13,17.23,7.312,.17,m.limestone);
  box(13.585,6.97,17.125,2.97,.418,.08,m.ink);
  text('AURORA MUSEUM',[13.585,6.975,17.171],0,2.58,.157,m.bronze);
  box(13.61,7.113,16.071,2.816,.045,.132,m.track);
  for(const u of [12.054,14.646]){
    box(u,5.509,15.27,.149,2.985,.26,m.steel);
    box(u,7.018,15.27,.229,.073,.35,m.bronze);
  }
  // Gate check and the first passage between the gallery and ticket level.
  for(const x0 of [12.311,14.214]){
    box(x0,4.498,13.68,.196,.936,1.29,m.ink);
    box(x0,4.982,13.68,.206,.036,1.301,m.steel);
    box(x0,5.016,14.101,.145,.044,.274,m.basalt);
    box(x0,5.046,14.101,.083,.012,.116,m.jade);
    box(x0,4.622,14.331,.095,.176,.026,m.track);
    box(x0,4.893,13.017,.127,.049,.016,m.steel);
  }
  for(const z0 of [7.54,10.63,13.47]) {
    box(13.131,7.464,z0,2.746,.078,.153,m.bronze);
    box(13.131,7.416,z0,2.545,.023,.105,m.cove);
  }
  box(14.659,5.71,10.68,.046,3.391,8.57,m.alabaster);
  box(14.613,4.114,10.689,.055,.188,8.52,m.bronze);
  for(let n=0;n<8;n++)box(14.628,5.726,7.07+n*1.039,.012,3.212,.008,m.basalt);
  // Preserve an open sightline from the head of the stairs to the cases.
  box(12.915,4.453,4.63,2.06,.862,.689,m.ash);
  box(12.915,4.905,4.63,2.18,.053,.754,m.limestone);
  box(12.915,4.748,4.984,1.74,.017,.04,m.track);
  box(12.511,5.057,4.604,.07,.272,.044,m.ink);
  box(12.511,5.231,4.604,.47,.299,.038,m.ink);
  box(12.511,5.231,4.578,.42,.256,.02,m.teal);
}

// The museum's plans show a bifurcated ceremonial stair in the shared
// lobby. It is visually distinct from the thin rails of the fan flights.
export function ticketHall(k: Atelier) {
  const {g,m,box,slab,post,profile,beam}=k;
  const base=levels[0], upper=levels[1], rise=(upper-base)/22, middle=base+rise*12;
  const baluster=(x:number,y:number,z:number,h:number)=>{
    const line: Point[]=[[.081,0],[.074,.088],[.041,.178],[.078,.432],
      [.037,.677],[.067,.8]];
    profile(x,y,z,line.map(([r,v]):Point=>[r,v*h/.8]),m.limestone,6);
  };
  const rail=(a:Vec3,b:Vec3) => {
    for(const [h,w,d] of [[.117,.115,.119],[.98,.158,.146],[1.054,.176,.052]]){
      beam([a[0],a[1]+h,a[2]],[b[0],b[1]+h,b[2]],w,m.alabaster,d);
    }
  };
  const join=(x:number,h:number,z:number)=>{
    box(x,h+.521,z,.187,1.042,.187,m.limestone);
    box(x,h+.107,z,.247,.212,.243,m.alabaster);
    box(x,h+1.063,z,.252,.087,.25,m.alabaster);
    box(x,h+1.115,z,.201,.041,.202,m.bronze);
  };
  slab(7.88,10.28,-3.84,-1.25,middle,.27,m.limestone);
  for(let i=0;i<12;i++){
    const h=base+(i+1)*rise, z=2.35-i*.3;
    slab(7.88,10.28,z-.301,z,h,.194,m.limestone);
    box(9.08,h-.018,z+.012,2.426,.037,.041,m.alabaster);
    box(9.08,h+.0024,z-.063,2.085,.005,.021,m.bronze);
    for(const x of [7.963,10.197])baluster(x,h+.008,z-.141,.863);
  }
  for(const s of [-1,1]){
    const a=9.08+1.2*s, end=9.08+s*3.85, rx=9.08+s*1.117;
    for(let i=0;i<10;i++){
      const x=a+s*(i+.5)*.265, y=middle+(i+1)*rise;
      box(x,y-.099,-2.545,.2655,.198,2.59,m.limestone);
      box(x-s*.135,y-.022,-2.545,.037,.044,2.597,m.alabaster);
      box(x-s*.074,y+.0026,-2.545,.017,.005,2.288,m.bronze);
      for(const z of [-1.337,-3.746]) baluster(x,y+.008,z,.86);
    }
    rail([rx,base+.076,2.35],[rx,middle+.075,-1.25]);
    for(const z of [-1.337,-3.746])rail([a,middle+.079,z],[end,upper+.079,z]);
    rail([end,upper,-1.24],[end,upper,3.27]);
    for(let j=0;j<19;j++)baluster(end,upper+.139,-1.124+j*.231,.757);
    join(rx,base,2.39);join(rx,middle,-1.316);join(end,upper,-1.258);
    join(end,upper,3.27);join(end,upper,-3.71);
    join(a,middle,-3.754);
    const u=9.08+s*1.115;
    box(u,1.132,-2.487,.148,1.884,2.46,m.limestone);
    // Folded marble cheek follows the stair rather than filling the void.
    const edge=(d:number,h:number):Vec3=>[u,base+d*(middle-base)+h,2.35-3.6*d];
    ribbon(g,[edge(0,.048),edge(1,.048)],[edge(0,-.18),edge(1,-.18)],m.ash);
  }
  for (const [a,b,y,z,n] of [[7.88,10.28,middle,-3.746,10],[5.23,12.93,upper,3.27,33]]){
    rail([a,y,z],[b,y,z]);
    for(let j=0;j<n;j++)baluster(a+(b-a)*(j+.5)/n,y+.13,z,.779);
  }
  // Architrave and the recessed ticket counter in front of the shop.
  for(const x of [4.81,13.37]) {
    post(x,3.92,-4.457,.225,7.5,m.alabaster,18,.285);
    for(const y of [.34,4.27,7.38])post(x,y,-4.457,.332,.18,m.limestone,18);
  }
  for(let j=-5;j<=5;j++) {
    box(9.08+j*.726,4.01,-5.986,.046,7.184,.041,m.steel);
  }
  for(const y of [1.08,2.56,4.04,5.52,7])box(9.08,y,-5.978,7.92,.053,.077,m.steel);
  for(let j=0;j<5;j++) box(6.203+j*1.445,3.95,-6.038,1.443,7.124,.024,m.cove);
  box(6.454,.663,7.345,.804,.966,4.58,m.alabaster);
  box(6.454,.325,7.345,.844,.223,4.641,m.steel);
  box(6.454,1.171,7.345,.934,.062,4.744,m.paper);
  box(6.881,.83,7.345,.034,.541,4.317,m.cove);
  for(const z of [6.21,8.39]){
    box(6.467,1.305,z,.11,.205,.047,m.steel);
    box(6.467,1.502,z,.063,.318,.515,m.ink);
    box(6.431,1.502,z,.016,.282,.481,m.cobalt);
    box(6.214,1.229,z,.174,.047,.426,m.ink);
    box(6.764,1.265,z-.45,.154,.123,.2,m.ash);
    box(6.817,1.34,z-.45,.061,.029,.13,m.ink);
  }
  for(const x of [1.96,6.38,9.64]){
    post(x,3.711,10.22,.256,.084,m.ash,20);
    g.add(new THREE.CircleGeometry(.196,20).rotateX(Math.PI/2),m.track,[x,3.666,10.22]);
  }
}
