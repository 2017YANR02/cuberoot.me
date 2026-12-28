import { between, length, localFace, planPoint, ribbon, type Face, type Plan } from './space-shanghai-block';
import { lift } from './space-shanghai-walkway';
import names from './space-shanghai-inscriptions.json';
import { sides, type Port } from './space-shanghai-bund-shiliupu-port-kit';

const floor=.27, terrace=floor+27*.18, roof=9.16;
const stairWidth=2.84, stairTread=.321, stairLength=stairTread*27;

// Both rectangles are traced from huangpu.json. North and south have
// different corner indices and depths. Align the portals with the long axes.
export function hallPlan(port:Port, first:boolean) {
  const points=port.outline(first ? 515758765 : 515758786);
  const [nw,ne,se,sw]=(first ? [5,7,1,4] : [6,0,4,5]).map(i=>points[i]);
  const road=between(nw,sw,.5), river=between(ne,se,.5), c=between(road,river,.5);
  const f=localFace(...c,Math.atan2(sw[1]-nw[1],sw[0]-nw[0]));
  const a=length(nw,sw)*.5-.12, b=length(road,river)*.5-.117;
  const start=-a+4.52;
  return {f,a,b,first,start};
}
type Hall = ReturnType<typeof hallPlan>;

function stairs(p:Port,{f,a,b,start}:Hall) {
  const {m,g,line,box,rail}=p;
  const end=start+stairLength, half=stairWidth/2;
  const rect=(x:number,z:number,r:number,s:number)=>[[x,z],[r,z],[r,s],[x,s]].map(([u,d])=>planPoint(f,u,d));
  g.extrude({points:rect(-a,-b,a,b),holes:[rect(start,-half,end,half)]},terrace-.34,.34,m.stone);
  for (let i=0;i<27;i++) {
    const x=start+stairTread*(i+.5), y=floor+.18*(i+1);
    box(f,m.paving,x,y-.102,0,stairTread,.204,stairWidth-.023);
    box(f,m.brass,x-.126,y+.003,0,.047,.008,stairWidth-.038);
  }
  for (const s of sides) {
    const z=s*(half-.051);
    line(f(start,floor-.024,z),f(end,terrace-.206,z),m.slate,.134,.27);
    rail(f(start,floor+.157,z),f(end,terrace,z),1.016,2.269,m.steel,m.clear);
    rail(f(start,terrace,s*(half+.02)),f(end,terrace,s*(half+.02)),1.108,2.202,m.steel,m.clear);
  }
  // Across the low end only, leaving an open landing at the upstairs exit.
  box(f,m.steel,start,terrace+1.105,0,.065,.062,stairWidth);
  p.pane(f,m.clear,[start,-half],[start,half],terrace+.111,terrace+1.095);
}

