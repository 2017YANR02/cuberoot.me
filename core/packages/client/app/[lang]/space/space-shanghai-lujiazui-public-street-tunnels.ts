import { localFace, panel, type Face, type Plan } from './space-shanghai-block';
import { angle, at, B1, B2, JIN, course, court, span, world, type AvenueKit } from './space-shanghai-lujiazui-public-street-kit';
import { eastPort } from './space-shanghai-lujiazui-public-street-hall';
import { lobbyFrame, stair, suspended } from './space-shanghai-lujiazui-public-street-fixtures';

// The rectangular jacked tunnels have a clear span just under 6 m.
// Extend only to the LG2 door, not across IFC's internal retail arcade.
export const southLength=45.4;
export const southFrame=localFace(...court(11.273,27.3296),-angle);
export const westFrame=localFace(...court(-21.497,-23.042),Math.PI/2-angle);
function tunnel(k:AvenueKit,f:Face,length:number,toMall:boolean) {
  const {g,m,slab,skin,line,edge}=k;
  const h=3.49, roof=B2+h;
  const p=(x:number,s:number)=>course(f,x,s);
  const bounds:Plan=[p(-3,0),p(3,0),p(3,length),p(-3,length)];
  slab(m.pearl,bounds,B2);
  skin(m.plaster,bounds,roof,true);
  if(toMall) {
    // The red carpet at the LG2 glass entrance stops before the first well.
    skin(m.carpet,[p(-1.55,35.5),p(1.55,35.5),p(1.55,length),p(-1.55,length)],B2+.009);
    for(const x of [-1.53,1.53]) line(m.gold,p(x,35.5),p(x,length),B2+.012,.027,.006);
    line(m.gold,p(-1.55,35.5),p(1.55,35.5),B2+.013,.045,.007);
  }
  // The stone jambs have a short return into the tunnel.
  const jamb=toMall?2.64:2.718;
  for(const side of [-1,1]) {
    const end=side*3;
    edge(m.tile,p(jamb*side,.036),p(end,.036),B2,roof,.086);
    const a=p(end,0),b=p(end,length);
    edge(m.tile,a,b,B2,roof,.181);
    const strip=(mat:typeof m.pearl,x:number,h:number,w:number,d:number)=>
      line(mat,p(x*side,0),p(x*side,length),B2+h,w,d);
    strip(m.graphite,2.895,.098,.052,.195);
    strip(m.slate,2.642,.002,.149,.005);
    strip(m.canopy,2.758,3.4,.348,.179);
    strip(m.lamp,2.578,3.404,.029,.097);
    strip(m.nickel,2.135,3.476,.015,.021);
    const bays=Math.round(length/1.16);
    for(let i=1;i<bays;i++) {
      const t=i*length/bays;
      k.beam(m.nickel,f(2.904*side,B2+.195,t),f(2.904*side,B2+3.313,t),.017);
    }
    for(let i=0;i<Math.floor(length/6.7);i++) {
      const s=(i+.5)*6.7;
      const face=span(p(side*2.896,s-side),p(side*2.896,s+side));
      panel(g,face,[4.746,1.83,.109],[0,B2+1.652,.051],m.nickel);
      panel(g,face,[4.666,1.756,.016],[0,B2+1.652,.116],m.shade);
      panel(g,face,[4.605,1.688,.016],[0,B2+1.654,.133],toMall?m.nacre:m.blue[2+i%3]);
      panel(g,face,[4.545,.046,.026],[0,B2+2.445,.157],m.lamp);
      if(!toMall) {
        for(let j=-7;j<=7;j++) {
          const y=.145+.413*Math.cos(i*.73+j*1.547)**2;
          panel(g,face,[.252,y,.014],[j*.293,B2+.827+y*.5,.155],m.blue[1]);
        }
      }
    }
  }
  const lights=Math.round(length/3.6);
  for(let j=0;j<lights;j++) {
    const s=(j+.5)*length/lights;
    line(m.nickel,p(-2.169,s),p(2.169,s),roof-.043,.286,.078);
    line(m.lamp,p(-2.051,s),p(2.051,s),roof-.09,.196,.036);
    line(m.slate,p(-2.566,s),p(2.566,s),B2+.002,.012,.004);
  }
  const back=(s:number)=>span(p(1,s),p(-1,s));
  if(toMall) {
    lobbyFrame(k,back(length),B2,5.824,h,true);
    suspended(k,back(length-7.33),B2+2.744,roof,'国金中心','Shanghai IFC','LG2');
    suspended(k,span(p(-1,7.8),p(1,7.8)),B2+2.744,roof,'上海中心','Shanghai Tower','B2');
  } else {
    suspended(k,back(length-8.373),B2+2.744,roof,'上海中心','Shanghai Tower','B2');
  }
}

