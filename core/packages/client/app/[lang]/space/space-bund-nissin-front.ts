import * as THREE from 'three';
import { length, onFace, planPoint, ribbon, type Face, type Plan, type Point } from './space-shanghai-block';
import { across, at, belt, deck, eaves, grade, hands, rect, steps, type Nissin } from './space-bund-nissin-kit';
import { portal } from './space-bund-nissin-doors';

export type Bay = 'open' | 'closed' | 'lobby' | 'window' | 'corner' | 'river' | 'street';
const bowed = (kind: Bay) => kind === 'open' || kind === 'closed' || kind === 'window';

export function balusters(k: Nissin, f: Face, y: number, z: number, width: number, count: number) {
  const {box,lathe,m} = k;
  box(f,0,y+.052,z,width,.124,.259,m.granite);
  box(f,0,y+.496,z,width+.063,.099,.332,m.pale);
  for (const i of steps(count)) {
    const x = width*((i+.5)/count-.5);
    lathe(f(x,y,z),[[.104,.101],[.063,.178],[.067,.231],[.116,.305],
      [.071,.401],[.102,.462]],m.pale,count===9 ? 5 : 6);
  }
}

// Diamond-lattice balcony guards are flat at the piano nobile. Higher
// up on Guangdong Road they turn back in an ogee to meet the pilasters.
function balcony(k: Nissin, f: Face, y: number, curved: boolean) {
  const {g,bar,box,m} = k;
  const z = curved ? .872 : .624, edge = curved ? 1.091 : 1.361;
  const sides: Plan = curved ? [[edge,z],[1.147,.645],[1.263,.426],[1.484,.228],[1.703,.127],[1.744,-.16]]
    : [[edge,z],[edge,-.131]];
  const profile: Plan = [...sides.slice().reverse().map(([x,v]): [number,number] => [-x,v]),...sides];
  const slab = (scale: number,lip: number) => {
    const points = profile.map(([x,v]) => planPoint(f,x*scale,v+lip));
    if (curved) {
      points.push(planPoint(f,1.724,-.724),planPoint(f,-1.724,-.724));
    }
    return {points};
  };
  g.extrude(slab(1.061,.064),y-.119,.119,m.granite);
  g.extrude(slab(1.022,.026),y-.181,.069,m.jamb);
  const rail = profile.map(([x,v]) => f(x,y+.97,v));
  const foot = profile.map(([x,v]) => f(x,y+.068,v));
  for (const i of steps(rail.length)) {
    const [x,z] = profile[i];
    bar(rail[i],f(x,y-.009,z),.042);
    if (!i) continue;
    bar(rail[i-1],rail[i],.046);
    bar(foot[i-1],foot[i],.036);
    if (i===sides.length) continue;
    const [a,b] = profile[i-1], [u,v] = profile[i];
    const n = curved ? 2 : 5;
    for (let j=1; j<n; j++) {
      const x = a+(u-a)*j/n, depth = b+(v-b)*j/n;
      bar(f(x,y+.057,depth),f(x,y+.957,depth),.021);
    }
  }
  for (const sign of hands) {
    const x = edge*.747*sign;
    bar(f(x,y-.009,z),f(x,y+1.009,z),.041);
    bar(f(x*.782,y+.063,z),f(x*.782,y+.953,z),.026);
    box(f,x,y+.753,z,.104,.065,.069,m.iron);
    onFace(g,f,new THREE.TorusGeometry(.104,.016,3,curved ? 8 : 10).translate(x,y+.959,z+.013),m.iron);
    if (curved) {
      for (const level of [.081,.47]) {
        const a = edge*.563;
        bar(f(-a,y+level+(sign<0?.401:0),z-.002),f(a,y+level+(sign>0?.401:0),z-.002),.027);
      }
      bar(f(sign*edge*.556,y+.102,z+.011),f(-sign*edge*.556,y+.933,z+.011),.027);
      box(f,sign*1.008,y-.271,-.106,.189,.202,.957,m.jamb);
      box(f,sign*1.008,y-.183,-.074,.226,.128,1.016,m.court);
    } else {
      const oval = new THREE.TorusGeometry(.205,.012,3,11).scale(1,1.681,1);
      onFace(g,f,oval.translate(x*1.053,y+.453,z+.009),m.iron);
      const post = sign*.671;
      bar(f(post,y+.061,z),f(post,y+.959,z),.024);
      k.lathe(f(post,y,z),[[.059,.441],[.017,.537],[.054,.566],[.017,.666],
        [.049,.697],[.017,.768]],m.iron,4);
      // Clip a crossed diamond grille to the two horizontal tie bars.
      const a = Math.abs(x*.782), slope = .75;
      for (let i=-3;i<=3;i++) {
        const centre = .508+i*.283;
        const u = Math.max(-a,(.168-centre)/slope), v = Math.min(a,(.848-centre)/slope);
        if (v-u>.036)
          bar(f(sign*u,y+centre+slope*u,z+.009*sign),f(sign*v,y+centre+slope*v,z+.009*sign),.018);
      }
      const tie = y+.508+sign*.34;
      bar(f(-a,tie,z),f(a,tie,z),.029);
      box(f,sign*1.124,y-.291,.184,.251,.269,.526,m.jamb);
      box(f,sign*1.124,y-.209,.245,.292,.131,.669,m.granite);
    }
  }
}

