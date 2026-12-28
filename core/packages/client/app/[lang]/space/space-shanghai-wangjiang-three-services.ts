import * as THREE from 'three';
import { pi, paving, type Station } from './space-shanghai-wangjiang-three-kit';
import { partition } from './space-shanghai-wangjiang-three-envelope';
import type { Soffit } from './space-shanghai-wangjiang-three-roof';

export function passage(k:Station) {
  const {m,at,box,disc,rod}=k;
  // The service recess faces east. A continuous kick plate and a recessed
  // socket strip keep every machine behind the timber jamb.
  at(.81,paving,2.318,-pi/2,()=>{
    box(m.iron,0,1.013,-.446,5.438,2.022,.838);
    box(m.walnut,0,.059,0,5.437,.116,.064);
    for(const u of [-2.687,-1.764,-.921,.418,1.543,2.682])
      box(m.fir,u,1.02,.012,.068,1.994,.068);
    box(m.fir,0,1.992,.009,5.39,.053,.061);
    // Vending case with real shelves, dispensing throat and card reader.
    function vending(x:number,w:number,red:boolean) {
      at(x,0,0,0,()=>{
        const casing=red?m.red:m.zinc;
        box(casing,0,.992,-.017,w,1.831,.148);
        box(m.iron,-.075,1.259,.067,w-.224,1.191,.043);
        for(let row=0;row<5;row++){
          const y=.685+.229*row;
          const n=red?7:6;
          box(m.metal,-.075,y,.13,w-.238,.021,.091);
          for(let j=0;j<n;j++){
            const x=((j+.5)/n-.5)*(w-.261)-.074;
            const color=[m.green,m.red,m.gold,m.navy,m.paper,m.teal][(j+2*row)%6];
            disc(color,x,y+.085,.132,.037,.144,7,.032);
            disc(m.chalk,x,y+.167,.132,.018,.022,6);
            box(m.paper,x,y-.016,.182,.059,.017,.004);
          }
        }
        k.patch(m.pane,[-w/2+.054,.647,.19],[w/2-.206,.647,.19],
          [w/2-.206,1.868,.19],[-w/2+.054,1.868,.19]);
        for(const side of [-1,1]){
          box(casing,-.075+side*(w-.193)/2,1.251,.121,.047,1.26,.156);
          box(casing,-.075,1.251+side*.608,.123,w-.233,.041,.153);
        }
        box(m.amber,-.076,1.841,.15,w-.261,.018,.036);
        box(m.iron,w/2-.091,1.254,.074,.123,.264,.056);
        box(m.teal,w/2-.089,1.278,.111,.084,.144,.018);
        box(m.metal,-.025,.358,.068,w-.231,.199,.071);
        box(m.iron,-.025,.348,.111,w-.296,.137,.017);
      });
    }
    vending(-2.225,.846,false);
    vending(2.111,1.054,true);
    // Hot/cold taps and a drained bottle ledge.
    box(m.metal,-1.339,.426,0,.731,.729,.133);
    box(m.iron,-1.339,1.028,.017,.719,.498,.064);
    box(m.zinc,-1.339,1.533,.027,.735,.511,.119);
    box(m.metal,-1.339,.808,.083,.751,.056,.239);
    for(const side of [-1,1]){
      const x=-1.339+side*.164;
      rod(m.metal,[x,1.244,.111],[x,1.244,.031],.029);
      disc(m.metal,x,1.217,.111,.019,.059);
      box(side<0?m.red:m.navy,x,1.361,.097,.085,.045,.021);
    }
    for(let j=0;j<16;j++)box(m.iron,-1.657+j*.042,.838,.128,.009,.007,.103);
    // Twelve cubbies plus a centre control column.
    for(let i=0;i<4;i++)for(let j=0;j<3;j++){
      const x=-.675+.427*j, y=.312+.442*i;
      box(m.zinc,x,y,0,.409,.427,.134);
      box(m.iron,x+.143,y,.069,.021,.128,.019);
      box(m.navy,x-.138,y+.141,.07,.054,.037,.012);
    }
    box(m.navy,.576,1.017,0,.209,1.818,.102);
    box(m.teal,.574,1.182,.066,.133,.236,.029);
    for(let j=0;j<3;j++)box(m.zinc,.578,.955-j*.042,.057,.109,.018,.022);
    // Hanging umbrellas with bent handles suspended from the return rail.
    box(m.metal,1.105,.192,.048,.724,.102,.228);
    box(m.zinc,1.105,1.025,.084,.73,.079,.162);
    for(let j=0;j<6;j++){
      const x=.832+j*.106;
      disc(j%2?m.navy:m.teal,x,.663,.087,.015,.625,8,.046);
      disc(m.metal,x,1.007,.087,.009,.149,6);
      k.add(m.iron,new THREE.TorusGeometry(.03,.008,5,8,pi),x+.03,1.073,.087);
    }
    box(m.chalk,1.1,1.452,.008,.669,.424,.061);
    box(m.teal,1.1,1.448,.048,.595,.343,.023);
    for(const side of [-1,1])box(m.amber,side*1.395,2.021,.057,2.266,.021,.031);
  });
}

