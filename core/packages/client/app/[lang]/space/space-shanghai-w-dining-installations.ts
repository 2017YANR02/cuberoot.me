import { at } from './space-shanghai-w-hotel-kit';
import { circle, dining, samples, type Dining } from './space-shanghai-w-dining-kit';

// Studio Ongarato's account describes a dragon formed from enamel discs.
// This reduced lattice uses its own winding silhouette and raised scales.
export function enamelWall(k: Dining) {
  const { m, box, batch, line }=k;
  const f=at(dining,10.296,14.091,Math.PI/2);
  box(f,[9.998,2.965,.137],[0,1.789,-.015],m.shadow);
  for(const s of [-1,1]) {
    box(f,[.057,3.008,.165],[s*5.003,1.791,-.002],m.brass);
    box(f,[10.036,.053,.161],[0,1.791+s*1.486,-.002],m.honey);
    box(f,[9.87,.023,.049],[0,1.791+s*1.421,.098],m.filament);
  }
  const spine=(x:number) => 1.784+.646*Math.sin(1.63*x+.763);
  for (let j=-6;j<=6;j++) for(let i=-22;i<=22;i++) {
    const x=i*.217+.052*(j%2), h=1.788+j*.209;
    const head=Math.hypot((x-3.35)/.491,(h-1.901)/.434)<1;
    const nose=Math.hypot((x-3.779)/.453,(h-1.835)/.171)<1;
    const w=.135+.222*Math.max(0,Math.min(1,(x+4.9)/6));
    const d=Math.abs(h-spine(x)), inside=x<3.16&&d<w;
    const edge=x<3.163&&d<w+.165;
    const pattern=Math.sin(i*15.81+j*13.51);
    const enamel = nose || head || inside ? (pattern>.38 ? m.honey : m.oxblood)
      : edge ? m.honey : (pattern>-.31?m.blue:m.coal);
    const radius=.093+.007*pattern, lift=(inside||head?.099:.081)+.008*pattern;
    const row = samples(8,n => {
      const t=circle*n/8;
      return f(x+radius*Math.cos(t),h+radius*Math.sin(t),lift+.009*pattern*Math.sin(t));
    });
    const b=batch(enamel), foot=f(x,h,.043);
    for(let n=1;n<7;n++) b.triangle(row[0],row[n],row[n+1]);
    // A small gilt boss on the wall carries the visible edge of each disk.
    for(let n=4;n<8;n++) batch(m.brass).triangle(row[n],foot,row[(n+1)%8]);
  }
  for (const sign of [-1,1]) {
    line(f,[[3.82,1.874,.124],[4.164,1.94+sign*.19,.142],[4.543,1.922+sign*.483,.147],
      [4.664,1.923+sign*.353,.133]],.023,m.honey);
    const x=sign<0?3.111:3.424;
    line(f,[[x,2.143,.131],[x-.087,2.437,.151],[x-.313,2.66,.147],[x-.525,2.669,.125]],.047,m.honey);
    line(f,[[x-.158,2.508,.149],[x-.184,2.849,.128]],.029,m.honey);
  }
  box(f,[.108,.089,.037],[3.561,2.061,.133],m.opal);
  box(f,[.03,.074,.018],[3.59,2.055,.161],m.coal);
}

