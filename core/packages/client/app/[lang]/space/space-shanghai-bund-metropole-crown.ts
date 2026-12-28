import { localFace, type Face, type Plan, type Point } from './space-shanghai-block';
import {
  arch, at, cap, cornerWindow, cornice, course, eaves, gallery, indices, line, pitch, portal,
  second, setback, sides, terrace, top, wingEaves, type Metropole,
} from './space-shanghai-bund-metropole-kit';
import type { Bay, Elevations } from './space-shanghai-bund-metropole-facade';
import { brand } from './space-shanghai-bund-metropole-signs';

function crownDetail(k: Metropole, f: Face, x: number, y: number) {
  const {m,box,relief}=k;
  for (const s of sides) {
    for (const j of indices(3)) {
      const h=y+j*.163, v=.234+j*.054;
      relief(f,[[x,h],[x+s*v,h],[x+s*(v+.069),h+.157],[x,h+.157]],.041,.117,m.fin);
    }
  }
  box(f,x,y+.147,.141,.167,1.468,.157,m.ornament);
  box(f,x,y+.145,.226,.095,1.658,.073,m.fin);
  for (const j of indices(3)) box(f,x,y+.281+j*.196,.266,.063,.142,.031,m.letters);
}

// The outer two galleries are open to the sky. Recess the taller triplet
// above the central bays so its backing windows remain deep in shadow.
function towerFront(k: Metropole, e: Elevations) {
  const {m,box,plane}=k;
  const f=localFace(0,portal,0), main=localFace(0,.136,0);
  const bays:Bay[]=[[-cornerWindow.x,cornerWindow.width],[0,1.084],[cornerWindow.x,cornerWindow.width]];
  e.facade(main,7.48,bays,1,10,gallery,137,'front',(x,y)=>x===cornerWindow.x&&y===terrace);
  for (const s of sides) {
    const h=cornice-second-pitch;
    box(main,s*3.119,second+pitch+h/2,.141,1.235,h,.477,m.fin);
    k.uplight(main,s*3.119,8.625,.387,1.203,24.76,m.fin,24.76);
    box(main,s*2.374,second+pitch+h/2,.073,.266,h,.323,m.stone);
    box(main,s*2.548,second+pitch+h/2,.213,.091,h,.209,m.fin);
    box(main,s*2.27,second+pitch+h/2,.138,.071,h,.101,m.fin);
    box(f,s*3.723,26.046,-.209,.072,35.427,.402,m.stone);
  }
  const sill=gallery+.393;
  const openings=bays.map(([x])=>arch(x,sill,1.041,41.545,.52));
  e.screen(main,7.48,gallery,cornice,openings,m.stone,.994);
  for (const [x] of bays) {
    plane(main,x,39.347,-1.006,1.174,4.283,m.cool);
    for (const y of [38.171,40.264]) {
      box(main,x,y,-.923,1.074,1.672,.13,m.sash);
      plane(main,x,y,-.851,.935,1.493,m.silk);
      plane(main,x,y,-.843,.062,1.51,m.steel);
    }
    box(main,x,37.71,-.268,1.051,.032,.041,m.steel);
    for (const j of indices(7)) box(main,x+(j-3)*.142,37.496,-.281,.019,.442,.028,m.steel);
  }
  for (const j of indices(6)) {
    const x=(j-2.5)*.775;
    box(main,x,42.718,.104,.257,.234,.226,m.ornament);
    box(main,x,42.589,.067,.189,.097,.203,m.fin);
  }
  for (const j of indices(4)) crownDetail(k,main,(j-1.5)*1.462,41.574);
  box(main,0,42.848,.054,4.635,.088,.142,m.ornament);
}

