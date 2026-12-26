import { type Elevation, planter } from './space-xuhui-media-bays';
import type { Plants } from './space-xuhui-botany';
import { plaza, right } from './space-xuhui-survey';
import { gardenLevel } from './space-xuhui-media-campus';

// The bridge from Lumina lands higher than the second-floor garden.
// Independently pin its threshold instead of rounding to a nominal storey.
const landing=8.5;
const bridge={x:-178,z:410.976,width:4.8};

function screen(f:Elevation,w:number,h:number,large:boolean) {
  const n=Math.round(w/2.385);
  for(let i=0;i<n;i++){
    const x=w*(i/n-.5);
    const stride=w/n,centre=x+stride/2;
    // Recess the bronze soffit and its luminous bands behind the upper
    // glazing. The uninterrupted structural grid stays on the outside.
    f.sheet(large&&i%4===2?'lobby':'pane',x,x+stride,plaza-.083,7.492,0);
    f.sheet('curtain',x,x+stride,7.492,h,0);
    f.sheet(i%5===1?'pane':'chestnut',x,x+stride,7.36,h,-.94);
    f.block('brushed',x,12.08,-.49,.095,9.31,1.004);
    for(const y of [7.647,11.919,15.859]){
      f.block('brushed',centre,y,-.463,stride,.219,.917);
      f.block(i%3?'honey':'champagne',centre,y-.139,-.213,stride-.083,.061,.109);
    }
    for(const u of [-.34,0,.34])f.block('champagne',centre+u*stride,13.89,-.747,.067,3.631,.152);
    for(let j=0;j<5;j++){
      const y=(j+.77)*(h-plaza)/5;
      f.block('silver',x,y,.139,.088,.107,.116);
    }
    f.block('brushed',x,(plaza+h)*.5,.052,.061,h-plaza,.113);
  }
  for(let i=1;i<5;i++){
    const y=plaza+i*(h-plaza)/5;
    f.block('brushed',0,y,.038,w,.054,.093);
  }
}

function northLanding(front:Elevation) {
  // Transform the bridge centreline endpoint into the facade frame.
  // The paving, coping and both handrails terminate on the same plane.
  const dx=bridge.x-front.x,dz=bridge.z-front.z;
  const c=Math.cos(front.angle),s=Math.sin(front.angle);
  const depth=dz*c-dx*s;
  const f=front.side(dx*c+dz*s,0);
  f.block('liner',0,landing-.363,depth*.5,bridge.width+.242,.558,depth);
  f.block('granite-pavers',0,landing-.058,depth*.5,bridge.width+.219,.116,depth);
  f.side(0,.163).entrance(4.906,landing,3.47,4,'brushed');
  f.block('brushed',0,landing+3.825,.897,5.89,.242,2.23);
  f.block('honey',0,landing+3.698,1.836,5.117,.081,.168);
  for(const side of [-1,1]){
    const u=(bridge.width*.5-.06)*side;
    const end=(depth+.26)*.5,span=depth-.26;
    f.block('rail',u,landing+.682,end,.025,1.1,span);
    f.block('silver',u,landing+1.234,end,.092,.092,span);
    f.block('brushed',u,landing+.067,end,.16,.134,span);
    f.block('light',u-.098*side,landing+.099,end,.046,.051,span);
    f.block('silver',u-.15*side,landing+.967,end,.066,.066,span);
    f.block('brushed',u,landing+.662,.381,.093,1.163,.091);
  }
}

function marquee(west:Elevation) {
  const f=west.side(-1.258,.245);
  f.block('brushed',0,5.86,.09,26.74,11.877,.394);
  f.block('liner',0,3.224,.347,25.78,6.784,.399);
  f.side(0,.56).entrance(21.884,plaza,5.338,16,'brushed');
  for(let i=0;i<11;i++) {
    const u=(i-5)*2.323;
    f.sheet(i%4===3?'office':'chestnut',u-1.154,u+1.154,5.394,11.633,.293);
    f.sheet('curtain',u-1.154,u+1.154,6.98,11.628,.561);
    for(let j=-3;j<=3;j++){
      f.block('champagne',u+j*.303,9.171,.417,.055,4.54,.094);
    }
    f.block('honey',u,11.461,.475,2.227,.076,.128);
    f.block('champagne',u-1.16,8.487,.365,.092,6.304,.19);
  }
  // The suspended entrance is almost the full width of the lobby.
  const y=6.526;
  f.block('blade',0,y,4.199,25.848,.363,8.18);
  f.block('silver',0,y+.198,4.199,25.948,.108,8.236);
  for(let i=-5;i<=5;i++){
    for(let j=0;j<4;j++){
      f.block('canopy',i*2.327,y+.288,1.21+j*1.99,2.274,.088,1.938);
    }
    f.block('brushed',i*2.327,y-.158,4.109,.072,.18,8.135);
    f.block('light',i*2.327,y-.245,7.413,.684,.057,.101);
    for(const j of [1.49,4.17]){
      const [x,z]=f.at(i*2.327,j);
      f.p.pole('silver',x,z,y-.314,y-.118,.35,8);
      f.p.pole('light',x,z,y-.332,y-.282,.28,8);
    }
  }
  for(const s of [-1,1]){
    f.p.beam('brushed',f.pt(s*11.412,4.261,.67),f.pt(s*12.187,y,7.057),.31,4,.386);
    f.p.beam('silver',f.pt(s*11.946,10.759,.617),f.pt(s*12.207,y,7.462),.069,6);
    f.block('liner',s*12.217,2.215,1.111,.642,5.045,1.224);
    f.block('honey',s*12.217,2.988,1.729,.153,3.187,.113);
  }
  f.sign('honey','诺布中心',0,5.678,.592,5.798,.868,.072);
  for(let j=-4;j<=4;j++){
    f.block('brushed',j*2.38,plaza+.018,1.572,2.326,.031,1.905);
    for(let n=-4;n<=4;n++)f.block('fin',j*2.38+n*.221,plaza+.039,1.572,.071,.015,1.828);
  }
  // Flush lights define the sheltered drop-off without a raised kerb.
  for(let j=-10;j<=10;j++){
    const [x,z]=f.at(j*1.216,5.811);
    f.p.pole('brushed',x,z,plaza,plaza+.047,.243,8);
    f.p.pole('honey',x,z,plaza+.036,plaza+.061,.183,8);
  }
}

