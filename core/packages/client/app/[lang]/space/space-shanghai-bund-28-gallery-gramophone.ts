import { halfZ, pair, pi, type Frame, type Gallery } from './space-shanghai-bund-28-gallery-kit';
import type { Vec3 } from './space-state';

function horn(k:Gallery,f:Frame) {
  const {m}=k;
  f.tube(m.bronze,[[.131,.034,-.132],[.191,.069,-.131],[.227,.191,-.12],
    [.207,.247,-.112],[.172,.261,-.108],[.16,.281,-.098]],.023,9);
  // Roll the lip of the bell back over a dark interior, with alternating
  // ribs returning to the horn's narrow neck.
  const profile=[
    [.162,.281,-.098,.023],[.069,.317,-.076,.034],[-.126,.366,-.055,.069],
    [-.257,.424,-.022,.121],[-.32,.446,-.01,.172],[-.361,.461,0,.221],
    [-.368,.463,0,.217],[-.323,.448,-.01,.164],[-.264,.421,-.023,.109],
    [-.134,.367,-.056,.057],[.065,.315,-.076,.021],
  ];
  const rings=profile.map(([x,y,z,r])=>Array.from({length:20},(_,i):Vec3=>{
    const a=i*pi/10,scale=r*(i%2===0 ? .977:1);
    return [x+.322*Math.sin(a)*scale,y+.947*Math.sin(a)*scale,z+Math.cos(a)*scale];
  }));
  for(let i=1;i<rings.length;i++)f.join(i===6?m.brass:i>6?m.lead:m.bronze,rings[i-1],rings[i]);
  for (let i=0;i<20;i+=2)f.tube(m.brass,rings.slice(1,6).map(r=>r[i]),.003,4,false);
  f.tube(m.brass,[...rings[5],rings[5][0]],.006,5,false);
}

function player(k:Gallery,f:Frame) {
  const {m}=k;
  f.box(m.shade,0,.019,0,.463,.037,.388);
  f.box(m.teak,0,.085,0,.43,.096,.347);
  f.box(m.carving,0,.137,0,.477,.022,.391);
  for (const s of pair) {
    f.box(m.bronze,.19*s,.073,.17,.038,.104,.03);
    f.box(m.brass,.189*s,.116,.188,.043,.013,.015);
  }
  f.bevel(m.carving,0,.084,.175,.278,.067,.009,.008);
  f.spin(m.lead,-.018,0,.004,[[.153,.148],[.164,.151],[.167,.174],[.147,.18],[.003,.18]],20);
  for(const r of [.083,.117,.147])f.spin(m.black,-.018,0,.004,[[r,.181],[r-.004,.181]],20);
  f.spin(m.brass,-.018,0,.004,[[.041,.18],[.041,.183],[.006,.183],[.006,.196]],14);
  f.tube(m.bronze,[[.183,.157,-.062],[.164,.215,-.067],[.086,.223,.029],[.089,.188,.057]],.018,7);
  f.tube(m.brass,[[.224,.098,.084],[.279,.098,.084],[.279,.06,.15],[.316,.06,.15]],.007,6);
  f.tube(m.shade,[[.316,.06,.15],[.374,.06,.15]],.012,7);
  horn(k,f);
}

export function gramophone(k:Gallery) {
  const {m}=k;
  const f=k.frame(0,0,-halfZ+.364);
  f.box(m.teak,0,.761,0,1.938,.054,.548);
  f.box(m.shade,0,.714,0,1.781,.052,.478);
  f.box(m.teak,0,.643,0,1.768,.101,.477);
  for (const s of pair) {
    f.box(m.carving,s*.417,.647,.241,.803,.094,.021,true);
    f.bevel(m.teak,s*.417,.646,.252,.764,.086,.009,.008);
    f.tube(m.brass,[[s*.417,.646,.259],[s*.417,.646,.277]],[.011,.017],8);
    for(const sign of pair) {
      const x=s*.782,z=sign*.171;
      f.tube(m.teak,[[x,.001,z],[x,.031,z],[x*1.044,.071,z*1.184],[x*.983,.226,z],
        [x*.926,.446,z*.856],[x*1.033,.563,z*1.215],[x,.642,z]],[.031,.028,.039,.034,.029,.057,.05],8);
    }
  }
  player(k,f.at(-.323,.788,.009,-.155));
  f.spin(m.lilac,.376,.788,.015,[[.103,0],[.107,.011],[.136,.032],[.191,.077],
    [.182,.079],[.126,.038],[.078,.028],[.004,.022]],16);
  f.spin(m.brass,.376,.788,.015,[[.19,.075],[.191,.083],[.181,.083]],16);
}
