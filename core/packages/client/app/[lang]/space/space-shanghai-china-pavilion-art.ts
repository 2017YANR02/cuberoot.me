import { LatheGeometry, TorusGeometry, Vector2 } from 'three';
import { localFace, panel, type Face } from './space-shanghai-block';
import { signs, type Paint, type Pavilion } from './space-shanghai-china-pavilion-kit';

// Original low relief studies for the walls and the panorama. The paper,
// ink, pigments and frames are all batches shared by the entire museum.
function painting(k: Pavilion, f: Face, u: number, y: number, out: number,
  width: number, height: number, variety: number) {
  const {m,plane,quad} = k;
  const x = (i:number) => u+(i-.5)*width, h=(i:number)=>y+(i-.5)*height;
  const at = (p:number,b:number,t:number) => f(x(p),h(b),out+t);
  // Shallow black or bronze recesses behind the paper mounts.
  plane(f,x(0)-.06,x(1)+.06,h(0)-.06,h(1)+.06,out+.024,variety%3===0?m.bronze:m.ink);
  plane(f,x(0),x(1),h(0),h(1),out+.034,m.paper);
  const stripe = (d:number,a:number,b:number,c:number,e:number,base:number,paint:Paint) =>
    quad(paint,at(a,base,d),at(b,base,d),at(b,e,d),at(a,c,d));
  const palette = variety%3===0 ? [m.bronze,m.underside,m.ink] :
    variety%3===1 ? [m.sage,m.chinaBlue,m.steel] : [m.silver,m.chinaBlue,m.ink];
  const motif=Math.abs(variety)%5;
  if (motif===0 || motif===3) {
    for (let i=0; i<3; i++) {
      const ridge = (j:number) => .641-.127*i+.134*Math.sin(variety+2.05*j+i*.79)+.055*Math.cos(i+2*j);
      for (let j=0; j<6; j++) {
        const a=.077+.141*j;
        stripe(.041+.007*i,a,a+.141,ridge(j),ridge(j+1),.164, palette[i]);
      }
    }
    const x0 = variety%2===0 ? .178 : .764;
    plane(f,x(x0),x(x0+.045),h(.794),h(.853),out+.053,m.ruby);
  } else if (motif===2) {
    // Calligraphic bamboo studies. The broad ends of the leaves meet at
    // alternate nodes of a bowed cane.
    for (let i=0;i<2;i++) {
      const a=.241+i*.393,b=a+.089*Math.sin(variety+i);
      const depth=.041+i*.021;
      quad(palette[i+1],at(a,.101,depth),at(a+.038,.101,depth),at(b+.016,.903,depth),at(b,.903,depth));
      for (let j=0;j<4;j++) {
        const t=.297+.148*j, stem=a+(b-a)*t+.011;
        const s=(i+j)%2===0?1:-1;
        for (const v of signs) {
          const tip=stem+s*(.131+.056*Math.sin(i+j+variety));
          const y1=t+v*.098+.042;
          const p=.5*(stem+tip), q=.5*(t+y1), d=depth+.006+v*.003;
          quad(j%2?m.leaves:palette[2],at(stem,t,d),at(p,q-s*.032,d),at(tip,y1,d),at(p,q+s*.009,d));
        }
      }
    }
  } else if (motif===1) {
    for (let i=0;i<6;i++) {
      const a=.089+i*.134,t=.624+.19*Math.cos(i*1.097+variety),depth=.045+i*.005;
      stripe(depth,a,a+.116,t,t-.063,.165,palette[i%3]);
      plane(f,x(a+.015),x(a+.095),h(.312),h(.333),out+depth+.004,m.paper);
      plane(f,x(a+.023),x(a+.036),h(.374),h(t-.032),out+depth+.004,m.seal);
    }
  } else {
    // Estuary, sunset and the white sails of a pair of small junks.
    const u0=.5+.19*Math.cos(variety), r=.123;
    for (let i=0;i<7;i++) {
      const a=(i-3.5)*.276,b=a+.276;
      const g=(w:number)=>Math.sqrt(1-w*w)*r;
      quad(m.reds[1],at(u0+a*r,.69-g(a),.041),at(u0+b*r,.69-g(b),.041),
        at(u0+b*r,.69+g(b),.041),at(u0+a*r,.69+g(a),.041));
    }
    stripe(.049,.085,.915,.392,.463,.168,m.chinaBlue);
    for (const p of [.283,.624]) {
      const t=.321+.059*Math.cos(variety+p);
      quad(m.ink,at(p-.072,t,.058),at(p+.081,t,.058),at(p+.118,t+.057,.058),at(p-.124,t+.057,.058));
      stripe(.064,p-.085,p,.507,.669,t+.065,m.silver);
      stripe(.065,p+.007,p+.068,.606,.448,t+.075,m.walls);
      plane(f,x(p-.116),x(p+.024),h(t-.042),h(t-.034),out+.057,m.paper);
    }
  }
  plane(f,x(.811),x(.867),h(.08),h(.126),out+.049,m.reds[2]);
  plane(f,x(1)+.207,x(1)+.543,y-.33,y-.091,out+.012,m.tile);
  for (let i=0;i<3;i++) plane(f,x(1)+.242,x(1)+.489-.049*i,y-.165-.049*i,y-.152-.049*i,out+.016,m.steel);
}

