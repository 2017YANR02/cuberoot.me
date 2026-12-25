import type { Plan } from './space-shanghai-block';
import type { Plot } from './space-xuhui-plot';
import { offset } from './space-xuhui-kit';
import { between, plaza, right } from './space-xuhui-survey';
import { cassette, cradle, Elevation, fillet, mediaFinishes, office, panel, plantRoom, roofTracks } from './space-xuhui-media-bays';
import { tencentGarden } from './space-xuhui-media-campus';

// RLP's Shanghai headquarters. The blue hull faces Long'ai Road. Its curtain
// swells around mid-height, while the pale south core stays exactly vertical.
// The 29 occupied storeys end below a maintenance gallery and a 150 m crown.
const levels=[plaza-.39,6.83,12.36,...Array.from({length:28},(_,i)=>17.1+i*4.62)];
const gallery=levels[29];
const cap=levels[30];
const top=150+plaza;
const width=35.88;

function hull(f:Elevation,h:number,inset=0):Plan {
  const t=Math.max(0,h/cap),bulge=Math.sin(t*Math.PI);
  const w=53.64+3.76*bulge-3.52*t*t;
  const d=34.95+2.96*bulge-2.19*t*t;
  return fillet(f,w-2*inset,d-2*inset,8.43+.66*bulge-inset,14,6,5);
}

function pixels(f:Elevation) {
  const p=f.p;
  const outlines=levels.map(y=>hull(f,y));
  for(let j=0;j<levels.length-1;j++){
    const row=outlines[j],next=outlines[j+1],night=p.random()*.52+.086;
    let lit=false;
    for(let i=0;i<row.length;i++){
      // The southern seam is buried within the opaque service core.
      if(i>=31&&i<43)continue;
      const k=(i+1)%row.length;
      if(i%3===0||p.random()<.31)lit=p.random()<night;
      const high=j>=29,quiet=j===15||j===16;
      const glass=high?'shadow-pane':office(p,lit&&!quiet);
      const inclination=p.random();
      const lean=inclination<.24?0:(inclination<.6?1:-1)*(.18+.245*p.random());
      const yaw=(p.random()-.5)*.145;
      cassette(p,row[i],row[k],next[i],next[k],levels[j],levels[j+1],glass,
        .089+Math.abs(lean)/2,lean,yaw,'champagne',!high);
    }
  }
  // A slender backpan behind each cassette keeps the bright sky from
  // showing through at the two junctions with the core.
  for(let i=0;i<levels.length-1;i++){
    const [a,b]=[levels[i],levels[i+1]].map(y=>hull(f,y,.46));
    for(const j of [29,30,31,42,43,44]){
      p.quad('liner',[a[j][0],levels[i],a[j][1]],[b[j][0],levels[i+1],b[j][1]],
        [b[j+1][0],levels[i+1],b[j+1][1]],[a[j+1][0],levels[i],a[j+1][1]]);
    }
  }
  const t=hull(f,137.8)[0];
  const front=new Elevation(p,...offset(...t,f.angle,10.33,-.813),f.angle+Math.PI);
  for(const y of [136.67,139.53])front.block('brushed',0,y,-.368,10.6,.115,1.15);
  front.sign('led','腾讯',0,138.08,.261,11.63,5.38,.248);
}

