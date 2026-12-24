import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { SHANGHAI_BRIDGES, type ShanghaiRoad } from './space-shanghai-bridges';
import { block, lettering, localFace, onFace, panel, type Face, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { waibaiduDeck, waibaiduWalk } from './space-bund-waibaidu-grade';
import { bridgePiers } from './space-bund-waibaidu-piers';
import { waibaiduRamps } from './space-bund-waibaidu-ramps';
import { riverFinish } from './space-bund-river-finish';
import labels from './space-shanghai-inscriptions.json';
import type { Vec3 } from './space-state';

const spec = SHANGHAI_BRIDGES.waibaidu;
const axes = localFace(0, 0, -spec.angle);
const pitch = spec.span / 8, y = waibaiduDeck;
const pair = [-1, 1];
const seq = (length: number) => Array.from({length}, (_, i) => i);
const place = (face: Face): Face => (u, v, d = 0) => axes(...face(u, v, d));
type Mat = THREE.Material;

// Local frame coincides with the existing steelwork. Keep the old deck,
// columns, main diagonals and piers editable in their original collection.
// The crossframes and the riverside faces below are separate additions.
export function waibaiduDetails(lots: Lot, material: MaterialFactory, font: Font, roads: ShanghaiRoad[]) {
  const site = block('Garden Bridge', [spec.x, spec.z], lots, material);
  const {g, finish, group} = site;
  g.group.position.y = 0;
  const steel = riverFinish(finish('steel chords',0x9baebb,.36,.47,.017),'steel');
  const grey = riverFinish(finish('bridge webs',0x717f8e,.42,.482,.018),'steel');
  const lip = riverFinish(finish('edge floodlights',0xb6c8d0,.382,.42,.013),'edge');
  const dark = finish('joint shadow',0x364149,.51,.565,.138);
  const bolt = finish('round head rivets',0x89979b,.6,.45,.144);
  const pale = finish('cast railings',0xb6c6ce,.49,.39,.235);
  const timber = [0xbca187,0xb2967d,0xa68b74,0xb49c87].map((c,i) =>
    riverFinish(finish('deck planks '+(i+1),c,.034,.821,.082),'oak'));
  const rail = riverFinish(finish('timber handrails',0x83492b,.17,.49,.101),'oak');
  const granite = riverFinish(finish('quay footings',0x9a9285,.025,.89,.042),'granite');
  const blockwork = riverFinish(finish('carved blocks',0xc6b69b,.025,.83,.096),'marker');
  const moulding = riverFinish(finish('pillar caps',0xe2d2b5,.031,.8,.091),'marker');
  const honed = riverFinish(finish('polished inset',0xe0c9a7,.057,.655,.181),'marker');
  const bronze = finish('bridge inscriptions',0x6f431c,.502,.44,.153);
  const backing = finish('incised plaque',0x364540,.285,.47,.074);
  const black = finish('flower boxes',0x252932,.41,.52,.049);
  const gold = finish('bronze rosettes',0xdaa249,.416,.418,.26);
  const leaf = finish('foliage',0x577328,.012,.93,.044);
  const buds = [0xab163a,0xe5433e,0xf8cd4a].map((c,i) => finish('geraniums '+(i+1),c,.016,.79,.152));
  const pearl = finish('sconces',0xffdd9a,.026,.336,2.94);
  const light = finish('green signals',0x23edd4,.01,.33,2.61);
  const paint = finish('road lines',0xedae31,.026,.861,.161);

  const box = (x:number,h:number,z:number,w:number,height:number,d:number,m:Mat) =>
    panel(g,axes,[w,height,d],[x,h,z],m);
  const bar = (a:Vec3,b:Vec3,w:number,m:Mat,d=w) => g.beam(axes(...a),axes(...b),w,m,d);
  const disc = (f:Face,u:number,h:number,v:number,r:number,d:number,m:Mat,n=8) =>
    onFace(g,f,new THREE.CylinderGeometry(r,r,d,n).rotateX(Math.PI/2).translate(u,h,v),m);
  const heights = [0,6.3,8.6,9.6,10,9.6,8.6,6.3,0];
  const join = (a:Vec3,b:Vec3,t:number):Vec3 =>
    [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])];

  // Continuous upper flanges with hooped gussets at the panel points.
  // The high members of the two spans are not tied across the centre pier.
  function truss(start: number, side: number) {
    const x = side*5.8;
    const face = place(localFace(x,0,-side*Math.PI/2));
    const cap = (i:number,dx=0,dy=0):Vec3 => [x+side*dx,y+heights[i]+dy,start+i*pitch];
    for (const i of seq(8)) {
      const z0=start+i*pitch, z1=z0+pitch;
      const a=cap(i,.337), b=cap(i+1,.337);
      // Outer cover plate with separate lip, patch plates, double rivet lines.
      bar(a,b,.072,steel,.701);
      bar(cap(i,.32,.342),cap(i+1,.32,.342),.171,lip,.093);
      bar(cap(i,.319,-.316),cap(i+1,.319,-.316),.166,grey,.091);
      const slope=(b[1]-a[1])/pitch, scale=Math.hypot(1,slope);
      for (const k of seq(18)) {
        const [,h,z]=join(a,b,(k+.5)/18);
        for(const edge of pair) {
          const shift=.259*edge/scale;
          disc(face,-side*(z-shift*slope),h+shift,.393,.032,.045,bolt,6);
        }
      }
      if (i===0 || i===7) {
        // Raked, riveted end blade set wide of the old main chord.
        bar(cap(i,-.272),cap(i+1,-.272),.101,steel,.722);
        bar(cap(i,.03,.454),cap(i+1,.03,.454),.73,steel,.047);
        for (const k of seq(43)) {
          const [,h,z]=join(a,b,(k+.5)/43);
          for (const r of [-.235,.28]) {
            const stud=(d:number)=>axes(x+side*r,h+.454+d/scale,z-slope*d/scale);
            g.beam(stud(.018),stud(.059),.065,bolt,.065,true);
          }
        }
        const end = i===0 ? z0 : z1;
        // Both spans rest on the same bearing over the centre pier.
        if (end!==0 || start===0) {
          box(x, y+.361, end, 1.027,.16,1.082, grey);
          for(const dz of pair) box(x, y+.451, end+.398*dz, .953,.039,.123, bolt);
        }
      } else {
        // Existing main diagonal runs in one direction. Add its partner
        // and a slimmer rolled flange on each visible outside edge.
        const reverse=i>=4;
        const low:Vec3=[x+.144*side,y+.492,reverse?z1:z0];
        const high=cap(reverse?i:i+1,.144,-.182);
        bar(low,high,.203,grey,.233);
        bar([low[0]+.115*side,low[1],low[2]],cap(reverse?i:i+1,.259,-.182),.05,steel,.291);
        bar([x+.18*side,y+.494,reverse?z0:z1],cap(reverse?i+1:i,.18,-.182),.058,steel,.272);
        const joint = join(low,high,(heights[reverse?i+1:i]-.41)/(heights[i]+heights[i+1]-.82));
        disc(face,-side*joint[2],joint[1],.299,.29,.075,grey,8);
        disc(face,-side*joint[2],joint[1],.35,.081,.046,bolt,8);
      }
      if (!i) continue;
      const h=y+heights[i], t=-side*z0;
      for(const e of pair) {
        box(x+side*.161,(h+y)/2,z0+e*.176,.179,h-y,.055,steel);
        for(const mark of [y+1.15,y+1.42,h-.989,h-.721])
          disc(face,t+e*.134,mark,.264,.035,.041,bolt,6);
      }
      box(x+.22*side,h-.164,z0,.119,.65,1.107,grey);
      box(x+.225*side,y+.568,z0,.115,.8,.847,steel);
      box(x+.16*side,y+.982,z0,.218,.123,.937,pale);
      // Knee braces with a small curved haunch under each cross girder.
      const web = place(localFace(0,z0,0));
      const profile = new THREE.Shape();
      profile.moveTo(side*5.66,h-.01);
      profile.lineTo(side*3.831,h-.01);
      profile.bezierCurveTo(side*5.058,h-.15,side*5.131,h-.52,side*5.609,h-1.779);
      profile.closePath();
      onFace(g,web,new THREE.ExtrudeGeometry(profile,{depth:.237,bevelEnabled:false,curveSegments:7}).translate(0,0,-.119),steel);
      const edge:Vec3[]=[];
      for (const k of seq(9)) {
        const a=k*Math.PI/16;
        edge.push([side*(3.89+1.74*Math.sin(a)),h-1.8+1.64*Math.cos(a),z0]);
      }
      for (const k of seq(8)) bar(edge[k],edge[k+1],.087,grey,.369);
    }
    for (let i=1;i<8;i++) {
      const z=start+i*pitch,h=y+heights[i];
      // Portal trusses. Two distinct flanges leave an open sawtooth web.
      if (side===1) {
        box(0,h+.199,z,11.62,.096,.46,steel);
        box(0,h-.548,z,11.545,.11,.42,grey);
        box(0,h-.612,z+.068,10.393,.045,.108,lip);
        for(const j of seq(23)) {
          bar([-5.581+j*.485,h-(j%2?.519:.091),z],[-5.581+(j+1)*.485,h-(j%2?.091:.519),z],.073,steel,.146);
        }
        box(0,h-.126,z,.519,.748,.552,grey);
        for(const a of pair)box(a*.38,h-.124,z,.047,.71,.419,pale);
      }
      if(i<7) bar([x,h+.144,z],[-x,y+heights[i+1]+.144,z+pitch],.137,grey,.136);
    }
  }
  for(const start of [-spec.span,0]) for(const side of pair) truss(start,side);

  // Timber deck and cast-iron pedestrian railings. Real gaps reveal the
  // water below the outer rail, including when viewed along the footway.
  for (const s of pair) {
    const railX = 8.82*s;
    const step = spec.length/512;
    const cutouts = place(localFace(s*8.992,0,-s*Math.PI/2));
    for (const i of seq(512)) {
      const plank=timber[(i*7+Math.floor(i/3))%timber.length];
      box(s*7.527,waibaiduWalk-.019,-spec.span+(i+.5)*step,2.89,.038,step-.006,plank);
    }
    box(railX,7.45,0,.149,.085,spec.length,pale);
    box(railX,7.527,0,.163,.084,spec.length,rail);
    box(railX,6.635,0,.14,.125,spec.length,grey);
    box(railX,7.16,0,.097,.049,spec.length,pale);
    box(s*8.922,5.969,0,.211,.126,spec.length,steel);
    box(s*8.942,5.412,0,.18,.103,spec.length,lip);
    const pieces=48, run=spec.length/pieces;
    for (const i of seq(pieces)) {
      const z=-spec.span+i*run;
      box(railX,7.041,z,.13,1.009,.105,pale);
      box(railX,6.661,z,.169,.249,.173,grey);
      box(railX,7.399,z,.148,.12,.161,steel);
      box(railX,7.55,z,.193,.066,.165,rail);
      for (let k=1;k<15;k++) {
        const u=z+run*k/15;
        box(railX,6.995,u,.032,.724,.032,pale);
        if (k%3===2) box(railX,7.331,u,.056,.184,.061,steel);
      }
      const d=run-.025;
      const web = new THREE.Shape();
      web.moveTo(0,0); web.lineTo(d,0); web.lineTo(d,.51); web.lineTo(0,.51); web.closePath();
      for (const k of seq(3)) {
        const u=(k+.5)*d/3;
        const hole = new THREE.Path();
        hole.moveTo(u,.068); hole.lineTo(u-.206,.257); hole.lineTo(u,.442); hole.lineTo(u+.206,.257); hole.closePath();
        web.holes.push(hole);
      }
      onFace(g,cutouts,new THREE.ExtrudeGeometry(web,{depth:.039,bevelEnabled:false})
        .translate(z+.012,5.448,-.018),lip);
      box(s*8.984,5.685,z,.119,.608,.094,grey);
      bar([s*6.102,4.879,z],[s*8.91,5.746,z],.123,grey,.116);
    }
    for (const i of seq(14)) {
      const z=-spec.span+(i+.5)*spec.length/14;
      box(s*1.86,y+.014,z,.144,.023,3.94,paint);
    }
    box(s*.165,y+.024,0,.104,.027,spec.length,paint);
    box(s*5.275,y+.025,0,.154,.031,spec.length,paint);
    for (const z of [-spec.span,0,spec.span]) {
      if (s===1) box(0,4.27,z,18.984,.536,z?3.889:5.246,granite);
      for(const u of [2.7,5.81,8.1]) {
        box(s*u,4.521,z,1.23,.13,1.706,dark);
        box(s*u,4.673,z,1.08,.198,1.295,steel);
      }
      box(s*9.39,1.441,z,.317,5.157,z?3.794:5.321,granite);
      box(s*9.52,3.913,z,.213,.261,z?4.105:5.66,moulding);
    }
  }

  bridgePiers(g,axes,spec.span,{
    steel,grey,bolt,pale,dark,granite,pearl,edge:lip,
    plinth:riverFinish(finish('pier plinth',0x878379,.032,.821,.031),'granite'),
    iron:finish('weathered anchors',0x393934,.52,.732,.024),
    enamel:finish('waterway enamel',0x0b6d5b,.135,.558,.197),
    stripe:finish('channel buoys',0xdba830,.19,.64,.13),
  });

  function plaque(side:number,end:number) {
    const cx=side*9.639, cz=end*55.30;
    const height=waibaiduWalk;
    const bay=3.656;
    box(cx,2.674,cz,1.255,7.81,bay+.174,granite);
    box(cx,height-.16,cz,1.521,.43,bay+.294,blockwork);
    box(cx,height+1.86,cz,.834,3.721,bay,granite);
    for(const s of pair) {
      // The river-facing lettering sits on a dark, slightly concave
      // panel. Both faces follow the same bow through the coping.
      const plane=place(localFace(cx,cz,s*Math.PI/2));
      const f:Face=(u,y,v=0)=>plane(u,y,v-s*side*.032*(u*u-1.5));
      // Subdivide the wide courses before bending. Their chord would
      // otherwise close the recess and completely hide the calligraphy.
      const trim=(u:number,h:number,v:number,w:number,t:number,d:number,m:Mat) =>
        onFace(g,f,new THREE.BoxGeometry(w,t,d,Math.ceil(w/.306)).translate(u,height+h,v),m);
      // Opposite sides of a single monument have separate raised inscriptions,
      // so neither the water face nor the pedestrian face reads backwards.
      for(const k of seq(10)) {
        const level=.481+k*.315;
        trim(0,level,.464,bay-.011,.302,.092,honed);
        for(const e of pair) trim(e*1.561,level,.534,.523,.303,.244,blockwork);
      }
      for(const [h,w,d,t,m] of [
        [.15,3.862,.711,.29,granite],[.327,3.735,.639,.087,moulding],
        [.481,2.661,.688,.087,moulding],[.55,2.526,.632,.045,granite],
        [3.404,2.594,.623,.076,granite],[3.484,2.655,.717,.099,moulding],
        [3.653,3.701,.62,.213,blockwork],[3.822,3.837,.716,.118,moulding],
        [3.93,3.784,.667,.087,blockwork],
      ] as [number,number,number,number,Mat][]) trim(0,h,(d+.395)/2,w,t,d-.395,m);
      for(const e of pair) {
        const u=e*.552;
        g.add(new THREE.CylinderGeometry(.102,.141,2.336,16),moulding,f(u,height+1.945,.573));
        for(const [h,r,b] of [[.612,.194,.091],[.694,.159,.071],[.765,.154,.051],
          [3.112,.146,.07],[3.17,.168,.075],[3.258,.218,.11]])
          g.add(new THREE.CylinderGeometry(r,r,b,16),blockwork,f(u,height+h,.573));
        trim(u,3.353,.595,.485,.121,.321,moulding);
        trim(u,.576,.589,.384,.136,.351,blockwork);
        trim(e*.904,3.336,.664,.554,.093,.163,dark);
        trim(e*.904,3.281,.66,.456,.038,.094,pearl);
      }
      for(const j of seq(21))trim((j-10)*.112,3.316,.576,.063,.165,.115,blockwork);
      trim(0,1.945,.531,.883,2.713,.046,s===side?honed:backing);
      for(const [i,c] of [...labels.waibaidu].entries())
        lettering(g,f,font,c,[0,height+2.859-i*.592,.565],.392,.349,s===side?bronze:pearl,.049);
      for(const dir of pair) {
        trim(dir*.429,1.939,.576,.028,2.693,.062,bronze);
        for(const hh of [.668,3.199])disc(f,dir*.364,height+hh,.565,.028,.017,bronze);
        // A concealed warm downlight in each return washes the stone recess.
        trim(dir*.557,3.264,.712,.29,.034,.116,pearl);
      }
      // The much shorter first stroke in 一 should not be fitted to a full square.
      for(const [i,c] of [...labels.bridgeDate].entries())
        lettering(g,f,font,c,[-.96,height+2.337-i*.225,.53],.187,i?.155:.017,bronze,.029);
    }
    box(cx,height+3.942,cz,.895,.076,bay+.125,blockwork);
    for(const dz of pair) for(const k of seq(11))
      box(cx,height+.473+k*.312,cz+dz*1.827,1.23,.301,.06,blockwork);
  }

  function flowers(x:number,z:number,dy:number) {
    const h=waibaiduWalk+dy;
    box(x,h+.344,z,.414,.289,2.271,black);
    for(const j of pair) {
      box(x+j*.186,h+.264,z,.054,.079,2.338,gold);
      box(x,h+.094,z+j*.91,.326,.246,.074,black);
      box(x,h-.011,z+j*.91,.393,.043,.202,black);
    }
    box(x,h+.489,z,.495,.056,2.371,black);
    for(const k of seq(23)) {
      const dx=.096*Math.sin(18.9*k+z), j=z-1.019+.091*k;
      const sh=.588+.068*Math.cos(k*47.91+z);
      g.add(new THREE.IcosahedronGeometry(.132,0).scale(1.354,.771,1),leaf,axes(x+dx,h+sh-.038,j));
      const dx1=.131*Math.cos(3.73*k+j);
      const q=axes(x+dx+dx1,h+sh+.179,j);
      g.beam(axes(x+dx,h+sh,j),q,.019,leaf);
      g.add(new THREE.DodecahedronGeometry(.067,0).scale(1,.823,.932),buds[(k*5+Math.floor(k/3))%3],q);
    }
  }

  for(const end of pair) {
    const portal=place(localFace(0,end*(spec.span-pitch+.294),end===1?0:Math.PI));
    // Signals above the first opening of each span.
    for(const u of [-3.523,.075]) {
      panel(g,portal,[.081,.494,.096],[u,12.605,0],grey);
      disc(portal,u,12.113,0,.27,.184,black,16);
      disc(portal,u,12.113,.097,.243,.042,dark,16);
      disc(portal,u,12.113,.124,.221,.037,black,16);
      panel(g,portal,[.041,.271,.029],[u,12.094,.158],light);
      for(const d of pair) {
        g.beam(portal(u,12.246,.158),portal(u+d*.099,12.137,.158),.043,light);
        g.beam(portal(u,12.165,.158),portal(u+d*.069,12.103,.158),.027,light);
      }
    }
    const seat=spec.span+.88;
    box(0,y-.181,end*(spec.span+.44),11.52,.362,.88,dark);
    for(const m of seq(3)) box(0,y+.006,end*(spec.span+.07+m*.108),11.357,.024,.047,grey);
    for (const side of pair) {
      plaque(side,end);
      flowers(side*5.882,end*(seat+1.774),-.257);
      flowers(side*5.882,end*(seat+4.244),-.617);
      box(side*7.469,waibaiduWalk-.195,end*(spec.span+.449),3.135,.386,.898,blockwork);
      for (const a of pair) box(side*7.469,waibaiduWalk-.003,end*(spec.span+.397+a*.197),3.055,.022,.024,grey);
    }
  }
  waibaiduRamps(site, font, roads);
  return group();
}
