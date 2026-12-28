import { length, type Plan } from './space-shanghai-block';
import { frame, ground, level, line, ring, seq, signs, type Hotel } from './space-shanghai-bund-banyan-kit';
import { bamboo, waterGarden } from './space-shanghai-bund-banyan-furnishings';

const courtY = .207;

function streetWings(k: Hotel) {
  const { hall,p,m,box,wall,plate,top }=k;
  const ceiling=level(0)-.46;
  for(const s of signs) {
    const edge:Plan=ring(hall,[[12*s,-.43],[13.91*s,-3.48],[16.38*s,-5.09],
      [s*25,-8.695],[s*32.22,-11.29],[s*(s<0?42.8:37.7),s<0?-15.057:-13.866]]);
    const back=s<0?[p[0],p[20],p[19],p[18],p[17],p[16]]:[p[7],p[8],p[9],p[10]];
    const shell=[...edge,...back];
    plate(shell,0,ceiling,m.bronze);
    const path=[...edge,back[0]];
    if(s>0) path.reverse();
    for(let i=1;i<path.length;i++) {
      const a=path[i-1],b=path[i],f=line(a,b),w=length(a,b);
      const count=Math.max(1,Math.round(w/1.112));
      for(let n=0;n<count;n++) {
        const u=n*w/count,d=w/count,r=(3*i+n+s+1)%5;
        if(r!==2) wall(f,u+.03,u+d-.028,.266,ceiling-.51,.057,r<3?m.stone:m.dark);
        else for(let j=0;j<23;j++) wall(f,u+.027,u+d-.024,.511+j*.391,.71+j*.391,.075,m.iron);
        k.post(f,u,ceiling/2,.076,.051,ceiling-.191,.269,m.iron);
      }
      box(f,w/2,ceiling-.304,.092,w+.017,.612,.342,m.bronze);
      top(f,0,w,-.06,.279,ceiling+.021,m.brass);
      if(w>3.48) {
        const bed=frame(f,w/2,.821,0,courtY);
        box(bed,0,.122,0,w-.018,.238,.991,m.dark);
        bamboo(k,frame(bed,0,0,0,.222),w-.359,5.14,Math.ceil(w/.803));
        for (const n of seq(Math.ceil(w/1.387))) {
          const u=-w/2+.49+n*1.387;
          if(u<w/2-.09) box(bed,u,.25,.379,.173,.041,.102,m.gold);
        }
      }
    }
  }
  // The low first roof carries the cool light reeds from the arrival
  // photograph. The bar on the upper roof is the later TALES conversion.
  for (let i=0;i<61;i++) {
    const x=(i-30)*.389,y=ceiling+.04,h=.481+1.124*(.5+.5*Math.cos(i*1.82));
    const z=-.374+.089*(i%3);
    const u=x+.158*Math.cos(2.8*i),w=.018+.012*Math.sin(i*.741)**2;
    k.quad(m.mist,hall(x+w,y,z),hall(x-w,y,z),hall(u-w,y+h,z),hall(u+w,y+h,z));
  }
  box(hall,0,ceiling+.016,-.288,23.984,.09,.334,m.bronze);
  box(hall,0,ceiling+.068,-.265,23.825,.029,.136,m.mist);
}

