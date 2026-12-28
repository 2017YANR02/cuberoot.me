import * as T from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import { type Pool, front, back } from './space-shanghai-mandarin-pool-kit';

// Positive Z points towards the headboard of the reclining sunbed.
function lounger(k:Pool,tilt:number) {
  const {m,box,rod,add}=k;
  const c=Math.cos(tilt),s=Math.sin(tilt);
  for(const side of both) {
    const x=side*.371;
    rod(m.walnut,[x,.274,-.914],[x,.274,.947],.068,.079,false);
    rod(m.walnut,[x,.328,.241],[x,.328+.932*s,.241+.932*c],.047,.059,false);
    rod(m.brass,[x,.237,.813],[x,.281+.617*s,.242+.617*c],.021,.034,false);
    for(const z of [-.792,.836]) {
      box(m.walnut,x,.14,z,.066,.271,.071);
      box(m.brass,x,.026,z,.072,.041,.078);
    }
    add(m.steel,new T.CylinderGeometry(.032,.032,.027,8).rotateZ(pi/2),x+side*.038,.325,.256);
  }
  box(m.walnut,0,.298,-.335,.794,.041,1.151);
  box(m.towel,0,.396,-.335,.859,.157,1.176,.056);
  box(m.sand,0,.385+.453*s,.278+.453*c,.851,.172,.931,.07,-tilt);
  box(m.towel,0,.426+.749*s,.185+.736*c,.718,.162,.307,.068,-tilt);
  // Folded cover beneath the rolled towel, with the inner coil on each end.
  box(m.towel,0,.481,-.625,.606,.014,.442);
  add(m.towel,new T.CylinderGeometry(.086,.086,.577,12).rotateZ(pi/2),0,.57,-.71);
  for (const d of both) {
    add(m.sand,new T.RingGeometry(.041,.054,11).rotateY(d*pi/2),d*.2893,.57,-.71);
    add(m.sand,new T.RingGeometry(.012,.022,9).rotateY(d*pi/2),d*.29,.57,-.71);
  }
}

function guardSeat(k:Pool) {
  const {m,box,tube,rod}=k;
  for(const s of both) {
    const x=s*.279;
    tube(m.blue,[[x,.016,-.262],[x,.734,-.222],[x,1.612,-.216],
      [x,1.729,-.116],[x,1.726,.112],[x,1.589,.234],[x,.782,.324],[x,.016,.461]],.026,16);
    rod(m.blue,[x,.379,-.231],[x,.393,.392],.046);
    for(const z of [-.262,.46])k.disc(m.dark,x,.017,z,.041,.033,.041,.884,8);
  }
  for(let j=1;j<=4;j++){
    const y=j*.256;
    box(m.blue,0,y,.472-.154*y,.571,.047,.137);
    box(m.pearl,0,y+.024,.472-.154*y,.531,.008,.086);
  }
  box(m.blue,0,1.323,0,.539,.094,.467,.034);
  box(m.blue,0,1.553,-.203,.534,.469,.077,.036,-.069);
  for(let i=0;i<4;i++)box(m.pearl,0,1.467+.065*i,-.164-.004*i,.379,.014,.013);
  box(m.steel,0,.452,-.229,.563,.025,.025);
}

function buoy(k:Pool) {
  const {m,ring,box,add}=k;
  box(m.dark,0,.644,0,.062,1.29,.083);
  box(m.steel,0,.017,0,.567,.032,.386);
  box(m.steel,0,1.237,.049,.116,.023,.223);
  ring(m.orange,0,.888,.139,.292,.076,.292,true,27);
  ring(m.sand,0,.888,.139,.394,.008,.394,true,28);
  for(let i=0;i<4;i++) {
    const a=i*pi/2+.813;
    add(m.pearl,new T.TorusGeometry(.292,.079,6,3,.337).rotateZ(a-.168),0,.888,.139);
    box(m.towel,.375*Math.cos(a),.888+.375*Math.sin(a),.139,.06,.015,.017,0,0,a);
  }
}

function caution(k:Pool) {
  const {m,box,rod}=k;
  for(const s of both) {
    box(m.yellow,0,.276,.092*s,.284,.561,.019,0,.302*s);
    const z=s*.106;
    rod(m.dark,[-.077,.201,1.316*z],[.077,.201,1.316*z],.01,.01,false);
    for(const t of both)rod(m.dark,[t*.077,.201,1.316*z],[0,.36,.892*z],.01,.01,false);
    k.ball(m.dark,-.018,.293,z,.015,.015,.011,7);
    rod(m.dark,[-.017,.274,1.094*z],[.021,.241,1.191*z],.019,.019,false);
    rod(m.dark,[.024,.241,1.191*z],[-.042,.231,1.241*z],.012,.013,false);
  }
  box(m.yellow,0,.548,0,.286,.025,.049);
  box(m.dark,0,.55,.004,.155,.015,.052);
}

function artwork(k:Pool,rounded:boolean,s:number) {
  const {m,box,ball,patch}=k;
  box(m.deck,0,-.122,.196,1.118,.387,.786);
  box(m.shell,0,.116,.207,1.39,.116,.929);
  box(m.brass,0,.054,.214,1.207,.014,.834);
  if(rounded) {
    ball(m.pearl,-s*.071,.302,.236,.492,.172,.272,15,.041,.086*s);
    ball(m.pearl,.116*s,.518,.186,.326,.141,.256,14,-.173,-.222*s);
    ball(m.pearl,.055*s,.684,.178,.191,.102,.149,12,0,.116*s);
  } else {
    const form=[[.018,.013],[.256,.015],[.327,.064],[.392,.154],[.466,.377],
      [.471,.445],[.416,.422],[.336,.284],[.219,.184],[.021,.138]];
    patch(m.pearl,23,form.length-1,(u,v)=>{
      const [r,h]=form[Math.round(v*(form.length-1))];
      const a=2*pi*u;
      return [r*Math.sin(a)+s*h*.195,.165+h*(1+s*.445*Math.sin(a)+.156*Math.cos(2*a)),
        .228+.682*r*Math.cos(a)];
    });
    k.disc(m.pearl,0,.304,.227,.064,.071,.062,.818,10);
  }
}

export function deck(k:Pool) {
  const {m,place}=k;
  for(const [i,x] of [5.716,7.474,11.413,13.186,16.437,18.203,21.463,23.242,28.445,30.211].entries()){
    place(x,0,19.269,0,()=>lounger(k,.589+.142*Math.sin(i*1.618)));
    if (i%2===0)place(x+.883,0,18.974,0,()=>{
      k.disc(m.walnut,0,.197,0,.178,.394,.183,1.271,10);
      k.disc(m.deck,0,.414,0,.261,.049,.261,1.015,12);
      k.disc(m.pale,.068,.531,0,.033,.19,.033,.929,8);
      k.disc(m.blue,.068,.635,0,.025,.026,.025,1,8);
    });
  }
  for(const s of both) {
    const z=s<0?front:back;
    for(const t of both) {
      const x=t<0?10:27.456;
      place(x,0,z,s<0?0:pi,()=>artwork(k,s>0,t));
    }
    const x=s<0?14.069:25.389,y=s<0?6.851:19.366,a=s<0?0:pi;
    place(x,0,y,a,()=>guardSeat(k));
    place(x+.821,0,y,a,()=>buoy(k));
    place(s<0?5.575:31.926,0,s<0?7.322:17.948,s*pi/2,()=>caution(k));
  }
}