function sanitary(k:Station) {
  const {m,add,box,disc,rod,at}=k;
  const ceramic=(profile:[number,number][],z:number,ratio:number)=>{
    const points=profile.map(([r,y])=>new THREE.Vector2(r,y));
    add(m.chalk,new THREE.LatheGeometry(points,16).scale(1,1,ratio),0,0,z);
  };
  function wc(x:number,z:number){
    at(x,paving,z,pi/2,()=>{
      box(m.chalk,0,.564,-.193,.354,.491,.153,.03);
      box(m.metal,0,.813,-.202,.089,.013,.044);
      ceramic([[.113,.001],[.122,.122],[.15,.217],[.172,.302],[.174,.363],
        [.128,.369],[.123,.311],[.064,.162],[.022,.15]],.077,1.413);
      add(m.chalk,new THREE.TorusGeometry(.15,.026,6,16).rotateX(-pi/2).scale(1,.711,1.368),0,.388,.076);
      disc(m.zinc,0,.163,.077,.06,.008,10);
    });
  }
  function basin(x:number,z:number,angle:number){
    at(x,paving,z,angle,()=>{
      box(m.porcelain,0,.769,0,.596,.083,.427,.026);
      ceramic([[.137,.792],[.174,.815],[.205,.919],[.205,.926],[.188,.926],
        [.147,.855],[.049,.819]],.043,.713);
      disc(m.metal,0,.821,.042,.042,.016);
      disc(m.metal,0,.889,-.139,.021,.19);
      rod(m.metal,[0,.972,-.139],[0,.972,-.022],.028);
      rod(m.metal,[0,.974,-.024],[0,.943,-.024],.022);
      box(m.metal,0,.421,-.132,.052,.681,.06);
      box(m.iron,0,1.485,-.191,.507,.751,.044);
      box(m.metal,0,1.485,-.16,.47,.707,.023);
      box(m.amber,0,1.877,-.118,.471,.023,.078);
    });
  }
  return {wc,basin};
}

export function washrooms(k:Station,h:Soffit) {
  const {m,box,at,rod}=k,wall=partition(k,h);
  const {basin,wc}=sanitary(k);
  const dry=paving;
  // The two basins at the rear of each washroom face the opposite end.
  for(const z of [-.326,1.62])
    wall([3.789,z],[7.8,z],paving,.139,true);
  for(const [a,b] of [[-1.818,.061],[1.211,2.994]]){
    wall([3.789,a],[3.789,b],paving,.144,true);
  }
  wall([3.789,.061],[3.789,1.211],paving,.143,false,paving+2.118);
  // Open door to the third washroom. The changing shelf and emergency
  // pull are opposite the washbasin, outside the clear central floor.
  box(m.board,4.348,paving+1.021,1.162,1.078,2.033,.046);
  box(m.metal,4.803,paving+.94,1.116,.166,.032,.058);
  basin(4.359,-.036,0);
  wc(7.393,1.032);
  box(m.chalk,5.617,.989,-.002,1.023,.105,.504,.042);
  box(m.grey,5.617,1.061,.011,.929,.057,.402,.023);
  for(const x of [5.282,5.941])rod(m.metal,[x,.651,-.204],[x,.953,.197],.037);
  box(m.porcelain,7.601,.934,.091,.119,.658,.431,.046);
  box(m.chalk,7.444,.692,.091,.363,.105,.391,.038);
  for(const z of [.632,1.446]){
    rod(m.metal,[7.656,.819,z],[6.752,.819,z],.032);
    rod(m.metal,[7.656,.819,z],[7.656,.536,z],.032);
  }
  box(m.red,7.688,.734,.391,.046,.132,.116);
  rod(m.red,[7.658,.701,.39],[7.658,.228,.39],.012);
  for(const x of [4.34,5.049]){
    basin(x,-.626,pi);
    basin(x,4.797,pi);
  }
  // Four north stalls, two south stalls. Full-height walls are reserved
  // for the two rooms, leaving a free air path above the privacy doors.
  function stalls(z0:number,n:number,w:number) {
    for(let i=0;i<=n;i++){
      const z=z0+i*w;
      if(i!==n||z<5.006)
        box(m.porcelain,6.687,dry+1.076,z,2.037,1.855,.037);
      if(i===n)continue;
      const c=z+.5*w;
      wc(7.389,c);
      box(m.board,5.668,dry+1.079,c,.039,1.883,w-.049);
      box(m.metal,5.632,dry+1.074,c-.323,.057,.053,.104);
      box(m.teal,5.604,dry+1.074,c-.323,.011,.021,.029);
      for(const x of [5.731,7.377])k.disc(m.metal,x,dry+.073,z,.021,.151);
      box(m.iron,6.723,dry+.874,z+.054,.186,.116,.088);
    }
    box(m.zinc,5.67,dry+2.03,z0+n*w/2,.062,.05,n*w+.02);
  }
  stalls(-4.451,4,1.009);
  stalls(3.038,2,.983);
  for(let j=0;j<4;j++){
    const x=4.315+j*.931;
    box(m.chalk,x,.868,1.833,.351,.605,.257,.086);
    box(m.chalk,x,.621,1.984,.348,.174,.327,.061);
    box(m.metal,x,1.223,1.746,.078,.097,.064);
    if(j<3)box(m.porcelain,x+.46,1.022,1.958,.041,1.239,.523);
  }
  // Doorway symbols, placed on actual jambs beside the open vestibule.
  for(const [z,mark] of [[-.768,0],[1.982,1],[1.384,2]] as const){
    at(mark===2?3.693:2.39,paving+1.581,z,pi/2,()=>{
      box(m.chalk,0,0,0,.267,.241,.023);
      const ink=mark===0?m.red:m.navy;
      rod(ink,[0,.063,.008],[0,.063,.023],.043,12);
      box(ink,0,.004,.015,.042,.07,.017);
      if(!mark)k.patch(ink,[-.061,-.028,.029],[.061,-.028,.029],[0,.048,.029]);
      for(const d of [-1,1]){
        rod(ink,[d*.014,-.019,.021],[d*.014,-.082,.021],.017);
        rod(ink,[d*.016,.031,.021],[d*.052,-.016,.021],.016);
      }
      if(mark===2)k.add(ink,new THREE.TorusGeometry(.056,.009,5,14,pi*1.49).rotateZ(pi*.46),-.034,-.036,.043);
    });
  }
}
