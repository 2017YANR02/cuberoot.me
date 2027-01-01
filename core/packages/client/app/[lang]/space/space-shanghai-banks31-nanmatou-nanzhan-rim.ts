import { siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import { stations } from './space-shanghai-banks31-nanmatou-gardens';
import { cycleShop, nanzhanAxis } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import { rimKey, rimPaving, rimRail, rimRails, riverV, stoneY } from './space-shanghai-banks31-nanmatou-nanzhan-rim-plan';
import { between, length, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { Plot } from './space-xuhui-plot';

const at=siteAxis(nanzhanAxis);
const bands:Plan=[
  [-235.987,128.224],[-211.771,128.182],[-147.441,127.537],[20.862,122.847],
  [47.567,122.157],[101.536,120.228],[137.186,116.345],[150.451,113.711],
  [243.996,109.894],
];

function promenade(p:Plot) {
  const {slab,point}=stations(p,nanzhanAxis);
  p.surface('quay-silver','pavers',0xabaeae,.081,.742,.031);
  p.surface('salt','pavers',0xd8d2bf,.054,.732,.049);
  p.surface('pebble','pavers',0x969998,.068,.713,.034);
  slab('quay-silver',rimPaving,stoneY);
  // Alternate light bands with darker granite along the two diagonals.
  // Draw only their top faces. Slightly inset from the slab to leave
  // the surveyed walls, ramp, footsteps and runners' path unobscured.
  function ribbon(k:string,a:Point,b:Point,y:number,w:number) {
    const d=.5*w/length(a,b),dx=(b[1]-a[1])*d,dz=(a[0]-b[0])*d;
    const edge=([u,v]:Point,f:number):Vec3=>{
      const [x,z]=point(u+dx*f,v+dz*f);
      return [x,y,z];
    };
    p.quad(k,edge(a,1),edge(a,-1),edge(b,-1),edge(b,1));
  }
  let n=0;
  for (let j=1;j<bands.length;j++) {
    const a=bands[j-1],b=bands[j],steps=Math.max(1,Math.round((b[0]-a[0])/8.263));
    const pos=(i:number,t:number):Point=>{
      const [u,v]=between(a,b,i/steps);
      return [u,v+.213+t*(riverV(u)-v-1.104)];
    };
    ribbon('salt',pos(0,0),pos(steps,0),-.658,.338);
    ribbon('salt',pos(0,1),pos(steps,1),-.658,.255);
    for (let i=0;i<steps;i++,n++) {
      const shade=n%4===0||n%4===3?'pebble':'salt';
      const other=shade==='pebble'?'salt':'pebble';
      for (let k=0;k<2;k++) {
        const near=k*.5,far=(k+1)*.5;
        ribbon(k?other:shade,pos(i,near),pos(i+1,far),-.662,.346);
        ribbon(k?shade:other,pos(i,far),pos(i+1,near),-.651,.276);
      }
      for (let k=1;k<4;k++) ribbon('lip',pos(i+k/4,.016),pos(i+k/4,.986),-.673,.026);
      ribbon('seam',pos(i,0),pos(i,1),-.672,.039);
    }
  }
  // Warmer stone at the upper crossings, with the old spur to the rose
  // garden passing over it. The projected joints have no vertical faces.
  const cross:Plan=[[101.564,120.022],[137.121,116.17],[137.13,102.161],[101.877,107.041]];
  slab('sand-pavers',cross,-.665);
  for (let i=1;i<27;i++) ribbon('lip',between(cross[0],cross[1],i/27),
    between(cross[3],cross[2],i/27),-.651,i%5?.023:.069);
  const upper:Plan=[[51.974,109.653],[101.71,106.723],[137.145,101.779],[169.242,97.056],
    [168.005,88.143],[114.634,95.713],[61.649,99.131],[57.546,104.508]];
  slab('granite-pavers',upper,-.664);
  ribbon('salt',upper[5],upper[6],-.653,.229);
  ribbon('salt',upper[4],upper[5],-.653,.229);
  for (let i=0;i<=13;i++) ribbon('lip',between(upper[6],upper[5],i/13),
    between(upper[0],upper[1],i/13),-.651,.055);
}

function rail(p:Plot,guide:Plan) {
  const {point}=stations(p,nanzhanAxis);
  p.surface('coping','concrete',0xb9ae96,.073,.741,.043);
  p.surface('quay-granite','concrete',0x948c7e,.062,.756,.031);
  p.surface('inox','aluminium',0xa6b9c3,.637,.284,.046);
  p.surface('bright','aluminium',0xc2cbd0,.552,.244,.072);
  p.paint('ring-red',0xd84327,.018,.714,.081);
  p.paint('notice-blue',0x265185,.084,.478,.131);
  const {lean,axis,capDepth}=rimRail,postBase=-.36,top=rimRail.top-capDepth/2,foot=axis-lean/2;
  for (let i=1;i<guide.length;i++) {
    const a=guide[i-1],b=guide[i],d=length(a,b);
    const frame=stations(p,[point(...a),point(...b)]);
    const w=(u:number,v:number,h:number):Vec3=>{
      const [x,z]=frame.point(u,v);
      return [x,h,z];
    };
    const bays=Math.max(1,Math.round(d/2.448)),pitch=d/bays;
    frame.box('quay-granite',d/2,-.239,-.808,d,.713,.578);
    frame.box('ink',d/2,-.573,-.51,d,.086,.047);
    frame.box('bright',d/2,foot+lean,top,d,.083,capDepth);
    frame.box('inox',d/2,foot+.027,postBase+.113,d,.057,.047);
    // Straight bars have four distinct faces. Both end cuts are hidden
    // by the two continuous rails. No stacked caps on adjoining bays.
    const bar=(u:number,r:number,h:number)=>{
      const section=(y:number,dv:number)=>[
        w(u-r,dv-r,y),w(u+r,dv-r,y),w(u+r,dv+r,y),w(u-r,dv+r,y),
      ];
      const base=section(h,foot+lean*(h-postBase)/(top-postBase));
      const head=section(top,foot+lean);
      for (let k=0;k<4;k++) {
        const l=(k+1)%4;
        p.quad('inox',base[k],head[k],head[l],base[l]);
      }
    };
    for (let j=0;j<bays;j++) {
      const u=j*pitch,t=(j+.5)*pitch;
      frame.box('coping',t,-.276,-.424,pitch-.015,.783,.166);
      bar(u+.036,.037,postBase-.022);
      frame.box('zinc',u+.039,foot,postBase+.008,.134,.21,.057);
      const bars=Math.ceil(pitch/.137);
      for (let k=1;k<bars;k++) bar(u+.036+pitch*k/bars,.0118,postBase+.116);
      if (j%28===12) {
        // Four light wraps on each red lifebuoy. Model the hollow centre
        // and a rope below it so the mount reads in a water-level view.
        const tube=(sector:number,index:number):Vec3=>{
          const a=sector*Math.PI/10,b=index*Math.PI/3,r=.294+.061*Math.cos(b);
          return w(t+r*Math.cos(a),foot-.093+.061*Math.sin(b),.064+r*Math.sin(a));
        };
        for (let m=0;m<20;m++) for (let k=0;k<6;k++)
          p.quad(m%5?'ring-red':'chalk',tube(m,k),tube(m+1,k),tube(m+1,k+1),tube(m,k+1));
        for (const side of [-1,1]) {
          frame.box('liner',t+side*.146,foot-.04,.151,.032,.209,.594);
          frame.box('inox',t+side*.145,foot-.109,.453,.055,.133,.025);
        }
        for (let k=0;k<10;k++) {
          const knot=(i:number)=>w(t-.239+i*.0478,foot-.159,-.139-.184*Math.sin(i*Math.PI/10));
          p.beam('chalk',knot(k),knot(k+1),.016,4);
        }
      } else if (j%28===3&&bays>8) {
        // Small blue water-edge marker. The photographs do not resolve
        // the numbers, so leave only a white water pictogram and rule.
        frame.box('notice-blue',t,foot+.061,.236,.547,.044,.339);
        frame.box('chalk',t+.097,foot+.027,.28,.239,.018,.036);
        frame.box('chalk',t+.049,foot+.027,.189,.142,.018,.018);
        for (const h of [.195,.264]) for (let k=0;k<4;k++)
          p.beam('chalk',w(t-.234+.048*k,foot+.021,h+.022*(k%2)),
            w(t-.186+.048*k,foot+.021,h+.022*((k+1)%2)),.018,4);
      }
      if (j%4===2) {
        // The small rectangular fittings turn towards the stone below.
        frame.box('liner',t,-.549,-.289,.306,.157,.149);
        frame.box('honey',t,-.625,-.317,.254,.031,.053);
      }
    }
    if (i===guide.length-1&&b[0]!==0) bar(d-.031,.034,postBase-.024);
  }
}

export const rimSites:ShanghaiSite[]=[
  {key:rimKey,ways:[],requires:[cycleShop],build(_lots,material,font) {
    const p=new Plot(material,font,...at(5.48,121.74),'Nanzhan granite promenade').palette();
    promenade(p);
    return p.finish();
  }},
  ...rimRails.map(({key,line}):ShanghaiSite=>({
    key,ways:[],requires:[cycleShop],
    build(_lots,material,font) {
      const p=new Plot(material,font,...at(...between(line[0],line[line.length-1],.5)),
        key).palette();
      rail(p,line);
      return p.finish();
    },
  })),
];
