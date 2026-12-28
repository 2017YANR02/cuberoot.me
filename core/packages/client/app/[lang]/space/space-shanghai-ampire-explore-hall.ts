import * as THREE from 'three';
import { localFace, type Plan } from './space-shanghai-block';
import { entrance, gallery, upper, front, pi, sides, wellFront, landing, type AmpireRoom } from './space-shanghai-ampire-explore-kit';
import { bevel, doorway, pendant, swingDoor } from './space-shanghai-ampire-explore-joinery';

export const wingStart=1.967, wingEnd=11.644, galleryDoor=-4.883, wingBack=-7.924;
const hallFace=1.596;
const rear=-11.365;
const screenWidth=1.691;

// The axis meets the preserved stair between paired Ionic columns.
// The modest shaft taper is distinct from the red wooden newels.
function shaft(k:AmpireRoom,x:number,z:number) {
  const {m,box,cylinder,turn,rod}=k;
  const base=entrance;
  box(m.grit,x,base+.062,z,.483,.131,.483);
  turn(m.grit,x,base,z,[[.232,.122],[.233,.156],[.192,.19],[.211,.236],
    [.193,.271],[.181,.298],[.171,.368],[.157,3.223],[.163,3.252],
    [.191,3.268],[.189,3.301],[.165,3.323],[.192,3.364],[.21,3.428]],14);
  cylinder(m.grit,x,base+3.444,z,.19,.13,14,.23);
  box(m.grit,x,base+3.52,z,.486,.136,.401);
  for (const s of sides) {
    const cx=x+s*.193,cy=base+3.472;
    k.cast(new THREE.CylinderGeometry(.113,.113,.373,13).rotateX(pi/2),m.grit,cx,cy,z);
    for (const t of sides) {
      const edge=(i:number):[number,number,number]=>{
        const a=i*pi/5,r=.105-.0056*i;
        return [cx+s*Math.sin(a)*r,cy+Math.cos(a)*r,z+t*.189];
      };
      for (let i=0;i<14;i++) rod(m.stone,edge(i),edge(i+1),.016);
    }
  }
  box(m.stone,x,base+3.621,z,.623,.103,.504);
  box(m.grit,x,base+3.692,z,.691,.057,.571);
  box(m.red,x,base+3.906,z,.749,.382,.616);
}

function entranceReveal(k:AmpireRoom) {
  const {m,box,skin,part}=k;
  // Actual east portal has a fanlight centred at 2.915 m and a tunnel
  // depth of 1.045 m. Keep the 3 existing granite treads and both leaves.
  const outline:Plan=[[-1.77,.301],[-.921,.301]];
  const glass:Plan=[[-.901,2.887],[.901,2.887]];
  for (let i=0;i<=26;i++) {
    const a=pi*i/26;
    outline.push([-.921*Math.cos(a),2.915+.921*Math.sin(a)]);
    glass.push([.901*Math.cos(a),2.915+.901*Math.sin(a)]);
  }
  outline.push([.921,.301],[1.77,.301],[1.77,4.619],[-1.77,4.619]);
  skin(front,m.rust,outline,-1.084,.156);
  skin(front,m.glass,glass,-.935);
  k.cast(new THREE.TorusGeometry(.94,.044,5,23,pi),m.claret,0,2.915,-1.087);
  for (const s of sides) {
    box(m.red,s*.949,1.647,-1.079,.084,2.535,.114);
    part(front,m.red,s*.883,1.646,-1.021,.047,2.568,.127);
    box(m.dark,s*.42,2.905,-.943,.883,.093,.063);
  }
}

