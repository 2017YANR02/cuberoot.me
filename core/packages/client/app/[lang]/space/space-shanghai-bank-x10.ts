import { IcosahedronGeometry } from 'three';
import { block, front, length, offsetPoint, type Face, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import { box, pane, reveal } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Yaohua Jingyao 11-3, west pavilion between the west ends of slabs 1 and 6.
// Parcel plan 9# and the street address on the canopy use different numbering.
// https://m.thepaper.cn/newsDetail_forward_20726287 (plan and aerial)
// https://notice.10jqka.com.cn/api/pdf/cea23689be182348.pdf#page=73 (fig. 2-5)
// The two pairs of gables behind the canopy are 4/5 and 7/8, facing west.
// The roof paths are visible on Esri World Imagery z19, x439050-51 y214328.
// Estimate the rear service openings, storey heights, frit and furniture.
const way = 1315336997;
const grade = .21, band = 4.36, soffit = 9.06, deck = 9.36;

export const bankX10: ShanghaiSite = {
  key: 'bankX10', ways: [way],
  build(lots, material) {
    const {g, outline, finish, group} = block('Jingyao west pavilion', [-2529,9261], lots, material);
    const plan = outline(way);
    const [nw, ne, se, sw] = plan;
    const west = front(sw,nw), north = front(nw,ne), south = front(se,sw), east = front(ne,se);
    const wall = new Members(g, exteriorFinish(finish('Pale rainscreen',0xdddcd4,.062,.64,.052),'cladding'));
    const zinc = new Members(g, finish('Aluminium returns',0x979ea1,.42,.41,.069));
    const dark = new Members(g, finish('Deep bronze reveals',0x32363a,.41,.37,.034));
    const glass = new Members(g, regentGlass(finish('Curtain glazing',0x81a4b5,.27,.18)));
    const steel = new Members(g, finish('Blue grey backing',0x4b5e69,.28,.31,.077));
    const maple = new Members(g, finish('Maple lining',0xad8664,.045,.62,.156));
    const ivory = new Members(g, finish('Room light',0xe7d8b7,.056,.68,.42));
    const lamp = new Members(g, finish('Warm soffit light',0xffe0b3,.08,.36,1.17));
    const grass = new Members(g, finish('Sedum beds',0x667348,.035,.87,.027));
    const loop = [sw,...plan,nw];
    const inset = (d:number): Plan => plan.map((_,i)=>offsetPoint(loop,i+1,d));
    g.extrude({points:plan},-.59,grade+.59,wall.material);
    g.extrude({points:inset(.16)},band-.23,.23,zinc.material);
    g.extrude({points:plan},soffit,deck-soffit,zinc.material);
    g.extrude({points:plan,holes:[inset(.24)]},deck,.4,zinc.material);
    g.extrude({points:inset(.34)},deck,.12,grass.material);

    // Deep corridor, set-back lobby glazing and the small off-centre portal
    // are visible through the break in the silver skin on Jiming Road.
    const w = length(sw,nw)/2;
    const door = -1.43;
    reveal(steel,west,-w,w,grade,band,-4.3,-1.22,false);
    pane(dark,west,-w,w,grade,band,-4.3);
    pane(ivory,west,-4,5.7,.28,3.6,-4.26);
    pane(maple,west,-9.8,-4.1,.28,3.6,-4.25);
    pane(glass,west,-w,w,grade,3.45,-1.24);
    for (let j=0;j<=16;j++) {
      const x = (j-8)*w/8;
      box(dark,west,x,1.84,-1.22,.072,3.27,.14);
      if (j%3===1) box(lamp,west,x,3.35,-2.46,2.13,.064,.102);
    }
    box(zinc,west,0,2.7,-1.23,2*w,.095,.13);
    for (const x of [door-.95,door,door+.95]) box(zinc,west,x,1.45,-1.085,.069,2.48,.11);
    for (const s of [-1,1]) box(zinc,west,door+s*.126,1.36,-.97,.04,.85,.047);
    box(dark,west,0,3.85,-.47,2*w,.78,1.7);
    box(zinc,west,-1.8,3.92,.64,5.55,.18,2.34);
    box(dark,west,-1.8,3.835,.67,5.41,.14,2.32);
    box(lamp,west,-1.8,3.75,1.35,4.7,.035,.05);
    for (const x of [-w+.34,-7.67,3.85,w-.35]) {
      box(x===3.85?wall:zinc,west,x,2.01,-.52,.74,3.6,1.55);
    }
    box(wall,west,7.98,3.57,.016,8.97,.22,.53);
    box(wall,west,w-.23,1.83,.016,.38,3.28,.52);
    box(wall,west,door,.079,.38,4.9,.25,2.16);
    box(zinc,west,door,-.03,1.64,4.97,.16,.44);
    // Pale freestanding jamb with the suite number in the reference.
    box(dark,west,3.703,2.47,.302,.046,.32,.032);
    dark.chain([[3.84,2.36],[3.84,2.58],[3.89,2.63],[3.98,2.63],
      [4.03,2.58],[4.03,2.36],[3.98,2.31],[3.89,2.31]].map(([x,y])=>west(x,y,.302)),.039,4,true);
    // Seating and the reception desk sit well behind the outer plane.
    for (const x of [-7.62,3.78,8.4]) {
      box(maple,west,x,.49,-2.77,2.55,.49,.72);
      box(ivory,west,x,.79,-2.74,2.63,.18,.79);
      box(maple,west,x,1.02,-3.1,2.61,.57,.14);
    }
    box(maple,west,-.6,.72,-3.74,3.78,1.01,.63);
    box(wall,west,-.6,1.25,-3.71,3.94,.08,.73);

    // Upper canopy projects past the smaller wing. The perforation density
    // fades across the glazing and leaves the central pair of lights clear.
    reveal(zinc,west,-w,w,band,soffit,-2.7,-.11,false);
    pane(steel,west,-w,w,band,soffit,-2.7);
    pane(maple,west,-10.77,-7.15,4.5,7.73,-2.67);
    pane(zinc,west,-2.6,.19,4.46,8.94,-2.66);
    pane(glass,west,-w,w,band,soffit,-.12);
    const split = -7.24, end = w-.16;
    box(zinc,west,(-w+split)/2,8.47,-.02,split+w,1.23,.25);
    box(dark,west,(-w+split)/2,7.66,.012,split+w,.068,.12);
    for (let j=0;j<=4;j++) box(dark,west,-w+j*(w+split)/4,6.1,-.074,.062,3.78,.17);
    for (let j=0;j<=12;j++) box(dark,west,split+(end-split)*j/12,6.58,-.042,.066,4.69,.16);
    for (let j=0;j<10;j++) {
      for (let i=0;i<43;i++) {
        const u = split+.25+.451*(i+.5*(j%2)), y = 4.51+j*.434;
        const fade = Math.max(0,Math.min(1,Math.abs(u+.92)*.4-.12,Math.abs(u-8.5)*.81));
        if (fade<.21 || u > end-.18) continue;
        const r = fade*(.178+.048*Math.cos(u*.51+j*.19));
        zinc.quad(west(u-r,y,.052),west(u,y-r,.052),west(u+r,y,.052),west(u,y+r,.052));
      }
    }
    box(wall,west,split,7.78,.58,.22,7.26,1.71);
    box(wall,west,2.24,11.42,-1.02,19.44,.19,6.78);
    box(zinc,west,2.28,10.46,-4.21,19.28,1.85,.18);
    box(wall,west,split,10.32,-1.51,.22,2.08,5.71);
    box(zinc,west,11.87,10.46,-3.99,.15,1.82,.52);
    for (const x of [-7.53,-3.62,.38,4.37,8.38,11.91]) {
      box(zinc,west,x,10.48,-4.01,.107,1.79,.24);
      box(lamp,west,x,11.31,1.05,.106,.044,.16);
    }
    box(zinc,west,2.2,9.01,.095,19.27,.107,.32);
    for (const x of [-11.73,-10.1,-8.45]) box(dark,west,x,10.02,-.48,.059,1.05,.065);
    box(dark,west,-9.67,10.53,-.48,4.62,.058,.074);

    // Alternating glazed rooms and solid service bays on the internal lanes.
    function side(f:Face,span:number,bays:number,sideIndex:number) {
      const half = span/2, pitch = (span-1.3)/bays;
      for (const x of [-half+.326,half-.326]) box(wall,f,x,4.58,-.33,.65,8.76,.66);
      box(zinc,f,0,4.04,-.03,span,.65,.34);
      for (let i=0;i<bays;i++) {
        const x = -.5*span+.65+pitch*(i+.5);
        const l = x-pitch/2+.14, r = x+pitch/2-.14;
        if (i) box(wall,f,x-pitch/2,4.6,-.19,.28,8.78,.4);
        for (let level=0;level<2;level++) {
          const high = level===1, service = !high&&sideIndex===0&&i>=3;
          const low=high?4.365:grade, top=high?soffit:3.715;
          const mid=(low+top)/2, h=top-low;
          const doorBay = !high&&(sideIndex===1?i===2:i===1);
          const closed = !doorBay&&(i*3+level+sideIndex)%6===0;
          if (service||closed) {
            box(wall,f,x,mid,-.18,r-l,h,.34);
            if (service) {
              box(dark,f,x,mid,.02,r-l-.4,h-.6,.09);
              for(let j=0;j<13;j++) box(zinc,f,x,low+.44+j*.215,.078,r-l-.48,.044,.097);
            }
            continue;
          }
          const sill = doorBay ? low : low + (high ? .59 : .39), lintel=top-.23;
          if (!doorBay) box(wall,f,x,(low+sill)/2,-.135,r-l,sill-low,.42);
          box(zinc,f,x,top-.115,-.115,r-l,.23,.36);
          reveal(dark,f,l,r,sill,lintel,-1.32,0,!doorBay);
          const lit = (i*2+level+sideIndex)%5<2;
          pane(lit?maple:steel,f,l,r,sill,lintel,-1.32);
          pane(glass,f,l,r,sill,lintel,-.24);
          box(dark,f,x,(sill+lintel)/2,-.228,.068,lintel-sill,.128);
          box(dark,f,x,lintel-.57,-.23,r-l,.06,.13);
          if (lit) {
            box(lamp,f,x,lintel-.11,-1.05,r-l-.71,.072,.09);
            box(ivory,f,x-.42,sill+.38,-.95,1.26,.31,.38);
          }
          if (doorBay) {
            for (const s of [-1,1]) box(zinc,f,x+s*.135,1.44,-.081,.046,.59,.036);
            box(zinc,f,x,3.51,.47,r-l+.39,.142,1.29);
          }
        }
      }
    }
    side(north,length(nw,ne),7,0);
    side(east,length(ne,se),5,1);
    side(south,length(se,sw),7,2);

    // Three grass beds, a T-shaped maintenance path, and two screened units.
    box(zinc,south,0,9.524,-12.22,32.88,.097,.91);
    box(zinc,south,-.58,9.527,-6.04,.96,.087,11.46);
    for (const sign of [-1,1]) {
      const x = sign*12.56;
      box(zinc,south,x,9.75,-2.37,4.89,.89,2.72);
      for (const dx of [-1.57,0,1.57]) {
        box(dark,south,x+dx,10.24,-2.42,1.39,.11,1.68);
        for (let j=0;j<6;j++) box(zinc,south,x+dx,10.318,-3.08+j*.244,1.3,.054,.056);
      }
    }
    box(zinc,south,11.75,9.85,-21.58,5.7,1.06,3.42);
    // The paved entrance is between planted beds. Both sit inside the
    // footpath on the west, with the southern bed clear of its bend.
    for (const [x,extent] of [[-6.85,4.57],[6.67,4.06]]) {
      box(zinc,west,x,-.153,1.27,extent,.68,1.85);
      box(grass,west,x,.186,1.29,extent-.15,.131,1.7);
      for (const s of [-1,1]) {
        const stem=x+s*1.1, tip = 5.76+.38*Math.sin(x+s);
        maple.strut(west(stem,.201,1.34),west(stem+s*.21,tip,1.42),.091,6);
        for (const d of [-1,1]) {
          maple.strut(west(stem+s*.15,3.75,1.38),west(stem+d*.8,tip-.46,1.52),.061,5);
          dark.strut(west(stem+d*.76,.217,1.39),west(stem,1.6,1.37),.054);
          const shape = new IcosahedronGeometry(.93,0).scale(.82,1.23,.77);
          g.add(shape,grass.material,west(stem+d*.625,tip-.38+s*d*.23,1.49));
        }
        const crown = new IcosahedronGeometry(1.14,1).scale(.91,1.24,.85);
        g.add(crown,grass.material,west(stem+s*.24,tip+.61,1.42));
      }
    }
    for (const m of [wall,zinc,dark,glass,steel,maple,ivory,lamp,grass]) m.flush();
    return group();
  },
};
