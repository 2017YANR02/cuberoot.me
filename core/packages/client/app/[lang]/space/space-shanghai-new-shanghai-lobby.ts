import * as THREE from 'three';
import { localFace } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import { frontDoor as face, gallery, lobby, pi, signs, tau, type Kit } from './space-shanghai-new-shanghai-kit';
import { foliage, indoorTree, planter } from './space-shanghai-new-shanghai-planting';

const ceiling = gallery - .327;
const transit = lobby + 3.326;

function downlight({g,m}:Kit,x:number,y:number,z:number) {
  for(const [mat,r,h] of [[m.dark,.13,.008],[m.lamp,.094,.014]] as const) {
    g.add(new THREE.CircleGeometry(r,9).rotateX(pi/2),mat.material,[x,y-h,z]);
  }
}

// The JLL ground plan puts the long front desk opposite three entries.
// At either end the visitor turns around the core into the lift hall.
export function publicLobby(k: Kit) {
  const { m, box, fill, drum, ring } = k;
  fill(m.black,9.397,lobby-.039,-10.5,18.409,lobby,10.5);
  fill(m.stone,-37.24,lobby-.035,-13.26,9.398,lobby,13.26);
  // Flush joints in the polished granite run beneath the two inlaid rings.
  for(let i=-10;i<=10;i++) {
    const z=i*.973;
    m.ink.quad([9.397,lobby+.002,z],[9.397,lobby+.002,z+.012],
      [18.41,lobby+.002,z+.012],[18.41,lobby+.002,z]);
  }
  for(let i=-4;i<=4;i++) {
    const x=13.721+i*.973;
    m.ink.quad([x,lobby+.003,-10.5],[x,lobby+.003,10.5],
      [x+.012,lobby+.003,10.5],[x+.012,lobby+.003,-10.5]);
  }
  box(m.white,13.82,ceiling-.052,0,2.637,.116,20.725);
  for(let i=-5;i<=5;i++) box(m.alloy,13.82,ceiling-.113,i*1.55,2.623,.012,.034);
  for (const s of signs) {
    box(m.lamp,13.82+s*1.373,ceiling-.039,0,.092,.104,20.722);
    const z = s*13.475;
    box(m.black,12.296,lobby-.014,z,5.787,.028,5.95);
    box(m.ashlar,10.35,(lobby+ceiling)/2,s*14.88,1.699,ceiling-lobby+.014,3.224);
    // The side hall enters through this lower stone portal.
    box(m.stone,9.445,(transit+ceiling)/2,s*10.584,.36,ceiling-transit+.005,4.946);
    box(m.black,9.547,transit+.034,s*10.584,.192,.077,4.744);
    indoorTree(k,12.725,lobby,s*14.724);
    const u = s*9.142;
    ring(m.stone,13.721,lobby+.006,u,1.614,.174,48);
    for(let i=0;i<10;i++) {
      const a=i*tau/10;
      const p=(r:number):[number,number,number]=>[13.721+Math.cos(a)*r,lobby+.006,u+Math.sin(a)*r];
      m.alloy.strut(p(1.44),p(1.615),.011);
    }
    ring(m.brass,13.721,lobby+.007,u,1.434,.028,48);
    // The black pendants repeat the stepped saucer at the roof.
    drum(m.dark,13.721,ceiling-.602,u,.031,1.191,.031,8);
    drum(m.chrome,13.721,ceiling-.751,u,.273,.095,.259,14);
    drum(m.alloy,13.721,ceiling-.903,u,.164,.437,.155,12);
    for(let j=-1;j<=1;j++) drum(m.black,13.721,ceiling-.594+j*.112,u,.171,.044,.178,16);
    drum(m.black,13.721,ceiling-1.192,u,1.054,.174,.81,24);
    drum(m.alloy,13.721,ceiling-1.353,u,.793,.153,.588,24);
    drum(m.lamp,13.721,ceiling-1.471,u,.592,.092,.345,24);
    drum(m.dark,13.721,ceiling-1.63,u,.185,.242,.046,12);
    for(let i=-6;i<=6;i++) {
      downlight(k,13.82+s*2.798,ceiling,i*1.489);
      if(i%2===0) box(m.dark,13.82+s*1.788,ceiling-.014,i*1.489,.084,.031,1.161);
    }
  }
  reception(k);
  lifts(k);
}

