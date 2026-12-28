import type { Vec3 } from './space-state';
import { vec, upper, roof, type Museum, type Axis, type Finish } from './space-shanghai-long-museum-kit';
import { spread, spine } from './space-shanghai-long-museum-vaults';

type Bay = 'mesh' | 'clear' | 'opal';
type Turn = 'left' | 'right' | 'both' | 'level';
type Door = [start:number, end:number, height:number];

// Station s is the finish line, not the glass. Even on the flush silver
// elevations the backing, the frame and the outer metal veil are separate.
function elevation(k:Museum,axis:Axis,s:number,into:1|-1) {
  const {m,panel}=k;
  const face = (t:number,y:number,d=0) => vec(axis,t,y,s+into*d);
  const member=(mat:Finish,a:number,b:number,d:number,w:number,y:number,h:number)=>
    panel(mat,axis,a,b,s+into*d,w,y,h);
  function quad(mat:Finish,a:number,b:number,y:number,h1:number,h2:number,d:number) {
    const L=face(a,y,d), M=face(a,h1,d), N=face(b,h2,d), R=face(b,y,d);
    if((axis==='u'?1:-1)*into>0) {
      mat.triangle(L,M,N,a,y,a,h1,b,h2);
      mat.triangle(L,N,R,a,y,b,h2,b,y);
    } else {
      mat.triangle(L,R,N,a,y,b,y,b,h2);
      mat.triangle(L,N,M,a,y,b,h2,a,h1);
    }
  }
  const uprights=new Set<string>();
  function pane(a:number,b:number,kind:Bay,curve:Turn='level',floor=0,ceiling=roof,door?:Door) {
    const left=curve==='left'||curve==='both',right=curve==='right'||curve==='both';
    const reach=Math.min((b-a)*(left&&right?.477:.945),ceiling===roof?4.76:4.04);
    const rise=ceiling===roof?2.78:2.27;
    const crown=ceiling-(ceiling===roof?.65:.57);
    const head=(t:number)=>crown-(left?spread(t-a,reach,rise):0)-(right?spread(b-t,reach,rise):0);
    const y0=floor+.017;
    const ticks=[a,b];
    for(let i=1;i<=12;i++) {
      const span=reach*(1-Math.cos(Math.PI*i/24));
      if (left) ticks.push(a+span);
      if (right) ticks.push(b-span);
    }
    if(door)ticks.push(door[0],door[1]);
    const xs=ticks.sort((p,q)=>p-q).filter((t,i,r)=>!i||t-r[i-1]>.0002);
    const opaque=kind!=='clear';
    for(let i=1;i<xs.length;i++) {
      const t=xs[i-1],u=xs[i],ht=head(t),hu=head(u);
      const y=door && t>=door[0]-.0001 && u<=door[1]+.0001?floor+door[2]:y0;
      if(y>=Math.min(ht,hu))throw Error('Check Long Museum entrance clearance');
      if(kind==='mesh')quad(m.screen,t,u,y,ht,hu,.038);
      quad(opaque?m.frit:m.glass,t,u,y,ht,hu,opaque?.223:.146);
      // A shallow reveal traces the arch in front of the glazing. Keep
      // its back face at the window frame, including above the door.
      const p=face(t,ht,.028),q=face(u,hu,.028);
      const r=face(t,ht,.247),w=face(u,hu,.247);
      const flip=(axis==='u'?1:-1)*into>0;
      if(flip) m.ash.quad(p,q,w,r);
      else m.ash.quad(q,p,r,w);
      const top=ceiling-.013;
      if (flip) {
        m.cast.quad(p,face(t,top,.028),face(u,top,.028),q);
        m.cast.quad(r,w,face(u,top,.247),face(t,top,.247));
      } else {
        m.cast.quad(p,q,face(u,top,.028),face(t,top,.028));
        m.cast.quad(r,face(t,top,.247),face(u,top,.247),w);
      }
      m.zinc.strut(face(t,ht-.024,.087),face(u,hu-.024,.087),.048,4,.083);
    }
    // Aluminium mullions follow each opening instead of cutting through
    // the centre of it. Door pulls are anchored to the fixed side lights.
    const cuts=door?[a,door[0],door[1],b]:[a,b];
    for(let i=1;i<cuts.length;i++) {
      const x=cuts[i-1],z=cuts[i],entry=door&&i===2;
      const bays=Math.max(1,Math.round((z-x)/(kind==='mesh'?1.48:1.73)));
      for(let j=i>1?1:0;j<=bays;j++) {
        const t=x+j*(z-x)/bays;
        const bottom=entry&&j<bays?floor+door[2]:y0;
        const bar=opaque?.052:.067;
        const key=[t,bottom,head(t),bar].map(v=>v.toFixed(4)).join('/');
        if (!uprights.has(key)) member(m.zinc,t-bar/2,t+bar/2,opaque?.052:.153,opaque?.137:.178,bottom,head(t)-.012);
        uprights.add(key);
      }
      if(!entry)member(m.black,x+.003,z-.003,.151,.152,floor+.008,floor+.076);
    }
    if(door) {
      const [x,z,h]=door;
      for(const [t,dir] of [[x,-1],[z,1]]) {
        member(m.black,t-.068,t+.068,.125,.232,floor,floor+h);
        const u=t+dir*.222;
        m.steel.strut(face(u,floor+.44,-.063),face(u,floor+2.17,-.063),.043,8);
        for (const y of [.57,2.045])m.steel.strut(face(u,floor+y,-.063),face(u,floor+y,.16),.034,6);
      }
      member(m.black,x-.109,z+.109,.144,.242,floor+h-.084,floor+h+.082);
      member(m.warm,x,z,.10,.052,floor+h-.117,floor+h-.08);
    }
  }
  const solid=(a:number,b:number,y=0,h=roof-.642,w=.367) =>
    member(m.cast,a,b,w*.5,w,y,h);
  const transom=(a:number,b:number,y=upper)=>member(m.cast,a,b,.156,.308,y-.576,y);
  return { pane,solid,transom,member };
}

