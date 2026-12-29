import { IcosahedronGeometry } from 'three';
import { block, front, length, localFace, panel, planPoint, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Lane 579 Yaohua Rd, four stairs numbered west to east 70–67.
// https://www.openstreetmap.org/way/862246821
// https://m.fang.com/xiaoqu/sh/1210019583.html
// https://m.fang.com/xiaoqu/photo/sh/1210019583.html
// https://m.fang.com/esf/sh/8_1019084866.html
// Estate photos show six storeys, paired enclosed balconies, corner lights
// and raised pediments. Pitch, glazing changes and exact bay widths estimated.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107159/219528
export const bankW08: ShanghaiSite = {
  key: 'bankW08',
  ways: [862246821],
  build(lots, material) {
    const { g, finish, outline, group } = block('New Century Garden 67-70', [-2149.1,8668.525], lots, material);
    const [sw,nw,ne,se] = outline(862246821);
    const X = (length(sw,se)+length(nw,ne))/4;
    const Z = (length(sw,nw)+length(se,ne))/4;
    const axis = localFace(0,0,Math.atan2(ne[1]+se[1]-sw[1]-nw[1],ne[0]+se[0]-sw[0]-nw[0]));
    const back = -Z+.48, face = Z-1.51;
    const west = planPoint(axis,-X,face), east = planPoint(axis,X,face);
    const left = planPoint(axis,-X,back), right = planPoint(axis,X,back);
    const south = front(east,west), north = front(left,right);
    const base = .13, pitch = 2.84, eaves = base+6*pitch;
    const sand = exteriorFinish(finish('Warm render',0xe0ceb5,.02,.83,.043),'dash');
    const pale = finish('Ivory mouldings',0xf3ebd8,.066,.69,.07);
    const grey = exteriorFinish(finish('Coursed plinth',0x898c88,.04,.8,.026),'cladding');
    const slate = exteriorFinish(finish('Blue grey pantiles',0x515159,.044,.82,.025),'tile');
    const iron = finish('Shaded railings and zinc',0x44484d,.28,.53,.026);
    const pane = curtain(finish('Living room curtains',0x5c7481,.18,.245),'apartment');
    const blue = finish('Cool stairwell glass',0x76909e,.16,.33,.275);
    const amber = finish('Hall lamps',0xffcd88,.03,.42,.88);
    const green = bedding(finish('Courtyard hedges',0x48743f,.01,.85,.06));
    const trim = new Members(g,pale), stucco = new Members(g,sand);
    const frames = new Members(g,iron), glass = new Members(g,pane), tiles = new Members(g,slate);
    const stair = new Members(g,blue), light = new Members(g,amber);

    panel(g,axis,[2*X,eaves+.43,face-back],[0,(eaves-.43)/2,(face+back)/2],sand);
    panel(g,axis,[2*X+.046,3.155,face-back+.046],[0,1.1475,(face+back)/2],grey);
    panel(g,axis,[2*X+.13,.145,face-back+.13],[0,2.765,(face+back)/2],pale);
    panel(g,axis,[2*X+.49,.26,face-back+.52],[0,eaves-.04,(face+back)/2],pale);

    // Each pane carries the flat address through to the residential night
    // shader, including the glass returns on either side of the balconies.
    function strip(m: Members, f: Face, x: number, y: number, w: number, h: number,
      out: number, u=0, v=0, panes=1) {
      const a=x-w/2,b=x+w/2;
      m.quad(f(b,y,out),f(b,y+h,out),f(a,y+h,out),f(a,y,out),u+panes,v,u,v+1);
    }
    function windowBay(f: Face,x: number,y: number,w: number,h: number,k: number,row: number,
      out=0, m=glass) {
      const l=x-w/2, r=x+w/2, top=y+h;
      const a=out+.034,b=out+.165;
      // Splayed plaster reveal with a projecting sill and a shadowed lintel.
      trim.quad(f(l,y,a),f(l,top,a),f(l-.107,top+.09,b),f(l-.107,y-.06,b));
      trim.quad(f(r+.107,y-.06,b),f(r+.107,top+.09,b),f(r,top,a),f(r,y,a));
      trim.quad(f(l-.107,y-.06,b),f(r+.107,y-.06,b),f(r,y,a),f(l,y,a));
      frames.quad(f(l,top,a),f(r,top,a),f(r+.107,top+.09,b),f(l-.107,top+.09,b));
      strip(trim,f,x,y-.141,w+.32,.082,b);
      strip(trim,f,x,top+.085,w+.25,.074,b);
      strip(m,f,x,y,w,h,a,5*k+1,row,3);
      strip(trim,f,x,top-.32,w,.045,a+.018);
      for (const d of [-1,1]) strip(trim,f,x+d*w/6,y,.044,h,a+.016);
    }

    // Each half of the shallow roof meets the same long ridge. A low gable
    // wall closes the ends, behind the straight fascia seen from the paths.
    const ridge=eaves+1.97, mid=(face+back)/2;
    for (const f of [south,north]) {
      const z=(back-face)/2;
      tiles.quad(f(-X-.18,eaves+.09,.23),f(X+.18,eaves+.09,.23),
        f(X+.18,ridge,z),f(-X-.18,ridge,z));
      panel(g,f,[2*X+.36,.12,.15],[0,eaves+.06,.26],iron);
    }
    panel(g,axis,[2*X+.47,.16,.19],[0,ridge,mid],slate);
    for (const side of [front(west,left),front(right,east)]) {
      const half=(face-back)/2;
      stucco.triangle(side(-half,eaves),side(half,eaves),side(0,ridge));
      for (const d of [-1,1]) trim.strut(side(d*(half+.22),eaves+.065,.16),side(0,ridge,.16),.16);
      const k = side(0,0)[0]<0?62:63;
      for (let j=0;j<6;j++) windowBay(side,0,base+j*pitch+.82,1.33,1.55,k,j);
    }

    // Rounded corner windows wrap from the outer bedrooms onto the end
    // walls. Reverse the west profile so its outside stays front-facing.
    for (const d of [-1,1]) {
      const path=[[X-1.66,.013],[X-1.66,.77],[X-.64,.77],[X+.117,.503],
        [X+.394,-.106],[X+.394,-1.046],[X-.014,-1.046]];
      if (d<0) path.reverse();
      const at=(i:number,y:number)=>south(d*path[i][0],y,path[i][1]);
      for (let i=1;i<path.length;i++) {
        const a=i-1, k=d>0?330:340;
        trim.triangle(at(i,base),at(a,base),south(d*(X-.733),base,-.463));
        trim.triangle(at(a,eaves),at(i,eaves),south(d*(X-.733),eaves,-.463));
        if (i<path.length-1) trim.strut(at(i,base),at(i,eaves),.079);
        for (let j=0;j<6;j++) {
          const y=base+j*pitch;
          const band=(m:Members,lo:number,hi:number)=>m.quad(at(i,y+lo),at(i,y+hi),
            at(a,y+hi),at(a,y+lo),k+i*5/6,j,k+a*5/6,j+1);
          band(stucco,0,.596);
          band(trim,.596,.763);
          band(glass,.763,pitch-.434);
          band(trim,pitch-.434,pitch-.315);
          band(stucco,pitch-.315,pitch);
        }
      }
    }

    // Bowed fronts. The paler sill and individual balusters project in
    // front of a recessed dark strip instead of a continuous painted belt.
    function balcony(x: number,y: number,k: number,j: number) {
      const arc=[[-1.83,.02],[-1.83,1.09],[-1.24,1.41],[1.24,1.41],[1.83,1.09],[1.83,.02]];
      const open=(2*k+3*j)%11===0;
      for (let i=1;i<arc.length;i++) {
        const [a,da]=arc[i-1], [b,db]=arc[i];
        const p=(h:number,z=0)=>south(x+a,y+h,da+z);
        const q=(h:number,z=0)=>south(x+b,y+h,db+z);
        const band=(m:Members,lo:number,hi:number,z=0) =>
          m.quad(q(lo,z),q(hi,z),p(hi,z),p(lo,z),k*5+i,j,k*5+i-1,j+1);
        band(stucco,-.04,.29);
        band(i===3?frames:stucco,.29,.86);
        band(trim,.86,1.015,.01);
        if (!open) band((k*9+j*5)%17===3?stair:glass,1.015,pitch-.18,-.045);
        band(trim,pitch-.18,pitch-.04);
        if (i===1 || i===5) {
          const t=i===1?q:p;
          trim.strut(t(.985),t(pitch-.15),.096);
        }
        // The apron already forms the slab edge. Cap only the exposed
        // soffit and open balconies to avoid duplicate coplanar walls.
        if (j===0) trim.triangle(q(-.04),p(-.04),south(x,y-.04,.464));
        if (open) trim.triangle(p(.068),q(.068),south(x,y+.068,.464));
      }
      const edge=(u:number,h:number)=>south(x+u,y+h,.02);
      if (!j) trim.triangle(edge(-1.83,-.04),edge(1.83,-.04),south(x,y-.04,.464));
      if (open) trim.triangle(edge(1.83,.068),edge(-1.83,.068),south(x,y+.068,.464));
      for (let n=-2.5;n<=2.5;n++) {
        strip(trim,south,x+n*.368,y+.284,.119,.584,1.435);
        strip(trim,south,x+n*.368,y+.395,.168,.17,1.443);
      }
      if (open) {
        windowBay(south,x,y+.125,2.72,2.21,k,j,0,k%2?glass:light);
        frames.strut(south(x-1.81,y+1.115,1.08),south(x+1.81,y+1.115,1.08),.048);
      } else {
        strip(trim,south,x,y+pitch-.58,2.51,.044,1.392);
        for (const d of [-1,1]) strip(trim,south,x+d*.623,y+1.015,.046,pitch-1.2,1.39);
      }
    }

    const moduleWidth=X/2;
    for (let i=0;i<4;i++) {
      const x=(i-1.5)*moduleWidth;
      // A step in the eaves and an inset high window above each pair of
      // flats. The transverse tile ridges run back into the main pile.
      const cap=eaves+1.43, edge=2.12, spring=eaves+.35;
      panel(g,south,[edge*2,.435,2.32],[x,spring-.435/2,.68],sand);
      stucco.triangle(south(x-edge,spring,1.84),south(x+edge,spring,1.84),south(x,cap,1.84));
      for (const d of [-1,1]) {
        const a=south(x+d*edge,spring,1.97), b=south(x,cap,1.97);
        const c=south(x,cap,-4.84), e=south(x+d*edge,spring,-4.84);
        if (d===1) tiles.quad(b,a,e,c);
        else tiles.quad(a,b,c,e);
        trim.strut(a,b,.154);
        panel(g,south,[6.36,.355,1.68],[x+d*4.86,eaves-.015,.676],pale);
        for (let n=0;n<5;n++) strip(frames,south,x+d*(2.59+n*.76),eaves-.119,.244,.19,1.525);
      }
      strip(frames,south,x,eaves+.492,1.05,.35,1.852);
      for (let n=0;n<3;n++) strip(trim,south,x,eaves+.53+n*.11,1.05,.037,1.865);

      // Four north entrances are aligned with the stair lights. Half
      // landings sit above the doors and between the kitchen windows.
      const u=-x;
      panel(g,north,[2.73,eaves+.337,.54],[u,(eaves-.427)/2,.203],sand);
      panel(g,north,[2.9,.205,.81],[u,eaves-.052,.208],pale);
      panel(g,north,[2.63,.209,1.39],[u,2.519,.94],grey);
      panel(g,north,[1.78,2.31,.21],[u,1.254,.486],iron);
      for (const d of [-1,1]) {
        strip(stair,north,u+d*.413,.72,.733,1.52,.603);
        panel(g,north,[.167,2.45,.36],[u+d*1.01,1.205,.619],pale);
        frames.strut(north(u+d*1.102,2.61,1.524),north(u+d*1.102,3.021,.451),.05);
      }
      strip(light,north,u,2.301,1.64,.091,.609);
      for (let step=0;step<3;step++) panel(g,north,[2.25+.16*step,.175,.427],
        [u,.041-step*.159,.756+step*.397],grey);
      for (let j=0;j<5;j++) windowBay(north,u,base+j*pitch+2.987,1.53,1.65,i+41,j,.473,j===i?light:stair);
      for (const d of [-1,1]) {
        const k=i*2+(d>0?1:0)+8;
        const home=x+d*2.419;
        const nearEnd=(i===0&&d<0)||(i===3&&d>0);
        const bedroom=x+d*(nearEnd?5.568:6.398);
        for (let j=0;j<6;j++) {
          const y=base+j*pitch;
          balcony(home,y,k,j);
          const lamp=(k*11+j*7)%19===5;
          windowBay(south,bedroom,y+.768,nearEnd?1.68:2.38,1.662,k+10,j,0,lamp?light:glass);
          windowBay(north,u-d*3.36,y+1.152,1.51,1.212,k+20,j);
          windowBay(north,u-d*6.472,y+.767,2.088,1.617,k+30,j);
          if ((j*7+k)%4<2) {
            const a=x+d*4.493;
            panel(g,south,[.804,.568,.437],[a,y+.493,.221],pale);
            strip(frames,south,a,y+.29,.652,.407,.452);
            for (let l=0;l<3;l++) strip(trim,south,a,y+.347+.132*l,.617,.032,.463);
          }
        }
        frames.strut(north(u-d*1.626,-.32,.083),north(u-d*1.626,eaves,.083),.091);
        // Paired vent stacks are just below the ridge in the aerial.
        panel(g,axis,[.558,1.335,.667],[x+d*3.88,ridge-.145,-2.012],grey);
        panel(g,axis,[.673,.15,.77],[x+d*3.88,ridge+.567,-2.012],iron);
      }
      panel(g,south,[moduleWidth-.62,.57,1.274],[x,-.131,2.438],green);
      for (let n=0;n<6;n++) {
        const radius=.47+.073*((n+3*i)%4);
        g.add(new IcosahedronGeometry(1).scale(1.513,radius,.742),green,
          south(x+(n-2.5)*2.567,.219,2.446));
      }
    }
    for (const m of [trim,stucco,frames,glass,tiles,stair,light]) m.flush();
    return group();
  },
};