function envelope(p:Port,hall:Hall) {
  const {f,a,b,first}=hall;
  const {box,sign,slab,pane,m,line,rail}=p;
  // The quay cuts out the true footprints. Carry the finished slab right
  // up to every mapped vertex, including the small turn by the second door.
  p.g.extrude({points : p.outline(first ? 515758765 : 515758786)},0,floor,m.paving);
  stairs(p,hall);
  // The street-side metal mesh arch is part of the neighbouring quay.
  // Keep these moving leaves recessed and the whole centre bay traversable.
  for (const level of [0,1]) {
    const upper=level===1;
    const y=upper ? terrace : floor, top=upper ? roof : terrace;
    const w=a-(upper ? 2.81 : .128), low=upper ? -b+4.287 : -b+.123, high=upper ? b-1.373 : b-.123;
    const dw=upper ? 1.826 : 4.081;
    for (const side of sides) {
      const d=side<0 ? low : high;
      const opening=!upper || side<0;
      const twin=first&&!upper&&side>0;
      const half=twin ? 1.669 : dw;
      const gates=twin ? [-5.44,5.44] : opening ? [0] : [];
      const ranges:number[][]=[];
      let start=-w;
      for (const u of gates) {
        ranges.push([start,u-half]);
        start=u+half;
      }
      ranges.push([start,w]);
      for (const [x,z] of ranges) {
        const l=z-x;
        const count=Math.round(l/(upper ? 2.783 : 2.307));
        const tint=side<0 ? m.clear : m.glass;
        pane(f,tint,[x,d],[z,d],y+.176,top-.714);
        box(f,m.slate,(x+z)/2,y+.113,d,l,.227,.123);
        box(f,m.steel,(x+z)/2,top-1.127,d,l,.066,.163);
        for (let i=0;i<=count;i++) {
          const u=x+(z-x)*i/count;
          box(f,i%3===0 ? m.silver : m.steel,u,(y+top-.626)/2,d,.092,top-y-.626,.141);
        }
      }
      box(f,m.slate,0,top-.547,d,2*w,.411,.127);
      box(f,m.silver,0,top-.356,d+.011*side,2*w,.147,.199);
      box(f,m.honey,0,top-.451,d+.083*side,2*w-.121,.053,.047);
      for (const centre of gates) {
        for (const s of sides) {
          const u=centre+s*(half+.094);
          box(f,m.steel,u,(y+top-.708)/2,d-side*.058,.183,top-y-.708,.394);
          // Stacked back under the lintel, clear of the open door.
          pane(f,m.clear,[u,d-side*.227],[u+1.316*s,d-side*.227],y+.074,top-.81);
          box(f,m.steel,u,1.19+y,d-side*.279,.052,.79,.095);
        }
        box(f,m.slate,centre,top-.798,d-side*.088,half*2+.367,.147,.376);
        box(f,m.brass,centre,y+.01,d,2*half,.021,.177);
        if (!upper && (side<0 || !first)) {
          const outward:Face=(x,h,t=0)=>f(x*side,h,d+(t+.151)*side);
          box(outward,m.navy,0,top-.844,0,6.692,.766,.158);
          sign(outward,m.white,first ? 'SHILIUPU 1' : 'SHILIUPU 2',[0,top-.845,.092],5.151,.421);
        }
      }
      if (twin) departures(p,f,d);
    }
    for (const side of sides) {
      const u=side*w, d=(low+high)/2, span=high-low;
      box(f,m.stone,u,(y+top-.348)/2,d,.24,top-y-.348,span*.417);
      for (const s of sides) {
        const a=d+span*.207*s, b=d+span*.499*s;
        pane(f,m.glass,[u,a],[u,b],y+.094,top-.342);
        for (let j=0;j<3;j++) box(f,m.steel,u,(y+top-.334)/2,a+(b-a)*j/3,.123,top-y-.334,.083);
      }
      // Deep horizontal fins shelter just the ends of the upper lounge.
      if (upper) for (let i=0;i<7;i++) box(f,m.silver,u+.177*side,top-.549-i*.296,d,.257,.08,span*.54);
    }
    const supports=first ? [-.764,-.413,.436,.773] : [-.687,.687];
    for (const u of supports) for (const z of [low+.712,high-.712]) {
      box(f,m.linen,w*u,(y+top-.323)/2,z,.373,top-y-.323,.373);
      box(f,m.steel,w*u,y+.161,z,.429,.322,.429);
    }
    // Concealed lines on continuous baffles illuminate the gate area.
    for (const z of [low+1.331,high-1.331]) {
      box(f,m.linen,0,top-.417,z,2*w-.986,.17,.511);
      box(f,m.honey,0,top-.507,z,2*w-1.088,.047,.191);
    }
  }
  const aw=a-2.43;
  const curb:Plan=[[-aw,-b+3.822],[aw,-b+3.822],[aw,b-.996],[-aw,b-.996]];
  slab(f,m.silver,curb,roof,.354);
  const corners=[[-a+.065,-b+.173],[a-.065,-b+.173],[a-.065,b-.173],[-a+.065,b-.173]];
  const at=(i:number)=>f(corners[i][0],terrace,corners[i][1]);
  for (let i=0;i<4;i++)rail(at(i),at((i+1)%4),1.152,2.211,m.steel,m.clear,false);
  for (const side of sides) {
    line(f(-a+.29,terrace-.229,side*(b+.006)),f(a-.29,terrace-.229,side*(b+.006)),m.shell,.086,.157);
  }
}

// The centre arch frames a display; the two open side portals line up
// with the 5.44 m bays of the mesh gateway on the street.
function departures(p:Port,f:Face,d:number) {
  const {box,line,m,sign}=p;
  box(f,m.slate,0,floor+1.956,d+.062,3.931,2.227,.117);
  box(f,m.navy,0,floor+1.956,d+.128,3.821,2.123,.039);
  sign(f,m.white,names.bundRiverCruise,[0,floor+2.529,d+.159],2.91,.361);
  sign(f,m.white,'HUANGPU RIVER CRUISE',[0,floor+2.145,d+.159],2.933,.127);
  // Vertical strips form the river skyline on the illuminated display.
  for (const [i,h] of [.142,.204,.362,.173,.114,.317,.159,.117,.192,.352,.453,.681,.574,.283,.226,.148].entries()) {
    box(f,m.pool,(i-7.5)*.195,floor+1.184+h/2,d+.155,.149,h,.014);
  }
  const point=(i:number)=>f((i-4)*.432,floor+1.102+.044*Math.cos(.98*i),d+.169);
  for (let i=0;i<8;++i)line(point(i),point(i+1),m.honey,.029);
}