function basement(k: Nissin, f: Face, wide: boolean) {
  const {m,box,sheet,reveal} = k;
  const w = wide ? 3.348 : 2.535;
  const hole = rect(0,w,.389,1.013);
  reveal(f,hole,-.266,0,m.base);
  sheet(f,hole,-.266,m.glass[1]);
  for (const sign of hands) box(f,sign*w*.264,.699,-.133,.196,.64,.276,m.base);
  for (let i=-6;i<=6;i++) k.bar(f(i*w/13,.39,-.219),f(i*w/13,1.018,-.219),.023);
  box(f,0,.713,-.236,w,.031,.022,m.iron);
  return hole;
}

function roundHead(k: Nissin, f: Face, width: number, big: boolean, mat: THREE.Material) {
  const {m,box,relief,sheet,window,reveal} = k;
  const w = big ? 3.656 : 2.602, low = big ? 7.11 : 2.407, top = big ? 9.422 : 5.409;
  const z = big ? -.529 : -.311;
  const path = window(f,w,low,top,z,mat,8,big ? 5 : 6,w/2);
  reveal(f,path,z,0,m.jamb);
  const spring = top-w/2, edge = width/2-.022, crown = big ? 10.353 : 5.916;
  // Replace the rectangular ashlar pattern above each arch by a fan of
  // radial joints. A bed turns level at the next voussoir and stops at
  // the pier centreline, even in the two narrow bays between the doors.
  sheet(f,[...path.slice(2),[-edge,spring],[-edge,crown],[edge,crown],[edge,spring]],0,m.granite);
  const bed = ([u,v]: Point, [x,y]: Point) => {
    const d = .0055/Math.hypot(u-x,v-y), dx = (v-y)*d, dy = (x-u)*d;
    sheet(f,[[u-dx,v-dy],[x-dx,y-dy],[x+dx,y+dy],[u+dx,v+dy]],.006,m.jamb);
  };
  const blade = big ? .748 : .716;
  const cap = spring+Math.sqrt((w/2)**2-blade**2);
  for (const sign of hands) {
    box(f,sign*blade,(low+cap)/2,z+.146,.213,cap-low+.061,.224,m.granite);
    for (const i of steps(5)) {
      const a = (i+1)*Math.PI/12;
      const y = (big ? [8.381,8.874,9.367,9.86,crown] : [4.542,4.93,5.423,crown,crown])[i];
      const u = Math.min(edge,(y-spring)/Math.tan(a));
      bed([sign*(w/2)*Math.cos(a),spring+w/2*Math.sin(a)],[sign*u,y]);
      const seam = (d: number) => hands.map(side => {
        const theta = sign*a+side*.004, r = w/2-.004;
        return f(sign*r*Math.cos(theta),spring+sign*r*Math.sin(theta),d);
      });
      ribbon(k.g,seam(-.204),seam(-.001),m.iron);
      if (edge-u>.01 && y<crown) bed([sign*u,y],[sign*edge,y]);
    }
  }
  if (!big) {
    box(f,0,spring+.134,z+.146,w,.212,.205,m.granite);
    box(f,0,low-.071,-.049,w+.132,.15,.558,m.base);
    box(f,0,low-.187,.009,w+.076,.091,.224,m.jamb);
    box(f,0,1.746,-.007,w-.282,.824,.063,m.granite);
  } else {
    box(f,0,low-.053,-.184,w+.057,.124,.728,m.granite);
    box(f,0,6.681,.051,2.029,.693,.177,m.granite);
    box(f,0,7.032,.099,2.123,.111,.258,m.pale);
    for (const side of hands) {
      box(f,side*.863,7.146,.131,.151,.124,.139,m.zinc);
      box(f,side*.863,7.209,.131,.115,.019,.118,m.light);
    }
  }
  const key = big ? .317 : .249;
  relief(f,[[-key/2,top-.038],[key/2,top-.038],[key*.653,crown],[-key*.653,crown]],-.097,.188,m.pale);
  return [[-w/2,low],[w/2,low],[w/2,spring],[edge,spring],[edge,crown],
    [-edge,crown],[-edge,spring],[-w/2,spring]] as Plan;
}