function hallPaving(k:AmpireRoom) {
  const {g,box,m}=k, top=entrance+.003;
  const diamonds=(x:number,z:number,s:number) =>
    g.add(new THREE.PlaneGeometry(s,s).rotateX(-pi/2).rotateY(pi/4),m.dark,[x,top+.001,z]);
  for (const s of sides) {
    for (const [off,w,mat] of [[.935,.048,m.dark],[1.255,.054,m.ink],[1.379,.047,m.dark]] as const)
      box(mat,s*off,entrance-.0037,-5.905,w,.011,9.801);
    for (let i=0;i<32;i++) diamonds(1.093*s,-1.187-i*.296,.078);
    for (let i=0;i<14;i++)for(let j=0;j<4;j++)
      diamonds(s*(1.041+j*.307),-11.199-i*.332,.075);
    box(m.dark,s*2.099,entrance-.002,-13.701,.046,.011,4.617);
    for(const dz of [-10.984,-8.343])box(m.dark,s*3.941,entrance-.003,dz,5.094,.012,.049);
  }
}

// Transverse corridor beyond the front rooms. Doors to non-public
// service spaces remain closed. No simulated access to the rear square.
function crossing(k:AmpireRoom,y:number,isUpper=false) {
  const {m,box,part}=k;
  const first=y===entrance, width=isUpper?3.25:6.61, h=isUpper?3.584:4.143;
  const middle=(rear+wingBack)/2, plaster=first?m.rust:m.plaster;
  const span=wingBack-rear;
  box(first?m.stone:m.oak,0,y-(first?.122:.017),middle,width*2,first?.244:.034,span);
  box(first?m.claret:m.plaster,0,y+h+.051,middle,width*2,.112,span);
  for(const s of sides) {
    box(plaster,s*(width+2.286)/2,y+h/2,rear-.071,width-2.286,h,.163);
    box(plaster,s*(width+.065),y+h/2,middle,.137,h,span+.251);
    const door=localFace(s*(width-.013),middle,s*pi/2);
    // Door leaves photographed at the upper ends of the cross corridor.
    const trim=first?m.claret:m.chalk;
    part(door,trim,0,y+1.469,0,1.572,2.946,.085);
    for (const t of sides) {
      part(door,first?m.dark:m.plaster,.36*t,y+1.277,.046,.687,2.446,.043);
      for (const [b,d] of [[.578,.795],[1.786,1.221]])
        bevel(k,door,trim,.36*t,y+b,.068,.548,d,.034,.027);
      part(door,m.brass,t*.087,y+1.078,.096,.038,.193,.08);
    }
    for (const [u,v] of [[.348,.076],[h-.22,.079],[h-.15,.074]]) {
      const mat=first?m.red:m.chalk;
      if (u<1) {
        const len=(span-1.572-.18)/2;
        for (const t of sides) box(mat,s*(width-.04),y+u,middle+t*(.786+len/2),.062,v,len);
      } else box(mat,s*(width-.04),y+u,middle,.062,v,span-.18);
      box(mat,s*(width+2.314)/2,y+u,rear+.024,width-2.314,v,.116);
    }
    if (!isUpper) {
      // The side arms end at the first set of doors. The outer offices
      // and the reinforced lift and service core are outside this study.
      const w=width-hallFace;
      box(plaster,s*(hallFace+w/2),y+h/2,wingBack+.044,w,h,.13);
      for (const v of [.109,h-.182])
        box(trim,s*(hallFace+w/2),y+v,wingBack-.03,w,.147,.099);
    }
  }
  if (isUpper) {
    box(m.plaster,0,y+h/2,wingBack+.04,width*2,h,.178);
    swingDoor(k,localFace(0,wingBack-.082,pi),y,1.832,false);
    pendant(k,0,y+h,middle,.444,.165);
    return;
  }
  if(first) {
    for (const s of sides) shaft(k,s*1.314,-10.542);
    box(m.claret,0,4.259,-10.542,3.812,.334,.511);
    box(m.red,0,4.134,-10.542,3.861,.11,.569);
    box(m.vermilion,0,4.102,-10.542,3.917,.049,.618);
  } else {
    box(m.carpet,0,y+.007,-9.468,3.514,.014,1.863);
    for (const s of sides) box(m.dark,0,y+.015,-9.468+s*.84,3.439,.003,.025);
  }
  for (const s of sides) pendant(k,s*4.674,y+h,middle,.442,.137);
  box(first?m.stone:m.oak,0,y-.052,(rear+wellFront)/2,4.583,.104,rear-wellFront);
}