function passengerHall(p:Port,h:Hall) {
  const {m,box,pane,sign,drum,line}=p, {f,a,b,first}=h;
  const z=-1.717, y=floor;
  // Staggered scanner caps and glass wings leave 1.24 m in the middle.
  for (const s of sides) {
    for (const u of [.794,2.264,3.735]) {
      const x=u*s;
      box(f,m.steel,x,y+.486,z,.273,.966,1.461);
      box(f,m.slate,x,y+.999,z,.298,.111,1.521);
      box(f,m.obsidian,x,y+1.066,z+.474,.192,.027,.296);
      box(f,m.green,x,y+.804,z+.737,.143,.057,.018);
      box(f,m.clear,x,y+.761,z-.163,.035,1.142,.577);
    }
    box(f,m.steel,s*6.272,y+.062,z,4.819,.106,.092);
    pane(f,m.clear,[s*3.794,z],[s*8.685,z],y+.094,y+1.331);
    box(f,m.steel,s*6.218,y+1.319,z,4.843,.062,.081);
    for (const i of [0,1,2]) {
      const d=z+2.311+i*1.629;
      drum(f,m.steel,s*3.706,y+.464,d,.035,.906);
      drum(f,m.steel,s*3.706,y+.057,d,.182,.086,.199);
      if (i<2)box(f,m.blue,s*3.706,y+.847,d+.814,.039,.099,1.629);
    }
    box(f,m.steel,s*2.793,terrace-.863,z,.046,1.098,.046);
    box(f,m.brass,s*1.526,y+.006,1.81,.053,.011,b+2.569);
  }
  box(f,m.navy,0,y+3.042,z,6.682,.912,.188);
  sign(f,m.white,names.bundRiverCruise,[0,y+3.172,z+.11],3.516,.43);
  sign(f,m.white,first ? 'PIER 1' : 'PIER 2',[0,y+2.766,z+.11],1.472,.168);
  for (const x of [-2.587,2.587]) {
    const a=f(x,y+2.914,z+.107);
    for (const s of sides) line(a,f(x+s*.146,y+3.093,z+.107),m.green,.045);
  }

  // Glazed ticket offices face the street-side queue. Each window has a
  // back desk, transaction ledge and a small gap below the clear screen.
  const w=first ? 10.97 : 8.68;
  const x=first ? 13.83 : 10.84;
  const count=first ? 4 : 3;
  const d=2.873;
  box(f,m.stone,x,y+1.914,d-2.745,w,3.829,.217);
  box(f,m.slate,x,y+.508,d,w,.997,.437);
  box(f,m.oak,x,y+1.023,d,w+.16,.11,.763);
  box(f,m.steel,x,y+.163,d+.224,w,.216,.052);
  box(f,m.white,x,y+2.523,d-.099,w-.142,.038,.118);
  box(f,m.linen,x,y+3.505,d-1.296,w+.073,.154,3.18);
  box(f,m.honey,x,y+3.394,d-1.522,w-.214,.069,.218);
  for (const s of sides)box(f,m.steel,x+s*(w/2-.123),y+3.248,d,.074,.41,.076);
  box(f,m.navy,x,y+2.87,d,w+.039,.669,.327);
  sign(f,m.white,'TICKETS',[x,y+2.87,d+.173],3.515,.331);
  pane(f,m.clear,[x-w/2,d],[x+w/2,d],y+1.23,y+2.548);
  for (let i=0;i<=count;i++) {
    const u=x-w/2+w*i/count;
    box(f,m.silver,u,y+1.899,d,.086,1.674,.161);
    if (i===count) break;
    const mid=u+w/(2*count);
    box(f,m.navy,mid+.432,y+1.26,d-.293,.453,.364,.089);
    box(f,m.obsidian,mid+.432,y+1.261,d-.243,.396,.317,.026);
    box(f,m.pool,mid+.432,y+1.359,d-.226,.323,.036,.013);
    box(f,m.steel,mid-.421,y+1.091,d+.131,.474,.029,.434);
    box(f,m.silver,mid+.432,y+.989,d-.31,.124,.314,.105);
    box(f,m.linen,mid,y+.754,d-1.865,w/count-.394,.097,.896);
    box(f,m.stone,mid,y+.347,d-1.827,.514,.713,.519);
    box(f,m.slate,mid,y+2.344,d+.068,.374,.318,.038);
    sign(f,m.white,String(i+1),[mid,y+2.349,d+.095],.149,.217);
  }
  for (const s of sides) box(f,m.stone,x+s*(w/2-.086),y+1.907,d-1.394,.176,3.806,2.711);

  // Seating groups face the water. Leave the central route and stairs open.
  for (const s of sides) {
    const dx=(a-6.469)/3;
    for (let j=0;j<3;j++) {
      const u=s*(5.583+dx*(j+.5));
      const z=-b+2.697;
      const w=Math.min(4.81,dx-.237);
      box(f,m.blue,u,y+.516,z,w,.139,.553);
      box(f,m.blue,u,y+.834,z+.236,w,.582,.112);
      for (const t of sides)box(f,m.steel,u+t*w*.354,y+.268,z,.102,.537,.494);
      for (let i=-2;i<=2;i++)box(f,m.steel,u+i*w*.204,y+.655,z,.041,.203,.397);
    }
  }
  // Keep light boxes on either side of the stair opening.
  for (const u of [-a*.686,-a*.224,a*.224,a*.686]) {
    for (const d of [-b*.543,b*.571]) {
      box(f,m.linen,u,terrace-.397,d,a*.414,.111,.457);
      box(f,m.white,u,terrace-.462,d,a*.411,.038,.238);
    }
  }
  const kiosk=-a*.601;
  for (const dx of [-.737,.737]) {
    const u=kiosk+dx;
    box(f,m.silver,u,y+.851,4.731,1.023,1.698,.738);
    box(f,m.obsidian,u,y+1.326,5.107,.789,.561,.029);
    box(f,m.white,u,y+1.426,5.128,.637,.107,.018);
    box(f,m.slate,u,y+.786,5.104,.507,.062,.067);
    box(f,m.blue,u,y+1.758,4.731,1.023,.118,.748);
  }
}

