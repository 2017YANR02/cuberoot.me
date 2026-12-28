import { localFace, type Plan } from './space-shanghai-block';
import { arc, floor, indexes, nave, north, ring, sanctuary, signs, type Workshop } from './space-shanghai-bund-francis-kit';

function candle(k:Workshop,x:number,z:number,y:number,scale=1) {
  const { m,shaft }=k;
  const profile:Plan=[[.114,0],[.086,.069],[.041,.103],[.043,.263],[.104,.302],[.114,.324],[.052,.336]];
  shaft(m.bronze,x,z,profile.map(([r,h])=>[r*scale,y+h*scale]),6);
  shaft(m.paper,x,z,[[.058*scale,y+.32*scale],[.056*scale,y+.597*scale],[0,y+.601*scale]],6);
  shaft(m.lamp,x,z,[[0,y+.593*scale],[.023*scale,y+.646*scale],[0,y+.716*scale]],5);
}

function cloth(k:Workshop,x:number,y:number,z:number) {
  const { m }=k;
  const end=.794;
  for (let j=0;j<14;j++) {
    const node=(i:number,t:number):[number,number,number]=>[
      x+(i/14-.5)*end,y+(i%2)*.083-t*.619,z+(i%2)*.047+t*.081,
    ];
    m.wine.quad(node(j,0),node(j+1,0),node(j+1,1),node(j,1));
    m.gold.quad(node(j,1),node(j+1,1),node(j+1,1.064),node(j,1.064));
  }
}

function altar(k:Workshop) {
  const { m,box,shaft }=k;
  const x=0,z=-13.779,top=sanctuary+1.033;
  box(m.dark,x,sanctuary+.071,z,2.57,.138,.828);
  for(const s of signs) for (const t of signs) {
    const u=x+s*.983,v=z+.262*t;
    shaft(m.wood,u,v,[[.129,sanctuary+.114],[.109,sanctuary+.248],[.072,sanctuary+.297],
      [.089,top-.267],[.125,top-.214],[.125,top-.124]],6);
  }
  box(m.bronze,x,top-.157,z,2.397,.117,.796);
  box(m.wood,x,top-.089,z,2.623,.147,.918);
  box(m.paper,x,top-.003,z,2.784,.027,1.002);
  for(const s of signs) {
    box(m.paper,x+s*1.372,top-.242,z,.028,.499,1.012);
    box(m.gold,x+s*1.383,top-.439,z,.029,.039,1.021);
    candle(k,1.018*s,z,top+.012,.734);
  }
  cloth(k,0,top-.043,z+.478);
  // The embroidery follows the pleats of the frontal.
  for(let j=5;j<9;j++) {
    const node=(i:number,t:number):[number,number,number]=>[
      x+(i/14-.5)*.794,top-.043+(i%2)*.083-t*.619,z+.481+(i%2)*.047+t*.081,
    ];
    m.gold.quad(node(j,.318),node(j+1,.318),node(j+1,.393),node(j,.393));
  }
  for(const s of signs) {
    const node=(q:number,t:number):[number,number,number]=>[
      x+s*q*.794/14,top+.04-q*.083-t*.619,z+.531-q*.047+t*.081,
    ];
    m.gold.quad(node(0,.177),node(.359,.177),node(.359,.731),node(0,.731));
  }
  // An open missal with facing pages and a ribbon falling over the edge.
  box(m.wine,x,top+.031,z-.179,.413,.039,.254);
  for(const s of signs) {
    const v=z-.178;
    m.paper.quad([x,top+.051,v-.121],[x+s*.197,top+.084,v-.121],
      [x+s*.197,top+.084,v+.121],[x,top+.051,v+.121]);
    m.paper.quad([x+s*.197,top+.084,v-.121],[x+s*.197,top+.049,v-.121],
      [x+s*.197,top+.049,v+.121],[x+s*.197,top+.084,v+.121]);
  }
  m.wine.strut([x+.014,top+.059,z-.14],[x-.033,top+.041,z-.398],.018,4,.007);

  // The small tabernacle and the pair of taller altar candles stand
  // farther back, leaving the full width of the presbytery clear.
  const rear=-21.076;
  box(m.sill,0,sanctuary+.112,rear,2.976,.222,1.145);
  box(m.stone,0,sanctuary+.689,rear,2.59,.993,.871);
  box(m.bronze,0,sanctuary+1.157,rear,2.727,.139,.934);
  box(m.stone,0,sanctuary+1.247,rear,2.916,.136,1.024);
  const f=localFace(0,rear,0),b=sanctuary+1.297;
  k.panel(m.gold,f,[[-.434,b],...arc(0,b+.791,.434,.321,12),[.434,b]],-.324,.574);
  k.panel(m.bronze,f,[[-.349,b+.069],...arc(0,b+.729,.349,.295,12),[.349,b+.069]],.247,.064);
  box(m.gold,0,b+.516,.321,.047,.613,.031,f);
  box(m.gold,0,b+.617,.326,.339,.046,.034,f);
  for(const s of signs) candle(k,1.087*s,rear,sanctuary+1.314,1.174);
}

