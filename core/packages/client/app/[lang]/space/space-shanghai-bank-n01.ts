import { CylinderGeometry, IcosahedronGeometry } from 'three';
import { block, front, length, localFace, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Huishan east lock. The western cheek and the discontinuous red-brown
// aprons follow the river edge in Esri World Imagery tiles 439102–439105.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214190/439103
// https://www.gooood.cn/shanghai-north-bund-riverside-mountain-block-landscape-china-by-office-myp-inc-east-china-architectural-design-research-co-ltd.htm
// https://www.shhk.gov.cn/xwzx/002014/20181121/d590bc17-b6c4-4368-a8dd-df4528cad708.html
// The designers' photographs show pale guides, a lower timber deck and
// planting in bands. Warm pier lights and blue-green uplighting follow
// Hongkou's lighting account. Spacing, profile depths and intensities
// are estimates. Keep the original lock, coloured signals and navigation gap.
const pavilion = 1322937147;
const local = ([x,z]: Point): Point => [x - 906, z - 205];
const at = (x: number, y: number, z: number): Vec3 => [x - 906, y, z - 205];
const random = (n: number) => Math.abs(Math.sin(n * 17.281 + .433) * 9757) % 1;

export const bankN01: ShanghaiSite = {
  key: 'bankN01', ways: [], requires: [pavilion],
  build(lots, material) {
    const {g, group, finish, outline} = block('Huishan east lock river elevation', [906, 205], lots, material);
    const stone = new Members(g, finish('salt grey granite', 0xb7af9f, .052, .76, .135));
    const teak = new Members(g, finish('red timber', 0x99563e, .042, .69, .142));
    const iron = new Members(g, finish('cast iron and rub rails', 0x29363c, .32, .54, .033));
    const alloy = new Members(g, finish('aluminium sleeves', 0xb3bfc2, .49, .34, .25));
    const brass = new Members(g, finish('bronze reflections', 0xb88451, .49, .4, .63));
    const lamp = new Members(g, finish('champagne coves', 0xffcf89, .06, .3, 2.96));
    const opal = new Members(g, finish('opal guide lamps', 0xf0f4ff, .05, .33, 1.86));
    const honey = new Members(g, finish('warm reveals', 0xffc482, .13, .41, .99));
    const teal = new Members(g, finish('blue green sidelight', 0x367668, .021, .86, .78));
    const sage = new Members(g, finish('leaf undersides', 0x749747, .022, .84, .58));

    function piece(m: Members, f: Face, a: number, b: number, low: number, high: number, back: number, out: number) {
      const l = f(a,low,out), r = f(b,low,out), u = f(b,high,out), v = f(a,high,out);
      const p = f(a,low,back), q = f(b,low,back), s = f(b,high,back), t = f(a,high,back);
      m.quad(l,r,u,v); m.quad(q,p,t,s);
      m.quad(v,u,s,t); m.quad(p,q,r,l);
      m.quad(p,l,v,t); m.quad(r,q,s,u);
    }
    function drum(m: Members, center: Vec3, radius: number, h: number) {
      g.add(new CylinderGeometry(radius, radius, h, 10), m.material, center);
    }
    function cluster(m: Members, center: Vec3, scale: Vec3, turn: number) {
      g.add(new IcosahedronGeometry(1, 0).scale(...scale).rotateY(turn), m.material, center);
    }

    // Both outer ends share the straight surveyed faces in huishanEast.
    // The easterly promenade bends slightly inland at 949 m. The wall and
    // rail do not. Keep all fittings on the river side of the 5.31 m path.
    const bank = (a: Point, b: Point) => localFace(...local(a), Math.atan2(b[1]-a[1], b[0]-a[0]));
    function parapet(a: Point, b: Point, first: number, last: number, rounded = false) {
      const f = bank(a,b), k = length(a,b) / (b[0] - a[0]);
      const start = (first - a[0]) * k, end = (last - a[0]) * k;
      const bays = Math.max(1, Math.round((end - start) / 6.57));
      const span = (end - start) / bays;
      const toe = rounded ? -.074 : .351;
      // Opaque channels sit behind the lenses. The existing steel top
      // rail is at 1.788 above the foundation and stays visible inland.
      piece(alloy,f,start+.015,end-.015,1.703,1.89,-.035,.094);
      piece(honey,f,start+.031,end-.031,1.511,1.723,.002,.085);
      for (let i=0; i<bays; i++) {
        const u=start+span*i, v=u+span, mid=(u+v)/2;
        const tone = (i+Math.round(a[0])) % 5;
        piece(tone === 1 ? honey : lamp,f,u+.08,v-.08,1.674,1.846,.067,.144);
        piece(iron,f,mid-.057,mid+.057,.561,1.779,.012,.116);
        piece(opal,f,mid-.081,mid+.081,.795,1.562,.094,.169);
        piece(stone,f,u+.038,v-.038,.212,.653,toe,toe+.209);
        piece(brass,f,u+.104,v-.104,.24,.45,toe+.183,toe+.262);
        piece(tone < 2 ? honey : lamp,f,u+.13,v-.13,.424,.611,toe+.2,toe+.288);
        // Three successive offsets keep the dark rubber insert distinct
        // from the reflected point of light in the water below each joint.
        const x = u + Math.min(.6, span / 3);
        piece(iron,f,x-.184,x+.184,-.34,.738,toe-.031,toe+.308);
        piece(alloy,f,x-.151,x+.151,.256,.715,toe+.283,toe+.341);
        piece(opal,f,x-.111,x+.111,.352,.639,toe+.32,toe+.41);
      }
    }
    parapet([704,237.47],[798.2,234.2],790.02,798.2);
    parapet([798.2,234.2],[877.4,236.5],798.2,877.13);
    parapet([913.2,222.7],[918.2,238.1],913.38,918.08);
    parapet([918.2,238.1],[1153,244.57],918.2,1049.975);

    // The aerial photograph shows a convex planted return outside the
    // coarse two-segment recess. It stops west of the red navigation mark.
    const bend: Plan = [[877.18,236.38],[881.86,235.97],[886.05,234.84],
      [889.91,232.93],[892.97,230.52],[895.21,227.59],[896.66,224.27],[896.93,222.58]];
    const apron = [...bend,[878.65,223.23] as Point].map(local);
    g.extrude({points:apron},-1.84,2.502,stone.material);
    for (let i=1; i<bend.length; i++) {
      const a=bend[i-1], b=bend[i], f=bank(a,b), w=length(a,b);
      parapet(a,b,a[0],b[0],true);
      piece(iron,f,.012,w-.012,.802,.874,-.051,.045);
      for (let j=0; j<2; j++) {
        const u=w*(j+.5)/2;
        piece(alloy,f,u-.04,u+.04,.541,1.754,-.126,.015);
      }
    }
    const bed: Plan = [[879.63,224.9],[891.94,224.37],[890.53,227.32],
      [887.42,229.65],[883.3,231.91],[879.07,232.06]];
    g.extrude({points:bed.map(local)},.571,.429,iron.material);
    for (const [x,z,w] of [[880.86,230.81,1.32],[881.23,227.13,1.45],[884.74,228.03,1.73],[888.36,225.83,1.21]]) {
      cluster(teal,at(x,1.22,z),[w,.94,w*.8],x);
      cluster(sage,at(x-.32,1.42,z+.68),[w*.84,.86,w*.66],z);
    }

    // Three lower timber landings, with separate black rub rails and steel
    // guide sleeves. The surveyed interruption from 960 to 990 is intentional.
    function landing(a: Point, b: Point, x0: number, x1: number) {
      // Keep transverse cuts parallel to Z at the change of tangent.
      const f: Face=(u,y,d=0)=>at(a[0]+u,y,a[1]+u*(b[1]-a[1])/(b[0]-a[0])+d);
      const l=x0-a[0], r=x1-a[0], bays=Math.max(1,Math.round((r-l)/11.6));
      const pitch=(r-l)/bays;
      piece(iron,f,l,r,-.119,.296,.696,3.762);
      piece(teak,f,l+.016,r-.016,.227,.42,.64,3.84);
      piece(iron,f,l+.062,r-.062,.146,.324,3.731,3.94);
      piece(brass,f,l+.046,r-.046,.342,.414,3.8,3.866);
      for (let i=0; i<bays; i++) {
        const u=l+pitch*(i+.5);
        piece(iron,f,u-.576,u+.576,.168,.374,.316,1.843);
        drum(alloy,f(u,1.083,1.31),.244,3.003);
        drum(iron,f(u,.718,1.31),.307,.697);
        drum(alloy,f(u,.978,1.31),.342,.094);
        drum(iron,f(u,2.502,1.31),.279,.185);
        drum(opal,f(u,2.765,1.31),.216,.38);
        drum(alloy,f(u,2.985,1.31),.283,.11);
        piece(iron,f,u-.276,u+.276,.011,.484,3.61,4.002);
        piece(honey,f,u-.18,u+.18,.331,.434,3.98,4.07);
        for (const sign of [-1,1]) {
          const cleat=u+sign*pitch*.31;
          piece(iron,f,cleat-.086,cleat+.086,.382,.664,3.061,3.234);
          piece(alloy,f,cleat-.263,cleat+.263,.602,.689,3.044,3.249);
        }
        for (let n=0; n<7; n++) {
          const s=u+pitch*(n-3)/7;
          piece(iron,f,s-.014,s+.014,.398,.43,.72,3.729);
        }
      }
    }
    landing([704,237.47],[798.2,234.2],790.02,798.17);
    landing([798.2,234.2],[877.4,236.5],798.23,874.27);
    landing([918.2,238.1],[1153,244.57],939.73,959.94);
    landing([918.2,238.1],[1153,244.57],989.96,1030.41);

    // The second line of light is carried by the existing esplanade poles.
    // The pavement takes a different bearing at x=949 than the outer wall.
    for (const [x,z,end,far] of [[798.2,234.2,877.4,236.5],[918.2,238.1,949,238.6],[949,238.6,1153,244.57]]) {
      const f=bank([x,z],[end,far]), w=Math.hypot(end-x,far-z), n=Math.round(w/13.2);
      for (let i=0; i<n; i++) {
        const u=(i+.5)*w/n;
        if (f(u,0,-4.93)[0]>143.5) continue;
        piece(alloy,f,u-.174,u+.174,3.803,4.992,-4.969,-4.814);
        piece(opal,f,u-.133,u+.133,3.914,4.844,-4.835,-4.724);
        piece(honey,f,u-.128,u+.128,5.412,5.566,-3.862,-3.103);
      }
    }
    for (const [x,z,turn] of [[869.26,191.79,3.2],[880.31,199.57,1.57],[874.15,218.99,0],
      [940.13,196.6,3],[970.14,194.63,3.189]]) {
      const f=localFace(...local([x,z]),turn);
      drum(opal,f(1.79,3.344),.274,.149);
    }

    // Add lower boughs on the river side of the planted islands, rooted
    // in the same beds as huishanLandings. The two tints describe the
    // canopy wash. No billboards or light meshes extend into the fairway.
    function boughs(x: number, z: number, h: number, r: number, base: number) {
      const anchor=at(x,base+h*.32,z);
      teak.strut(at(x,base-.273,z),anchor,.169,6);
      for (let i=0; i<5; i++) {
        const angle=.36+i*.61, radius=r*(.53+.47*random(x+z*i));
        const branch=at(x+radius*Math.cos(angle), base+h*(.48+.19*random(z+i)), z+radius*Math.sin(angle));
        const w=r*(.41+.29*random(i+x));
        teak.strut(anchor,branch,.095,5);
        cluster(i%3===1 ? sage : teal,branch,[w*1.16,w*1.08,w*.91],x+i);
      }
    }
    for (const [x,z,r] of [[859.73,207.57,3.95],[868.33,195.98,3.31],[874.28,213.36,4.42],
      [886.12,199.44,3.77],[889.47,213.94,2.85],[932.74,194.32,2.24],[946.43,193.36,2.64],
      [968.74,199.79,3.53],[921.27,220.74,1.66],[965.39,211.86,1.95]]) {
      boughs(x,z,6.8+random(z)*3.04,r*.63+1,.57);
    }
    const scatter=(n: number) => {
      const t=Math.sin(n*37.71+4.32)*10357.82;
      return t-Math.floor(t);
    };
    for (const [x0,end,z] of [[742,842,210],[988,1014,196]]) {
      for (let x=x0; x<end; x+=6.2+3.83*scatter(3*x)) {
        if (x<793) continue;
        boughs(x,z+4.21*Math.sin(x),4.88+4.2*scatter(x),2.76,.016);
      }
    }

    // Keep the original sill, shade fins and door openings on the lock
    // pavilion. The new bronze returns pick up the irregular south facade,
    // including the abrupt bend where the timber canopy turns the corner.
    sides(outline(pavilion),(a,b,i,w)=>{
      if (w<6 || Math.max(a[1],b[1]) < 1) return;
      const f=front(a,b), n=Math.round(w/2.58), bay=w/n;
      piece(brass,f,-w/2+.083,w/2-.083,11.812,12.248,-.064,.274);
      piece(lamp,f,-w/2+.093,w/2-.093,11.964,12.191,.217,.369);
      piece(iron,f,-w/2+.058,w/2-.058,5.467,5.611,1.388,1.762);
      for (let j=0; j<n; j++) {
        const u=bay*(j+.5)-w/2, l=u-bay/2+.186, r=u+bay/2-.154;
        piece((j+i)%5 ? lamp : opal,f,l,r,5.373,5.576,1.529,1.845);
        piece(brass,f,l-.047,l+.094,6.154,11.332,.041,.286);
        for (let floor=0; floor<2; floor++) {
          const y=1.289+5.19*floor, lit=(j+2*i+floor*3)%7;
          if (lit===3 || lit===5) continue;
          const edge=floor===1 && (i+j)%3!==0 ? u+.36 : l+.09;
          piece(lit===2 ? alloy : honey,f,edge,r-.041,y+.534,y+3.346,.021,.103);
          piece(iron,f,edge-.021,r,y+1.063,y+1.184,.084,.18);
          piece(brass,f,r-.092,r+.029,y+.427,y+3.626,.028,.198);
          piece(lit===0 ? opal : lamp,f,edge+.062,r-.128,y+3.168,y+3.303,.072,.191);
        }
      }
    });
    for (const m of [stone,teak,iron,alloy,brass,lamp,opal,honey,teal,sage]) m.flush();
    return group();
  },
};
