import * as THREE from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import type { Plan } from './space-shanghai-block';
import type { Woodwork } from './space-shanghai-bund-club-bar-kit';

// The quartet plays between the east lounge and the bar. The raised lid
// pivots on the spine. Its sounding board and string fan remain visible.
function grand(k: Woodwork) {
  const { m, line, box, slab, add, disc } = k;
  const rim: Plan = [[-.737,.235],[.737,.235],[.737,-.298],[.713,-.521],
    [.649,-.686],[.509,-.822],[.357,-.902],[.263,-1.027],[.223,-1.177],
    [.189,-1.415],[.105,-1.562],[-.027,-1.649],[-.18,-1.689],[-.389,-1.672],
    [-.564,-1.581],[-.671,-1.437],[-.727,-1.231],[-.737,-1.06]];
  const inner: Plan = rim.map(([a,b])=>[a*.929,b*.938-.037]);
  const lip: Plan = rim.map(([a,b])=>[a*1.015,b*1.02]);
  slab(m.piano,rim,.621,.171);
  slab(m.tea,inner,.791,.025);
  slab(m.piano,rim,.78,.149,[inner]);
  slab(m.gold,rim,.926,.007,[inner]);
  for (let i=0;i<26;++i) {
    const x = -.546+i*.044, d = 1.354-i*.035;
    line(i<10 ? m.gold:m.silver,[x,.839,.119],[x*.848-.08,.853,-d],.004);
  }
  for (const f of [-.59,-.18,.26]) line(m.gold,[f,.858,.148],[f-.102,.861,-1.018+f*.714],.025);
  const lid = new THREE.Shape(lip.map(([u,v])=>new THREE.Vector2(u,-v)));
  const top = new THREE.ExtrudeGeometry(lid,{depth:.036,bevelEnabled:false});
  top.rotateX(-pi/2).translate(.737,0,0).rotateZ(.304).translate(-.737,.94,0);
  add(m.piano,top);
  line(m.piano,[.525,.831,-.288],[.647,1.366,-.414],.024);
  for (const [u,v] of [[-.642,.189],[.642,.189],[-.353,-1.475]]) {
    disc(m.gold,u,.043,v,.047,.081,.047,1,7);
    k.turn(m.piano,u,.062,v,[[.038,0],[.059,.487],[.088,.537],[.083,.62]],1,7);
  }
  box(m.piano,0,.671,.354,1.471,.098,.32);
  box(m.piano,0,.779,.244,1.392,.072,.052);
  // 52 natural keys and the five accidentals in each octave.
  for (let i=0;i<52;++i) {
    const x = (i-25.5)*.0241;
    box(m.shell,x,.741,.382,.0231,.034,.217);
    if ([0,2,3,5,6].includes(i%7) && i<51) box(m.piano,x+.012,.771,.337,.014,.027,.121);
  }
  for (const s of both) {
    box(m.piano,s*.693,.743,.374,.104,.109,.282);
    line(m.piano,[s*.069,.673,.216],[s*.077,.132,.264],.038);
    line(m.gold,[s*.068,.124,.267],[s*.068,.089,.391],.032);
  }
  box(m.piano,0,.153,.267,.228,.128,.097);
  add(m.piano,new THREE.BoxGeometry(.587,.306,.027).rotateX(-.278),0,1.025,.184);
  for (const s of both) add(m.washed,new THREE.BoxGeometry(.198,.247,.009)
    .rotateY(.075*s).rotateX(-.278),s*.104,1.044,.21);
  box(m.wenge,0,.451,.878,.648,.094,.371);
  box(m.piano,0,.521,.878,.645,.085,.362);
  for (const a of both) for (const b of both) {
    line(m.piano,[a*.288,.003,.878+b*.145],[a*.256,.46,.878+b*.115],.047);
  }
}

function stage(k: Woodwork) {
  const { m, add, line, disc, place } = k;
  place(7.284,0,6.587,-.158,()=>grand(k));
  place(5.731,0,6.931,0,()=>{
    const drum = (r: number,y: number,x: number,d: number,angle: number) => {
      add(m.ochre,new THREE.CylinderGeometry(r,r,r*1.352,12).rotateX(angle),x,y,d);
      for (const s of both) {
        const shift=s*r*.681;
        add(m.shell,new THREE.CircleGeometry(r*.942,12).rotateX(angle+s*-pi/2),
          x,y+shift*Math.cos(angle),d+shift*Math.sin(angle));
        add(m.silver,new THREE.CylinderGeometry(r*1.01,r*1.01,.025,12,1,true).rotateX(angle),
          x,y+shift*Math.cos(angle),d+shift*Math.sin(angle));
      }
    };
    drum(.276,.279,0,-.15,-pi/2);
    drum(.173,.695,0,-.127,-.156);
    drum(.158,.667,-.39,.045,.03);
    line(m.silver,[0,.409,-.12],[0,.719,-.14],.024);
    line(m.silver,[-.39,0,.04],[-.39,.612,.04],.024);
    for (const s of both) {
      const x=s*.429, y=1.039+s*.117;
      disc(m.piano,x,.019,-.32,.142,.033,.142,.713,7);
      line(m.silver,[x,0,-.32],[x,y+.041,-.32],.017);
      k.turn(m.gold,x,y,-.32,[[.019,.042],[.071,.008],[.238,-.013],[.236,-.023],[.021,.029]],1,12);
    }
  });
  place(8.46,0,5.532,0,()=>{
    disc(m.piano,0,.021,0,.173,.041,.173,.826,9);
    line(m.piano,[0,.031,0],[0,1.403,0],.019);
    line(m.bronze,[0,1.377,0],[-.177,1.516,-.119],.026);
    add(m.silver,new THREE.IcosahedronGeometry(.047),-.177,1.516,-.119);
  });
}