export function hanging(k: Pavilion, f: Face, u: number, floor: number, d: number,
  n: number, spacing: number, size: number, index: number) {
  for (let j=0;j<n;j++) {
    const t = index+j;
    const portrait = t%4===1;
    painting(k,f,u+(j-(n-1)/2)*spacing,floor+1.783,d,
      size*(portrait ? .73 : 1),size*(portrait ? 1.08 : .688),t);
  }
}

export function gallerySeat({g,m}: Pavilion, f: Face, ux: number, floor: number, d: number, size=3.1) {
  panel(g,f,[size,.125,.749],[ux,floor+.402,d],m.wood);
  panel(g,f,[size-.085,.066,.681],[ux,floor+.487,d],m.ink);
  for (const s of signs) {
    panel(g,f,[.163,.39,.628],[ux+s*(size/2-.351),floor+.19,d],m.steel);
  }
}

export function sculpture({g,m}: Pavilion, x:number, y:number, z:number, scale:number, shape=0) {
  g.box([3.041*scale,.368*scale,2.43*scale],[x,y+.184*scale,z],m.steel);
  g.box([2.941*scale,.055*scale,2.33*scale],[x,y+.387*scale,z],m.led);
  if (shape===0) {
    for (const i of signs) {
      const gesture = new TorusGeometry(1.19,.207,6,26);
      gesture.scale(.721,1.076,.762).rotateZ(i*.467).rotateY(i*.379).scale(scale,scale,scale);
      g.add(gesture,i<0?m.bronze:m.reds[2],[x+i*.379*scale,y+1.714*scale,z+i*.253*scale]);
    }
    return;
  }
  // Turned stoneware with a rolled mouth, hollow neck and foot ring.
  const profiles=[
    [[.43,0],[.37,.13],[.74,.81],[.788,1.19],[.69,1.54],[.272,1.79],[.22,2.23],[.395,2.42],[.31,2.435],[.163,2.23],[.201,1.81]],
    [[.316,0],[.343,.18],[.77,.52],[.818,.872],[.731,1.167],[.452,1.402],[.284,1.69],[.365,1.759],[.284,1.762],[.187,1.645],[.412,1.364]],
    [[.485,0],[.418,.18],[.289,.431],[.292,1.283],[.587,1.71],[.564,1.942],[.397,2.108],[.773,2.649],[.693,2.655],[.305,2.086],[.492,1.817]],
    [[.521,0],[.561,.126],[.498,.279],[.676,.66],[.857,.928],[.811,1.138],[.535,1.38],[.615,1.63],[.521,1.66],[.455,1.376],[.682,1.089]],
  ];
  const profile=profiles[(shape-1)%profiles.length].map(([r,h])=>new Vector2(r*scale,h*scale));
  const body=new LatheGeometry(profile,shape===3?7:12);
  g.add(body,[m.chinaBlue,m.bronze,m.reds[2],m.paper][(shape-1)%4],[x,y+.414*scale,z]);
}