function core(f:Elevation) {
  const p=f.p;
  // Printed glass is opaque at the plant levels, translucent over the
  // central stair and more closely spaced on the slim end returns.
  p.paint('frit',0xeff4f4,.24,.395,.152);
  p.paint('milk',0xbacbd4,.34,.317,.117);
  const end=width/2;
  f.block('liner',0,68,-6.4,width-.36,137.02,12.48);
  const bands=[...levels.slice(0,28),137.5,142.01,146.21,top];
  for(const side of [f,f.side(end,-6.36,-right),f.side(-end,-6.36,right)]){
    const n=side===f?20:7,w=side===f?width:12.72;
    const bay=w/n;
    for(let j=0;j<bands.length-1;j++){
      const y0=bands[j],y1=bands[j+1];
      const cap=j>=27,service=j===16;
      for(let i=0;i<n;i++){
        const l=-w*.5+bay*i,window=i>=7&&i<13;
        const face=cap||service?(i%6===0?'milk':'frit'):
          side===f&&window?(i===8||i===11||j%4===1?'lobby':'pane'):
          (i%3===0?'pane':(i+j)%3===0?'milk':'office');
        side.sheet(face,l,l+bay,y0,y1,0);
        if(!cap&&!service){
          side.sheet('milk',l,l+bay,y1-.629,y1-.053,.062);
          if(window&&j%3===0)side.sheet('honey',l,l+bay,y1-.73,y1-.665,.086);
        }
      }
      side.block('brushed',0,y1-.035,.043,w,.077,.114);
    }
    for(let i=0;i<=n;i++){
      const u=bay*(i-n*.5);
      side.block('silver',u,(top+plaza)/2,.209,i%3===0?.156:.093,top-plaza,.42);
      if(i<n&&side===f&&(i<7||i>=13)){
        for(const t of [.278,.586])side.sheet('frit',u+t*bay,u+t*bay+.113,0,133,.089);
      }
    }
    side.block('silver',0,top,.02,w+.078,.205,.51);
  }
  f.block('panel',0,(top+132.3)/2,-12.686,width,top-132.3,.242);
  for(let i=-9;i<=9;i++){
    f.block('silver',i*1.835,143.851,-12.889,.109,11.567,.145);
    if(i%3===0)f.block('honey',i*1.835,143.851,-12.971,.057,10.491,.036);
  }
  f.block('brushed',0,140.217,-12.927,width,.153,.266);
  f.block('silver',0,top,-12.712,width+.15,.187,.629);
  f.sign('liner','Tencent',.138,142.93,.458,25.5,4.66,.147);
  f.sign('led','Tencent',0,143.09,.617,25.5,4.66,.142);
  // Open white parapet and rooftop chiller well behind the wordmark.
  f.block('liner',0,143.21,-6.36,width-.11,.47,12.12);
  for(const s of [-1,1]){
    f.block('frit',s*(end-.204),146.466,-6.36,.367,6.367,12.68);
    f.block('frit',0,146.466,-6.36+s*6.11,width-.54,6.367,.29);
    f.block('silver',s*(end-.39),top,-6.36,.77,.192,12.81);
    f.block('silver',0,top,-6.36+s*6.014,width-.81,.192,.734);
    f.block('honey',0,148.221,-6.36+s*5.916,width-.66,.077,.118);
    for(let j=-8;j<=8;j++)f.block('panel',j*2,146.21,-6.36+s*5.918,.102,6.03,.163);
    plantRoom(f.side(7.31*s,-6.36),12.46,4.63,143.45,1.99);
    f.block('warning',s*17.26,149.96,-.228,.346,.341,.346);
  }
  cradle(f.side(-13.5,-10.57,.026),143.44,9.66);
}