function lowerBay(k: Nissin, f: Face, w: number, kind: Bay, seed: number) {
  const {m,box,sheet,reveal,relief,window} = k;
  const corner = kind==='corner', standard = kind==='river' || kind==='street';
  const major = !(corner || standard), door = major && kind!=='window';
  const holes = [];
  if (door) {
    // One void through the plinth and the face, with no sill across the steps.
    const half = 1.065;
    box(f,-(w/2+half)/2,.649,-.081,w/2-half,1.27,.218,m.base);
    box(f,(w/2+half)/2,.649,-.081,w/2-half,1.27,.218,m.base);
  } else {
    const foot = basement(k,f,kind==='window');
    sheet(f,rect(0,w,.02,1.284),0,m.base,[foot]);
  }
  for (const s of hands) {
    const a = door ? 1.046 : 0;
    const outer = (w/2+a)/2, span = w/2-a;
    box(f,s*outer,1.224,-.04,span-.009,.126,.293,m.base);
    box(f,s*outer,1.303,-.02,span-.014,.063,.161,m.base);
    const from = door ? 1.784 : kind==='window' ? 1.674 : 1.2675;
    const to = w/2, z = door ? .033 : .006;
    sheet(f,rect(s*(from+to)/2,to-from,.649,.662),z,m.granite);
    sheet(f,rect(s*(from+(to-from)*.537),.013,.212,1.168),z+.002,m.granite);
    sheet(f,rect(s*outer,span-.003,1.011,1.025),z,m.granite);
  }

  if (major) {
    portal(k,f,kind);
    holes.push(rect(0,3.57,door ? grade : 2.393,5.409));
    holes.push(roundHead(k,f,w,true,kind==='lobby' ? m.glass[4] : m.glass[seed%3]));
  } else {
    holes.push(roundHead(k,f,w,false,m.glass[standard && seed%3===0 ? 3 : 1]));
    const width = corner ? 1.819 : 2.613, low = corner ? 6.612 : 6.224;
    const path = window(f,width,low,9.538,-.407,m.glass[seed%4],corner ? 4 : 8,corner ? 5 : 6);
    reveal(f,path,-.407,0,m.jamb);
    holes.push(path);
    if (standard) {
      for (const s of hands) box(f,s*.729,7.863,-.186,.209,3.321,.292,m.granite);
      balcony(k,f,6.261,false);
    } else {
      box(f,0,6.588,-.126,2.072,.112,.658,m.pale);
      relief(f,[[-.646,5.94],[.646,5.94],[.646,6.112],[.826,6.112],
        [.826,6.568],[-.826,6.568],[-.826,6.112],[-.646,6.112]],-.028,.102,m.granite);
    }
  }
  sheet(f,rect(0,w,door ? -.045 : 1.284,belt-.14),0,m.courses,holes);
}

const lights = [[11.641,13.808],[15.505,17.694],[19.355,21.374]];

