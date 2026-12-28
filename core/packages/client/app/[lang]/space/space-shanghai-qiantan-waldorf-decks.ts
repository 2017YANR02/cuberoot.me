import * as THREE from 'three';
import { length, offsetPoint, onFace, panel, planPoint, wall, type Face, type Plan } from './space-shanghai-block';
import { fittings } from './space-shanghai-qiantan-waldorf-fitout';
import { both, cornersOf, frame, grade, guest, level, oblong, pi, riverSetback, type Waldorf } from './space-shanghai-qiantan-waldorf-kit';

// Rub rails follow the hull even at the obtuse corner joining the two wings.
export function nose(k: Waldorf, ring: Plan, y: number) {
  const loop = [ring[ring.length-1], ...ring, ring[0]];
  const lip = (r: number) => ring.map((_,i) => offsetPoint(loop,i+1,-r));
  const a=lip(.022), b=lip(.093), c=lip(.147);
  wall(k.g,a,y-.495,y-.395,k.m.ivory,b);
  wall(k.g,b,y-.395,y-.335,k.m.sill,c);
  wall(k.g,c,y-.335,y-.288,k.m.line);
  wall(k.g,c,y-.288,y-.041,k.m.ivory,a);
}

// WA interlock. On the street the same geometry is laid into the doormat.
export function monogram(k: Waldorf, f: Face, size: number, mat = k.m.name) {
  for (const [x,y,x2,y2,w] of [
    [-.74,.49,-.255,-.49,.115],[-.255,-.49,.23,.49,.041],
    [-.38,.49,.105,-.49,.115],[.105,-.49,.59,.49,.04],
    [.23,.49,.71,-.49,.11],[-.02,-.12,.51,-.12,.042],
  ]) {
    const piece = new THREE.BoxGeometry(Math.hypot(x2-x,y2-y)*size,w*size,.024*size)
      .rotateZ(Math.atan2(y2-y,x2-x)).translate((x+x2)*size/2,(y+y2)*size/2,.012*size);
    onFace(k.g,f,piece,mat);
  }
}

// Construction and opening photographs show a long, low fifth-floor
// bow. The first exposed roof beyond it is much deeper than the seven
// single-bay terraces above. The east end steps back every two floors.
function ends(floor: number) {
  const n = 97.1-6*Math.max(0,Math.floor((Math.min(floor,12)-5)/2));
  const w = floor===3 ? 102.35 : floor<6 ? 135.5 : 105.5-6*(floor-6);
  return { n, w };
}

function footprint(k: Waldorf, n: number, w: number, recess: number, back: number, mitre: number) {
  const nf = recess, wf = riverSetback+recess;
  const nb = back, wb = riverSetback+back;
  const a = planPoint.bind(null,k.north), b = planPoint.bind(null,k.west);
  return cornersOf([k.elbow(nf,wf),a(n,nf),a(n,nb),k.elbow(nb,wb),b(w,-wb),b(w,-wf)],
    [mitre,2.65,2.55,2.8,2.55,2.65],5);
}

// Formed aluminium slips around the lip and flares to each side of every
// second party wall. The intermediate divider ends inside the rail line.
function wave(k: Waldorf, f: Face, h: number, lean: number) {
  const profile = new THREE.Shape();
  profile.moveTo(-1.63,-.025);
  profile.bezierCurveTo(-.51,.072,-.115,.48,-.096,1.46);
  profile.lineTo(lean-.09,h);
  profile.lineTo(lean+.09,h);
  profile.lineTo(.096,1.46);
  profile.bezierCurveTo(.115,.48,.51,.072,1.63,-.025);
  profile.closePath();
  const cover = new THREE.ExtrudeGeometry(profile,{depth:.187,bevelEnabled:false,curveSegments:4});
  onFace(k.g,f,cover.translate(0,0,-.113),k.m.ivory);
  const divider = new THREE.BoxGeometry(.166,h+.05,guest.reveal-.03)
    .translate(0,h/2,-guest.reveal/2-.067);
  const p=divider.getAttribute('position');
  for (let j=0;j<p.count;j++) if(p.getY(j)>h/2) p.setX(j,p.getX(j)+lean*(-p.getZ(j)/guest.reveal<.2?1:.3));
  onFace(k.g,f,divider,k.m.hull);
}

