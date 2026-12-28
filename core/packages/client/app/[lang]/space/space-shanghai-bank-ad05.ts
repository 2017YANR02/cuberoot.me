import { block, front, length, offsetPoint, panel, type Face, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The short T-shaped apartment block immediately east of the sawtooth row.
// https://www.openstreetmap.org/way/862247298 in Jiyang No. 1 (way 1431116171).
// The two pale recesses in its south pitch distinguish it from the longer
// three-bay slab to the south. See Esri World Imagery, 121.477075 31.167396.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214333/439057
// Six floors and a 2.8 m pitch inferred from neighbouring walk-ups, including
// the No. 19 section (different row). No lift, house number or signage assumed.
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/166/356235.html
// https://www.fang.com/xiaoqu/sh-1210764776/ (estate windows and finishes)
const way = 862247298, first = .35, pitch = 2.8, eave = first+6*pitch, ridge = 19.4;
const signs = [-1,1] as const;

export const bankAD05: ShanghaiSite = {
  key: 'bankAD05',
  ways: [way],
  build(lots, material) {
    const { g, group, outline, finish } = block('Jiyang West Twin Roof Courts',[-2096,9574],lots,material);
    const plan = outline(way);
    const walls = plan.map((p,i) => front(p,plan[(i+1)%8]));
    const span = plan.map((p,i) => length(p,plan[(i+1)%8]));
    const south=walls[1], north=walls[5];
    const m = {
      render: new Members(g,exteriorFinish(finish('Butter render',0xe7d6a8,.023,.857,.071),'dash')),
      base: new Members(g,exteriorFinish(finish('Red plinth',0xae5749,.021,.824,.052),'dash')),
      roof: new Members(g,exteriorFinish(finish('Fired clay',0x9e4638,.029,.779,.069),'tile')),
      sill: new Members(g,finish('Cement ledges',0x9f9789,.084,.773,.056)),
      frame: new Members(g,finish('Painted frames',0xeee9d7,.17,.563,.087)),
      metal: new Members(g,finish('Shaded steel and interiors',0x2e414a,.24,.467,.041)),
      home: new Members(g,finish('Incandescent interiors',0xf5b878,.05,.591,.801)),
      pale: new Members(g,finish('Cool interiors',0xc4dce7,.048,.602,.762)),
      glazing: new Members(g,architecturalGlass(finish('Clear balconies',0x859fa8,.167,.135,.008))),
    };
    const box=(mat: Members,f: Face,x: number,y: number,v: number,w: number,h: number,d: number) =>
      panel(g,f,[w,h,d],[x,y,v],mat.material);
    const sheet=(mat: Members,f: Face,l: number,r: number,b: number,t: number,v=0) =>
      mat.quad(f(r,b,v),f(r,t,v),f(l,t,v),f(l,b,v),0,0,r-l,t-b);
    const side=(mat: Members,f: Face,x: number,b: number,t: number,a: number,c: number) =>
      mat.quad(f(x,b,a),f(x,t,a),f(x,t,c),f(x,b,c),0,0,Math.abs(a-c),t-b);
    const shelf=(mat: Members,f: Face,l: number,r: number,y: number,a: number,c: number) =>
      mat.quad(f(l,y,a),f(l,y,c),f(r,y,c),f(r,y,a),0,0,r-l,Math.abs(a-c));
    const paint=(k: number) => k<2 ? m.base : m.render;
    const pier=(f: Face,l: number,r: number,v=0) => {
      sheet(m.base,f,l,r,first,first+2*pitch,v);
      sheet(m.render,f,l,r,first+2*pitch,eave,v);
    };
    g.extrude({points:plan},-.554,first+.554,m.sill.material);

    // Clipped light at the back of the reveal, translucent sliding panes
    // and a projecting sill. Not all households enclosed the same way.
    function sash(f: Face,x: number,k: number,width: number,num: number,id: number,
      type: 'room'|'balcony'|'landing'|'service'='room') {
      const y=first+k*pitch, l=x-width/2, r=x+width/2;
      const balcony=type==='balcony', high=type==='landing' || type==='service';
      const depth=balcony ? .69 : 0, rear=balcony ? -.586 : -.495;
      const open=balcony && (id===2 || id===13);
      const pane=open ? rear+.223 : depth-(balcony ? .081 : .139);
      const b=y+(high ? 1.524 : balcony ? 1.026 : .876), t=y+(balcony ? 2.58 : 2.445);
      const code=((id*127+13)*(id*31+113)%2203)%97;
      const lamp=code<18 ? m.home : code<28 ? m.pale : m.metal;
      const trim=balcony && code%4===0 ? m.metal : m.frame;
      sheet(paint(k),f,l,r,y,b,depth);
      sheet(paint(k),f,l,r,t,y+pitch,depth);
      side(m.sill,f,l,b,t,rear,depth);
      side(m.sill,f,r,b,t,depth,rear);
      shelf(m.sill,f,l,r,b,rear,depth+.111);
      shelf(m.sill,f,l,r,t,depth,rear);
      sheet(lamp,f,l,r,b,t,rear);
      if (!high && code%5!==0) {
        const curtain=(.136+.044*(code%7))*width;
        const u=code%2===0 ? l : r-curtain;
        sheet(code%6===1 ? m.frame : m.sill,f,u,u+curtain,b,t,rear+.125);
        sheet(m.metal,f,u+.026,u+.064,b,t,rear+.136);
      }
      if (lamp!==m.metal && !high) {
        const a=code%2===0 ? r-width*.46 : l+width*.13;
        sheet(m.sill,f,a,a+width*.327,b,b+.164+(code%3)*.069,rear+.094);
        if (code%3===1) {
          for(let j=0;j<3;j++) sheet(m.sill,f,l,r,t-.142-j*.093,t-.106-j*.093,rear+.139);
        }
      }
      sheet(m.glazing,f,l,r,b,t,pane);
      for(let j=1;j<num;j++) {
        const u=l+width*j/num;
        sheet(trim,f,u-.033,u+.033,b,t,pane+.025);
      }
      for(const u of [l+.022,r-.022]) sheet(trim,f,u-.021,u+.021,b,t,pane+.038);
      sheet(m.frame,f,l,r,b-.062,b,depth+.108);
      sheet(trim,f,l,r,t-.062,t,pane+.037);
      if(type==='room') {
        // Rain hoods over selected bedroom sashes and the folded hem of
        // the lower sill. Their underside is visible from the lane.
        if(code%4===2) box(m.sill,f,x,t+.08,.124,width+.215,.106,.363);
        shelf(m.sill,f,l,r,b-.062,depth+.108,depth);
        for(const u of [l,r]) side(m.sill,f,u,b-.062,b,u===l ? depth+.108 : depth,u===l ? depth : depth+.108);
      }
      if(balcony) {
        const lip = code%3===2 ? t-.416 : t-.337;
        sheet(trim,f,l,r,lip,lip+.054,pane+.044);
        if(open) {
          m.metal.strut(f(l,b+.359,depth),f(r,b+.359,depth),.064);
          for(let j=1;j<15;j++) {
            const u=l+width*j/15;
            m.metal.strut(f(u,b,depth),f(u,b+.359,depth),.031);
          }
        } else if(k>0 && code%5===2) {
          sheet(m.metal,f,l,r,b+.283,b+.332,depth+.074);
          for(let j=1;j<15;j++) {
            const u=l+width*j/15;
            sheet(m.metal,f,u-.012,u+.012,b,b+.298,depth+.07);
          }
        }
        sheet(m.sill,f,l,r,y+.129,y+.199,depth+.019);
        box(m.frame,f,x,y+.067,.369,width+.727,.134,.779);
        if(k && code%3!==0) {
          for(const u of [l+.312,r-.312]) m.metal.strut(f(u,b+.12,depth),f(u,b+.12,depth+1.03),.04);
          for(const z of [.68,.995]) m.metal.strut(f(l+.197,b+.136,depth+z),f(r-.197,b+.136,depth+z),.037);
        }
      }
      if (!k && !high) {
        const n=Math.ceil(width/.214);
        for(let j=1;j<n;j++) {
          const u=l+width*j/n;
          sheet(m.metal,f,u-.016,u+.016,b,t,depth+.069);
        }
        sheet(m.metal,f,l,r,b+.561,b+.61,depth+.077);
      }
    }
    function compressor(f: Face,x: number,y: number) {
      box(m.frame,f,x,y,.227,.873,.541,.405);
      sheet(m.metal,f,x-.364,x+.153,y-.208,y+.211,.436);
      for (let j=-2;j<=2;j++) sheet(m.sill,f,x-.352,x+.141,y+j*.068-.012,y+j*.068+.012,.448);
      sheet(m.metal,f,x+.202,x+.381,y+.112,y+.163,.441);
      for(const u of [x-.265,x+.265]) m.metal.strut(f(u,y-.31,-.037),f(u,y-.31,.439),.083);
    }
    function pipe(f: Face,x: number) {
      m.frame.chain([f(x,.12,.216),f(x,.283,.073),f(x,eave-.48,.073),f(x,eave-.16,.364)],.103,6);
    }

    // South elevation. A central four-metre enclosed stack beneath each
    // white roof recess sits forward of its flanking bedroom windows.
    const unit=span[1]/2;
    for(const sign of signs) {
      const c=sign*unit/2;
      for(const s of signs) {
        const strip=(a: number,b: number,v=0) =>
          pier(south,c+Math.min(a*s,b*s),c+Math.max(a*s,b*s),v);
        strip(1.942,2.269,.69);
        strip(2.269,3.447);
        strip(5.795,unit/2);
        const edge=c+s*2.269;
        for(let j=0;j<2;j++) side(paint(j*2),south,edge,j ? first+pitch*2 : first,
          j ? eave : first+pitch*2,s<0 ? .69 : 0,s<0 ? 0 : .69);
        for(let k=0;k<6;k++) {
          const id=(c>0 ? 14 : 0)+(s>0 ? 6 : 0)+k;
          sash(south,c+s*4.621,k,2.348,3,id+24);
          if ((id*7+6)%11<5) compressor(south,c+s*5.075,first+k*pitch+.426);
        }
        pipe(south,c+s*2.578);
      }
      for(let k=0;k<6;k++) sash(south,c,k,3.884,k%3===1 ? 6 : 5,(sign<0 ? 0 : 9)+k,'balcony');
      box(m.sill,south,c,first-.446,.341,4.538,.892,.698);
      box(m.frame,south,c,eave-.091,.37,4.65,.182,.883);
    }

    // The two covered entrances are in the longer north bar. The shallow
    // high windows above them illuminate the half-landings.
    function gate(c: number) {
      const y=first+2.27;
      sheet(m.base,north,c-1.204,c+1.204,y,first+pitch);
      sheet(m.metal,north,c-1.204,c+1.204,first,y,-.406);
      side(m.sill,north,c-1.204,first,y,-.406,0);
      side(m.sill,north,c+1.204,first,y,0,-.406);
      shelf(m.sill,north,c-1.204,c+1.204,y,0,-.406);
      for(const s of signs) {
        const u=c+s*.462;
        sheet(m.home,north,u-.346,u+.346,first+.682,y-.141,-.386);
        sheet(m.glazing,north,u-.346,u+.346,first+.682,y-.141,-.353);
        for(const dx of [-.204,0,.204]) sheet(m.metal,north,u+dx-.019,u+dx+.019,first+.682,y-.141,-.327);
        box(m.frame,north,c+s*1.086,first+1.137,.037,.232,2.274,.277);
        m.metal.strut(north(c+s*1.086,first+1.73,.098),north(c+s*1.086,y,1.057),.063);
        box(m.sill,north,c+s*.121,first+1.074,-.273,.047,.462,.095);
        m.metal.chain([north(c+s*1.123,first+.844,.11),north(c+s*1.123,first+.658,.928),
          north(c+s*1.123,.092,.928)],.052);
      }
      for(let j=0;j<3;j++) {
        const h=.866-first*j/3;
        box(m.sill,north,c,first-.866+h/2,.174+j*.348,2.536,h,.348);
      }
      box(m.sill,north,c,y+.123,.533,3.197,.246,1.455);
      box(m.frame,north,c,y+.157,1.26,3.228,.174,.113);
      box(m.pale,north,c,y-.044,.405,.843,.088,.265);
    }
    for(const sign of signs) {
      const c=sign*span[5]/4;
      gate(c);
      for(let k=1;k<6;k++) sash(north,c,k,2.408,3,70+k+(sign<0?12:0),'landing');
      for(const s of signs) {
        const strip=(a: number,b: number) => pier(north,c+Math.min(a*s,b*s),c+Math.max(a*s,b*s));
        strip(1.204,2.325);
        strip(3.354,4.745);
        strip(7.053,span[5]/4);
        pipe(north,c+s*1.865);
        box(m.frame,north,c+s*4.164,(first+eave)/2,.071,.156,eave-first,.181);
        for(let k=0;k<6;k++) {
          const id=(sign>0?12:0)+(s<0?6:0)+k;
          sash(north,c+s*2.8395,k,1.029,2,100+id,'service');
          sash(north,c+s*5.899,k,2.308,3,140+id);
          if((id*11+1)%7<2) compressor(north,c+s*6.214,first+k*pitch+.415);
        }
      }
    }

    // Both end returns follow the actual unequal setbacks. The inner ends
    // have smaller service casements and rainwater pipes beside the reveals.
    for (const i of [0,2,3,4,6,7]) {
      const f=walls[i], w=span[i], wide=i===0 || i===2, joint=i===3 || i===7;
      const u=wide ? (i===0 ? 1.336 : -1.336) : 0, width=wide ? 1.37 : joint ? 1.555 : 1.92;
      pier(f,-w/2,u-width/2);
      pier(f,u+width/2,w/2);
      for(let k=0;k<6;k++) {
        const y=first+k*pitch;
        sash(f,u,k,width,wide || joint ? 2 : 3,201+7*i+k,wide ? 'service':'room');
        sheet(m.sill,f,-w/2,w/2,y+.08,y+.119,.012);
        if(wide && k%2===1) compressor(f,u,y+.964);
      }
      if(!joint) {
        pipe(f,(i===0 || i===4 ? -1 : 1)*(w/2-.524));
        box(m.frame,f,0,eave-.371,.059,w,.139,.139);
      }
    }

    // Follow the recessed returns at the change in render. Below the
    // balconies this cornice runs into the projecting concrete apron.
    for (const [i,f] of walls.entries()) {
      box(m.frame,f,0,first+pitch*2+.057,.034,span[i]+.089,.112,.141);
      box(m.sill,f,0,eave-.229,.044,span[i]+.088,.126,.169);
    }

    // A cross-hipped roof with two shorter hips over the end returns.
    const ring=[plan[7],...plan,plan[0]];
    // For the clockwise survey in XZ, a negative offset puts the fascia
    // outside the walls, including both re-entrant corners.
    const rim=plan.map((_,i) => offsetPoint(ring,i+1,-.365));
    g.extrude({points:rim},eave-.168,.169,m.frame.material);
    const at=(p: Point,y: number): Vec3 => [p[0],y,p[1]];
    const edge=rim.map(p => at(p,eave));
    const up=(a: Vec3,b: Vec3,c: Vec3) => {
      const positive=(b[2]-a[2])*(c[0]-a[0])>(b[0]-a[0])*(c[2]-a[2]);
      m.roof.triangle(a,positive ? b : c,positive ? c : b);
    };
    const apron=front(rim[1],rim[2]), hw=length(rim[1],rim[2])/2;
    const west=apron(-hw+2.35,ridge,-6.37), east=apron(hw-2.35,ridge,-6.37);
    const rear=front(rim[5],rim[6]), wh=length(rim[5],rim[6])/2;
    const cover=[edge[5],rear(wh-1.424,18.209,-2.619),rear(wh-5.279,18.209,-2.619),
      west,east,rear(-wh+4.936,18.209,-2.619),rear(-wh+1.416,18.209,-2.619),edge[6]];
    const ties=[edge[5],rear(wh-1.424,eave),rear(wh-5.279,eave),rear(10.898,eave),
      rear(-10.898,eave),rear(-wh+4.936,eave),rear(-wh+1.416,eave),edge[6]];
    for(let i=0;i<7;i++) {
      if(i>0) up(ties[i],cover[i],cover[i+1]);
      if(i<6) up(ties[i],cover[i+1],ties[i+1]);
      m.roof.strut(cover[i],cover[i+1],.169,6);
    }
    for(const [a,b,c,d,e,f] of [[5,4,3,1,2,2],[6,7,0,6,5,1]]) {
      const r=a===5 ? west : east;
      up(edge[a],edge[b],cover[d]);
      up(edge[b],edge[c],cover[d]);
      up(edge[c],cover[d],cover[e]);
      up(edge[c],cover[e],r);
      up(edge[c],edge[f],r);
      m.roof.strut(edge[b],cover[d],.125,6);
      m.roof.strut(edge[f],r,.159,6);
    }
    // Shallow louvred dormers over the two stair landings. The eastern
    // and western roof runs differ slightly at the angled survey edge.
    for(const sign of signs) {
      const x=sign*span[5]/4, w=.958, frontV=-.855;
      const base=eave+.236, lintel=eave+1.173, peak=eave+1.768;
      const l=x-w, r=x+w;
      sheet(m.frame,rear,l,r,base,lintel,frontV);
      m.frame.triangle(rear(l,lintel,frontV),rear(r,lintel,frontV),rear(x,peak,frontV));
      sheet(m.metal,rear,x-.575,x+.575,base+.12,lintel-.103,frontV+.032);
      for(let j=0;j<5;j++) {
        const y=base+.18+j*.132;
        sheet(m.sill,rear,x-.573,x+.573,y,y+.046,frontV+.046);
      }
      for(const s of signs) {
        const u=x+s*w;
        side(m.frame,rear,u,base,lintel,s<0 ? frontV : -3.855,s<0 ? -3.855 : frontV);
        const a=rear(u,lintel,frontV+.126), b=rear(u,lintel,-3.855);
        const c=rear(x,peak,-5.805), d=rear(x,peak,frontV+.126);
        up(a,b,c);
        up(a,c,d);
        m.frame.strut(a,d,.124);
      }
      box(m.frame,rear,x,base+.035,frontV,2.106,.127,.271);
    }

    // Cut through the south pitch for the two bright rectangular roof
    // courts visible from above. The low masonry returns follow the pitch.
    const cut=2.593, high=eave+cut*(ridge-eave)/6.37;
    const width=2.192, c=unit/2;
    const stops=[-hw,-c-width,-c+width,c-width,c+width,hw];
    const clipped = hw - 2.35*cut/6.37;
    const between=(x: number) => apron(Math.min(clipped,Math.max(-clipped,x)),high,-cut);
    for(let i=0;i<5;i++) {
      const l=stops[i], r=stops[i+1];
      const a=apron(l,eave), b=apron(r,eave), p=between(l), q=between(r);
      if(i%2===0) {
        up(a,b,p);
        up(p,b,q);
      } else {
        shelf(m.frame,apron,l,r,eave,-cut,0);
        sheet(m.sill,apron,l,r,eave,high,-cut);
        m.frame.triangle(a,apron(l,eave,-cut),p);
        m.frame.triangle(b,q,apron(r,eave,-cut));
        box(m.frame,apron,(l+r)/2,eave+.151,-.047,r-l,.304,.153);
        // A slender handrail above the masonry curb preserves the open
        // silhouette of the two courts against the terracotta.
        for(let j=0;j<=5;j++) {
          const u=l+.036+(r-l-.072)*j/5;
          m.metal.strut(apron(u,eave+.29,-.068),apron(u,eave+.92,-.068),.04);
        }
        for(const y of [.598,.921]) m.metal.strut(apron(l,eave+y,-.068),apron(r,eave+y,-.068),.045);
        for(const x of [l,r]) m.metal.strut(apron(x,eave+.92,-.068),apron(x,high+.051,-cut),.049);
        for(const x of [l,r]) m.frame.strut(apron(x,eave+.093),apron(x,high+.062,-cut),.138);
        box(m.frame,apron,(l+r)/2,high+.019,-cut,r-l,.132,.168);
      }
    }
    up(between(-hw),between(hw),west);
    up(between(hw),east,west);
    for (const batch of Object.values(m)) batch.flush();
    return group();
  },
};
