import { localFace, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { wireNet } from './space-shanghai-tennis';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { bowls, street } from './space-shanghai-banks31-jiangnan-dock-bowl';
import { dockAngle, dockOrigin, dockRoofWay } from './space-shanghai-banks31-jiangnan-dock-plan';
import { rink, rinkBoards, rinkEdge, rollerNets, skateFloor, skateKey, skateWalls } from './space-shanghai-banks31-jiangnan-dock-skate-plan';
import { signs } from './space-shanghai-banks31-jiangnan-kit';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';

// The northern end is the roller rink. Keep a green lane around the
// smaller blue field, two roller-hockey goals and both side gates.
// https://www.openstreetmap.org/node/13464078225
// https://www.whb.cn/u/cms/www/202110/1621255131z9.jpg
// https://obj.shine.cn/files/2021/10/17/aaabbb51-e335-4f97-9953-25bc29efe255_0.jpg
function roller(k:Landscape,white:Members,amber:Members) {
  const {fill,strip,box,paint,track,steel}=k;
  const sky=paint('Blue tile',0x6597b4,.073,.531,.086,'tarmac');
  const jade=paint('Green lane',0x427963,.083,.628,.075,'tarmac');
  const net=paint('Goal net',0xcecebd,.096,.587,.125);
  wireNet(net.material);
  const {x,z,w}=rink;
  function perimeter(m:Members,inset:number,width:number,h:number) {
    const p=rinkEdge(inset);
    strip(m,[...p,p[0]],width,h);
  }
  fill(jade,rinkEdge(0),.029);
  fill(sky,rinkEdge(2.196),.045);
  perimeter(white,2.196,.092,.057);
  perimeter(white,.269,.071,.046);
  strip(track,[[x-w/2+2.23,z],[x+w/2-2.23,z]],.117,.063);
  for(const s of signs) {
    const v=z+s*13.616;
    const faceoff:Plan=Array.from({length:33},(_,i):[number,number]=>[
      x+2.735*Math.cos(Math.PI*i/16),v+2.735*Math.sin(Math.PI*i/16),
    ]);
    strip(track,faceoff,.069,.068);
    k.post(track,x,v,.041,.072,.167,.167,12);
  }
  for(const {x,z,w,d,h,angle} of rinkBoards) {
    const side=localFace(x,z,angle);
    box(jade,0,.536,0,w+.014,.982,d,side);
    box(amber,0,.121,0,w+.008,.169,d+.046,side);
    box(steel,0,h,0,w+.011,.086,d+.072,side);
    const n=Math.max(1,Math.round(w/2.521));
    for(let i=0;i<n;i++) {
      const step=w/n,u=-w/2+(i+.5)*step;
      steel.strut(side(u-step/2,.018),side(u-step/2,h+.027),.078);
      box(white,u,.627,.091,step-.136,.663,.058,side);
      if(i%2)box(sky,u,.471,.127,step-.138,.138,.023,side);
    }
  }
  for(const {x,z,w,d,h} of rollerNets) {
    const s=Math.sign(z-rink.z);
    const p=(u:number,y:number,v:number):Vec3=>[x+w*u*.5,y,z+s*d*v*.5];
    for(const a of signs) {
      track.strut(p(a,.04,-1),p(a,h,-1),.067,6);
      for(const y of [.076,h])steel.strut(p(a,y,-1),p(a,y,1),.048,5);
      net.quad(p(a,.08,-1),p(a,h,-1),p(a,h,1),p(a,.08,1),0,0,d,h);
    }
    track.strut(p(-1,h,-1),p(1,h,-1),.071,6);
    steel.strut(p(-1,h,1),p(1,h,1),.057,5);
    net.quad(p(-1,.076,1),p(-1,h,1),p(1,h,1),p(1,.076,1),0,0,w,h);
    net.quad(p(-1,h,1),p(-1,h,-1),p(1,h,-1),p(1,h,1),0,0,w,d);
  }
}

function retaining(k:Landscape,white:Members) {
  const {box,foundation,steel,granite,paint,light}=k;
  const pile=paint('Sheet piles',0x788580,.317,.642,.051,'cladding');
  for(const {x,z,w,d,h} of skateWalls) {
    const s=x<70?1:-1;
    foundation(granite,x,h,z,w,d);
    const n=Math.ceil(d/2.667);
    for(let i=0;i<n;i++) {
      const v=z+d*((i+.5)/n-.5);
      box(pile,x+.373*s,.647,v,.086,1.131,d/n-.033);
      steel.strut([x+.346*s,.054,v],[x+.346*s,h,v],.126);
      if(i%4===1) {
        box(steel,x,1.852,v,.14,3.895,.142);
        box(steel,x+.362*s,3.817,v,1.021,.139,.167);
        box(steel,x+.704*s,3.745,v,.471,.174,.626);
        box(light,x+.705*s,3.626,v,.397,.069,.487);
      }
    }
    box(k.paving,x,h+.064,z,w+.19,.154,d+.063);
    for(const y of [1.644,2.071])steel.strut([x,y,z-d/2],[x,y,z+d/2],.074,5);
    for(let j=0;j<=n;j++) {
      const v=z+d*(j/n-.5);
      steel.strut([x,h,v],[x,2.119,v],.081);
    }
  }
  // Low shelters beside the rink appear in both the aerial plan and
  // the opening photographs. Leave the opposing pair of gates clear.
  for(const z of [25.237,31.36,37.483]) {
    const x=90.913;
    for(const s of signs) {
      const u=x+s*2.415;
      box(white,u,2.677,z,.112,.291,6.107);
      for(const t of signs) {
        const v=z+t*2.907;
        steel.strut([u,-.063,v],[u,2.742,v],.075,5);
        steel.strut([u,2.741,v],[x,3.335,v],.057,5);
      }
      const a:Vec3=[x,3.391,z-3.053],b:Vec3=[x,3.391,z+3.053];
      const c:Vec3=[u,2.788,z+3.053],d:Vec3=[u,2.788,z-3.053];
      if(s>0)white.quad(a,b,c,d);
      else white.quad(a,d,c,b);
      box(white,(x+u)/2,2.571,z,2.447,.076,6.062);
      box(light,(x+u)/2,2.511,z,.131,.049,2.67);
    }
    box(granite,x+1.454,.216,z,.542,.418,4.861);
    box(k.paving,x+1.454,.491,z,.617,.134,4.96);
  }
}

export const dockSkate:ShanghaiSite={
  key:skateKey,ways:[],requires:[dockRoofWay,441878350],
  build(lots,material,_font,roads) {
    const k=landscape('Jiangnan Dock One',dockOrigin,dockAngle,lots,material,roads);
    const white=k.paint('Porcelain trim',0xdadad0,.162,.577,.329);
    const amber=k.paint('Gold aprons',0xd09742,.213,.621,.134);
    const concrete=k.paint('Poured ramps',0xb3b0a8,.091,.751,.082,'promenade');
    k.pad(k.paving,[[54.41,14.215],[104.816,14.215],[104.816,165.331],[54.41,165.331]],skateFloor);
    roller(k,white,amber);
    retaining(k,white);
    street(k,concrete,amber);
    bowls(k,concrete);
    return k.build();
  },
};