function shoulders(k: Metropole, e: Elevations) {
  const {m,box,deck}=k;
  for (let i=5;i<setback.length;i++) {
    const {f,span}=course(setback[i],setback[(i+1)%setback.length]);
    const side=i===6||i===10, bend=i===5||i===11;
    const count=side?3:bend?2:Math.max(1,Math.round(span/2.2));
    const bays:Bay[]=indices(count).map(j=>[(j-(count-1)/2)*span/count,side?.984:1.136]);
    e.facade(f,span,bays,7,2,terrace,43*i,'setback');
    if (side||bend) {
      const openings:Bay[]=side?bays.map(([x])=>[x,1.102]):[[0,1.201]];
      e.openLoggia(f,span,openings,terrace,side?35.601:35.752,i===6);
      if (side) {
        const inside=at(f,0,-.294,Math.PI);
        for (const sign of sides) {
          const x=sign*span/6;
          box(inside,x,terrace+.488,.018,.108,.095,.052,m.ornament);
          box(inside,x,terrace+.538,.021,.089,.017,.045,m.glow);
          k.uplight(inside,x,terrace+.542,.002,.584,3.51,m.granite);
        }
      }
      const w=side?.271:.662;
      const x=(i<8?1:-1)*(span-w)/2;
      box(f,x,30.851,-.068,w,10.798,.441,m.fin);
    } else {
      const height=i===8?1.044:4.409;
      box(f,0,terrace+height/2,-.176,span,height,.342,m.stone);
      box(f,0,terrace+height,-.174,span,.058,.409,m.ornament);
      if (i!==8) {
        box(f,0,terrace+.373,-.353,span,.062,.138,m.ornament);
        box(f,0,terrace+3.703,-.35,span,.14,.137,m.fin);
      }
    }
  }
  deck(setback,terrace,m.paving);
  deck(cap,terrace+pitch-.142,m.cream,true);
  // The tiled roof gardens are service levels accessible from the hotel.
  // The eastern return includes a real door into the furnished guest room.
  for (let i=1;i<cap.length;i++) {
    const {f,span}=course(cap[i],cap[(i+1)%cap.length]);
    const n=i===4?4:i===3||i===5?1:2;
    const bays:Bay[]=indices(n).map(j=>[(j-(n-1)/2)*span/n,1.082]);
    if (i===2) {
      const lo=terrace, head=lo+2.371, gap=1.188, u=-1.029;
      const end=u+gap/2, edge=u-gap/2;
      for (const [a,b] of [[-span/2,edge],[end,span/2]]) {
        const mid=(a+b)/2;
        box(f,mid,lo+pitch/2,-.139,b-a,pitch,.271,m.granite);
        box(f,mid,lo+pitch/2,-.289,b-a-.002,pitch,.043,m.cream);
      }
      box(f,u,(head+lo+pitch)/2,-.139,gap,lo+pitch-head,.271,m.granite);
      box(f,u,(head+lo+pitch)/2,-.289,gap,lo+pitch-head,.043,m.cream);
      box(f,u,head,-.151,gap+.162,.09,.385,m.wood);
      box(f,u,lo+.016,-.136,gap,.026,.326,m.brass);
      box(f,u+gap*.5,head+.013,.079,2*gap+.252,.117,.186,m.sash);
      box(f,u+gap*.5,head+.024,.174,2*gap+.186,.032,.027,m.brass);
      for (const s of sides) box(f,u+s*gap/2,lo+1.179,-.132,.091,2.36,.378,m.wood);
      // The open glazed leaf is parked against the outside wall.
      box(f,u+gap-.01,lo+1.16,.098,gap-.064,2.296,.064,m.glass);
      for (const s of sides) {
        box(f,u+gap+s*(gap/2-.055),lo+1.16,.109,.056,2.297,.096,m.sash);
        box(f,u+gap,lo+1.16+s*1.116,.105,gap-.135,.066,.088,m.sash);
      }
      for (const j of indices(3)) box(f,u+gap,lo+.472+j*.681,.095,gap-.09,.032,.064,m.sash);
      const handle=u+gap/2+.113;
      for (const sign of sides) box(f,handle,lo+1.134+sign*.178,.171,.037,.033,.133,m.brass);
      box(f,handle,lo+1.134,.233,.034,.399,.036,m.brass);
      e.facade(f,span,bays,10,1,gallery,44,'setback');
    } else if (i===1) {
      const lo=terrace+.745, head=lo+1.551;
      e.screen(f,span,terrace,terrace+pitch,bays.map(([u,b])=>[
        [u-b/2,lo],[u+b/2,lo],[u+b/2,head],[u-b/2,head],
      ]),m.granite,.298,m.cream);
      for (const [u,w] of bays) e.glazing(f,u,lo,w,head-lo,-.172,m.glass);
      e.facade(f,span,bays,10,1,gallery,32,'setback');
    } else e.facade(f,span,bays,9,2,gallery,37+i*11,'setback');
    // Two upper storeys and moulded shoulders of the octagonal stair head.
    const slots:Plan[]=[];
    for (const [u,w] of bays) {
      for (const j of [0,1]) {
        const y=gallery+.57+j*2.66;
        slots.push([[u-w/2,y],[u+w/2,y],[u+w/2,y+1.536],[u-w/2,y+1.536]]);
        e.glazing(f,u,y,w,1.536,-.211,j?m.cool:m.silk);
      }
    }
    e.screen(f,span,gallery,cornice,slots,m.stone,.223);
    for (const s of sides) {
      box(f,s*(span/2-.328),(cornice+terrace)/2,.037,.636,cornice-terrace,.194,m.fin);
    }
    for (const j of indices(n+2)) box(f,(j-(n+1)/2)*(span-1.256)/(n+1),42.756,.095,.212,.243,.211,m.ornament);
    box(f,0,cornice-.061,-.071,span,.131,.379,m.stone);
  }
  deck(cap,cornice,m.roof);
}