function roof(f:Elevation) {
  const p=f.p;
  p.slab('brushed',hull(f,gallery,.25),gallery-.173,gallery+.092);
  const edge=hull(f,cap);
  p.line('champagne',edge.slice(43).concat(edge.slice(0,32)),cap,.59,.37);
  const parapet=hull(f,cap,.13);
  const depth=gallery+.092;
  for(let i=0;i<edge.length;i++){
    if(i>=31&&i<43)continue;
    const k=(i+1)%edge.length;
    panel(p,'liner',parapet[k],parapet[i],depth,cap-.04);
    const [x,z]=parapet[i];
    p.pole('silver',x,z,depth,cap,.172,4);
    if(i%6===0){
      p.pole('brushed',x,z,cap,cap+.479,.101,6);
      p.pole('warning',x,z,cap+.471,cap+.861,.27,8);
    }
  }
  const path=hull(f,cap,2.9).slice(46).concat(hull(f,cap,2.9).slice(0,29));
  for(const inset of [0,.052]){
    const track:Plan=path.map(pt=>between(pt,[f.x,f.z],inset));
    p.line('silver',track,depth+.36,.14,.12);
  }
  for(let i=0;i<path.length;i+=2){
    const [u,v]=path[i];
    p.box('brushed',u,depth+.164,v,.46,.36,.6);
  }
  for(const x of [-12,1.23,14])plantRoom(f.side(x,-3.6),9.32,6.72,depth,2.56);
  roofTracks(p,fillet(f.side(1,-3.41),39,9.67,1.54,6,2,3),depth);
  for(const x of [-9.75,9.75])f.block('liner',x,depth+.46,3.65,13.55,.98,3.735);
  cradle(f.side(-13.81,-11.26,.04),depth,10.44);
}

function westEntrance(f:Elevation) {
  // The entry box stands proud of the rounded west wall. The two jambs
  // and the lintel flare outwards as they reach the upper gallery.
  const p=f.p,y0=plaza,y1=18.25;
  const w=5.94;
  f.block('liner',0,8.692,-.396,w*2,18.06,.41);
  for(let i=0;i<7;i++){
    const u=(i-3)*1.52;
    f.sheet('pane',u-.757,u+.757,3.145,16.77,-.1);
    if(i===3)f.sheet('lobby',u-.755,u+.755,3.15,5.913,-.044);
    f.block('brushed',u-.76,10.341,-.031,.057,13.91,.089);
    for(const h of [6.66,9.72,12.83,15.91])f.block('silver',u-.76,h,.044,.087,.337,.066);
  }
  for(const s of [-1,1]){
    const u=s*(w-.23);
    f.block('liner',u,8.785,-.458,.451,18.25,1.9);
    const a=f.pt(u-.231,y0,.54),b=f.pt(u+.231,y0,.54);
    const c=f.pt(u+.231,y1,2.43),d=f.pt(u-.231,y1,2.43);
    p.quad('champagne',a,b,c,d);
    // Side cheeks face both the street and the inset lobby.
    p.quad('brushed',b,f.pt(u+.231,y0,-1.11),f.pt(u+.231,y1,-1.11),c);
    p.quad('brushed',f.pt(u-.231,y0,-1.11),a,d,f.pt(u-.231,y1,-1.11));
  }
  f.block('brushed',0,y1-.472,.61,w*2,.973,3.521);
  f.block('champagne',0,y1-.223,2.427,w*2,.471,.125);
  f.block('honey',0,y1-.977,2.039,10.92,.076,.072);
  f.entrance(10.58,y0,3.491,8,'champagne');
  f.block('brushed',0,3.704,1.873,w*2+.32,.271,4.391);
  f.block('liner',0,3.536,1.859,w*2+.21,.091,4.37);
  for(let i=-3;i<=3;i++)f.block('light',i*1.55,3.486,3.57,.26,.061,.121);
  f.sign('silver','Tencent',0,4.92,.03,3.64,.664,.06);
  for(let i=-15;i<=15;i++){
    f.block(i%2?'precast':'panel',i*.513,y0+.012,9.46,.495,.028,17.38);
  }
  for(const s of [-1,1]){
    for(let i=0;i<3;i++){
      const [x,z]=f.at(s*7.65,i*3.027+2.4);
      p.pole('liner',x,z,y0,y0+.85,.197,8);
      p.pole('light',x,z,y0+.731,y0+.788,.202,8);
    }
  }
}

export function tencent(p:Plot) {
  mediaFinishes(p);
  const f=new Elevation(p,-316.68,424.97,.087);
  pixels(f);
  core(f.side(-.34,22.98));
  roof(f);
  westEntrance(f.side(-28.55,-.11,right));
  tencentGarden(p);
}
