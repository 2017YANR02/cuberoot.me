import * as THREE from 'three';
import { type Atelier, type Mat, pi, both } from './space-shanghai-bund-33-hall-kit';

// The gallery identifies formats and colours only, not a particular stock
// list. Individual leather bands, minute hands and cases read at close range.
function dial(k:Atelier,x:number,y:number,z:number,r:number,finish:Mat,face:Mat,detail=false,lean=0) {
  const {add,m}=k;
  const spin=(mat:Mat,g:THREE.BufferGeometry,u:number,v:number,d:number)=>{
    add(mat,g.rotateX(lean),x+u,y+v*Math.cos(lean)-d*Math.sin(lean),z+v*Math.sin(lean)+d*Math.cos(lean));
  };
  const sides=detail?20:10;
  add(finish,new THREE.CylinderGeometry(r,r,r*.422,sides).rotateX(pi/2+lean),x,y,z);
  const disc=new THREE.CircleGeometry(r*.863,sides);
  spin(face,disc,0,0,r*.224);
  const ink=face===m.silk?m.wenge:m.silk;
  for(const s of both){
    const length=r*(s===1?.707:.514);
    const hand=new THREE.PlaneGeometry(r*.068,length).rotateZ(-s*.98);
    spin(ink,hand,s*.414*length,.278*length,r*(s===1?.301:.261));
  }
  if(detail) {
    for(let i=0;i<12;i++) {
      const angle=i*pi/6;
      const tick=new THREE.PlaneGeometry(.041*r,r*(i%3?.087:.151)).rotateZ(-angle);
      spin(finish,tick,.714*r*Math.sin(angle),.714*r*Math.cos(angle),.243*r);
    }
  }
}

function wrist(k:Atelier,x:number,y:number,z:number,order:number,detail=false) {
  const {m,bar,add}=k;
  const band=[m.wenge,m.lacquer,m.aqua,m.maple,m.walnut][order%5];
  bar(m.walnut,x,y+.012,z,.113,.024,.143);
  add(m.silk,new THREE.CylinderGeometry(.053,.053,.096,8).rotateZ(pi/2).scale(1,1.23,1),x,y+.078,z);
  add(band,new THREE.CylinderGeometry(.055,.055,.022,10,1,true).rotateZ(pi/2).scale(1,1.22,1),x,y+.079,z);
  const r=order%3?.02:.019;
  dial(k,x,y+.115,z+.051,r,order%2?m.gold:m.crystal,order%3?m.silk:m.aqua,detail,-.605);
  if(detail) {
    bar(m.gold,x+r+.003,y+.115,z+.051,.008,.009,.008);
    for (const s of both)bar(m.gold,x+s*.012,y+.132,z+.041,.005,.014,.007);
  }
}

function vitrine(k:Atelier,w:number,d:number,base:number,h:number) {
  const {m,pane,bar,place}=k;
  for(const s of both){
    pane(0,base+h/2,s*d/2,w,h);
    place(s*w/2,base+h/2,0,pi/2,()=>pane(0,0,0,d,h));
    for(const t of both)bar(m.gold,s*w/2,base+h/2,t*d/2,.011,h+.019,.012);
    bar(m.gold,0,base+h,s*d/2,w,.013,.014);
    bar(m.gold,s*w/2,base+h,0,.013,.014,d);
  }
  pane(0,base+h,0,w,d,true);
}

function pedestal(k:Atelier,w:number,d:number,y:number) {
  const {bar,trim,m}=k;
  bar(m.wenge,0,.053,0,w-.042,.109,d-.054);
  bar(m.gold,0,.119,0,w-.069,.026,d-.067);
  bar(m.maple,0,y/2+.039,0,w-.112,y-.173,d-.094);
  for(const s of both) {
    bar(m.walnut,0,y/2,s*(d/2-.047),w-.19,y-.364,.016);
    trim(m.gold,0,y/2,s*(d/2-.032),w-.218,y-.394,.018,.014);
    bar(m.wenge,s*(w/2-.098),y*.5,0,.042,y-.169,d-.084);
  }
  bar(m.walnut,0,y-.081,0,w-.035,.072,d-.041);
  bar(m.wenge,0,y-.033,0,w,.056,d);
  bar(m.gold,0,y-.014,0,w+.008,.014,d+.007);
  bar(m.silk,0,y,0,w-.075,.012,d-.078);
}

