import { printSign } from './space-bund-chen-square-inscriptions';
import {
  haiboAxis, haiboBase, haiboCorner, haiboDepth, haiboEntry, haiboFloor, haiboKey,
  haiboRadius, haiboTop, haiboWall, haiboWidth,
} from './space-shanghai-banks31-nanmatou-dongsan-plan';
import { plant, rect, riverLot } from './space-shanghai-banks31-nanmatou-kit';
import { plinthBottom, siteAxis } from './space-shanghai-banks31-nanmatou-plan';
import { xisanWays } from './space-shanghai-banks31-nanmatou-xisan-plan';
import { panel, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

export const haiboSite: ShanghaiSite = {
  key:haiboKey, ways:[], requires:xisanWays,
  build(lots,material,font) {
    const at = siteAxis(haiboAxis), w = haiboWidth, d = haiboDepth, r = haiboRadius;
    const anchor = at(w/2,d/2), perimeter = rect(0,0,w,d).map(p=>at(...p));
    const k = riverLot('Haibo Tower',lots,material,{anchor,perimeter},0,0x67767c,0xe3e0d8,0x216348);
    const {m,g,finish,slab,wrap,face,box,frame,band} = k;
    const windows = new Members(g,curtain(finish('Ribbon windows',0x728488,.321,.204,.013),'apartment'));
    const steel = new Members(g,finish('Grey lattice',0x494e55,.417,.314,.029));
    const base = haiboBase, top = haiboTop, step = haiboFloor;
    const pavement: Plan = [[-4.343,-.842],[-3.626,-2.186],[-1.817,-3.747],[w+1.224,-3.747],
      [w+1.224,d+1.286],[-4.343,d+1.286]];
    slab(m.stone,pavement,plinthBottom,.036);
    slab(m.stone,haiboWall,.026,.146);
    wrap(m.clear,haiboWall,.132,base,1,haiboWall,1.584);
    band(m.stone,haiboWall,.128,.372,.094);
    band(m.shade,haiboWall,3.686,1.49,.237);
    band(m.trim,haiboWall,5.139,.091,.28);
    slab(m.fascia,haiboWall,base-.374,top);

    // The street corner has a continuous run of bow windows, with two
    // grey reveals beneath each sill. Only these eight edges are curved.
    const bows = [.037,.124,.199,.242].map(haiboCorner);
    function arc(metal: Members, ring: Plan, bottom: number, height: number, row=0) {
      for (let j=0; j<ring.length-1; j++) {
        const a = ring[j], b = ring[j+1];
        const y = bottom+height;
        metal.quad(frame(a[0],bottom,a[1]),frame(a[0],y,a[1]),
          frame(b[0],y,b[1]),frame(b[0],bottom,b[1]),j/2,row,(j+1)/2,row+1);
      }
    }
    for (let j=0; j<17; j++) {
      const y = base+step*j;
      arc(windows,bows[0],y+.54,step-.937,j);
      arc(steel,bows[1],y+.477,.09);
      arc(m.trim,bows[2],y+.167,.127);
      arc(m.fascia,bows[3],y+.285,.166);
      arc(m.trim,bows[2],y+step-.394,.128);
      arc(steel,bows[1],y+step-.237,.092);
    }
    for (const [x,z] of bows[1].filter((_,i)=>i%2===0))
      m.trim.strut(frame(x,base,z),frame(x,top,z),.063);
    arc(m.trim,bows[3],top-.049,.193);
    arc(steel,bows[2],top+.142,.153);

    const west = face(0,d,0,r), north = face(r,0,w,0);
    const east = face(w,0,w,d), south = face(w,d,0,d);
    function cross(f: Face, mat: Members, x: number, y: number, z: number,
      width: number, height: number, depth: number) {
      panel(g,f,[width,height,depth],[x,y,z],mat.material);
    }

    // Lower balconies increase in height towards the rounded corner.
    // The narrow iron service screens continue over the roof cornice.
    function facade(f: Face, width: number, corner: number) {
      const pitch = (width-1.01)/8;
      const level = (i: number) => corner ? Math.max(0,8-i) : (i%4<2 ? 2 : 0);
      const xAt = (i: number) => (corner || 1)*pitch*(i-4);
      for (let i=0; i<8; i++) {
        const x = xAt(i+.5), n = level(i);
        const a = x-pitch*.407, b = x+pitch*.407;
        if (n) {
          sheet(m.shade,f,base-.056,base+n*step,a-.146,b+.146,.059);
          cross(f,m.fascia,xAt(i),base+n*step/2,.492,.184,n*step+.291,1.046);
        }
        for (let j=0; j<17; j++) {
          const y = base+step*j, recess = n>j;
          const lo = y+(recess ? .641 : .823), hi = y+(recess ? 2.748 : 2.456);
          const p = a+(recess ? .071 : .173), q = b-(recess ? .071 : .173);
          sheet(windows,f,lo,hi,p,q,.119,2*i,j,2*i+2,j+1);
          sheet(steel,f,lo-.101,lo+.013,p-.082,q+.082,.191);
          sheet(m.trim,f,hi,hi+.064,p-.092,q+.093,.18);
          if (recess) {
            cross(f,m.fascia,x,y+.084,.547,pitch+.036,.239,1.19);
            if (j+1===n) cross(f,m.fascia,x,y+step+.062,.543,pitch+.014,.195,1.175);
            sheet(m.trim,f,y+.226,y+.841,a-.172,b+.172,1.052);
            sheet(steel,f,y+.851,y+.943,a-.177,b+.177,1.065);
            if ((j+2*i)%4===0) {
              cross(f,m.fascia,x+.276,y+.509,.865,.863,.684,.546);
              sheet(m.grille,f,y+.243,y+.757,x-.072,x+.649,1.158);
            }
          }
        }
      }
      if (!corner) return;
      for (let i=1; i<8; i+=2) {
        const x = xAt(i), lo = base+step*level(i-1)+.263;
        const ridge = top + (i===1 ? 2.353 : 1.583);
        sheet(m.grille,f,lo,top-.44,x-.195,x+.195,.104);
        for (const s of [-1,1]) {
          cross(f,steel,x+.344*s,(lo+ridge)/2,.092,.063,ridge-lo,.182);
          cross(f,steel,x+.344*s,(lo+ridge)/2,.945,.083,ridge-lo,.136);
        }
        const n = Math.round((ridge-lo)/1.697);
        for (let j=0; j<n; j++) {
          const y = lo+(ridge-lo)*j/n;
          sheet(steel,f,y,y+.061,x-.344,x+.344,1.027);
          const sign = j%2 ? 1 : -1;
          steel.strut(f(x-.344*sign,y,1.016),f(x+.344*sign,y+(ridge-lo)/n,1.016),.061);
          steel.strut(f(x+.344*sign,y,.091),f(x+.344*sign,y,.961),.082);
        }
      }
      for (let j=0; j<24; j++) {
        const x = pitch*((j+.5)/4-3);
        cross(f,steel,x,top+.276,.691,.112,.184,1.425);
      }
      cross(f,steel,0,top+.261,1.364,6*pitch,.273,.138);
      cross(f,m.trim,0,top+.593,1.365,6*pitch,.062,.085);
    }
    facade(north,w-r,-1);
    facade(west,d-r,1);
    facade(east,d,0);
    facade(south,w,0);

    // The lobby on Nanmatou Road sits about five risers above the shops.
    // Door pulls, the address plaque and the railings are separate from
    // the curved band above the corner shop.
    const entry = haiboEntry;
    const lobby = face(0,entry+2.56,0,entry-2.56);
    for (let i=0; i<4; i++) {
      const x = -3.608, v = entry+(i-1.5)*1.153;
      box(m.shade,x,v,.043,.486,.943,.028);
      for (let j=0; j<12; j++) box(m.trim,x,v+(j-5.5)*.071,.071,.469,.027,.026);
    }
    for (const [f,width] of [[west,d-r],[north,w-r],[south,w],[east,d]] as const) {
      const count = Math.ceil(width/2.38);
      for (let i=0; i<count; i++) {
        const x = width*((i+.5)/count-.5);
        if (f===west && Math.abs(x+(r+d)/2-entry)<3.25) continue;
        cross(f,steel,x,2.028,.129,.103,3.357,.173);
      }
      cross(f,m.trim,0,3.121,.103,width,.116,.178);
      for (const sign of [-1,1]) {
        const u = width*.243*sign;
        cross(f,m.shade,u,3.688,.547,5.611,.091,.842);
        cross(f,m.glow,u,3.611,.842,5.32,.054,.06);
        for (const s of [-1,1]) cross(f,m.trim,u+s*.132,1.724,.19,.064,1.132,.092);
      }
    }
    for (let i=0; i<5; i++) {
      const y = .183+i*.176;
      box(m.stone,-2.723+i*.321,entry,(y+plinthBottom)/2,.327,5.25,y-plinthBottom);
      box(m.trim,-2.867+i*.321,entry,y+.011,.039,5.26,.041);
    }
    box(m.stone,-.633,entry,.276,1.303,5.271,1.236);
    for (const s of [-1,1]) {
      const a = lobby(s*2.397,1.123,2.811), b = lobby(s*2.397,1.876,1.304);
      m.trim.strut(a,b,.089,8);
      for (const [p,y] of [[a,.183],[b,.882]] as const) m.trim.strut([p[0],y,p[2]],p,.079,6);
      cross(lobby,m.stone,s*2.401,2.676,.257,.416,3.679,.549);
      cross(lobby,m.fascia,s*1.379,1.057,.591,1.418,.313,.792);
      cross(lobby,m.bed,s*1.379,1.207,.591,1.33,.173,.732);
    }
    cross(lobby,m.stone,0,4.142,.317,4.874,1.181,.702);
    printSign(g,lobby,font,'海博大厦',[0,4.125,.678],3.04,.637,m.shade.material);
    cross(lobby,m.accent,-2.402,3.416,.546,.443,.264,.041);
    printSign(g,lobby,font,'101',[-2.402,3.428,.574],.321,.153,m.fascia.material);
    sheet(m.clear,lobby,.897,3.538,-2.191,2.191,.284,8,0,12,1);
    for (let j=-2; j<=2; j++) cross(lobby,m.trim,j*1.078,2.219,.361,.058,2.622,.137);
    for (const j of [-1,1]) cross(lobby,m.trim,j*.134,1.934,.49,.047,.996,.067);
    cross(lobby,m.glow,0,3.536,.568,3.71,.086,.067);

    // Low mechanical enclosure behind the blade screens, with the taller
    // lift overrun separate from the parapet and the exterior stair vents.
    band(m.fascia,haiboWall,top-.137,.931,.061);
    band(m.trim,haiboWall,top+.756,.106,.147);
    box(m.stone,w*.52,d*.465,top+1.519,10.827,13.064,3.15);
    box(m.fascia,w*.52,d*.465,top+3.131,11.072,13.207,.217);
    for (const x of [7.82,23.18]) plant(k,x,d*.47,top,3.463,8.536);
    for (const z of [6.091,21.279]) {
      box(m.grille,15.619,z,top+.773,4.352,1.664,1.622);
      box(m.fascia,15.619,z,top+1.606,4.519,1.852,.148);
    }
    windows.flush();
    steel.flush();
    return k.group();
  },
};
