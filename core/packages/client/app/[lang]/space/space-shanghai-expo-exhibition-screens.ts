import { block, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { bridge, ends, flanks, ground, ridge, sides, type Pavilion } from './space-shanghai-expo-exhibition-kit';
import { roofWall, soffitBase } from './space-shanghai-expo-exhibition-roof';

const glassSetback = .18;
const screenBase = (portal: boolean, x: number) =>
  portal ? ground+16.75*(1-Math.abs(x-18)/18) : ground+4.15;

// The aperture and its light fitting share both the stagger and the
// cutoffs at the sloping soffit and the triangular entrance.
function apertures(portal: boolean, l: number, j: number) {
  const r = l+1.5, top = Math.min(soffitBase(l),soffitBase(r));
  const phase = j%2 ? .195 : -.195;
  let base = Math.max(screenBase(portal,l),screenBase(portal,r));
  const slots = [];
  for (let row=0; row<11; row++) {
    const h = ground + 4.97 + row*1.406 + phase;
    const gap = Math.max(.197, 1.026 - row*.095);
    const bottom = h-gap/2, cap = h+gap/2;
    if (bottom<=base+.017 || cap>=top-.08) continue;
    slots.push({ row, bottom, cap, x1: l+.75-gap/2, x2: r-.75+gap/2 });
    base = cap;
  }
  return slots;
}

// Screen detail and planting density from the designers' interview.
// https://www.ciid.com.cn/news/news_info?article_id=1903
// The outside skin follows the shallow folds of the two end walls,
// 180 mm in front of the glass. Punch each square out of the sheet.
export function punchedScreens({ m }: Pavilion) {
  for (const s of sides) {
    for (let start=-144; start<144; start+=18) {
      const portal = start === 0 || start === 18;
      const face: Face = (x,y,d=0) => [x,y,s*(roofWall(x)+d)];
      const low = (x: number) => screenBase(portal,x);
      const back = s < 0 ? m.blue : m.pearl;
      const end = start + 18;
      // At the gable apex the two profiles meet at a point.
      function band(l: number, r: number, a: number, b: number, c: number, d: number, glass = false) {
        const out = glass ? -glassSetback : 0;
        const part = glass ? back : m.sheet;
        const p = face(l,a,out), q = face(l,c,out), u = face(r,d,out), v = face(r,b,out);
        if (c-a > .001) part.triangle(p,q,u,l,a,l,c,r,d);
        if (d-b > .001) part.triangle(p,u,v,l,a,r,d,r,b);
      }
      band(start,end,low(start),low(end),soffitBase(start),soffitBase(end),true);
      for (let j=0; j<12; j++) {
        const l = start+j*1.5, r = l+1.5;
        let a = low(l), b = low(r);
        for (const {row,bottom,cap,x1,x2} of apertures(portal,l,j)) {
          band(l,r,a,b,bottom,bottom);
          band(l,x1,bottom,bottom,cap,cap);
          band(x2,r,bottom,bottom,cap,cap);
          if (row < 3 && Math.abs(l-18)<49) {
            // The lower sill of the opening can be seen at eye level.
            m.graphite.quad(face(x1,bottom),face(x1,bottom,-glassSetback),face(x2,bottom,-glassSetback),face(x2,bottom));
          }
          a = b = cap;
        }
        band(l,r,a,b,soffitBase(l),soffitBase(r));
      }
      if (portal) continue;
      // Dark shop glass below the shade. The four west and three east
      // auxiliary exits on each end are picked out by paired door stiles.
      const inner = start%36 === 0;
      m.glass.quad(face(start,ground,-.18),face(start,low(start),-.18),
        face(end,low(end),-.18),face(end,ground,-.18));
      for (const h of [ground+.1,ground+3.43,ground+4.16])
        m.graphite.strut(face(start,h,-.18),face(end,h,-.18),.105);
      for (let i=0; i<9; i++) {
        const x = start+2*i;
        m.graphite.strut(face(x,ground,-.18),face(x,ground+4.15,-.18),.091);
      }
      const stop = inner ? end-3.2 : start+3.2;
      m.steel.strut(face(stop,ground,-.16),face(stop,ground+3.44,-.16),.091);
      m.ice.strut(face(start,ground+1.16,-.139),face(end,ground+1.16,-.139),.042);
    }
  }
}

// A recessed linear uplight washes the lower part of each fritted
// window. The south is white. The north has an RGB installation, shown
// here in a quiet cool setting. Leave the small upper lights to the frit.
// https://www.alighting.cn/case/201041/V6686.htm
// https://www.cernet.edu.cn/rd/special_topic/expo2010/201006/t20100603_481755.shtml
export const expoExhibitionScreenDetails: ShanghaiSite = {
  key: 'expoExhibitionScreenDetails',
  ways: [],
  requires: [301743511],
  build(lots, material) {
    const site = block('Expo Exhibition screen lighting',[-1296,7669.75],lots,material);
    const [nw,ne,se,sw] = site.outline(301743511);
    const yaw = Math.atan2(ne[1]-nw[1]+se[1]-sw[1],ne[0]-nw[0]+se[0]-sw[0]);
    const north = new Members(site.g,site.finish('North blue wash',0x60849a,.31,.32,1.25));
    const south = new Members(site.g,site.finish('South white wash',0x8c9292,.29,.34,1.45));
    const trim = new Members(site.g,site.finish('Recessed lamp diffusers',0xb7cbd3,.19,.41,1.22));
    for (const s of sides) {
      const face: Face = (x,y,depth=0) => [x,y,s*(roofWall(x)-depth)];
      for (let start=-144; start<144; start+=18) {
        const portal = start===0 || start===18;
        for (let j=0; j<12; j++) {
          const left = start+j*1.5;
          for (const {row,bottom,cap,x1,x2} of apertures(portal,left,j)) {
            if (row>=6) break;
            // The end walls have a 680 mm enamel return. Keep the lamp
            // short of that return and the existing stainless jambs.
            const a = Math.max(-143.32,x1)+.036, b = Math.min(143.32,x2)-.036;
            const l = s>0 ? a : b, r = s>0 ? b : a;
            const sill = row<2 || (row===2 && Math.abs(left-18)<49);
            const height = bottom+(cap-bottom)*(.824-.041*row);
            // H3's 890 mm slab follows the east hall folds into this
            // cavity. Keep its original frit wherever it closes the gap.
            if (left>=45 && left<135 && bottom<bridge && height>bridge-.89) continue;
            const nose = (x: number) => row<2 ? face(x,bottom+.119,.094) :
              face(x,bottom,sill ? .054 : 0);
            // The lamp sits inside the two rows of deep sills. Its beam
            // widens towards the glass while the jambs stay in shadow.
            const u = l+s*.037, v = r-s*.037;
            if (row<2) trim.quad(face(u,bottom,.032),face(v,bottom,.032),nose(v),nose(u));
            // Fold back to the original glass instead of covering the
            // opening with a second flat pane. Only the front is visible.
            const wash = s>0 ? south : north;
            wash.quad(nose(u),nose(v),face(r,height,glassSetback),face(l,height,glassSetback));
          }
        }
      }
    }
    for (const part of [north,south,trim]) part.flush(g=>{ g.rotateY(-yaw); });
    const result = site.group();
    // The opaque frit and the screen already shade each recess.
    for (const mesh of result.children) mesh.castShadow = false;
    return result;
  },
};

// The aluminium gable is a free-standing triangular glazing frame,
// with a level head beam over the door bank. Evergreen venue branding
// deliberately excludes changing sponsors and temporary show banners.
// https://www.meipian.cn/1h4e9kt7
export function entranceGlazing({ m, vertical, label }: Pavilion) {
  for (const s of sides) {
    const f = ends(s,18,90*s);
    const h = ground+16.75, beam = ground+3.47, slope = 16.75/18;
    const width = (h-beam)/slope;
    m.glass.triangle(f(0,h),f(-width,beam),f(width,beam));
    for (const sign of sides) {
      const p = f(sign*18,ground), q = f(0,h);
      m.ice.strut(p,q,.694,4,.817);
      m.steel.strut(f(sign*17.47,ground,.315),f(0,h-.49,.315),.092);
      // The folded wing runs forward of the level glass plane. Close
      // that triangular return with an actual plate, from sill to peak.
      m.soffit.triangle(p,f(sign*18,ground,2.62),q);
      const shoulder = f(sign*width,beam);
      m.glass.triangle(p,shoulder,f(sign*width,ground));
      vertical(m.glass,f,sign*width,sign*12,ground,beam);
    }
    for (let k=-6; k<=6; k++) {
      const u = k * 2.05;
      m.steel.strut(f(u,beam,-.036),f(u,h-Math.abs(u)*slope,-.036),.041);
      for (let y=beam+1.92; y<h-Math.abs(u)*slope-.3; y+=1.92)
        m.ice.strut(f(u,y,-.103),f(u,y,.096),.122,5);
    }
    for (let y=beam+1.92; y<h-.35; y+=1.92) {
      const w = (h-y)/slope;
      m.steel.strut(f(-w,y,-.039),f(w,y,-.039),.039);
    }
    m.ice.strut(f(-width,beam),f(width,beam),.42,4,.53);
    m.graphite.strut(f(-width,beam-.268),f(width,beam-.268),.127,4,.081);
    // Several paired leaves are folded back. No pane or threshold
    // crosses the centerline from either square into the atrium.
    for (let j=-5; j<=5; j++) {
      const u = j*2.4;
      if (j) m.steel.strut(f(u,ground),f(u,beam-.22),.109);
      if (j === 5 || (j>=-1 && j<1)) continue;
      const a = u+.042, b = u+2.358, mid = u+1.2;
      vertical(m.glass,f,a,b,ground+.1,beam-.25);
      m.steel.strut(f(a,ground+.092),f(b,ground+.092),.164);
      m.steel.strut(f(mid,ground),f(mid,beam-.236),.07);
      m.ice.strut(f(a,ground+1.06,.044),f(b,ground+1.06,.044),.09);
      for (const dx of sides) m.steel.strut(f(mid+dx*.12,ground+.86,.057),f(mid+dx*.12,ground+1.36,.057),.054,6);
    }
    for (const side of sides) {
      const x = 2.4*side;
      m.glass.quad(f(x,ground),f(x,beam-.242),f(x,beam-.242,-1.08),f(x,ground,-1.08));
      m.steel.strut(f(x,ground,-1.08),f(x,beam-.242,-1.08),.092);
    }

    label(m.gilt,f,'上海世博展览馆',0,ground+7.56,.121,9.28,1.01);
    label(m.gilt,f,'SHANGHAI WORLD EXPO',0,ground+6.31,.121,8.72,.476);
    label(m.gilt,f,'EXHIBITION AND CONVENTION CENTER',0,ground+5.69,.121,12.18,.437);
    // Permanent green folded ridge and the curved blue stroke below it.
    m.jade.quad(f(-1.93,9.77,.118),f(0,11.58,.118),f(0,10.73,.118),f(-1.61,9.79,.118));
    m.jade.triangle(f(0,11.58,.118),f(1.98,9.75,.118),f(0,10.73,.118));
    m.jade.quad(f(.96,10.78,.118),f(1.46,11.23,.118),f(1.46,10.68,.118),f(1.2,10.58,.118));
    m.jade.triangle(f(1.46,11.23,.118),f(2.28,10.21,.118),f(1.46,10.68,.118));
    const arc = (u: number, base: boolean): Vec3 => f(2.35*u, (base?9.07:9.57)-.56*u*u, .121);
    for (let i=-8;i<8;i++) m.azure.quad(arc(i/8,false),arc(i/8,true),arc((i+1)/8,true),arc((i+1)/8,false));
  }
}

// Recessed service spines behind a planted lattice. Wider steel rails
// run continuously across the 18 m bays. The staggered diamond boxes
// are filled low down and progressively open to the sky near the eave.
export function livingWalls({ m, vertical, box }: Pavilion) {
  for (const s of sides) {
    const x = s*144, f = flanks(s,x,0);
    const bottom = ground+4.87, top = ridge-.56;
    vertical(m.graphite,f,-90,90,bottom,top,-.31);
    // The sloping rails pass uninterrupted through four rows. Keep
    // one member per rail instead of pieces at each planting module.
    const stride = (top-bottom)/4;
    for (const sign of sides) {
      for (let k=-3;k<50;k++) {
        const a = Math.max(-k,0), b = Math.min(50-k,4);
        const at = (row: number) => f(sign*(-90+3.6*(k+row)),bottom+row*stride,.205);
        m.steel.strut(at(a),at(b),.156);
      }
    }
    for (let i=0;i<10;i++) {
      const left = -90+i*18, right = left+18;
      vertical(m.sheet,f,left,right,ground,bottom,-.33);
      vertical(m.louvre,f,left+1.06,right-1.06,bottom-.78,bottom-.34,-.298);
      if (i%2 === 0) {
        vertical(m.louvre,f,left+6.24,left+11.76,ground,ground+3.96,-.292);
        m.steel.chain([f(left+6.23,ground,-.261),f(left+6.23,ground+3.98,-.261),
          f(left+11.77,ground+3.98,-.261),f(left+11.77,ground,-.261)],.114);
        m.lamp.strut(f(left+7.76,ground+4.035,-.269),f(left+10.24,ground+4.035,-.269),.092);
      }
      if (i) m.ice.strut(f(left,bottom),f(left,top),.23);
      // Five diamonds across and four rows of long diagonal folds.
      for (let r=0;r<4;r++) {
        const y = bottom + stride*r;
        for (let j=0;j<5;j++) {
          const a = left+3.6*j, b = a+3.6, mid = a+1.8;
          const seed = (j*7+i*11+r*5)%17;
          const plant = (seed+r)%3 ? m.fern : m.hedge;
          if (r<2 || (r===2 && seed<11) || (r===3 && seed<3)) {
            const peak = f(mid,y+stride/2,.172);
            plant.triangle(f(a,y,-.055),f(b,y,-.055),peak);
            plant.triangle(f(a,y+stride,-.055),f(b,y+stride,-.055),peak);
            if (r < 2 || seed%2) {
              plant.triangle(f(a,y,-.055),f(a,y+stride,-.055),peak);
              plant.triangle(f(b,y,-.055),f(b,y+stride,-.055),peak);
            }
          } else if (seed%4 === 0) {
            const h = y+stride/2;
            m.lamp.quad(f(mid-.12,h,.298),f(mid,h+.16,.298),f(mid+.12,h,.298),f(mid,h-.16,.298));
          }
        }
      }
    }
    for (const y of [bottom,top]) m.ice.strut(f(-90,y),f(90,y),.42);
    for (const side of sides) {
      const z1 = side*89.7, z2 = side*92.63;
      box(m.ice,Math.min(x,x-s*.68),Math.max(x,x-s*.68),Math.min(z1,z2),Math.max(z1,z2),ground,ground+19.81);
      m.ice.strut(f(side*90,bottom),f(side*90,top),.271);
    }
  }
}