function bays(k: Waldorf, floor: number, face: Face, count: number, sign: number) {
  const { g,m }=k;
  const top=level(floor+1)-level(floor)-.49;
  for (let j=0;j<=count;j++) {
    const f=frame(face,sign*j*guest.pitch,0,0);
    const primary=(j+floor)%2===0;
    const river=sign===1, guestBay=Math.floor(guest.centre/guest.pitch);
    const room=floor===guest.floor && river && j===guestBay;
    // The third-floor pool enclosure occupies this strip of the balcony.
    if (floor===3 && river && j>=2 && j<=11) continue;
    if (j>0 && j<count) {
      if (primary) wave(k,f,top,((floor%2)*2-1)*.26);
      else {
        const fin=new THREE.BoxGeometry(.135,top+.045,2.36).translate(0,top/2,-1.34);
        const p=fin.getAttribute('position');
        for(let i=0;i<p.count;i++) if (p.getZ(i)>-1 && p.getY(i)>1) p.setZ(i,-.774);
        onFace(g,f,fin,m.ivory);
      }
      // Small paired sconces, including occasional dark rooms.
      const fitted=river && floor===guest.floor && (j===guestBay || j===guestBay+1);
      if (!fitted && (floor*7+j*3)%5<3) panel(g,f,[.175,.247,.132],[0,1.68,-1.85],m.line);
    }
    if (j===count || room) continue;
    for (const step of [1.5,3,4.5]) {
      const r = step===3 ? .034 : .023;
      k.sheet(f,m.bronze,sign*step-r,sign*step+r,0,top,-guest.reveal+.023);
    }
  }
}

