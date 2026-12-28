import { bay, board, box, height as H, library, panel, pi, post, profile, salon, signs, top, width as W,
  type Paint, type Studio } from './space-shanghai-raffles-one-kit';
import type { Face } from './space-shanghai-block';

const end = 13.04;
const lobby = 8.55;
const liftDoor = -1.39;

// The old model used a glass-coloured solid quad. Only the new opening
// between two existing external mullion centrelines gets interior glazing.
function riverWall({m}: Studio) {
  box(m.nickel,W/2,.058,-.061,W+.093,.116,.157);
  box(m.ink,W/2,.126,-.075,W+.092,.024,.174);
  box(m.plaster,W/2,.149,-.118,W+.103,.037,.261);
  box(m.nickel,W/2,.855,-.026,W+.106,.063,.088);
  box(m.charcoal,W/2,.881,-.07,W+.104,.015,.022);
  box(m.nickel,W/2,3.043,-.049,W+.105,.12,.143);
  box(m.plaster,W/2,3.146,-.192,W+.132,.109,.445);
  box(m.charcoal,W/2,3.076,-.312,W+.115,.035,.035);
  for (let j=0; j<=21; j++) {
    box(m.charcoal,j*bay,1.55,-.018,.104,3.092,.082);
    box(m.nickel,j*bay,1.555,-.062,.067,2.932,.019);
    if (j===21) break;
    const x = (j+.5)*bay;
    panel(m.glass,x,1.546,-.034,bay-.093,2.949);
    // The translucent shades stop above standing eye level. Side-by-side
    // groups use the same drop, just as in the published reception views.
    const drop = j<4 ? .78 : j<8 ? .635 : j<11 ? .21 : j<15 ? .463 : j<18 ? .182 : .491;
    box(m.mist,x,3.112-drop/2,-.183,bay-.018,drop,.012);
    box(m.nickel,x,3.11-drop,-.183,bay-.024,.024,.026);
    if ([0,4,8,15].includes(j)) {
      const chain = j*bay+.091;
      for (const d of [-.19,-.226]) m.nickel.strut([chain,2.025,d],[chain,3.121,d],.006);
      m.nickel.strut([chain,2.025,-.19],[chain,2.025,-.226],.006);
    }
  }
}

function structure({m}: Studio) {
  const deck = (x0:number,x1:number,d0:number,d1:number) => {
    box(m.charcoal,(x0+x1)/2,-.103,-(d0+d1)/2,x1-x0,.204,d1-d0);
    box(m.porcelain,(x0+x1)/2,H+.074,-(d0+d1)/2,x1-x0,.148,d1-d0);
  };
  deck(-.059,W+.056,.01,end+.047);
  deck(-3.5,-.05,lobby-.039,end+.037);
  deck(-3.51,.72,end+.029,22.96);

  top(m.floor,0,library,-lobby,-.078,0);
  top(m.floor,library,salon,-5.38,-.078,0);
  top(m.stone,library,salon,-end,-5.38,0);
  top(m.floor,salon,board,-end,-.078,0);
  top(m.floor,board,W,-6.12,-.078,0);
  top(m.stone,board,W,-end,-6.12,0);
  top(m.travertine,-3.5,library,-end,-lobby,0);
  top(m.darkStone,-3.51,.72,-22.96,-end,0);
  for (const [l,r,d] of [[library,salon,5.38],[board,W,6.12]]) {
    box(m.bronze,(l+r)/2,.0005,-d,r-l,.003,.021);
  }
  for (const x of [library,salon,board]) box(m.bronze,x,.0003,-11.46,.026,.003,2.32);

  // The glass terminates in a 65 mm rebate. The core returns west past the
  // first window, giving access to a recessed bank, not a lift on the facade.
  box(m.plaster,-.027,1.61,-lobby/2,.154,3.24,lobby+.126);
  box(m.plaster,W+.02,1.602,-end/2,.14,3.212,end+.15);
  box(m.plaster,(W+.67)*.5,1.609,-end-.045,W-.67+.087,3.227,.176);
  box(m.travertine,-3.47,1.616,-15.729,.182,3.232,14.51);
  box(m.travertine,.65,1.599,-18.013,.176,3.237,10.024);
  box(m.travertine,-1.42,1.58,-22.89,4.208,3.224,.183);
  box(m.travertine,-1.72,1.59,-lobby+.03,3.58,3.211,.148);
  box(m.plaster,library,1.61,-5.253,.119,3.246,10.604);
  box(m.plaster,salon,1.612,-7.96,.124,3.247,5.16);
  box(m.plaster,board,1.607,-8.365,.126,3.249,4.49);
  for (const x of [library,salon,board]) {
    box(m.travertine,x,1.608,-12.755,.145,3.23,.647);
    const wall = profile(x,-11.461,pi/2);
    box(m.bronze,0,2.954,0,1.969,.498,.147,wall);
    box(m.walnut,0,2.974,0,1.871,.437,.159,wall);
    for (const s of signs) box(m.bronze,.944*s,1.348,0,.063,2.725,.185,wall);
    box(m.opal,0,2.701,0,1.819,.018,.025,wall);
  }
  for (const [x,d,depth] of [[.057,4.36,8.23],[W-.059,6.5,12.78],[library-.067,4.39,8.17],
    [library+.067,5.41,10.18],[salon+.074,7.93,5.07],[board-.084,8.37,4.44]]) {
    box(m.charcoal,x,.046,-d,.021,.091,depth);
  }
  // The drawn column line steps away from the projecting side wings.
  // Fitted casings are square in the published workroom photographs.
  for (const [x,d,w] of [[4.56,1.14,.641],[13.83,1.125,.658],[23.416,5.944,.77],[30.34,5.871,.723]]) {
    box(m.plaster,x,1.602,-d,w,3.24,w);
    box(m.nickel,x,.049,-d,w+.019,.097,w+.021);
    box(m.porcelain,x,3.178,-d,w+.051,.049,w+.05);
  }
}