function eastPassage(k:AvenueKit) {
  const {g,m,skin,slab,line,edge,beam}=k;
  const a=world(111,1799.5),b=world(111,1805.5);
  const front=world(131.837,1799.5),back=world(132.004,1805.5);
  const low=B1+3.747, high=JIN+3.354;
  const q=(x:number,z:number)=>world(x,1802.5+z);
  const pre=[...eastPort,b,a];
  const lower=[a,b,q(120.33,3),q(120.33,-3)];
  const upper=[q(124.41,-3),q(124.41,3),back,front];
  slab(m.pearl,pre,B1);
  slab(m.pearl,lower,B1);
  slab(m.pearl,upper,JIN);
  skin(m.plaster,pre,low,true);
  skin(m.plaster,[a,b,q(116.77,3),q(116.77,-3)],low,true);
  edge(m.tile,eastPort[0],eastPort[1],low,B1+4.66,.123);
  edge(m.plaster,q(116.77,-3),q(116.77,3),low,high,.141);
  skin(m.canopy,[q(116.77,-3),q(116.77,3),back,front],high,true);
  // Approach view matches the B1 sign in the 2016 and 2018 reports.
  const inward=(x:number)=>localFace(...q(x,0),Math.PI/2);
  suspended(k,inward(113.86),B1+2.844,low,'金茂大厦','Jin Mao Tower','B1');
  for(let i=0;i<2;i++) {
    const s=i?1:-1, origin=eastPort[i],p=i?b:a;
    edge(m.plaster,origin,p,B1,low,.195);
    edge(m.tile,p,q(116.77,3*s),B1,low,.195);
    edge(m.nacre,q(116.77,s*3),i?back:front,B1,high,.196);
    line(m.graphite,origin,p,B1+.08,.268,.16);
    line(m.graphite,p,q(120.33,s*3),B1+.08,.266,.16);
    line(m.mauve,q(111.01,2.691*s),q(116.77,2.691*s),low-.106,.226,.027);
    for(const j of [117.04,118.18,119.32,120.46,121.6,122.74,123.88,125.02,126.16,127.3,128.44,129.58,130.72]){
      const sill=j<120.33?B1:j>124.41?JIN:B1+(JIN-B1)*(j-120.33)/4.08;
      const t=q(j,s*2.898);
      beam(m.nickel,at(t,sill),at(t,high),.017);
    }
    const face=span(q(118.853+s,2.87*s),q(118.853-s,2.87*s));
    panel(g,face,[2.344,1.93,.098],[0,B1+1.92,-.052],m.graphite);
    panel(g,face,[2.266,1.848,.023],[0,B1+1.92,.004],m.mauve);
    for(let j=0;j<6;j++) panel(g,face,[.315,1.384-.073*j,.032],[-.904+.366*j,B1+1.89,.024],j%2?m.carpet:m.nacre);
    const sideZ=2.901*s;
    beam(m.mirror,at(q(119.862,sideZ),B1+.89),at(q(120.33,sideZ),B1+.89),.038,.038,true);
    beam(m.mirror,at(q(120.33,sideZ),B1+.89),at(q(124.41,sideZ),JIN+.89),.038,.038,true);
    beam(m.mirror,at(q(124.41,sideZ),JIN+.89),at(q(124.99,sideZ),JIN+.89),.038,.038,true);
    // Step up to the narrower upper landing; there is no walkable gap
    // between the stair cheeks and the enclosing walls.
    const outer=i?2.692:-2.529, halfGap=i?.436:.728;
    edge(m.tile,q(120.33,outer),q(124.41,outer),B1,high,halfGap);
    edge(m.graphite,q(124.41,2.89*s),i?back:front,JIN,JIN+.161,.064);
  }
  for(const x of [106.36,109.6,112.96,115.94]) {
    const mid=x<111?(111-x)*.284:0;
    line(m.lamp,q(x,mid-2.29),q(x,mid+2.29),low-.037,.177,.063);
  }
  for(let j=0;j<11;j++) {
    const x=117.465+j*1.321;
    line(m.plaster,q(x-.004,-1.06),q(x-.004,1.06),high-.111,1.31,.209);
    for(const side of [-1,1]) line(m.lamp,q(x,side*1.283),q(x,side*2.626),high-.131,.162,.065);
    beam(m.lamp,at(q(x,0),high-.247),at(q(x,0),high-.215),.136,.136,true);
  }
  const up=(z:number)=>localFace(...q(120.33,z),-Math.PI/2);
  stair(k,up(-1.344),B1,JIN,12,4.08,1.471,true);
  stair(k,up(.967),B1,JIN,12,4.08,2.953,false);
  // End cheeks are solid returns to the neighbouring tiled walls.
  for(const [a,b] of [[-2.902,-2.076],[-.611,-.504],[2.442,2.904]] as [number,number][]) {
    edge(m.slate,q(120.33,(a+b)/2),q(124.41,(a+b)/2),B1,JIN+.046,b-a);
  }
}

export function tradePassages(k:AvenueKit) {
  tunnel(k,westFrame,60,true);
  tunnel(k,southFrame,southLength,false);
  eastPassage(k);
}

