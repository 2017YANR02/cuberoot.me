import { heritageFinish } from './space-bund-heritage-finish';
import { block, front, length, panel, planPoint, wordmark, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Hailun Road 75, one 54 m residential way. The listing confirms 18 storeys:
// https://sh.5i5j.com/ershoufang/149760/
// https://mfang.58.com/sh/xinfang/xq100053091/huxingtu/ photo 1 shows the
// paired, chamfered balcony stacks, small central windows and exposed condensers.
// https://m.haofangdp.com/SecondhouseCommunityDetail?hid=71169315 shows the
// jambs, canopy and apartment layouts. Side bays and roof services are inferred.
const way = 610923103;

export const bankL03: ShanghaiSite = {
  key: 'bankL03', ways: [way],
  build(lots, material, font) {
    const { g, group, outline, finish } = block('Hailun Mansion', [-750,-471], lots, material);
    const plan = outline(way);
    const faces = plan.map((p,i) => front(p,plan[(i+1)%plan.length]));
    const span = (i:number) => length(plan[i],plan[(i+1)%plan.length]);
    const street = faces[0], south = faces[6];
    const render = heritageFinish(finish('weathered plaster',0xdcd1c0,.015,.82,.014),'trim');
    const tile = heritageFinish(finish('rose tile',0xb79984,.02,.71,.019),'brick');
    const ivory = heritageFinish(finish('balcony nosings',0xeee2cc,.06,.69,.024),'granite');
    const granite = heritageFinish(finish('portal stone',0x723f39,.16,.39,.03),'granite');
    const bronze = finish('dark frames',0x433e3b,.29,.48);
    const metal = finish('enamel and rails',0xb6b6ab,.32,.5,.023);
    const glow = finish('porch lamp',0xffdfa7,.08,.42,1.26);
    const dark = new Members(g,heritageFinish(finish('unlit homes',0x424f59,.25,.26,.029),'window'));
    const amber = new Members(g,heritageFinish(finish('lit homes',0x927963,.19,.32,.63),'window'));
    const cool = new Members(g,finish('cool rooms',0x93a8b6,.24,.3,.45));
    const iron = new Members(g,bronze), alloy = new Members(g,metal);

    // Keep both recessed courts and the unequal depths of the two roadside wings.
    // The three low levels carry the weight of fifteen tiers of enclosed balconies.
    const pitch = 2.9, level = (k:number) => .74+pitch*k;
    const deck = 52.83, firstBay = 3;
    g.extrude({points:plan},-.43,.956,tile);
    g.extrude({points:plan},.51,deck-.51,render);
    g.extrude({points:plan},deck-.03,.106,metal);
    faces.forEach((f,i) => {
      panel(g,f,[span(i),.56,.258],[0,53.13,-.099],ivory);
      panel(g,f,[span(i),.106,.351],[0,53.414,-.113],bronze);
    });
    // Low lift housing and parallel vents sit inside the connecting neck.
    panel(g,street,[9.46,.944,6.1],[0,53.342,-10.48],tile);
    panel(g,street,[9.82,.182,6.51],[0,53.867,-10.48],ivory);
    for (const x of [-2.12,2.12]) {
      panel(g,street,[3.35,.41,.187],[x,53.427,-7.43],bronze);
      for (const y of [53.34,53.51]) panel(g,street,[3.39,.055,.24],[x,y,-7.425],metal);
    }
    for (const x of [-10.36,10.36]) {
      panel(g,south,[3.48,.682,2.069],[x,53.218,-6.12],metal);
      panel(g,south,[3.634,.121,2.223],[x,53.578,-6.12],ivory);
      panel(g,south,[3.118,.394,.123],[x,53.221,-5.115],bronze);
      for (const y of [53.123,53.283]) panel(g,south,[3.173,.048,.185],[x,y,-5.114],metal);
      panel(g,south,[2.936,.192,.46],[x*.709,52.984,-6.26],metal);
    }

    // Keep adjacent pieces of one room on the same light circuit.
    function home(k:number, bay:number) {
      const n = (73*k+37*bay+13*k*bay+3*k*k)%47;
      return n<12 ? amber : n<18 ? cool : dark;
    }
    function sheet(m:Members, f:Face, l:number, r:number, b:number, t:number, d:number) {
      const a=f(l,b,d), p=f(r,b,d), q=f(r,t,d), s=f(l,t,d);
      m.triangle(a,p,q,0,0,1,0,1,1);
      m.triangle(a,q,s,0,0,1,1,0,1);
    }
    function windowBay(f:Face, x:number, y:number, w:number, h:number, m:Members) {
      const a=x-w/2, b=x+w/2, l=a-.078, r=b+.078, low=y-.08, high=y+h+.079;
      const frame=.091, glass=.095;
      // Three deep returns behind each frame meet the wall and the sill.
      sheet(iron,f,l,r,low,high,frame);
      iron.quad(f(l,low,-.012),f(l,low,frame),f(l,high,frame),f(l,high,-.012));
      iron.quad(f(r,low,frame),f(r,low,-.012),f(r,high,-.012),f(r,high,frame));
      iron.quad(f(l,high,-.012),f(l,high,frame),f(r,high,frame),f(r,high,-.012));
      if (w>=1.64) {
        sheet(m,f,a,x-.032,y,y+h,glass);
        sheet(m,f,x+.032,b,y,y+h,glass);
      } else sheet(m,f,a,b,y,y+h,glass);
      // Cantilever the sill into the opening. This line remains visible obliquely.
      alloy.quad(f(a-.12,y-.074,-.01),f(a-.12,y-.074,.225),f(b+.12,y-.074,.225),f(b+.12,y-.074,-.01));
      sheet(alloy,f,a-.12,b+.12,y-.162,y-.074,.225);
      alloy.quad(f(a-.12,y-.162,.225),f(a-.12,y-.162,-.01),f(b+.12,y-.162,-.01),f(b+.12,y-.162,.225));
    }
    function condenser(f:Face, x:number, y:number) {
      panel(g,f,[.844,.572,.396],[x,y,.186],metal);
      const hub=f(x-.111,y,.389);
      const rim=(i:number)=>f(x-.111+.208*Math.cos(i*Math.PI/4),y+.208*Math.sin(i*Math.PI/4),.389);
      for (let i=0;i<8;i++) iron.triangle(hub,rim(i),rim(i+1));
    }
    function dryingRack(f:Face, x:number, y:number) {
      for (const s of [-1,1]) {
        const a=x+s*1.066;
        alloy.strut(f(a,y,-.019),f(a,y,.792),.045);
        alloy.strut(f(a,y-.42,-.011),f(a,y,.724),.038);
      }
      for (const d of [.44,.752]) alloy.strut(f(x-1.267,y,d),f(x+1.267,y,d),.047);
    }

    // Build a folded vertical shell behind the parapet bands. The projecting
    // centre pane and both splays are separate surfaces, not a flat window strip.
    function balcony(f:Face, x:number, width:number, depth:number, circuit:number) {
      const edge=width/2;
      const path = (lip:number) => [
        [-edge-lip,-.039],[-edge-lip,.55*depth+lip],[-width*.335,.55*depth+lip],
        [-width*.227,depth+lip],[width*.227,depth+lip],[width*.335,.55*depth+lip],
        [edge+lip,.55*depth+lip],[edge+lip,-.039],
      ].map(([u,d])=>planPoint(f,x+u,d));
      const skin = path(0), band = path(.108);
      const panes = skin.slice(1,6).map((p,i) => {
        const q = skin[i+2];
        return { glass:front(q,p), half:length(p,q)/2-.044 };
      });
      const start = level(firstBay)-.1;
      g.extrude({points:skin},start,deck-start,bronze);
      for (const [u,v] of skin.slice(1,7)) alloy.strut([u,start,v],[u,deck,v],.088);
      for (let k=firstBay; k<18; k++) {
        const y = level(k);
        g.extrude({points:band},y-.211,1.197,ivory);
        const m = home(k,circuit);
        panes.forEach(({glass,half},j) => {
          const room = j===0 && k%4===1 ? dark : m;
          if (j===2) {
            for (let i=0; i<3; i++) {
              const a=half*(2*i/3-1);
              sheet(room,glass,a+.029,a+2*half/3-.029,y+1.058,y+2.598,.011);
            }
            iron.strut(glass(-half,y+2.272,.018),glass(half,y+2.272,.018),.063);
          } else sheet(room,glass,-half,half,y+1.058,y+2.598,.011);
        });
      }
      g.extrude({points:band},deck-.143,.519,ivory);
    }

    // Two broad banks face south-west. The triangular returns stop above
    // the older service windows. The smaller bays catch the river-side view.
    for (const s of [-1,1]) {
      const side = s===1 ? 5 : 7, f = faces[side];
      const homeId = s===1 ? 7 : 3;
      balcony(south,s*6.25,7.61,1.49,homeId);
      balcony(f,-s*2.647,5.26,1.03,homeId+1);
      alloy.strut(south(s*1.42,.11,.043),south(s*1.42,52.93,.043),.156,6);
      for (let k=0; k<18; k++) {
        const y=level(k);
        const room=home(k,homeId);
        windowBay(south,s*12.81,y+.846,2.98,1.637,home(k,homeId+2));
        if (k===1 && s===1) {
          const rim=(j:number)=>south(.735+.41*Math.cos(j*Math.PI/8),y+1.584+.41*Math.sin(j*Math.PI/8),.009);
          for (let j=0;j<16;j++) iron.triangle(south(.735,y+1.584,.009),rim(j),rim(j+1));
          alloy.strut(south(.735,y+1.159,.012),south(.735,y+2.009,.012),.063);
        } else windowBay(south,s*.739,y+1.043,.895,1.084,k%5===0 ? room : dark);
        if (k<firstBay) {
          windowBay(south,s*5.338,y+.924,1.673,1.52,dark);
          windowBay(south,s*8.364,y+.924,2.186,1.52,room);
          windowBay(f,-s*2.64,y+.82,2.258,1.646,dark);
        }
        windowBay(f,s*3.845,y+.879,2.18,1.526,home(k,homeId+3));
        if ((3*k+side)%5) condenser(south,s*10.814,y+.58);
        if (k>1 && (k+side)%3) condenser(f,s*1.53,y+.775);
        if ((k+side)%4===1) dryingRack(south,s*12.81,y+.437);
      }
      // Narrow vertical rails and service boxes flank the enclosed bays.
      for (const d of [10.29,14.934]) {
        panel(g,south,[.18,43.64,.34],[s*d,31.23,.116],ivory);
      }
      panel(g,f,[.42,49.342,.256],[s*6.173,28.301,.082],tile);
    }

    // The opposite elevations have punched windows instead of the paired
    // projecting balconies. The stair core has shorter, cool half-landings.
    for (let k=0; k<18; k++) {
      const y = level(k);
      const rise = k===1 ? .501 : 0; // Leave clear headroom above the canopy.
      if (k) windowBay(street,0,y+.78+rise,2.03,1.659-rise,k%3===0 ? cool : dark);
      for (const s of [-1,1]) {
        for (const [j,x] of [3.66,7.644,11.86,16.155].entries()) {
          const w = j===1 ? 1.372 : j===3 ? 2.605 : 2.124;
          const offset = j===0 ? rise : 0;
          windowBay(street,s*x,y+.846+offset,w,1.613-offset,home(k,j*3+(s<0 ? 16 : 18)));
        }
        if (k>0 && (k+2*s)%3!==0) condenser(street,s*5.751,y+(k===1 ? 2.19 : .764));
        if (k>2 && (k+s)%3!==0) condenser(street,s*13.836,y+.626);
      }
      for (const i of [1,11]) {
        const f=faces[i];
        windowBay(f,-1.762,y+.847,1.485,1.594,home(k,21+i));
        windowBay(f,1.059,y+.844,1.835,1.608,home(k,20+i));
        if ((k+i)%3) condenser(f,2.691,y+.806);
      }
      for (const i of [2,4,8,10]) {
        for (const s of [-1,1]) windowBay(faces[i],s*span(i)*.253,y+.899,1.708,1.49,home(k,23+i+s));
      }
    }
    for (const s of [-1,1]) {
      for (const d of [6.513,14.412]) {
        panel(g,street,[.219,52.49,.35],[d*s,26.302,.137],ivory);
      }
      alloy.chain([street(s*6.77,-.053,.07),street(s*6.77,3.36,.07),
        street(s*5.047,5.312,.105),street(s*5.047,52.926,.105)],.204,6);
    }

    // The recessed door is framed in polished red stone below a broad
    // square canopy. Match the address plate, lamp and raised landing.
    const landing=.552;
    panel(g,street,[3.51,3.29,.206],[0,2.159,.093],granite);
    panel(g,street,[2.132,2.635,.103],[0,1.868,.163],bronze);
    for (const s of [-1,1]) {
      sheet(dark,street,Math.min(s*.028,s*.956),Math.max(s*.028,s*.956),landing+.039,2.933,.224);
      panel(g,street,[.054,.694,.097],[s*.117,1.661,.251],metal);
      for (let i=-4; i<=4; i++) {
        const x=s*3.66+i*.249;
        alloy.strut(street(x,1.536,.118),street(x,3.258,.118),.061);
      }
      for (const y of [1.948,2.828]) alloy.strut(street(s*3.66-1.028,y,.137),street(s*3.66+1.028,y,.137),.036);
    }
    panel(g,street,[5.733,.411,2.188],[0,4.47,1.012],ivory);
    panel(g,street,[.68,.103,.41],[0,4.234,1.029],glow);
    panel(g,street,[.707,.426,.073],[0,4.016,.03],bronze);
    wordmark(g,street,font,'75',[0,4.012,.061],.37,.237,ivory,{weight:0,depth:.023,curveSegments:1});
    panel(g,street,[4.769,.96,1.604],[0,landing-.48,.794],tile);
    for (let i=0; i<5; i++) {
      const h=(5-i)*.15;
      panel(g,street,[4.43,h+.055,.358],[0,h/2-.403,1.761+i*.346],metal);
    }
    for (const x of [-2.116,2.116]) {
      for (const d of [.69,1.548,2.419,3.124]) {
        const y=landing-Math.max(0,d-1.548)*.472;
        alloy.strut(street(x,y-.094,d),street(x,y+.91,d),.078,6);
      }
      for (const h of [.466,.91]) alloy.chain([street(x,landing+h,.69),street(x,landing+h,1.548),
        street(x,landing+h-.744,3.124)],.066,6);
    }
    for (const m of [dark,amber,cool,iron,alloy]) m.flush();
    return group();
  },
};