function glassRun(m: Studio['m'], f: Face, length: number, door = -1) {
  const leaf = 1.19;
  function panels(left:number,right:number) {
    if (right-left<.001) return;
    const count = Math.max(1,Math.round((right-left)/1.274));
    const span = (right-left)/count;
    box(m.bronze,(left+right)/2,.037,0,right-left,.073,.067,f);
    for (let i=0; i<count; i++) {
      const u = left+i*span;
      panel(m.glass,u+span*.5,1.601,0,span-.021,3.096,f);
      if (i) box(m.bronze,u,1.605,0,.027,3.139,.052,f);
      // Small satin strips on both sides catch the edge in motion.
      for (const s of signs) box(m.mist,u+span/2,1.138,s*.013,span-.057,.031,.006,f);
    }
  }
  box(m.bronze,length/2,3.144,0,length,.12,.081,f);
  for (const x of [.024,length-.024]) box(m.bronze,x,1.594,0,.048,3.188,.088,f);
  if (door<0) return panels(.022,length-.022);
  const l = door-leaf/2, r = door+leaf/2;
  panels(.022,l); panels(r,length-.022);
  for (const x of [l,r]) box(m.bronze,x,1.588,0,.061,3.169,.09,f);
  panel(m.glass,door,2.87,0,leaf-.04,.531,f);
  box(m.bronze,door,2.604,0,leaf,.069,.096,f);
  // A sliding glass leaf parked alongside its fixed light, clear passage.
  box(m.charcoal,door+.55,2.534,-.056,2.322,.068,.107,f);
  const x = r+.622;
  panel(m.glass,x,1.275,-.086,1.167,2.474,f);
  for (const s of signs) {
    box(m.bronze,x+s*.584,1.286,-.086,.034,2.476,.051,f);
    for (const t of signs) box(m.nickel,x-.463,1.145+s*.259,-.084+t*.037,.018,.022,.082,f);
    box(m.nickel,x-.463,1.144,-.086+s*.076,.021,.533,.021,f);
  }
}

function partitions({m}: Studio) {
  glassRun(m,profile(.036,-lobby),library-.099,3.37);
  glassRun(m,profile(salon,-5.391,pi/2),5.35);
  glassRun(m,profile(board,-6.099,pi/2),6.036);
  glassRun(m,profile(board,-6.12),W-board-.039,1.705);
}