// The artwork is original cut-paper geometry. The three leaves of the
// broad frame share a waterline and have different silhouettes.
export function riverPanels(k: Woodwork, x: number, y: number, z: number, wide: boolean, seed: number) {
  const { m, sheet, border, plaque, box } = k;
  k.place(x,y,z,0,()=>{
    const panels = wide ? 3:1, w = .618*panels+.18;
    box(m.wenge,0,0,-.027,w+.048,1.195,.09);
    border(m.gold,0,0,.023,w,1.119,.051,.034);
    sheet(m.washed,0,0,.029,w-.107,1.012);
    for (let i=0;i<panels;++i) {
      const dx=(i-(panels-1)/2)*.617;
      k.place(dx,0,.038,0,()=>{
        const motif = (seed+i)%4, dusk = seed%2===0;
        sheet(dusk ? m.walnut:m.olive,0,0,0,.543,.802);
        sheet(dusk ? m.ochre:m.aqua,0,.119,.003,.509,.511);
        const sun = motif>1 ? -.128:.131;
        k.add(m.petal,new THREE.CircleGeometry(.084,16),sun,.236,.005);
        for (let j=0;j<8;++j) {
          const u=(j-3.5)*.062, h=.074+.126*Math.abs(Math.sin(4.37*j+i*2.6+seed));
          sheet(j%2 ? m.wenge:m.maple,u,h/2-.13,.008,.059,h);
          sheet(m.gold,u,h-.155,.012,.047,.014);
        }
        sheet(dusk ? m.aqua:m.olive,0,-.262,.009,.509,.248);
        if (motif===0) {
          sheet(m.washed,-.062,.004,.018,.135,.274);
          sheet(m.wenge,-.062,.192,.02,.091,.135);
          sheet(m.gold,-.062,.266,.022,.114,.019);
          k.add(m.shell,new THREE.CircleGeometry(.036,12),-.062,.201,.024);
          for (const u of [-.104,-.062,-.02]) sheet(m.walnut,u,-.004,.023,.014,.193);
          plaque(m.piano,[[-.253,-.138],[.237,-.138],[.094,-.183],[-.253,-.22]],.025);
        } else if (motif===1) {
          for (const s of both) sheet(m.walnut,s*.122,-.025,.023,.012,.431);
          plaque(m.piano,[[-.242,-.194],[-.157,-.291],[.147,-.291],[.241,-.194]],.026);
          sheet(m.washed,0,-.162,.029,.278,.065);
          sheet(m.gold,0,-.088,.032,.041,.09);
        } else if (motif===2) {
          sheet(m.piano,.021,.04,.021,.013,.482);
          plaque(m.washed,[[-.207,-.156],[.007,.256],[.007,-.12]],.024);
          plaque(m.cabernet,[[.037,.187],[.208,-.15],[.037,-.12]],.024);
          plaque(m.piano,[[-.21,-.181],[-.145,-.245],[.118,-.245],[.226,-.172]],.026);
        } else {
          for (const u of [-.081,.129]) {
            sheet(m.piano,u,.016,.024,.018,.473);
            plaque(m.piano,[[u-.014,.161],[u+.097,.238],[u+.097,.207],[u,.131]],.025);
            sheet(m.gold,u+.079,.117,.026,.007,.166);
          }
          plaque(m.walnut,[[-.138,-.191],[.253,-.138],[.253,-.277],[-.062,-.277]],.027);
        }
        for (let j=0;j<4;++j) sheet(m.shell,.091*Math.sin(i+j+seed),-.311-j*.017,.03,.129,.006);
      });
    }
  });
}

export function jazz(k: Woodwork) {
  const { m, box, line, place } = k;
  stage(k);
  place(1.197,0,4.145,-pi/2,()=>riverPanels(k,0,1.971,0,true,0));
  for (const [i,x] of [11.186,15.09,23.398,30.68,37.75].entries()) {
    place(x,0,7.931,pi,()=>riverPanels(k,0,i===2 ? 2.454:1.991,0,false,i+1));
  }
  for (const x of [4.672,8.996,13.177,16.778,20.527,26.946,34.133,40.393]) {
    place(x,0,7.988,pi,()=>{
      box(m.bronze,0,2.168,0,.187,.38,.106);
      for (const s of both) {
        line(m.gold,[0,2.014,0],[s*.156,2.143,.209],.022);
        k.disc(m.glow,s*.156,2.219,.205,.087,.149,.087,.663,8);
      }
    });
  }
}