function glazing(k: Hotel) {
  const { hall,m,box,wall,logo,beam,top }=k;
  const door=frame(hall,0,-.43,Math.PI,ground);
  for(const s of signs) {
    const cove=frame(door,s*7.552,0);
    wall(cove,-4.45,4.45,-.028,9.72,0,m.clear);
    wall(door,s<0?-3.11:1.743,s<0?-1.743:3.11,-.023,3.112,.012,m.clear);
    for(const x of [1.742,3.09,4.884,6.627,8.432,10.207,11.95]) {
      const h=x===1.742?3.139:9.788;
      k.post(door,s*x,h/2,0,.128,h,.246,m.bronze);
      wall(door,s*x-.021,s*x+.021,0,h,.128,m.brass);
    }
    for(const y of [.079,3.147,4.733,8.227]) box(cove,0,y,0,8.93,.145,.189,m.bronze);
    // Glass sliding doors are parked in the two pockets.
    box(door,s*2.463,3.088,.011,1.493,.141,.289,m.bronze);
    box(door,s*2.455,.074,.012,1.452,.133,.284,m.bronze);
    for(const y of [.752,1.468]) box(door,s*1.971,y,.116,.038,.042,.236,m.brass);
    box(door,s*1.971,1.109,.221,.043,.842,.047,m.brass);
    k.post(door,s*7.48,4.86,-.371,.641,9.713,.63,m.bronze);
    // Fine forked tracery behind each tall side light.
    for(const n of seq(4)) {
      const x=s*(7.66+n*.655);
      const d=frame(door,x,-.065);
      beam(d,[0,.212,0],[s*.139,3.312,0],.066,m.brass);
      beam(d,[s*.139,3.312,0],[s*.691,5.269,0],.058,m.brass);
      beam(d,[s*.139,3.312,0],[-s*.217,5.363,0],.051,m.brass);
      beam(d,[s*.691,5.269,0],[s*.328,8.146,0],.041,m.brass);
    }
  }
  wall(door,-3.105,3.105,3.143,9.73,0,m.clear);
  for(const x of [-1.536,0,1.536]) box(door,x,5.92,0,.071,5.476,.156,m.bronze);
  box(door,0,3.308,0,6.232,.431,.562,m.bronze);
  box(door,0,9.067,-.069,24.105,1.792,.534,m.bronze);
  box(door,0,8.097,.079,23.95,.131,.416,m.brass);
  for(const s of signs) box(door,s*5.48,8.884,.243,10.23,.039,.061,m.brass);
  const canopy=frame(door,0,.212,0,3.771);
  top(canopy,-7.09,7.09,-.086,8.221,.013,m.clear);
  for(let i=-5;i<=5;i++) {
    const x=i*1.396;
    box(canopy,x,0,4.092,.123,.196,8.308,m.bronze);
    if(i%2===0) {
      beam(canopy,[x,3.612,-.285],[x,.115,6.712],.061,m.nickel);
      box(canopy,x,.095,6.729,.172,.257,.25,m.brass);
    }
    if(i%2!==0) box(canopy,x,-.113,4.101,.047,.031,7.973,m.lamp);
  }
  for(const z of [.16,2.202,4.228,6.314,8.137]) {
    box(canopy,0,-.033,z,14.21,.154,.121,m.bronze);
  }
  box(canopy,0,-.093,8.223,14.256,.593,.182,m.iron);
  box(canopy,0,-.381,8.269,14.361,.038,.183,m.gold);
  logo(canopy,'BANYAN TREE',0,-.038,8.329,3.816,.301);
}

export function forecourt(k: Hotel) {
  const { hall,box,plate,m,logo }=k;
  // Stay south of the kerb of Haiping Road and behind the riverside
  // cycleway. Only the hotel apron and the small private water court.
  plate(ring(hall,[[-46.1,-15.065],[-43,-20.63],[-25,-28.184],[-12.54,-31.539],
    [12.274,-29.65],[37.053,-20.59],[40.63,-12.633],[39.866,-5.076],
    [17.238,2.88],[11.8,.381],[-11.8,.381],[-22.581,-2.069],[-46.7,-11.935]]),0,courtY,m.paving);
  streetWings(k);
  glazing(k);
  const way=frame(hall,0,0,Math.PI,courtY);
  const water=frame(way,0,14.737);
  waterGarden(k,water,9.61,2.323);
  for (const s of signs) {
    const bend=frame(way,s*7.18,17.86,-s*.365);
    box(bend,0,.297,0,3.489,.592,1.459,m.dark);
    bamboo(k,frame(bend,0,0,0,.586),3.151,4.78,7);
    const curb=frame(way,s*2.581,3.445);
    for(let j=0;j<3;j++) box(curb,j*.166,.019,0,.027,.037,6.004,m.brass);
    for (let i=0;i<5;i++) {
      const at=frame(way,s*6.773,1.95+i*1.747);
      k.drum(at,0,.285,0,.071,.562,m.bronze,.071,8);
      k.drum(at,0,.528,0,.074,.083,m.gold,.074,8,true);
    }
  }
  const monolith=frame(way,0,23.46);
  box(monolith,0,.43,0,4.655,.856,.546,m.dark);
  box(monolith,0,.881,0,4.728,.054,.568,m.brass);
  logo(monolith,'BANYAN TREE',0,.521,.281,3.462,.303,m.lamp,.021);
  for (let i=0;i<8;i++) box(monolith,(i-3.5)*.384,.159,.29,.343,.017,.037,m.gold);
  const pool=frame(hall,0,25.516,0,.201);
  box(pool,0,-.098,0,22.8,.188,4.471,m.paving);
  waterGarden(k,pool,15.39,2.023);
  for(const s of signs) {
    const grove=frame(pool,s*9.65,0);
    box(grove,0,.101,0,3.714,.218,1.973,m.stone);
    bamboo(k,frame(grove,0,0,0,.205),3.359,4.33,10);
  }
}