function reception(k: Kit) {
  const { m, box, ring, drum, label }=k;
  const x=9.466;
  box(m.ashlar,9.316,(lobby+ceiling)/2,0,.273,ceiling-lobby+.021,16.431);
  for(const y of [lobby+.174,lobby+2.825,lobby+3.32,lobby+4.628]) {
    box(m.alloy,x,y,0,.043,.063,16.436);
  }
  box(m.white,x+.009,lobby+4.019,0,.088,1.335,1.536);
  ring(m.dark,x+.061,lobby+4.023,0,.592,.079,48,'x');
  for(let j=-2;j<=2;j++) {
    box(j===0 ? m.brass:m.dark,x+.067,lobby+4.058,j*.119,.051,1.041-.077*Math.abs(j),.078);
  }
  label(m.dark,face,'NEW SHANGHAI INTERNATIONAL TOWER',[0,lobby+3.063,x+.04],6.023,.208,.025);
  box(m.lamp,x+.083,lobby+2.761,0,.098,.061,4.202);
  box(m.chrome,x+.066,lobby+1.528,0,.095,2.344,3.706);

  // Translucent reception counter, transaction lip and service ledge.
  const desk=10.997;
  box(m.black,desk,lobby+.124,0,.744,.244,5.974);
  box(m.lamp,desk,lobby+.544,0,.791,.603,6.198);
  box(m.white,desk,lobby+1.031,0,.869,.403,6.221);
  box(m.stone,desk,lobby+1.259,0,.92,.063,6.31);
  box(m.brass,desk+.405,lobby+.269,0,.024,.051,6.203);
  for(const s of signs) {
    const u=s*5.34;
    box(m.alloy,x+.039,lobby+1.938,u,.081,1.245,3.437);
    box(m.navy,x+.084,lobby+1.939,u,.022,1.157,3.326);
    for(let col=-1;col<=1;col++) {
      const z=u+col*1.058;
      for(let line=0;line<6;line++) {
        const y=lobby+2.33-.154*line;
        const w=.788-.039*((line+col+6)%5);
        sheet(line ? m.alloy:m.white,face,y,y+(line ? .017 : .041),-z-.413,-z-.413+w,x+.102);
      }
    }
    box(m.vent,9.478,lobby+5.119,u,.06,.782,2.181);
    box(m.white,11.239,lobby+.267,s*3.795,.931,.531,1.206);
    box(m.ink,11.239,lobby+.531,s*3.795,.806,.022,1.093);
    for(let j=-1;j<=1;j++) foliage(k,11.237,lobby+.539,s*3.795+j*.343,.673,13);
    box(m.ink,10.624,lobby+1.414,s*1.921,.059,.246,.521);
    box(m.chrome,10.549,lobby+1.336,s*1.921,.13,.119,.081);
  }
  // Phalaenopsis in the small dark bowl on the desk.
  drum(m.navy,desk,lobby+1.429,0,.26,.258,.134,12);
  foliage(k,desk,lobby+1.55,0,.68,14);
  for(let j=0;j<5;j++) {
    const z = (j-2)*.119, h = lobby+1.963+.067*(j%3);
    m.leaf.strut([desk,lobby+1.55,0],[desk,h,z],.017);
    for(let i=0;i<5;i++) {
      const a=tau*i/5;
      m.red.quad([desk,h,z],[desk+.018,h+.045*Math.cos(a-.691),z+.045*Math.sin(a-.691)],
        [desk+.039,h+.093*Math.cos(a),z+.093*Math.sin(a)],
        [desk+.022,h+.048*Math.cos(a+.691),z+.048*Math.sin(a+.691)]);
    }
  }
  for (const s of signs) {
    const z=5.34*s;
    for(let j=-1;j<=1;j++) {
      const v=z+j*1.06;
      box(m.satin,x+.104,lobby+2.581,v,.047,.025,1.037);
      for(let i=0;i<4;i++) {
        const h=lobby+1.603+i*.208;
        box(m.ink,x+.105,h,v,.023,.037,.591+.067*((3+i+j)%4));
      }
    }
    box(m.satin,11.239,lobby+.099,s*3.795,.949,.159,1.212);
  }
  box(m.ink,11.369,lobby+.023,4.91,.528,.044,.867);
  box(m.chrome,11.371,lobby+.572,4.91,.101,1.071,.078);
  box(m.ink,11.424,lobby+1.312,4.91,.104,1.206,.734);
  box(m.navy,11.479,lobby+1.316,4.91,.014,1.112,.649);
  label(m.white,face,'360',[-4.91,lobby+1.579,11.491],.444,.174,.009);
  for(let i=0;i<5;i++) box(m.alloy,11.495,lobby+1.381-.081*i,4.91,.012,.017,.378-.037*(i%3));
}

