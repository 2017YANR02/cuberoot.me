import inscriptions from './space-shanghai-inscriptions.json';
import { court, front, hall, hallSide, porch, shaft, sides, tau, west, type Kit, type V } from './space-shanghai-bund-guild-kit';
import { basket, bracket, lintel, windows } from './space-shanghai-bund-guild-joinery';
import { backEave, backRidge, backRun, backTop, section } from './space-shanghai-bund-guild-roof';

function porchFrame(k:Kit) {
  const {m,span,box,column,inscription}=k;
  const high=4.102;
  for(const side of sides){
    const z=side*shaft;
    const cz=side*(shaft+hallSide)/2;
    column(porch,z,hall,4.773,.172,true);
    column(front,z,hall,4.777,.168,true);
    column(-8.616,z,hall,4.771,.177,true);
    windows(k,front,hall,cz,high-hall,hallSide-shaft-.235,6,1,'long');
    lintel(k,front,high+.187,cz,hallSide-shaft-.117,1,4,.232);
    span(m.wood,front-.203,front+.058,4.44,5.436,side*shaft,side*hallSide);
    box(m.red,front+.107,4.81,cz,.197,.108,hallSide-shaft);
    box(m.wood,-5.135,4.482,z,7.744,.288,.235);
    box(m.red,-4.611,4.72,z,6.607,.157,.195);
    for(let j=0;j<4;j++){
      const u=front+.268+.491*j;
      box(m.wood,u,4.833,z,.142,.256,.226);
      box(m.gold,u,4.787,z-side*.125,.057,.118,.048);
    }
    basket(k,porch+.137,4.625,side*2.216);
    // Projecting stone curbs to the four front steps.
    const xx=-1.125;
    m.stone.strut([xx,hall+.045,side*1.379],[xx+1.296,court+.047,side*1.379],.311,4,.161);
    box(m.pale,xx+1.293,court+.064,side*1.379,.089,.124,.284);
  }
  windows(k,front,hall,0,high-hall,2*shaft-.151,8,1,'passage');
  lintel(k,porch,4.795,0,5.981,1,7,.357);
  box(m.wood,porch+.116,5.162,0,.325,.177,6.601);
  box(m.wood,front,4.316,0,.292,.382,5.515);
  box(m.wood,front,5.47,0,.231,2.242,5.476);
  for(let j=-3;j<=3;j++)bracket(k,front-.075,4.287,j*.722,-1,true,.94);

  const x=front+.304, y=4.327;
  box(m.wood,x-.05,y,0,.127,.812,2.476);
  box(m.gold,x+.036,y,0,.076,.759,2.407);
  box(m.blue,x+.092,y,0,.054,.697,2.324);
  inscription(m.gold,inscriptions.bundGuildHalls,x+.118,y,0,2.121,.403,.025);
  for(const side of sides) {
    const zz=side*1.263;
    for(const yy of [y-.289,y+.289]) box(m.gold,x+.091,yy,zz,.042,.061,.188);
    for(let j=0;j<2;j++)box(m.gold,x+.032,4.82+j*.078,side*(.824+j*.111),.058,.246,.05);
  }

  // Exposed tiered coffering in the entrance bay.
  for(let j=0;j<4;j++){
    const length=1.876-.174*j, width=5.344-.268*j, h=5.042+j*.133;
    for(const side of sides){
      const v=-2.453+side*length/2;
      box(m.wood,v,h,0,.112,.102,width);
      box(m.wood,-2.453,h,side*width/2,length,.102,.103);
      for(let p=-3;p<=3;p++) {
        const z=p*width/7.94;
        box(m.red,v,h-.021,z,.24,.122,.076);
        box(m.gold,v+.103*side,h-.043,z,.052,.064,.081);
      }
    }
  }
  box(m.red,-2.453,5.539,0,1.424,.142,4.582);

}

