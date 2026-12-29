import type { Mesh } from 'three';
import { block, length, localFace, panel, type Face } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Middle of three attached wings. The long west gable with a colonnade
// belongs to 865188851 and the big stair window on the east to 865188853.
// https://www.openstreetmap.org/way/865188852
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214318/439039
// https://www.gooood.cn/river-view-service-stations-east-bund-pudong-shanghai-china-atelier-z.htm
// https://360panorama.fehorizon.com/assets/resource/prod/e4d3acbes54/afejO0sauw2/42099867/imgs/mobile_l.jpg
// The river view and south panorama show a short red hip, two pairs of
// slim lights and offset stair landings. Estimate the inner court, services
// and floor heights. No tenant name or measured heights on the survey.
const way = 865188852;
const grade = -.063, rise = 3.391, eaves = 17.285;
const half = 6.943, end = 23.608, joint = 15.045;
const deck = 13.819, rear = (joint - end) / 2;
const pi = Math.PI;

export const bankAC10: ShanghaiSite = {
  key: 'bankAC10', ways: [way],
  build(lots, material) {
    const { g, outline, group, finish } = block('Houtan hipped south stair block', [-3293.925,8571.1], lots, material);
    const ring = outline(way);
    if (ring.length !== 4 || Math.abs(length(ring[1],ring[2])-14.303) > .09 ||
      Math.abs(length(ring[0],ring[1])-47.71) > .12) throw Error('Review Houtan middle wing');
    const angle = Math.atan2(ring[1][1]-ring[2][1],ring[1][0]-ring[2][0]);
    const lime = new Members(g, exteriorFinish(finish('lime wash',0xe4dfd3,.037,.819,.071),'dash'));
    const chalk = new Members(g, finish('chalk lintels',0xf5f1e4,.097,.643,.083));
    const roof = new Members(g, exteriorFinish(finish('iron oxide tile',0xa64636,.11,.744,.071),'tile'));
    const zinc = new Members(g, finish('zinc weathering',0x828e91,.478,.437,.045));
    const sash = new Members(g, finish('deep casement',0x243743,.368,.328,.009));
    const back = new Members(g, finish('room recess',0x334858,.124,.572,.036));
    const glass = new Members(g, regentGlass(finish('cool glazing',0x7fa7b7,.272,.201)));
    const blind = new Members(g, finish('linen blind',0xb7a88f,.039,.798,.33));
    const lamp = new Members(g, finish('incandescent',0xffd391,.094,.47,1.427));
    const box = (m: Members, x: number, y: number, z: number, w: number, h: number, d: number) =>
      g.box([w,h,d],[x,y,z],m.material);
    const bar = (m: Members,f: Face,x: number,y: number,z: number,w: number,h: number,d: number) =>
      panel(g,f,[w,h,d],[x,y,z],m.material);
    const south=localFace(0,end,0), north=localFace(0,-end,pi);
    const east=localFace(half,0,-pi/2), west=localFace(-half,0,pi/2);
    const rearWall=localFace(0,joint,pi);
    const sheet = (m: Members,f: Face,a: number,b: number,y: number,t: number,z=0) =>
      m.quad(f(a,t,z),f(a,y,z),f(b,y,z),f(b,t,z),a,t,b,y);
    const hands = [-1,1];

    // At all four corners the ground is -0.999 m. Extend the base beneath
    // it. Interrupt both skirting courses at the door jambs.
    const entry = 1.229, doorWidth = 2.118;
    box(zinc,0,(grade-.495)/2,0,2*half+.089,grade+.495,2*end+.109);
    function skirting(m: Members,y: number,h: number,d: number) {
      for (const side of [west,east]) bar(m,side,0,y,0,2*end,h,d);
      bar(m,north,0,y,0,2*half+d,h,d);
      for (const k of hands) {
        const edge=entry+k*doorWidth/2,corner=k*(half+d/2);
        bar(m,south,(edge+corner)/2,y,0,Math.abs(corner-edge),h,d);
      }
    }
    skirting(sash,.016,.163,.084);
    skirting(lime,.316,.45,.056);
    function light(f: Face,x: number,w: number,y: number,h: number,seed: number,door=false) {
      const a=x-w/2,b=x+w/2,t=y+h,d=door ? 1.013 : .67;
      const on=(seed*29+Math.floor(seed/4)*13)%19;
      // The front pane, variable blind and room back live at three depths.
      // All four masonry returns close the recess even at a grazing angle.
      lime.quad(f(a,t),f(a,y),f(a,y,-d),f(a,t,-d));
      lime.quad(f(b,t,-d),f(b,y,-d),f(b,y),f(b,t));
      if (!door) chalk.quad(f(a,y,-d),f(a,y),f(b,y),f(b,y,-d));
      zinc.quad(f(a,t),f(a,t,-d),f(b,t,-d),f(b,t));
      sheet(door || on<4 ? blind : back,f,a,b,y,t,-d);
      sheet(glass,f,a,b,y,t,-.176);
      for (const v of [a+.039,b-.039,x]) sash.strut(f(v,y,-.14),f(v,t,-.14),.082);
      for (const v of [y+.034,t-.036,t-.394]) sash.strut(f(a,v,-.142),f(b,v,-.142),.068);
      if (on<4 || door) {
        sheet(lamp,f,a+.093,b-.093,t-.308,t-.217,-d+.026);
        sheet(zinc,f,a+.068,b-.135,y+.059,y+.432,-d+.087);
      } else if (on<11) {
        const hem=t-h*(.269+on*.047);
        sheet(blind,f,a+.018,b-.018,hem,t,-.244);
        zinc.strut(f(a,hem,-.244),f(b,hem,-.244),.041);
      }
      if (door) {
        for (const k of hands) {
          const u=x+.154*k;
          zinc.chain([f(u,y+.723,-.158),f(u,y+.723,-.025),f(u,y+1.318,-.025),f(u,y+1.318,-.158)],.038,6);
        }
      } else bar(chalk,f,x,y-.044,.022,w+.176,.093,.196);
    }

    // Offset staircase lights climb half a level above the two paired
    // narrow bays. Their intermediate wall is unbroken at each slab.
    type Slot = [centre:number,width:number,sill:number,height:number,door?:boolean];
    function course(f: Face,left: number,right: number,lo: number,hi: number,openings: Slot[],seed: number) {
      let edge=left;
      for (const [x,w,y,h,door] of openings) {
        const a=x-w/2,b=x+w/2;
        sheet(lime,f,edge,a,lo,hi);
        if (y>lo) sheet(lime,f,a,b,lo,y);
        sheet(lime,f,a,b,y+h,hi);
        light(f,x,w,y,h,seed++,door);
        edge=b;
      }
      sheet(lime,f,edge,right,lo,hi);
    }
    for(let k=0;k<5;k++) {
      const lo=grade+k*rise,hi=k===4?eaves:lo+rise;
      const s=lo+1.039;
      const row: Slot[]=[[-5.127,1.237,s,1.508],[-2.094,1.239,s,1.508]];
      if (!k) row.push([entry,doorWidth,lo,2.736,true]);
      row.push([4.481,1.293,lo+1.859,1.278]);
      course(south,-half,half,lo,hi,row,7*k+2);
      bar(chalk,south,0,hi-.052,.039,2*half+.076,.104,.134);
      for (const dir of hands) {
        const f=dir===1?west:east;
        const a=dir===1?joint:-end,b=dir===1?end:-joint;
        course(f,a,b,lo,hi,[[dir*19.338,3.197,s+.049,1.482]],13*k+dir+3);
        bar(chalk,f,(a+b)/2,hi-.053,.028,b-a+.035,.106,.129);
      }
      if (k<4) {
        const cap=k===3?deck:hi;
        course(north,-half,half,lo,cap,[[-4.44,1.41,s,1.436],[0,2.48,s,1.436],[4.44,1.41,s,1.436]],41+3*k);
        for (const dir of hands) {
          const face=dir===1?west:east;
          const slots: Slot[]=[];
          for(let j=0;j<6;j++) {
            const x=dir*rear + (j-2.5)*6.249;
            slots.push([x,dir>0 ? 2.319 : 1.757,s+.112,1.411]);
          }
          course(face,dir===1?-end:-joint,dir===1?joint:end,lo,cap,slots,51+k*7+dir*4);
        }
      }
    }
    sheet(lime,rearWall,-half,half,deck-.023,eaves);
    // The canopy sits over the south doors, well within the service
    // forecourt. The two steps extend below the actual pavement level.
    for(let i=0;i<2;i++) {
      const top=grade-.006-.139*i;
      bar(zinc,south,entry,(top-.464)/2,.222+i*.433,3.148+.18*i,top+.464,.459);
    }
    bar(chalk,south,entry,2.889,.553,3.309,.212,1.269);
    bar(lamp,south,entry,2.782,.592,2.708,.052,.124);
    for(const x of [-.189,2.633]) sash.strut(south(x,2.942,1.071),south(x,3.222,-.016),.058);

    // Short four-pitch roof with a continuous ridge and independent
    // ceramic hip caps. The two long flanks meet on the east-west axis.
    const middle=(end+joint)/2, span=end-joint;
    box(chalk,0,eaves+.069,middle,2*half+.241,.216,span+.274);
    box(zinc,0,eaves+.194,middle,2*half+.272,.073,span+.316);
    const low=(s:number,k:number):Vec3=>[s*(half+.151),eaves+.219,middle+k*(span/2+.174)];
    const high=(s:number):Vec3=>[s*3.06,eaves+1.689,middle];
    roof.quad(low(-1,1),low(1,1),high(1),high(-1));
    roof.quad(low(1,-1),low(-1,-1),high(-1),high(1));
    for(const s of hands) {
      roof.triangle(low(s,s),low(s,-s),high(s));
      for(const k of hands)roof.strut(low(s,k),high(s),.129,6);
      for(let i=-9;i<=9;i++) {
        const u=i/10;
        roof.strut([u*(half+.151),eaves+.218,middle+s*(span/2+.174)],[u*3.06,eaves+1.683,middle],.044);
      }
    }
    roof.strut(high(-1),high(1),.167,8);

    // Flat service court between the adjacent roofs. The overhead view
    // shows a line of pale boxes and a narrow strip of exposed ducting.
    box(zinc,0,deck-.061,rear,half*2,.128,joint+end+.024);
    for(const s of hands) {
      box(lime,s*(half-.119),deck+.267,rear,.238,.582,joint+end);
      box(chalk,s*(half-.119),deck+.591,rear,.313,.082,joint+end);
    }
    box(lime,0,deck+.26,-end+.121,half*2,.586,.242);
    box(chalk,0,deck+.583,-end+.121,half*2+.041,.085,.322);
    box(back,-2.156,deck+.166,-4.538,.718,.349,31.21);
    box(zinc,-2.156,deck+.378,-4.538,.807,.091,31.294);
    for (let i=0;i<6;i++) {
      const z=-16.417+i*5.328,x=i%2===0 ? -3.742 : -.568;
      box(back,x,deck+.104,z,1.711,.229,2.621);
      box(chalk,x,deck+.593,z,1.483,.803,2.382);
      box(zinc,x,deck+1.028,z,1.594,.081,2.506);
      for(const dir of hands) {
        box(back,x,deck+.632,z+dir*1.193,1.287,.568,.055);
        for(let j=0;j<4;j++) box(zinc,x,deck+.428+j*.134,z+dir*1.224,1.301,.041,.068);
      }
      box(zinc,(x-2.156)/2,deck+.392,z,1.708,.223,.501);
    }
    for(const m of [lime,chalk,roof,zinc,sash,back,glass,blind,lamp])m.flush();
    const model=group();
    for(const mesh of model.children as Mesh[]) mesh.geometry.rotateY(-angle);
    return model;
  },
};
