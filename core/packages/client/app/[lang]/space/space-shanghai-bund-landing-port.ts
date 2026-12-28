import type { Face } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { deck, level, masts, tangent } from './space-shanghai-bund-landing-plan';
import { box, type Wharf } from './space-shanghai-bund-landing-kit';

const turn=2*Math.PI;

// The radial sections terminate in a closed cap. At radius zero emit
// one triangle per sector and omit the coincident edge at the axis.
function round(m:Members,f:Face,sections:number[][],count=8) {
  const point=(i:number,[r,h]:number[])=>f(r*Math.cos(i*turn/count),h,r*Math.sin(i*turn/count));
  for(let i=0;i<count;i++)for(let j=1;j<sections.length;j++) {
    const lo=sections[j-1],hi=sections[j];
    const a=point(i,lo), b=point(i,hi), c=point(i+1,hi), d=point(i+1,lo);
    if(hi[0])m.triangle(a,b,c);
    if(lo[0])m.triangle(a,c,d);
  }
}

// A service ring and outward-tilted floodlights crown the champagne masts.
// The smaller, lower floodlights run down both sides in vertical pairs.
function mast({m}:Wharf,s:number) {
  const f=tangent(s,18.85), h=deck+13.35;
  round(m.buff,f,[[.262,deck],[.262,deck+.21],[.197,deck+.29],
    [.155,h-.65],[.27,h-.57],[.27,h-.36],[.153,h-.3],[.122,h],[0,h]]);
  box(m.steel,f,0,deck+1.59,-.202,.43,.746,.255);
  box(m.buff,f,0,deck+1.59,-.338,.371,.674,.022);
  box(m.rail,f,.117,deck+1.615,-.359,.047,.122,.023);
  const rim=h-.18;
  const radial=(a:number,r:number,y:number)=>f(Math.cos(a)*r,y,Math.sin(a)*r);
  for(let i=0;i<12;i++) {
    const a=i*turn/12;
    m.buff.strut(radial(a,.948,rim),radial(a+turn/12,.948,rim),.058);
    if(i%3===0)m.buff.strut(radial(a,.155,rim-.318),radial(a,.948,rim),.062);
    const e=a+turn/12;
    m.light.quad(radial(a,.986,rim-.011),radial(a,.986,rim+.011),
      radial(e,.986,rim+.011),radial(e,.986,rim-.011));
  }
  const optic=(a:number,h:number,r:number,w:number,l:number,tilt:number)=>{
    // Oblique aiming leaves the white face visible from the promenade.
    const local:Face=(x,y,d=0)=>{
      const dy=y*Math.cos(tilt)-d*Math.sin(tilt);
      const dr=d*Math.cos(tilt)+y*Math.sin(tilt)+r;
      return f(dr*Math.cos(a)+x*Math.sin(a),h+dy,dr*Math.sin(a)-x*Math.cos(a));
    };
    box(m.buff,local,0,0,0,w,l,.138);
    const lens=(x:number,y:number)=>local(x*w*.407,y*l*.408,.071);
    m.lamp.quad(lens(-1,1),lens(-1,-1),lens(1,-1),lens(1,1));
  };
  for(let i=0;i<6;i++)optic(i*turn/6,rim+.169,1.028,.248,.379,.437);
  for(const t of [-1,1])for(let i=0;i<3;i++) {
    const h=deck+5.41+i*1.172;
    const dir=Math.PI/2+t*.821;
    m.buff.strut(radial(dir,.15,h+.117),radial(dir,.48,h),.086);
    optic(dir,h,.494,.28,.24,.585+.106*i);
  }
}

function bollard({m}:Wharf,s:number) {
  const f=tangent(s,.867);
  box(m.rubber,f,0,deck+.05,0,.75,.1,.631);
  round(m.red,f,[[.25,deck+.098],[.206,deck+.175],[.19,deck+.503],
    [.335,deck+.56],[.335,deck+.643],[.266,deck+.679],[0,deck+.68]]);
}

// A compact tubular life ring, swept in the handrail plane. The four white
// wrappings replace the orange sectors so the paint sits flush on the tube.
function lifeRing({m}:Wharf,s:number) {
  const f=tangent(s,2.346);
  const p=(i:number,j:number)=>{
    const a=(i+.5)*turn/20, b=j*turn/5, r=.316+.054*Math.cos(b);
    return f(Math.sin(a)*r,deck+.704+Math.cos(a)*r,.054*Math.sin(b));
  };
  for(let i=0;i<20;i++)for(let j=0;j<5;j++) {
    const part=i%5===4?m.ivory:m.red;
    part.quad(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j));
  }
  for(const x of [-.173,.173]) {
    m.steel.strut(f(x,deck+.992,-.079),f(x,deck+.992,.301),.025);
  }
}

function rescueLadder({m}:Wharf,s:number) {
  const f=tangent(s,-.238);
  for (const x of [-.247,.247]) {
    m.yellow.chain([f(x,deck-1.86),f(x,deck+.429),f(x,deck+.514,-.069),
      f(x,deck+.514,-.507),f(x,deck+.434,-.591),f(x,deck,-.591)],.049);
  }
  for(let j=1;j<=6;j++)m.steel.strut(f(-.246,deck-j*.272),f(.246,deck-j*.272),.039);
}

function fender({m}:Wharf,s:number) {
  const f=tangent(s,-.116),y=level(s);
  box(m.rubber,f,0,y-.948,0,.923,1.31,.593);
  box(m.rail,f,0,y-.965,.357,.66,1.218,.128);
  for(const x of [-.301,.301]) {
    m.ivory.quad(f(x-.022,y-.404,.423),f(x-.022,y-.71,.423),
      f(x+.022,y-.71,.423),f(x+.022,y-.404,.423));
  }
}

export function portFixtures(site:Wharf) {
  for(const s of masts)mast(site,s);
  for(let i=0;i<34;i++) {
    const s=52+i*21.6;
    bollard(site,s);
    fender(site,s+1.55);
    fender(site,s+12.35);
    if(i%4===1) {
      rescueLadder(site,s-4.62);
      lifeRing(site,s-5.44);
    }
  }
}
