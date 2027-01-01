import { haiboAxis } from './space-shanghai-banks31-nanmatou-dongsan-plan';
import { dongsanWindows } from './space-shanghai-banks31-nanmatou-dongsan-windows';
import { rect, riverLot, type RiverLot } from './space-shanghai-banks31-nanmatou-kit';
import {
  lane15Balcony, lane15Eaves, lane15Entries, lane15Key, lane15Ridge, lane15Rows, lane15Wall, type Lane15Span,
} from './space-shanghai-banks31-nanmatou-lane15-plan';
import { plinthBottom, siteAxis } from './space-shanghai-banks31-nanmatou-plan';
import { xisanWays } from './space-shanghai-banks31-nanmatou-xisan-plan';
import type { Face, Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

const h=lane15Eaves, rise=(h-.241)/6;

function roof(k:RiverLot,tiles:Members,part:Lane15Span) {
  const {x0,x1,z0,z1,index}=part;
  const {m,frame,box}=k;
  const mid=(z0+z1)/2;
  const left=x0-(index===1||index===5?0:.283),right=x1+(index===0||index===4?0:.283);
  const back=z0-.332,front=z1+.441;
  const a=frame(left,h,back),b=frame(right,h,back),c=frame(right,h,front),d=frame(left,h,front);
  const p=frame(left,lane15Ridge,mid),q=frame(right,lane15Ridge,mid);
  tiles.quad(a,p,q,b);
  tiles.quad(c,q,p,d);
  m.fascia.triangle(d,p,a);
  m.fascia.triangle(b,q,c);
  for (const [u,v] of [[a,p],[b,q],[p,d],[q,c],[a,b],[c,d]]) m.trim.strut(u,v,.124);
  m.trim.strut(p,q,.175);
  // The blue-grey pitched roofs are much lighter than those at no. 35.
  const n=Math.round((right-left)/.893);
  for (let j=1;j<n;j++) {
    const x=left+(right-left)*j/n;
    m.trim.strut(frame(x,h,back),frame(x,lane15Ridge,mid),.031);
    m.trim.strut(frame(x,h,front),frame(x,lane15Ridge,mid),.031);
  }
  for (const {x,step} of lane15Entries(part)) {
    const u=x+.27*step;
    box(m.stone,u,mid-1.264,h+1.425,.568,.973,1.153);
    box(m.fascia,u,mid-1.264,h+2.056,.846,1.124,.117);
    box(m.trim,x,mid+3.479,h+.736,1.941,1.275,.211);
    box(m.skin,x,mid+3.479,h+.881,1.731,1.054,.119);
  }
}

// Shallow pitched green sheet awnings are held by a pair of diagonal
// brackets. Shorter versions shelter utility windows on the shady side.
function hood(k:RiverLot,f: Face,x:number,y:number,span:number,d=.756) {
  const {m}=k,l=x-span/2,r=x+span/2;
  m.accent.quad(f(l,y,.043),f(l,y-.157,d),f(r,y-.157,d),f(r,y,.043));
  m.accent.quad(f(l,y-.074,.043),f(r,y-.074,.043),f(r,y-.231,d),f(l,y-.231,d));
  sheet(m.accent,f,y-.231,y-.157,l,r,d);
  for (const s of [x-span*.423,x+span*.423]) m.trim.strut(f(s,y-.566,.05),f(s,y-.182,d-.053),.039);
}

function entrance(k:RiverLot,face:Face,x:number) {
  const {m}=k;
  sheet(m.shade,face,.119,2.613,x-1.142,x+1.142,.074);
  for (const s of [-1,1]) {
    const u=x+s*1.127;
    m.accent.strut(face(u,.112,.186),face(u,2.62,.186),.11);
    m.trim.strut(face(u+s*.331,.111,.127),face(u+s*.331,h-.102,.127),.111);
  }
  for (let j=-7;j<=7;j++) {
    const u=x+j*.152;
    sheet(m.accent,face,.154,2.547,u-.027,u+.027,.164);
  }
  for (const y of [.371,1.122,1.296,2.309])
    sheet(m.accent,face,y-.031,y+.031,x-1.071,x+1.071,.18);
  sheet(m.stone,face,1.297,1.684,x+.773,x+.994,.195);
  hood(k,face,x,2.797,2.893,1.162);
  m.glow.strut(face(x-.446,2.579,.588),face(x+.446,2.579,.588),.066);
}

function windows(k:RiverLot,glass:Members,part:Lane15Span) {
  const {m,face}=k,{x0,x1,z0,z1,index}=part;
  const {ac,sash,box}=dongsanWindows(k,m.fascia);
  const north=face(x0,z0,x1,z0),south=face(x1,z1,x0,z1),cx=(x0+x1)/2;
  for (const {x,step,bays,span,id} of lane15Entries(part)) {
    const center=cx-x;
    entrance(k,north,center);
    for (let j=0;j<6;j++) {
      const y=.213+j*rise;
      if (j) {
        sheet(m.shade,north,y-.442,y+1.648,center-.601,center+.601,.101);
        sheet(glass,north,y-.383,y+1.579,center-.51,center+.51,.146,0,j,1,j+1);
        sheet(m.fascia,north,y+.76,y+.851,center-.527,center+.527,.17);
      }
      for (const s of [-1,1]) {
        const side=center+s*step*.223,far=center+s*step*.391;
        sash(north,side,y+.947,1.425,.041,j,j===0||((id+j+s)%6===2));
        sash(north,far,y+1.106,.924,.054,j,!j);
        if ((j+id+s)%4===0) hood(k,north,side,y+2.631,1.775,.537);
        if ((j+id+2*s)%5===2) ac(north,far-s*.951,y+.562);
        const u=x-cx+s*step*.371,sw=Math.min(step*.193,2.481);
        sash(south,u,y+.902,sw,.066,j,!j);
        if ((j+id+s)%4===1) hood(k,south,u,y+2.692,sw+.249);
        if ((j+id+s)%3===0) ac(south,u+s*.514,y+.493);
      }
      for (const [n,b] of bays.entries()) {
        const u=b-cx,v=lane15Balcony;
        const l=u-span/2,r=u+span/2;
        sheet(m.shade,south,y+.736,y+2.734,l+.052,r-.052,v+.036);
        sheet(glass,south,y+.827,y+2.654,l+.118,r-.118,v+.079,n*3,j,n*3+3,j+1);
        for (const s of [-1,1]) {
          const a=u+s*span*.157;
          sheet(m.fascia,south,y+.79,y+2.686,a-.033,a+.033,v+.125);
        }
        box(south,m.fascia,u,y+.753,v+.038,span+.119,.119,.319);
        if (j<2 || (id+j+n)%3===1) {
          sheet(m.trim,south,y+.81,y+.884,l,r,v+.247);
          sheet(m.trim,south,y+1.49,y+1.551,l,r,v+.247);
          for (let q=0;q<=10;q++) {
            const a=l+q*span/10;
            sheet(m.trim,south,y+.836,y+1.538,a-.017,a+.017,v+.237);
          }
        }
        if (j && (j+id+n)%2===0) {
          for (const a of [l+.267,r-.267]) {
            m.trim.strut(south(a,y+.316,v),south(a,y+1.341,v+1.166),.048);
            m.trim.strut(south(a,y+1.423,v),south(a,y+1.341,v+1.166),.041);
          }
          m.trim.strut(south(l+.076,y+1.363,v+1.152),south(r-.076,y+1.363,v+1.152),.041);
        }
      }
    }
  }
  const w=x1-x0;
  for (const j of [0,1]) {
    const cable=Array.from({length:21},(_,i)=>{
      const t=i/20;
      return north((t-.5)*w,3.862-.134*j-.417*Math.abs(Math.sin(3*Math.PI*t)),.466);
    });
    m.shade.chain(cable,.034);
    for (const s of [-1,1]) m.shade.strut(north(w*s/2,3.862-.133*j,.466),north(w*s/2,3.862-.133*j,.02),.052);
  }
  const endWindows=(f:Face)=>{
    const x=(z1-z0)*.281;
    for (let j=0;j<6;j++) {
      const y=.191+j*rise;
      sash(f,x,y+.89,1.23,.041,j,!j);
      if (j) hood(k,f,x,y+2.604,1.532,.619);
      if ((j+index)%3===2) ac(f,x-1.33,y+.837);
      for (const q of [0,1]) {
        const u=(q-.5)*.627-x;
        sheet(m.grille,f,y+2.551,y+2.734,u-.185,u+.185,.124);
      }
    }
    m.trim.strut(f(-x*1.412,.231,.134),f(-x*1.412,h,.134),.107);
  };
  if (index!==1 && index!==5) endWindows(face(x0,z1,x0,z0));
  if (index!==0 && index!==4) endWindows(face(x1,z0,x1,z1));
}

export const lane15Site: ShanghaiSite={
  key:lane15Key,ways:[],requires:xisanWays,
  build(lots,material) {
    const at=siteAxis(haiboAxis), anchor=at(22,-50),perimeter=rect(0,0,53,57).map(a=>at(...a));
    const k=riverLot('Lane 15 Dongsan Street',lots,material,{anchor,perimeter},0,0x66777d,0xe5e0d7,0x356d5f);
    const {g,m,slab,band,finish}=k;
    const tiles=new Members(g,finish('Grey-blue pitched roof',0x617a8a,.121,.515,.057));
    const plaster=new Members(g,finish('Shell render',0xdbcfc7,.014,.863,.05));
    const glass=new Members(g,curtain(finish('Window glass',0x818787,.333,.208,.026),'apartment'));
    for (const row of lane15Rows) {
      const footprint=lane15Wall(row);
      const main:Plan=[];
      for (const {x0,x1,z0} of row) main.push([x0,z0],[x1,z0]);
      for (const {x0,x1,z1} of row.slice().reverse()) main.push([x1,z1],[x0,z1]);
      slab(m.stone,footprint,plinthBottom,.739);
      slab(plaster,footprint,.726,rise+.236);
      slab(m.fascia,footprint,rise+.211,h);
      band(m.stone,footprint,.597,.163,.086);
      band(m.trim,footprint,rise+.233,.151,.096);
      band(m.fascia,main,h-.159,.163,.313);
      for (const part of row) {
        roof(k,tiles,part);
        windows(k,glass,part);
      }
    }
    tiles.flush();
    plaster.flush();
    glass.flush();
    return k.group();
  },
};
