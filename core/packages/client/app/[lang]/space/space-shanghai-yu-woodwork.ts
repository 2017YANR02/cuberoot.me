import type { YuKit, P, V, YFrame, Finish } from './space-shanghai-yu-kit';

// A ribbed, flattened shade with an opaque foot and a tassel. Only the
// shade emits so the dark rings still read against a brightly lit arcade.
export function lantern(k:YuKit,[x,y,z]:V,r:number,h:number,style:'red'|'silk'='red') {
  const silk=style==='silk', m=silk?'paper':'lantern', n=10;
  const profile=silk ? [[-.5,.64],[-.37,.96],[.37,.96],[.5,.64]] :
    [[-.5,.4],[-.32,.83],[0,1],[.32,.83],[.5,.4]];
  const pt=(i:number,j:number):V=>[x+r*profile[j][1]*Math.cos(i*Math.PI*2/n),y+h*profile[j][0],z+r*profile[j][1]*Math.sin(i*Math.PI*2/n)];
  for(let i=0;i<n;i++) for(let j=1;j<profile.length;j++) {
    k.quad(m,pt(i,j-1),pt(i,j),pt(i+1,j),pt(i+1,j-1));
  }
  for(const s of [-1,1]) {
    k.post('gold',[x,y+h*(.5*s-.042),z],(silk?.72:.54)*r,h*.084,8);
  }
  k.beam('gold',[x,y-h*.515,z],[x,y-h*.72,z],r*.07);
  k.post(silk?'gold':'red',[x,y-h*.86,z],r*.18,h*.22,6,r*.08);

  // A traditional lantern has a small fringe below the central tassel. The
  // strands are deliberately sparse so the detail remains legible in the
  // streamed city while adding a moving vertical edge to the street view.
  const fringe = silk ? 6 : 5;
  for (let i=0; i<fringe; i++) {
    const a = (i / fringe) * Math.PI * 2 + .18;
    const spread = r * (silk ? .27 : .23);
    const top:V = [x + Math.cos(a) * spread, y - h * .83, z + Math.sin(a) * spread];
    const bottom:V = [x + Math.cos(a) * spread * .84, y - h * (.99 + .035 * (i % 2)), z + Math.sin(a) * spread * .84];
    k.line(silk ? 'gold' : 'red',[top,bottom],Math.max(.012,r*.045),3);
    if (i % 2 === 0) k.ball(silk ? 'gold' : 'lantern',bottom,[r*.045,r*.065,r*.045],5,3);
  }
}

function rim(k:YuKit,f:YFrame,m:Finish,x:number,y:number,z:number,w:number,h:number,r:number,d:number) {
  for(const side of [-1,1]) {
    k.beam(m,f(x+side*(w-r)/2,y-h/2,z),f(x+side*(w-r)/2,y+h/2,z),r,4,d);
    k.beam(m,f(x-w/2+r,y+side*(h-r)/2,z),f(x+w/2-r,y+side*(h-r)/2,z),d,4,r);
  }
}

