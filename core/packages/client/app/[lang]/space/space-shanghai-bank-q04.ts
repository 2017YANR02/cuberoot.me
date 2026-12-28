import { between, block, length, localFace, planPoint, type Face, type Plan } from './space-shanghai-block';
import { axis, box, drum, pane, surface } from './space-shanghai-bund-cssc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// North bank of the Chuanyang mouth. The 2025 oblique photograph shows
// seven large bays, narrow punched lights, the open stair at the north end
// and an orange return stair at the south. No tenant or use is assumed.
// https://finance.sina.com.cn/roll/2025-11-03/doc-infwcqvf5443482.shtml
// https://www.openstreetmap.org/way/862247245
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214337/439044
// Earlier view from station 16, showing the lower inland roof:
// https://www.gooood.cn/river-view-service-stations-east-bund-pudong-shanghai-china-atelier-z.htm
// The survey supplies the axis, while the roof and the two ledges extend
// beyond it. Heights, rooms, stair sections and the inland side are estimates.
const way = 862247245;
const pair = [-1,1] as const;
const floor = .18, ledge = 4.42, gallery = 7.42, cornice = 15.18;

export const bankQ04: ShanghaiSite = {
  key: 'bankQ04', ways: [way],
  build(lots, material) {
    const { g, group, outline, finish } = block('Chuanyang mouth north quay hall', [-2961,9859], lots, material);
    g.group.position.y = -.44;
    const plan = outline(way);
    const north = plan.reduce((a,b) => a[0] < b[0] ? a : b);
    const south = plan.reduce((a,b) => a[1] > b[1] ? a : b);
    const opposite = plan.reduce((a,b) => a[0] > b[0] ? a : b);
    const [cx,cz] = between(north,opposite,.5);
    // x runs southeast towards the footbridge and z faces the Huangpu.
    const f = localFace(cx,cz,Math.atan2(south[1]-north[1],south[0]-north[0]));
    const half = length(north,south)/2, depth = length(south,opposite)/2;
    const quay = depth+5.87, land = -depth-2.21, high = depth-3.0;
    const service = land-4.07;
    const mid = (land+high)/2;

    const m = {
      white: new Members(g,exteriorFinish(finish('White render',0xeeeae0,.032,.68,.145),'dash')),
      dark: new Members(g,finish('Steel sash and shadow gaps',0x202b35,.39,.32,.038)),
      blue: new Members(g,finish('Slate blue end panels',0x425466,.25,.51,.061)),
      zinc: new Members(g,finish('Standing seam roof',0xb4c1c9,.39,.37,.106)),
      glass: new Members(g,architecturalGlass(finish('River facing glass',0x829da6,.24,.17,.002))),
      teal: new Members(g,finish('Recessed glazed wall',0x28535c,.29,.24,.091)),
      amber: new Members(g,finish('Warm light behind the sash',0xffce8b,.042,.35,1.08)),
      cool: new Members(g,finish('Daylight blinds',0xb8d0d6,.079,.43,.48)),
      orange: new Members(g,finish('Vermilion stair',0xeb602c,.19,.44,.244)),
      stone: new Members(g,exteriorFinish(finish('Landing and apron',0x948d83,.06,.76,.048),'court')),
    };

    // Stop inside the existing curved footway. The extra depth below
    // grade ties the river elevation and both stairs into the bank.
    const court: Plan = [
      [-35.5,22.45],[-35.5,6.25],[-31.7,4.58],[-31.7,service-1.62],
      [31.6,service-1.62],[31.6,8.8],[35.56,12.6],[35.56,26.72],
      [31.2,26.86],[-7.8,26.86],[-27.3,24.28],
    ];
    g.extrude({points:court.map(([x,z]) => planPoint(f,x,z))},-.85,.903,m.stone.material);
    box(m.blue,f,0,8.6,mid,2*half,17.73,high-land);
    box(m.dark,f,0,16.94,mid,2*half+.19,.86,high-land+.18);
    box(m.zinc,f,0,17.427,mid,2*half+.52,.19,high-land+.55);
    box(m.dark,f,0,.035,(quay+high)/2,2*half+.28,.29,quay-high+.55);

    // Two shallow roof pitches meet at a folded ridge. End sheets close
    // the gables, including the dark north end seen from the west bank.
    const ridge = 19.26, eave = 17.51;
    for (const s of pair) {
      const z = s>0 ? high+.4 : land-.4;
      const w = half+.36;
      const a = f(-s*w,eave,z), b = f(s*w,eave,z);
      m.zinc.quad(a,b,f(s*w,ridge,mid),f(-s*w,ridge,mid));
      m.blue.triangle(f(s*half,eave,z),f(s*half,eave,2*mid-z),f(s*half,ridge,mid));
      m.zinc.strut(a,b,.24,4,.3);
      for (let i=-24;i<=24;i++) {
        const x = i*half/24;
        m.zinc.strut(f(x,eave+.028,z),f(x,ridge+.028,mid),.066,4,.11);
      }
      const end = axis(f,s*half,mid,-s*Math.PI/2);
      for (let i=-9;i<=9;i++) {
        box(m.blue,end,i*(high-land)/19,8.52,.035,.094,15.74,.089);
      }
      box(m.dark,end,0,.422,.05,high-land,.665,.176);
      box(m.zinc,end,0,16.45,.175,high-land,.104,.246);
      for (const x of [-10.03,10.03]) {
        drum(m.zinc,end,x,.22,.43,16.72,.105,.105,6);
        for (let j=0;j<6;j++) box(m.dark,end,x,1.6+2.56*j,.17,.33,.076,.29);
      }
    }
    box(m.zinc,f,0,ridge+.06,mid,2*half+.86,.22,.64);
    const plant = axis(f,-21.45,-8.24);
    box(m.dark,plant,0,18.36,0,5.99,1.66,3.76);
    box(m.zinc,plant,0,19.73,0,5.72,1.26,3.48);
    box(m.white,plant,0,20.39,0,5.95,.134,3.66);
    for (const x of [-1.38,1.38]) {
      drum(m.dark,plant,x,0,20.44,20.61,1.01,1.03,12);
      for (let j=-3;j<=3;j++) {
        const u = Math.sqrt(1.01-(j*.27)**2);
        m.zinc.strut(plant(x-u,20.615,j*.27),plant(x+u,20.615,j*.27),.066);
      }
    }
    // The rear lean-to stays below the sheet-metal gable. A projected
    // edge and narrow fanlights keep the upper end wall uninterrupted.
    const rear = axis(f,0,service,Math.PI);
    box(m.white,rear,0,3.486,-2.07,2*half-.17,7.39,4.19);
    const roofEnd = half+.13;
    m.dark.quad(rear(-roofEnd,7.23,.32),rear(roofEnd,7.23,.32),
      rear(roofEnd,8.03,-4.16),rear(-roofEnd,8.03,-4.16));
    box(m.zinc,rear,0,7.183,.313,2*roofEnd,.153,.136);
    for (const s of pair) {
      const x = s*(half-.083);
      const a = rear(x,7.152,-4.1), b = rear(x,7.152,.038);
      m.blue.triangle(s<0 ? a : b,s<0 ? b : a,rear(x,7.994,-4.1));
    }
    for (let i=0;i<12;i++) {
      const x = (i-5.5)*4.69;
      box(m.dark,rear,x,6.21,.081,3.02,.89,.139);
      box(m.zinc,rear,x,6.21,.17,.088,.911,.082);
      pane(m.glass,rear,x-1.48,x+1.48,5.8,6.62,.165);
      m.blue.strut(rear(x,7.26,.285),rear(x,8.024,-3.95),.071);
    }
    for (const x of [-22.7,0,22.7]) {
      box(m.dark,rear,x,2.65,.07,6.48,5.45,.18);
      box(m.blue,rear,x,2.56,.19,6.18,5.04,.1);
      for (let j=0;j<10;j++) box(m.dark,rear,x,.44+.467*j,.25,6.09,.068,.075);
      box(m.zinc,rear,x,5.48,.81,7.04,.19,1.87);
    }

    // The lower curtain is set well behind the upper gallery. Two
    // recessed door pairs interrupt its long green strip at the centre.
    const front = axis(f,0,quay);
    const inner = -2.52;
    box(m.dark,front,0,2.19,-7.92,2*half-.2,4.36,2.33);
    box(m.white,front,0,ledge-.15,-3.974,2*half,.565,8.39);
    box(m.dark,front,0,ledge-.42,-1.1,2*half-.32,.127,2.51);
    box(m.teal,front,0,2.13,inner-.27,2*half-.47,3.95,.5);
    for (let i=0;i<32;i++) {
      const bay=(2*half-.8)/32, x = (i-15.5)*bay;
      const door = i>=14 && i<=17;
      const z=door ? inner+.32 : inner;
      box(m.dark,front,x-bay/2,2.16,z+.034,.113,3.98,.197);
      if (door) {
        box(m.dark,front,x,1.62,z-.104,bay-.025,2.89,.126);
        box(m.zinc,front,x,3.035,z+.072,bay-.012,.159,.161);
        const handle = x + (i%2 ? -.66 : .66);
        m.zinc.strut(front(handle,.93,z+.14),front(handle,2.14,z+.14),.06,6);
        for (const y of [1.04,2.03]) m.zinc.strut(front(handle,y,z),front(handle,y,z+.14),.051);
      } else if (i===5 || i===6 || i===12 || i===13 || i===23 || i===29) {
        pane(i<20 ? m.amber : m.cool,front,x-.76,x+.76,.67,i===13 ? 2.84 : 3.61,z-.012);
      }
      pane(m.glass,front,x-bay/2,x+bay/2,floor,4.066,z+.044);
      if (i%4===2) box(m.amber,front,x,3.917,-1.52,1.13,.054,.29);
    }
    for (const s of pair) {
      box(m.white,front,s*(half-.52),2.08,-4.42,.93,4.29,8.65);
      box(m.white,front,s*15.82,2.1,-1.77,.62,4.058,1.3);
    }
    box(m.dark,front,0,3.24,-1.5,8.57,.144,2.72);
    box(m.zinc,front,0,3.32,-1.53,8.72,.09,2.76);
    box(m.stone,front,0,.087,-.083,8.89,.24,5.46);
    for (let i=0;i<2;i++) {
      box(m.stone,front,0,.068-i*.048,2.86+i*.35,9.17+i*.27,.17,.35);
    }

    const start = -half+14.28, stop = half-.64, span = (stop-start)/7;
    const centre = (start+stop)/2;
    box(m.blue,front,0,9.87,-7.59,2*half-.02,10.72,2.78);
    box(m.white,front,0,5.11,-3.87,2*half-.03,.959,7.79);
    box(m.white,front,0,7.037,-3.795,2*half,.767,7.95);
    box(m.dark,front,centre,6.121,-.69,stop-start,1.186,.192);
    box(m.white,front,0,14.216,-3.845,2*half,1.916,8.13);
    box(m.zinc,front,0,cornice,-3.83,2*half+.29,.114,8.26);
    for (let i=0;i<7;i++) {
      const x = start+span*(i+.5), h=span/2-.347;
      const cell = axis(front,x,0);
      pane(m.glass,cell,-h,h,5.56,6.691,-.2);
      for (let j=-1;j<=1;j++) box(m.zinc,cell,j*span/4,6.13,-.152,.081,1.156,.123);
      box(m.white,cell,-span/2,6.123,-.46,.43,1.13,1.18);
      // A deep light shelf and individually screened rooms preserve a
      // readable white grid and dark reveals even from 800 metres away.
      const lining = [m.blue,m.dark,m.cool,m.teal,m.blue,m.dark,m.cool][i];
      pane(lining,cell,-h-.1,h+.1,gallery,13.32,-5.8);
      surface(m.blue,cell,-h-.06,h+.06,-5.9,-.19,gallery+.03);
      box(m.dark,cell,0,13.189,-3.1,span-.49,.11,5.69);
      box(i===1 || i===5 ? m.cool : m.amber,cell,0,13.081,-2.64,span-1.3,.133,.53);
      for (const side of pair) {
        box(m.blue,cell,side*(h+.063),10.34,-3.13,.158,5.96,5.84);
        box(m.dark,cell,side*(h-.038),10.35,-.424,.154,5.93,.22);
      }
      const pitch = h*.4;
      for (let j=0;j<5;j++) {
        const u = (j-2)*pitch;
        const blind = (i*7+j*3)%13;
        if (blind<6) {
          pane(blind<2 ? m.cool : m.zinc,cell,u-pitch*.485,u+pitch*.485,
            12.57-blind*.314,13.16,-.913);
        }
        // Screens are close enough to the windows to stay visible
        // between the deep fins from upriver on the opposite bank.
        if ((j===2 || j===3) && (i===0 || i===3 || i===4)) {
          const z = i===3 ? -1.46 : i===0 ? -2.48 : -1.89;
          const top = (i===4 && j===2) ? 11.04 : i===0 ? 12.74 : 12.26;
          pane(m.amber,cell,u-pitch*.5,u+pitch*.5,8.33,top,z);
          if (j===2) box(m.dark,cell,pitch/2,9.59,z+.07,2*pitch,.083,.076);
        }
        if ((i===2 && j>1) || (i===6 && j===3)) {
          pane(m.cool,cell,u-pitch*.493,u+pitch*.493,9.76,12.34,-1.34);
        }
        if (j) box(m.dark,cell,u-pitch/2,10.35,-.416,.078,5.91,.224);
        pane(m.glass,cell,u-pitch/2,u+pitch/2,gallery+.05,13.231,-.407);
      }
      for (const y of [7.58,9.12,12.14,13.17]) {
        box(m.dark,cell,0,y,-.357,span-.68,.104,.236);
        box(m.zinc,cell,0,y+.015,-.226,span-.7,.039,.048);
      }
      // The rail is independent from the curtain and follows its own
      // line just outside the sill.
      for (const y of [7.79,8.45]) {
        m.zinc.strut(cell(-h,y,-.013),cell(h,y,-.013),.063);
      }
      for (let j=-2;j<=2;j++) {
        m.zinc.strut(cell(j*pitch,gallery,-.013),cell(j*pitch,8.48,-.013),.042);
      }
    }
    for (let i=0;i<=7;i++) {
      box(m.white,front,start+i*span,10.341,-.447,.692,5.94,1.31);
    }
    // The solid northern pier has three ranks of punched windows, unlike
    // the tall glazing of the seven bays.
    const wing = axis(front,-half+7.062,0);
    box(m.white,wing,0,9.213,-1.239,14.16,8.55,2.38);
    for (let i=0;i<4;i++) {
      const x = (i-1.5)*3.385;
      for (const [row,y] of [6.1,9.71,12.44].entries()) {
        const lit = (row+i*3)%5===1;
        box(m.dark,wing,x,y,-.038,2.063,1.052,.105);
        pane(lit ? m.amber : m.blue,wing,x-.927,x+.927,y-.443,y+.443,.022);
        pane(m.glass,wing,x-.928,x+.928,y-.444,y+.444,.112);
        box(m.white,wing,x,y-.556,.135,2.29,.137,.318);
        box(m.zinc,wing,x,y,.138,.071,.945,.078);
      }
    }
    // Clerestory set behind the parapet, traced between the two open
    // ends of the lower white roof in plan.
    const top = axis(front,0,-3.69);
    box(m.blue,top,0,16.32,-2.923,51.8,2.25,5.83);
    box(m.white,top,0,15.5,-.09,51.98,.52,.355);
    box(m.white,top,0,17.04,-.13,51.96,.66,.416);
    box(m.white,top,0,17.46,-2.52,52.42,.256,5.69);
    for (let i=0;i<15;i++) {
      const x = (i-7)*3.455;
      box(m.white,top,x-1.38,16.25,.033,.756,1.026,.149);
      pane(i%6===2?m.cool:m.dark,top,x-1,x+1.68,15.74,16.737,.012);
      pane(m.glass,top,x-1,x+1.68,15.74,16.737,.058);
      box(m.zinc,top,x+.34,16.22,.084,.069,1.04,.116);
    }
    for (const s of pair) {
      const end = axis(front,s*(half-.265),-3.96,-s*Math.PI/2);
      box(m.white,end,0,9.87,.014,8.01,10.6,.489);
      for (const y of [6.12,9.71,12.44]) {
        box(m.dark,end,-1.81,y,.276,1.81,.978,.108);
        if (s<0 && y!==9.71) {
          pane(m.amber,end,-2.648,-.97,y-.421,y+.421,.333);
          pane(m.glass,end,-2.648,-.97,y-.421,y+.421,.366);
        }
        box(m.zinc,end,-1.81,y,.345,.064,.948,.073);
      }
    }

    // Each flight has independent steel stringers under the treads.
    // The north stair is open. Solid orange cheek plates distinguish
    // the two broader riverside flights in the aerial view.
    function flight(t: Face, run: number, rise: number, count: number, width: number, solid: boolean) {
      const steel = solid ? m.orange : m.zinc;
      const dx = run/count, dy = rise/count;
      for (let i=0;i<count;i++) {
        const x = (i+.5)*dx, y = (i+1)*dy;
        box(steel,t,x,y-.038,0,dx+.011,.076,width);
        if (solid) box(m.orange,t,x-dx/2,y-dy/2,0,.045,dy+.01,width-.043);
      }
      for (const s of pair) {
        const d = s*(width/2-.054);
        m.dark.strut(t(0,-.092,d),t(run,rise-.092,d),.116,4,.237);
        if (solid) {
          steel.strut(t(0,.34,d),t(run,rise+.34,d),.16,4,1.09);
        } else {
          m.zinc.strut(t(0,.535,d),t(run,rise+.535,d),.051);
        }
        const posts = solid ? 6 : 4;
        for (let i=0;i<=posts;i++) {
          const x=run*i/posts, y=rise*i/posts;
          steel.strut(t(x,y-.027,d),t(x,y+1.038,d),.073);
        }
        m.white.strut(t(0,1.035,d),t(run,rise+1.035,d),.083);
      }
    }

    const escape = axis(f,-half,8.44,Math.PI/2);
    const step = (cornice-floor)/4;
    for (let level=0;level<4;level++) {
      const h = floor+level*step;
      flight(axis(escape,2.16,.991,0,h),4.07,step/2,11,1.63,false);
      flight(axis(escape,6.23,2.833,Math.PI,h+step/2),4.07,step/2,11,1.63,false);
      box(m.dark,escape,7.138,h+step/2-.126,1.909,1.889,.246,3.824);
      box(m.white,escape,1.103,h+step-.136,1.913,2.192,.268,3.853);
      box(m.dark,escape,1.07,h+1.093,.344,1.62,2.24,.141);
      box(m.zinc,escape,1.07,h+1.1,.429,1.38,2.108,.052);
      box(m.amber,escape,1.07,h+2.364,.379,1.06,.136,.173);
      pane(level===1 ? m.cool : m.amber,escape,.569,1.571,h+.982,h+1.997,.473);
      box(m.dark,escape,1.07,h+1.483,.481,.063,1.025,.092);
      for (const y of [.56,1.02]) {
        m.zinc.strut(escape(8.02,h+step/2+y,.086),escape(8.02,h+step/2+y,3.78),.074);
        m.zinc.strut(escape(.14,h+step+y,.14),escape(.14,h+step+y,3.78),.074);
        m.zinc.strut(escape(.14,h+step+y,3.78),escape(2.16,h+step+y,3.78),.074);
        m.zinc.strut(escape(6.23,h+step/2+y,3.78),escape(8.02,h+step/2+y,3.78),.074);
      }
      for (let i=1;i<6;i++) {
        const z=.14+.604*i;
        m.zinc.strut(escape(.14,h+step,z),escape(.14,h+step+1.02,z),.054);
        m.zinc.strut(escape(8.02,h+step/2,z),escape(8.02,h+step/2+1.02,z),.054);
      }
    }
    for (const x of [.14,2.11,6.26,8.02]) {
      for (const z of [.14,3.78]) box(m.dark,escape,x,8.098,z,.164,16.29,.164);
    }
    const orangeRise = (gallery-floor)/2;
    box(m.orange,front,24.18,gallery-.25,1.68,3.65,.493,4.23);
    box(m.orange,front,33.62,floor+orangeRise-.23,5.27,3.2,.482,6.63);
    flight(axis(front,26.06,6.99,0,floor),6.07,orangeRise,21,2.94,true);
    flight(axis(front,32.13,3.59,Math.PI,floor+orangeRise),6.07,orangeRise,21,2.94,true);
    for (const x of [23.04,25.67,32.58,34.73]) {
      const low = x>30;
      const y = low ? floor+orangeRise : gallery;
      for (const d of low ? [2.54,8.11] : [.64,3.43]) {
        box(m.dark,front,x,y/2-.137,d,.23,y-.19,.23);
      }
    }
    box(m.orange,front,33.62,2.23,8.48,3.34,4.42,.223);
    box(m.orange,front,35.133,2.25,5.211,.201,4.49,6.66);
    box(m.orange,front,22.493,gallery+.43,1.986,.184,1.11,4.382);
    box(m.orange,front,24.19,gallery+.43,4.997,3.53,1.11,.161);
    box(m.orange,front,24.18,gallery-.25,4.349,3.65,.492,1.22);
    box(m.orange,front,28.26,.109,7.03,8.27,.145,3.25);
    for (const d of [.64,3.43]) {
      for (const side of pair) {
        m.dark.strut(front(24.355+side*1.294,.37,d),front(24.355-side*1.294,6.89,d),.133);
      }
    }
    for (const x of [32.11,33.54,35.04]) {
      m.orange.strut(front(x,orangeRise+floor,8.42),front(x,orangeRise+floor+1.07,8.42),.085);
    }
    box(m.white,front,33.59,orangeRise+floor+1.083,8.423,3.103,.08,.095);
    box(m.orange,front,33.63,orangeRise+floor+.476,2.11,3.055,1.06,.156);
    box(m.orange,front,35.133,orangeRise+floor+.475,5.211,.201,1.05,6.66);
    box(m.dark,front,24.135,8.676,-.263,2.83,2.56,.133);
    box(m.white,front,24.11,10.141,1.193,4.09,.23,3.38);
    box(m.amber,front,24.11,10.019,1.843,2.86,.075,.164);
    for (const s of pair) {
      box(m.zinc,front,24.135+s*1.42,8.719,-.125,.116,2.66,.27);
      m.zinc.strut(front(24.135+s*1.55,10.225,2.63),front(24.135+s*1.55,11.09,-.31),.081);
      m.white.strut(front(24.135+s*.157,8.24,-.067),front(24.135+s*.157,9.02,-.067),.067);
    }

    for (const batch of Object.values(m)) batch.flush();
    return group();
  },
};
