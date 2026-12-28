import { upper, type Museum } from './space-shanghai-long-museum-kit';

// Deshaus upper plan, room 11. The seated area rises away from the
// stage toward the west. Leave the two side aisles clear up to the doors.
export function museumTheatre(k:Museum) {
  const {m,box}=k;
  const y=upper;
  const platform=(x:number,v:number,z:number,h:number,depth:number)=>{
    box(m.deck,x,x+depth,v,z,y-.002,y+h);
    box(m.black,x+depth-.032,x+depth+.016,v+.005,z-.005,y+h-.064,y+h-.011);
  };
  for(let row=0;row<5;row++) {
    const x=55.88-row*1.154,h=.158*(row+1);
    platform(x-.682,72.53,84.07,h,1.154);
    box(m.step,x-.213,x+.213,73.52,83.28,y+h,y+h+.194);
    box(m.wood,x-.241,x+.244,73.493,83.307,y+h+.185,y+h+.316);
    for(let i=0;i<16;i++){
      const z=73.781+i*.616;
      const trim=row%2?m.ink:m.step;
      box(trim,x-.211,x+.255,z-.281,z+.281,y+h+.31,y+h+.431);
      box(trim,x-.246,x-.124,z-.272,z+.272,y+h+.428,y+h+.894);
      box(m.wood,x-.243,x+.159,z+.269,z+.296,y+h+.555,y+h+.612);
    }
    for(const v of [72.611,83.967]){
      box(m.warm,x+.352,x+.46,v-.029,v+.029,y+h-.021,y+h+.004);
    }
  }
  for(let i=0;i<5;i++) {
    const x=49.396+i*.237,h=.158*(i+1);
    box(m.deck,x,x+.237,72.526,84.073,y,y+h);
  }
  // Low timber dais, projection screen and a sloped lectern. This
  // screen is intentionally empty, for talks or films between shows.
  box(m.wood,59.64,64.57,72.409,84.201,y,y+.319);
  box(m.wood,59.328,59.64,76.281,80.427,y,y+.157);
  box(m.warm,59.631,59.653,72.487,84.128,y+.192,y+.224);
  box(m.black,63.788,63.92,74.879,81.914,y+.922,y+4.36);
  box(m.frit,63.746,63.802,74.94,81.847,y+.969,y+4.298);
  for(const v of [75.09,81.684]) {
    for(const h of [1.197,3.38])box(m.black,63.908,64.605,v-.079,v+.079,y+h,y+h+.14);
  }
  box(m.step,60.25,60.77,74.338,75.054,y+.317,y+.393);
  box(m.wood,60.32,60.612,74.456,74.95,y+.39,y+1.355);
  box(m.step,60.18,60.831,74.29,75.16,y+1.342,y+1.457);
  m.black.strut([60.34,y+1.45,74.571],[60.513,y+1.71,74.608],.017);
  m.black.strut([60.506,y+1.704,74.606],[60.6,y+1.704,74.606],.032);
  // Acoustic wings are narrow where the arch returns into the wall.
  for(const v of [72.03,84.87]) {
    for(let i=0;i<14;i++){
      const x=50.05+i*.967;
      const height=2.31+Math.sin(i*Math.PI/13)*2.352;
      box(m.deck,x,x+.887,v-.072,v+.072,y+.043,y+height);
      box(m.bronze,x+.053,x+.074,v-.112,v+.112,y+.164,y+height-.031);
    }
  }
}
