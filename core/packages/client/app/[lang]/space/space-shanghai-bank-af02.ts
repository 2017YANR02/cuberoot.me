import { block, length, localFace, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';

// Jiyang No. 3 West, OSM 1431116176. The estate map puts the four
// staircases numbered 78 to 81 in this row, south of the sports field.
// https://m.fang.com/xiaoqu/strategy/sh/1210756796.html
// https://m.fang.com/xiaoqu/photo/sh/1210756796.html
// https://m.99hdf.com/ershoufang/sh-7526520890704527401.html
// Long gable roof, seven light frames on the north slope:
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214329/439056
// The six-storey section uses the nearby Jiyang No. 2 survey as a guide.
// Balcony enclosures, rainwater pipes and occupied windows are estimated.
const way = 862247351;
const ground = .39, pitch = 2.8, cornice = ground + 6*pitch;
const signs = [-1,1] as const;

function finishes(site: ReturnType<typeof block>) {
  const {g,finish}=site;
  return {
    wall: new Members(g,exteriorFinish(finish('Wheat render',0xe4cba2,.044,.762,.037),'dash')),
    base: new Members(g,finish('Grey lower storeys',0xa6a79e,.057,.806,.026)),
    white: new Members(g,finish('Aluminium sash and coping',0xe0e0d5,.212,.498,.056)),
    metal: new Members(g,finish('Galvanised brackets',0x666a6b,.326,.47,.031)),
    tile: new Members(g,exteriorFinish(finish('Aged terracotta tile',0x984d3b,.029,.71,.025),'tile')),
    dark: new Members(g,finish('Window rebates',0x39393a,.097,.703,.016)),
    glazed: new Members(g,curtain(finish('Sliding panes',0x50616a,.21,.265,.005),'apartment')),
    lit: new Members(g,finish('Honey blinds',0xc5a67f,.057,.451,.913)),
    cool: new Members(g,finish('Pale blue blinds',0x93adb9,.091,.424,.637)),
  };
}
type Skins = ReturnType<typeof finishes>;

function sheet(mat: Members, f:Face, x:number, y:number, w:number, h:number, z:number) {
  mat.quad(f(x+w/2,y,z),f(x+w/2,y+h,z),f(x-w/2,y+h,z),f(x-w/2,y,z));
}

// Projecting jambs and soffits surround a recessed bank of sliding sashes.
function windowBay(m:Skins, f:Face, x:number, y:number, z:number, w:number, h:number,
  count:number, id:number, floor:number) {
  const t=y+h, l=x-w/2, r=x+w/2, rim=z+.149;
  const shade=(id*37+13*floor+Math.floor(id/3)*7)%29;
  const pane=shade<5 ? m.lit : shade<7 ? m.cool : m.glazed;
  const u=(id%97)*4;
  pane.quad(f(r,y,z),f(r,t,z),f(l,t,z),f(l,y,z),u,floor,u+count,floor+1);
  m.dark.quad(f(l,t,rim),f(l,t,-.006),f(r,t,-.006),f(r,t,rim));
  m.white.quad(f(l,y,-.006),f(l,y,rim),f(r,y,rim),f(r,y,-.006));
  m.metal.quad(f(l,y,-.006),f(l,t,-.006),f(l,t,rim),f(l,y,rim));
  m.metal.quad(f(r,y,rim),f(r,t,rim),f(r,t,-.006),f(r,y,-.006));
  sheet(m.white,f,x,y-.063,w+.171,.064,rim);
  sheet(m.white,f,x,t,w+.171,.072,rim);
  for (let i=0;i<=count;i++) {
    const outer=i===0 || i===count;
    sheet(m.white,f,l+i*w/count,y,outer ? .086 : .055,h,outer ? rim : z+.029);
  }
  if (count>2) sheet(m.white,f,x,t-.368,w,.055,z+.018);
}

function outdoorUnit(m:Skins,f:Face,x:number,y:number,z:number) {
  solid(m.white,f,[x,y,z+.244],[.826,.523,.49]);
  solid(m.metal,f,[x,y-.296,z+.208],[.921,.073,.637]);
  sheet(m.dark,f,x-.067,y-.181,.431,.362,z+.494);
  for(let j=-1;j<=1;j++) sheet(m.base,f,x-.067,y+j*.087,.427,.028,z+.509);
}

function gallery(m:Skins, f:Face, x:number, y:number, id:number, level:number) {
  const open=(id+level*3)%9===2 && level>0;
  const wall=level<2 ? m.base : m.wall;
  const w=3.618, z=1.353;
  solid(m.white,f,[x,y-.037,.663],[w+.094,.161,1.463]);
  solid(wall,f,[x,y+.459,.674],[w,.878,1.361]);
  sheet(m.white,f,x,y+.853,w+.08,.103,z+.044);
  m.white.quad(f(x-w/2,y+.956,z-.183),f(x-w/2,y+.956,z+.044),
    f(x+w/2,y+.956,z+.044),f(x+w/2,y+.956,z-.183));
  windowBay(m,f,x,y+.965,open ? .068 : z-.128,w-.245,1.645,4,id,level);
  for(const s of signs) {
    const a=x+w*s/2;
    const rear=s<0 ? z : 0, front=s<0 ? 0 : z;
    m.glazed.quad(f(a,y+.876,rear),f(a,y+2.7,rear),f(a,y+2.7,front),f(a,y+.876,front),
      id+s,level,id+s+1,level+1);
    sheet(m.white,f,a-s*.071,y+.889,.167,1.805,z+.012);
  }
  if(open) {
    for(let j=0;j<5;j++) m.metal.strut(f(x+(j-2)*.83,y+.908,z),f(x+(j-2)*.83,y+1.156,z),.037);
    m.metal.strut(f(x-w/2,y+1.153,z),f(x+w/2,y+1.153,z),.057);
  }
  if((id+level*3)%5===0) {
    const left=x-1.365,right=x+1.365,h=y+2.245;
    for (const u of [left,right]) m.metal.strut(f(u,h,open ? .052 : z-.142),f(u,h,z+.839),.045);
    for (const d of [.409,.817]) m.white.strut(f(left,h,z+d),f(right,h,z+d),.031);
  }
}

function entrance(m:Skins,f:Face,x:number,index:number) {
  const step:Face=(u,y,z=0)=>f(x+u,y,z+.598);
  solid(m.wall,f,[x,cornice/2,.27],[2.34,cornice,.656]);
  solid(m.base,step,[0,2.356,-.017],[2.377,4.72,.086]);
  for(let floor=0;floor<5;floor++) {
    windowBay(m,step,0,ground+2.691+floor*pitch,.053,1.109,1.809,2,53+index,floor);
  }
  solid(m.base,step,[0,.146,.53],[2.699,.299,1.301]);
  solid(m.base,step,[0,.062,1.424],[2.719,.171,.558]);
  solid(m.white,step,[0,2.691,.651],[3.046,.183,1.509]);
  solid(m.dark,step,[0,1.408,.103],[1.834,2.381,.179]);
  solid(m.lit,step,[0,2.569,.737],[1.216,.083,.108]);
  for (const s of signs) {
    solid(m.metal,step,[s*.411,1.396,.21],[.797,2.228,.079]);
    sheet(m.glazed,step,s*.411,.875,.634,1.333,.26);
    solid(m.white,step,[s*.082,1.34,.283],[.039,.527,.091]);
  }
}

function roof(m:Skins,f:Face,x:number,z:number) {
  const edge=cornice+.141, ridge=ground+19.47;
  solid(m.white,f,[0,cornice+.035,0],[2*x,.212,2*z]);
  for(const s of signs) {
    const l=f(-x*s,edge,s*z),r=f(x*s,edge,s*z);
    m.tile.quad(l,r,f(x*s,ridge),f(-x*s,ridge));
    m.white.triangle(f(x*s,edge,s*z),f(x*s,edge,-s*z),f(x*s,ridge));
    m.metal.strut(l,r,.124,5);
    for (const j of signs) m.tile.strut(f(x*s,edge,j*z),f(x*s,ridge),.119,5);
  }
  m.tile.strut(f(-x,ridge),f(x,ridge),.201,7);
  // The narrow roof frames follow the pitch just north of the ridge.
  for(let i=-3;i<=3;i++) {
    const u=i*x*.235;
    const point=(dx:number,d:number,h:number)=>f(u+dx,ridge-d*(ridge-edge)/z+h,-d);
    const a=point(-.801,.04,.136),b=point(.801,.04,.136);
    const c=point(.801,2.862,.136),d=point(-.801,2.862,.136);
    m.metal.quad(a,b,c,d);
    for(const [p,q] of [[a,b],[b,c],[c,d],[d,a]]) m.white.strut(p,q,.127);
    for(const j of [-1,0,1]) m.dark.strut(point(.417*j,0,.15),point(.417*j,2.879,.15),.066);
    for(const v of [.387,2.496]) m.metal.strut(point(-.78,v,.05),point(.78,v,.05),.178);
  }
}

export const bankAF02: ShanghaiSite = {
  key:'bankAF02',ways:[way],
  build(lots,material) {
    const site=block('Jiyang No. 3 West middle row',[-2176.85,9307.45],lots,material);
    site.g.group.position.y=-1;
    const [sw,nw,ne,se]=site.outline(way);
    const x=(length(nw,ne)+length(sw,se))/4-.394;
    const z=(length(nw,sw)+length(ne,se))/4-1.59;
    const axes=localFace(0,0,Math.atan2(ne[1]-nw[1]+se[1]-sw[1],ne[0]-nw[0]+se[0]-sw[0]));
    const south:Face=(u,y,d=0)=>axes(u,y,z+d);
    const north:Face=(u,y,d=0)=>axes(-u,y,-z-d);
    const m=finishes(site);
    solid(m.base,axes,[0,.018,-.421],[2*x+1.076,.124,2*z+4.11]);
    solid(m.base,axes,[0,2.341,0],[2*x+.012,4.75,2*z+.012]);
    solid(m.wall,axes,[0,(cornice+4.716)/2,0],[2*x,cornice-4.716,2*z]);
    for (let i=0;i<4;i++) {
      const mid=(i-1.5)*x/2;
      entrance(m,north,-mid,i);
      for (const s of signs) {
        const id=i*2+(s>0?1:0), bay=mid+s*3.996;
        solid(m.base,south,[bay,.18,.641],[3.581,.348,1.401]);
        for (let floor=0;floor<6;floor++) {
          const y=ground+pitch*floor;
          gallery(m,south,bay,y,id+11,floor);
          windowBay(m,south,mid+s*1.302,y+.803,.059,1.589,1.61,2,id+39,floor);
          windowBay(m,north,-mid+s*2.601,y+.987,.054,1.608,1.457,2,id+61,floor);
          windowBay(m,north,-mid+s*5.193,y+1.153,.054,1.159,1.273,2,id+77,floor);
          if ((id+3*floor)%5===1) outdoorUnit(m,south,bay+s*1.457,y+.421,1.36);
        }
      }
    }
    for (const s of signs) {
      const end:Face=(u,y,d=0)=>axes(s*(x+d),y,-s*u);
      const win=s*(z-2.224);
      for(let j=0;j<6;j++) {
        const y=ground+j*pitch;
        windowBay(m,end,win,y+.847,.066,1.122,1.548,2,110+s,j);
        if(j>0) sheet(m.metal,end,0,y,2*z,.044,.018);
        if(j===2||j===3||j===5) outdoorUnit(m,end,win,y+.462,.078);
      }
      for (const j of signs) m.white.strut(end(j*(z-.51),.069,.052),end(j*(z-.51),cornice,.052),.132,6);
      // A narrow head flashing above the low metal window cages, with
      // two drain runs beside the compressors on the park-facing end.
      solid(m.metal,end,[win,ground+2.546,.201],[1.472,.078,.484]);
      for (const j of [0,1]) {
        const u=win-s*(.914-j*.1), h=ground+pitch*(3.17-j);
        m.metal.strut(end(u,.063,.027),end(u,h,.027),.056);
        m.metal.strut(end(u,h,.027),end(win,h,.027),.056);
      }
      for (let j=-2;j<=2;j++) m.metal.strut(end(win+.229*j,ground+.759,.279),end(win+.229*j,ground+2.48,.279),.036);
      for (const h of [.759,2.48]) solid(m.metal,end,[win,ground+h,.132],[1.274,.036,.31]);
    }
    roof(m,axes,x+.369,z+1.477);
    for(const batch of Object.values(m)) batch.flush();
    return site.group();
  },
};