export function flatCase(k:Atelier,x:number,z:number,angle:number,index:number,y=.93) {
  const {m,place,bar}=k;
  place(x,0,z,angle,()=>{
    pedestal(k,1.619,.688,y);
    vitrine(k,1.528,.601,y+.005,.328);
    bar(m.wick,0,y+.318,-.283,1.483,.014,.018);
    for(let j=0;j<4;j++) {
      const cx=(j-1.5)*.347;
      wrist(k,cx,y+.008,.011,index+j,index===0);
      bar(m.silk,cx,y+.014,.211,.14,.017,.056);
      k.matting(m.wenge,cx,y+.024,.209,.086,.006);
    }
  });
}

export function longCase(k:Atelier,x:number,z:number,yaw:number,clock:boolean) {
  const {m,bar,place,trim,pane}=k;
  place(x,0,z,yaw,()=>{
    const w=1.825;
    bar(m.walnut,0,.454,0,w,.91,.476);
    for(const s of both) {
      bar(m.wenge,s*.439,.479,.244,.814,.705,.032);
      trim(m.maple,s*.439,.476,.267,.747,.648,.026,.023);
      bar(m.gold,s*.13,.548,.288,.023,.147,.038);
    }
    bar(m.lacquer,0,1.909,-.204,w,2.031,.069);
    for(const s of both)bar(m.maple,s*.869,1.876,0,.092,2.059,.481);
    bar(m.gold,0,.942,0,w+.033,.048,.507);
    bar(m.wenge,0,2.903,0,w+.066,.162,.509);
    bar(m.maple,0,3.019,0,w+.134,.092,.591);
    bar(m.gold,0,3.082,0,w+.163,.036,.637);
    bar(m.wick,0,2.813,.116,w-.148,.023,.09);
    for(const s of both)bar(m.glow,s*.762,1.893,-.164,.019,1.776,.023);
    pane(0,1.904,.209,w-.123,1.914);
    if(clock) {
      for(const s of both) {
        const u=s*.364;
        bar(m.maple,u,1.199,.021,.486,.509,.312);
        bar(m.shale,u,1.48,.016,.34,.067,.206);
        bar(m.silk,u,1.65,-.043,.21,.291,.044);
        bar(m.gold,u,1.592,.002,.009,.159,.011);
        dial(k,u,1.684,.021,.024,m.gold,s===1?m.silk:m.aqua,true);
        k.ring(m.gold,u,1.715,.019,.007,.0014,.008,true,8);
        for (const t of both)bar(m.gold,u+t*.093,1.655,-.018,.004,.251,.006);
      }
    } else {
      for(let j=0;j<3;j++) {
        const ht=.999+j*.526;
        bar(m.silk,0,ht,0,1.598,.023,.322);
        for(let i=-1;i<=1;i++)wrist(k,.413*i,ht+.012,.028,j*3+i+1);
      }
    }
  });
}

function sconce(k:Atelier,x:number,y:number) {
  const {m,bar,disc,turn}=k;
  bar(m.gold,x,y,0,.103,.476,.062);
  bar(m.gold,x,y-.1,.144,.028,.032,.273);
  disc(m.gold,x,y-.051,.261,.09,.082,.09,1.32,10);
  turn(m.glow,x,y,.257,[[.132,-.011],[.143,.011],[.078,.262]],1,9);
  disc(m.gold,x,y+.265,.257,.084,.019,.084,.9,9);
}