function teaRoom({m,box,drum,line}: Port,{a,b,f,first}: Hall) {
  const y=terrace;
  // Table tops and backs face either the glazed salon or the open terrace.
  // Seating is kept away from the stairwell running along the long axis.
  for (const zone of [-1,1]) {
    const inward=zone===1;
    const z=inward ? b-3.96 : -b+2.124;
    for (const side of sides) {
      const count=first ? 4 : 3;
      const pitch=(a-6.21)/count;
      for (let i=0;i<count;i++) {
        const x=side*(3.671+(i+.5)*pitch);
        drum(f,m.steel,x,y+.357,z,.077,.748,.163);
        drum(f,inward ? m.oak : m.linen,x,y+.782,z,.586,.083,.593,10);
        if (inward) {
          drum(f,m.linen,x-.174,y+.837,z,.131,.028,.125,6);
          drum(f,m.shell,x-.174,y+.9,z,.081,.107,.053,6);
        }
        for (const s of sides) {
          box(f,inward ? m.blue : m.timber,x+s*.854,y+.244,z,.437,.49,.544);
          box(f,inward ? m.blue : m.timber,x+s*1.033,y+.713,z,.094,.527,.542);
        }
      }
    }
  }
  box(f,m.oak,6.147,y+.547,.488,6.049,1.094,1.091);
  box(f,m.linen,6.147,y+1.108,.488,6.279,.116,1.284);
  box(f,m.honey,6.147,y+1.023,-.073,5.97,.044,.045);
  box(f,m.slate,6.147,y+.172,-.091,6.068,.166,.075);
  // Small freestanding drinks counter. Keep the river side seating on
  // the far side of the central passage between stair and balcony doors.
  for (const x of [4.527,6.028,7.529]) {
    drum(f,m.steel,x,y+2.921,.375,.023,1.351);
    drum(f,m.brass,x,y+2.15,.375,.137,.381,.358);
    drum(f,m.honey,x,y+1.945,.375,.294,.039);
    drum(f,m.steel,x,y+.342,-.639,.042,.685,.278);
    drum(f,m.oak,x,y+.697,-.639,.276,.108,.268);
    drum(f,m.blue,x,y+.763,-.639,.268,.046,.276);
  }
  box(f,m.steel,4.164,y+1.386,.565,.872,.454,.486);
  box(f,m.slate,4.164,y+1.367,.319,.761,.269,.032);
  box(f,m.brass,4.164,y+1.536,.307,.916,.129,.134);
  box(f,m.steel,4.164,y+1.193,.284,.883,.068,.29);
  for (const s of sides) {
    drum(f,m.obsidian,4.164+s*.171,y+1.726,.586,.123,.239,.078);
    drum(f,m.shell,4.164+s*.178,y+1.282,.209,.078,.112,.048,6);
  }
  for (const x of [6.267,6.636,7.005]) {
    drum(f,m.clear,x,y+1.312,.491,.137,.295,.139);
    drum(f,m.oak,x,y+1.258,.491,.126,.18,.128,6);
    drum(f,m.brass,x,y+1.47,.491,.139,.039);
  }
  // A low relief of the river skyline is set into the blank end bay.
  const end=a-2.962, mid=1.458;
  box(f,m.brass,end,y+1.811,mid,.086,1.953,4.512);
  box(f,m.navy,end-.048,y+1.811,mid,.032,1.834,4.396);
  const tower=(d:number,h:number,w:number)=>box(f,m.brass,end-.077,y+1.433+h*.5,mid+d,.029,h,w);
  for (const [i,h] of [.31,.46,.344,.24,.623,.438,.991,.719,.472,.514,.347].entries()) {
    tower(-1.899+i*.371,h,.289);
  }
  tower(.325,1.114,.024);
  tower(1.711,1.148,.038);
  for (const [v,r] of [[1.946,.129],[2.36,.086]])drum(f,m.honey,end-.103,y+v,mid+1.711,r,.127,r);
  const wave=(i:number)=>f(end-.099,y+1.255+.066*Math.sin(i*1.442),mid-1.98+i*.396);
  for (let i=0;i<10;i++)line(wave(i),wave(i+1),m.pool,.039);
}

