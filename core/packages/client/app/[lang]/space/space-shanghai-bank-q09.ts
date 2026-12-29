import { between, block, length, localFace, type Plan } from './space-shanghai-block';
import { axis, box, pane, surface, type Face } from './space-shanghai-bund-cssc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// South and east rows of the temporary compound north of Deheng Road.
// Esri World Imagery, Vantor, acquired 2025-04-07. Shadows and roof joints
// inform the estimated heights and bay pitch. The 2020 OSM ways include
// two cleared pads and two now much shorter runs. Keep the parking gap.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/17/53582/109761
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214329/439046
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214330/439046
// https://www.openstreetmap.org/way/862247040
// January 2020 Deheng Road view for the two-storey south frontage, blue
// eaves, sliding sashes and yellow blinds. Rear galleries are estimates.
// https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122001011402230035O&pos=3_8&z=5
// https://finance.sina.com.cn/roll/2025-11-03/doc-infwcqvf5443482.shtml
const rows = [
  { id:862247040, kind:'street', bays:9, levels:2, fraction:1 },
  { id:862247053, kind:'cabin', bays:3, levels:1, fraction:.54 },
  { id:862247054, kind:'stock', bays:0, levels:0, fraction:0 },
  { id:862247044, kind:'cabin', bays:3, levels:1, fraction:.28 },
  { id:862247045, kind:'shed', bays:10, levels:1, fraction:1 },
  { id:862247046, kind:'parking', bays:0, levels:0, fraction:0 },
  { id:862247047, kind:'rooms', bays:10, levels:2, fraction:1 },
  { id:862247048, kind:'rooms', bays:11, levels:2, fraction:1 },
] as const;
type Cabin = Exclude<typeof rows[number], { levels: 0 }>;
const centre: [number,number] = [-2850,9373];
const grade = -.12, slab = .12;

