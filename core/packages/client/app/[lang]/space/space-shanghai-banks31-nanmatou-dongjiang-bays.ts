import { DoubleSide } from 'three';
import { pavementBottom, siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import {
  bayLevels, bayPitch, bayPosts, baysKey, bayStation, dividerLine, galleryPlan,
  galleryWall, loungeSeats, postLine, teeDepth,
} from './space-shanghai-banks31-nanmatou-dongjiang-plan';
import { stations } from './space-shanghai-banks31-nanmatou-gardens';
import { cycleShop, nanzhanAxis } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { Plot } from './space-xuhui-plot';

export const dongjiangBays:ShanghaiSite={
  key:baysKey,ways:[],requires:[cycleShop],
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(nanzhanAxis)(73,-23),'Dongjiang double tee').palette();
    const {box,point}=stations(p,nanzhanAxis);
    p.paint('red-walk',0x974c38,.026,.893,.06);
    p.paint('short-turf',0x51886b,.016,.843,.068);
    p.paint('tee-mat',0x228351,.014,.871,.054);
    p.paint('tee-wrap',0x136048,.056,.638,.058);
    p.paint('bank-screen',0x588071,.137,.595,.006).side=DoubleSide;
    p.paint('work-lamp',0xfff2ca,.105,.317,1.042);
    const xyz=(u:number,v:number,y:number):Vec3=>{
      const [x,z]=point(u,v);
      return [x,y,z];
    };
    const start=bayStation(0),end=bayStation(50),w=end-start,c=(start+end)/2;
    const ring=galleryPlan.map(q=>point(...q));
    const lip=ring.slice(0,-2);
    for (const [level,h] of bayLevels.entries()) {
      const roof=level===2;
      p.slab(level?'shell':'short-turf',ring,level?h-.317:pavementBottom,h);
      if (level===1) p.slab('short-turf',ring,h-.002,h+.011);
      p.line('shell',lip,h-.152,.144,.356);
      if (roof) {
        for (const [i,[x,z]] of lip.entries()) {
          if (i) p.stick('liner',lip[i-1],[x,z],h+.115,.318,.139);
          if (i%2===0) p.stick('liner',[x,z],point(bayStation(i*5),galleryWall),h+.036,.095,.148);
        }
        continue;
      }

      const cap=bayLevels[level+1]-.327;
      box('red-walk',c,-18.841,h+.007,w-.054,4.187,.027);
      // The red fire main hangs below two service ducts along the rear
      // passage. Only the column wraps come down to floor level here.
      box('liner',c,-17.424,cap-.077,w,.913,.217);
      p.beam('red-walk',xyz(start,-18.622,cap-.409),xyz(end,-18.622,cap-.409),.161,7);
      p.beam('liner',xyz(start,-18.175,cap-.331),xyz(end,-18.175,cap-.331),.094);
      for (const [i,u] of bayPosts.entries()) {
        box('shell',u,postLine,(h+cap)/2,.364,.422,cap-h+.082);
        box('tee-wrap',u,postLine,h+1.245,.424,.478,2.506);
        box('liner',u,postLine+.276,h+2.127,.717,.072,.328);
        box('shell',u,(galleryWall+teeDepth(i*2))/2,cap-.113,.462,galleryWall-teeDepth(i*2),.289);
        box('liner',u,-18.394,cap-.524,.116,.777,.086);
        if (i===0||i%3===0) {
          // Fan shrouds, hubs and blades on alternating support piers.
          const v=postLine-.417,y=h+2.292;
          box('liner',u,v,y,.546,.284,.535);
          for (let j=-2;j<=2;j++) box('panel',u,v-.141,y+j*.104,.506,.066,.043);
          box('shell',u,v-.19,y,.166,.066,.159);
        }
      }
      // Chairs face the field between the playing mats. Keep the red
      // passage behind the backrests completely open from end to end.
      for (const x of loungeSeats) {
        const v=postLine;
        box('plank',x,v,h+.479,.592,.55,.071);
        for (const side of [-1,1]) {
          const u=x+side*.269;
          for (const dz of [-1,1])
            p.beam('liner',xyz(u,v+dz*.292,h),xyz(u,v+dz*.21,h+.652),.044);
          box('plank',u,v,h+.673,.066,.544,.048);
        }
        for (let j=0;j<3;j++) box('plank',x,v+.221+j*.024,h+.727+j*.098,.586,.058,.075);
      }
      for (let i=0;i<=50;i++) {
        const u=bayStation(i),v=dividerLine(i);
        for (const t of [-1,1]) {
          const z=v+t*1.141;
          p.beam('liner',xyz(u,z,h+.018),xyz(u,z,h+1.142),.057,5);
        }
        box('panel',u,v,h+1.045,.053,2.298,.063);
        p.quad('bank-screen',xyz(u,v-1.128,h+.064),xyz(u,v+1.128,h+.064),
          xyz(u,v+1.128,h+1.018),xyz(u,v-1.128,h+1.018));
        if (i===50) continue;
        const x=u+bayPitch/2,z=dividerLine(i+.5);
        box('tee-mat',x,z,h+.042,1.746,2.28,.081);
        box('shell',x+.741,z-.083,h+.087,.12,.132,.029);
        box('liner',x+1.106,z-.183,h+.078,.427,.965,.142);
        if (i%2) {
          box('shell',x+1.111,z-.142,h+.16,.299,.752,.085);
          if (i%3===1)
            for (let j=0;j<6;j++) box('shell',x+1.183,z-.401+j*.117,h+.219,.071,.075,.061);
        }
        for (const t of [-1,1]) {
          const dz=z+t*1.084;
          box('panel',x,dz,cap-.074,1.243,.569,.164);
          box('work-lamp',x,dz,cap-.156,1.13,.458,.055);
          p.beam('liner',xyz(x-.601,dz,cap-.186),xyz(x+.601,dz,cap-.186),.036);
        }
        // Shallow service cupboards. Break the run with a handful of
        // wider, dark doorways into the clubhouse.
        const door=i%10===3;
        box(door?'liner':'shell',x,galleryWall-.066,h+1.813,bayPitch-.044,.154,3.547);
        box('panel',x,galleryWall-.168,h+1.614,bayPitch-.047,.062,.047);
        box('liner',x,galleryWall-.166,h+1.137,.039,.054,2.188);
        box('panel',x+.157,galleryWall-.227,h+1.067,.073,.121,.237);
        if (level) {
          const a=teeDepth(i),b=teeDepth(i+1);
          for (const y of [h+.109,h+.883])
            p.beam('tee-wrap',xyz(u,a+.133,y),xyz(u+bayPitch,b+.133,y),.078);
          p.beam('tee-wrap',xyz(u,a+.133,h-.027),xyz(u,a+.133,h+.941),.064);
        }
      }
      if (level) p.beam('tee-wrap',xyz(end,teeDepth(50)+.133,h),xyz(end,teeDepth(50)+.133,h+.933),.066);
    }
    return p.finish();
  },
};