// Form tie dimples are modelled on the walls at eye level, including
// the two returns of the entrance. The panel seams stop at the jambs.
export function formwork(k:Museum,axis:Axis,s:number,sign:number,a:number,b:number,low:number,high:number) {
  const cast=k.m.dark;
  const at=(x:number,y:number,d=.0024):Vec3=>vec(axis,x,y,s+sign*d);
  const clockwise=(axis==='u'?1:-1)*sign>0;
  const tile=(A:Vec3,B:Vec3,C:Vec3,D:Vec3)=>{
    if(clockwise)cast.quad(A,B,C,D);else cast.quad(D,C,B,A);
  };
  const count=Math.round((b-a)/1.214), w=(b-a)/count;
  for(let j=1;j<count;j++){
    const x=a+w*j;
    tile(at(x-.004,low),at(x+.004,low),at(x+.004,high),at(x-.004,high));
  }
  for(let y=low;y<high;y+=2.44) {
    if(y>low)tile(at(a,y-.004,.003),at(b,y-.004,.003),at(b,y+.004,.003),at(a,y+.004,.003));
    if(y-low>5 && high>9.4)continue;
    for(let j=0;j<count;j++) for(const [u,v] of [[.211,.304],[.791,.304],[.211,1.514],[.791,1.514]]) {
      if(y+v>=high)continue;
      const x=a+(j+u)*w;
      const p=(i:number)=>at(x+.024*Math.cos(i*Math.PI/3),y+v+.024*Math.sin(i*Math.PI/3));
      tile(p(0),p(1),p(2),p(3));tile(p(0),p(3),p(4),p(5));
    }
  }
}