// Clip diagonals to the rebate rather than drawing a texture on a solid wall.
// The side streets and silhouettes seen from inside retain actual openings.
export function lattice(k:YuKit,f:YFrame,[x,y,z]:V,w:number,h:number,
  style:'grid'|'ice'|'diamond'|'bar'='grid',trim:Finish='wood',infill:Finish|null='paper') {
  const r=Math.min(.067,w*.088,h*.09), t=r*.446;
  const a=w/2-r,b=h/2-r;
  if(infill) k.panel(infill,f,[x,y,z-.031],[w-r,h-r,.022]);
  rim(k,f,trim,x,y,z,w,h,r,.092);
  const bar=(u:number,v:number,p:number,q:number)=>k.beam(trim,f(x+u,y+v,z+.012),f(x+p,y+q,z+.012),t);
  if(style==='diamond') {
    const pitch=(a+b)/Math.max(2,Math.round((a+b)/.36));
    for(let j=0;j*pitch<a+b-.01;j++) for(const s of [-1,1]) {
      for(const u of j?[-j*pitch,j*pitch]:[0]) {
        const l=Math.max(-a,u-b),q=Math.min(a,u+b);
        bar(l,(l-u)*s,q,(q-u)*s);
      }
    }
    return;
  }
  if(style==='ice') {
    // Interlocking facets terminate at the next lead, not across each other.
    const cols=Math.max(2,Math.round(w/.39)), rows=Math.max(2,Math.round(h/.42));
    const node=(i:number,j:number):P=>[
      -a+2*a*(i+(i%cols ? .23*Math.sin(13*i+7*j) : 0))/cols,
      -b+2*b*(j+(j%rows ? .28*Math.cos(21*j+11*i) : 0))/rows,
    ];
    for(let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
      const p=node(i,j);
      if(i) bar(...p,...node(i,j+1));
      if(j) bar(...p,...node(i+1,j));
      if((i+2*j)%4===2) bar(...p,...node(i+1,j+1));
    }
    return;
  }
  const nx=Math.max(2,Math.round(w/(style==='bar'?.158:.242)));
  const ny=Math.max(2,Math.round(h/.295));
  for(let i=1;i<nx;i++) bar(a*(2*i/nx-1),-b,a*(2*i/nx-1),b);
  if(style==='grid') for(let i=1;i<ny;i++) bar(-a,b*(2*i/ny-1),a,b*(2*i/ny-1));
  else if(h>.8) for (const s of [-1,1]) bar(-a,s*b*.75,a,s*b*.75);
}

export function rail(k:YuKit,f:YFrame,[x,z]:P,[u,v]:P,y:number,h:number,wood:Finish='wood',
  style:'plain'|'beauty'|'stone'='plain') {
  const len=Math.hypot(u-x,v-z);
  if(len<.03) return;
  const stone=style==='stone', bench=style==='beauty', n=Math.max(1,Math.ceil(len/1.72));
  const pt=(i:number,a:number,s=0)=>f(x+(u-x)*i/n-s*(v-z)/len,y+h*a,z+(v-z)*i/n+s*(u-x)/len);
  const r=stone?.138:.094;
  for (let i=0;i<=n;i++) {
    k.beam(wood,pt(i,0),pt(i,1.06),r);
    if(stone) k.post('marble',pt(i,1),.106,.135,6,.074);
  }
  k.beam(wood,pt(0,.98),pt(n,.98),.11,bench?8:4);
  k.beam(wood,pt(0,bench?.49:.16),pt(n,bench?.49:.16),bench?.38:r,4,.084);
  for(let i=0;i<n;i++) {
    const a=i+.086,b=i+.914;
    if(bench) {
      for(const t of [.17,.5,.83]) k.line(wood,[pt(i+t,.5,.072),pt(i+t,.7,.124),pt(i+t,.98)],.048);
      k.beam(wood,pt(i,.7,.124),pt(i+1,.7,.124),.043);
    } else if (stone) {
      k.beam(wood,pt(a,.535),pt(b,.535),.088,4,h*.59);
      k.beam('marble',pt(a,.79),pt(b,.79),.128,4,.055);
    } else {
      const steps=Math.max(2,Math.round(len/n/.31));
      for(let j=1;j<steps;j++) k.beam(wood,pt(i+j/steps,.16),pt(i+j/steps,.95),.048);
      k.beam(wood,pt(i,.76),pt(i+1,.76),.048);
    }
  }
}

export function wall(k:YuKit,[x,z]:P,[a,b]:P,bottom:number,h:number,width=.27) {
  const l=Math.hypot(a-x,b-z);
  if(l<.015) return;
  const at=(m:Finish,dy:number,t:number,d:number)=>k.box(m,[(x+a)/2,bottom+dy,(z+b)/2],[l+.016,t,d],Math.atan2(b-z,a-x));
  at('plaster',h/2,h,width);
  at('granite',.14,.28,width+.05);
  at('tileEdge',h-.065,.105,width+.073);
  at('tile',h+.025,.103,width+.215);
  at('tileEdge',h+.11,.103,width*.74);
}
