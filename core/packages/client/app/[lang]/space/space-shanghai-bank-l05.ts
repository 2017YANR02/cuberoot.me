import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { between, block, localFace, onFace, panel, ribbon, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Guohua's community hall on Tongzhou Road. The 12 m OSM default is not
// a survey height. Use the dimensioned site plan and the architects'
// longitudinal section, not the heights of either neighbouring tower.
// https://www.shhk.gov.cn/xwzx/002002/20230516/b0550c1d-d39a-4cc1-aecf-38578e99b5d9.html
// https://www.thepaper.cn/newsDetail_forward_29833325
// https://www.shhk.gov.cn/slh/038001/20260209/7da8e868-5437-4cce-992b-268d6c47063b.html
export const bankL05: ShanghaiSite = {
  key: 'bankL05', ways: [1330539159],
  build(lots, material) {
    const { g, outline, finish, group } = block('Guohua community hall', [-507.4,-399.575], lots, material);
    const p = outline(1330539159);
    const [x0,z0] = between(between(p[0],p[1],.5),between(p[2],p[3],.5),.5);
    // Local +X points to Tongzhou Road, -Z towards Zhoujiazui Road.
    const plan = localFace(x0,z0,Math.atan2(p[2][1]-p[1][1],p[2][0]-p[1][0]));
    const side = (sign: number, offset: number): Face => (x,y,d=0) => plan(sign*(offset+d),y,-sign*x);
    const end = (sign: number, offset: number): Face => (x,y,d=0) => plan(sign*x,y,sign*(offset+d));
    const both = [-1,1];

    const paving = heritageFinish(finish('light granite',0xa5a49e,.04,.77,.07),'paving');
    const zinc = finish('folded zinc',0xd1d2cb,.33,.42,.104);
    const white = finish('ceramic blades',0xe3e4dd,.195,.55,.283);
    const screen = finish('opal screen',0xb6c3c7,.084,.49,.446);
    const dark = finish('roof cells',0x213342,.33,.31,.009);
    const silver = finish('anodised framing',0x9caab0,.58,.32,.12);
    const copper = finish('burnished portal',0xb56a48,.39,.54,.179);
    const glass = heritageFinish(finish('shadow glazing',0x375367,.223,.254,.066),'window');
    const light = heritageFinish(finish('gallery glazing',0x877d69,.158,.3,.974),'display');
    const led = finish('soffit lights',0xffe9c6,.048,.34,1.63);
    type Mat = THREE.Material;
    const box = (f: Face, u: number, y: number, d: number, w: number, h: number, t: number, m: Mat) =>
      panel(g,f,[w,h,t],[u,y,d],m);
    const pane = (f: Face, u: number, y: number, d: number, w: number, h: number, m: Mat) =>
      onFace(g,f,new THREE.PlaneGeometry(w,h).translate(u,y,d),m);

    // The published 38.70 x 84.00 m envelope fits inside the mapped
    // apron. The cultural centre steps in at both ends below the 3F hall.
    const a = 19.35, b = 42, bay = 8.4, eaves = 21.85, ridge = 25.5;
    const step = .105, first = 6, court = 10.75, soffit = 9.79;
    const inset = 17.134, depth = 31.19, shift = -1.66;
    g.extrude({points:p},-.36,step+.36,paving);
    box(plan,0,4.84,shift,2*inset,9.938,2*depth,dark);
    box(plan,0,10.236,0,2*a-.158,court-9.72,2*b-.158,zinc);
    box(plan,0,soffit-.048,0,2*a+.044,.175,2*b+.044,white);

    // Each pair of slopes folds along the diagonal from the high point
    // of the ridge to the low point on the eave. The 1.32 m change in
    // ridge follows the truss section. Intermediate levels are inferred.
    function fold(x: number, z: number) {
      const u = Math.min(1, Math.abs(x)/a);
      const v = Math.abs(z/bay-2*Math.round(z/(2*bay)));
      return ridge - 1.32*v - (ridge-1.32-eaves)*u - 1.129*Math.max(0,u-v);
    }
    const skin: Face = (x,y,z=0) => plan(x,y+fold(x,z),z);
    for (const s of both) {
      for (let k=-5;k<5;k++) {
        const crest=(k%2===0?k:k+1)*bay, valley=(2*k+1)*bay-crest;
        const crown = skin(0,0,crest), edge = skin(s*a,0,crest);
        const trough = skin(0,0,valley), corner = skin(s*a,0,valley);
        // Use exactly the same triangle diagonal as fold(), on all four
        // orientations, so the roof panels cannot float above the slope.
        if (s*(valley-crest)>0) ribbon(g,[edge,corner],[crown,trough],zinc);
        else ribbon(g,[edge,crown],[corner,trough],zinc);
      }
    }

    // Leave white chevrons between the two fields of dark panels, with
    // twin continuous strips either side of the maintenance path. The
    // pitch and omitted modules are scaled from the overhead photograph.
    const columns = 8, rows = 6, panelWidth = (a-2.28)/columns, run = bay/rows;
    for (const s of both) for (let k=-5;k<5;k++) {
      const crest=(k%2===0?k:k+1)*bay, direction=k%2===0?1:-1;
      const seam = crest+direction*bay*1.649/a;
      const split = (x: number, from: number, to: number, w: number, t: number, m: Mat) =>
        box(skin,s*x,.024,(from+to)/2,w,t,Math.abs(from-to)-.016,m);
      split(.936,crest+direction*.688,crest+direction*bay,.955,.114,dark);
      split(1.649,crest,seam,.128,.16,white);
      split(1.649,seam,crest+direction*bay,.128,.16,white);
      for (let j=0;j<rows;j++) {
        const z=crest+direction*(j+.5)*run;
        for (let i=0;i<columns;i++) {
          const u=1.866+(i+.5)*panelWidth;
          if (Math.abs(u/a-(j+.5)/rows)<.191 || z < -35.4) continue;
          if (i<2 && (k===-4 || k===-1 || k===2) && j<2) continue;
          box(skin,s*u,.024,z,panelWidth-.059,.093,run-.056,dark);
        }
      }
    }
    // Terminate each north collector at its hip line. A continuous
    // rectangle here would bridge two slopes and dip into the roof.
    for (const s of both) for (let i=0;i<10;i++) {
      const x=2.67+i*1.609, outer=(x+.782)/a;
      const start=-41.83, stop=-4*bay-bay*Math.max(.436,outer+.011);
      box(skin,s*x,.021,(start+stop)/2,1.539,.107,stop-start,glass);
      box(skin,s*x,.042,stop,1.58,.148,.114,silver);
    }

    // Frosted screen behind deep standing seams, ribbed vertically on all
    // four sides. The light blue wall stays legible between the fins as
    // the camera crosses from Tongzhou Road to the inner court.
    function veil(f: Face, width: number, n: number, height: (x: number)=>number) {
      const pitch=width/n;
      const edge=Array.from({length:n+1},(_,j)=>j*pitch-width/2);
      ribbon(g,edge.map(x=>f(x,height(x))),edge.map(x=>f(x,soffit+.048)),screen);
      for(let j=0;j<n;j++) {
        const x=(j+.5)*pitch-width/2, high=height(x);
        const bottom=soffit-.014;
        box(f,x,(high+bottom)/2,.187,.145,high-bottom,.538,white);
        box(f,x,(high+bottom)/2,.417,.327,high-bottom-.013,.099,white);
        // Short shadow lines where the metal cleats meet the ceramic.
        for (const y of [11.739,15.387,19.036]) {
          pane(f,x+.294,y,.021,.536,.067,silver);
        }
      }
      for(let j=1;j<edge.length;j++) {
        const x=edge[j-1], u=edge[j];
        g.beam(f(x,height(x)-.064,.018),f(u,height(u)-.064,.018),.159,white);
      }
      box(f,0,soffit+.035,.21,width,.139,.538,white);
      box(f,0,soffit-.062,.071,width,.095,.124,led);
    }
    for (const s of both) {
      veil(side(s,a),2*b,40,z=>fold(a,z));
      veil(end(s,b),2*a,18,x=>fold(x,b));
    }

    // Structural glass on the two lower storeys. Back the vision panels
    // with a dark reveal, group adjoining lit bays within the same room,
    // and keep a continuous shadow band at the 6 m floor.
    function frontage(f: Face, width: number, n: number, phase: number) {
      const pitch=width/n;
      for(let j=0;j<n;j++) {
        const x=(j+.5)*pitch-width/2;
        const row=(low:number,high:number,m:Mat) => pane(f,x,(high+low)/2,.038,pitch-.022,high-low,m);
        row(.247,5.18,(Math.floor((j+phase)/4)*7+phase)%9<4?light:glass);
        row(6.102,9.703,(Math.floor((j+phase)/3)*4+phase)%7<2?light:glass);
        row(5.18,6.102,silver);
        box(f,x-pitch/2,4.914,.064,.078,9.588,.196,white);
        pane(f,x,3.739,.049,pitch,.076,silver);
        pane(f,x,8.681,.049,pitch,.078,silver);
      }
      for (const y of [.198,5.157,first+.052,9.664]) {
        box(f,0,y,.036,width+.083,.131,.192,silver);
      }
      box(f,0,first-.127,.11,width,.087,.144,white);
      box(f,width/2,4.913,.042,.138,9.588,.172,white);
    }
    for (const s of both) {
      const outer=side(s,inset);
      const f: Face=(x,y,d)=>outer(x-shift*s,y,d);
      frontage(f,2*depth,34,s>0?5:2);
      frontage(end(s,depth+shift*s),2*inset,18,s>0?4:6);
      // The end walls of the tennis hall project beyond the lower lobby.
      // Each pair of V columns lands on the paving, not on the windows.
      for (const x of both) {
        const root=plan(x*12.272,.057,s*36.562);
        for(const leg of both) {
          const head=plan(x*12.272+leg*4.14,soffit+.29,s*39.675);
          g.beam(root,head,.847,white,.931);
        }
        box(plan,x*12.272,.246,s*36.562,1.404,.471,1.563,silver);
      }
      // Parallel ceiling slats emphasize the depth of the overhang.
      const low=s*depth+shift;
      for(let j=0;j<19;j++) {
        const z=low+((s*b-low)*(j+1))/20;
        box(plan,0,soffit-.126,z,2*a-.275,.078,.108,j%6===2?led:silver);
      }
    }

    // Tongzhou Road entrance, with a copper reveal, glass canopy and
    // slim copper lamp standards. The opposite portal faces the plaza.
    function lobby(f: Face, centre: number, span: number) {
      const half=span/2;
      box(f,centre,2.032,.187,span,3.891,.201,dark);
      box(f,centre,3.981,.705,span+.324,.245,1.36,copper);
      box(f,centre,3.856,.932,span-.44,.054,.078,led);
      box(f,centre,4.456,1.117,span+.967,.081,2.045,glass);
      box(f,centre,4.442,2.109,span+1.014,.125,.139,silver);
      for (let j=-3;j<=3;j++) {
        box(f,centre+j*(span+.904)/6,4.429,1.052,.054,.119,2.213,silver);
      }
      for(const s of both) {
        box(f,centre+s*half,2.038,.721,.309,3.954,1.337,copper);
        for (let j=0;j<=2;j++) {
          const w=(half-.22)/3;
          const x=centre+s*(j+.5)*w;
          box(f,x,1.782,.302,w-.086,3.281,.079,j===2?light:glass);
          box(f,x+s*w/2,1.824,.318,.067,3.396,.119,silver);
        }
        box(f,centre+s*.104,1.426,.39,.037,.828,.141,white);
        const x=centre+s*(half+1.145);
        box(f,x,.173,1.499,.386,.256,.386,silver);
        for(const t of both) box(f,x+t*.112,1.596,1.499,.05,2.948,.087,copper);
        box(f,x,3.053,1.499,.308,.256,.317,copper);
        box(f,x,2.828,1.499,.169,.244,.243,led);
      }
      box(f,centre,3.483,.341,span-.275,.096,.138,silver);
    }
    lobby(side(1,inset),24.462,8.27);
    lobby(side(-1,inset),12.37,7.813);
    return group();
  },
};
