import { block, front, length, panel, planPoint, type Face, type Lot, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Hongxu Haoyuan, 355 Changyang Road, above Dalian Road station exit 3.
// Both property descriptions agree on the commercial base (1–4), offices
// (5–7), 3 m floor pitch on 8–17 and the smaller top levels. The nominal
// 18th floor is the panoramic suite. Podium and office heights are fitted.
// https://house.leju.com/sh/53501/xinxi/
// https://m.focus.cn/xtopic/TURBd056STJPRFF3?anchor=huxing
// January 2021 street views show the paired central balconies, tall shop
// windows, pale piers, projecting cornices and two steps to the crown.
// https://map.baidu.com/?panotype=street&pid=09000300122101070950044745O&heading=282&pitch=15
// https://map.baidu.com/?panotype=street&pid=09000300122101071522294285O&heading=318&pitch=23
// WV03, 2025-04-18. The stepped tower and rooftop plant are still in place.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214175/439102
const way = 1321651583;
const grade = -.37, first = 4.66, deck = 18.23;
const floor = (n: number) => deck+Math.min(n-5,3)*3.48+Math.max(0,n-8)*3+(n===19?.58:0);
const centre = 15.68, back = 23.88;

function make(lots: Lot, material: MaterialFactory) {
  const site=block('Hongxu Haoyuan at Dalian Road',[848,-726],lots,material);
  const { finish,g }=site;
  const marble=exteriorFinish(finish('Rose marble piers',0xcbbab2,.083,.485,.104),'ashlar');
  const sand=exteriorFinish(finish('Limestone tower',0xe3cdb2,.061,.587,.104),'dash');
  const bronze=finish('Recessed bronze frames',0x494139,.41,.354,.043);
  const alloy=finish('Anodised champagne',0xc3b293,.484,.336,.137);
  const lamps=finish('Entrance downlights',0xffdfa6,.142,.35,1.96);
  const lit=finish('Warm blinds',0xdab98a,.202,.368,.604);
  const batches={
    curtainWall:new Members(g,curtain(finish('Teal curtain wall',0x47787f,.523,.2,.002),'laminate')),
    windows:new Members(g,curtain(finish('Residential windows',0x526675,.435,.215,.003),'apartment')),
    shops:new Members(g,curtain(finish('Metro shops',0x374f5c,.39,.195,.002),'entrance')),
    bars:new Members(g,bronze), trim:new Members(g,alloy), warm:new Members(g,lit),
  };
  // The map export clips the property at z=-734.7, cutting the long wing
  // diagonally. Reinstate its two northern corners from nodes 12230036776
  // and 12230036777. Preserve the four unchanged vertices of the same way.
  // https://api.openstreetmap.org/api/0.6/way/1321651583/full.json
  const raw=site.outline(way);
  if (raw.length!==6 || Math.abs(length(raw[4],raw[5])-31.36)>.11 ||
      Math.abs(length(raw[5],raw[0])-38.5)>.11 || raw[4][0]<raw[5][0]) {
    throw new Error('Check the Hongxu Haoyuan survey against the Changyang Road frontage');
  }
  const plan:Plan=[raw[0],raw[1],[-24.858,-18.274],[-4.292,-35.228],raw[4],raw[5]];
  const street=front(raw[4],raw[5]),half=length(raw[4],raw[5])/2;
  const at=(u:number,d:number)=>planPoint(street,u-half,-d);
  const square=(r:number):Plan=>[at(centre-r,back-r),at(centre-r,back+r),
    at(centre+r,back+r),at(centre+r,back-r)];
  return {...site,...batches,batches,marble,sand,bronze,alloy,lamps,plan,square};
}
type Kit=ReturnType<typeof make>;

function entrance(k: Kit,f: Face,u: number,w: number) {
  const { g,bronze,alloy,lamps,marble }=k;
  const landing=grade+.39;
  for (let n=0;n<3;n++) {
    const d=1.16+.312*(2-n);
    panel(g,f,[w+.41,.136,d+.038],[u,grade+.062+n*.13,d/2-.01],marble);
  }
  const span=w-.5;
  sheet(k.shops,f,landing,first-.43,u-span/2,u+span/2,.184,12,0,16,1);
  for (let n=-2;n<=2;n++) panel(g,f,[.075,first-.4-landing,.23],
    [u+n*span/4,(first-.4+landing)/2,.121],alloy);
  for (const y of [landing+.045,2.85,first-.448]) panel(g,f,[span+.191,.092,.275],[u,y,.118],bronze);
  panel(g,f,[w+.474,.283,2.46],[u,first-.327,1.194],bronze);
  panel(g,f,[w+.612,.083,2.57],[u,first-.175,1.233],alloy);
  for (const s of [-1,1]) {
    panel(g,f,[1.321,.044,.094],[u+s*w*.23,first-.482,2.08],lamps);
    const a=u+s*.137;
    k.trim.chain([f(a,.856,.138),f(a,.856,.291),f(a,1.88,.291),f(a,1.88,.138)],.041);
  }
}

// The lower facade is cut into paired green panes by wide stone pilasters.
// Three horizontal shop floors sit above the recessed street portals.
function market(k: Kit) {
  const { g,plan,marble,alloy,trim,bars,shops,curtainWall }=k;
  g.extrude({points:plan},grade,deck-grade,marble);
  for (let i=0;i<plan.length;i++) {
    const a=plan[i],b=plan[(i+1)%plan.length],f=front(a,b),w=length(a,b);
    const edge=i===3||i===4;
    panel(g,f,[w,.296,.391],[0,deck-.084,.047],marble);
    panel(g,f,[w,.095,.463],[0,deck+.087,.053],alloy);
    if (i===0) continue;
    const usable=i===3?w-7.66:w;
    const count=[0,2,4,7,5,6][i];
    const pitch=(usable-1.24)/count, left=-w/2+.62;
    const low=first+.46,high=deck-1.56;
    const bay=pitch-(edge?1.068:1.248);
    const portal=i===4?2:i===3?3:i===5?2:-1;
    for (let j=0;j<count;j++) {
      const x=left+(j+.5)*pitch,l=x-bay/2,r=x+bay/2,seed=i*28+2*j;
      sheet(curtainWall,f,low,high,l,r,.065,seed,1,seed+2,4);
      for (const u of [l,r]) {
        bars.strut(f(u,low-.046,.066),f(u,high+.064,.066),.066,4,.155);
      }
      panel(g,f,[.156,deck-first+.127,.326],[x,(deck+first)/2,.142],marble);
      for (let n=0;n<=9;n++) {
        const h=low+(high-low)*n/9;
        sheet(bars,f,h-.034,h+.034,l,r,.073);
      }
      if (edge) {
        sheet(curtainWall,f,deck-.578,deck-.24,l,r,.051,seed,5,seed+2,6);
        for (const s of [-1,1]) trim.strut(f(x+s*bay*.251,high,.063),f(x+s*bay*.251,deck-.182,.063),.069,4,.134);
      }
      if (j===portal) {
        entrance(k,f,x,bay+.432);
      } else {
        sheet(shops,f,grade+.389,first-.337,l,r,.061,seed,0,seed+3,1);
        for (const s of [-1,1]) {
          const a=x+s*bay/6;
          sheet(bars,f,grade+.36,first-.312,a-.043,a+.043,.068);
        }
        panel(g,f,[bay+.113,.142,.217],[x,first-1.157,.08],alloy);
      }
    }
    for (let j=0;j<=count;j++) {
      const u=left+j*pitch;
      panel(g,f,[.781,deck-grade+.11,.402],[u,(deck+grade)/2+.046,.175],marble);
      if (edge) {
        panel(g,f,[.346,1.916,.481],[u,deck-.501,.237],alloy);
        panel(g,f,[.192,1.515,.32],[u,deck-.197,.338],marble);
        panel(g,f,[.131,.842,.158],[u,2.93,.403],k.lamps);
      }
    }
  }
}

function lights(k: Kit,f: Face,n: number,side: number,r: number) {
  const y=floor(n), h=floor(n+1)-y, office=n<8;
  for (const s of [-1,1]) {
    const cols=r>13?[5.592,7.16,9.348,11.916]:r>10?[5.592,7.16,9.348]:[5.5,7];
    for (let j=0;j<cols.length;j++) {
      const u=cols[j]*s, w=j===3?.839:1.103;
      const tall=office&&n>=6&&j!==3;
      const lo=y+(tall?.12:office?.69:.883), hi=y+h-(tall?.161:.71);
      const seed=side*45+10*s+12+j;
      const m=(n===6 || n===12 || n===17) && (side+3*j+2*s+n)%5===0 ? k.warm:k.windows;
      if (office || j===0) sheet(k.bars,f,lo-.057,hi+.068,u-w/2-.051,u+w/2+.051,.018);
      sheet(m,f,lo,hi,u-w/2,u+w/2,.037,seed,n,seed+1,n+1);
      sheet(k.trim,f,hi-.398,hi-.349,u-w/2,u+w/2,.043);
      k.trim.quad(f(u-w/2-.092,lo+.013,-.017),f(u-w/2-.092,lo-.017,.123),
        f(u+w/2+.092,lo-.017,.123),f(u+w/2+.092,lo+.013,-.017));
    }
  }
}

// Vertical mullion through the centre, projecting twin concrete trays and
// a mix of enclosed sunrooms and deep open loggias as seen from the junction.
function pair(k: Kit,f: Face,n: number,side: number) {
  const { g,sand,bronze,alloy,trim,windows,bars }=k;
  const y=floor(n), h=floor(n+1)-y;
  const d=n>=16?1.483:1.157;
  panel(g,f,[8.627,.201,d+.068],[0,y+.076,d/2-.017],sand);
  const enclosed=n===18 || (side===3&&n>9&&n<16) || (side===0&&n>=11&&n<=15);
  for (const s of [-1,1]) {
    const x=s*2.146,seed=126+side*17+3*s;
    const depth=enclosed?d-.083:.046;
    const lo=y+.172,hi=y+h-.044;
    sheet(bars,f,lo-.061,hi+.039,x-2.077,x+2.077,depth-.018);
    sheet(windows,f,lo,hi,x-2.004,x+2.004,depth,seed,n,seed+3,n+1);
    for (const u of [x-.672,x+.672]) sheet(trim,f,lo,hi,u-.026,u+.026,depth+.009);
    if (enclosed) {
      panel(g,f,[4.107,.514,.149],[x,y+.376,d-.052],bronze);
      sheet(trim,f,hi-.41,hi-.365,x-2.01,x+2.01,depth+.012);
    } else {
      panel(g,f,[4.139,.615,.153],[x,y+.419,d-.067],alloy);
      bars.strut(f(x-2.098,y+1.061,d-.075),f(x+2.098,y+1.061,d-.075),.054);
      for (const u of [-1.976,0,1.976]) {
        sheet(bars,f,y+.713,y+1.081,x+u-.027,x+u+.027,d-.068);
      }
    }
  }
}

function tier(k: Kit,from: number,to: number,r: number) {
  const { g,sand,alloy,bronze }=k;
  const plan=k.square(r),bottom=floor(from),top=floor(to),h=top-bottom;
  const sink=from===5?.067:.135;
  g.extrude({points:plan},bottom-sink,h+sink,sand);
  for (let i=0;i<4;i++) {
    const f=front(plan[3-i],plan[(4-i)%4]);
    for (let n=from;n<to;n++) {
      lights(k,f,n,i,r);
      pair(k,f,n,i);
    }
    const depth=from===5?1.157:1.483;
    for (const s of [-1,1]) {
      panel(g,f,[.219,h+.144,depth+.069],[s*4.244,(top+bottom)/2,depth/2-.023],sand);
      if (from===5) {
        panel(g,f,[.168,h+.05,.327],[s*6.389,(top+bottom)/2,.139],alloy);
        if (i===0||i===3) {
          sheet(k.bars,f,bottom+.13,top-.104,10.588*s-.462,10.588*s+.462,.024);
          for (let j=0;j<11;j++) panel(g,f,[1.111,.179,.695],[s*10.588,floor(j+5)+.085,.319],sand);
        }
      }
    }
    panel(g,f,[.223,h+.8,depth+.269],[0,(top+bottom)/2+.371,depth/2+.091],alloy);
    panel(g,f,[2*r+.306,.274,.414],[0,top-.079,.097],sand);
    panel(g,f,[2*r+.439,.095,.505],[0,top+.071,.132],alloy);
    panel(g,f,[8.847,.202,depth+.343],[0,top+.012,depth/2+.096],sand);
    panel(g,f,[8.977,.092,depth+.424],[0,top+.137,depth/2+.112],bronze);
  }
}

function crown(k: Kit) {
  const y=floor(19);
  const upper=k.square(4.865),corners=k.square(8.56);
  k.g.extrude({points:upper},y-.095,1.782,k.sand);
  k.g.extrude({points:k.square(5.151)},y+1.634,.239,k.alloy);
  for (let i=0;i<4;i++) {
    const f=front(upper[i],upper[(i+1)%4]);
    for (const s of [-1,1]) {
      panel(k.g,f,[2.466,.862,.143],[s*2.15,y+.846,.058],k.bronze);
      for (let j=0;j<4;j++) {
        const h=y+.516+j*.192;
        sheet(k.trim,f,h,h+.062,s*2.15-1.164,s*2.15+1.164,.137);
      }
    }
    const [x,z]=corners[i];
    k.g.box([.082,1.497,.082],[x,y+.707,z],k.alloy);
  }
}

export const bankV06: ShanghaiSite={
  key:'bankV06',ways:[way],
  build(lots,material) {
    const k=make(lots,material);
    market(k);
    tier(k,5,16,13.58);
    tier(k,16,18,11.37);
    tier(k,18,19,9.016);
    crown(k);
    for (const batch of Object.values(k.batches)) batch.flush();
    return k.group();
  },
};