export const bankQ09: ShanghaiSite = {
  key: 'bankQ09', ways: rows.map(row=>row.id),
  build(lots, material) {
    const { g, finish, group, outline } = block('Deheng Road east site cabins',centre,lots,material);
    const paint = (name: string, color: number, metal: number, rough: number, light: number) =>
      new Members(g,finish(name,color,metal,rough,light));
    const panel = paint('Insulated wall panels',0xe0dfd8,.18,.63,.027);
    const roof = paint('Weathered sheet roof',0xb9b8af,.26,.52,.039);
    const steel = paint('Blue edge channels',0x396689,.37,.46,.031);
    const silver = paint('Galvanised steel',0x959c9f,.48,.46,.04);
    const recess = paint('Deep reveals and stair treads',0x323c40,.21,.61,.02);
    const glass = paint('Grey green windows',0x4b6875,.36,.24,.042);
    const concrete = paint('Hardstand',0xafa38e,.015,.93,.023);
    const rust = paint('Stored formwork',0x9a6147,.21,.71,.03);
    const amber = paint('Occupied rooms',0xffdaaa,.11,.38,.86);
    const blind = paint('Yellow fabric blinds',0xd8ac51,.04,.66,.14);

    // Remain east of the separate north-south row and clear of the red
    // courtyard building on the southern boundary.
    const yard: Plan = [[-17.5,-41.8],[26.4,-62.4],[43.5,16.5],[-3,26.8]];
    g.extrude({points:yard},-.47,.47+grade,concrete.material);

    // From the road one sees only sash windows. Doors face the yard.
    function facade(row: Cabin, side: Face, width: number, pitch: number, south: boolean) {
      const span = width/row.bays, half = width/2;
      const street = row.kind==='street';
      const top = slab + pitch*row.levels;
      for (let k=0; k<row.levels; k++) {
        const h = slab + pitch*k;
        box(steel,side,0,h+.083,.006,width,.166,.17);
        box(silver,side,0,h+pitch-.094,.006,width,.17,.165);
        for (let i=0; i<row.bays; i++) {
          const seed = (row.id%37 + i*7 + k*17 + (south?3:0))%29;
          const centreX = -half + (i+.5)*span;
          const f = axis(side,centreX,0);
          const end = span/2;
          const door = !south && (row.levels===2 || i===0 || (i+3)%5===0);
          const a = door ? -.17 : -.86;
          const b = door ? end-.24 : .86;
          const lo = h+1.04, hi = h+2.12;
          pane(panel,f,-end,a,h,h+pitch);
          pane(panel,f,b,end,h,h+pitch);
          pane(panel,f,a,b,h,lo);
          pane(panel,f,a,b,hi,h+pitch);
          // No solid wall behind a window. The jambs return to the sash,
          // with the head in shadow even for a lit room.
          const depth = -.145;
          for (const x of [a,b]) {
            const near = x===a ? depth : 0, far = x===a ? 0 : depth;
            silver.quad(f(x,lo,near),f(x,hi,near),f(x,hi,far),f(x,lo,far));
          }
          surface(silver,f,a,b,depth,0,lo);
          surface(recess,f,a,b,0,depth,hi);
          const lit = seed<7;
          pane(lit ? amber : glass,f,a,b,lo,hi,depth);
          const mid = (a+b)/2;
          if (street && south && k===1 && (i===5 || i===6)) {
            pane(blind,f,a,i===5 ? b : mid,lo,hi,depth+.022);
          } else if (lit || seed%4===0) {
            const drop = (hi-lo)*(.16+(seed%6)*.093);
            pane(seed%3===0 ? blind : roof,f,a,b,hi-drop,hi,depth+.025);
          }
          for (const x of [mid-(b-a)/6,mid+(b-a)/6]) pane(panel,f,x-.028,x+.028,lo,hi,depth+.065);
          box(silver,f,mid,lo-.033,.018,b-a+.12,.066,.17);
          if (door) {
            const x = -end+.65;
            box(steel,f,x,h+1.19,.051,1.04,2.14,.096);
            pane(seed%4===0 ? amber : glass,f,x-.32,x+.32,h+1.41,h+2.06,.105);
            box(silver,f,x+.35,h+1.14,.13,.052,.26,.061);
            if (seed<12) box(amber,f,x,hi+.27,.088,.61,.097,.11);
          }
          box(i%4===0 ? steel : silver,f,-end,h+pitch/2,.057,.104,pitch-.17,.103);
        }
      }
      box(steel,side,half,(slab+top)/2,.058,.114,top-slab,.12);
      box(steel,side,0,top+.036,.195,width+.35,.19,.32);
      for (const x of [-half+.16,half-.16]) {
        silver.strut(side(x,top,.24),side(x,slab+.25,.24),.124);
        silver.strut(side(x,slab+.25,.24),side(x,slab+.085,.46),.119);
      }
    }

    function gallery(f: Face, w: number, pitch: number, n: number) {
      const y = slab+pitch, end = w/2;
      box(recess,f,0,y-.103,.61,w+.1,.182,1.27);
      box(silver,f,0,y+.012,.61,w,.055,1.22);
      for (let i=0; i<=n; i++) {
        const x = -end+i*w/n;
        steel.strut(f(x,grade-.04,1.17),f(x,slab+2*pitch,1.17),.119);
        steel.strut(f(x,y-.8,1.17),f(x,y-.16,.46),.087);
        if (i<n) steel.strut(f(x+w/(2*n),y,1.17),f(x+w/(2*n),y+1.05,1.17),.057);
      }
      for (const h of [.12,.55,1.05]) steel.strut(f(-end,y+h,1.17),f(end,y+h,1.17),h===1.05 ? .079 : .055);
      box(panel,f,0,slab+2*pitch-.018,.74,w+.21,.118,1.29);
      // The return stair stays on the east hardstand beside the gallery.
      const base = -end-1.24, foot = -4.68;
      const step = (j: number) => slab + pitch*j/17;
      box(steel,f,base/2-end/2,y-.083,.61,1.32,.145,1.24);
      box(concrete,f,base+.57,(grade+slab)/2-.053,foot+.14,1.29,slab-grade-.055,.54);
      for (let j=0; j<17; j++) {
        box(j%2 ? silver : roof,f,base+.57,step(j)-.041,foot+(j+.5)*.275,1.09,.087,.27);
      }
      for (const x of [base+.02,base+1.12]) {
        steel.strut(f(x,slab-.08,foot),f(x,y-.079,0),.116,4,.18);
        silver.strut(f(x,slab+.96,foot),f(x,y+.96,.01),.078);
        for (const j of [0,4,9,13,17]) steel.strut(f(x,step(j)-.12,foot+j*.275),f(x,step(j)+.96,foot+j*.275),.066);
      }
      steel.strut(f(base,y+1.05,1.17),f(-end,y+1.05,1.17),.083);
      steel.strut(f(base,grade,1.17),f(base,y+1.05,1.17),.105);
    }

    function cabin(row: Cabin, f: Face, w: number, d: number) {
      const grey = row.kind==='street', stacked = row.levels===2;
      const pitch = row.kind==='shed' ? 3.33 : 3.04;
      const y = slab+row.levels*pitch;
      const south = axis(f,0,d/2), north = axis(f,0,-d/2,Math.PI);
      facade(row,south,w,pitch,true);
      facade(row,north,w,pitch,false);
      if (stacked) gallery(north,w,pitch,row.bays);
      for (const k of [-1,1]) {
        const end = axis(f,k*w/2,0,-k*Math.PI/2);
        pane(panel,end,-d/2,d/2,slab,y);
        for (let j=0; j<row.levels; j++) {
          const h = slab+j*pitch;
          box(steel,end,0,h+.1,.018,d,.2,.14);
          box(recess,end,.22,h+1.78,.049,1.95,1.07,.093);
          const occupied = k<0 ? (grey && j===1) || (row.id===862247047 && j===0) : row.id===862247048 && j===1;
          pane(occupied ? amber : glass,end,-.66,1.09,h+1.33,h+2.23,.102);
          if (occupied || (row.id+j)%3===0) {
            pane(occupied ? blind : roof,end,-.66,.51,h+1.72+j*.16,h+2.23,.108);
          }
          for (const x of [-.08,.51]) pane(panel,end,x-.028,x+.028,h+1.31,h+2.24,.113);
          const x = -d*.31;
          box(roof,end,x,h+1.19,.26,1.07,.75,.54);
          for (let t=0;t<4;t++) {
            pane(recess,end,x-.39,x+.39,h+1+t*.125,h+1.059+t*.125,.538);
          }
          for (const a of [-.32,.32]) box(steel,end,x+a,h+.78,.23,.073,.11,.62);
        }
        box(silver,end,0,y-.052,.067,d+.41,.19,.22);
      }
      // Shallow roof fall and pressed seams, distinct from the flat slab.
      const edge = d/2+.27, end = w/2+.19;
      const crown = y+(grey ? .35 : .28), low = y+.075;
      for (const k of [-1,1]) {
        const skin = grey ? roof : panel;
        skin.quad(f(-end*k,low,k*edge),f(end*k,low,k*edge),f(end*k,crown,0),f(-end*k,crown,0));
        for (let i=0;i<=row.bays*2;i++) {
          const x = -end + i*end/row.bays;
          const seam = i%2===0 ? silver : roof;
          seam.strut(f(x,low+.025,k*edge),f(x,crown+.025,0),i%2===0 ? .083 : .052);
        }
        roof.triangle(f(k*end,low,-edge*k),f(k*end,crown,0),f(k*end,low,edge*k));
      }
      box(silver,f,0,crown+.038,0,w+.46,.106,.21);
    }

    for (const row of rows) {
      const [sw,nw,ne,se] = outline(row.id);
      const [x,z] = between(between(sw,ne,.5),between(nw,se,.5),.5);
      const width = (length(sw,se)+length(nw,ne))/2;
      const depth = (length(sw,nw)+length(se,ne))/2;
      const f = localFace(x,z,Math.atan2(se[1]-sw[1],se[0]-sw[0]));
      if (row.kind==='street') box(concrete,f,0,grade-.16,0,width+4,.32,depth+6.2);
      if (row.kind==='parking') {
        box(roof,f,0,grade+.025,0,width-.3,.05,depth-.3);
        for (let i=0;i<=7;i++) {
          const x = -10.3+i*2.52;
          surface(panel,f,x-.055,x+.055,-2.75,2.45,grade+.056);
          if (i<7) box(recess,f,x+1.26,grade+.113,-2.04,1.42,.126,.18);
        }
        continue;
      }
      if (row.kind==='stock') {
        // Unroofed stacks on the northern hardstand. No occupied windows.
        for (let i=0;i<5;i++) {
          const x = -width/2+3.45+i*6.62;
          const stack = axis(f,x,(i%2-.5)*.45,i===2 ? .07 : -.034);
          for (const a of [-1.39,1.39]) box(recess,stack,a,grade+.102,0,.29,.24,4.58);
          for (let j=0;j<3+i%3;j++) {
            const y = grade+.313+j*.17;
            box(i===4 ? rust : concrete,stack,.08*(j%2),y,0,5.28,.157,4.16);
            for (const t of [-1.55,-.49,.47,1.61]) box(rust,stack,.03,y+.072,t,5.55,.09,.19);
          }
        }
        continue;
      }
      const lengthBuilt = row.fraction*width;
      const unit = axis(f,(width-lengthBuilt)/2,0);
      box(concrete,unit,0,(grade+slab)/2-.035,0,lengthBuilt+.53,slab-grade+.07,depth+.55);
      cabin(row,unit,lengthBuilt-.18,depth-(row.levels===2 ? 1.75 : .51));
    }
    for (const m of [panel,roof,steel,silver,recess,glass,concrete,rust,amber,blind]) m.flush();
    return group();
  },
};