function crown(k: Metropole, e: Elevations) {
  const {m,box,deck}=k;
  const mid:Point=[0,-5.269];
  const inset=(q:number):Plan=>cap.map(([x,z])=>[x*q,mid[1]+(z-mid[1])*q]);
  const head=inset(.826), capTop=inset(.744);
  const ledge=48.226;
  for (const i of indices(head.length)) {
    const {f,span}=course(head[i],head[(i+1)%head.length]);
    const n=i===0||i===4?5:1, w=n===5?.389:.442;
    const slits:Plan[]=[];
    for (const j of indices(n)) {
      const x=(j-(n-1)/2)*.782;
      const bottom=cornice+.195, high=ledge-.541;
      slits.push([[x-w/2,bottom],[x+w/2,bottom],[x+w/2,high],[x-w/2,high]]);
      k.plane(f,x,(high+bottom)/2,-.227,w+.036,high-bottom+.037,j%3===1?m.silk:m.cool);
      for (const level of indices(5)) box(f,x,bottom+.469+level*.823,-.17,w,.052,.06,m.sash);
      box(f,x,ledge-.316,.058,w,.326,.164,m.fin);
    }
    e.screen(f,span,cornice,ledge,slits,m.stone,.239);
    for (const s of sides) {
      box(f,s*(span/2-.371),(ledge+cornice)/2,.049,.732,ledge-cornice+.167,.301,m.fin);
    }
    const end=course(capTop[i],capTop[(i+1)%head.length]);
    box(end.f,0,(top+ledge)/2,-.139,end.span,top-ledge,.284,m.stone);
    if (i===0) brand(k,at(end.f,0,.078),top-1.082,.836,true);
  }
  deck(head,ledge,m.roof);
  deck(capTop,top,m.roof);
  // Recessed roof plant, screened from street level by the stacked cap.
  box(line,0,top+.077,-5.63,4.13,.152,4.617,m.roof);
  for (const j of indices(4)) box(line,1.14,top+.193,-6.5+j*.198,1.037,.111,.162,m.black);
  for (const s of sides) {
    box(line,s*1.711,top+.249,-4.776,.082,.329,.083,m.steel);
    box(line,s*1.716,top+.572,-4.772,.023,.489,.027,m.sash);
  }
}

function roofEquipment(k: Metropole) {
  const {m,box,plane,cyl}=k;
  const room=at(k.fuzhou.f,.128,-3.156);
  box(room,0,wingEaves+1.392,0,7.161,2.803,3.893,m.stone);
  box(room,0,wingEaves+2.842,0,7.249,.13,3.979,m.granite);
  for (const j of [-1,0,1]) {
    box(room,j*1.77,wingEaves+1.359,1.954,.674,1.413,.056,m.sash);
    plane(room,j*1.77,wingEaves+1.375,1.987,.583,1.251,j===0?m.lit:m.cool);
    box(room,j*1.77,wingEaves+1.626,2.001,.657,.048,.039,m.steel);
  }
  const f=at(k.fuzhou.f,5.175,-7.47);
  for (const s of sides) {
    const machine=at(f,s*4.89,-2.01);
    box(machine,0,wingEaves+.131,0,3.97,.243,2.538,m.black);
    box(machine,0,wingEaves+1.167,0,3.799,1.867,2.293,m.granite);
    for (const side of sides) {
      cyl(machine,side*.894,wingEaves+2.135,0,.698,.732,.132,m.roof);
      cyl(machine,side*.894,wingEaves+2.212,0,.579,.579,.05,m.steel);
      for (const j of indices(7)) {
        const u=(j-3)*.13;
        box(machine,side*.894+u,wingEaves+2.245,0,.039,.017,2*Math.sqrt(.567**2-u*u),m.roof);
      }
    }
    for (const j of indices(10)) plane(machine,0,wingEaves+.51+j*.133,1.154,3.649,.076,m.roof);
    for (const z of [1.86,2.256,2.646]) {
      cyl(machine,s*1.36,wingEaves+.67,z,.056,.056,1.346,m.roof,8);
      const u=-s*(z-1.168);
      k.bar(machine,[s*1.36,wingEaves+1.333,z],[u,wingEaves+1.333,z],.122,m.roof,true);
      k.bar(machine,[u,wingEaves+1.336,z],[u,wingEaves+1.336,1.117],.122,m.roof,true);
    }
  }
  const annex=at(f,3.422,-15.256);
  box(annex,0,wingEaves+1.212,0,7.664,2.433,8.443,m.stone);
  box(annex,0,wingEaves+2.491,0,7.772,.131,8.64,m.roof);
  for (const s of sides) for (const i of indices(3))
    box(annex,s*(.64+i*1.177),wingEaves+1.292,4.224,.688,1.112,.074,m.cool);
  const west=at(k.jiangxi.f,-2.93,-4.746);
  for (const i of indices(4)) {
    box(west,(i-1.5)*1.654,eaves+.816,0,1.52,1.627,2.549,m.roof);
    for (const j of indices(7)) plane(west,(i-1.5)*1.654,eaves+.497+j*.13,1.282,1.359,.055,m.black);
  }
}

export function tower(k: Metropole, e: Elevations) {
  towerFront(k,e);
  shoulders(k,e);
  crown(k,e);
  roofEquipment(k);
}
