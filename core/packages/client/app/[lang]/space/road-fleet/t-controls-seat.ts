import * as THREE from 'three';
import { block, strip } from '../cybercab/interior-forms';
import type { RoadKit, VehiclePose, XYZ } from './kit';
import { pin, pivot, shell, type Section, type Trim } from './t-controls-forms';

// The CommandARM mounts to the suspended seat. Its small vertical travel is
// visual only. Keep the seat, belt, levers and display on the same stroke.
export function stroke(p:VehiclePose) {
  return Math.min(Math.abs(p.speed)/6,1)*(.005*Math.sin(p.metres*1.3)+.002*Math.sin(p.metres*4.4));
}

function cushion(parent:THREE.Group,hide:Trim['hide'],rows:Section[],n:number,roll:number) {
  const g=shell(parent,hide.material,rows,n,.55).geometry;
  const pos=g.getAttribute('position'), uv=g.getAttribute('uv');
  // Lay the hide out along the rolled nose, not just its projected length.
  const distance=[0];
  for(let j=1;j<rows.length;j++) {
    const [y,,d]=rows[j], [prev,,depth]=rows[j-1];
    distance.push(distance[j-1]+Math.hypot(y-prev,(d-depth)/2));
  }
  for(let i=0;i<pos.count;i++) {
    const j=i<rows.length*n ? Math.floor(i/n) : i<(rows.length+1)*n?0:rows.length-1;
    const [,w,d,,z=0]=rows[j],u=pos.getX(i)/w;
    if(i>=rows.length*n) {
      // The two flat end panels are plain leather, without perforations.
      uv.setXY(i,hide.padU(.10+.16*u),pos.getZ(i)/.084);
      continue;
    }
    const weight=Math.max(0,(z-pos.getZ(i))*2/d);
    const taper=Math.sin(Math.PI*j/(rows.length-1));
    const edge=Math.abs(u)*2;
    const bolster=roll*Math.exp(-(((edge-.79)/.22)**2));
    const seam=.007*Math.exp(-(((edge-.61)/.04)**2));
    pos.setZ(i,pos.getZ(i)-weight*taper*(bolster-seam));
    uv.setXY(i,hide.padU(u+.5),distance[j]/.084+.35);
  }
  g.computeVertexNormals();
}

