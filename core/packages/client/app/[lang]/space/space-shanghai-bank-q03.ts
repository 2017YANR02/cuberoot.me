import * as THREE from 'three';
import { between, block, length, type Plan, type Point } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial, tree } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import { deck, drop, mix } from './space-shanghai-wangjiang-three-kit';
import type { Vec3 } from './space-state';

// Atelier Z+ identifies No. 16 in both the aerial and street photographs.
// Its lounge is at the north end and the copper roof falls towards the
// cycleway. Horizontal dimensions and roof levels follow the standard
// station sections, shared with No. 3. The map height of 12 m is a fallback.
// https://www.gooood.cn/river-view-service-stations-east-bund-pudong-shanghai-china-atelier-z.htm
// https://www.openstreetmap.org/way/865188876
// https://server.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer/tile/19/214336/439044
const station = 865188876;
const centre: Point = [-2973.95,9757.25];
const front = 3.82, back = -4.26, north = -6.08;
const oblique = (x: number) => front + (x-2.5)*1.2/5.3;

export const bankQ03: ShanghaiSite = {
  key: 'bankQ03', ways: [station],
  build(lots,material,font) {
    const {g,finish,group,outline} = block('Wangjiang station 16',centre,lots,material);
    // +X along the river towards Qiantan, +Z towards the Huangpu. Bake
    // this rotation into the batches, retaining the common block origin.
    const [a,b,c,d] = outline(station);
    if (Math.abs(length(a,d)-17.94)>.18 || Math.abs(length(a,b)-12.3)>.18 ||
        Math.hypot(...between(a,c,.5))>.1) throw Error('Review Wangjiang 16 against the Houtan survey');
    const heading = Math.atan2(d[1]-a[1],d[0]-a[0]);
    const part = (...args: Parameters<typeof finish>) => new Members(g,finish(...args));
    const copper = part('Copper alloy standing seam',0x9b5044,.39,.4,.095);
    const fir = part('Douglas fir boards',0xbc8050,.047,.64,.44);
    const glulam = part('Illuminated rafters',0xe5b079,.035,.61,.83);
    const teak = part('Weathered decking',0x845c43,.055,.66,.15);
    const graphite = part('Steel frames',0x29333a,.31,.48,.07);
    const steel = part('Pale aluminium',0xb8bfbe,.43,.35,.15);
    const pane = new Members(g,architecturalGlass(finish('Lounge glazing',0xc5e2e6,.24,.22,.001)));
    const linen = part('Reading tables and pavers',0xe2d9c5,.08,.52,.34);
    const light = part('Warm eaves and ceiling lights',0xffdfad,.13,.31,2.28);
    const foliage = plantMaterial(finish('Riverside canopy',0xd1e8ba,0,.79,.037));
    const box = (m: Members, x:number, y:number, z:number, w:number, h:number, depth:number) =>
      g.box([w,h,depth],[x,y,z],m.material);
    const slab = (m: Members, points: Plan, y:number, depth:number) =>
      g.extrude({points},y-depth,depth,m.material);

    // Roof coordinates are independent of the rectangular decking. The
    // service wing sits higher at the back, opening a narrow triangular
    // clerestory above the passage. Each pair of edge points defines one
    // straight timber across a twisted surface.
    const nf: Vec3 = [-8.4,5.55,5.7], sf: Vec3 = [8.4,4.49,5.7];
    const nr: Vec3 = [-8.4,3.25,-5.49], sr: Vec3 = [8.4,4.13,-5.7];
    const low: Vec3 = [-.125,2.77,-5.49], high: Vec3 = [-.125,3.33,-5.7];
    const left: Vec3 = [-3.65,4.42,2.63], right: Vec3 = [2.45,4.1,2.63], tip: Vec3 = [-.015,3.57,.28];
    const faces: [Vec3,Vec3,Vec3][] = [];
    function roofTriangle(p: Vec3,q: Vec3,r: Vec3,m: Members) {
      faces.push([p,q,r]);
      copper.triangle(p,q,r);
      m.triangle(drop(p,.185),drop(r,.185),drop(q,.185));
    }
    function fan(p: Vec3,q: Vec3,r: Vec3,s: Vec3,n: number) {
      for (let j=0;j<n;j++) {
        const u = j/n, v = (j+1)/n, mid = (j+.5)/n;
        const e = mix(p,q,u), f = mix(p,q,v), h = mix(r,s,u), k = mix(r,s,v);
        const lining = j%7===3 ? fir : glulam;
        roofTriangle(e,f,h,lining);
        if (r !== s) roofTriangle(f,k,h,lining);
        const outer = mix(p,q,mid), inner = mix(r,s,mid);
        const end = mix(outer,inner,r === s ? .78 : .989);
        const start = mix(outer,inner,.015);
        fir.strut(drop(start,.306),drop(end,.306),.079,4,.255);
        if (j%3 === 1) {
          const [x,y,z] = mix(outer,inner,.43);
          box(light,x,y-.207,z,.112,.053,.107);
        }
      }
    }
    fan(nf,sf,left,right,24);
    fan(nr,nf,tip,left,17);
    fan(sf,sr,right,tip,17);
    fan(sr,high,tip,tip,12);
    fan(low,nr,tip,tip,12);
    pane.triangle(left,right,tip);
    faces.push([left,right,tip]);

    // Trim every transom to its own underside sample. This keeps the
    // overhanging rafters outside the glass and the bookcase inside.
    function level(x:number,z:number) {
      for (const [p,q,r] of faces) {
        const dx = q[0]-p[0], dz = q[2]-p[2], ex = r[0]-p[0], ez = r[2]-p[2];
        const area = dx*ez-ex*dz;
        const u = ((x-p[0])*ez-(z-p[2])*ex)/area;
        const v = ((z-p[2])*dx-(x-p[0])*dz)/area;
        if (u>=-1e-6 && v>=-1e-6 && u+v<=1.000001) return p[1]+u*(q[1]-p[1])+v*(r[1]-p[1]);
      }
      throw Error('Wangjiang 16 member outside the roof');
    }
    for (const [p,q] of [[nf,sf],[sf,sr],[sr,high],[low,nr],[nr,nf]]) {
      copper.quad(drop(p,.185),drop(q,.185),q,p);
      copper.strut(drop(p,.081),drop(q,.081),.082,4,.234);
      teak.strut(drop(p,.204),drop(q,.204),.058,4,.045);
    }
    for (const [x,y,z] of [nf,sf,nr,sr,low,high]) box(copper,x,y-.078,z,.089,.236,.089);
    const cut = mix(tip,high,(low[2]-tip[2])/(high[2]-tip[2]));
    pane.triangle(tip,low,cut);
    for (const [p,q] of [[left,right],[right,tip],[tip,left],[low,tip],[high,tip]]) {
      steel.strut(p,q,.104,4,.17);
      fir.strut(drop(p,.23),drop(q,.23),.146,4,.327);
    }
    for (const u of [.29,.596]) {
      steel.strut(mix(left,right,u),mix(left,tip,u/.596),.062,4,.098);
    }
    // The metal seams change direction across the hips. Divide them at
    // the centre so that the raised profile hugs the ruled roof panels.
    function seam(p: Vec3,q: Vec3) {
      const at = (t:number): Vec3 => {
        const [x,,z] = mix(p,q,t);
        return [x,level(x,z)+.018,z];
      };
      teak.chain([at(.005),at(.5),at(.995)],.018,4,false,.029);
    }
    for (let j=1;j<50;j++) {
      const p = mix(nf,sf,j/50);
      const [l,r] = p[0]<left[0] ? [nf,left] : p[0]>right[0] ? [right,sf] : [left,right];
      seam(p,mix(l,r,(p[0]-l[0])/(r[0]-l[0])));
    }
    for (const [f,r,k,split] of [[nf,nr,left,low],[sf,sr,right,high]]) {
      for (let i=1;i<33;i++) {
        const p = mix(f,r,i/33);
        const [s,t] = p[2]>k[2] ? [f,k] : p[2]>tip[2] ? [k,tip] : [tip,split];
        seam(p,mix(s,t,(p[2]-s[2])/(t[2]-s[2])));
      }
    }

    // Steel underframe and exposed floor joists hold the cantilevered
    // timber deck clear of the grass. The piers reach below city grade.
    for (const x of [-7.56,-4.92,-1.42,2.4,6.94]) {
      for (const z of [-4.56,-.14,4.64]) box(graphite,x,-.163,z,.22,.662,.24);
      box(teak,x,.145,.48,.18,.147,11.9);
    }
    box(graphite,-.18,.264,.49,16.14,.136,12.03);
    for (let j=0;j<81;j++) {
      const z = -5.53+12.05*(j+.5)/81;
      const wood = j%9===2 ? fir : teak;
      for (let i=0;i<3;i++) {
        const offset = (j%3-1)*.73;
        const l = i===0 ? -8.25 : -8.25+5.38*i+offset;
        const r = i===2 ? 7.89 : -8.25+5.38*(i+1)+offset;
        wood.quad([l+.004,deck,z-.069],[l+.004,deck,z+.069],[r-.004,deck,z+.069],[r-.004,deck,z-.069]);
      }
    }
    for (const x of [-8.25,7.89]) box(fir,x,.278,.493,.057,.125,12.06);
    for (const z of [-5.53,6.52]) box(fir,-.18,.278,z,16.17,.124,.046);
    box(linen,1.43,.028,6.98,1.98,.323,.94);
    box(steel,1.43,-.048,7.62,1.98,.201,.47);
    for (let j=0;j<7;j++) box(linen,1.43,-.093,8.05+j*.42,1.98,.173,.33);
    for (let i=0;i<3;i++) box(linen,-6.8,.158-.079*i,-5.78-.38*i,2.74,.36-.081*i,.4);
    // The east-bound threshold leads to the near edge of way 441860473,
    // which is 15.7 m behind the station centre on this transverse axis.
    box(steel,1.59,.013,-5.82,2.26,.338,.64);
    slab(linen,[[.46,-6.1],[2.72,-6.1],[2.69,-14.04],[.43,-14.71]],.007,.19);
    for (let j=0;j<12;j++) box(steel,1.58,.01,-6.36-j*.677,2.24,.015,.029);

    // Panoramic three-sided reading room. The central passage remains
    // clear, with an open leaf set back inside the room.
    const xyz = ([x,z]: Point,h:number): Vec3 => [x,h,z];
    function curtain(p:Point,q:Point,n:number,door=-1) {
      for (let i=0;i<n;i++) {
        const l = between(p,q,i/n), r = between(p,q,(i+1)/n);
        const hl = level(...l)-.45, hr = level(...r)-.45, floor = i===door ? deck+2.15 : deck+.057;
        steel.strut(xyz(l,deck),xyz(l,hl),.077);
        if (i+1===n) steel.strut(xyz(r,deck),xyz(r,hr),.083);
        steel.strut(xyz(l,floor),xyz(r,floor),.057);
        steel.strut(xyz(l,hl),xyz(r,hr),.08,4,.086);
        glulam.strut(xyz(l,hl+.135),xyz(r,hr+.135),.19,4,.248);
        light.strut(xyz(l,hl-.056),xyz(r,hr-.056),.043,4,.027);
        pane.quad(xyz(l,floor),xyz(r,floor),xyz(r,hr),xyz(l,hl));
        if (i!==door) copper.strut(xyz(l,deck+.66),xyz(r,deck+.66),.021,4,.049);
      }
    }
    curtain([north,front],[0,front],6);
    curtain([north,back],[north,front],8);
    curtain([0,front],[0,.46],3,1);
    const info: Vec3 = [north+.49,3.69,front+.018];
    g.add(new THREE.TorusGeometry(.182,.011,4,24),linen.material,info);
    box(linen,info[0],info[1]-.024,info[2],.022,.148,.014);
    g.add(new THREE.CircleGeometry(.021,10),linen.material,[info[0],info[1]+.094,info[2]]);
    const gate = 2.7;
    pane.quad([-1.08,deck,gate],[0,deck,gate],[0,deck+2.13,gate],[-1.08,deck+2.13,gate]);
    for (const x of [-1.08,0]) box(steel,x,deck+1.06,gate,.047,2.12,.057);
    for (const y of [deck+.035,deck+2.11]) box(steel,-.54,y,gate,1.13,.056,.059);
    box(graphite,-.96,deck+1.04,gate+.076,.031,.48,.103);

    // Raking weatherboards on the splayed service wing. Narrow returns
    // in the open passage expose the thickness of its glulam skin.
    function boards(p:Point,q:Point,bottom=deck) {
      const n = Math.ceil(length(p,q)/.146);
      for (let j=0;j<n;j++) {
        const l = between(p,q,j/n), r = between(p,q,(j+1)/n);
        const l1 = between(l,r,.038);
        const hl = level(...l)-.18, hr = level(...r)-.18;
        const h1 = hl+(hr-hl)*.038;
        const timber = j%7===2 || j%13===1 ? glulam : fir;
        timber.quad(xyz(l1,bottom),xyz(r,bottom),xyz(r,hr),xyz(l1,h1));
        teak.quad(xyz(l,bottom),xyz(l1,bottom),xyz(l1,h1),xyz(l,hl));
        if (j%6===0) teak.strut(xyz(l,bottom),xyz(l,hl),.017);
      }
    }
    boards([2.5,front],[7.8,oblique(7.8)]);
    boards([7.8,oblique(7.8)],[7.8,-5.11]);
    boards([7.8,-5.11],[2.5,-5.11]);
    boards([2.5,-5.11],[2.5,-1.66]);
    boards([2.5,-1.66],[2.5,.48],deck+2.1);
    boards([2.5,.48],[2.5,front]);
    box(graphite,3.32,deck+1.13,-.59,.14,2.27,2.56);
    box(fir,2.91,deck+1.08,.47,.84,2.16,.11);
    box(fir,2.91,deck+1.08,-1.66,.84,2.16,.11);
    box(light,2.58,deck+2.054,-.59,.1,.065,2.13);
    for (let j=0;j<10;j++) {
      box(graphite,7.83,2.57,j-.4*10-.55,.052,.415,.91);
      for (let k=0;k<4;k++) box(steel,7.876,2.438+k*.085,j-4.55,.074,.018,.89);
    }

    // Interior and exterior faces of the lounge rear and machine cupboard.
    for (const [x0,x1] of [[north,-1.99],[-.94,0]]) {
      boards([x0,back],[x1,back]);
      boards([x1,back-.04],[x0,back-.04]);
    }
    boards([-1.99,back],[-.94,back],deck+2.02);
    boards([0,-4.26],[0,.46]);
    boards([.83,.46],[.83,-5.12],deck+2.02);
    boards([0,.46],[.83,.46]);
    boards([.83,-5.12],[0,-5.12]);
    for (const x of [-1.99,-.94]) box(steel,x,deck+1.02,back,.067,2.04,.127);
    box(steel,-1.465,deck+2.022,back,1.12,.084,.123);
    box(copper,.42,deck+1.01,-2.33,.814,2.018,5.55);
    for (let j=0;j<3;j++) {
      const z = -3.84+j*1.47;
      box(graphite,.845,deck+1.02,z,.071,1.89,1.34);
      box(j===0 ? steel : linen,.887,deck+1.28,z,.025,1.13,1.14);
      box(light,.918,deck+1.78,z,.043,.062,1.11);
      box(teak,.915,deck+.4,z,.083,.18,.94);
    }

    const idFace = Math.atan2(1.2,5.3);
    const signX = 3.55, signZ = oblique(signX)+.06;
    const mount = (geometry: THREE.BufferGeometry,m: Members) => {
      g.add(geometry.rotateY(-idFace),m.material,[signX,deck+1.69,signZ]);
    };
    mount(new THREE.BoxGeometry(1.14,.387,.061),graphite);
    mount(new THREE.BoxGeometry(.47,.354,.011).translate(.318,0,.035),linen);
    for (const [i,ch] of [...'16号望江驿'].entries()) {
      const letter = new THREE.ShapeGeometry(font.generateShapes(ch,1),1);
      letter.computeBoundingBox();
      const bounds = letter.boundingBox!, size = bounds.getSize(new THREE.Vector3());
      const scale = Math.min(.121/size.y,.143/size.x);
      const origin = bounds.getCenter(new THREE.Vector3());
      letter.translate(-origin.x,-origin.y,0).scale(scale,scale,1);
      // Curved strokes at 12 cm cap height can produce hairline slivers.
      // Discard only sub-square-millimetre triangles before world rotation.
      const indices = letter.getIndex()!, positions = letter.getAttribute('position');
      const keep: number[] = [];
      for (let j=0;j<indices.count;j+=3) {
        const u = indices.getX(j), v = indices.getX(j+1), w = indices.getX(j+2);
        const dx = (k: number) => positions.getX(k)-positions.getX(u);
        const dy = (k: number) => positions.getY(k)-positions.getY(u);
        if (Math.abs(dx(v)*dy(w)-dy(v)*dx(w))>=.000002) keep.push(u,v,w);
      }
      letter.setIndex(keep);
      letter.translate(-.225+(i%3-1)*.165,i<3 ? .084 : -.08,.033);
      mount(letter,linen);
    }
    for (const s of [-1,1]) {
      const ink = s<0 ? graphite : copper;
      mount(new THREE.BoxGeometry(.06,.151,.014).translate(.293+s*.093,-.022,.046),ink);
      mount(new THREE.CircleGeometry(.035,8).translate(.293+s*.093,.096,.054),ink);
    }

    // Long built-in seats and brushed-metal arms are visible through
    // the low panes, even when viewed obliquely along the riverside path.
    for (const [x0,x1] of [[-6.08,-.18],[2.61,7.72]]) {
      const seat = (x:number,y:number,dz:number): Vec3 => [x,y,(x0<0 ? front : oblique(x))+dz];
      for (let j=0;j<3;j++) fir.strut(seat(x0,.79,.19+j*.128),seat(x1,.79,.19+j*.128),.12,4,.067);
      for (let j=0;j<6;j++) {
        const x = x0+.18+j*(x1-x0-.36)/5;
        graphite.strut(seat(x,deck,.052),seat(x,.766,.441),.044);
      }
    }
    // Place the reading tables, pale chairs and a bank of bookshelves to
    // the dimensions of the standard floor plan. Contents are estimates.
    for (const x of [-4.98,-3.11]) for (const z of [-1.24,1.48]) {
      box(linen,x,deck+.74,z,1.38,.071,.68);
      for (const dx of [-.51,.51]) for (const dz of [-.23,.23]) {
        steel.strut([x+dx,deck,z+dz],[x+dx,deck+.72,z+dz],.045);
      }
      for (const side of [-1,1]) for (const sx of [-.34,.34]) {
        const cx = x+sx, cz = z+.64*side;
        box(linen,cx,deck+.46,cz,.422,.044,.41);
        for (const u of [-1,1]) {
          steel.chain([[cx+.204*u,deck,cz-side*.206],[cx+.183*u,deck+.454,cz-side*.162],
            [cx+.19*u,deck+.454,cz+side*.18],[cx+.213*u,deck,cz+side*.197]],.027);
          steel.strut([cx+.18*u,deck+.44,cz+side*.147],[cx+.18*u,deck+.785,cz+side*.239],.031);
        }
        box(linen,cx,deck+.776,cz+side*.223,.412,.105,.04);
      }
    }
    for (let i=0;i<=5;i++) box(teak,-5.96+i*.734,deck+1.02,-4.04,.043,2.04,.367);
    for (let j=0;j<=5;j++) {
      const h = deck+.071+j*.385;
      box(glulam,-4.117,h,-4.04,3.701,.048,.391);
      if (j===5) break;
      box(light,-4.117,h+.35,-3.868,3.64,.019,.026);
      for (let k=0;k<5;k++) for (let i=0;i<6;i++) {
        const book = [steel,copper,linen,teak,fir][(i*3+j*3+k)%5];
        const height = .19+((i*3+j*5+k*7)%6)*.026;
        box(book,-5.858+k*.734+i*.1,h+.025+height/2,-4.025,.086,height,.265);
      }
    }

    // Aerial No. 16 shows a bending red running path, low park benches
    // and small trees. Keep the public cycleway behind the station clear.
    const walk = (x:number,width:number): Vec3 => [x,-.036,11.83+width-.0081*(x-2)**2];
    const edge = (s: number): Plan => Array.from({length:26},(_,j) => {
      const [x,,z] = walk(-18+1.32*j,s*1.04);
      return [x,z];
    });
    slab(copper,[...edge(-1),...edge(1).reverse()],-.036,.168);
    for (let i=0;i<25;i++) {
      const x = -18+1.32*i;
      for (const s of [-1,1]) steel.strut(walk(x,s*1.04),walk(x+1.32,s*1.04),.062);
    }
    for (const x of [-4.3,-1.67]) {
      for (let i=0;i<4;i++) box(fir,x,.37,9.38+i*.123,2.11,.069,.112);
      for (const j of [-.74,.74]) box(graphite,x+j,.058,9.56,.11,.57,.47);
    }
    for (const [x,z,r,h] of [[-12.8,-2.8,1.86,4.63],[-15.2,6.52,1.57,4.41],[4.86,8.44,1.32,4.25],
      [8.68,8.1,1.75,5.21],[10.52,-3.66,1.47,4.24],[-7.95,-9.35,1.88,4.81]]) {
      tree(g,[x,-.196,z],h,r,teak.material,foliage);
    }
    for (const m of [copper,fir,glulam,teak,graphite,steel,pane,linen,light]) m.flush();
    const result = group();
    for (const mesh of result.children as THREE.Mesh[]) mesh.geometry.rotateY(-heading);
    return result;
  },
};