// One former hearth was converted into a cabinet of leather straps.
// The other room retains a black mantel, gilt overmantel and sconces.
export function hearth(k:Atelier,x:number,z:number,strap:boolean) {
  const {m,place,bar,trim,pane}=k;
  place(x,0,z,-pi/2,()=>{
    bar(m.shale,0,.057,.267,2.34,.119,.728);
    bar(m.shale,0,.763,.083,2.166,1.303,.168);
    for(const s of both) {
      bar(m.shale,s*.937,.764,.317,.272,1.312,.331);
      bar(m.gold,s*.939,.741,.487,.149,.861,.013);
      bar(m.shale,s*.939,.751,.496,.124,.847,.015);
      for(const y of [.211,1.292])bar(m.walnut,s*.939,y,.316,.369,.159,.393);
      sconce(k,s*1.514,2.349);
    }
    bar(m.shale,0,1.404,.283,2.219,.153,.48);
    bar(m.gold,0,1.48,.282,2.283,.029,.511);
    bar(m.shale,0,1.538,.293,2.371,.091,.572);
    bar(m.mirror,0,2.602,.069,1.769,1.913,.043);
    trim(m.walnut,0,2.602,.111,1.991,2.121,.134,.067);
    trim(m.gold,0,2.602,.158,1.921,2.058,.083,.047);
    trim(m.gold,0,2.602,.131,1.764,1.881,.026,.055);
    for(let j=-5;j<=5;j++)k.mark(m.gold,j*.139,3.673+.065*Math.cos(j*.617),.135,.066,.091,.039);
    if(strap){
      bar(m.silk,0,.754,.19,1.485,1.085,.059);
      trim(m.maple,0,.758,.331,1.542,1.147,.067,.193);
      bar(m.wick,0,1.266,.331,1.369,.021,.071);
      for(let row=0;row<3;row++) {
        const h=.407+.348*row;
        bar(m.walnut,0,h-.155,.259,1.424,.041,.093);
        for(let j=-6;j<=6;j++) {
          const px=j*.104;
          const mat=[m.lacquer,m.walnut,m.ochre,m.aqua,m.wenge,m.maple][(row*5+j+6)%6];
          k.plane(mat,px,h-.059,.232,.029,.169);
          k.plane(mat,px,h+.083,.232,.028,.094);
          k.plane(m.gold,px,h+.137,.235,.035,.014);
        }
      }
      pane(0,.748,.394,1.402,1.024);
    } else {
      bar(m.wenge,0,.697,.19,1.438,1.055,.054);
      trim(m.gold,0,.706,.25,1.551,1.116,.043,.074);
      bar(m.gold,0,.548,.405,1.397,.047,.061);
      for(let i=-5;i<=5;i++)bar(m.shale,i*.122,.351,.405,.043,.409,.047);
    }
  });
}

// Representative 128 mm wide dome clocks on raised velvet stands. The
// handcraft motifs are original miniature reliefs after the opening themes.
// https://www.patek.com/en/collection/rare-handcrafts/20203m-001
export function domeCase(k:Atelier,x:number,z:number,angle:number,index:number) {
  const {m,place,bar,turn,disc,thread,mark,add}=k;
  place(x,0,z,angle,()=>{
    const mat=[m.crystal,m.aqua,m.grey][index];
    pedestal(k,.857,.691,1.012);
    vitrine(k,.777,.597,1.018,.576);
    disc(m.walnut,0,1.078,0,.157,.115,.157,.887,18);
    disc(m.gold,0,1.135,0,.146,.012,.146,1,18);
    disc(m.silk,0,1.181,0,.134,.084,.134,.848,18);
    place(0,1.223,0,0,()=>{
      disc(m.gold,0,.007,0,.064,.014,.064,.924,24);
      disc(mat,0,.081,0,.058,.136,.058,1,24);
      turn(mat,0,.147,0,[[.058,0],[.055,.021],[.042,.039],[.024,.052],[.006,.058]],1,20);
      for(const y of [.021,.141,.148])disc(m.gold,0,y,0,.06,.004,.06,1,24);
      for(let i=0;i<8;i++){
        const a=pi*(i+.5)/4;
        thread(m.gold,[.058*Math.sin(a),.019,.058*Math.cos(a)],[.058*Math.sin(a),.147,.058*Math.cos(a)],.002);
      }
      for(const s of both)place(0,0,0,s*1.118,()=>{
        if(index===0) {
          // Orange carp over a faceted crystal body.
          for(const t of both){
            const a=.081+t*.026;
            add(m.ochre,new THREE.IcosahedronGeometry(1).scale(.011,.022,.005).rotateZ(t*.442),0,a,.059);
            mark(m.gold,.011*t,a-.019,.059,.009,.01,.004);
            mark(m.wenge,-.005*t,a+.009,.063,.002,.002,.002);
          }
        } else if(index===1) {
          // An arch above the river, flanked by a flowering magnolia.
          for(let j=0;j<8;j++) {
            const q=(t:number):[number,number,number]=>[.024*Math.cos(t*pi),.043+.021*Math.sin(t*pi),.059-.004*Math.cos(t*pi)**2];
            thread(m.gold,q(j/8),q((j+1)/8),.0022);
          }
          thread(m.gold,[-.021,.043,.055],[.021,.043,.055],.0023);
          for(let j=-2;j<=2;j++)add(m.silk,new THREE.OctahedronGeometry(1)
            .scale(.005,.014,.005).rotateZ(j*.46),-.007*j,.103-.002*j*j,.059);
          mark(m.gold,0,.089,.059,.005,.009,.004);
        } else {
          // Peacock eye spots in translucent blue and gilt.
          for(let j=-1;j<=1;j++) {
            thread(m.gold,[0,.028,.058],[.015*j,.112-j*j*.012,.057],.0014);
            mark(m.aqua,.015*j,.112-j*j*.012,.059,.008,.015,.005);
            mark(m.gold,.015*j,.112-j*j*.012,.063,.004,.006,.003);
          }
        }
      });
      mark(m.gold,0,.205,0,.009,.0085,.009);
      dial(k,0,.081,.052,.044,m.gold,m.silk,true);
    });
    bar(m.wick,0,1.576,-.266,.726,.019,.021);
    bar(m.silk,0,1.035,.227,.187,.034,.077);
    k.matting(m.gold,0,1.053,.225,.113,.006);
  });
}