function bayWindow(k: Nissin, f: Face, seed: number, dining: boolean) {
  const {m,box,window,sheet,reveal,relief} = k;
  const contour: Plan = [[-1.928,-.741],[-.972,-.016],[.972,-.016],[1.928,-.741]];
  const opening = rect(0,3.866,belt-.011,21.658);
  reveal(f,opening,-.764,0,m.jamb);
  // Keep the backing for the two storeys below the glazed fifth-floor bay.
  const through = dining ? [rect(0,3.712,19.206,21.497)] : [];
  sheet(f,opening,-.764,m.jamb,through);
  // Three faces and returns per storey. The centre is almost flush with
  // the pier, while the flanking lights look diagonally into the recess.
  for (const panel of steps(3)) {
    const face = across(f,contour[panel],contour[panel+1]);
    const centre = panel===1, width = length(contour[panel],contour[panel+1]);
    const holes = [];
    for (const [i,[low,high]] of lights.entries()) {
      const w = centre ? 1.386 : .797;
      const pane = (seed+3*i)%4;
      const mat = dining && i===2 ? m.clear : m.glass[centre ? pane : pane===0 ? 3 : 1];
      const path = window(face,w,low,high,-.184,mat,centre ? 4 : 2,i===2 ? 4 : 5);
      reveal(face,path,-.184,0,m.court);
      holes.push(path);
      box(face,0,low-.052,-.054,w+.13,.114,.296,m.pale);
      if (i===0) continue;
      const half = centre ? .537 : .388;
      const bottom = lights[i-1][1]+.213;
      relief(face,[[-half,bottom],[half,bottom],[half,low-.234],[half+.10,low-.234],
        [half+.10,low-.114],[-half-.10,low-.114],[-half-.10,low-.234],[-half,low-.234]],-.019,.084,m.granite);
    }
    sheet(face,rect(0,width,belt-.075,21.68),0,m.courses,holes);
  }
  return opening;
}

function steppedKey(k: Nissin, f: Face, x: number, w: number) {
  const {m,relief,box} = k;
  relief(at(f,x),[[-w*.386,20.165],[w*.386,20.165],[w*.386,20.5],[w*.5,20.5],
    [w*.5,22.029],[-w*.5,22.029],[-w*.5,20.5],[-w*.386,20.5]],-.045,.235,m.courses);
  box(f,x,20.191,.102,w*.775,.105,.236,m.jamb);
}

function middleBay(k: Nissin, f: Face, w: number, kind: Bay, seed: number) {
  const {m,box,reveal,sheet,window,relief} = k;
  const large = bowed(kind), plain = kind==='corner' || kind==='lobby';
  const holes = [];
  if (large) {
    // The last Guangdong Road bay, by the chamfer, and the south river oriel.
    holes.push(bayWindow(k,f,seed,kind==='open' || seed===10));
    for (const side of hands) steppedKey(k,f,side*(w/2-.722),.939);
  } else {
    const back = plain ? 0 : -.604;
    if (!plain) {
      const recess = rect(0,w-.761,belt+.097,21.554);
      holes.push(recess);
      reveal(f,recess,back,0,m.courses);
      for (const side of hands) {
        const offset = w/2-.38;
        box(f,side*(w/2-.19),16.193,.002,.379,10.618,.084,m.courses);
        box(f,side*(w/2-.217),11.084,.024,.431,.494,.205,m.granite);
        box(f,side*(w/2-.231),21.409,-.05,.469,.272,.199,m.granite);
        // Shallow stone ears seen next to the fifth-storey sashes. Their
        // flat faces are flush with the pier, their returns curl inward.
        const scroll: Plan = [[.107,.008],[-.024,0],[-.098,.026],[-.171,.091],[-.221,.195],
          [-.231,.311],[-.207,.438],[-.154,.514],[-.079,.543],[.017,.484],[.107,.457]];
        relief(f,scroll.map(([u,v])=>[side*(offset+u),19.827+v]),-.234,.281,m.granite);
      }
    }
    const inner = [];
    for (const [i,[a,b]] of lights.entries()) {
      const hasGuard = kind==='street' && i>0;
      const ww = plain ? 1.61 : kind==='street' ? 1.767 : 1.444;
      const low = hasGuard ? a-.575 : a, high = i===2 && !plain ? b-.177 : b;
      const dining = i===2 && (kind==='river' || kind==='corner' || (kind==='street' && seed===9));
      const mat = dining ? m.clear : m.glass[(seed+i*3)%4];
      const path = window(f,ww,low,high,back-.216,mat,4,i===2 && !hasGuard ? 4 : 5);
      reveal(f,path,back-.216,back,m.jamb);
      inner.push(path);
      box(f,0,low-.059,back-.047,ww+.141,.115,.369,m.pale);
      if (hasGuard) balcony(k,f,low+.025,true);
      if (i===0) {
        box(f,0,b+.207,back+.041,ww+.669,.239,.32,m.jamb);
        box(f,0,b+.332,back+.087,ww+.707,.119,.477,m.pale);
      }
      if (!plain && !hasGuard && i>0) {
        box(f,0,a-.831,back+.055,ww+.086,1.211,.139,m.granite);
        box(f,0,a-1.443,back+.069,ww+.251,.073,.168,m.pale);
      }
    }
    if (plain) holes.push(...inner);
    else {
      sheet(f,rect(0,w-.761,belt+.097,21.554),back,m.courses,inner);
      for (const side of hands) {
        const u = side*(kind==='river' ? .872 : 1.053);
        box(f,u,16.315,back+.009,.274,10.192,.163,m.granite);
      }
      box(f,0,21.342,back+.013,1.839,.229,.121,m.granite);
      balusters(k,f,belt+.114,-.036,w-.744,kind==='river' ? 7 : 9);
    }
  }
  if (large) {
    // Unit UVs on the two actual stone piers place the vertical wash
    // directly over the luminaires fixed to the second-storey ledge.
    const [[left,low],[right],[,high]] = holes[0];
    const width = w/2-right;
    for (const side of hands) {
      const pier = new THREE.PlaneGeometry(width,eaves-belt+.14);
      onFace(k.g,f,pier.translate(side*(right+width/2),(belt-.14+eaves)/2,0),m.courses);
    }
    sheet(f,rect(0,right-left,belt-.14,low),0,m.courses);
    sheet(f,rect(0,right-left,high,eaves),0,m.courses);
  } else {
    sheet(f,rect(0,w,belt-.14,eaves),0,plain ? m.courses : m.granite,holes);
  }
  box(f,0,21.961,.026,w-.013,.173,.183,m.granite);
  box(f,0,22.081,.079,w-.019,.073,.229,m.pale);
  if (kind!=='river' && kind!=='street') {
    for (const side of hands) {
      const x = side*(w/2-.668);
      box(f,x,belt+.084,.274,.059,.245,.045,m.zinc);
      k.round(f(x,belt+.229,.274),.121,.131,m.zinc,10,.091);
      k.round(f(x,belt+.297,.274),.079,.014,m.light,9);
    }
  }
}