function street(f:Elevation,plants:Plants) {
  const p=f.p;
  p.slab('granite-pavers',[[-262.682,404.732],[-118.915,403.868],[-141.336,507.793],[-261.89,509.34]],-.837,plaza);
  p.slab('brushed',[[-258.45,404.751],[-247.71,404.647],[-225.43,417.371],[-225.29,446.144],
    [-246.4,457.137],[-262.252,457.37],[-262.296,450.26],[-247.31,449.831],[-232.83,441.894],[-233.103,421.62]],plaza-.051,plaza+.014);
  for(let i=0;i<10;i++)p.box('silver',-232.512,plaza+.038,421.62+i*2.15,.103,.047,1.317);
  for(const [x,z,w,d,n,h,a] of [
    [-244.748,432.06,23.674,13.13,5,6.482,right],
    [-216.61,408.53,17.21,2.604,2,5.41,.027],
    [-193.47,407.453,18.418,2.019,3,6.17,0],
    [-160.887,406.927,18.56,2.114,2,6.76,-.023],
    [-139.435,410.8,15.478,3.47,3,5.217,-.021],
    [-131.85,427.96,16.319,4.266,2,6.29,right+.216],
    [-223.441,411.44,10.366,1.612,1,4.44,.321],
    [-222.34,449.07,6.219,3.816,1,5.381,.112],
    [-259.15,432.448,28.023,3.542,4,6.847,right],
  ])planter(p,plants,x,plaza,z,w,d,n,h,a);
  for(const [x,z] of [[-238.611,423.63],[-238.664,432.77],[-238.9,440.88]])p.bench(x,plaza,z,right,3.749);
  for(let j=0;j<5;j++){
    const x=-215.83+j*21.02;
    p.lamp(x,plaza,405.066,right,5.33);
  }
  for(const s of [-1,1]){
    for(let j=0;j<7;j++){
      const x=-227.321+j*1.097,z=431.68+s*14.754;
      p.pole('brushed',x,z,plaza,plaza+.865,.184,8);
      for(const y of [.513,.706])p.pole('honey',x,z,plaza+y,plaza+y+.064,.196,8);
    }
  }
}

export function arrival(f:Elevation,plants:Plants,w:number,d:number,h:number){
  const p=f.p;
  p.paint('chestnut',0xa27452,.31,.416,.256);
  p.paint('canopy',0xe4ddc7,.284,.314,.315);
  const north=f.side(0,-d/2+1.64,Math.PI),west=f.side(-w/2+1.04,0,right);
  const east=f.side(w/2-1.04,0,-right),south=f.side(0,d/2-1.64);
  f.block('liner',0,h-.436,0,w-.029,.71,d-.064);
  f.block('silver',0,h-.716,0,w+.077,.156,d+.081);
  for(const face of [north,south,west,east]){
    const size=face===west||face===east?d-3.28:w-2.08;
    screen(face,size,h-.736,face===west);
    const n=Math.ceil(size/9);
    for(let i=0;i<=n;i++){
      const u=size*(i/n-.5),point=face.at(u,.412);
      // Shorter columns sit on the transfer beam over each doorway.
      const base=face===north&&Math.abs(point[0]-bridge.x)<3.23?landing+3.871:
        face===west&&Math.abs(u+1.258)<13.2?11.773:
        face===south&&Math.abs(u-4.03)<5.42?gardenLevel+4.5:plaza-.069;
      p.pole('brushed',...point,base,h-.671,.72,10);
    }
  }
  northLanding(north);
  marquee(west);
  const terrace=south.side(4.03,.314);
  terrace.entrance(9.125,gardenLevel,4.465,8,'brushed');
  terrace.block('liner',0,gardenLevel+4.881,1.318,12.603,.385,3.768);
  terrace.block('honey',0,gardenLevel+4.648,3.125,12.04,.083,.115);
  terrace.sign('honey','NORBULAND',0,gardenLevel+5.595,.275,7.745,.718,.061);
  for(let i=-5;i<=5;i++)terrace.block('champagne',i*1.076,gardenLevel+4.629,1.464,.058,.128,3.451);
  street(f,plants);
}
