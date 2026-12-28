import { CylinderGeometry, ExtrudeGeometry, Path, Shape } from 'three';
import { block, counterclockwise, front, length, onFace, scaled, sides, type Face, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';

// China Unicom, 185 Yulin Road. The 12 m in the snapshot is a fallback.
// https://www.openstreetmap.org/way/1352905201 gives six footprint points.
// https://www.sohu.com/a/191271167_99909300 identifies the 23-storey office.
// https://cn.front-sci.com/index.php/ems/article/download/5739/5641 pp. 2–3
// places the office east of the 23.7 m, 2800 m² per floor annex (bankD10).
// https://www.bailoutong.com/listing/show-1338.html images 1–3 show the
// twelve pale fins, stepped shoulders, red knot, porte cochere and rill.
// Floor pitches, setbacks, estimated 99 m crown, plant and lighting are
// scaled from those elevations and the 50.46 m southeast frontage.
const way = 1352905201;
const base = 9.2, junction = 23.7;
const levels = [base, 12.825, 16.45, 20.075, junction,
  ...Array.from({ length: 17 }, (_, i) => junction + 4.1 * (i + 1))];

function plane(m: Members, at: Face, left: number, right: number, lo: number, hi: number, d: number) {
  m.quad(at(left,lo,d), at(right,lo,d), at(right,hi,d), at(left,hi,d), lo,left,hi,right);
}

// Six lobes in three raised pieces, proportioned from the carrier's mark
// https://res.mall.10010.cn/mall/ves/images/topics-icon.png
function knot(at: Face, steel: Members, y: number) {
  const centre = new Shape();
  centre.moveTo(0,2.5);
  for (const s of [1,-1]) {
    const phase = s===1 ? 0 : Math.PI;
    centre.absarc(s,2*s,1.06,phase+.75*Math.PI,phase-.25*Math.PI,true);
    centre.lineTo(.5*s,0);
    centre.absarc(s,-2*s,1.06,phase+.25*Math.PI,phase-.75*Math.PI,true);
    centre.lineTo(0,-2.5*s);
    const hole = new Path();
    hole.moveTo(0,.49*s);
    hole.lineTo(-.63*s,1.12*s);
    hole.absarc(-s,2*s,.36,phase-3*Math.PI/4,phase-7*Math.PI/4,true);
    for (const [x,h] of [[-.5,2],[-.89,1.61],[-.4,1.12],[0,1.51],[.4,1.12],[.89,1.61],[.5,2]]) {
      hole.lineTo(x*s,h*s);
    }
    hole.absarc(s,2*s,.36,phase+.75*Math.PI,phase-.25*Math.PI,true);
    hole.closePath();
    centre.holes.push(hole);
    solid(steel,at,[8.35,y+s*.18,.19],[6.15,.11,.42]);
  }
  const ear = new Shape();
  ear.absarc(3,0,1.06,.75*Math.PI,-.75*Math.PI,true);
  for (const [x,h] of [[2,-.5],[1.62,-.88],[1.12,-.38],[1.5,0],[1.12,.38],[1.62,.88],[2,.5]]) {
    ear.lineTo(x,h);
  }
  ear.closePath();
  const hole = new Path();
  hole.absarc(3,0,.36,.75*Math.PI,-.75*Math.PI,true);
  hole.lineTo(2.49,0);
  hole.closePath();
  ear.holes.push(hole);
  return [centre,ear,ear].map((part,i) =>
    new ExtrudeGeometry(part,{depth:.28,bevelEnabled:false,curveSegments:5})
      .rotateZ(i===2 ? Math.PI : 0).scale(.79,.79,1).translate(8.35,y,.342));
}

export const bankD09: ShanghaiSite = {
  key: 'bankD09', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Yulin Road Unicom tower', [1277.05,-449.8], lots, material);
    const footprint = counterclockwise(outline(way));
    const tower = footprint.slice(0,4);
    const stone = new Members(g,exteriorFinish(finish('cream limestone',0xd9c9aa,.09,.54,.114),'ashlar'));
    const pane = new Members(g,regentGlass(finish('blue curtain',0x5f7889,.28,.18,.018)));
    const liner = new Members(g,finish('blue grey backing',0x516779,.36,.34,.033));
    const frame = new Members(g,finish('dark pressure bars',0x273640,.5,.37,.028));
    const metal = new Members(g,finish('satin aluminium',0x929c9c,.62,.32,.051));
    const amber = new Members(g,finish('occupied offices',0xffd5a3,.14,.45,.76));
    const lamp = new Members(g,finish('opal light',0xfff0cc,.12,.27,1.72));
    const red = new Members(g,finish('vermilion channels',0xc31429,.23,.34,.43));
    const leaf = new Members(g,finish('clipped shrubs',0x485f2c,.02,.82,.021));

    // Top datum matches the neighbouring annex. Extend the plinth down
    // through the -1 m terrain, including below the drop-off paving.
    g.extrude({points:scaled(footprint,.999)},-.435,.454,frame.material);
    // Retain the exact jogs on the party line. Only the storeys above
    // the annex continue across them on a single curtain-wall chord.
    sides(footprint,(a,b,i,w) => {
      const at = front(a,b), half = w/2;
      if (i>=3) {
        plane(stone,at,-half,half,0,junction,0);
        if (i!==4) solid(frame,at,[0,.377,.032],[w-.08,.72,.083]);
      } else if (i!==2) {
        plane(stone,at,-half,half,0,base,0);
        solid(frame,at,[0,.404,.036],[w-.04,.78,.1]);
        const bay = w/8;
        for (let j=1; j<7; j++) {
          const u = (j-3.5)*bay;
          solid(frame,at,[u,4.78,.088],[bay-1.08,6.79,.19]);
          plane(liner,at,u-bay/2+.66,u+bay/2-.66,1.54,8.02,.181);
          plane(pane,at,u-bay/2+.63,u+bay/2-.63,1.52,8.05,.222);
          for (const s of [-1,0,1]) solid(metal,at,[u+s*bay*.196,4.79,.244],[.064,6.59,.144]);
          solid(frame,at,[u,5.45,.252],[bay-1.17,.133,.061]);
        }
      }
    });

    const cap = (plan: Plan, y: number) => {
      g.extrude({points:scaled(plan,.998)},y-.15,.162,metal.material);
    };
    cap(footprint,base);
    cap(tower,junction);

    function offices(plan: Plan, first: number, last: number, bays: number) {
      sides(plan,(a,b,i,w) => {
        const at = front(a,b), half = w/2, pitch = w/bays;
        const start = i===3 && !first ? 4 : first;
        const bottom = levels[start], top = levels[last];
        // One outer skin. Behind it, shutters and groups of lit rooms
        // sit at different depths from the repeated spandrel bands.
        plane(pane,at,-half,half,bottom,top,0);
        plane(liner,at,-half,half,bottom,top,-.81);
        for (let j=1; j<bays; j++) {
          const u = pitch*j-half;
          if (first) {
            frame.quad(at(u-.031,bottom,.039),at(u+.031,bottom,.062),at(u+.031,top,.062),at(u-.031,top,.039));
            continue;
          }
          solid(frame,at,[u,(bottom+top)/2,.022],[.061,top-bottom-.027,.116]);
        }
        for (let k=start; k<last; k++) {
          const lo=levels[k], hi=levels[k+1];
          plane(liner,at,-half,half,hi-.86,hi,-.055);
          for (const h of [lo+.69,hi-.873,hi-.22]) {
            plane(frame,at,-half,half,h-.035,h+.035,.051);
          }
          solid(frame,at,[0,lo+.076,.019],[w-.15,.129,.141]);
          // Recessed sill and head returns join the window linings to
          // the pressure bars and support the partial office blinds.
          for (const h of [lo+.65,hi-.868]) {
            frame.quad(at(-half+.92,h,-.835),at(-half+.92,h,.017),at(half-.92,h,.017),at(half-.92,h,-.835));
          }
          for (let j=1; j<bays-1; j+=2) {
            const code = (j*31+k*43+i*17+j*k*3)%23;
            const l = j*pitch-half+.07, r = l+pitch*1.87;
            if (code<8) {
              plane(amber,at,l,r,lo+.44,hi-.847,-.779);
              plane(lamp,at,l+.26,r-.24,hi-.992,hi-.849,-.48);
              plane(frame,at,l,r,lo+.59,lo+.76,-.37);
            } else if (code<15) {
              plane(metal,at,l,r,hi-1.28-.19*(code-8),hi-.85,-.272);
            }
          }
        }
        // Deep limestone blades leave transparent corner bays. Tall
        // outboard blades terminate in the first setback.
        if (!first) {
          for (let j=0; j<12; j++) {
            const u = (j-5.5)*pitch*2;
            const rim = j===0 || j===11;
            const high = top+(rim ? .83 : .06);
            solid(stone,at,[u,(bottom+high)/2-.013,.203],[rim ? .91 : .737,high-bottom+.026,.53]);
            for (const s of [-1,1]) {
              solid(metal,at,[u+s*(rim ? .467 : .382),(bottom+top)/2,.246],[.046,top-bottom-.065,.283]);
            }
          }
        }
      });
    }

    const shoulder = scaled(tower,.902), attic = scaled(tower,.799);
    offices(tower,0,19,34);
    cap(tower,levels[19]);
    offices(shoulder,19,20,30);
    cap(shoulder,levels[20]);
    offices(attic,20,21,26);
    const roof = levels[21];
    cap(attic,roof);

    // Roof access and white plant enclosures are visible in Esri imagery
    // https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214179/439108
    const crown = scaled(tower,.596);
    sides(crown,(a,b,i,w) => {
      const at=front(a,b), half=w/2;
      plane(liner,at,-half,half,roof,99,-.29);
      plane(pane,at,-half,half,roof,99,0);
      for (let j=1; j<18; j++) {
        const u=(j/18-.5)*w;
        plane(frame,at,u-.063,u+.063,roof,99,.038);
      }
      for (const h of [roof+.46,roof+2.21,roof+4.45,98.82]) {
        solid(frame,at,[0,h,.024],[w-.062,.098,.127]);
      }
      solid(stone,at,[half-.27,96.35,.056],[.88,6.16,.71]);
      if (i===2) {
        solid(stone,at,[-half+.37,96.32,.059],[.91,6.12,.703]);
        for (const geo of knot(at,frame,96.88)) onFace(g,at,geo,red.material);
      }
    });
    const street = front(tower[2],tower[3]);
    const deck: Face = (x,y,z=0) => street(x,roof+y,z-24.26);
    solid(frame,deck,[0,1.28,0],[28.97,2.64,27.61]);
    solid(metal,deck,[0,2.64,0],[29.12,.14,27.75]);
    for (const s of [-1,1]) {
      solid(stone,deck,[s*6.3,3.79,.25],[6.7,2.21,19.72]);
      solid(metal,deck,[s*6.3,4.94,.25],[6.95,.143,19.98]);
      for (const v of [-1,1]) {
        const u=s*11.14, z=v*7.44;
        solid(frame,deck,[u,3.33,z],[3.2,1.37,6.36]);
        for (const f of [-1,1]) {
          const centre = deck(u,4.08,z+f*1.54);
          g.add(new CylinderGeometry(1.3,1.36,.224,12),metal.material,centre);
          g.add(new CylinderGeometry(1.12,1.12,.057,12),frame.material,[centre[0],centre[1]+.116,centre[2]]);
        }
      }
    }

    // Yulin Road forecourt. Two side screens turn into a deep colonnade.
    // The rear doors sit behind the full-width drop-off rather than on
    // the front glass line. Keep the centre passage between them open.
    const half = length(tower[2],tower[3])/2;
    for (const s of [-1,1]) {
      const jamb = 15.6, width = half-jamb;
      solid(stone,street,[s*(jamb+width/2),base/2,-.91],[width,base,1.91]);
      solid(frame,street,[s*(jamb+width/2),.45,.052],[width-.051,.923,.111]);
      solid(metal,street,[s*14.87,3.88,-2.56],[.87,7.83,5.24]);
      for (const u of [8.7,12.72]) {
        solid(stone,street,[s*u,3.86,-1.82],[.97,7.79,1.07]);
        solid(frame,street,[s*u,.33,-1.82],[1.07,.66,1.17]);
      }
      for (const d of [-5.12,-1.83]) {
        solid(metal,street,[s*7.41,3.87,d-.024],[.57,7.78,.59]);
      }
    }
    solid(stone,street,[0,8.456,-1.2],[31.26,1.46,2.53]);
    solid(liner,street,[0,7.845,-5.63],[31.43,.325,8.96]);
    solid(frame,street,[0,3.75,-9.44],[31.21,7.78,.48]);
    solid(stone,street,[0,.009,-4.53],[31.74,.124,10.32]);
    for (const u of [-11.6,11.6]) {
      solid(liner,street,[u,3.73,-5.51],[8.09,7.82,.21]);
      plane(pane,street,u-4,u+4,.08,7.63,-5.34);
    }
    plane(liner,street,-7.52,7.52,4.02,7.76,-5.41);
    plane(pane,street,-7.49,7.49,4.02,7.68,-5.327);
    for (let j=-10; j<=10; j++) {
      const h = j ? .06 : 4;
      solid(metal,street,[j*1.5,(h+7.74)/2,-5.284],[.092,7.74-h,.148]);
      if (j < -4 || j>5 || j===0 || j===1) continue;
      const u = (j-.5)*1.5;
      plane(pane,street,u-.72,u+.72,.067,4,-5.313);
      solid(frame,street,[u,.205,-5.3],[1.46,.27,.102]);
      if (Math.abs(u)<4.7) solid(metal,street,[u-Math.sign(u)*.539,1.64,-5.168],[.052,1.07,.34]);
    }
    solid(frame,street,[0,4.07,-5.192],[30.27,.18,.24]);
    for (const u of [-6,-3,0,3,6]) {
      solid(amber,street,[u,3.8,-9.18],[2.59,6.41,.066]);
    }

    // Deep, glazed cantilever with a satin perimeter and a lit soffit.
    solid(metal,street,[0,6.81,1.88],[24.05,.427,8.79]);
    for (let j=-5; j<=5; j++) {
      const u = j*2.11;
      solid(amber,street,[u,6.588,1.94],[1.974,.052,8.13]);
      solid(lamp,street,[u,6.541,5.66],[1.345,.078,.247]);
      solid(frame,street,[u,7.021,1.96],[.123,.22,8.51]);
    }
    solid(frame,street,[0,6.763,6.286],[23.98,.254,.092]);
    solid(lamp,street,[0,6.697,6.332],[23.86,.047,.049]);

    // The axial black reflecting rill and its two clipped borders stop
    // short of the dropped kerb. Leave both lateral paths unobstructed.
    solid(stone,street,[0,-.188,9.72],[29.9,.487,19.116]);
    solid(frame,street,[0,.279,13.03],[6.6,.51,11.44]);
    solid(liner,street,[0,.537,13.03],[4.27,.083,11.27]);
    solid(metal,street,[0,.313,18.739],[4.14,.254,.062]);
    for (const s of [-1,1]) {
      solid(metal,street,[s*2.193,.529,13.05],[.162,.154,11.29]);
      solid(leaf,street,[s*2.753,.63,13.015],[.928,.39,11.31]);
      for (let j=0; j<6; j++) {
        const d=8.12+1.87*j;
        solid(stone,street,[s*4.28,.379,d],[1.14,.69,1.48]);
        solid(leaf,street,[s*4.28,.789,d],[1.045,.21,1.376]);
        solid(red,street,[s*4.28,.974,d],[.94,.204,1.209]);
      }
    }
    for (const batch of [stone,pane,liner,frame,metal,amber,lamp,red,leaf]) batch.flush();
    return group();
  },
};