function pendant(k:Kit,x:number,y:number,z:number,top:number,r:number) {
  const {m,lathe}=k;
  const low=y-.62*r, hi=y+.68*r;
  m.dark.strut([x,hi,z],[x,top,z],.027,6);
  lathe(m.opal,x,z,[[low,.155*r],[y-.2*r,.484*r],[y+.061*r,.532*r],[hi,.159*r]],12);
  for(let j=0;j<6;j++){
    const dx=Math.cos(j*tau/6)*r,dz=Math.sin(j*tau/6)*r;
    m.dark.chain([[x+.156*dx,low,z+.156*dz],[x+.493*dx,y-.2*r,z+.493*dz],
      [x+.536*dx,y+.061*r,z+.536*dz],[x+.161*dx,hi,z+.161*dz]],.018);
  }
  lathe(m.wood,x,z,[[low-.044,.018],[low-.013,r*.174],[low+.024,r*.187]],8);
  lathe(m.gold,x,z,[[y+.031*r,.541*r],[y+.071*r,.54*r]],12);
}

function rearFrame(k:Kit) {
  const {m,box,span,column}=k;
  span(m.plaster,west-.168,west+.168,hall,1.863,-hallSide,hallSide);
  span(m.wood,west-.122,west+.132,4.564,5.714,-hallSide,hallSide);
  windows(k,west,1.824,0,2.752,5.283,8,-1,'half');
  for(const sign of sides){
    const cz=sign*(shaft+hallSide)/2;
    windows(k,west,1.824,cz,2.752,hallSide-shaft-.208,6,-1,'half');
    for(const v of [shaft,hallSide])box(m.brick,west,3.258,sign*v,.396,4.949,.365);
    for(const [x,h] of [[-23.173,6.105],[-21.429,7.196],[-14.635,7.243],[-12.925,6.135],[-10.371,4.929]]){
      column(x,shaft*sign,hall,h,h>7?.209:.154);
      if (sign===1) box(m.wood,x,h+.052,0,.184,.173,2*shaft+.031);
    }
    for(const z of [shaft*sign,6.563*sign]) {
      box(m.wood,backRidge,6.91,z,7.486,.349,.242);
      box(m.red,backRidge,7.115,z,7.06,.101,.251);
      box(m.wood,backRidge,8.285,z,4.225,.236,.187);
      box(m.wood,backRidge,8.658,z,.178,2.218,.162);
      for(const d of sides){
        const x=backRidge+d*2.002;
        box(m.wood,x,7.813,z,.19,1.385,.159);
        m.wood.strut([backRidge+d*2.794,7.205,z],[backRidge+d*.951,8.226,z],.145,4,.21);
        m.red.strut([backRidge+d*6.578,5.166,z],[backRidge+d*3.383,6.863,z],.157,4,.23);
        // Stop the horizontal tie below the descending soffit.
        box(m.wood,backRidge+d*4.901,5.806,z,3.12,.208,.201);
      }
    }
    for(const x of [-10.5,-9.697,-8.551])box(m.wood,x,4.844,sign*4.719,.193,.216,3.836);
    box(m.wood,-9.392,4.7,shaft*sign,4.748,.289,.266);
    // Front bay: shallow, closely spaced boarding above the stone columns.
    box(m.wood,-6.06,4.804,shaft*sign,4.987,.25,.256);
    box(m.red,-6.259,4.842,sign*5.367,4.812,.115,.11);
    box(m.lit,-8.317,4.953,sign*3.259,.024,.041,6.366);
  }

  // Keep the rafters open. Closing the ridge-to-eave chord would cross
  // the concave field of tiles in the middle of each slope.
  for (const end of backRun) {
    const pt=(t:number,z:number):V=>[backRidge+(end-backRidge)*t,section(t,backTop,backEave)-.212,z];
    for(let i=0;i<=44;i++){
      const z=-6.622+i*13.244/44;
      m.wood.chain([pt(0,z),pt(.25,z),pt(.53,z),pt(.79,z),pt(1,z)],.063,4,false,.117);
    }
    for(const t of [.25,.48,.739,.965])m.wood.strut(pt(t,-6.781),pt(t,6.781),.191,8);
  }
  box(m.wood,backRidge,9.807,0,.299,.224,13.661);
  for(let j=0;j<47;j++){
    const theta=tau*j/14, v=-5.49+j*.236;
    const a:V=[backRidge+.158*Math.cos(theta),9.811+.124*Math.sin(theta),v];
    const b:V=[backRidge+.158*Math.cos(theta+.45),9.811+.124*Math.sin(theta+.45),v+.236];
    m.gold.strut(a,b,.027);
  }
  box(m.plaster,-6.291,5.035,0,4.976,.11,13.622);
  for(let i=-28;i<=28;i++) {
    const z=i*.236;
    m.wood.strut([-8.786,4.931,z],[-3.756,4.931,z],.052,4,.102);
  }
  for(const x of [-8.466,-6.349,-4.104])box(m.wood,x,4.751,0,.196,.223,13.622);
  for(const z of [-4.743,4.743])pendant(k,backRidge,4.989,z,9.702,.753);
  pendant(k,backRidge,5.221,0,9.716,1.038);
  // Paired small downlights on the front cross timber.
  for(const side of sides) {
    const x=-6.366,z=side*1.782;
    box(m.dark,x,4.585,z,.115,.14,.115);
    box(m.opal,x,4.501,z,.09,.037,.089);
  }
}