export function museumEnclosure(k:Museum) {
  const {m,box}=k;
  // The walls have a fine grid of tie holes, visible through the cutouts
  // at both levels. Skip the sections containing doorways and stair heads.
  for(const [a,b] of [[16.74,19.76],[23.42,36.27],[39.44,41.35]])
    formwork(k,'v',8.48,1,a,b,.021,9.36);
  for(const [a,b] of [[17.04,27.08],[30.83,40.77]])
    formwork(k,'v',40.24,-1,a,b,0,6.12);
  for(const [z,sign] of [[24.54,-1],[25.26,1]])
    formwork(k,'u',z,sign,16.28,32.44,.028,9.35);
  formwork(k,'u',41.86,1,16.31,32.41,0,5.95);
  formwork(k,'u',8.66,1,32.53,38.68,.024,9.35);
  formwork(k,'u',8.66,1,42.51,52.91,3.077,9.36);
  formwork(k,'v',65.32,1,30.76,40.03,upper,9.34);
  // Northwest, facing the restored rail alignments.
  const land=elevation(k,'v',0,1);
  land.pane(0,7.94,'mesh','right');
  land.pane(8.66,16.6,'mesh','left');
  land.solid(16.6,41.5);
  land.pane(41.5,49.04,'mesh','right');
  formwork(k,'v',0,-1,16.6,41.5,0,12.11);
  land.pane(71.66,85.7,'mesh','left',upper);
  land.pane(71.66,77.44,'mesh','right',0,upper);
  land.pane(78.16,85.7,'mesh','left',0,upper);
  land.solid(77.44,78.16,0,upper);
  land.transom(71.66,85.7);
  land.member(m.cast,16.62,41.48,.34,.22,5.999,6.408);
  // The alley door is recessed into a double-height mullion screen.
  const alley=elevation(k,'u',49.4,-1);
  alley.pane(16.24,32.48,'clear','both',0,roof,[18.42,22.46,3.48]);
  alley.pane(34.38,38.86,'clear','level',0,4.05,[35.44,37.91,2.91]);
  alley.solid(34.38,38.86,3.48,3.73);
  alley.pane(56.84,64.6,'clear','right',0,upper,[59.34,62.02,3.14]);
  alley.pane(56.84,64.6,'clear','right',upper,roof,[60.06,61.88,2.73]);
  alley.pane(65.32,73.1,'mesh','left',0,upper);
  alley.pane(65.32,73.1,'clear','left',upper);
  alley.transom(56.84,73.1);
  for(const [x,z] of [[16.24,1],[32.48,-1]])box(m.cast,x+z*.136-.13,x+z*.136+.13,48.93,49.421,0,10.2);
  formwork(k,'u',49.76,1,.09,16.13,0,9.31);
  formwork(k,'u',49.76,1,40.72,56.79,0,9.31);
  // Northeast, long clerestories above the blind lower wall and the
  // glazed end of the stair. The gallery can open onto the forecourt.
  const ne=elevation(k,'u',0,1);
  ne.solid(0,16.24,0,upper);
  ne.pane(0,16.24,'mesh','level',upper);
  ne.pane(16.24,24,'mesh','right',upper);
  ne.pane(24.72,32.48,'clear','left',upper);
  ne.solid(16.24,32.48,0,upper);
  ne.solid(32.48,48.72,0,upper);
  ne.pane(32.48,56.84,'mesh','level',upper);
  ne.pane(48.72,56.84,'clear','left',0,upper,[51.5,54.84,3.44]);
  ne.pane(56.84,64.6,'mesh','right',0,upper);
  ne.pane(56.84,64.6,'mesh','right',upper);
  ne.pane(65.32,73.1,'mesh','left');
  ne.transom(48.72,64.6);
  formwork(k,'u',0,-1,32.48,48.72,.01,6.19);
  // River front, a continuous corner window above the lower galleries.
  // The 3.2 m opening on the second floor mates to the West Bund footbridge.
  const river=elevation(k,'v',73.1,-1);
  river.pane(0,8.3,'mesh');
  river.solid(8.3,15.0);
  river.solid(15.0,18.2,0,upper);
  river.solid(15.0,18.2,10.82,12.18);
  river.pane(18.2,24.54,'mesh','right',upper);
  river.pane(18.2,24.54,'mesh','right',0,upper);
  river.pane(25.26,49.4,'clear','left',upper);
  river.pane(25.26,33.2,'mesh','left',0,upper);
  river.solid(24.54,25.26,0,roof-.64);
  river.solid(33.2,49.4,0,upper);
  river.transom(18.2,49.4);
  elevation(k,'v',72.02,-1).pane(15,18.2,'clear','level',upper,11.46,[15.31,17.89,3.08]);
  for(const v of [14.91,18.29])box(m.cast,71.56,73.084,v-.085,v+.085,upper,10.84);
  box(m.ash,71.56,73.084,14.95,18.25,10.78,10.833);
  river.pane(71.3,85.7,'mesh');
  formwork(k,'v',73.1,1,33.2,49.4,.01,6.31);

  // The narrower shop and dining wing. The covered opening under the
  // terrace runs all the way through to the south garden.
  const shop=elevation(k,'u',71.3,1);
  shop.pane(16.24,24,'clear','right',0,upper,[19.04,21.76,3.15]);
  shop.pane(24.72,32.48,'mesh','left',0,upper);
  shop.pane(16.24,24,'clear','right',upper);
  shop.pane(24.72,32.48,'clear','left',upper,roof,[27.34,30.13,2.94]);
  shop.transom(16.24,32.48);
  shop.solid(40.6,48.36);
  shop.pane(49.08,56.84,'mesh','left');
  shop.pane(56.84,64.6,'clear','right',0,upper,[59.05,62.21,3.16]);
  shop.pane(56.84,64.6,'clear','right',upper);
  shop.pane(65.32,73.1,'mesh','left');
  shop.transom(56.84,64.6);
  const sw=elevation(k,'u',85.7,-1);
  sw.pane(0,7.76,'mesh','right');
  sw.pane(8.48,16.24,'clear','left');
  sw.pane(16.24,24,'mesh','right',0,upper);
  sw.pane(24.72,32.48,'mesh','left',0,upper);
  sw.pane(16.24,32.48,'mesh','level',upper);
  sw.transom(16.24,32.48);
  sw.pane(40.96,48.36,'mesh','left',0,upper);
  sw.pane(40.6,48.36,'mesh','right',upper);
  sw.pane(49.08,64.6,'mesh','right',upper);
  sw.pane(49.08,56.48,'clear','right',0,upper);
  sw.pane(57.2,64.6,'clear','left',0,upper);
  sw.solid(56.48,57.2,0,upper);
  sw.transom(40.96,64.6);
  sw.pane(65.32,73.1,'mesh','left');
  const arts=elevation(k,'v',32.48,-1);
  arts.pane(71.3,85.7,'mesh','level',0,upper);
  arts.pane(71.3,85.7,'mesh','level',upper,roof,[73.53,76.55,3.27]);
  arts.transom(71.3,85.7);
  const foyer=elevation(k,'v',40.6,1);
  foyer.solid(71.3,73.36,upper);
  foyer.pane(73.36,76.72,'clear','level',upper,11.2,[73.59,76.49,3.08]);
  foyer.solid(73.36,76.72,10.52);
  foyer.solid(76.72,85.7,upper);
  spine(k,m.cast,'v',40.6,71.3,77.93,.47,0,upper,[[73.84,76.92,0,3.56]]);
  // Enclose the ends of the two elevated courts with floor-to-ceiling
  // windows. The working doors have open lower bays on all four sides.
  elevation(k,'v',48.72,-1).pane(16.6,41.5,'clear','level',upper,roof,[28.04,31.06,3.3]);
  elevation(k,'v',56.84,1).pane(16.6,41.5,'clear','level',upper,roof,[28.04,31.06,3.3]);
  elevation(k,'u',16.6,-1).pane(48.72,56.84,'clear','level',upper,roof,[52.34,55.14,3.31]);
  elevation(k,'u',41.5,1).pane(48.72,56.84,'clear','left',upper);
  elevation(k,'u',41.5,-1).pane(32.48,40.24,'clear','right',upper);
  elevation(k,'v',32.48,-1).pane(41.5,49.4,'clear','level',upper,roof,[43.33,46.82,3.22]);
  elevation(k,'v',40.6,1).solid(41.5,49.4,upper);
}
