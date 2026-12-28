import * as THREE from 'three';
import { onFace } from './space-shanghai-block';
import { postOffice, signs, type PostOffice } from './space-shanghai-bund-post-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The diagonal entrance facing Sichuan Road Bridge. Read the paired numbers,
// bronze cross bars and reliefs from the steps and the four lamps from across
// the street. Projecting depths are estimates against postalPortal's piers.
// https://ak-d.tripcdn.com/images/1mi17224x8zox563a02E8.jpg
// https://megapx-assets.dcard.tw/images/f4b521c4-bf7f-482e-8d53-669ff57af3e0/1280.jpeg
function transom({g, door, box, caption, m}: PostOffice) {
  // Raised digits sit on the lintel, whose front is at .757, above both
  // open leaves. The two addresses are read left to right from the steps.
  for (const s of signs) {
    const x = s*1.277;
    box(door,x,5.014,.768,.775,.207,.038,m.stone);
    caption(door,s<0 ? '258' : '250',[x,5.014,.784],.509,.158,m.gilding,.033);
    for (const side of signs) {
      box(door,x+side*.356,5.014,.793,.032,.184,.022,m.light);
      box(door,x+side*.302,5.014,.789,.018,.158,.02,m.light);
    }
  }
  box(door,0,5.135,.695,3.432,.043,.236,m.light);
  // The original transom supplies nine uprights, with narrower end panes.
  const bars = [-1.718,...Array.from({length:9},(_,i)=>(i-4)*.357),1.718];
  const rails = [5.232,5.684,6.136];
  for (const y of rails) box(door,0,y,.052,3.45,.04,.058,m.copper);
  for (let j=1; j<bars.length; j++) {
    const left = bars[j-1], right = bars[j];
    for (let i=1; i<rails.length; i++) {
      g.beam(door(left,rails[i-1],.047),door(right,rails[i],.047),.024,m.copper,.029);
      g.beam(door(left,rails[i],.055),door(right,rails[i-1],.055),.024,m.copper,.029);
    }
  }
}

function carvedBlocks({door, box, relief, disc, m}: PostOffice) {
  for (const s of signs) {
    for (const x of [s*1.996,s*3.508]) {
      // Three pendant leaves in each of the small panels interrupting the
      // dentil course. The top lip projects beyond the existing teeth.
      box(door,x,6.641,.82,.445,.323,.306,m.stone);
      box(door,x,6.492,.915,.511,.047,.173,m.light);
      box(door,x,6.802,.933,.491,.054,.178,m.light);
      for (const offset of [-.128,0,.128]) {
        const u = x+offset;
        relief(door,[[u,6.736],[u+.049,6.675],[u+.025,6.638],[u+.044,6.6],
          [u,6.534],[u-.044,6.6],[u-.025,6.638],[u-.049,6.675]],.97,.031,m.light);
        disc(door,u,6.685,1.004,.028,.018,m.stone,7);
        box(door,u,6.605,1.003,.012,.086,.015,m.stone);
      }
    }
    // Small fluted brackets below the four upper window capitals, behind
    // the museum lettering. Keep the glazing between the piers unobstructed.
    for (const x of [s*1.554,s*3.808]) {
      box(door,x,14.432,.486,.384,.558,.104,m.stone);
      box(door,x,14.149,.49,.428,.082,.162,m.light);
      for (const d of [-.126,0,.126]) {
        box(door,x+d,14.441,.55,.056,.493,.046,m.light);
        disc(door,x+d,14.085,.512,.042,.12,m.light,8);
      }
    }
  }
}

function corniceLamps({g, door, box, m}: PostOffice) {
  // The ledge ends at .9415 and its upper surface is at 7.0715.
  // Pitch each housing back towards the sign without adding scene lights.
  const y = 7.326, out = .741;
  const tilt = -Math.atan2(10.591-y,.324-out);
  for (const x of [-3.566,-1.189,1.189,3.566]) {
    box(door,x,7.09,out,.431,.042,.218,m.metal);
    for (const s of signs) {
      box(door,x+s*.192,7.216,out,.031,.241,.047,m.metal);
      g.beam(door(x+s*.157,y,out),door(x+s*.222,y,out),.055,m.metal,.055,true);
    }
    const plate = (w:number,h:number,d:number,z:number,mat:THREE.Material) => {
      const geo = new THREE.BoxGeometry(w,h,d).translate(0,0,z).rotateX(tilt);
      onFace(g,door,geo.translate(x,y,out),mat);
    };
    plate(.341,.228,.132,0,m.light);
    plate(.331,.217,.022,.072,m.metal);
    plate(.282,.168,.014,.087,m.lamp);
  }
}

export const postStreet: ShanghaiSite = {
  key: 'hongkouPostPortal',
  ways: [],
  requires: [11629370],
  build(lots,material,font) {
    const k = postOffice(lots,material,font);
    const name = 'Shanghai Post Office street entrance';
    k.m.gilding.name = name+' gilt lettering';
    k.m.stone.name = name+' carved blocks';
    k.m.light.name = name+' pale reliefs and casings';
    k.m.copper.name = name+' bronze transom grille';
    k.m.metal.name = name+' lamp brackets';
    k.m.lamp.name = name+' lamp lenses';
    transom(k);
    carvedBlocks(k);
    corniceLamps(k);
    const group = k.build();
    group.name = name;
    return group;
  },
};