export function seats(k:RoadKit,t:Trim) {
  const root=k.part('seats'), n=k.ride?12:32;
  const seat=pivot(root,[0,0,0]);
  k.animate(seat,p=>{seat.position.y=stroke(p);});
  const boot=pivot(root,[0,1.283,.815]);
  const folds:Section[]=[[0,.372,.342]];
  for(let i=0;i<6;i++) {
    folds.push([i*.037+.014,.404,.383],[i*.037+.027,.384,.361]);
    if(!k.ride) folds.push([i*.037+.032,.368,.345],[i*.037+.036,.370,.351]);
  }
  folds.push([.226,.377,.345]);
  shell(boot,k.rubber,folds,n,.34);
  k.animate(boot,p=>{boot.scale.y=1+stroke(p)/.226;});
  block(root,k.black,[0,1.264,.815],[.406,.048,.402],k.ride?0:.011);
  block(seat,k.black,[0,1.533,.815],[.441,.059,.414],k.ride?0:.017);
  if(!k.ride) {
    for(const s of [-1,1]) {
      const x=s*.17;
      block(root,k.black,[x,1.258,.813],[.056,.035,.532],.007);
      block(root,k.alloy,[x,1.281,.815],[.035,.014,.463],.004);
      for(const z of [.569,1.056]) pin(root,k.alloy,[x,1.275,z],[x,1.284,z],.011,6);
      // Parallel scissors, hinge pins and damper at the sides of the gaiter.
      for(const dir of [-1,1]) {
        const linkX=s*(.205+dir*.007);
        const arm=pivot(root,[linkX,1.396,.815],dir*.645);
        k.animate(arm,p=>{
          const lift=stroke(p)/2;
          arm.position.y=1.396+lift;
          arm.rotation.x=dir*Math.asin(Math.sin(.645)+lift/.169);
        });
        block(arm,k.black,[0,0,0],[.011,.031,.364],.005);
        for(const z of [-.169,.169]) pin(arm,k.alloy,[-.013,0,z],[.013,0,z],.012);
      }
      const axle=pin(root,k.alloy,[s*.191,1.396,.815],[s*.225,1.396,.815],.018,16);
      k.animate(axle,p=>{axle.position.y=1.396+stroke(p)/2;});
      pin(root,k.black,[s*.217,1.294,.987],[s*.217,1.429,.997],.014);
      pin(seat,k.alloy,[s*.217,1.409,.996],[s*.217,1.516,1.004],.008);
    }
    strip(seat,k.black,[[-.138,1.541,.63],[-.138,1.516,.53],[.138,1.516,.53],[.138,1.541,.63]],.009);
    block(seat,t.umber,[0,1.519,.534],[.156,.026,.038],.009);
    for(let i=0;i<3;i++) {
      const z=.68+i*.075;
      block(seat,t.umber,[-.232,1.551,z],[.053,.055,.071],.009);
      block(seat,k.black,[-.258,1.557,z],[.015,.026,.043],.006).rotation.x=i*.4-.4;
    }
  }

  const {hide}=t, count=k.ride?20:64;
  // Rotate the longitudinal cushion so the front side of both pads is -Z
  // locally. Both retain a rolled nose and a recessed centre.
  const base=pivot(seat,[0,1.625,0],Math.PI/2);
  cushion(base,hide,[
    [.543,.310,.042],[.551,.406,.095],[.571,.470,.146],[.612,.491,.168,0,-.008],
    [.684,.497,.172,0,-.006],[.765,.493,.156],[.864,.489,.139,0,.007],
    [.949,.483,.132,0,.009],[.998,.459,.121],[1.021,.364,.091],[1.03,.282,.025],
  ],count,.042);
  cushion(seat,hide,[
    [1.647,.309,.058,0,1.031],[1.685,.396,.12,0,1.034],[1.756,.456,.157,0,1.041],
    [1.849,.479,.163,0,1.048],[1.934,.468,.15,0,1.066],[2.027,.436,.137,0,1.089],
    [2.113,.437,.137,0,1.108],[2.184,.445,.131,0,1.12],[2.251,.427,.119,0,1.126],
    [2.287,.389,.104,0,1.127],[2.303,.316,.06,0,1.128],[2.307,.252,.027,0,1.128],
  ],count,.046);
  for(const s of [-1,1]) {
    pin(seat,k.alloy,[s*.081,2.294,1.127],[s*.081,2.369,1.136],.009,n);
    if(!k.ride) pin(seat,k.black,[s*.081,2.294,1.127],[s*.081,2.313,1.13],.016);
  }
  shell(seat,t.leather,[
    [2.338,.215,.062,0,1.136],[2.349,.267,.108,0,1.136],[2.381,.292,.126,0,1.136],
    [2.471,.304,.119,0,1.144],[2.503,.281,.101,0,1.15],[2.514,.228,.058,0,1.15],
  ],n);
  if(!k.ride) {
    for(const s of [-1,1]) {
      strip(seat,t.seam,[[s*.098,2.342,1.102],[s*.116,2.38,1.082],
        [s*.121,2.464,1.094],[s*.104,2.506,1.111]],.0012);
      strip(seat,t.umber,[[s*.165,1.655,1.056],[s*.222,1.804,1.085],
        [s*.198,2.043,1.133],[s*.198,2.22,1.166],[s*.155,2.293,1.161]],.0021);
    }
    const buckle=pivot(seat,[.249,1.693,.943],-.18,-.2,.06);
    block(buckle,k.black,[0,0,0],[.034,.125,.052],.008);
    block(buckle,t.red,[0,.062,0],[.03,.011,.045],.004);
    const latch=pivot(seat,[-.251,1.683,.942],-.27);
    block(latch,k.rubber,[0,0,0],[.016,.149,.045],.004);
    block(latch,k.alloy,[.01,.081,0],[.012,.05,.041],.003);
    block(latch,k.black,[.018,.086,0],[.006,.019,.024],.002);
  }
  // Pinched map pocket, including the dark opening visible from the chase
  // camera. Keep the lip attached to the suspended backrest in both LODs.
  const pocket=pivot(seat,[0,1.992,1.147],.17);
  const detail=k.ride?12:24;
  shell(pocket,t.leather,[
    [-.111,.257,.024],[-.089,.313,.04],[.076,.329,.069],[.104,.326,.071],
  ],detail,.52);
  shell(pocket,t.umber,[[.096,.332,.077],[.108,.332,.077]],detail);
  shell(pocket,k.black,[[.106,.299,.045],[.109,.296,.041]],detail);
  const arm=pivot(seat,[-.284,1.858,.853],.055);
  pin(arm,t.umber,[-.035,0,.178],[.086,0,.178],.041,n);
  shell(arm,t.umber,[[-.028,.049,.339,0,.018],[-.019,.065,.381],[.012,.072,.397]],detail,.3);
  shell(arm,t.leather,[
    [.009,.072,.394,0,-.005],[.024,.08,.403,0,-.005],
    [.048,.075,.384,0,-.003],[.055,.048,.334],
  ],detail,.3);

  // The teaching seat is folded to clear the entry steps and the wheel arch.
  const jump=pivot(root,[-.427,0,.905]);
  block(jump,t.umber,[0,1.485,.067],[.209,.49,.291],k.ride?0:.041);
  pin(jump,k.black,[-.104,1.738,.093],[.104,1.738,.093],.029,n);
  shell(pivot(jump,[0,1.892,.018],.34),t.stone,[
    [-.186,.138,.041],[-.154,.199,.079],[.141,.208,.089],[.173,.183,.077],[.186,.14,.045],
  ],detail,.48);
  shell(pivot(jump,[0,1.92,.151],.095),t.leather,[
    [-.203,.151,.049],[-.165,.215,.104],[.108,.212,.101],[.182,.191,.084],[.203,.149,.045],
  ],detail,.5);
  if(!k.ride) {
    for(const s of [-1,1]) {
      pin(jump,k.alloy,[s*.097,1.738,.093],[s*.109,1.738,.093],.015,16);
      const edge:XYZ[]=[[s*.075,1.76,-.066],[s*.087,1.853,-.043],
        [s*.086,2.005,.011],[s*.068,2.051,.039]];
      strip(jump,t.seam,edge,.0017);
    }
  }
}