// Pujiang Cloud: a twisted glass surface at each mapped pavilion. Each
// diagonal strut terminates exactly at a roof node, even at the lifted tips.
function canopy({g,m,line,rod,drum}: Port, {f,a,b,first}:Hall) {
  const nx=first ? 24 : 20, nz=8;
  const node=(i:number,j:number) => {
    const u=i/nx, d=j/nz, s=u*2-1, v=d*2-1;
    const phase=Math.PI*(u+(first ? .07 : .21));
    const width=(b*2+3.184)*(1-.201*s*s+.073*Math.sin(2.7*phase));
    const along=(a+10.13)*s+v*(2.686-1.741*s*s)+2.416*Math.cos(phase);
    const across=b-.773-2.242*s*s-(1-d)*width;
    const y=11.697+(first ? 3.33 : 2.466)*Math.sin(phase)**2
      +1.546*Math.sin(phase*2.644-1.18)*v+1.247*v*v+.816*Math.sin(phase*3.32);
    return f(along,y,across);
  };
  for (let j=0;j<=nz;j++) {
    const row=Array.from({length:nx+1},(_,i)=>node(i,j));
    if (j<nz) ribbon(g,row,row.map((_,i)=>node(i,j+1)),m.glass);
    const edge=j===0||j===nz;
    for (let i=0;i<nx;i++) {
      const a=row[i],b=row[i+1];
      if (edge) line(a,b,m.shell,.239,.308);
      else rod(a,b,m.shell,.112,.179);
      if (edge) line(lift(a,-.166),lift(b,-.166),m.honey,.184,.083);
    }
  }
  for (let i=0;i<=nx;i++) {
    const rib=i%4===0;
    for (let j=0;j<nz;j++) {
      if (i===0||i===nx) {
        const p=node(i,j), q=node(i,j+1);
        line(p,q,m.shell,.258,.377);
        rod(lift(p,-.194),lift(q,-.194),m.honey,.184,.087);
      } else rod(node(i,j),node(i,j+1),m.shell,rib ? .258 : .103,rib ? .377 : .154);
    }
  }
  for (const i of (first ? [5,12,19] : [5,10,15])) for (const j of [2,6]) {
    const u=(i/nx*2-1)*(a-4.072), d=j===2 ? -b+5.724 : b-3.409;
    const head=f(u,roof+1.297,d);
    drum(f,m.shell,u,roof+.638,d,.312,1.311,.387,10);
    drum(f,m.steel,u,roof+.103,d,.566,.197);
    for (const s of sides) for (const t of sides) rod(head,node(i+2*s,j+t),m.shell,.241,.274);
  }
}

export function portHalls(port:Port) {
  for (const first of [true,false]) {
    const h=hallPlan(port,first);
    envelope(port,h);
    passengerHall(port,h);
    teaRoom(port,h);
    canopy(port,h);
  }
}