export function streetBay(k: Nissin, f: Face, w: number, kind: Bay, seed: number) {
  lowerBay(k,f,w,kind,seed);
  middleBay(k,f,w,kind,seed);
  const {m,box,sheet,reveal,window} = k;
  if (kind==='corner') {
    sheet(f,rect(0,w,eaves,deck),0,m.granite);
    k.relief(f,[[-.97,26.938],[-.97,25.69],[-.623,25.69],[-.623,25.441],
      [.623,25.441],[.623,25.69],[.97,25.69],[.97,26.938]],-.028,.188,m.granite);
    return false;
  }
  const arch = bowed(kind);
  const width = arch ? 3.706 : kind==='street' ? 1.305 : 1.57;
  const high = arch ? 25.878 : 25.762;
  const low = 24.176;
  const hole = window(f,width,low,high,-.34,m.glass[(seed+2)%4],arch ? 8 : 4,arch ? 4 : 3,arch ? .578 : 0);
  sheet(f,rect(0,w,eaves,deck),0,m.granite,[hole]);
  reveal(f,hole,-.34,0,m.jamb);
  if (arch) {
    // The shallow arched surround continues down the straight reveals.
    const edge = (outer: boolean,z: number) => [...hole.slice(1),hole[0]].map(([x,y]) => {
      const dy = y>low ? .094 : 0;
      return f(outer ? x*1.059 : x,outer ? y+dy : y,z);
    });
    const inner = edge(false,.082), outside = edge(true,.082);
    ribbon(k.g,edge(false,0),inner,m.jamb);
    ribbon(k.g,inner,outside,m.granite);
    ribbon(k.g,outside,edge(true,-.014),m.pale);
    for (const s of hands)
      box(f,s*.797,24.977,-.076,.202,1.706,.263,m.pale);
    box(f,0,24.984,-.082,width,.197,.259,m.pale);
    box(f,0,26.048,.132,.363,.668,.294,m.granite);
    for (const s of hands) {
      for (let i=0; i<3; i++) {
        const height = 1.875-i*.231;
        box(f,s*(w/2-.679),26.655-height/2,.05+i*.054,1.028-i*.224,height,.131,m.pale);
      }
    }
  }
  return arch;
}
