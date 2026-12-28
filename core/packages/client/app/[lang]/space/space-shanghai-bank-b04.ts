import { heritageFinish } from './space-bund-heritage-finish';
import { between, block, front, length, panel, wordmark, type Face, type Point } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Dongchangzhi Road 701. The six-storey west block is the 23 m OSM way.
// https://www.1000work.com/sys-nd/1068.html distinguishes it from the three-storey east block.
// https://vanshidc.com/loupan/zhang-zhi-building.html photos 01, 03, 05, 06:
// stepped letter panel, four glazed stacks, top-hung windows, red landings and glazed link.
// The return elevations, plant, floor levels and individual lit offices are estimates.
const westWay = 623029759, eastWay = 623029763;

export const bankB04: ShanghaiSite = {
  key: 'bankB04', ways: [westWay],
  build(lots, material, font) {
    const { g, group, outline, finish } = block('Changzhi Building A', [-215, -49], lots, material);
    const plan = outline(westWay);
    const [nw, sw, se, ne] = plan;
    const street = front(se, sw), west = front(sw, nw), east = front(ne, se), north = front(nw, ne);
    const porcelain = heritageFinish(finish('ivory render', 0xe6e2d9, .03, .82, .025), 'trim');
    const tile = heritageFinish(finish('mushroom mosaic', 0xb3a297, .04, .76, .022), 'brick');
    const zinc = finish('brushed metal', 0x85888a, .44, .49);
    const steel = finish('sash and letters', 0x303439, .32, .46);
    const red = finish('red soffits and awnings', 0x9d3336, .12, .5);
    const smoke = heritageFinish(finish('reflected offices', 0x526472, .32, .22, .036), 'window');
    const warm = heritageFinish(finish('occupied offices', 0x7b7264, .23, .28, .58), 'window');
    const lamp = finish('soffit lights', 0xffdcaa, .09, .51, 1.25);
    const clear = architecturalGlass(finish('atrium glass', 0x9ab9c2, .16, .19, .001));
    const iron = new Members(g, steel), trim = new Members(g, zinc), panes = new Members(g, clear);
    const sky = new Members(g, smoke), light = new Members(g, warm), lacquer = new Members(g, red);
    function sheet(m: Members, f: Face, l: number, r: number, b: number, t: number, d: number) {
      // U runs across the pane and V upwards for the existing curtain shader.
      const a = f(l,b,d), p = f(r,b,d), q = f(r,t,d), s = f(l,t,d);
      m.triangle(a,p,q,0,0,1,0,1,1);
      m.triangle(a,q,s,0,0,1,1,0,1);
    }

    // The taller section stops after the fifth window back from the street.
    // Both decks follow the skewed surveyed ends, including the splay at the north.
    const breakW = between(sw, nw, 5/11), breakE = between(se, ne, 5/11);
    const high = [sw, se, breakE, breakW], low = [breakW, breakE, ne, nw];
    g.extrude({ points: plan }, -.43, 21.51, porcelain);
    g.extrude({ points: high }, 21.08, .88, porcelain);
    // Lap the deck skins 12 mm into the render to avoid coincident caps.
    g.extrude({ points: high }, 21.948, .092, zinc);
    g.extrude({ points: low }, 21.068, .092, zinc);

    function rail(a: Point, b: Point, y: number) {
      const f = front(a,b), w = length(a,b), n = Math.ceil(w/2.4);
      panel(g,f,[w,.21,.38],[0,y+.022,-.035],porcelain);
      for (let i=0; i<=n; i++) {
        const u = (w-.24)*(i/n-.5);
        iron.strut(f(u,y+.113,-.116), f(u,y+.967,-.116), .047);
        if (i<n) panel(g,f,[.21,.077,.149],[w*((i+.5)/n-.5),y-.115,.088],lamp);
      }
      for (const h of [.44,.7,.961]) trim.strut(f(-w/2,y+h,-.116), f(w/2,y+h,-.116), h>.9 ? .056 : .026);
    }
    rail(sw,breakW,22.04);
    rail(breakW,nw,21.16);
    rail(ne,breakE,21.16);
    rail(breakE,se,22.04);
    rail(nw,ne,21.16);
    // Low, louvred plant on the back deck, well behind the street sight line.
    for (const u of [-5.1, 4.2]) {
      panel(g,north,[6.65,.23,4.5],[u,21.27,-10],steel);
      panel(g,north,[6.28,1.21,4.1],[u,21.97,-10],tile);
      panel(g,north,[6.55,.12,4.36],[u,22.63,-10],porcelain);
      for (const d of [-12.07,-7.93]) {
        panel(g,north,[5.78,1,.12],[u,21.98,d],steel);
        for (let i=0; i<6; i++) panel(g,north,[5.73,.037,.19],[u,21.57+.16*i,d],zinc);
      }
    }

    // A dark reveal behind the lights and three individually set panes.
    // Some of the lower lights are hinged outward under a fixed transom.
    function sash(f: Face, x: number, y: number, w: number, h: number, seed: number) {
      const l = x-w/2, r = x+w/2, t = y+h, bar = t-.48, d = .082;
      panel(g,f,[w+.14,h+.14,.112],[x,y+h/2,.024],steel);
      const lit = seed%11===2 || seed%11===3 || seed%11===7;
      sheet(lit ? light : sky,f,l,r,bar+.033,t,d);
      const split = [l,l+w*.226,r-w*.226,r];
      for (let j=0; j<3; j++) {
        const a = split[j]+(j ? .037 : 0), b = split[j+1]-(j<2 ? .037 : 0);
        const raised = seed%7===1 && j===Math.floor(seed/7)%3;
        const glass = lit && (j===1 || seed%2) ? light : sky;
        if (raised) {
          const left = f(a,y+.06,d+.342), right = f(b,y+.06,d+.342);
          const p = f(a,bar-.032,d), q = f(b,bar-.032,d);
          panes.quad(left,right,q,p);
          iron.chain([p,left,right,q],.064);
        } else {
          sheet(glass,f,a,b,y,bar-.032,d);
        }
      }
      trim.strut(f(l-.07,y-.065,d-.013), f(r+.07,y-.065,d-.013), .078,4,.155);
    }

    // On the long elevation the warm coloured fields wrap the jambs and
    // sill, leaving the light render exposed at the head of each window.
    const linked = lots.has('way/'+eastWay);
    function flank(f: Face, frontage: number) {
      const side = f===west ? 0 : f===east ? 1 : 2;
      const n = f===north ? 4 : 11, bay = frontage/n;
      for (let i=0; i<n; i++) {
        const centre = (i+.5-n/2)*bay;
        const link = f===east && i>=n-4 && linked;
        // The entrance cuts across the final third of the preceding bay.
        const streetBay = f===east && linked && i===n-5 ? .65*bay : bay;
        const lowerRoof = f===north || (f===east ? i>=5 : i<n-5);
        for (let k=0; k<6; k++) {
          if (link && k<4) continue;
          const span = k<4 ? streetBay : bay, x = centre-(bay-span)/2;
          const y = k===5 ? (lowerRoof ? 18.62 : 19.04) : .76+3.53*k;
          const height = k===5 ? 1.53 : 1.78;
          const w = span*(f===north ? .465 : .517);
          if (k>0 && k<5) {
            const half = (span-.63-w-.18)/2, end = (span-.63-half)/2;
            for (const s of [-1,1]) {
              panel(g,f,[half,2.94,.123],[x+s*end,y+.41,.049],tile);
            }
            panel(g,f,[w+.18,.99,.122],[x,y-.565,.048],tile);
          }
          sash(f,x,y,w,height,61*side+13*k+i*3);
        }
        if (!link) panel(g,f,[streetBay-.01,.39,.19],[centre-(bay-streetBay)/2,-.163,.012],zinc);
      }
    }
    flank(west,length(nw,sw));
    flank(east,length(ne,se));
    flank(north,length(ne,nw));

    // Four brown reveals and alternating deep mullions read as continuous
    // vertical strips from across Dongchangzhi Road. Keep the shops below.
    const width = length(se,sw), pitch = (width-.84)/4;
    for (let i=0; i<4; i++) {
      const x = pitch*(i-1.5), w = pitch-.75;
      panel(g,street,[w,14.69,.236],[x,10.91,.105],tile);
      const l = x-w*.396, r = x+w*.396;
      panel(g,street,[r-l+.13,14.44,.159],[x,10.93,.255],steel);
      for (let k=0; k<4; k++) {
        const y = 3.76+3.585*k;
        const glass = (i+3*k)%5<2 ? light : sky;
        const t = i<2 && k===3 ? y+2.52 : y+3.48;
        sheet(glass,street,l,r,y,t,.337);
        if (t<y+3) panel(g,street,[r-l+.12,.91,.165],[x,t+.47,.253],tile);
        for (const s of [-1,1]) {
          const u = x+s*(r-l)*.311;
          iron.strut(street(u,y,.35),street(u,t,.35),.067);
        }
        iron.strut(street(l,t-.69,.353),street(r,t-.69,.353),.064);
        if ((k+i)%3===0) {
          for (let j=0; j<4; j++) {
            trim.strut(street(l,t-.145-j*.129,.349),street(r,t-.145-j*.129,.349),.037);
          }
        }
      }
      sash(street,x,18.834,w*.779,1.646,i+15);
      panel(g,street,[w+.55,2.93,.152],[x,1.112,.048],steel);
      for (let j=0; j<4; j++) {
        const u = x+(j-1.5)*w/4;
        sheet((i+j)%4===1 ? light : sky,street,u-w/8+.04,u+w/8-.04,-.25,2.452,.126);
        if (j===1 || j===2) {
          const edge = x+(j===1?-.146:.146);
          trim.chain([street(edge,.62,.117),street(edge,.62,.235),street(edge,1.48,.235),street(edge,1.48,.117)],.039);
        }
      }
      panel(g,street,[pitch-.035,1.06,.59],[x,3.06,.238],porcelain);
      panel(g,street,[w+.51,.082,.52],[x,2.535,.236],lamp);
      const a = x-w/2-.15, b = x+w/2+.15;
      lacquer.quad(street(a,2.271,1.04),street(b,2.271,1.04),street(b,2.617,.459),street(a,2.617,.459));
      lacquer.quad(street(a,2.247,1.04),street(a,2.593,.459),street(b,2.593,.459),street(b,2.247,1.04));
      for (const j of [a,b]) iron.strut(street(j,2.2,.097),street(j,2.226,1.04),.035);
      panel(g,street,[b-a,.134,.054],[x,2.216,1.039],red);
      panel(g,street,[pitch,.143,.661],[x,-.314,.267],zinc);
    }
    panel(g,street,[width,.19,.48],[0,18.291,.16],porcelain);
    panel(g,street,[width,.39,.31],[0,22.05,.053],porcelain);
    panel(g,street,[10.74,1.96,.69],[0,21.57,-.071],porcelain);
    panel(g,street,[8.99,.23,.66],[0,22.644,-.071],porcelain);
    panel(g,street,[6.49,.216,.651],[0,22.859,-.071],porcelain);
    wordmark(g,street,font,'长治大楼',[0,21.573,.267],9.45,1.318,steel,
      { curveSegments: 2, weight: 0, depth: .105, spacing: .91 });

    // The link is modelled only once. Project the two ends of the opposite
    // wall onto A rather than forcing the irregular 5.74–6.54 m gap parallel.
    if (linked) {
      const [back, fore] = outline(eastWay);
      const span = length(back,fore);
      const station = (t: number) => {
        const [x,z] = between(back,fore,t);
        const [cx,,cz] = east(0,0), [px,,pz] = east(1,0);
        return [(x-cx)*(px-cx)+(z-cz)*(pz-cz), (z-cz)*(px-cx)-(x-cx)*(pz-cz)];
      };
      const [u,w] = station(1-.46/span), [rear,narrow] = station(1.5/span);
      const run = rear-u, across = (s: number) => w+(narrow-w)*s/run;
      const entry: Face = (x,y,d=0) => east(u-d,y,x);
      const fp = (s: number, x: number): Point => {
        const [a,,b] = entry(x,0,-s);
        return [a,b];
      };
      const floor = [fp(0,-.04),fp(0,w+.04),fp(run,narrow+.04),fp(run,-.04)];
      g.extrude({points:floor},-.43,.282,porcelain);
      const roof = 13.6;
      panes.quad(entry(0,roof),entry(w,roof),entry(narrow,roof,-run),entry(0,roof,-run));
      for (let i=0; i<=12; i++) {
        const s = i*run/12, v = across(s);
        trim.strut(entry(-.05,roof-.072,-s),entry(v+.05,roof-.072,-s),.154);
        if (i>0 && i<12) panel(g,entry,[v,.017,.216],[v/2,-.151,-s],steel);
      }
      for (let i=0; i<=4; i++) {
        trim.strut(entry(w*i/4,roof-.026),entry(narrow*i/4,roof-.026,-run),.089);
      }
      for (const s of [0,run]) {
        const v = across(s);
        sheet(panes,entry,0,v,-.144,roof,-s);
        for (const x of [.04,v/3,v*2/3,v-.04]) {
          iron.strut(entry(x,-.15,-s),entry(x,roof,-s),.106);
        }
        for (let i=0; i<7; i++) {
          const y = 3.04+i*1.51;
          trim.strut(entry(0,y,-s),entry(v,y,-s),.093);
        }
      }
      // Paired pull bars, low landing, side pane and the A marker.
      const centre = w/2;
      panel(g,entry,[w/3*2,.25,1.61],[centre,-.273,.802],zinc);
      panel(g,entry,[2.1,.027,1.23],[centre,-.137,.699],red);
      panel(g,entry,[w/3,.077,.119],[centre,-.104,0],steel);
      iron.strut(entry(centre,-.11),entry(centre,3.04),.036);
      for (const s of [-1,1]) {
        const x = centre+s*.112;
        trim.chain([entry(x,.34),entry(x,.34,.14),entry(x,2.04,.14),entry(x,2.04)],.047);
      }
      panel(g,entry,[2.12,.721,1.37],[1.037,3.395,.642],porcelain);
      panel(g,entry,[1.64,.077,.175],[1.048,3.018,1.106],lamp);
      const badge = (x: number, y: number) => entry(1.074+x,3.411+y,1.336);
      iron.chain([badge(-.121,-.143),badge(0,.145),badge(.121,-.143)],.047);
      iron.strut(badge(-.082,-.044),badge(.082,-.044),.043);
      iron.chain(Array.from({length:24},(_,i)=>badge(.246*Math.cos(i*Math.PI/12),.246*Math.sin(i*Math.PI/12))),.043,4,true);

      // Three equal rises to the B-side threshold, measured along its own wall.
      const bWall = front(fore,back);
      for (let i=0; i<2; i++) {
        const rise = (i+1)*(.2735+.148)/3;
        panel(g,bWall,[3.01,rise+.014,.35],[(1.56-span)/8,-.155+rise/2,1.052-i*.331],zinc);
      }

      // Photo 05 shows a curved glazed lift shaft set against the A wall.
      // The back of each half-ring keys into the solid jambs of the shaft.
      panel(g,entry,[.48,13.72,2.91],[.21,6.708,-5.37],steel);
      const lift = (i: number, y: number, radius = 1.31) =>
        entry(.407+radius*Math.sin(i*Math.PI/12),y,-5.37+radius*Math.cos(i*Math.PI/12));
      for (let i=0; i<12; i++) {
        panes.quad(lift(i,-.149),lift(i+1,-.149),lift(i+1,roof),lift(i,roof));
        for (const h of [.046,.79,4.259,8.706,13.541]) {
          trim.strut(lift(i,h),lift(i+1,h),h<.1 ? .176 : .082);
        }
        if (i%3===0) iron.strut(lift(i,-.15),lift(i,roof),.074);
      }
      panel(g,entry,[.846,2.48,1.97],[.815,1.093,-5.37],zinc);
      panel(g,entry,[.94,.11,2.12],[.826,2.337,-5.37],lamp);

      // Red bridge soffits and open steel stairs visible through the entrance
      // and skylight. The right end of each bridge meets the slanted B wall.
      for (const h of [4.31,8.77]) {
        const s = 12, t = 14.4;
        const bridge = [fp(s,-.02),fp(s,across(s)+.02),fp(t,across(t)+.02),fp(t,-.02)];
        g.extrude({points:bridge},h-.296,.296,red);
        for (const j of [s,t]) {
          const v = across(j);
          sheet(panes,entry,0,v,h,h+1.08,-j);
          trim.strut(entry(0,h+1.078,-j),entry(v,h+1.078,-j),.063);
          for (let i=1; i<5; i++) trim.strut(entry(v*i/5,h,-j),entry(v*i/5,h+1.08,-j),.045);
        }
      }
      for (const x of [.21,5.77]) for (const s of [12.18,14.22]) {
        iron.strut(entry(x,-.159,-s),entry(x,8.59,-s),.202);
      }
      for (let flight=0; flight<2; flight++) {
        const x = 1.72+flight*2.28, base = -.148+4.458*flight, dir = flight===0 ? 1 : -1;
        const start = flight===0 ? 21.6 : 14.4;
        for (let i=0; i<24; i++) {
          panel(g,entry,[1.81,.19,.311],[x,base+(i+.5)*4.458/24,-start+dir*(i+.5)*.3],steel);
        }
        for (const j of [-1,1]) {
          const a = x+j*.85;
          lacquer.strut(entry(a,base-.107,-start),entry(a,base+4.35,-start+dir*7.2),.163,4,.28);
          trim.strut(entry(a,base+1,-start),entry(a,base+5.458,-start+dir*7.2),.064);
          for (let i=0;i<=6;i++) {
            const y = base+4.458*i/6, z = -start+dir*1.2*i;
            trim.strut(entry(a,y-.02,z),entry(a,y+1,z),.052);
          }
        }
      }
      panel(g,entry,[across(22),.299,1.9],[across(22)/2,8.614,-22.54],red);
      // Return gallery along A, from the upper landing to the second bridge.
      panel(g,entry,[1.8,.29,7.23],[.886,8.625,-18],red);
      panes.quad(entry(1.76,8.76,-14.4),entry(1.76,8.76,-21.6),entry(1.76,9.85,-21.6),entry(1.76,9.85,-14.4));
      trim.strut(entry(1.76,9.85,-14.4),entry(1.76,9.85,-21.6),.067);
      for (let j=0; j<6; j++) {
        const d = -14.4-1.44*j;
        trim.strut(entry(1.76,8.74,d),entry(1.76,9.85,d),.045);
      }
    }
    for (const m of [iron,trim,panes,sky,light,lacquer]) m.flush();
    return group();
  },
};