function riverPanel(k:Pavilion, f:Face, width:number, phase:number) {
  const {m,g,plane,quad}=k;
  const h=49.5, half=width/2;
  panel(g,f,[width,8.45,.255],[0,h+4.22,-.14],m.shade);
  plane(f,-half,half,h+.46,h+7.49,0,m.paper);
  const draw = (a:number,b:number,y:number,z:number,d:number,m:Paint)=>plane(f,a,b,h+y,h+z,d,m);
  const band = (a:number,b:number,y0:number,y1:number,top0:number,top1:number,d:number,c:Paint) =>
    quad(c,f(a,h+y0,d),f(b,h+y1,d),f(b,h+top1,d),f(a,h+top0,d));
  const bend=(x:number)=>2.45+.59*Math.sin(x*.243+phase)+.243*Math.cos(x*.382+phase);
  const crest=(x:number)=>5.27+.707*Math.sin(x+phase)+.48*Math.sin(x*.332);
  for (let i=0; i<width; i++) {
    const a=i-half, b=a+1;
    band(a,b,.46,.46,crest(a),crest(b),.012,m.flags);
    band(a,b,.46,.46,bend(a)+1.13,bend(b)+1.13,.021,m.sage);
    band(a,b,.46,.46,bend(a)+.41,bend(b)+.41,.034,m.chinaBlue);
    band(a,b,.46,.46,bend(a)-.75,bend(b)-.75,.048,m.bronze);
    const y=bend(a)-.25;
    draw(a,a+.531,y,y+.039,.059,m.paper);
    if (i%3===0) draw(a+.24,b-.077,y+.25,y+.285,.059,m.silver);
    if (i%5===1) {
      // Small ferries with a swept prow, cabin and canopy.
      band(a-.425,a+.68,y-.14,y-.078,y-.054,y+.029,.084,m.ink);
      draw(a-.198,a+.325,y-.053,y+.126,.093,m.paper);
      draw(a-.218,a+.352,y+.125,y+.184,.103,m.underside);
      draw(a-.042,a-.01,y+.1,y+.671,.121,m.wood);
    }
    if (i%5===0 || i%5===1) {
      const t=bend(a)+1.017, lift=.983+.321*Math.cos(phase+i*2.39);
      draw(a+.221,a+.28,t,t+lift,.061,m.wood);
      band(a+.03,a+.7,t+.35,t+.5,t+lift+.33,t+lift,.068,i%2?m.leaves:m.steel);
    }
    if (i%5===3) {
      // Eaves and courtyards strung along the far bank.
      const t=bend(a)+.875, lift=.889+.366*Math.sin(i*.73);
      draw(a-.824,a+1.37,t,t+lift,.077,m.paper);
      for (const p of [-.72,-.246,.246,.71,1.185]) draw(a+p,a+p+.07,t,t+lift,.084,m.wood);
      const roof=t+lift;
      band(a-1.061,a+.12,roof,roof,roof+.102,roof+.596,.097,m.shade);
      band(a+.12,a+1.499,roof,roof,roof+.596,roof+.099,.097,m.shade);
      draw(a-.496,a+.868,roof-.166,roof-.077,.098,m.underside);
    }
  }
  if (width>40) {
    const arc=(i:number)=>1.957+1.54*Math.sin(i*Math.PI/24);
    for (let i=0;i<24;i++) {
      const x=-5.4+.45*i;
      band(x,x+.45,arc(i),arc(i+1),arc(i)+.26,arc(i+1)+.26,.128,m.underside);
      band(x,x+.45,arc(i)+.56,arc(i+1)+.56,arc(i)+.61,arc(i+1)+.61,.132,m.wood);
      draw(x,x+.065,arc(i)+.22,arc(i)+.61,.137,m.ink);
      if (i%2) draw(x+.17,x+.279,arc(i)+.32,arc(i)+.739,.149,i%3?m.ink:m.reds[0]);
    }
  }
  panel(g,f,[width,.061,.153],[0,h+7.577,.045],m.led);
  panel(g,f,[width,.12,.15],[0,h+.377,.063],m.bronze);
}

export function scroll(k:Pavilion) {
  // Gallery 5 occupies the three sides of the south end. A dark water
  // strip runs below the long scene, facing a broad visitor promenade.
  riverPanel(k,localFace(0,48,Math.PI),96,0);
  for (const s of signs) riverPanel(k,localFace(48*s,40,s*Math.PI/2),16,2.43*s);
  const {m,box,floor}=k;
  box(-47.98,47.98,49.498,49.59,43.25,47.99,m.ink);
  floor(-47.87,47.87,43.36,47.95,49.603,m.pool);
  box(-48,48,49.5,49.68,43.13,43.35,m.steel);
  box(-48,48,49.591,49.63,43.106,43.132,m.led);
  for (const p of [-34,-17,0,17,34]) {
    gallerySeat(k,localFace(p,0,0),0,49.5,37.69,4.44);
  }
}