function lectern(k:Workshop) {
  const { m,box }=k;
  const x=-3.257,z=-12.792;
  box(m.dark,x,sanctuary+.052,z,.702,.104,.513);
  box(m.wood,x,sanctuary+.594,z,.573,1.106,.36);
  box(m.bronze,x,sanctuary+.768,z+.197,.397,.565,.062);
  box(m.gold,x,sanctuary+.807,z+.234,.056,.388,.046);
  box(m.gold,x,sanctuary+.869,z+.236,.302,.054,.052);
  k.panel(m.wood,localFace(x,z,Math.PI/2),[[-.291,sanctuary+1.094],[.291,sanctuary+1.094],
    [.291,sanctuary+1.339],[-.291,sanctuary+1.208]],-.417,.834);
  m.iron.strut([x-.24,sanctuary+1.283,z+.178],[x-.24,sanctuary+1.564,z+.175],.031);
  m.iron.strut([x-.24,sanctuary+1.562,z+.177],[x-.123,sanctuary+1.626,z-.096],.023);
  m.iron.strut([x-.125,sanctuary+1.628,z-.097],[x-.082,sanctuary+1.643,z-.158],.052);
}

function rail(k:Workshop,s:number) {
  const { m,box }=k;
  const w=nave-1.421,x=s*(1.413+w/2),z=-10.769;
  box(m.sill,x,sanctuary+.088,z,w,.167,.258);
  box(m.stone,x,sanctuary+.7,z,w+.019,.127,.221);
  box(m.wood,x,sanctuary+.791,z,w+.066,.072,.263);
  for(const i of indexes(11)) {
    const u=x+(i-5)*.304;
    if(i%5===0) {
      box(m.cream,u,sanctuary+.396,z,.152,.619,.188);
      box(m.gold,u,sanctuary+.572,z,.169,.081,.203);
    } else {
      k.shaft(m.sill,u,z,[[.058,sanctuary+.146],[.069,sanctuary+.277],[.041,sanctuary+.533],[.069,sanctuary+.67]],4,true);
    }
  }
}

function sideBay(k:Workshop,s:number) {
  const { m,box,band,panel }=k;
  const x=8.764*s,f=localFace(x,north+.661,0);
  const z=0;
  const surround:Plan=[[-1.842,5.357],...arc(0,5.392,1.842,1.87),[1.842,5.357]];
  panel(m.blue,f,surround,z+.009,0);
  band(m.gold,f,arc(0,5.392,1.644,1.719),arc(0,5.392,1.772,1.806),.048,.028);
  panel(m.ochre,f,ring(0,6.031,.548,14),.073,0);
  box(m.paper,0,6.097,.083,.099,1.119,.038,f);
  box(m.paper,0,6.328,.086,.693,.106,.053,f);
  box(m.dark,0,floor+1.162,.046,1.641,2.328,.123,f);
  box(m.wood,0,floor+2.399,.104,1.826,.163,.296,f);
  for(const d of signs) {
    box(m.wine,d*.683,floor+1.155,.143,.337,2.334,.098,f);
    box(m.wood,d*.249,floor+1.212,.119,.423,1.877,.045,f);
  }
  box(m.sill,0,floor+.107,1.012,1.201,.214,.637,f);
  box(m.cream,0,floor+.579,.932,1.058,.741,.516,f);
  box(m.leaves,0,floor+.957,1.025,1.251,.046,.626,f);
}

export function sanctuaryFittings(k:Workshop) {
  const { m,box,shaft }=k;
  const first=-9.471;
  for(const j of indexes(3)) {
    const h=.15*(j+1),a=first-.379*j,b=j===2?north+.59:a-.383;
    box(m.floor,0,floor+h/2,(a+b)/2,nave*2-.164,h,a-b);
    box(m.trim,0,floor+h-.028,a-.021,nave*2-.11,.052,.084);
  }
  for(const s of signs) {
    rail(k,s);
    sideBay(k,s);
  }
  altar(k);
  lectern(k);
  // Processional cross in a weighted bronze socket off the centreline.
  const x=3.324,z=-12.635;
  shaft(m.bronze,x,z,[[.289,sanctuary],[.283,sanctuary+.135],[.088,sanctuary+.293],[.063,sanctuary+.371]],8);
  box(m.dark,x,sanctuary+1.995,z,.107,3.522,.113);
  box(m.dark,x,sanctuary+3.081,z,1.158,.113,.117);
  box(m.gold,x,sanctuary+2.877,z+.065,.045,1.546,.029);
  box(m.gold,x,sanctuary+3.081,z+.065,1.047,.038,.036);
}
