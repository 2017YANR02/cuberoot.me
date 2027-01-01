import { haiboAxis } from './space-shanghai-banks31-nanmatou-dongsan-plan';
import { dongsanWindows } from './space-shanghai-banks31-nanmatou-dongsan-windows';
import { rect, riverLot, type RiverLot } from './space-shanghai-banks31-nanmatou-kit';
import { plinthBottom, siteAxis } from './space-shanghai-banks31-nanmatou-plan';
import {
  qiaonanBays, qiaonanBlocks, qiaonanFloor, qiaonanTop, qiaonanWall,
} from './space-shanghai-banks31-nanmatou-qiaonan-plan';
import { xisanWays } from './space-shanghai-banks31-nanmatou-xisan-plan';
import { between, length, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Side return, shoulder, six curved panes, shoulder and other return.
// The roof of each bay doubles as the sill of the one above it. Where
// the old green guards survive, keep their uprights outside the glass.
function roundWindow(k: RiverLot,f: Face,x: number,y: number,points: Plan,
  row: number,col: number,render: Members,pane: Members,bars: boolean) {
  const {m}=k, step=qiaonanFloor, count=points.length-1;
  const fixed=bars? .36:.882;
  const open=bars && row>0 && row<5 && (row+col*2)%5===1;
  if (open) {
    const width=points.at(-1)![0]-.153;
    sheet(m.shade,f,y+.153,y+step-.154,x-width,x+width,.082);
    sheet(pane,f,y+.302,y+step-.252,x-width+.124,x+width-.124,.118,0,row,4,row+1);
    sheet(m.trim,f,y+.297,y+step-.247,x-.044,x+.044,.14);
  }
  const p=(i: number,h: number,d=0)=>{
    const [u,v]=points[i];
    return f(x+u,y+h,v+d);
  };
  for (let i=0; i<count; i++) {
    const j=i+1;
    const wall=(mat: Members,lo: number,hi: number,d=0)=>
      mat.quad(p(j,lo,d),p(j,hi,d),p(i,hi,d),p(i,lo,d),col*12+j,row,col*12+i,row+1);
    const edge=i===0||i===count-1;
    const arc=i>=2&&i<=7, sill=arc||open?fixed:.934;
    wall(render,.091,sill);
    if (open) {
      m.stone.triangle(f(x,y+sill,0),p(i,sill),p(j,sill));
      m.fascia.triangle(f(x,y+step-.243,0),p(j,step-.243),p(i,step-.243));
    } else wall(pane,sill,step-.243);
    wall(render,step-.243,step-.115);
    wall(m.fascia,-.115,.091,edge?0:.012);
    if (edge) {
      m.fascia.strut(p(i,sill-.006),p(i,step-.196),.068);
      m.fascia.strut(p(i,sill),p(j,sill),.094);
      m.trim.strut(p(i,step-.252),p(j,step-.252),.076);
    } else {
      // Keep thin horizontal frames tangent to the glazing. Each end
      // jamb and the two shoulders retain their full metal cross-section.
      wall(m.fascia,sill-.044,sill+.048,.036);
      wall(m.trim,step-.294,step-.214,.033);
      if (i===1||i===2||i===8) m.fascia.strut(p(i,sill-.06),p(i,step-.196),.071);
      else if (!open) {
        const [a,b]=points[i];
        sheet(m.fascia,f,y+sill,y+step-.218,x+a-.037,x+a+.037,b+.035);
      }
    }
    if (open && !arc) {
      const shift=edge?0:.177;
      for (const h of [.278,1.068]) m.accent.strut(p(i,h,shift),p(j,h,shift),.066);
      for (let t=0;t<5;t++) {
        const [u,v]=between(points[i],points[j],t/5);
        m.accent.strut(f(x+u,y+.293,v+shift),f(x+u,y+1.094,v+shift),.039);
      }
    }
    if (arc && bars) {
      wall(m.accent,.251,.312,.187);
      m.accent.strut(p(i,1.068,.177),p(j,1.068,.177),.076);
      for (let t=0;t<3;t++) {
        const [u,v]=between(points[i],points[j],t/3);
        sheet(m.accent,(a,h,d=0)=>f(x+u+a,h,v+d),y+.278,y+1.068,-.021,.021,.177);
      }
    }
    if (row===5) {
      wall(m.fascia,step-.115,step+.16);
      m.fascia.strut(p(i,step+.153),p(j,step+.153),.238,4,.124);
      m.stone.triangle(f(x,y+step+.134,0),p(i,step+.134),p(j,step+.134));
    }
  }
  if (bars) for (const i of [2,8]) {
    m.accent.strut(p(i,.171,.164),p(i,1.1,.164),.067);
    m.accent.strut(p(i,1.021),p(i,1.021,.161),.061);
  }
  if (!open && (row===1 || row===3 || (row===5&&col%2===1))) {
    // The paired arms in the photographs are clothes-drying racks.
    for (const t of [-1,1]) {
      const u=x+t*1.125;
      m.trim.strut(f(u,y+1.101,1.2),f(u,y+1.612,2.519),.046);
      m.trim.strut(f(u,y+1.988,1.2),f(u,y+1.612,2.519),.031);
    }
    m.trim.strut(f(x-1.24,y+1.623,2.519),f(x+1.24,y+1.623,2.519),.034);
  }
}

function roof(k: RiverLot,ring: Plan,h: number) {
  const {m,frame,band}=k;
  const ridge=ring.slice(0,4).map((pt,i)=>between(pt,ring[7-i],.512));
  ridge[0]=between(ridge[0],ridge[1],.241);
  ridge[3]=between(ridge[3],ridge[2],.252);
  const r=ridge.map(([x,z])=>frame(x,h+2.217,z));
  const e=ring.map(([x,z])=>frame(x,h,z));
  band(m.fascia,ring,h-.233,.296,.311);
  band(m.trim,ring,h+.054,.106,.343);
  for (let j=0;j<3;j++) {
    m.shade.quad(e[j],r[j],r[j+1],e[j+1]);
    m.shade.quad(e[6-j],r[j+1],r[j],e[7-j]);
    m.trim.strut(r[j],r[j+1],.171);
    const wp=between(ridge[j],ridge[j+1],.557);
    k.box(m.stone,...wp,h+1.833,2.177,2.016,1.403);
    k.box(m.grille,...wp,h+2.756,2.046,1.99,.536);
    k.box(m.fascia,...wp,h+3.086,2.293,2.214,.181);
  }
  m.shade.triangle(e[3],r[3],e[4]);
  m.shade.triangle(e[7],r[0],e[0]);
  for (const j of [0,3]) {
    m.fascia.strut(e[j],r[j],.151);
    m.fascia.strut(e[7-j],r[j],.151);
  }
}

// At each stair there are two households on each of the six levels.
// Face the principal bows towards Dongsan Street. The two entrances on
// opposite sides of the garden meet at a small gate on the western side.
export const qiaonanSites = qiaonanBlocks.map<ShanghaiSite>(({ring,key,north})=>({
  key,ways:[],requires:xisanWays,
  build(lots,material) {
    const at=siteAxis(haiboAxis), anchor=north?at(83,-66):at(85,-33);
    const perimeter=rect(0,0,54,16).map(p=>at(...p));
    const k=riverLot(north?'Qiaonan north':'Qiaonan south',lots,material,
      {anchor,perimeter},0,0x68787f,0xf2eee6,0x234e43);
    const {m,g,slab,face,finish,band}=k;
    const render=new Members(g,finish('Warm pink render',0xd7c9c5,.032,.74,.074));
    const pane=new Members(g,curtain(finish('Bay windows',0x78858c,.317,.218,.011),'apartment'));
    const {box,ac,sash}=dongsanWindows(k,render);
    const step=qiaonanFloor, top=qiaonanTop, footprint=qiaonanWall(ring);
    slab(m.stone,footprint,plinthBottom,.161);
    slab(render,ring,.151,top);
    band(m.stone,ring,.164,.579,.062);

    function gate(f: Face) {
      sheet(m.shade,f,.161,2.791,-1.114,1.114,.136);
      sheet(m.clear,f,.178,2.657,-1.019,1.019,.179,0,0,2,1);
      box(f,m.accent,0,1.411,.236,.104,2.466,.136);
      for (const s of [-1,1]) {
        box(f,m.trim,s*.184,1.169,.299,.047,.77,.063);
        box(f,m.stone,s*1.263,1.441,.184,.296,2.673,.461);
      }
      box(f,m.fascia,0,2.918,.656,3.19,.229,1.486);
      box(f,m.glow,0,2.793,1.112,2.26,.064,.072);
      box(f,m.stone,0,.109,.594,2.711,.137,1.341);
    }

    ring.forEach((a,i)=>{
      const b=ring[(i+1)%ring.length],w=length(a,b),f=face(...a,...b);
      const main=i>=4&&i<=6, rear=i<=2, entry=(north&&main)||(!north&&rear);
      if (entry) gate(f);
      if (main) {
        const {centres,points}=qiaonanBays(w);
        for (let j=0;j<6;j++) {
          const y=.275+j*step;
          for (let index=0; index<2; index++) {
            const number=2*i+index;
            roundWindow(k,f,centres[index],y,points,j,number,render,pane,(j+number)%5!==1);
            const x=(1-index*2)*(w/2-.691);
            if (j%2 || (index+i)%2) ac(f,x,y+.651);
            sash(f,x,y+1.343,1.032,.044,j,false);
          }
          if (entry&&j===0) continue;
          box(f,m.fascia,0,y+1.739,.262,1.913,1.996,.583);
          sheet(pane,f,y+.932,y+2.614,-.849,.849,.582,0,j,2,j+1);
          box(f,m.fascia,0,y+1.813,.607,.064,1.764,.093);
          if (!entry&&j%2===1) ac(f,.064,y+.38);
        }
        for (const s of [-1,1])
          m.trim.strut(f(s*1.343,.342,.114),f(s*1.343,top-.059,.114),.107,6);
        return;
      }
      // Narrow stair openings and bracketed white box windows on the
      // northern returns. The upper cap continues around each corner.
      for (let j=0;j<6;j++) {
        const y=.274+j*step, n=rear?5:3, pitch=(w-1.272)/n;
        for (let q=0;q<n;q++) {
          const x=(q+.5-n/2)*pitch;
          if (entry&&j===0&&q===2) continue;
          const central=rear&&q===2;
          const width=central?1.652:Math.min(2.431,pitch*.673);
          const extended=j>0 && (central||(!rear&&q!==1));
          const t=extended?.577:.103;
          if (extended) {
            box(f,m.fascia,x,y+1.73,t/2-.013,width+.264,2.031,t);
            box(f,m.fascia,x,y+.736,t/2,width+.452,.197,t+.217);
          }
          sheet(m.shade,f,y+.86,y+2.698,x-width/2-.067,x+width/2+.067,t+.027);
          sheet(pane,f,y+.933,y+2.64,x-width/2,x+width/2,t+.073,2*q,j,2*q+2,j+1);
          sheet(m.fascia,f,y+.93,y+2.636,x-.042,x+.042,t+.112);
          sheet(m.trim,f,y+.75,y+.889,x-width/2-.094,x+width/2+.094,t+.134);
          if (j>0 && (q+i+j)%4===1) ac(f,x,y+.403,.093);
          if (!rear && q!==1 && j>0) {
            const l=x-width/2,r=x+width/2;
            box(f,m.accent,x,y+1.22,.849,width+.059,.075,.083);
            for (let n=0;n<=9;n++) {
              const u=l+n*(r-l)/9;
              sheet(m.accent,f,y+.751,y+1.221,u-.019,u+.019,.873);
            }
          }
        }
      }
      if (!rear) {
        const x=w*.373;
        m.trim.strut(f(x,.583,.183),f(x,top,.183),.121,6);
        for (let j=1;j<6;j++) box(f,m.fascia,0,.275+j*step,.207,w+.137,.168,.493);
      }
    });
    roof(k,ring,top);
    render.flush();
    pane.flush();
    return k.group();
  },
}));