// The mineral tile grid, recessed luminaires and paired ventilation slots
// follow the tenant's reflected ceiling. One-sided inserts face the floor.
function soffit({m}: Studio) {
  function insert(p:Paint,x:number,z:number,w:number,d:number,y:number) {
    p.quad([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]);
  }
  function tiles(left:number,right:number,near:number,far:number,cols:number,rows:number) {
    const dx=(right-left)/cols, dz=(far-near)/rows;
    for (let i=1; i<cols; i++) {
      const x=left+i*dx;
      insert(m.taupe,x,-(far+near)/2,.009,far-near,3.198);
      for (let j=0; j<rows; j++) {
        const z=-near-(j+.5)*dz;
        if (i%3===1 && j%4!==3) {
          insert(m.nickel,x,z,.166,dz-.022,3.196);
          insert(m.opal,x,z,.129,dz-.053,3.193);
        } else if (i%3===2 && (i+j)%3===1) {
          for (const s of signs) insert(m.charcoal,x+s*.049,z,.021,dz*.83,3.194);
        } else if ((i+j*5)%6===0) {
          post(m.nickel,x,3.192,z,.05,.018,8);
          post(m.opal,x,3.179,z,.037,.01,8);
        }
      }
    }
    for (let i=1; i<rows; i++) insert(m.taupe,(left+right)*.5,-near-i*dz,right-left,.008,3.197);
  }
  tiles(.044,library-.082,.413,lobby-.05,5,7);
  tiles(salon+.078,board-.066,.413,12.98,10,11);
  tiles(board+.047,W-.064,.414,6.107,8,5);
  tiles(board+.08,W-.073,6.162,12.99,8,6);
  for (const i of [1,2,3,4]) insert(m.taupe,library+1.277*i,-2.894,.008,4.944,3.197);
  for (const i of [1,2,3]) {
    const z = -.4-i*1.244;
    insert(m.taupe,(library+salon)/2,z,salon-library-.149,.008,3.198);
    for (const x of [7.61,11.44]) for (const s of signs) insert(m.charcoal,x+s*.048,z,.021,.955,3.194);
  }
  for (let i=0; i<3; i++) for (const x of [7.874,11.173]) post(m.opal,x,3.194,-1.13-i*1.655,.056,.017,10);
}

function elevators(k: Studio) {
  const {m,digits}=k;
  const back = profile(liftDoor,-22.725);
  for (let j=-2; j<=2; j++) {
    box(m.bronze,.782*j,1.61,-.065,.016,3.22,.035,back);
  }
  box(m.nickel,0,.067,-.036,3.954,.133,.056,back);
  digits(back,'49',0,1.694,.013,1.022,.656,m.bronze);
  box(m.warm,0,3.061,0,3.758,.042,.04,back);
  for (const sign of signs) {
    const x = sign<0 ? -3.377 : .558;
    const frame = profile(x,-18.002,sign*pi/2);
    const cars = sign<0 ? [-3.145,0,3.145] : [-3.145,0];
    for (const s of cars) {
      box(m.bronze,s,1.254,.021,1.811,2.508,.106,frame);
      box(m.charcoal,s,1.212,.079,1.587,2.424,.036,frame);
      for (const t of signs) {
        box(m.nickel,s+t*.387,1.192,.106,.763,2.376,.035,frame);
        box(m.bronze,s+t*.847,1.212,.121,.028,2.424,.037,frame);
        box(m.plaster,s+t*.77,1.193,.127,.009,2.383,.009,frame);
      }
      box(m.ink,s,2.703,.015,.434,.133,.051,frame);
      const u = s<0 ? -.02 : .02;
      for (const d of signs) m.warm.strut(frame(s,2.693+u,.049),frame(s+d*.057,2.693-u,.049),.015);
      box(m.ink,s+1.201,1.168,.032,.156,.312,.051,frame);
      box(m.screen,s+1.201,1.19,.068,.129,.211,.023,frame);
      box(m.opal,s+1.201,1.12,.086,.089,.019,.011,frame);
      box(m.nickel,s,.005,.112,1.692,.01,.236,frame);
    }
    for (const s of [-4.556,-1.56,1.56,4.583]) box(m.bronze,s,1.611,.007,.016,3.228,.021,frame);
    box(m.bronze,0,3.098,.031,9.621,.168,.174,frame);
    box(m.warm,0,3.028,.129,9.545,.029,.034,frame);
  }
  for (let i=0; i<15; i++) {
    const x = liftDoor+(i-7)*.232;
    box(m.nickel,x,3.141,-17.903,.058,.111,9.682);
    box(m.opal,x,3.079,-17.903,.043,.019,9.633);
  }
  for (let i=0; i<6; i++) {
    const x = -2.82+i*1.573;
    box(m.nickel,x,3.175,-10.76,.072,.055,4.107);
    box(m.opal,x,3.139,-10.76,.052,.019,4.051);
  }
  for (let i=0; i<5; i++) box(m.bronze,1.327+i*1.115,1.598,-12.99,.018,3.186,.083);
  box(m.darkStone,3.49,.074,-12.917,5.78,.144,.103);
  box(m.bronze,-1.703,.063,-8.601,3.427,.13,.08);
  for (const t of signs) {
    const f = profile(liftDoor+t*1.76,-13.024,t*pi/2);
    box(m.nickel,0,1.599,-.109,.417,3.198,.089,f);
  }
}

export function shell(k: Studio) {
  structure(k); riverWall(k); partitions(k); soffit(k); elevators(k);
}
