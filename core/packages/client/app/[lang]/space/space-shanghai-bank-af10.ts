import { block, front, length, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';

// The last parallel slab south of Nos. 65–68, Jiyang No. 3 West.
// https://www.openstreetmap.org/way/862247353
// https://www.openstreetmap.org/way/1431116176
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214329/439057
// Estate photos 2, 3 and 8 show an off-centre line of end windows,
// apricot walls over grey render, staggered laundry poles and loggias.
// https://m.fang.com/xiaoqu/photo/sh/1210756796.html
// https://www.taiwu.com/zufang/TWZ2026112100089-1.html
// Borrow the 2.8 m pitch from the section at No. 35 on the same lane.
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/44/351356.html
const way = 862247353;
const rise = 2.8, grade = .16, eave = grade+6*rise;
const signs = [-1,1] as const;

function palette({g,finish}: ReturnType<typeof block>) {
  return {
    wall: new Members(g,exteriorFinish(finish('Pale yellow stucco',0xe1c79a,.014,.83,.028),'dash')),
    base: new Members(g,finish('Cement grey base',0xa9aca4,.022,.81,.016)),
    cream: new Members(g,finish('Limewashed copings',0xefe8d6,.037,.74,.053)),
    red: new Members(g,exteriorFinish(finish('Fired clay tiles',0x994333,.033,.74,.021),'tile')),
    sash: new Members(g,finish('Aluminium frames',0xb9c1bd,.49,.38,.036)),
    iron: new Members(g,finish('Dark painted steel',0x343937,.32,.53,.012)),
    glass: new Members(g,curtain(finish('Sunroom glass',0x384f5a,.23,.29,.014),'apartment')),
    light: new Members(g,curtain(finish('Occupied flats',0xb88b56,.18,.37,.72),'apartment')),
    blue: new Members(g,finish('Pale blue curtains',0x7d9eaa,.12,.59,.216)),
  };
}
type Facade = ReturnType<typeof palette>;

function panel(m: Members, f: Face, x: number, y: number, d: number, w: number, h: number,
  u=0, v=0, panes=1) {
  const l=x-w/2, r=x+w/2;
  m.quad(f(r,y,d),f(r,y+h,d),f(l,y+h,d),f(l,y,d),u+panes,v,u,v+1);
}

function casement(m: Facade, f: Face, x: number, y: number, d: number, w: number, h: number,
  id: number, level: number, panes: number) {
  const seed=(id*13+level*17+level*level*3+id*level)%31;
  const glazing=seed<6 ? m.light : seed===11 || seed===16 ? m.blue : m.glass;
  const frame=(id+level)%5===0 ? m.iron : m.sash;
  panel(m.iron,f,x,y-.043,d,w+.117,h+.091);
  panel(glazing,f,x,y,d+.019,w,h,id*5,level,panes);
  for(let j=1;j<panes;j++) panel(frame,f,x+(j/panes-.5)*w,y,d+.042,.055,h);
  panel(frame,f,x,y+h-.32,d+.045,w,.043);
  panel(m.cream,f,x,y-.106,d+.054,w+.159,.084);
}

// Thin steel racks are fixed to the slab above and extend past the glass.
function laundry(m: Facade, f: Face, x: number, y: number, d: number, w: number) {
  for (const s of signs) {
    const u=x+s*w/2;
    m.iron.strut(f(u,y,d),f(u,y+.19,d+1.045),.039);
  }
  for(const t of [.53,.97]) m.sash.strut(f(x-w*.56,y+t*.18,d+t),f(x+w*.56,y+t*.18,d+t),.037);
}

function condenser(m: Facade, f: Face, x: number, y: number, d: number) {
  solid(m.sash,f,[x,y+.236,d+.182],[.79,.47,.409]);
  panel(m.iron,f,x-.058,y+.06,d+.399,.526,.359);
  for(let k=0;k<3;k++) panel(m.sash,f,x-.058,y+.14+k*.09,d+.408,.534,.018);
}

// Some households retain open balconies. Each has its own slab edge,
// parapet and deep return to a separate set of interior sliding doors.
function balcony(m: Facade, f: Face, x: number, w: number, id: number) {
  const d=id%3===0?-.21:.018;
  for(const s of signs) {
    const u=x+s*(w/2-.058);
    solid(m.cream,f,[u,grade+3*rise,(d-1.27)/2],[.115,6*rise,1.27+d]);
  }
  for(let k=0;k<6;k++) {
    const y=grade+k*rise;
    const finish=k<2?m.base:m.wall;
    const open=(id*5+k*4)%13<2 && k>0;
    solid(finish,f,[x,y+.396,d-.075],[w,.79,.148]);
    solid(m.cream,f,[x,y+.81,d-.068],[w+.061,.104,.26]);
    solid(m.cream,f,[x,y+rise-.072,(d-1.21)/2],[w+.012,.148,1.36+d]);
    casement(m,f,x,y+.875,open?-1.156:d-.086,w-.242,1.728,id,k,4);
    if(open) {
      m.iron.strut(f(x-w/2,y+1.02,d),f(x+w/2,y+1.02,d),.043);
      for (const s of signs) panel(m.sash,f,x+s*.68,y+.858,d,.041,.178);
    }
    if ((k*3+id)%11===0) {
      solid(m.iron,f,[x,y+2.633,d+.292],[w-.034,.063,.752]);
    }
    if ((id*7+k*3)%9<2) laundry(m,f,x,y+2.64,d-.075,w-.35);
    if ((k+id*3)%7===1) condenser(m,f,x+.78,y+.133,d);
  }
}

// The colour break is a change of render, with no horizontal faces
// where the finishes meet. Both the main block and stairs share this skin.
function renderedBlock(m: Facade, f: Face, x: number, z: number, width: number, depth: number) {
  const l=x-width/2, r=x+width/2, back=z-depth/2, out=z+depth/2;
  const ring=(y: number)=>[f(l,y,back),f(r,y,back),f(r,y,out),f(l,y,out)];
  const foot=ring(grade), change=ring(grade+2*rise), top=ring(eave);
  m.base.quad(foot[0],foot[1],foot[2],foot[3]);
  m.wall.quad(top[0],top[3],top[2],top[1]);
  for (let i=0;i<4;i++) {
    const j=(i+1)%4, span=i%2?depth:width;
    m.base.quad(foot[i],change[i],change[j],foot[j],0,0,span,2*rise);
    m.wall.quad(change[i],top[i],top[j],change[j],0,0,span,4*rise);
  }
}

function stairs(m: Facade, f: Face, x: number, id: number) {
  renderedBlock(m,f,x,.086,2.68,.221);
  solid(m.iron,f,[x,grade+1.098,.236],[1.912,2.196,.121]);
  for (const s of signs) {
    panel(m.glass,f,x+s*.439,grade+.37,.309,.78,1.577,id+s,0);
    solid(m.sash,f,[x+s*.099,grade+1.13,.341],[.052,.42,.066]);
    for (let k=0;k<6;k++) {
      const y=grade+k*rise;
      casement(m,f,x+s*3.05,y+.98,.018,1.8,1.403,id+s,k,2);
      casement(m,f,x+s*5.87,y+1.22,.018,1.062,1.167,id+s*2,k,2);
      if ((k+id+2*s)%4===0) condenser(m,f,x+s*3.52,y+.253,.01);
    }
  }
  for(let k=0;k<5;k++) casement(m,f,x,grade+2.975+k*rise,.218,1.29,1.872,id+3,k,2);
  for(let k=0;k<3;k++) solid(m.base,f,[x,-.319+.174*k,.903-.159*k],[2.542,.194,1.754-.32*k]);
  solid(m.cream,f,[x,grade+2.361,.801],[2.833,.156,1.531]);
  solid(m.iron,f,[x,grade+2.464,.853],[2.882,.075,1.633]);
  solid(m.light,f,[x,grade+2.278,.989],[.711,.062,.223]);
}

function endWall(m: Facade, f: Face, s: number, depth: number) {
  const u=s*(depth/2-1.68);
  for(let k=0;k<6;k++) {
    const y=grade+k*rise;
    casement(m,f,u,y+.71,.021,1.014,1.783,84+s,k,2);
    panel(m.iron,f,0,y+.071,.018,depth,.025);
    if(k<2) {
      for(let j=-3;j<=3;j++) m.sash.strut(f(u+.163*j,y+.61,.197),f(u+.163*j,y+2.54,.197),.034);
      solid(m.iron,f,[u,y+2.576,.167],[1.39,.081,.415]);
    }
    solid(m.cream,f,[u,y+.61,.071],[1.203,.083,.25]);
    if(k===1 || k===4) laundry(m,f,u,y+.68,.046,1.25);
    else condenser(m,f,u+(k===2?-s*.72:0),y+.182,.037);
  }
  // A bundle of utility conduits turns below the first line of grilles.
  const lineY=grade+rise-.11;
  for (const off of [0,.106]) {
    m.iron.chain([f(-depth/2,lineY+off,.049),f(u-s*.71,lineY+off,.049),
      f(u-s*.84,lineY+off-.18,.049),f(u-s*.84,.19,.049)],.042);
  }
  m.sash.strut(f(u-s*.69,.32,.067),f(u-s*.69,eave,.067),.058);
  for(const sign of signs) {
    const line=sign*(depth/2-.397);
    m.cream.chain([f(line,grade,.287),f(line,.49,.093),f(line,eave,.093)],.121,6);
  }
}

function roof(m: Facade, f: Face, width: number, depth: number) {
  const end=width/2+.254, mid=-depth/2, span=depth/2+.307, low=eave+.205, high=low+2.21;
  solid(m.cream,f,[0,eave+.069,mid],[width+.51,.27,depth+.616]);
  m.red.strut(f(-end,high,mid),f(end,high,mid),.191,6);
  for(const s of signs) {
    const side: Face=(u,y,d=0)=>f(s*u,y,mid+s*d);
    m.red.quad(side(end,low,span),side(end,high),side(-end,high),side(-end,low,span));
    m.iron.strut(side(-end,low,span),side(end,low,span),.094);
    m.cream.triangle(side(width/2,low,-span),side(width/2,high),side(width/2,low,span));
    m.cream.chain([side(end,low,-span),side(end,high),side(end,low,span)],.139);
  }
  for (let i=0;i<4;i++) {
    const x=(i-1.5)*width/4;
    const left=f(x-1.052,low,.145),right=f(x+1.052,low,.145), apex=f(x,low+.98,.145);
    const valley=f(x,low+.98,-2.532);
    m.cream.triangle(left,right,apex);
    m.red.triangle(left,apex,valley);
    m.red.triangle(apex,right,valley);
    m.cream.chain([left,apex,right],.126);
    panel(m.iron,f,x,low+.192,.157,.41,.352);
    const back=-depth+2.1;
    solid(m.base,f,[x-.59,low+.809,back],[.443,1.066,.523]);
    solid(m.iron,f,[x-.59,low+1.38,back],[.556,.098,.625]);
  }
}

export const bankAF10: ShanghaiSite = {
  key:'bankAF10', ways:[way],
  build(lots,material) {
    const site=block('Jiyang No. 3 West, Lane 550 southern row',[-2101,9322],lots,material);
    const [sw,nw,ne,se]=site.outline(way), south=front(se,sw);
    const width=length(sw,se), depth=(length(nw,sw)+length(ne,se))/2;
    const north: Face=(u,h,d=0)=>south(-u,h,-depth-d);
    const m=palette(site), core=-(depth+1.22)/2;
    solid(m.base,south,[0,-.122,-depth/2],[width+.39,.566,depth+.524]);
    renderedBlock(m,south,0,core,width,depth-1.22);
    for (const s of signs) {
      const side: Face=(u,y,d=0)=>south(s*(width/2+d),y,core-s*u);
      endWall(m,side,s,depth-1.22);
    }
    for(let i=0;i<4;i++) {
      const x=(i-1.5)*width/4, flip=i%2===0?1:-1;
      stairs(m,north,-x,52+7*i);
      for(const [j,u] of [-5.61,-2.457,3.285].entries()) {
        balcony(m,south,x+flip*u,3.113,1+5*i+j);
      }
      for(const [j,u] of [.415,6.048].entries()) {
        const centre=x+flip*u;
        for(let k=0;k<6;k++) {
          const y=grade+k*rise;
          casement(m,south,centre,y+.764,-1.192,1.823,1.655,4+5*i+j,k,3);
          if ((i*3+j+k)%4===0) condenser(m,south,centre+flip*.52,y+.165,-1.195);
        }
      }
      m.cream.strut(south(x+flip*1.63,.1,-1.186),south(x+flip*1.63,eave,-1.186),.116,6);
    }
    roof(m,south,width,depth);
    for (const batch of Object.values(m)) batch.flush();
    return site.group();
  },
};