function shell(k: Waldorf, floor: number) {
  const { g, m, west, north } = k;
  const restaurant=floor===13;
  const y=level(floor), h=(restaurant ? grade+53.75 : level(floor+1))-y-.48;
  const {n,w}=ends(floor);
  const inset=restaurant ? 4.1 : guest.reveal;
  const ring=footprint(k,n-inset,w-inset,inset,15.22,7.2);
  const finish=restaurant ? m.lobby : m.windows;
  const closeUp=floor===guest.floor;
  const wFace=frame(west,1,y,-riverSetback);
  const nFace=frame(north,23,y,0,pi);
  const use = (p: Plan, shader: THREE.Material, pitch: number, id: number) =>
    k.glass(p,y,h,shader,floor,pitch,id);
  for(let i=0;i<6;i++) {
    const a=ring[i],b=ring[(i+1)%6];
    const start=a[a.length-1],end=b[0];
    use(a,restaurant?m.lobby:m.service,1.46,330+17*i);
    if(i===0) {
      const first=planPoint(north,23,inset);
      if(!restaurant){
        use([start,first],finish,guest.pitch,40-length(start,first)/guest.pitch);
        use([first,end],finish,guest.pitch,40);
      } else use([start,end],finish,1.5,40);
    } else if (i===5 && !restaurant) {
      const left=planPoint(wFace,guest.centre-guest.pitch/2-1,-inset);
      const right=planPoint(wFace,guest.centre+guest.pitch/2-1,-inset);
      if (closeUp) {
        use([start,right],finish,guest.pitch,205-length(start,right)/guest.pitch);
        use([left,end],finish,guest.pitch,206);
      } else use([start,end],finish,guest.pitch,205-length(start,right)/guest.pitch);
    } else {
      use([start,end],restaurant?finish:m.service,1.5,100+19*i);
    }
  }
  if(!restaurant) {
    bays(k,floor,nFace,Math.round((n-25)/guest.pitch),-1);
    bays(k,floor,wFace,Math.round((w-3)/guest.pitch),1);
  }
  // The rear corridor has narrow, continuous fins. At the terraces the
  // fins stop at the jamb, leaving an uninterrupted corner view.
  for (const [f, end, direction] of [[north,n,1],[west,w,-1]] as const) {
    const depth=direction>0?0:-riverSetback;
    for(let d=5.17;d<12.66;d+=1.5) {
      panel(g,f,[.39,h+.04,.122],[end-inset+.13,y+h/2,depth+direction*d],m.ivory);
    }
  }
  // The open metal-and-glass shade belongs to the terrace below. Keep
  // this storey's guard on its opaque apron, behind the edge of the shade.
  const below=ends(Math.max(3,floor-1));
  const nStop=below.n>n ? n+1.065 : n-.22;
  const wStop=floor===6 ? below.w-.22 : below.w>w ? w+1.065 : w-.22;
  const rail=footprint(k,nStop,wStop,.18,15.03,8.4);
  const railRun=[...rail[4],...rail[5],...rail[0],...rail[1],...rail[2]];
  if (wStop>w+1) railRun.unshift(planPoint(west,w-3,-27.43));
  if (nStop>n+1) railRun.push(planPoint(north,n-3,15.03));
  if (floor===3) {
    k.guard([...rail[4],...rail[5],planPoint(west,68.186,-12.58)],y);
    k.guard([planPoint(west,13.812,-12.58),...rail[0],...rail[1],...rail[2]],y);
  } else k.guard(railRun,y);
  if (floor>=7 && !restaurant) {
    const d=frame(west,w-.409,y,-18.56);
    const {box,drum}=fittings(k,d);
    // Paired low seats and a side table sit behind the balustrade,
    // between the open trellis and the corner glazing.
    box(m.oak,[0,.013,-1.35],[2.81,.026,6.2]);
    for(const side of both){
      const x=.717*side;
      box(m.bronze,[x,.163,0],[.683,.284,1.71]);
      box(m.linen,[x,.343,.195],[.737,.141,1.441],.059);
      box(m.linen,[x,.544,-.664],[.734,.147,.746],0,.603);
      box(m.bronze,[x,.414,-.827],[.62,.257,.057],0,.23);
    }
    drum(m.bronze,[0,.243,-.112],.088,.454,.167,8);
    drum(m.rose,[0,.477,-.112],.296,.047,.29,10);
    box(m.bronze,[0,.047,-3.798],[.52,.043,.416]);
    box(m.bronze,[0,.845,-3.798],[.045,1.577,.045]);
    box(m.opal,[0,1.672,-3.799],[.31,.213,.301]);
  }
}

function slab(k: Waldorf, floor: number) {
  const { m,g,west,north,plate }=k;
  const roof = floor===14;
  const y=roof?grade+53.75:level(floor);
  const below=ends(Math.max(floor-1,3)), here=ends(Math.min(floor,13));
  const n=Math.max(below.n,here.n)+(roof?.72:0),w=Math.max(below.w,here.w)+(roof?.72:0);
  const plan=footprint(k,n,w,roof?-.86:0,15.72,8.54).flat();
  const holes:Plan[]=[];
  const canopy=(f:Face,x:number,z:number)=>{
    holes.push(oblong(f,x,z,3.64,10.8,.32,3));
    const panes=new THREE.PlaneGeometry(3.69,10.86).rotateX(-pi/2);
    onFace(g,f,panes.translate(x,y-.116,z),m.clear);
    for(let i=1;i<6;i++) {
      panel(g,f,[3.72,.187,.117],[x,y-.117,z+(i-3)*1.8],m.hull);
    }
    for(const j of both) panel(g,f,[.122,.135,10.84],[x+j*1.785,y-.116,z],m.sill);
  };
  if(floor>=7) canopy(west,w-2.79,-20);
  if(n>here.n+3 || roof) canopy(north,n-2.79,7.6);
  plate(m.hull,plan,y,.54,holes);
  nose(k,plan,y);
  if(floor===6) {
    const bow=oblong(west,118.85,-20.23,31.25,13.68,1.73);
    plate(m.leaves,bow,y+.076,.079);
  }
}

