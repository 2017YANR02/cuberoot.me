import {
  block, front, length, localFace, panel, planPoint, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// The white, linked classroom wings behind the track at Shidong
// Experimental School, 520 Huoshan Road. The pitched historic building,
// primary school and arched hall across the court have separate traces.
// https://www.openstreetmap.org/way/1275817662
// https://www.openstreetmap.org/way/1353922541
// https://www.sohu.com/a/382819616_700531 (campus aerial)
// https://m.shedunews.sh.cn/msite_1/con/2025-12/05/content_28947.html
// Roof layout from Esri World Imagery, centred at 31.25995 N, 121.51225 E.
// The track view shows paired casements below a projecting fifth-floor
// cornice, triple windows above, and a two-storey porch under three rows
// of ribbon windows. Pitch, courtyard openings and evening use are estimates.
export const bankV02: ShanghaiSite = {
  key: 'bankV02',
  ways: [1353922541],
  build(lots, material) {
    const origin: Point = [1269.4,-702.4];
    const { g, outline, finish, group } = block('Shidong Experimental School classroom wings',origin,lots,material);
    const cut = outline(1353922541);
    // The northern limit of the map extract (31.26 N) clips three wings.
    // Restore the omitted corners from OSM way 1353922541 v1, projected
    // with the same origin and decimetre grid as the surviving vertices.
    const survey = (x: number, z: number): Point => [x-origin[0],z-origin[1]];
    const plan: Plan = cut.length === 24 ? cut : [
      cut[0],survey(1238.2,-742.4),...cut.slice(3,17),
      survey(1330.1,-750.1),survey(1323.8,-758.5),cut[19],
      survey(1268.8,-752.4),survey(1304.4,-779.1),survey(1297.6,-788.1),
      survey(1259,-759.2),survey(1266.7,-749),
    ];
    const axes = localFace(0,0,Math.atan2(plan[8][1]-plan[7][1],plan[8][0]-plan[7][0]));
    const ground = -1.002-g.group.position.y, floor = .109, pitch = 3.685;
    const roof = floor+pitch*6, lip = roof+.801;
    const chalk = new Members(g,exteriorFinish(finish('Warm limestone rainscreen',0xd2c2ad,.081,.651,.112),'cladding'));
    const ivory = new Members(g,finish('Pale cast stone trims',0xe9dfce,.064,.61,.175));
    const frame = new Members(g,finish('Pewter window frames',0x535d60,.437,.376,.069));
    const shade = new Members(g,finish('Dark roofs and deep shadow',0x444544,.073,.792,.052));
    const slate = new Members(g,finish('Blue-grey blinds',0x3f5866,.16,.428,.057));
    const glazing = new Members(g,architecturalGlass(finish('Daylight glazing',0x95b1be,.201,.174,.024)));
    const lamps = new Members(g,finish('Classroom and foyer lighting',0xffd79f,.078,.382,1.021));
    const clay = new Members(g,finish('Warm porch columns',0xad7c6c,.058,.695,.167));
    const plants = new Members(g,finish('Terrace planting',0x607349,.024,.834,.064));
    const both = [-1,1] as const;
    function box(f: Face, m: Members, x: number, y: number, d: number, w: number, h: number, depth: number) {
      panel(g,f,[w,h,depth],[x,y,d],m.material);
    }
    g.extrude({points:plan},ground,floor-ground,shade.material);
    g.extrude({points:plan},roof,.117,shade.material);

    // Window reveals are cut between the piers. A dark blind or a lit
    // room sits behind the clear pane, below the transom's shadow.
    function opening(f: Face, a: number, b: number, lo: number, hi: number,
      parts: number, lit: boolean, wide = false) {
      const depth = wide ? -.434 : -.287;
      sheet(lit ? lamps : slate,f,lo,hi,a,b,depth);
      sheet(glazing,f,lo,hi,a,b,-.098);
      chalk.quad(f(a,lo),f(a,lo,depth),f(a,hi,depth),f(a,hi));
      chalk.quad(f(b,hi),f(b,hi,depth),f(b,lo,depth),f(b,lo));
      shade.quad(f(a,hi,depth),f(b,hi,depth),f(b,hi),f(a,hi));
      ivory.quad(f(a,lo),f(b,lo),f(b,lo,depth),f(a,lo,depth));
      const transom = hi-(wide ? .398 : .548);
      // Bed the transom into both reveals so that rotating the wings
      // and rounding the vertex buffers cannot open a seam at the jamb.
      sheet(frame,f,transom,transom+.073,a-.012,b+.012,-.062);
      const bar = wide ? .055 : .083;
      for (let j=1;j<parts;j++) {
        const x = a+(b-a)*j/parts;
        sheet(wide ? frame : ivory,f,lo,hi,x-bar,x+bar,-.037);
      }
    }
    function classrooms(f: Face, width: number, track: boolean, east: boolean) {
      const n = track ? 10 : 9;
      const bay = (width-1.12)/n;
      for (let row=0;row<6;row++) {
        const y = floor + row*pitch, top = row===5;
        const lo = y+(top ? .793 : .921), hi = y+(top ? 2.934 : 2.996);
        sheet(chalk,f,y,lo,-width/2,width/2,0);
        sheet(chalk,f,hi,y+pitch,-width/2,width/2,0);
        let left = -width/2;
        for (let j=0;j<n;j++) {
          const x = (j+.5-n/2)*bay;
          const end = j===0 || j===n-1;
          const half = bay*(end ? .268 : top ? .389 : .361);
          const a = x-half, b = x+half;
          sheet(chalk,f,lo,hi,left,a,0);
          const occupied = east ? (row===1 && j>=2 && j<=4) || (row===3 && j>=6 && j<8)
            : (row===2 && j>=4 && j<=6) || (row===4 && j<2);
          opening(f,a,b,lo,hi,top && !end ? 3 : 2,track ? occupied : row===1 && j<3);
          left = b;
        }
        sheet(chalk,f,lo,hi,left,width/2,0);
      }
      const band = floor+5*pitch;
      box(f,ivory,0,band,.116,width+.148,.239,.583);
      box(f,frame,0,band-.133,.132,width+.031,.082,.355);
      box(f,ivory,0,floor+.306,.039,width,.613,.151);
      if (track) {
        // Slim full-height limestone uprights pair the openings on the
        // lower five levels. The upper triplets run above them.
        for (let j=1;j<n-1;j++) {
          const x = (j+.5-n/2)*bay;
          box(f,ivory,x,floor+2.5*pitch,-.023,.237,5*pitch,.302);
        }
        for (const side of both) {
          box(f,chalk,side*(width/2-.321),floor+2.5*pitch,.097,.648,5*pitch,.294);
        }
      }
    }
    function passages(f: Face, width: number, count: number, back: boolean) {
      const w = (width-.912)/count;
      for (let j=0;j<6;j++) {
        const y = floor+j*pitch;
        const a = y+(j===0 ? 1.26 : 1.099), b = y+2.841;
        sheet(chalk,f,y,a,-width/2,width/2,0);
        sheet(chalk,f,b,y+pitch,-width/2,width/2,0);
        let start = -width/2;
        for (let i=0;i<count;i++) {
          const centre = (i+.5-count/2)*w;
          const l = centre-w*.439, r = centre+w*.439;
          sheet(chalk,f,a,b,start,l,0);
          opening(f,l,r,a,b,back ? 6 : 4,j===0 || (i===1 && j===2),true);
          start = r;
        }
        sheet(chalk,f,a,b,start,width/2,0);
      }
    }
    function gable(f: Face, width: number, lit: boolean) {
      const a = -width*.186, b = width*.186;
      for (let k=0;k<6;k++) {
        const y = floor+pitch*k;
        const h = y+2.825, l = y+1.251;
        sheet(chalk,f,y,l,-width/2,width/2,0);
        sheet(chalk,f,h,y+pitch,-width/2,width/2,0);
        sheet(chalk,f,l,h,-width/2,a,0);
        sheet(chalk,f,l,h,b,width/2,0);
        opening(f,a,b,l,h,3,lit && k<2);
      }
    }

    function porch(f: Face, w: number) {
      const half = w/2, lintel = floor+2*pitch, terrace = floor+5*pitch;
      const col = w*.18, reach = -4.573;
      // The tall central void continues behind the square pink piers.
      box(f,chalk,0,lintel-.162,reach/2,w,.352,-reach+.171);
      for (const s of both) {
        box(f,chalk,s*(half-.194),floor+pitch,reach/2,.428,2*pitch+.031,-reach);
        for (const x of [col,half-.423]) {
          box(f,clay,s*x,floor+pitch,-.251,.739,2*pitch+.023,.813);
          box(f,shade,s*x,floor+.209,-.213,.847,.428,.924);
        }
        box(f,lamps,s*2.952,lintel-.352,-2.534,3.608,.092,.198);
        box(f,slate,s*6.357,floor+pitch,reach,6.479,2*pitch+.016,.236);
      }
      box(f,lamps,0,floor+pitch,reach,6.275,2*pitch+.022,.28);
      sheet(glazing,f,floor,lintel-.17,-half+.198,half-.198,reach+.377);
      for (let i=-6;i<=6;i++) box(f,frame,i*1.485,floor+pitch,reach+.393,.094,2*pitch,.138);
      for (const y of [floor+.083,3.037,5.169]) box(f,frame,0,y,reach+.417,w-.572,.116,.14);
      // Two pairs of doors below the fixed transom. Keep all four leaves
      // between the piers and inside the width of the stone steps.
      for (const side of both) {
        const centre = side*1.485;
        box(f,frame,centre,2.537,reach+.451,2.967,.159,.167);
        for (const hand of both) {
          box(f,frame,centre+hand*.741,floor+.158,reach+.452,1.423,.284,.146);
          const handle = centre+hand*.181;
          for (const y of [.929,1.631]) box(f,ivory,handle,y,reach+.478,.056,.049,.233);
          ivory.strut(f(handle,.904,reach+.595),f(handle,1.657,reach+.595),.054,6);
        }
      }
      for (let j=2;j<5;j++) {
        const y = floor+j*pitch, lo = y+.859, hi = y+2.836;
        sheet(chalk,f,y,lo,-half,half,0);
        sheet(chalk,f,hi,y+pitch,-half,half,0);
        let start = -half;
        for (const i of [-1,0,1]) {
          const x = i*w*.32, r = i===0 ? 2.697 : 2.153;
          sheet(chalk,f,lo,hi,start,x-r,0);
          opening(f,x-r,x+r,lo,hi,i===0 ? 5 : 4,j===3 && i===0,true);
          start = x+r;
        }
        sheet(chalk,f,lo,hi,start,half,0);
      }
      // A shallow upper loggia has a thin overhanging white canopy.
      box(f,shade,0,terrace+.109,-1.563,w,.248,3.412);
      box(f,chalk,0,terrace+pitch/2,-2.916,w,pitch,.174);
      box(f,ivory,0,terrace+.633,-.041,w,1.225,.264);
      box(f,ivory,0,roof-.12,-1.186,w+.431,.279,3.819);
      for (const s of both) box(f,chalk,s*(half-.161),terrace+pitch/2,-1.439,.382,pitch,2.904);
      for (let i=-3;i<=3;i++) box(f,frame,i*w*.152,terrace+pitch/2,-.173,.099,pitch,.178);
      for (const y of [1.412,1.684]) box(f,frame,0,terrace+y,-.052,w-.32,.084,.128);
      for (let k=0;k<3;k++) {
        const y = floor-(floor-ground)*k/3;
        box(f,ivory,0,(ground+y)/2,.199+k*.424,5.899,y-ground,.424);
      }
    }

    // Maintain the separate setbacks on each side of both open courts.
    // The long walls facing the track have ten bays per wing. The inner
    // classroom fronts have nine, facing the reverse corridor elevations.
    for (let i=0;i<plan.length;i++) {
      const p = plan[(i+1)%plan.length], q = plan[i];
      const f = front(p,q), w = length(p,q);
      if (i===7 || i===15 || i===3 || i===19) classrooms(f,w,i===7 || i===15,i>10);
      else if (i===11) porch(f,w);
      else if (i===1 || i===5 || i===17 || i===21) passages(f,w,3,true);
      else if (i===4 || i===18 || i===23) passages(f,w,2,false);
      else if (i===0 || i===2 || i===6 || i===16 || i===20 || i===22) gable(f,w,i===0 || i===22);
      else sheet(chalk,f,floor,roof,-w/2,w/2,0);

      box(f,chalk,0,roof+.396,-.114,w,.811,.257);
      ivory.strut(f(-w/2,lip,-.124),f(w/2,lip,-.124),.399,4,.124);
    }

    // The two front roofs have clear dark decks and short raised stairs
    // at the end walls. The rear east terrace has a grid of planted beds.
    const top = roof+.117;
    for (const [x,z] of [[-46.863,-5.914],[74.442,-6.914],[-46.564,-44.956],[71.336,-45.807]]) {
      box(axes,chalk,x,top+.912,z,4.489,1.891,8.55);
      box(axes,ivory,x,top+1.883,z,4.75,.195,8.829);
      box(axes,frame,x,top+1.993,z,3.992,.128,7.794);
      for (let j=-2;j<=2;j++) box(axes,slate,x+.695*j,top+.904,z+4.278,.473,1.125,.068);
      for (let j=-2;j<=2;j++) box(axes,ivory,x,top+2.087,z+1.49*j,3.813,.085,.273);
    }
    // The two roof planes towards the field split along narrow ridges,
    // with a short service bay beside the left entrance return.
    for (const [x,z,w] of [[-24.391,-5.914,41.053],[50.628,-6.914,43.906]]) {
      box(axes,frame,x,top+.055,z,w,.132,.196);
    }
    box(axes,frame,-2.199,top+.452,-7.048,3.047,.943,7.953);
    for (let k=0;k<5;k++) box(axes,ivory,-2.199,top+.954,-9.973+k*1.454,2.743,.146,1.037);

    // The west roof has a dark oval with a pale rim and a broken, ribbed
    // crown. Its section is inferred from the plan view.
    const oval: Face = (u,y,d=0) => axes(-24.54+u,top+y,-44.94+d);
    const curve = (i: number, r: number) => {
      const a = i*Math.PI/12;
      return [7.428*r*Math.cos(a),2.831*r*Math.sin(a)] as const;
    };
    g.extrude({points:Array.from({length:24},(_,i)=>planPoint(oval,...curve(i,1)))},top-.017,.362,ivory.material);
    const edge = (i: number, r: number, y: number) => {
      const [x,z] = curve(i,r);
      return oval(x,y,z);
    };
    for (let j=0;j<24;j++) {
      const a = edge(j,.933,.339), b = edge(j+1,.933,.339);
      const c = edge(j,.682,.887), d = edge(j+1,.682,.887);
      slate.quad(b,a,c,d);
      slate.triangle(d,c,oval(0,1.048));
      if (j%2===0) {
        frame.strut(a,c,.117);
        frame.strut(c,oval(0,1.048),.112);
      }
    }
    for (const x of [-36.537,-14.027]) {
      box(axes,frame,x,top+.319,-47.818,2.571,.723,2.13);
      box(axes,ivory,x,top+.711,-47.818,2.841,.181,2.336);
      box(axes,clay,x+.973,top+.332,-44.847,.383,.716,4.794);
    }
    // The east beds flank a rectangular service hatch.
    for (const x of [30.457,37.565,51.972,59.08]) {
      for (const z of [-43.528,-48.439]) {
        box(axes,ivory,x,top+.171,z,7.073,.392,4.809);
        box(axes,plants,x,top+.383,z,5.843,.097,3.591);
      }
    }
    box(axes,frame,44.768,top+.277,-45.984,7.36,.598,8.354);
    box(axes,ivory,44.768,top+.601,-45.984,7.033,.152,7.836);
    box(axes,ivory,11.911,top+.173,-25.637,29.463,.394,23.146);
    box(axes,chalk,11.911,top+.39,-29.898,28.763,.106,13.968);
    box(axes,frame,11.911,top+.396,-18.417,28.772,.118,8.817);
    for (let j=0;j<5;j++) {
      box(axes,frame,1.386+j*1.528,top+.736,-21.346,1.426,.62,1.917);
      box(axes,ivory,1.386+j*1.528,top+1.051,-21.346,1.362,.114,1.713);
    }
    box(axes,ivory,11.911,top+.524,-19.817,21.433,.158,.144);
    for (const x of [1.266,22.556]) box(axes,ivory,x,top+.525,-20.992,.146,.163,2.385);
    box(axes,chalk,23.756,top+.802,-21.235,2.248,.764,2.526);
    box(axes,ivory,23.756,top+1.179,-21.235,2.428,.136,2.683);
    for (const m of [chalk,ivory,frame,shade,slate,glazing,lamps,clay,plants]) m.flush();
    return group();
  },
};
