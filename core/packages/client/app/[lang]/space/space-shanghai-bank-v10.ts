import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import {
  block, length, onFace, panel, planPoint, removeCollinearCaps, type Face, type Plan,
} from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Shidong Experimental School, primary section on Liaoyang Road. The
// long wing separates the small court from the hall on the upper campus.
// https://www.openstreetmap.org/way/1353921889
// https://www.openstreetmap.org/way/1275817663
// https://www.shyp.gov.cn/shypq/yqyw-wb-tyjzl-tygl/20231127/442565.html
// https://www.sohu.com/a/382819616_700531
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214176/439111
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214176/439110
// The district photo shows four floors, slit stairs and a screened roof
// over the west end. The bird's-eye illustration supplies the court arches,
// alternating windows and coral parapets. Pitches and recesses are estimates.
const sides = [-1,1] as const;
const foot = -.409, gallery = 3.62, rise = 3.56, eaves = gallery + 3*rise;
const sill = eaves + .57, coping = sill + 1.39;

export const bankV10: ShanghaiSite = {
  key: 'bankV10',
  ways: [1353921889],
  build(lots, material) {
    const { g, outline, finish, group } = block('Shidong primary courtyard wing', [1390,-688], lots, material);
    const [a,b,c,d] = outline(1353921889);
    const half = length(c,d)/2, depth = (length(a,d)+length(b,c))/2;
    // The survey lines are parallel but the two end walls are skewed.
    const court: Face = (u,y,out=0) => {
      const t = u/(2*half)+.5, r = -out/depth;
      const axis = (i: number) => (1-r)*((1-t)*d[i]+t*c[i])+r*((1-t)*a[i]+t*b[i]);
      return [axis(0),y,axis(1)];
    };
    const back: Face = (x,y,z=0) => court(-x,y,-depth-z);
    const end = (s: number): Face => (x,y,z=0) => court(s*(half+z),y,-depth/2-s*x);
    const plaster = exteriorFinish(finish('pale pink render', 0xd8bdb1, .029,.763,.135),'dash');
    const cream = exteriorFinish(finish('ivory precast trim', 0xeadfd0, .043,.667,.151),'cladding');
    const stone = heritageFinish(finish('thresholds', 0xa4988a, .107,.643,.119),'granite');
    const terra = finish('coral gallery fronts', 0xb75c54,.115,.502,.159);
    const metal = finish('smoked bronze frames', 0x51494a,.34,.386,.082);
    const glass = heritageFinish(finish('school windows', 0x455863,.417,.24,.037),'window');
    const lamp = heritageFinish(finish('occupied rooms', 0xc2ab83,.214,.304,.74),'window');
    const roof = finish('green roof surfacing', 0x436860,.055,.819,.078);
    const milk = finish('covered walkway lights', 0xffd49a,.085,.35,1.427);
    const frames = new Members(g,metal), cast = new Members(g,cream), red = new Members(g,terra);
    const glazing = new Members(g,glass), litGlass = new Members(g,lamp);
    function box(f: Face, m: THREE.Material, x: number, y: number, z: number, w: number, h: number, t: number) {
      panel(g,f,[w,h,t],[x,y,z],m);
    }
    function section(f: Face, shape: THREE.Shape, inset: number, thick: number, m: THREE.Material) {
      const geo = new THREE.ExtrudeGeometry(shape, {depth:thick,bevelEnabled:false,steps:1});
      removeCollinearCaps(geo);
      onFace(g,f,geo.translate(0,0,inset),m);
    }
    function strip(m: Members, f: Face, x0: number, x1: number, y0: number, y1: number, z: number) {
      m.quad(f(x1,y0,z), f(x1,y1,z), f(x0,y1,z), f(x0,y0,z));
    }

    // Ground-floor classrooms sit 2.45 m behind an open arcade. Cut the
    // scalloped lower edge as a continuous extrusion with real soffits.
    const opening = (half-.38)/6, arch = new THREE.Shape();
    const axis = (i: number) => (i-5.5)*opening;
    const blade = opening*.5-.277;
    const cornice = (t: number) => 2.483+.579*(1-t*t);
    arch.moveTo(.068-half,foot);
    for (let i=0; i<12; i++) {
      const x = axis(i);
      arch.lineTo(x-blade,foot);
      for (let j=0; j<=10; j++) {
        const t = j/5-1, q = x+blade*t;
        arch.lineTo(q,cornice(t));
        if (j) {
          const t0 = (j-1)/5-1, p = x+blade*t0;
          cast.quad(court(p,cornice(t0)-.03,.048),court(q,cornice(t)-.03,.048),
            court(q,cornice(t)+.149,.048),court(p,cornice(t0)+.149,.048));
          cast.quad(court(p,cornice(t0)-.03,-.397),court(q,cornice(t)-.03,-.397),
            court(q,cornice(t)-.03,.048),court(p,cornice(t0)-.03,.048));
          cast.quad(court(p,cornice(t0)+.149,.048),court(q,cornice(t)+.149,.048),
            court(q,cornice(t)+.149,-.06),court(p,cornice(t0)+.149,-.06));
        }
      }
      arch.lineTo(x+blade,foot);
    }
    arch.lineTo(half-.068,foot);
    arch.lineTo(half-.068,gallery+.152);
    arch.lineTo(.068-half,gallery+.152);
    arch.closePath();
    section(court,arch,-.456,.456,cream);
    for (let i=0; i<=12; i++) {
      const p = (i-6)*opening;
      box(court,stone,p,-.008,-.195,.635,.823,.632);
      box(court,cream,p,2.476,-.162,.683,.158,.553);
    }
    box(court,stone,0,-.214,-1.236,2*half+.147,.394,2.986);
    box(court,plaster,0,(eaves+foot)*.5,-(depth+2.45)/2,2*half-.158,eaves-foot,depth-2.45);
    box(court,plaster,0,(eaves+gallery)*.5,-1.816,2*half-.231,eaves-gallery+.198,1.635);
    box(court,cream,0,gallery-.053,-1.385,2*half-.054,.346,3.116);
    box(court,stone,0,gallery+.124,-.114,2*half-.038,.118,.581);

    // Tall transoms and paired opening lights are recessed behind the
    // reveals. Narrow frames are drawn against the glass and join the sill.
    function sash(f: Face, x: number, bottom: number, at: number, w: number, h: number,
      panes: number, lit=false, door=false) {
      const l=x-w/2, r=x+w/2, top=bottom+h;
      const reveal = at+.131, recess = at-.026;
      strip(lit ? litGlass : glazing,f,l,r,bottom,top,at+.056);
      frames.quad(f(l,bottom,recess),f(l,top,recess),f(l,top,reveal),f(l,bottom,reveal));
      frames.quad(f(r,bottom,reveal),f(r,top,reveal),f(r,top,recess),f(r,bottom,recess));
      frames.quad(f(l,bottom,reveal),f(r,bottom,reveal),f(r,bottom,recess),f(l,bottom,recess));
      frames.quad(f(l,top,recess),f(r,top,recess),f(r,top,reveal),f(l,top,reveal));
      const z = at+.104;
      for (let k=0; k<=panes; k++) {
        const u=l+k*w/panes;
        strip(frames,f,u-.04,u+.04,bottom-.033,top+.03,z);
      }
      for (const y of [bottom,bottom+h*(door ? .81 : .724),top])
        strip(frames,f,l-.038,r+.038,y-.039,y+.039,z+.009);
      if (!door) box(f,stone,x,bottom-.032,at+.063,w+.224,.112,.238);
      else box(f,metal,x,bottom+h*.443,at+.086,.094,h*.856,.081);
    }
    for (let i=0; i<12; i++) {
      const x = axis(i), entry = i===1 || i===6 || i===10;
      sash(court,x,entry ? -.051 : .811,-2.45,entry ? 2.283 : 3.249,entry ? 2.839 : 1.926,
        entry ? 2 : 4,i===2 || i===6,entry);
      if (entry) box(court,metal,x,2.934,-2.306,2.652,.206,.354);
      if (i%2===1) box(court,milk,x,3.344,-1.381,1.176,.158,.288);
    }

    // Ten broad bays flank two slim staircase openings. Both upper tiers
    // have shallow faceted fronts, with the apron returning into the piers.
    const pitch = 4.512;
    function balcony(x: number, y: number, w: number) {
      const h = w/2;
      const edge = (d: number): Plan => [
        [d-h,-1.089],[d-h,-.339],[.243+d-h,.139-d],
        [h-.243-d,.139-d],[h-d,-.339],[h-d,-1.089],
      ];
      const points = edge(0).map(([u,z]) => planPoint(court,x+u,z));
      g.extrude({points},y-.203,.222,stone);
      const outer=edge(.047), inner=edge(.122);
      for (let k=1; k<outer.length; k++) {
        const [u,z]=outer[k-1], [v,q]=outer[k];
        const [l,p]=inner[k-1], [r,t]=inner[k];
        const a=x+u,b=x+v;
        const pa=court(a,y+.842,z), pb=court(b,y+.842,q);
        red.quad(court(a,y-.012,z),court(b,y-.012,q),pb,pa);
        red.quad(court(x+r,y-.013,t),court(x+l,y-.013,p),court(x+l,y+.842,p),court(x+r,y+.842,t));
        cast.quad(pa,pb,court(x+r,y+.842,t),court(x+l,y+.842,p));
        frames.strut(court(a,y+1.069,z),court(b,y+1.069,q),.057,4,k%2 ? .059 : .054);
      }
      const run = h-.318;
      for (let j=0; j<7; j++) {
        const u=x+run*(j/3-1);
        strip(frames,court,u-.029,u+.029,y+.84,y+1.063,.079);
      }
    }
    for (let i=0; i<=10; i++)
      box(court,cream,(i-5)*pitch,(gallery+eaves)/2,-.515,.934,eaves-gallery+.172,1.147);
    for (let j=0; j<3; j++) {
      const y=gallery+j*rise;
      for (let i=0; i<10; i++) {
        const x=(i-4.5)*pitch, occupied=(j===0 && i===7) || (j===1 && (i===1 || i===4));
        if (i%2) {
          sash(court,x,y+.811,-.999,3.112,2.038,4,occupied);
        } else {
          sash(court,x-.852,y+.177,-.999,1.204,2.67,1,false,true);
          sash(court,x+.717,y+.821,-.999,1.678,2.026,2,occupied);
        }
        if (j) balcony(x,y+.083,3.227);
        else box(court,stone,x,y+.216,-.392,3.694,.197,1.369);
      }
      for (const s of sides) {
        const x = s*24.234;
        sash(court,x,y+.231,-.999,1.394,2.656,2,j===1 && s<0);
        balcony(x,y+.084,1.709);
      }
      // Paired classroom windows facing the hall. The blank stair piers
      // seen from the running track break the rhythm at either end.
      for (let i=0; i<10; i++) {
        const x = (i-4.5)*pitch;
        for (const s of sides) sash(back,x+.92*s,y+.736,0,1.591,2.014,2,i===3 && j===1);
      }
      for (const s of sides)
        sash(back,s*26.596,y+.713,0,1.18,2.065,1);
    }

    for (const s of sides) {
      box(court,plaster,s*(half+25.274)/2,(gallery+eaves)*.5,-.615,half-25.468,eaves-gallery+.11,1.168);
      const side = end(s);
      box(side,plaster,0,(eaves+foot)*.5,-.194,depth-.094,eaves-foot-.008,.388);
      for (let j=0; j<3; j++) {
        const y=gallery+j*rise;
        sash(side,-s*1.604,y+.572,0,.926,1.934,1);
        sash(side,-s*4.35,y+1.947,0,1.542,.461,2,j===0);
      }
      box(side,stone,0,.162,-.154,depth-.28,1.102,.441);
      box(side,cream,0,eaves+.773,-.091,depth-.127,1.787,.285);
      box(court,cream,s*(half-.129),eaves+.683,-depth/2,.256,2.036,depth-.048);
    }

    // Perforated parapets line both edges of the flat roof. Keep genuine
    // openings between the triplets so the inner rail is visible in profile.
    box(court,roof,0,eaves-.01,-depth/2,2*half-.12,.265,depth-.043);
    for (const f of [court,back]) {
      const edge = half-.145;
      const panel = new THREE.Shape();
      panel.moveTo(-edge,eaves-.114); panel.lineTo(edge,eaves-.114);
      panel.lineTo(edge,coping); panel.lineTo(-edge,coping); panel.closePath();
      for (let i=0; i<10; i++) for (const k of [-1,0,1]) {
        const x = (i-4.5)*pitch+.917*k;
        const slot = new THREE.Path();
        slot.moveTo(x-.238,sill-.117); slot.lineTo(x-.238,coping-.267);
        slot.lineTo(x+.238,coping-.267); slot.lineTo(x+.238,sill-.117);
        slot.closePath();
        panel.holes.push(slot);
      }
      section(f,panel,-.245,.256,cream);
      box(f,cream,0,eaves-.087,-.236,2*half+.18,.309,.823);
      box(f,stone,0,coping+.039,-.157,2*half+.221,.118,.598);
    }
    for (const s of sides) box(end(s),stone,0,coping+.033,-.105,depth+.197,.123,.386);

    // Aerial imagery resolves a dark green central roof with a shorter
    // service apron on the track end. Screen extent and vent sizes inferred.
    box(court,metal,-24.179,eaves+.126,-depth/2,8.332,.159,depth-.578);
    box(court,stone,26.1,eaves+.103,-depth/2,4.437,.162,depth-.603);
    for (let j=0; j<3; j++) {
      const x = -26.966+j*2.245;
      box(court,stone,x,eaves+.531,-5.862,1.976,.738,3.642);
      box(court,cream,x,eaves+.885,-5.862,2.062,.169,3.723);
      for (const z of [-6.716,-5.007]) box(court,metal,x,eaves+.963,z,1.508,.062,1.413);
    }
    const mesh: Plan = [[-19.683,-10.24],[23.275,-10.24],[23.275,-1.358],[-19.683,-1.358]];
    const height = coping + 2.441;
    for (let i=0; i<4; i++) {
      const [a,b] = mesh[i], [c,d] = mesh[(i+1)%4];
      const steps = i%2 ? 3 : 15;
      for (let j=0; j<steps; j++) {
        const x = a+(c-a)*j/steps, z = b+(d-b)*j/steps;
        frames.strut(court(x,eaves,z),court(x,height,z),.073);
        const mid = (j+.5)/steps;
        const u = a+(c-a)*mid, w = b+(d-b)*mid;
        frames.strut(court(u,eaves+.072,w),court(u,height,w),.044);
      }
      for (let j=0; j<=7; j++) {
        const y = height-.487*j;
        const gauge = j ? .049 : .081;
        frames.strut(court(a,y,b),court(c,y,d),gauge,4,gauge-(i%2)*.004);
      }
    }
    frames.flush(); cast.flush(); red.flush(); glazing.flush(); litGlass.flush();
    return group();
  },
};
