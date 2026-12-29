import { DoubleSide, type Mesh } from 'three';
import { block } from './space-shanghai-block';
import { ends, ground, sides } from './space-shanghai-expo-exhibition-kit';
import { roofWall } from './space-shanghai-expo-exhibition-roof';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The stainless screen stands in front of the glass. The lower square
// openings show the folded jambs most clearly from the street and portico.
// https://www.ciid.com.cn/news/news_info?article_id=1903
function streetReveals(s: number, stainless: Members, shadow: Members) {
  const face = (x: number, y: number, depth = 0): Vec3 => [x,y,s*(roofWall(x)-depth)];
  // The 680 mm enamel returns of livingWalls close the outermost jambs.
  const edge = 144-.68;
  for (let bay=-144; bay<144; bay+=18) {
    const portal = bay===0 || bay===18;
    if (!portal) {
      // Close the underside over the shop glass up to the existing
      // 105 mm transom, whose centre lies 180 mm behind the screen.
      const slope = (roofWall(bay+18)-roofWall(bay))/18;
      const y = ground+4.15, back = .18-.105/2*Math.hypot(1,slope);
      // Join the east hall's two end partitions on their existing axes.
      const left = Math.max(-edge,bay), right = Math.min(edge,bay+18);
      const cuts = [left,...[45,135].filter(x=>x>left && x<right),right];
      for (let i=1; i<cuts.length; i++) {
        const l = cuts[i-1], r = cuts[i];
        shadow.quad(face(l,y),face(r,y),face(r,y,back),face(l,y,back));
      }
    }
    for (let j=0; j<12; j++) {
      // Match punchedScreens' stagger and sloping cutout at both gables.
      // It already supplies the three rows of central sills. Beyond these
      // the two lowest rows are the ones seen clearly from the pavement.
      const start = bay+1.5*j, mid = start+.75;
      const sillExists = Math.abs(start-18)<49;
      const lower = portal ? 16.75*(1-(Math.abs(mid-18)-.75)/18) : 4.15;
      for (let row=0; row<(sillExists ? 3 : 2); row++) {
        const h = 4.97+row*1.406+(j%2 ? .195 : -.195);
        const half = (1.026-row*.095)/2;
        if (h-half<=lower+.017) continue;
        const a = Math.max(-edge,mid-half), b = Math.min(edge,mid+half);
        const low = ground+h-half, high = ground+h+half;
        for (const x of [a,b]) {
          if (Math.abs(x)===edge) continue;
          stainless.quad(face(x,low),face(x,high),face(x,high,.18),face(x,low,.18));
        }
        shadow.quad(face(a,high),face(b,high),face(b,high,.18),face(a,high,.18));
        if (!sillExists) stainless.quad(face(a,low),face(b,low),face(b,low,.18),face(a,low,.18));
      }
    }
  }
}

// The entrance photograph shows joints across the white diagonal fascias
// at the glazing courses. Estimate a 24 mm joint on the existing 817 mm face.
function gableJoints(s: number, shadow: Members) {
  const front = ends(s,18,90*s), span = Math.hypot(18,16.75), depth = .355;
  for (const side of sides) {
    for (let h=3.47; h<16.75; h+=1.92) {
      const x = 18*(1-h/16.75);
      // Stop at the folded cheek until the fascia stands proud of it.
      // The silver trim occupies the innermost 98 mm of the diagonal.
      const outer = roofWall(18+x)>90+depth ? 0 : .39;
      const seam = (u: number, v: number) => front(
        side*(x+(16.75*u-18*v)/span), ground+h+(18*u+16.75*v)/span, depth);
      shadow.quad(seam(-.31,-.012),seam(outer,-.012),seam(outer,.012),seam(-.31,.012));
    }
  }
}

export const expoStreetExhibition: ShanghaiSite = {
  key: 'expoExhibitionReveals',
  ways: [],
  requires: [301743511],
  build(lots, material) {
    const site = block('Expo Exhibition Hall street reveals',[-1296,7669.75],lots,material);
    // Same two long edges and metre frame as exhibitionKit.
    const [nw,ne,se,sw] = site.outline(301743511);
    const yaw = Math.atan2(ne[1]-nw[1]+se[1]-sw[1],ne[0]-nw[0]+se[0]-sw[0]);
    const stainless = new Members(site.g,site.finish('Folded stainless jambs',0x92999c,.49,.38,.102));
    const shadow = new Members(site.g,site.finish('Recessed heads and joints',0x465057,.35,.4,.085));
    stainless.material.side = shadow.material.side = DoubleSide;
    for (const s of sides) {
      streetReveals(s,stainless,shadow);
      gableJoints(s,shadow);
    }
    stainless.flush();
    shadow.flush();
    const group = site.group();
    for (const mesh of group.children as Mesh[]) mesh.geometry.rotateY(-yaw);
    return group;
  },
};