function lifts(k: Kit) {
  const { m,box,fill,rect }=k;
  const x=1.618;
  const mid=(transit+lobby)/2;
  fill(m.stone,-7.894,lobby,-8.183,x-2.013,transit,8.183);
  fill(m.stone,x+2.013,lobby,-8.183,9.305,transit,8.183);
  fill(m.white,-10.37,transit,-13.258,9.456,ceiling+.038,13.258);
  for(const s of signs) {
    const f=localFace(x+s*2.015,0,s*pi/2);
    for(const h of [lobby+.39,lobby+1.591,lobby+2.776]) {
      for(let j=-2;j<=2;j++) {
        rect(m.satin,f,j*3.243-1.213,h,.013,.797,.016,.021);
        rect(m.satin,f,j*3.243+1.213,h,.014,.797,.016,.021);
      }
    }
    box(m.black,x+s*1.639,lobby+.006,0,.528,.012,16.377);
    box(m.lamp,x+s*1.498,transit-.136,0,.173,.091,16.521);
    box(m.alloy,x+s*1.73,transit-.13,0,.311,.289,16.572);
    for(let i=-2;i<=2;i++) {
      const u=i*3.243;
      rect(m.black,f,u,lobby+1.211,.044,1.609,2.438,.094);
      for(const t of signs) {
        rect(m.satin,f,u+t*.334,lobby+1.147,.111,.646,2.287,.073);
        rect(m.chrome,f,u+t*.779,lobby+1.316,.153,.085,2.632,.218);
      }
      rect(m.chrome,f,u,lobby+2.449,.149,1.445,.368,.197);
      rect(m.ink,f,u,lobby+2.464,.258,.475,.196,.041);
      rect(m.cove,f,u,lobby+2.464,.282,.199,.087,.018);
      rect(m.dark,f,u,lobby+.012,.175,1.646,.025,.344);
      rect(m.dark,f,u+.995,lobby+1.116,.078,.131,.477,.058);
      rect(m.lamp,f,u+.995,lobby+1.152,.113,.067,.074,.031);
    }
    box(m.stone,-.301,mid,s*13.283,20.213,transit-lobby+.018,.203);
    box(m.black,-.302,lobby+.111,s*13.172,20.213,.224,.046);
    for(let j=0;j<4;j++) box(m.satin,-.31,lobby+.698+j*.795,s*13.177,20.182,.009,.022);
    for(let i=-4;i<=4;i++) {
      box(m.satin,i*2.174,mid,s*13.174,.012,transit-lobby-.251,.02);
      box(m.alloy,i*2.117,transit-.006,s*10.856,.031,.015,1.763);
    }
    box(m.black,-.284,lobby+.004,s*8.392,19.254,.009,.148);
    for(let i=-4;i<=4;i++) {
      downlight(k,i*2.115,transit,s*9.716);
      downlight(k,i*2.115,transit,s*11.981);
      if (i%2===0) box(m.black,i*2.115,lobby+.006,s*10.889,.082,.012,4.683);
    }
    const panel=localFace(-3.82,s*13.167,s>0 ? pi:0);
    rect(m.brass,panel,0,lobby+1.688,.04,3.164,1.717,.082);
    rect(m.navy,panel,0,lobby+1.688,.09,3.081,1.636,.046);
    // A framed abstract landscape in the lift cross-passage.
    for(let j=0;j<18;j++) {
      const u=-1.494+j*.165;
      const h=.563+.25*Math.cos(j*.77)+.239*Math.sin(j*.342);
      rect(m.maple,panel,u+.084,lobby+.896+h*.5,.119,.157,h,.016);
      if(j%4===0) rect(m.red,panel,u+.093,lobby+1.219,.138,.128,.659,.017);
    }
    planter(k,7.85,lobby,s*12.391,1.899);
    box(m.black,x-3.759,lobby+1.245,s*8.193,.918,2.49,.045);
    box(m.alloy,x-3.759,lobby+1.2,s*8.243,.795,2.381,.072);
  }
  for(let j=-4;j<=4;j++) {
    downlight(k,x,transit,j*1.827);
    if (j%2===0) box(m.black,x,lobby+.005,j*1.827,.566,.011,.561);
    if(j%2) {
      box(m.satin,x,transit-.012,j*1.827+.344,.48,.028,.049);
      box(m.lamp,x,transit-.018,j*1.827-.344,.066,.041,.064);
    }
  }
}