export function halls(k:Kit) {
  const {m,span,box}=k;
  span(m.paver,west-.266,front+.313,-.356,hall,-7.032,7.032);
  span(m.paver,front+.313,-1.145,-.354,hall,-3.564,3.564);
  for(const side of sides){
    const z=hallSide*side;
    const section=(a:number,b:number,h:number)=>{
      box(m.plaster,(a+b)/2,(h+hall)/2,z,b-a,h-hall,.414);
      box(m.brick,(a+b)/2,1.063,z,b-a,.591,.453);
      box(m.stone,(a+b)/2,.597,z,b-a,.493,.497);
    };
    section(west-.16,-10.488,5.26);
    section(-10.488,-8.831,5.417);
    section(-8.831,front+.213,5.036);
    box(m.plaster,front+.052,2.884,z,.426,4.479,.377);
    box(m.stone,front+.061,1.013,z,.517,.563,.436);
    box(m.dark,front+.199,4.158,z,.304,.056,.4);
    box(m.pale,front+.353,4.506,z,.681,.411,.392);
    box(m.red,front+.552,4.808,z,.896,.149,.37);
    box(m.flag,(front+.313-1.145)*.5,hall-.094,side*3.571,2.2,.187,.151);
    box(m.stone,-1.14,hall-.105,side*2.532,.122,.196,1.829);
  }
  for(let j=0;j<3;j++){
    const h=court+.16*(j+1);
    box(m.stone,-.124-j*.408,(h+court)*.5,0,.408,h-court,2.519);
    box(m.pale,.065-j*.408,h-.036,0,.055,.059,2.506);
  }
  // South-wall stele: preserve its modest scale and stone border without
  // conjecturally completing an inscription not legible in the survey.
  const tablet=-15.281;
  box(m.stone,tablet,2.299,6.528,1.344,1.946,.121);
  box(m.eaves,tablet,2.31,6.461,1.143,1.757,.067);
  for(const d of sides) {
    box(m.roll,tablet+d*.581,2.31,6.449,.061,1.879,.115);
    box(m.roll,tablet,2.31+d*.895,6.45,1.11,.063,.115);
    box(m.pale,tablet+d*.538,2.31,6.411,.017,1.702,.045);
    box(m.pale,tablet,2.31+d*.851,6.411,1.086,.017,.045);
  }
  porchFrame(k);
  rearFrame(k);
}