function services(k: Waldorf) {
  const {m,g,north,west,plate}=k;
  const roof=grade+53.75;
  for(const [f,base] of [[north,25.6],[west,6.6]] as const) {
    for(let i=0;i<(f===north?46:83);i++) {
      const x=base+i*1.5;
      let floor=13;
      while(floor>=3 && x>(f===north?ends(floor).n:ends(floor).w)-5.35) floor--;
      if (floor<3) continue;
      // At the open south corner the corridor starts above the branching
      // columns. Its first sill must coincide with the fourth-floor slab.
      const start=f===west && x>ends(3).w-5.35?4:3;
      const y=level(start), end=floor===13?roof-.53:level(floor+1)-.53;
      panel(g,f,[.121,end-y,.48],[x,(y+end)/2,f===north?15.39:-27.79],m.ivory);
    }
  }
  // Secondary full-height lift and stair enclosures face the courtyard.
  // Each starts at its own podium, including the short drum at the bow.
  for(const [f,x,z,span,deep,base,cap] of [
    [north,65,16.65,14,6.2,grade,60],[west,46,-29.5,19.8,7,level(3)-.307,60],
    [west,75.4,-29.58,10,6.1,level(3)-.307,36.78],[west,103.1,-29.5,10.7,6.2,level(3)-.307,19.08],
  ] as const) {
    const shape=oblong(f,x,z,span,deep,2.76);
    plate(m.hull,shape,grade+cap,grade+cap-base);
    const s = f===north?1:-1;
    panel(g,f,[.74,cap+grade-base,.113],[x+span*.13,(base+grade+cap)/2,z+s*deep/2],m.bronze);
    for(let j=0;j<Math.floor(span-5);j++) {
      const u=x-span/2+2.82+j;
      if(Math.abs(u-x-span*.13)<.52) continue;
      panel(g,f,[.077,cap+grade-base,.146],[u,(base+grade+cap)/2,z+s*deep/2],m.ivory);
    }
    if (f===west && cap<60) {
      plate(m.plant,oblong(f,x,z,span-.887,deep-.907,2.15),grade+cap+.096,.101);
    }
  }
  for(const [f,x,z,span,sign] of [[north,66.2,7.86,13.8,-1],[west,46.7,-20.17,23.9,1]] as const) {
    const h=5.26, depth=9.52;
    const rim=oblong(f,x,z,span,depth,1.63);
    plate(m.plant,rim,roof+h,h, [oblong(f,x,z,span-.51,depth-.51,1.43)]);
    plate(m.slate,oblong(f,x,z,span-.54,depth-.54,1.26),grade+57.3,3.55);
    const count=Math.round((span-3)/1.26);
    for(const side of both) for(let i=0;i<=count;i++) {
      panel(g,f,[.14,h,.241],[x+(i/count-.5)*(span-3),roof+h/2,z+side*depth/2],m.ivory);
    }
    monogram(k,frame(f,x,roof+h/2,z+sign*(depth/2+.137),sign===1?0:pi),3.46);
    for(let i=0;i<3;i++) {
      const u=x+(i-1)*(span-4.7)/3;
      panel(g,f,[2.72,.75,5],[u,grade+57.65,z],m.plant);
      for (const side of both) {
        g.add(new THREE.CylinderGeometry(.98,.98,.175,12),m.bronze,f(u,grade+58.07,z+side*1.19));
        for (let j=0;j<3;j++) panel(g,f,[.069,.04,1.72],[u+.458*(j-1),grade+58.17,z+side*1.19],m.sill);
      }
    }
  }
  const a=footprint(k,79.52,63.86,-.45,15.32,8.28);
  k.guard([...a[5],...a[0],...a[1]],roof,1.13,2.5);
  for(const [f,x,z,width] of [[north,41,7.5,34],[west,19,-20,27]] as const) {
    for(const d of both) panel(g,f,[width,.115,.098],[x,roof+.057,z+d*3.18],m.sill);
    for(let i=0;i<8;i++) panel(g,f,[.088,.123,6.57],[x+width*(i/7-.5),roof+.062,z],m.sill);
  }
}

export function guestDecks(k: Waldorf) {
  for(let i=3;i<=13;i++) {
    slab(k,i);
    shell(k,i);
  }
  slab(k,14);
  services(k);
}