// A pair of world-time watches in an open presentation box. Use the case
// size of the 5130 family and the contrasting metals of the Shanghai pair.
// The outer scales are schematic. No miniature text or raster decals.
export function worldTimes(k:Atelier,x:number,z:number) {
  const {m,place,add,bar,trim}=k;
  place(x,0,z,pi/2,()=>{
    const h=.984;
    pedestal(k,1.522,.733,h);
    vitrine(k,1.439,.654,h+.007,.472);
    bar(m.wick,0,h+.455,-.302,1.378,.013,.017);
    bar(m.walnut,0,h+.056,-.052,.537,.097,.351);
    bar(m.gold,0,h+.096,-.052,.535,.008,.348);
    bar(m.aqua,0,h+.106,-.052,.513,.017,.326);
    bar(m.wenge,0,h+.053,.129,.081,.043,.011);
    bar(m.gold,0,h+.059,.136,.029,.013,.006);
    // The lid stops against its two hinges and leans slightly back.
    for(const s of both)bar(m.gold,.189*s,h+.109,-.229,.058,.026,.021);
    const tilt=-.154;
    const surface=(mat:Mat,w:number,t:number,d:number)=>{
      add(mat,new THREE.BoxGeometry(w,t,.011).translate(0,.165,d).rotateX(tilt),
        0,h+.107,-.227);
    };
    surface(m.walnut,.537,.335,0);
    surface(m.gold,.513,.311,.008);
    surface(m.silk,.495,.294,.016);
    for(const s of both) {
      const u=s*.124,met=s<0?m.crystal:m.gold,tone=s<0?m.wenge:m.lacquer;
      const y=h+.115;
      bar(m.maple,u,y+.017,-.047,.133,.029,.169);
      add(m.silk,new THREE.CylinderGeometry(.054,.054,.112,12).rotateZ(pi/2).scale(1,1.19,1),u,y+.082,-.051);
      add(tone,new THREE.CylinderGeometry(.056,.056,.021,14,1,true).rotateZ(pi/2).scale(1,1.19,1),u,y+.082,-.051);
      const a=-.441,r=.01975;
      place(u,y+.11,.001,0,()=>{
        dial(k,0,0,0,r,met,s<0?m.aqua:m.grey,false,a);
        add(m.silk,new THREE.RingGeometry(.0117,.0167,30).translate(0,0,.0046).rotateX(a));
        for(let j=0;j<24;j++) {
          const t=j*pi/12;
          const tick=new THREE.PlaneGeometry(.00086,j%6?.00241:.00329)
            .translate(0,.0141,.0049).rotateZ(-t).rotateX(a);
          add(j===0?m.petal:m.wenge,tick);
        }
        for(const t of both)for(const q of both)
          add(met,new THREE.BoxGeometry(.004,.007,.005).translate(t*.0117,q*.0172,.001).rotateX(a));
        bar(met,.0217,0,0,.006,.007,.006);
        bar(met,-.016,.013,-.002,.007,.004,.004);
      });
      // The hour and world-time scale are unobstructed at standing height.
      bar(m.silk,u,h+.027,.247,.153,.029,.063);
      trim(m.gold,u,h+.028,.281,.141,.024,.002,.003);
      k.matting(m.wenge,u,h+.043,.246,.091,.004);
    }
  });
}
