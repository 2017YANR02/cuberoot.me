import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, front, length, onFace, panel, planPoint, ribbon, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Former Lester Institute, 505 East Changzhi Road. ECADI's conservation
// report includes the 1934 elevations, SFAP photographs and 19.22 m datum.
// https://diis.org.cn/Cn/Data/View/492
// https://touch.shio.gov.cn/jsp/jrsh_detail.jsp?id=20230326210816056
// The dome profile, parapet and HVAC dimensions are estimates. Use the
// actual bends of way/1317964106, including the shorter east return.
export const bankB06: ShanghaiSite = {
  key: 'bankB06', ways: [1317964106],
  build(lots, material) {
    const { g, group, outline, finish } = block('Lester Institute', [-558.2, 92.15], lots, material);
    const p = outline(1317964106);
    const garden = front(p[11], p[12]), span = length(p[11], p[12]);
    const plan = (x: number, z: number) => planPoint(garden, x, z);
    const stone = heritageFinish(finish('honed granite', 0xc5b59f, .034, .8, .208), 'granite');
    const brick = heritageFinish(finish('Taishan facing brick', 0xb79776, .024, .83, .118), 'brick');
    const trim = heritageFinish(finish('light stone ribs', 0xe1ceb3, .052, .72, .435), 'trim');
    const roof = finish('rust terrace', 0xa66f54, .026, .78, .054);
    const metal = heritageFinish(finish('green steel', 0x2b403b, .42, .4, .029), 'bronze');
    const bronze = heritageFinish(finish('bronze reliefs', 0x917350, .49, .365, .135), 'bronze');
    const glass = heritageFinish(finish('cool casements', 0x43545a, .22, .27, .052), 'window');
    const warm = heritageFinish(finish('lit casements', 0x947759, .147, .29, .832), 'window');
    const glow = finish('opal pendants', 0xffdea3, .025, .3, 1.87);
    type Mat = THREE.Material;
    const box = (f: Face, x: number, y: number, d: number, w: number, h: number, t: number, m: Mat) =>
      panel(g, f, [w, h, t], [x, y, d], m);
    const pane = (f: Face, x: number, y: number, d: number, w: number, h: number, m: Mat) =>
      onFace(g, f, new THREE.PlaneGeometry(w, h).translate(x, y, d), m);
    const section = (f: Face, points: Plan, d: number, t: number, m: Mat) => {
      const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
      onFace(g, f, new THREE.ExtrudeGeometry(shape, {depth: t, bevelEnabled: false}).translate(0, 0, d), m);
    };
    const slab = (points: Plan, base: number, top: number, m: Mat) =>
      g.extrude({ points }, base, top - base, m);
    const both = [-1, 1];
    const pi = Math.PI;
    const faceAt = (f: Face, x: number, z: number, angle = 0): Face => {
      const c = Math.cos(angle), s = Math.sin(angle);
      return (u, y, d = 0) => f(x + u*c - d*s, y, z + u*s + d*c);
    };

    // The recess is cut into the ground plan, leaving a real covered walk
    // between the seven openings and the entrance doors. Do not resurface
    // the existing Lester Garden, its kerb or the service road outside.
    const half = span / 2;
    const body = [p[0], p[1], p[2], p[5], ...p.slice(6, 12),
      plan(half, -4.07), plan(-half, -4.07), p[12], p[13]];
    slab(p, -.41, .226, stone);
    box(garden,0,.023,.139,span-.193,.211,.413,stone);
    slab(body, .19, 14.226, brick);
    slab(body, 14.206, 14.309, roof);
    const upper = [plan(-half, -4.07), plan(half, -4.07), plan(half, -18.82), plan(-half, -18.82)];
    slab(upper, 14.309, 18.867, stone);
    slab(upper, 18.849, 18.963, roof);
    const wall = faceAt(garden, 0, -4.07);

    // Recessed behind the pilasters and the projecting brick spandrels.
    // The steel grid is set inside the outermost jambs on the public side.
    let sequence = 0;
    function sash(f: Face, x: number, y: number, w: number, h: number, dressed = false) {
      const lit = (++sequence * 13 + Math.floor(y * 3)) % 19 < 6;
      pane(f, x, y, .012, w, h, lit ? warm : glass);
      pane(f, x, y, .028, .049, h, metal);
      for (const n of (dressed ? [-.25, 0, .25] : [.184])) {
        pane(f, x, y + n*h, .035, w, .042, metal);
      }
      if (dressed) {
        for (const s of both) pane(f, x + s * w * .25, y, .023, .023, h, metal);
      }
    }
    const levels = [[2.813, 2.727], [7.618, 2.36], [12.019, 2.327], [16.152, 2.057]];
    const fields = [[.226, 1.462], [4.155, 6.453], [8.781, 10.871], [13.17, 15.143], [17.164, 18.865]];
    function courses(f: Face, start: number, end: number, floors: number, top: number) {
      for (let i = 0; i <= floors; i++) {
        const low = fields[i][0], high = i === floors ? top : fields[i][1];
        box(f, (start+end)/2, (low+high)/2, .061, end-start, high-low, .164, i ? brick : stone);
        if (i < floors) box(f, (start+end)/2, high-.057, .133, end-start+.022, .097, .148, stone);
      }
    }

    // Stepped end piers and shallow peaked parapets, each over a triplet.
    function wing(i: number, count: number) {
      const a = p[i], b = p[i+1], f = front(a, b), w = length(a, b);
      const pitch = (w - .52) / count;
      courses(f, -w/2, w/2, 3, 14.67);
      for (let j = 0; j <= count; j++) {
        const x = (j - count/2)*pitch;
        box(f, x, 7.924, .159, .564, 15.443, .401, stone);
        box(f, x, 8.41, .338, .283, 14.818, .161, trim);
        box(f, x, 15.739, .17, .354, .524, .337, stone);
        box(f, x, 15.995, .16, .241, .116, .274, trim);
        box(f, x, .371, .395, .174, .127, .105, glow);
        if (j === count) break;
        const centre = x + pitch/2, step = (pitch - .565) / 3;
        for (const side of both) {
          box(f, centre + side * step/2, 7.811, .099, step*.236, 12.892, .276, stone);
        }
        for (const [y, h] of levels.slice(0, 3)) {
          for (let col = -1; col <= 1; col++) sash(f, centre + col*step, y, step*.824, h, true);
        }
        section(f, [[x,14.39],[x+pitch,14.39],[x+pitch,14.703],[centre,15.038],[x,14.703]],
          -.289, .464, stone);
        for (const s of both) {
          g.beam(f(centre,15.046,.155), f(centre+s*pitch/2,14.707,.155), .086, trim, .178);
        }
        // Shallow tablet above the middle light of each group.
        box(f, centre, 14.107, .175, .896, .934, .135, trim);
        box(f, centre, 14.12, .242, .682, .738, .053, stone);
        section(f, [[centre-.243,14.373],[centre-.205,14.006],[centre,13.848],
          [centre+.205,14.006],[centre+.243,14.373]], .261, .055, brick);
      }
    }
    wing(12, 5);
    wing(10, 4);
    wing(8, 1);

    // The northern hall has a separate low roof. Keep the two re-entrant
    // corners in the survey instead of spanning the courtyard with a slab.
    const hall = [p[2],p[3],p[4],p[5]];
    slab(hall, .192, 10.893, stone);
    slab(hall, 10.86, 10.982, bronze);
    function secondary(f: Face, w: number, count: number, floors: number) {
      const pitch = (w-.76)/count;
      const top = floors === 3 ? 14.47 : 11.152;
      courses(f, -w/2, w/2, floors, top);
      for (let i = 0; i < count; i++) {
        const x = (i+.5-count/2)*pitch;
        for (const [y,h] of levels.slice(0,floors)) sash(f, x, y, pitch*.71, h, false);
        if (i) box(f, x-pitch/2, (top+1.34)/2, .054, pitch*.313, top-1.285, .161, stone);
      }
      box(f, 0, top+.023, .012, w+.063, .104, .393, trim);
    }
    for (const [i,n] of [[0,14],[1,2],[2,8],[3,7],[4,8],[5,2],[6,13],[7,6],[9,3],[13,9]]) {
      const a=p[i], b=p[(i+1)%p.length];
      secondary(front(a,b), length(a,b), n, i>=2 && i<=4 ? 2 : 3);
    }
    // Three northlights over the original drawing studios.
    const back = front(p[3],p[4]), hw = length(p[3],p[4]) - 1.15;
    for (let j = 0; j < 3; j++) {
      const z = -1.52-j*7.49;
      box(back,0,13.051,z-.019,hw+.021,.111,.175,stone);
      const slope = faceAt(back, hw/2, z, pi/2);
      section(slope, [[-7.337,10.901],[0,10.901],[0,13.072]], -.003, hw, roof);
      for (let k = -4; k <= 4; k++) {
        const x = k*hw/9;
        box(back,x,12.105,z+.029,hw/9-.081,1.69,.111,glass);
        pane(back,x,12.122,z+.092,.053,1.706,metal);
      }
    }

    for (const side of both) {
      const x=side*(half+5.026)*.5, pitch=(half-5.026)/4;
      for (const [y,h] of levels.slice(1)) {
        for (let i = -1.5; i <= 1.5; i++) sash(wall, x+i*pitch, y, pitch*.832, h, true);
      }
      for (let j = -2; j <= 2; j++) {
        const width = j%2===0 ? .363 : .222;
        box(wall, x+j*pitch, 11.919, .144, width, 14.486, .348, trim);
        if (j%2===0) box(wall, x+j*pitch, 19.286, .095, .274, .76, .31, stone);
      }
      const cheek=faceAt(garden,side*half,-2.035,side*pi/2);
      for (const [y,h] of levels.slice(1,3)) {
        for (let j=-1;j<=1;j++) sash(cheek,j*1.121,y,1.01,h);
        box(cheek,0,y-h/2,.049,3.491,.095,.168,trim);
      }
      box(cheek,0,14.357,-.05,4.127,.18,.242,trim);
      const flank = faceAt(wall, side*half, -7.375, -side*pi/2);
      for(let i=-3;i<=3;i++) sash(flank, i*1.87, 16.17, 1.221, 2.03);
      box(flank, 0, 19.031, -.016, 14.74, .381, .339, stone);
    }
    box(wall, 0, 19.014, -.045, span, .412, .363, trim);
    const topBack=faceAt(wall,0,-14.75,pi);
    box(topBack, 0, 18.986, -.053, span, .379, .368, stone);
    for (let j = -5; j <= 5; j++) sash(topBack, 1.929*j, 16.116, 1.4, 2.061);

    // Seven pointed arches have full thickness. The arch is two separate
    // sweeps with a cusp, as seen in SFAP's restored portico photographs.
    const pitch = span/7;
    const pointed = (x: number, spring: number, radius: number, rise: number): Plan =>
      Array.from({length: 13}, (_, i) => {
        const t=(i-6)/6;
        return [x+radius*t*(1.47-.47*Math.abs(t)),spring+rise*(1-t*t*.63-.37*Math.abs(t))];
      });
    const arcade: Plan = [[-half,4.495],[-half,.19]];
    for (let i = -3; i <= 3; i++) {
      const x=i*pitch, r=pitch*.382;
      arcade.push([x-r,.19], ...pointed(x,1.793,r,1.577), [x+r,.19]);
      const arch = (rad: number, lift: number, d: number) =>
        pointed(x,1.793,rad,lift).map(([u,y])=>garden(u,y,d));
      ribbon(g, arch(r+.085,1.672,.029),arch(r,1.577,.107),trim);
      // The gridded transoms and opal lamps are visible through the arch.
      box(wall,x,2.229,.015,2.789,4.056,.122,stone);
      const doors=Math.abs(i)<2;
      box(wall,x,1.358,.099,doors?1.458:2.297,2.294,.099,doors?bronze:metal);
      for (const s of both) {
        if (doors) {
          box(wall,x+s*.338,1.676,.151,.571,1.407,.043,glass);
          box(wall,x+s*.081,1.492,.176,.032,.39,.073,trim);
          pane(wall,x+s*1.021,1.711,.096,.361,1.417,metal);
        } else {
          pane(wall,x+s*.544,1.41,.16,1.048,2.096,warm);
        }
      }
      if (!doors) for(let j=-2;j<=2;j++) pane(wall,x,1.415+j*.343,.175,2.199,.051,metal);
      box(wall,x,3.404,.091,2.472,1.493,.054,i===0?warm:glass);
      for(let j=-3;j<=3;j++) pane(wall,x+j*.303,3.404,.122,.034,1.493,metal);
      for(let j=-2;j<=2;j++) pane(wall,x,3.404+j*.252,.126,2.472,.026,metal);
      g.add(new THREE.CylinderGeometry(.024,.024,1.39,6),metal,garden(x,3.632,-1.727));
      g.add(new THREE.CylinderGeometry(.113,.105,.244,8),glow,garden(x,2.837,-1.727));
    }
    arcade.push([half,.19],[half,4.495]);
    section(garden,arcade,-.39,.423,stone);
    box(garden,0,4.466,-1.987,span+.206,.357,4.469,stone);
    box(garden,0,4.568,.211,span+.318,.131,.241,trim);
    box(garden,0,4.993,-.051,span,.807,.295,stone);
    box(garden,0,5.396,-.063,span+.028,.087,.386,trim);
    for(let j=-3.5;j<=3.5;j++){
      const x=j*pitch*.966;
      box(garden,x,5.007,.107,.463,.784,.121,stone);
      section(garden,[[x-.161,5.291],[x-.158,5.022],[x-.118,4.929],[x,4.882],
        [x+.118,4.929],[x+.158,5.022],[x+.161,5.291]],.153,.045,trim);
      // Short diagonal leaf relief and bead on each stone tablet.
      g.beam(garden(x-.124,4.995,.201),garden(x+.127,5.185,.201),.038,bronze);
      g.add(new THREE.CylinderGeometry(.039,.039,.033,8).rotateX(pi/2),bronze,garden(x,4.973,.198));
    }

    // Octagonal tower and triple lights. The three exposed faces continue
    // down to the arcade. The rear faces emerge above the upper terrace.
    const axis = -6.55, apothem = 5.08, edge = apothem*Math.tan(pi/8);
    const tower = faceAt(garden,0,axis);
    const octagon = Array.from({length: 8}, (_, i) => {
      const a=(2*i+1)*pi/8, r=apothem/Math.cos(pi/8);
      return plan(-r*Math.sin(a),axis+r*Math.cos(a));
    });
    slab(octagon,4.587,22.469,stone);
    for (let i=0;i<8;i++) {
      const a=i*pi/4;
      const f=faceAt(tower,-apothem*Math.sin(a),apothem*Math.cos(a),a);
      const full=i===0 || i===1 || i===7, bottom=full ? 4.615 : 18.847;
      box(f,edge-.077,(bottom+23.066)/2,.035,.409,23.066-bottom,.311,trim);
      for (const s of both) {
        box(f,s*1.253,(bottom+20.605)/2,.054,.173,20.605-bottom,.181,trim);
      }
      if (full) for (const [y,h] of levels.slice(1)) {
        for (let j=-1;j<=1;j++) sash(f,.736*j,y,.667,h);
        box(f,0,y-h/2,.042,2.317,.111,.179,trim);
      }
      // Three separate lancets within the larger pointed hood.
      for (let k=-1;k<=1;k++) {
        const x=.741*k, y=20.299-.296*Math.abs(k);
        section(f,[[x-.342,19.039],[x-.34,y],[x-.242,y+.299],[x,y+.515],
          [x+.242,y+.299],[x+.34,y],[x+.342,19.039]],-.031,.068,i%3===0?warm:glass);
        pane(f,x,19.572,.045,.037,1.101,metal);
      }
      const hood=(r: number,rise: number,d:number)=>
        pointed(0,19.974,r,rise).map(([x,y])=>f(x,y,d));
      ribbon(g,hood(1.332,1.204,-.012),hood(1.166,1.062,.14),trim);
      box(f,0,18.978,.055,2.34,.145,.191,trim);
      box(f,0,22.398,-.036,2*edge,.233,.293,trim);
      for(let j=-2;j<=2;j++) box(f,j*.727,22.696,-.099,.363,.566,.331,stone);
    }

    // Sixteen raised ribs belong to the dome skin itself. The battens
    // run from the drum to the round skylight, tapering at the crown.
    const profile = [[4.137,22.392],[4.137,25.282],[4.027,26.172],[3.811,26.908],
      [3.459,27.617],[2.97,28.168],[2.339,28.559],[1.487,28.837]];
    const dome=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),64);
    const pos=dome.getAttribute('position');
    for (let i=0;i<pos.count;i++) {
      if (Math.floor(i/profile.length)%4===0) {
        pos.setXYZ(i,pos.getX(i)*1.052,pos.getY(i),pos.getZ(i)*1.052);
      }
    }
    onFace(g,tower,dome,trim);
    for (let j=0;j<16;j++) {
      const a=(j+.5)*pi/8;
      const f=faceAt(tower,-4.137*Math.sin(a),4.137*Math.cos(a),a);
      section(f,[[-.132,22.461],[-.132,25.199],[0,25.564],[.132,25.199],[.132,22.461]],
        -.138,.143,j%4===0?warm:metal);
    }
    g.add(new THREE.CylinderGeometry(1.55,1.631,.231,24),bronze,tower(0,28.864));
    g.add(new THREE.CylinderGeometry(1.169,1.428,.241,24),glass,tower(0,29.059));

    // Set the plant back along the two street edges as in the aerial
    // view. Preserve the large uninterrupted red terraces on the south.
    function plant(f: Face, x: number, d: number, base: number, count: number) {
      box(f,x,base+.069,d,1.23*count,.181,1.429,metal);
      for (let j=0;j<count;j++) {
        const u=x+(j-(count-1)/2)*1.23;
        box(f,u,base+.613,d,1.18,.939,1.36,stone);
        pane(f,u,base+.639,d+.688,.956,.681,metal);
        g.add(new THREE.CircleGeometry(.408,10).rotateX(-pi/2),metal,f(u,base+1.089,d));
      }
    }
    for (const i of [0,6]) {
      const f=front(p[i],p[i+1]), s=i===0?1:-1;
      plant(f,s*7.825,-2.212,14.309,8);
      plant(f,s*9.446,-4.36,14.309,5);
      box(f,-s*9.008,15.831,-8.329,6.144,3.129,5.979,brick);
      box(f,-s*9.008,17.446,-8.329,6.386,.155,6.208,stone);
      const vent=faceAt(f,-s*9.008,-11.3185,pi);
      for(let j=-2;j<=2;j++) sash(vent,j*1.053,16.051,.831,.788);
      plant(garden,s*8.309,-13.945,18.963,3);
    }
    return group();
  },
};
