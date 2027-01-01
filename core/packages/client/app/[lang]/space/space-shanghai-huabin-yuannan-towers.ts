import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { between, block, front, length, localFace, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { baiseRail, baiseTaxiMarking, baiseTaxiSign } from './space-shanghai-huabin-baise-north';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import {
  approach, courtCanopy, courtColumns, courtEave, courtLevels, courtRise, courtyardTrees,
  frontRails, gateV, kerbEnds, northGate,
  porchApron, porchDepth, porchRadius, porchSpring, steppedAxis, steppedEntry,
  stairTop, steppedStair, steppedWay, stopBoard, stopV, streetTrees, streetTreeV, streetWalls, taxiPost, towerEave, towerLevels,
  towerPitch, waitingPost, wingStair, yuannanAnchor, yuannanAt, yuannanBearing, yuannanCourtFloor, yuannanTowerWays,
} from './space-shanghai-huabin-yuannan-towers-plan';
import signs from './space-shanghai-inscriptions.json';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

type Site = ReturnType<typeof block>;
const local = ([x,z]: Point): Point => [x-yuannanAnchor[0],z-yuannanAnchor[1]];
const frame = (u: number, v: number) => localFace(...local(yuannanAt([u,v])),yuannanBearing);

function palette({g,finish}: Site) {
  const paint = (name: string,color: number,metal=.045,rough=.81) =>
    new Members(g,finish(name,color,metal,rough,.041));
  return {
    beige:paint('Pale plaster',0xe2cdbc), peach:paint('Peach stucco',0xdcae9c),
    rose:paint('Salmon balconies',0xd99080), stone:paint('Lower render',0xbca895),
    cream:paint('Pale fascia',0xece9df), roof:paint('Flat roofs',0xb9b7b2),
    lime:paint('White render',0xe0e4e1), granite:paint('Stone facing',0xa9978b),
    tiles:new Members(g,exteriorFinish(finish('Old clay tiles',0x8e473a,.04,.81,.03),'tile')),
    aluminium:paint('Aluminium trim',0xb2b8b8,.48,.41), steel:paint('Grey railings',0x68747a,.39,.53),
    iron:paint('Metalwork',0x393c3e,.31,.54), grey:paint('Grey gate tiles',0xa3a4a4),
    plum:paint('Red timber',0x7c3932), ochre:paint('Gilt letters',0xd9c59b,.42,.45),
    info:paint('Enamel signs',0x235853,.28,.413), sage:paint('Graphics',0x80a176),
    amber:paint('Taxi bay',0xdeb133,.12,.427), signRed:paint('Shelter post',0xb6382d,.163,.46),
    windows:new Members(g,curtain(finish('Apartment glazing',0x576c75,.31,.247,.001),'apartment')),
    pale:new Members(g,curtain(finish('Pale glazing',0x849699,.28,.269,.001),'apartment')),
    landing:new Members(g,curtain(finish('Landing windows',0x455560,.27,.261,.001),'apartment')),
  };
}
type Palette = ReturnType<typeof palette>;
export { palette as yuannanPalette };

function flush(m: Palette) {
  for (const batch of Object.values(m))batch.flush();
}
function porch(m: Palette, f: Face, x: number, size: number) {
  sheet(m.iron,f,.11,2.48,x-size*.5,x+size*.5,.048);
  sheet(m.landing,f,.22,2.24,x-size*.39,x+size*.39,.097,5,8,7,9);
  box(f,m.aluminium,x,1.24,.117,.064,2.08,.108);
  box(f,m.cream,x,2.649,.734,size+.48,.227,1.69);
  box(f,m.roof,x,.058,.633,size+.36,.117,1.61);
}

function condenser(m: Palette, f: Face, u: number, y: number) {
  cap(f,m.cream,u,y,.229,.844,.539,.437);
  for (const s of [-1,1]) {
    const h = y+s*.268;
    m.cream.quad(f(u-s*.42,h,.449),f(u+s*.42,h,.449),f(u+s*.42,h,.012),f(u-s*.42,h,.012));
  }
  sheet(m.steel,f,y-.189,y+.189,u-.337,u+.098,.463);
  if (y<11) {
    for (let i=-2;i<=2;i++) {
      const h = y+i*.072;
      sheet(m.aluminium,f,h-.014,h+.014,u-.342,u+.1,.478);
    }
  }
}

// One continuous plaster return around the splayed bay. Recess the
// floor-by-floor glazing slightly from each bead at the two jambs.
function splay(m: Members, f: Face, x: number, r: number, width: number,
  lo: number, hi: number, d: number) {
  const outer = width*.466, back = d-.273;
  m.quad(f(x+outer,lo,back),f(x+outer,hi,back),f(x+r,hi,d),f(x+r,lo,d));
  m.quad(f(x-r,lo,d),f(x-r,hi,d),f(x-outer,hi,back),f(x-outer,lo,back));
}

// The two outer bays of the V are deeper enclosed balconies. The short
// return faces toward Baise have paired narrow service windows. Keep their
// spacing when stripping the smaller sill and grille details for the far view.
function wingWindows(m: Palette, f: Face, w: number, face: number, id: number) {
  const outer = face===0 || face===2;
  const end = face===3 || face===6;
  const north = face===4 || face===5;
  const count = outer ? 8 : north ? 4 : 2;
  const width = north ? w-7.96 : w;
  const col = outer ? width/count : end ? 2.14 : width/count;
  const centre = north ? (face===4?1:-1)*3.98 : 0;
  const top = towerEave, upper = (towerLevels-2)*towerPitch+.49;
  const capW = end ? 5.21 : outer ? w*.5 : face===1 ? w : 0;
  const capX = outer ? (face===0?-1:1)*(w-capW)/2 : 0;
  const capY = (top+upper)/2;
  if (capW) {
    box(f,m.cream,capX,capY,.38,capW,top-upper,.82);
    box(f,m.roof,capX,upper,.37,capW+.14,.16,1.04);
  }
  for (let j=0;j<count;j++) {
    const x = centre + (j+.5-count/2)*col;
    const bay = outer && (j===2 || j===5);
    const lowOut = bay ? .878 : .094;
    const seed = id%113+face*31+j*2;
    const r = end ? .419 : bay ? col*.356 : north ? Math.min(.85,col*.4) : col*.309;
    const underCap = capW>0 && Math.abs(x-capX)+r<capW/2;
    if (bay) {
      const height = underCap?upper:top-.039;
      box(f,m.beige,x,height/2,.25,col*.93,height,.58);
      sheet(m.cream,f,0,height,x-r,x+r,.814);
      splay(m.cream,f,x,r,col,0,height,.814);
      m.roof.quad(f(x-r,height,.82),f(x+r,height,.82),f(x+r,height,.45),f(x-r,height,.45));
    }
    for (let k=0;k<towerLevels;k++) {
      const y = k*towerPitch+.19;
      const over = k>=towerLevels-2 && underCap;
      const d = over ? .884 : lowOut;
      const radius = over && end ? 1.03 : r;
      const lo = y+(bay?.79:1.03), hi = y+(bay?2.721:2.54);
      const pane = (seed*37+k*19)%11<3?m.pale:m.windows;
      sheet(pane,f,lo,hi,x-radius,x+radius,d,seed,k,seed+(bay?3:end&&!over?1:2),k+1);
      if (bay && !over)splay(m.landing,f,x,r,col,lo,hi,d);
      if (k<4 && !bay) {
        // Thin frame strips leave the opening clear at either level of detail.
        sheet(m.aluminium,f,lo-.069,lo,x-radius-.058,x+radius+.058,d);
        sheet(m.aluminium,f,hi,hi+.064,x-radius-.058,x+radius+.058,d);
        sheet(m.aluminium,f,lo,hi,x-radius-.058,x-radius,d);
        sheet(m.aluminium,f,lo,hi,x+radius,x+radius+.058,d);
        sheet(m.aluminium,f,lo,hi,x-.029,x+.029,d+.028);
      }
      if (!end && !north) {
        sheet(m.cream,f,lo-.121,lo+.012,x-radius-.055,x+radius+.055,d+.052);
        if (bay) {
          for (const side of [-1,1]) {
            const u = x+side*radius*.52;
            sheet(m.aluminium,f,lo,hi,u-.029,u+.029,d+.03);
          }
        }
      }
      if (!bay && !end && (seed*47+k*13+k*k*7)%13<3 && k>0 && k<towerLevels-2)
        condenser(m,f,x+radius-.36,y+.612);
    }
  }
  if (end) {
    for (let k=1;k<towerLevels-2;k++)
      sheet(m.stone,f,k*towerPitch+.21,k*towerPitch+.256,-w/2,w/2,.031);
  }
}

function wing(site: Site, m: Palette, points: Plan, id: number) {
  sides(points,(a,b,i,w) => wingWindows(m,front(a,b),w,i,id));
  const core = wingStair(id).map(local);
  site.g.extrude({points:core},-.44,stairTop+.44,m.cream.material);
  sides(core,(a,b,i,w) => {
    const f = front(a,b);
    if (i<2) {
      if (i===0) porch(m,f,0,3.19);
      for (let k=i===0?1:0;k<towerLevels;k++) {
        const lo = .997+k*towerPitch;
        for (const sign of [-1,1]) {
          const x = sign*w*.238;
          sheet(m.windows,f,lo,lo+1.54,x-.847,x+.847,.053,id%117,k,id%117+2,k+1);
        }
      }
    }
    sheet(m.steel,f,stairTop-2.31,stairTop-1.67,-w*.297,w*.297,.047);
    box(f,m.roof,0,stairTop-.027,.055,w+.106,.18,.21);
  });
}

function stoneEntry(m: Palette) {
  const f = localFace(...local(steppedEntry),steppedAxis);
  sheet(m.iron,f,.125,2.814,-1.61,1.61,.108);
  sheet(m.landing,f,.13,2.418,-1.349,1.349,.163,4,11,6,12);
  box(f,m.aluminium,0,1.271,.183,.082,2.318,.114);
  box(f,m.steel,0,2.893,1.223,3.37,.17,2.538);
  for (const sign of [-1,1]) {
    box(f,m.granite,sign*porchRadius,porchSpring*.5,porchDepth,.484,porchSpring,.488);
    box(f,m.steel,sign*.097,1.118,.296,.039,.437,.04);
    for (const y of [.927,1.309])box(f,m.steel,sign*.097,y,.217,.043,.046,.157);
    box(f,m.granite,sign*porchRadius,.241,porchDepth,.572,.384,.621);
    box(f,m.granite,sign*1.796,2.895,1.46,.196,.155,2.238);
  }
  const ring = (i:number,r:number,d:number) => {
    const a = i*Math.PI/16;
    return f((porchRadius+r)*Math.cos(a),porchSpring+(porchRadius+r)*Math.sin(a),porchDepth+d);
  };
  for (let i=0;i<16;i++) {
    const a = ring(i,.242,.244), b = ring(i+1,.242,.244);
    const c = ring(i+1,-.242,.244), d = ring(i,-.242,.244);
    const e = ring(i,.242,-.244), g = ring(i+1,.242,-.244);
    const h = ring(i+1,-.242,-.244), p = ring(i,-.242,-.244);
    m.granite.quad(a,b,c,d);
    m.granite.quad(e,p,h,g);
    m.granite.quad(a,e,g,b);
    m.granite.quad(c,h,p,d);
  }
}

// New finish visible in the November 2024 report. Broad corner glazing
// flanks a line of open landings. A stone band wraps the lower storey.
function northFace(m: Palette, f: Face, width: number) {
  stoneEntry(m);
  sheet(m.grey,f,3.069,towerEave-.727,-1.69,1.69,.089);
  for (let k=1;k<towerLevels;k++) {
    const y = k*towerPitch+.219;
    sheet(m.steel,f,y+.273,y+2.808,-1.47,1.47,.115);
    if (k>1)box(f,m.lime,0,y+.09,.369,3.32,.198,.803);
  }
  for (const sign of [-1,1]) {
    const col = sign*2.986;
    box(f,m.lime,sign*1.643,towerEave*.5,.336,.302,towerEave-.04,.804);
    m.lime.strut(f(sign*9.124,3.03,.075),f(sign*9.124,towerEave-.88,.075),.091,6);
    for (const [x,w,d] of [[6.47,4.37,.934],[width/2-1.426,2.78,.659]]) {
      const u = x*sign;
      box(f,m.lime,u,towerEave*.5,d/2-.017,w,towerEave-.124,d+.034);
      box(f,m.granite,u,1.526,d/2,w+.071,3.17,d+.088);
      box(f,m.steel,u,3.167,d/2,w+.208,.142,d+.216);
      for (let k=1;k<=6;k++)
        sheet(m.grey,f,k*.437,k*.437+.022,u-w/2,u+w/2,d+.08);
      for (const side of [-1,1]) {
        const edge = shift(f,u+side*w*.5,d/2,-side*Math.PI/2);
        for (let k=1;k<towerLevels;k++) {
          const y = k*towerPitch+.132;
          sheet(m.windows,edge,y+.817,y+2.52,-d*.457,d*.457,.062,side,k,side+1,k+1);
        }
      }
      const end = w<3;
      for (let k=1;k<towerLevels;k++) {
        const y = k*towerPitch+.132;
        const seed = sign*37 + (end?7:3);
        const pane = (k*7+seed+73)%9<3?m.pale:m.windows;
        sheet(pane,f,y+.813,y+2.522,u-w*.484,u+w*.484,d+.075,seed,k,seed+(end?2:4),k+1);
        sheet(m.aluminium,f,y+.792,y+2.526,u-.036,u+.036,d+.104);
        if (end) {
          condenser(m,shift(f,u,d),-sign*.784,y+.454);
          const left = sign*9.04, right = sign*11.72;
          sheet(m.grey,f,y,y+.044,Math.min(left,right),Math.max(left,right),.034);
        } else if ((k+sign*3)%5===1) {
          for (let j=0;j<4;j++)
            sheet(m.steel,f,y+.599+j*.123,y+.646+j*.123,u-w/2,u+w/2,d+.226);
          for (let j=-4;j<=4;j++) {
            const a = u+j*w*.118;
            sheet(m.steel,f,y+.56,y+1.054,a-.019,a+.019,d+.229);
          }
        }
      }
    }
    sheet(m.granite,f,.032,3.079,sign<0?-width/2:2.319,sign<0?-2.319:width/2,.043);
    for (let k=1;k<=6;k++)
      sheet(m.grey,f,k*.437,k*.437+.022,sign<0?-width/2:2.319,sign<0?-2.319:width/2,.091);
    for (let k=1;k<towerLevels;k++) {
      const y = k*towerPitch+.14;
      sheet(m.windows,f,y+.94,y+2.452,col-.874,col+.874,.107,19,k,21,k+1);
      if (k%3===1)condenser(m,f,col+sign*.413,y+.572);
    }
  }
}

function stepped(site: Site, m: Palette, points: Plan) {
  const stair = steppedStair.map(local);
  site.g.extrude({points:stair},towerEave-.21,stairTop-towerEave+.21,m.cream.material);
  sides(stair,(a,b,i,w) => {
    const f = front(a,b);
    box(f,m.roof,0,stairTop,.047,w+.1,.17,.195);
    if (i%2)sheet(m.steel,f,stairTop-2.08,stairTop-1.38,-2.67,2.67,.054);
  });
  sides(points,(a,b,i,w) => {
    const f = front(a,b), south = i===5;
    if (i===11)return northFace(m,f,w);
    sheet(m.granite,f,.039,3.067,-w*.5,w*.5,.055);
    if (w<4.6) {
      sheet(m.steel,f,.117,towerEave-.384,-w*.41,w*.41,.073);
      for (let k=0;k<towerLevels;k++) {
        const y = k*towerPitch+.19;
        sheet(m.landing,f,y+.82,y+2.61,-w*.362,w*.362,.145,i,k,i+2,k+1);
      }
      return;
    }
    const count = south ? 6 : 2, col = w/count;
    for (let j=0;j<count;j++) {
      const centre = (j+.5-count/2)*col;
      const bay = south && (j===1 || j===4);
      const step = !south && (j===1)===(i<5);
      const r = col*(bay?.424:step?.235:.326);
      const d = bay?.721:.132;
      if (bay)box(f,m.lime,centre,towerEave/2,d/2-.04,col*.95,towerEave-.26,d-.024);
      for (let k=0;k<towerLevels;k++) {
        const y = k*towerPitch+.26;
        const lo = y+(bay?.72:.96), hi = y+(bay?2.604:2.42);
        const u = i*43+j*3;
        const pane = (u*19+k*31)%11<3 ? m.pale : m.windows;
        sheet(pane,f,lo,hi,centre-r,centre+r,d,u,k,u+(bay?3:2),k+1);
        if (bay)sheet(m.cream,f,lo-.16,lo+.012,centre-r-.065,centre+r+.065,d+.031);
        if (!bay && (i*79+k*7+j*29)%6===3)
          condenser(m,f,centre-r+.374,y+.584);
      }
    }
  });
}
const high: ShanghaiSite = {
  key:'huabinYuannanHigh',ways:yuannanTowerWays.huabinYuannanHigh,
  build(lots,material) {
    const site = block('huabinYuannanHigh',yuannanAnchor,lots,material), m = palette(site);
    for (const id of yuannanTowerWays.huabinYuannanHigh) {
      const points = site.outline(id);
      site.g.extrude({points},-.44,towerEave+.44,id===steppedWay?m.lime.material:m.beige.material);
      site.g.extrude({points},towerEave-.09,.149,m.roof.material);
      sides(points,(a,b,_,w) => {
        const f = front(a,b);
        sheet(m.stone,f,.01,.613,-w/2,w/2,.032);
        box(f,m.cream,0,towerEave,.082,w+.192,.46,.21);
      });
      if (id===steppedWay) {
        stepped(site,m,points);
        site.g.extrude({points:porchApron.points.map(local)},-.396,.396+porchApron.top,civicFinishes(site.finish)('fine-granite'));
      } else wing(site,m,points,id);
    }
    flush(m);
    return site.group();
  },
};

function courtRoof(m: Palette, points: Plan, corner: number) {
  const a = points[corner], b = points[corner+1], c = points[points.length-1], d = points[0];
  const [x,z] = between(between(a,b,.5),between(c,d,.5),.5);
  const f = localFace(x,z,Math.atan2(d[1]-c[1],d[0]-c[0]));
  const u = length(c,d)/2+.52, v = length(between(a,b,.5),between(c,d,.5))/2+.32;
  const eave = courtEave+.17, ridge = courtEave+courtRise, run = u-v*.57;
  box(f,m.cream,0,eave-.11,0,2*u,.22,2*v);
  for (const side of [-1,1]) {
    const edge = side*v, end = side*u, high = side*run;
    m.tiles.quad(f(-end,eave,edge),f(end,eave,edge),f(high,ridge),f(-high,ridge),0,0,2*u,v);
    m.tiles.triangle(f(end,eave,edge),f(end,eave,-edge),f(high,ridge),0,0,2*v,0,v,v);
    for (const sign of [-1,1])
      m.tiles.strut(f(end,eave,sign*v),f(high,ridge),.114);
  }
  m.tiles.strut(f(-run,ridge),f(run,ridge),.142);
  const vents = u>12?2:1;
  for (let i=0;i<vents;i++) {
    const at = (i+.5-vents/2)*u;
    box(f,m.cream,at,eave+1.16,-v*.5,1.59,1.1,1.97);
    sheet(m.steel,shift(f,at,-v*.5,Math.PI),eave+1.02,eave+1.54,-.54,.54,1.03);
    box(f,m.roof,at,eave+1.743,-v*.5,1.84,.16,2.21);
  }
}

function lowFront(m: Palette, f: Face, w: number, south: boolean, id: number) {
  const entries = w>26?2:1, span = w/entries, pitch = span/4;
  for (let i=0;i<entries;i++) {
    const x = (i+.5-entries/2)*span;
    const seed = id%137+13*i;
    if (!south)porch(m,f,x,2.07);
    for (let j=0;j<4;j++) {
      const out = south && (j===0 || j===3);
      const u = x+(j-1.5)*pitch;
      const r = pitch*(out?.461:south?.363:.288);
      const d = out?.74:.061;
      if (out)box(f,m.peach,u,courtEave*.5,.307,pitch*.989,courtEave-.16,.69);
      for (let k=0;k<courtLevels;k++) {
        const y = k*2.91+.216, lo = y+(out?.69:.872), hi = y+(out?2.496:2.4);
        const col = seed+4*j;
        const pane = (seed*53+k*k*3+j*31)%11<3 ? m.pale : m.windows;
        sheet(pane,f,lo,hi,u-r,u+r,d,col,k,col+(out?3:2),k+1);
        sheet(m.cream,f,lo-.148,lo+.012,u-r-.082,u+r+.082,d+.034);
        if (out) {
          sheet(m.steel,f,lo,hi,u-.034,u+.034,d+.05);
          if (k<2) {
            for (let a=-4;a<=4;a++) {
              const v = u+a*r*.243;
              sheet(m.steel,f,lo,hi,v-.015,v+.015,d+.108);
            }
            box(f,m.steel,u,lo+.82,d+.106,2*r,.041,.044);
          }
        } else if ((k*5+j*7+seed)%4===0) {
          condenser(m,f,u-r+.43,y+.484);
        }
      }
    }
    for (let k=1;k<courtLevels;k++) {
      const y = k*2.91+.216;
      if (south) sheet(m.rose,f,y-.13,y+.057,x-span/2,x+span/2,.081);
      else sheet(m.landing,f,y-.57,y+.77,x-.515,x+.515,.074,seed,k,seed+1,k+1);
    }
    if (south) {
      for (const sign of [-1,1]) {
        const u = x+sign*(span/2-.097);
        m.cream.strut(f(u,.122,.821),f(u,courtEave,.821),.073,6);
      }
    }
  }
}

function walkup(site: Site, m: Palette, id: number) {
  const points = site.outline(id), north = points.length-1, south = points.length===4?1:3;
  site.g.extrude({points},-.44,courtEave+.44,m.peach.material);
  sides(points,(a,b,i,w) => {
    const f = front(a,b);
    sheet(m.stone,f,.026,.85,-w/2,w/2,.03);
    if (i===north || i===south)return lowFront(m,f,w,i===south,id);
    if (w<6)return;
    for (let k=0;k<courtLevels;k++) {
      const y = k*2.91+.266;
      sheet(m.cream,f,y-.12,y+.072,-w/2,w/2,.051);
      sheet(m.windows,f,y+.87,y+2.39,-.746,.746,.052,k,6,k+1,7);
    }
  });
  courtRoof(m,points,south);
}

function gate(site: Site, m: Palette, font: Font) {
  for (const u of northGate) {
    const f = shift(frame(u,gateV),0,0,Math.PI);
    box(f,m.grey,0,1.548,0,.81,3.111,.83);
    box(f,m.stone,0,.248,0,.87,.462,.882);
    for (let k=1;k<23;k++)sheet(m.steel,f,.46+.115*k,.47+.115*k,-.405,.405,.426);
    for (let i=0;i<8;i++) {
      const rim = (i: number,y:number,r:number) => f(r*Math.cos(i*Math.PI/4),y,r*Math.sin(i*Math.PI/4));
      const p = rim(i,3.231,.158), q = rim(i+1,3.231,.158);
      m.cream.triangle(f(0,3.382),q,p);
      m.cream.triangle(f(0,3.063),p,q);
    }
    if (u===northGate[1]) {
      box(f,m.iron,0,1.806,.427,.592,2.273,.075);
      [...signs.baiseYuannan].forEach((letter,i) =>
        printSign(site.g,f,font,letter,[0,2.59-.53*i,.49],.411,.438,m.ochre.material));
    }
  }
  // Fold both arched leaves back into the court. Leave the carriageway
  // between the tiled piers open and the pedestrian slot on its west.
  const leafW = (northGate[2]-northGate[1]-.84)/2;
  for (const hand of [-1,1]) {
    const u = (northGate[1]+northGate[2])/2+hand*leafW;
    const f = shift(frame(u,gateV+.415),0,0,Math.PI/2);
    const curve = (x: number) => 2.355+.49*Math.sin(x/leafW*Math.PI/2);
    for (let i=0;i<=11;i++) {
      const x = leafW*i/11;
      m.iron.strut(f(x,.198),f(x,curve(x)),i===0 || i===11?.071:.031);
      if (!i)continue;
      const a = leafW*(i-1)/11;
      for (const dy of [0,-.224])m.iron.strut(f(a,curve(a)+dy),f(x,curve(x)+dy),.044);
    }
    m.iron.strut(f(0,.198),f(leafW,.198),.064);
    m.iron.strut(f(0,1.14),f(leafW,1.14),.037);
  }
}

export function yuannanFence(m: Pick<Palette,'grey'|'plum'|'beige'|'iron'>,
  face: (u: number,v: number) => Face, walls: readonly (readonly [number,number,number])[]) {
  for (const [u,x,n] of walls) {
    const span = (x-u)/n;
    for (let i=0;i<n;i++) {
      const f = shift(face(u+span*(i+.5),gateV),0,0,Math.PI);
      const w = span/2;
      box(f,m.grey,0,.342,0,span,.753,.388);
      box(f,m.grey,-w,1.29,0,.394,2.587,.53);
      box(f,m.plum,-w,1.48,.274,.128,2.119,.046);
      box(f,m.plum,0,2.296,0,span,.144,.204);
      const a = -w+.18, b = w-1.87, h = .73, t = 2.22;
      for (const sign of [-1,1]) {
        const d = sign*.128;
        const p = [f(a,h,d),f(b-.69,h,d),f(b+.07,t,d),f(a,t,d)];
        if (sign<0)p.reverse();
        m.beige.quad(p[0],p[1],p[2],p[3]);
      }
      for (const side of [-1,1])
        m.plum.strut(f(b-.69,h,side*.11),f(b+.07,t,side*.11),.108);
      const left = f(b-.247,1.48), right = f(w-.19,1.48);
      m.iron.chain([left,f(w-1.24,t),right,f(w-1.04,h),left],.055);
      m.iron.strut(f(b-.54,1.14),f(w-.19,1.14),.047);
      m.iron.strut(f(b-.066,1.91),f(w-.19,1.91),.047);
    }
  }
}

function boundary(m: Palette) {
  yuannanFence(m,frame,streetWalls);
  for (const [a,b] of frontRails) {
    baiseRail({silver:m.steel},local(yuannanAt([a,4.184])),local(yuannanAt([b,4.184])));
  }
}

export function yuannanShelter(site:Site,
  m: Pick<Palette,'iron'|'steel'|'info'|'cream'|'sage'|'aluminium'|'signRed'>,font: Font,
  posts: readonly number[],face:(u: number) => Face,board: Face,name=signs.baiseYuannan) {
  for (const [i,u] of posts.entries()) {
    const f = face(u);
    box(f,m.iron,0,1.37,0,.103,2.62,.164);
    if (!i)continue;
    const w = u-posts[i-1], x = -w/2;
    box(f,m.steel,x,2.754,-.544,w-.11,.149,1.616);
    const board = shift(f,x,0,Math.PI);
    box(board,m.iron,0,2.533,0,w-.08,.32,.187);
    sheet(m.info,board,2.406,2.668,-.868,.868,.107);
    printSign(site.g,board,font,name,[0,2.537,.119],Math.min(1.584,name.length*.2825),.185,m.cream.material);
    for (const sign of [-1,1]) {
      const a = x+sign*w*.343;
      box(f,m.iron,a,1.415,0,1.59,2.373,.129);
      const screen = shift(f,a,0,Math.PI);
      if ((i===1)===(sign===1)) {
        sheet(m.info,screen,.398,2.328,-.702,.702,.11);
        for (let k=0;k<5;k++) {
          const y = .569+k*.345;
          sheet(m.sage,screen,y,y+.044,-.54,.54,.135);
          for (let j=-4;j<=4;j++)
            sheet(m.cream,screen,y-.025,y+.062,j*.123-.029,j*.123+.029,.142);
        }
      } else {
        sheet(m.cream,screen,.398,2.328,-.702,.702,.11);
        m.sage.triangle(screen(-.06,1.23,.122),screen(.52,1.94,.122),screen(.08,1.68,.122));
        m.info.triangle(screen(-.06,1.23,.122),screen(.08,1.68,.122),screen(-.54,1.76,.122));
        m.sage.triangle(screen(.04,.67,.122),screen(.13,.96,.122),screen(-.06,1.23,.122));
      }
    }
    box(f,m.aluminium,x,.614,-.22,2.176,.087,.452);
    box(f,m.steel,x,1.212,-.067,2.176,.058,.083);
  }
  box(board,m.iron,0,1.233,0,.331,2.28,.123);
  box(board,m.signRed,0,1.654,0,.624,1.57,.19);
  box(board,m.signRed,0,2.496,0,.78,.136,.407);
  for (const s of [-1,1]) {
    box(board,m.info,0,1.57,s*.098,.493,1.114,.037);
    box(board,m.cream,0,1.315,s*.124,.46,.543,.022);
  }
}

function stop(site:Site,m: Palette,font: Font) {
  yuannanShelter(site,m,font,waitingPost,u=>frame(u,stopV),shift(frame(...stopBoard),0,0,Math.PI/2));
  baiseTaxiSign(site,{dark:m.iron,silver:m.steel,white:m.cream,amber:m.amber},font,local(yuannanAt(taxiPost)),Math.PI+yuannanBearing);
  baiseTaxiMarking(site,{amber:m.amber,chalk:m.cream},font,local(yuannanAt([123.97,2.67])),local(yuannanAt([119.16,2.67])),1);
}

function coveredCourt(site:Site,m:Palette) {
  const {plan,stations,legs,clearance,eave,ridge}=courtCanopy;
  const [[cut,front],[east],[,end],[returnU],[,back],[west],[,start]]=plan;
  const metal=new Members(site.g,site.finish('Blue canopy',0x426899,.346,.522,.007));
  metal.material.userData.spaceShaderKey='xuhui-aluminium-v1';
  const f=frame(0,0);
  // Two pale caps on the long folds. Model both faces so that a walk
  // along the transverse drive sees the underside and the supporting steel.
  const fold:Point[]=[[west,eave],[139.08,ridge],[139.47,ridge],[cut,ridge-.082],
    [legs[1],eave],[145.27,ridge],[returnU,ridge],[east,eave]];
  const begin=(x:number)=>front+Math.max(0,cut-x)*(start-front)/(cut-west);
  for(let j=1;j<fold.length;j++){
    const [l,y]=fold[j-1],[r,h]=fold[j], t=l===returnU?end:back;
    const a=f(l,y,begin(l)),b=f(l,y,t),c=f(r,h,t),d=f(r,h,begin(r));
    const cap=j===2||j===6;
    (cap?m.aluminium:metal).quad(a,b,c,d);
    (cap?m.lime:m.steel).quad(d,c,b,a);
    metal.strut(a,d,.148);
    metal.strut(b,c,.148);
    m.iron.strut(f(l,y-.082,begin(l)),f(l,y-.082,t),.086);
    for(const v of stations) {
      m.steel.strut(f(l,y-.127,v),f(r,h-.127,v),.076);
      m.iron.strut(f(l+.013,eave-.219,v),f(r-.013,h-.127,v),.048);
    }
    for(const v of [37.61,69.766])if(begin(l)<v&&v<t) {
      m.steel.strut(f(l,y-.107,v),f(r,h-.107,v),.092);
      m.iron.strut(f(l+.013,eave-.187,v),f(r-.013,h-.107,v),.053);
    }
  }
  metal.strut(f(east,eave,front),f(east,eave,end),.154);
  metal.strut(f(west,eave,start),f(west,eave,back),.154);
  metal.strut(f(returnU,ridge,back),f(returnU,ridge,end),.134);
  for(const [u,v] of courtColumns){
    box(f,m.granite,u,.173,v,.291,.265,.291);
    box(f,m.steel,u,.323,v,.251,.044,.251);
    box(f,m.iron,u,1.777,v,.119,3.121,.119);
    for(const s of [-1,1])m.steel.strut(f(u,clearance+.037,v),f(u+s*.571,eave-.216,v),.083);
  }
  for(const v of stations)box(f,m.steel,(west+east)/2,eave-.197,v,east-west,.144,.144);
  for(const u of legs)box(f,m.iron,u,eave-.309,(start+back)/2,.146,.161,back-start);
  box(f,m.iron,(cut+east)/2,eave-.163,37.61,east-cut,.201,.151);
  box(f,m.iron,(returnU+east)/2,eave-.163,69.766,east-returnU,.203,.145);
  for(const v of [stations[0],stations[stations.length-1]]){
    const u=legs[0]-.116;
    m.aluminium.chain([f(west,eave,v),f(west,eave-.148,v),f(u,eave-.382,v),f(u,.133,v)],.084,5);
    for(const y of [.63,2.819])box(f,m.steel,u,y,v,.121,.067,.141);
  }
  metal.flush();
}

const court: ShanghaiSite = {
  key:'huabinYuannanCourt',ways:yuannanTowerWays.huabinYuannanCourt,
  build(lots,material,font) {
    const site = block('huabinYuannanCourt',yuannanAnchor,lots,material), m = palette(site);
    for (const id of yuannanTowerWays.huabinYuannanCourt)walkup(site,m,id);
    gate(site,m,font);
    boundary(m);
    stop(site,m,font);
    coveredCourt(site,m);
    for (const u of streetTrees) {
      const f = frame(u,streetTreeV);
      box(f,m.stone,0,.128,0,1.061,.083,1.067);
      for (const side of [-1,1]) {
        box(f,m.grey,side*.591,.147,0,.128,.081,1.31);
        box(f,m.grey,0,.147,side*.591,1.054,.081,.128);
      }
    }
    flush(m);
    const city = civicFinishes(site.finish);
    for (const {points,top,finish} of yuannanCourtFloor)
      site.g.extrude({points:points.map(local)},-.438,.438+top,city(finish));
    const ramp = new Members(site.g,city('fine-granite'));
    const at = ([x,y,z]: Vec3): Vec3 => [x-yuannanAnchor[0],y+.65,z-yuannanAnchor[1]];
    for (const [a,b,c] of [...approach,...kerbEnds])ramp.triangle(at(a),at(b),at(c));
    ramp.flush();
    const canopy = neighboringTrees(material,font,'Yuannan No. 2 courtyard');
    const plant = (p: Point, i: number, street: boolean) => {
      const [x,z] = local(yuannanAt(p));
      const h = (street?9.15:6.53)+(i*7%13)*.244;
      canopy.tree([x,street?.153:.024,z],h,.379*h,5);
    };
    courtyardTrees.forEach((p,i) => plant(p,i,false));
    streetTrees.forEach((u,i) => plant([u,streetTreeV],i,true));
    return site.group().add(...canopy.finish());
  },
};

export const yuannanTowerSites: ShanghaiSite[] = [high,court];