function lobby(k:AmpireRoom,y:number) {
  const {m,box,flat,part}=k;
  const ground=y===entrance;
  const wall=ground?m.rust:m.plaster;
  const start=ground?-.952:-.304, end=wingBack, span=start-end, mid=(start+end)/2;
  const h=4.141;
  const floor=ground?m.stone:m.oak;
  box(floor,0,y-(ground?.122:.017),mid,2*wingStart,ground?.244:.034,span);
  box(wall,0,y+h+.037,mid,2*wingStart,.097,span);
  for (const s of sides) {
    const f=localFace(s*(wingStart+hallFace)/2,galleryDoor,-s*pi/2);
    const limits=[s*(galleryDoor-start),s*(galleryDoor-end)].sort((a,b)=>a-b);
    doorway(k,f,y,h,limits[0],limits[1],screenWidth,wingStart-hallFace,wall);
    swingDoor(k,f,y,screenWidth,true,ground);
    for(const [a,b] of [[start,galleryDoor+screenWidth/2],[galleryDoor-screenWidth/2,end]]) {
      box(ground?m.claret:m.chalk,s*(hallFace-.021),y+.121,(a+b)/2,.051,.231,a-b);
      box(ground?m.red:m.plaster,s*(hallFace-.057),y+.25,(a+b)/2,.062,.039,a-b);
    }
    for (const [v,u,w] of [[h-.247,.021,.084],[h-.139,.071,.109],[h-.052,.125,.062]])
      box(ground?m.red:m.chalk,s*(hallFace-u),y+v,mid,2*u+.016,w,span);
    if(!ground) {
      box(m.plaster,s*1.337,6.867,-.351,.794,4.146,.222);
      box(m.chalk,s*.948,6.764,-.378,.071,2.262,.29);
    }
    // Side panels frame a clear, open transverse entry, outside the
    // player path. A fixed doorhead stays above the walking envelope.
    const edge=localFace(s*1.195,end,0);
    flat(edge,m.glass,0,y+1.437,0,.779,2.856);
    for(const d of sides) part(edge,ground?m.dark:m.ink,.387*d,y+1.464,0,.042,2.917,.072);
  }
  if(!ground) {
    box(m.plaster,0,5.277,-.365,1.906,.838,.216);
    box(m.plaster,0,8.507,-.365,1.906,1.326,.216);
    box(m.chalk,0,5.692,-.39,1.986,.076,.31);
    flat(front,m.glass,0,6.7675,-.21,1.912,2.179);
  }
  box(wall,0,y+(h+2.901)/2,end,3.221,h-2.901,.204);
  box(ground?m.red:m.chalk,0,y+2.9,end,3.254,.086,.257);
  for (const z of [-2.603,-6.221]) pendant(k,0,y+h,z,.594,ground?.207:.161);
}

function precautions(k:AmpireRoom) {
  const {m,cylinder,box,rod}=k;
  // Two pairs of small fire extinguishers are visible at the feet of
  // the return stairs in photographs of the 2022 exhibition.
  for(const s of sides) for(const z of [-12.692,-12.935]) {
    const x=s*2.116;
    cylinder(m.red,x,entrance+.203,z,.079,.405,9);
    cylinder(m.vermilion,x,entrance+.422,z,.077,.045,9,.042);
    cylinder(m.brass,x,entrance+.469,z,.022,.059,7);
    box(m.ink,x-.048*s,entrance+.502,z,.126,.023,.037);
    rod(m.ink,[x,entrance+.486,z],[x-s*.092,entrance+.257,z],.016);
    box(m.paper,x-.078*s,entrance+.211,z,.009,.14,.077);
  }
}

export function halls(k:AmpireRoom) {
  entranceReveal(k);
  for (const y of [entrance,gallery]) {
    lobby(k,y);
    crossing(k,y);
  }
  crossing(k,upper,true);
  hallPaving(k);
  const depth=wellFront+17.976;
  k.box(k.m.stone,0,entrance-.119,wellFront-depth/2,4.583,.238,depth);
  k.box(k.m.claret,0,1.338,landing-.867,4.545,1.944,.108);
  precautions(k);
}