// Double-faced glass fins, two layers of inset water ripples and small koi.
// The fish are fixed reliefs on the panels, with no image or video texture.
export function fishScreen(k: Dining, x:number, z:number) {
  const { m, box, batch }=k;
  const f=at(dining,x,z,Math.PI/2);
  box(f,[5.036,.177,.189],[0,.091,0],m.basalt);
  box(f,[5.03,.213,.185],[0,3.371,0],m.coal);
  for(const y of [.179,3.26]) box(f,[4.912,.029,.139],[0,y,0],m.cyan);
  for (let i=0;i<=4;i++) {
    const u=(i-2)*1.221;
    box(f,[.042,3.153,.134],[u,1.713,0],m.brass);
    if(!i) continue;
    const l=u-1.195, r=u-.024;
    batch(m.clear).quad(f(l,.182),f(l,3.253),f(r,3.253),f(r,.182));
    box(f,[.024,3.078,.116],[l+.019,1.72,0],m.blue);
  }
  for (const sign of [-1,1]) {
    const side = at(f,0,sign*.017,sign>0?0:Math.PI);
    for (let j=0;j<5;j++) {
      const path = samples(14, i => {
        const u=4.799*i/13-2.399;
        return [u,.299+j*.111+.076*Math.sin(2.41*u+j*.471)] as [number,number];
      });
      k.inlay(side,path,.019,.004,j%3?m.cyan:m.blue);
    }
    for(let j=0;j<15;j++) {
      const u=-2.186+4.33*j/14,h=1.565+.509*Math.sin(1.739*u+.5)+.604*Math.sin(j*1.921);
      const scale=.151+.087*Math.cos(j*2.637), rot=.507*Math.cos(u*1.841);
      const atFish=(a:number,b:number)=>side(u+scale*(a*Math.cos(rot)-b*Math.sin(rot)),h+scale*(a*Math.sin(rot)+b*Math.cos(rot)),.019);
      const colour=batch(j%5===2?m.oxblood:j%3?m.cyan:m.opal);
      const nose=atFish(1,0), tail=atFish(-.729,0), fin=atFish(-.169,.392);
      colour.quad(nose,fin,tail,atFish(.11,-.345));
      colour.triangle(tail,atFish(-1.267,.614),atFish(-1.038,.021));
      colour.triangle(tail,atFish(-1.038,.021),atFish(-1.277,-.456));
      batch(m.honey).triangle(fin,atFish(-.43,.505),atFish(-.396,.239));
    }
  }
}

export function teaCounter(k:Dining) {
  const { m, box, batch, disc, turned }=k;
  const f=at(dining,-1.531,12.392);
  // The arc leaves the lower landing open at u=-6.46.
  const edge=(i:number,r:number,y:number) => {
    const t=.64+i*.081;
    return f(r*Math.cos(t),y,r*Math.sin(t));
  };
  for (let i=0;i<18;i++) {
    const p=(r:number,h:number)=>edge(i,r,h);
    const q=(r:number,h:number)=>edge(i+1,r,h);
    batch(m.walnut).quad(p(3.523,0),p(3.523,1.022),q(3.523,1.022),q(3.523,0));
    batch(m.walnut).quad(p(2.841,0),q(2.841,0),q(2.841,1.022),p(2.841,1.022));
    batch(m.cream).quad(p(2.734,1.073),q(2.734,1.073),q(3.612,1.073),p(3.612,1.073));
    for(const r of [2.734,3.612]) {
      batch(m.brass).strut(p(r,1.033),q(r,1.033),.027,4,.091);
      batch(m.filament).strut(p(r===2.734?2.833:3.53,.969),q(r===2.734?2.833:3.53,.969),.024);
    }
    batch(m.brass).strut(p(3.53,.038),p(3.53,.953),.021);
    if (i%3===1) {
      disc(edge(i,3.149,1.114),.117,.082,m.amber,10,.124);
      disc(edge(i,3.149,1.165),.127,.021,m.oak,10);
      disc(edge(i,3.149,1.195),.029,.041,m.honey,8);
      turned(edge(i,3.408,1.073),[[.041,0],[.058,.067],[.049,.072],[.034,.019]],m.china,8,true);
    }
  }
  for(const i of [0,18]) {
    const cap=at(f,3.178*Math.cos(.64+i*.081),3.178*Math.sin(.64+i*.081),.64+i*.081);
    box(cap,[.706,1.021,.044],[0,.514,0],m.walnut);
    box(cap,[.897,.062,.047],[0,1.038,0],m.brass);
  }
}
