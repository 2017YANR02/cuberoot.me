import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { localFace, wordmark, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { porteCochere } from './space-shanghai-south-stregis-arrival';
import { both, guestBay, guestLevel, hotel, pi, pitch, riverFront, rooms, terrace, type Hotel } from './space-shanghai-south-stregis-kit';
import { drawingRoom } from './space-shanghai-south-stregis-lobby';
import { riverRoom } from './space-shanghai-south-stregis-room';
import { spago } from './space-shanghai-south-stregis-spago';

// Foster + Partners / Heatherwick Studio, N3 Wanda Hotel level 01 and
// north elevation. Register the scaled drawing against the stepped OSM plot.
// Front height 55 m, rear 79 m before plant. Numbering of public floors
// does not match the number of repetitive glass bays visible from Pudong.
const wingRoof = 55.38;

function elevations(k: Hotel) {
  const { m, box, pane, at } = k;
  function face(x:number, z:number, turn:number, width:number, build:(span:number)=>void) {
    at(x,0,z,turn,()=>build(width));
  }
  // Broad stone openings at foot level, with nested bronze window liners.
  function hall(w:number, low:number, high:number, count:number, rows:number, pier:number, brass=false) {
    const h=high-low, y=(high+low)/2;
    for (const s of both) {
      box(m.stone,s*(w-pier)/2,y,-.29,pier,h-.002,.62);
      box(m.bronze,s*(w/2-pier-.087),y,-.157,.173,h-.012,.267);
    }
    const lintel=brass ? .78 : .58, clear = w-2*pier-.34, paneH=h-lintel;
    box(brass?m.bronze:m.stone,0,high-lintel/2,-.255,w-2*pier-.003,lintel,.567);
    pane(m.public,0,low+paneH/2,-.263,clear,paneH,Math.floor(w),Math.round(low)+46,count,rows);
    for(let i=1;i<count;i++) {
      const major=i%3===0;
      const x=(i/count-.5)*clear;
      box(major?m.bronze:m.frame,x,low+paneH/2,-.189,major ? .14 : .063,paneH,major ? .266 : .147);
      if (major && brass) pane(m.gold,x,low+paneH/2,-.027,.041,paneH-.13);
    }
    for(let i=1;i<rows;i++) {
      box(m.frame,0,low+i*paneH/rows,-.16,clear,.188,.219);
      box(m.bronze,0,low+i*paneH/rows+.038,-.043,clear,.042,.064);
    }
    box(m.frame,0,low+.146,-.18,clear,.29,.25);
    box(m.bronze,0,high-lintel-.076,-.07,clear,.15,.24);
    if (brass) box(m.trace,0,high-lintel-.16,-.054,clear-.2,.036,.066);
  }
  function podium(w:number, count:number, h=rooms, split=11.43) {
    hall(w,.03,split,count,3,Math.min(1.64,w*.111));
    hall(w,split,h,count,3,Math.min(1.3,w*.099),true);
  }

  // A shallow furnished reveal for the open curtains on the river side.
  // The sill, side walls and cove are visible at oblique viewing angles.
  function litBay(x:number,floor:number,w:number,hand:number) {
    const d=1.782;
    at(x,floor,-.22,0,()=>{
      pane(m.clear,0,1.5015,0,w,3.003);
      pane(m.silk,0,1.5015,-d,w,3.003);
      pane(m.lamp,hand*.208,1.781,-d+.018,w*.578,1.403);
      k.add(m.silk,new THREE.PlaneGeometry(w,d).rotateX(pi/2),0,3.003,-d/2);
      k.add(m.rug,new THREE.PlaneGeometry(w,d).rotateX(-pi/2),0,0,-d/2);
      for(const s of both) {
        at(s*(w/2-.006),0,-d/2,s*pi/2,()=>pane(m.walnut,0,1.5015,0,d,3.003));
        pane(m.rug,s*(w/2-.21),1.508,-.214,.419,2.99);
        pane(m.walnut,s*1.087,1.203,-d+.12,.092,2.405);
        pane(m.gold,s*1.247,1.721,-d+.16,.048,1.766);
        pane(m.trace,s*1.247,1.553,-d+.29,.31,.601);
      }
      pane(m.lamp,0,2.624,-d+.09,w-.012,.268);
      pane(m.bronze,0,2.813,-d+.11,w-.012,.103);
      pane(m.noir,hand*.231,.34,-.657,2.918,.68);
      pane(m.silk,hand*.231,.721,-.639,2.81,.194);
    });
  }

  // Dark spandrels alternate with recessed, individually addressed rooms.
  // Window UVs refer to the whole room, independent of the number of mullions.
  let seed = 0;
  function windows(w:number, count:number, rows:number, top:number,
    kind:'river'|'shoulder'|'garden'|'side'|'city'='side') {
    const high = top > 60, river = kind==='river', shoulder=kind==='shoulder';
    const corner=river ? riverFront.corner : high ? .89 : .81;
    const width=w-2*corner, h=top-rooms;
    const pitchX=river ? riverFront.pitch : shoulder ? 5.66 : width/count;
    const start=shoulder?-pitchX/2:-width/2;
    const end=start+count*pitchX;
    const recess=(x:number, span:number)=>{
      const divisions=Math.max(1,Math.round(span/1.43));
      box(m.spandrel,x,rooms+h/2,-.337,span,h,.171);
      for(let i=1;i<divisions;i++)
        box(m.frame,x+span*(i/divisions-.5),rooms+h/2,-.183,.054,h-.01,.148);
    };
    if (start+width/2>.01) recess((start-width/2)/2,start+width/2);
    if (width/2-end>.01) recess((end+width/2)/2,width/2-end);
    for (const side of both) {
      // The stepped reveals become narrower at the higher levels.
      const mid=rooms+(high?9:5)*pitch;
      box(m.stone,side*(w-corner)/2,(rooms+mid)/2,-.338,corner,mid-rooms,.881);
      box(m.stone,side*(w-corner)/2,(mid+top)/2,-.346,corner,top-mid-.002,.751);
      box(m.bronze,side*(width/2-.031),rooms+h/2,-.074,.09,h-.012,.263);
      pane(m.trace,side*(width/2+.04),rooms+h/2,.112,.082,h-.087);
    }
    const shaded = kind==='side' || kind==='city';
    for (let row=0;row<rows;row++) {
      const floor=rooms+row*pitch, last=row===rows-1;
      const y=floor+3.003, upper=last?top:floor+pitch;
      // The first levels carry deeper fins. The modelled guest room has
      // its own furnishings behind the full-height clear pane.
      box(m.spandrel,0,(upper+y)/2,-.309,width,upper-y-.003,.204);
      box(m.frame,0,y,-.124,width-.012,.076,.203);
      for(let bay=0;bay<count;bay++) {
        const x=start+(bay+.5)*pitchX;
        if (kind==='garden' && upper<wingRoof && x+pitchX/2<5.655) continue;
        const open=river && bay===guestBay && row===guestLevel;
        // Independent, repeatable curtain states break up long diagonal
        // runs across the seven bays of the taller wing.
        const address=Math.sin((bay+1)*12.9898 + (row+1)*78.233 + seed*16.12)*43758.5453;
        const state=address-Math.floor(address);
        if (!shaded && !open && state<.39) {
          litBay(x,floor,pitchX,row%2 ? -1 : 1);
          continue;
        }
        const draw=state>(shaded ? .59 : .54);
        const glass=open ? m.clear : draw ? m.bay : m.public;
        const id=seed+bay*11;
        const u=draw ? .187 : .018;
        pane(glass,x,floor+1.5015,-.22,pitchX,3.003,id+u,67+row*5+.032,1-u*2,.936);
        if (row>0 && (bay+row+seed)%4===0 && !open)
          box(m.frame,x,floor+.6,-.181,pitchX-.19,.041,.085);
      }
    }
    seed+=count+3;
    const divisions=kind==='side'?2:3;
    const extent=top-rooms;
    for(let i=0;i<=divisions*count;i++) {
      const x=start+i*pitchX/divisions;
      const primary=i%divisions===0;
      box(m.frame,x,rooms+extent/2,-.167,primary ? .168 : .071,extent-.022,.153);
      if (primary) {
        const mid=rooms+(high?9:5)*pitch;
        box(m.bronze,x,(rooms+mid)/2,-.013,.16,mid-rooms,.361);
        pane(shaded?m.gold:m.trace,x,(rooms+mid)/2,.193,.061,mid-rooms-.048);
        box(m.bronze,x,(mid+top)/2,-.03,.096,top-mid-.014,.229);
        if (!shaded) pane(m.trace,x,(mid+top)/2,.089,.046,top-mid-.062);
      } else pane(m.bronze,x,rooms+extent/2,-.086,.046,extent-.034);
    }
    if (!high) {
      box(m.stone,0,top-.271,-.273,w-.017,.541,.663);
      box(m.trace,0,top-.042,.079,w-.037,.068,.042);
    }
  }

  // River elevation and the shallower northern return behind the sign.
  face(riverFront.x,riverFront.z,0,riverFront.width,w=>{podium(w,16);windows(w,4,8,wingRoof,'river');});
  face(47.745,-5.9,0,8.77,w=>{podium(w,5);windows(w,1,8,wingRoof,'shoulder');});
  face(43.36,-3,-pi/2,5.8,w=>{podium(w,3);windows(w,1,8,wingRoof);});
  face(12.51,-.134,0,8.58,w=>podium(w,5,22.79,11.56));
  face(8.22,-12.73,pi/2,25.21,w=>podium(w,13,22.79,11.56));
  face(16.8,-12.72,pi/2,25.24,w=> {
    hall(w,22.79,rooms,15,1,1.05);
    windows(w,5,8,wingRoof);
  });
  face(52.13,-15.62,-pi/2,19.44,w=>windows(w,4,8,wingRoof));
  face(47.96,-25.34,pi,8.34,w=>windows(w,2,8,wingRoof));
  // The two wings join here. No second curtain wall inside the link.
  face(52.115,-26.17,-pi/2,1.66,w=>{
    box(m.spandrel,0,wingRoof/2,-.188,w,wingRoof,.324);
    box(m.bronze,0,wingRoof/2,-.016,.08,wingRoof,.153);
  });
  box(m.vent,30.29,(wingRoof+rooms)/2,-26.2,26.97,wingRoof-rooms,1.71);
  box(m.stone,12.49,22.694,-12.71,8.553,.2,25.109);
  box(m.stone,30.08,wingRoof-.23,-12.724,26.493,.45,25.196);
  box(m.stone,47.717,wingRoof-.238,-15.626,8.733,.462,19.396);

  // Taller slab, raised roof gallery and stepped People's Road pavilions.
  face(38.12,-27,0,43.12,w=>windows(w,7,13,terrace,'garden'));
  face(59.68,-38.49,-pi/2,22.98,w=> {
    podium(w,16,rooms,15.76);
    windows(w,5,13,terrace);
  });
  face(16.56,-38.49,pi/2,22.98,w=>{
    hall(w,22.78,rooms,14,1,1.1);
    windows(w,5,13,terrace);
  });
  face(38.12,-49.98,pi,43.12,w=>{
    hall(w,23.66,rooms,21,1,1.16);
    windows(w,8,13,terrace,'city');
  });
  face(8.22,-37.663,pi/2,24.66,w=>podium(w,12,22.79,10.68));
  face(55.997,-27,0,7.366,w=>podium(w,4));
  face(56.14,-49.98,pi,7.08,w=>podium(w,4,23.66,10.84));
  box(m.vent,12.395,22.62,-37.645,8.322,.326,24.59);
  box(m.vent,16.677,(22.79+rooms)/2,-26.165,.519,rooms-22.79,1.71);
  box(m.stone,38.14,rooms-.136,-38.453,42.947,.255,22.802);
  const edge=[8.22,18.74,28.49,39.18,46.12,52.6];
  const depths=[58.12,59.19,58.51,59.08,57.18];
  for(let i=0;i<depths.length;i++) {
    const a=edge[i], b=edge[i+1], d=depths[i], w=b-a;
    face((a+b)/2,-d,pi,w,width=>podium(width,i===3?4:6,23.66,10.88));
    box(m.stone,(a+b)/2,23.43,-(d+49.98)/2,w-.005,.458,d-49.99);
    if(i) {
      const step=Math.abs(d-depths[i-1]);
      box(m.stone,a,11.83,-(d+depths[i-1])/2,.371,23.65,step);
    }
  }
  face(52.6,-53.58,-pi/2,7.2,w=>podium(w,4,23.66,10.88));
  face(8.22,-54.05,pi/2,8.14,w=>podium(w,5,23.66,10.88));
}

function services(k: Hotel) {
  const { box, disc, m }=k;
  // The smaller front roof has low baffles and paired air handling units.
  box(m.vent,31.47,55.452,-15.69,22.64,.163,17.91);
  for (const s of both) {
    box(m.frame,31.47,55.84,-15.69+s*8.97,22.78,.96,.153);
    box(m.frame,31.47+s*11.3,55.84,-15.69,.153,.96,17.73);
    for (let i=0;i<3;i++) {
      const x=24.64+6.69*i, z=-15.67+s*4.16;
      box(m.vent,x,56.075,z,4.58,1.12,5.71);
      for (const side of both) {
        disc(m.frame,x,56.676,z+side*1.34,1.019,.126);
        disc(m.silver,x,56.76,z+side*1.34,.19,.084);
      }
    }
  }
  // The service stair and screened plant are set well behind the roof edge.
  box(m.vent,44.47,81.928,-40.325,14.57,5.218,12.28);
  box(m.frame,44.47,84.625,-40.325,14.81,.211,12.51);
  box(m.vent,47.844,85.912,-42.646,6.624,2.461,4.817);
  box(m.frame,47.844,87.212,-42.646,6.77,.196,4.984);
  for (let i=0;i<6;i++) {
    const x=21.6+2.66*i;
    box(m.vent,x,80.255,-42.82,2.524,1.93,4.84);
    disc(m.frame,x,81.24,-42.82,1.078,.144);
  }
  for (const s of both)
    box(m.silver,39.84,80.02,-36.11+s*.342,11.9,.421,.445);
}

export function bundStRegis(lots: Lot, material: MaterialFactory, font: Font) {
  const k=hotel(lots,material);
  const { g, m, box }=k;
  elevations(k);
  services(k);
  // The current sign sits offset towards BFC on the lower roof, not on
  // the tall slab. The original Wanda lettering was removed at reflagging.
  box(m.spandrel,25.51,54.014,-.027,14.15,2.184,.24);
  wordmark(g,localFace(25.51,.102,0),font,'ST REGIS',[0,54.065,0],13.43,1.675,m.sign,
    { depth:.164, weight:.015, spacing:.079, curveSegments:2 });
  porteCochere(k);
  drawingRoom(k);
  riverRoom(k);
  spago(k);
  return k.finishGroup();
}
