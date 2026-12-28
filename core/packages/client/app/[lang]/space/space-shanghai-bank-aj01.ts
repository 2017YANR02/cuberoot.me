import { block, front, length, type Face } from './space-shanghai-block';
import { axis, box, drum, surface } from './space-shanghai-bund-cssc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// FEHORIZON Plaza. Overall A shows the round paving medallion between
// the tiled water garden and the clipped lawn with pale spiral inlays.
// https://www.fehorizon.com/whhj.jhtml
// https://360panorama.fehorizon.com/assets/resource/prod/e4d3acbes54/afejO0sauw2/42099867/imgs/mobile_f.jpg
// Stay inside Yaolong Road and Yaojiang Road and north of the shared drive.
const way = 862247017, grade = -.16, tau = 2*Math.PI;
const signs = [-1,1] as const;
export const bankAJ01: ShanghaiSite = {
  key:'bankAJ01', ways:[], requires:[way],
  build(lots, material) {
    const { g, outline, finish, group } = block('FEHORIZON water garden',[-3150,8806],lots,material);
    const plan = outline(way);
    const north = plan.reduce((a,b) => a[0] < b[0] ? a : b);
    const south = plan.reduce((a,b) => a[1] > b[1] ? a : b);
    const f = front(south,north), half = length(north,south)/2 + .71;
    const rear = -length(north,plan.reduce((a,b) => a[1] < b[1] ? a : b)) - .95;
    const m = {
      base:new Members(g, exteriorFinish(finish('Court paving',0xb8b3a5,.038,.75,.046),'court')),
      white:new Members(g, exteriorFinish(finish('Pale limestone',0xe6e1d1,.024,.63,.118),'ashlar')),
      dark:new Members(g, finish('Blue grey tile and metal',0x3a474c,.26,.48,.048)),
      red:new Members(g, exteriorFinish(finish('Inlaid brick',0x995f55,.038,.79,.118),'porphyry')),
      teak:new Members(g, exteriorFinish(finish('Garden timber',0x79402c,.055,.65,.129),'timber')),
      pool:new Members(g, finish('Shallow reflecting pool',0x345651,.33,.127,.068)),
      turf:new Members(g, bedding(finish('Clipped grass',0x648b40,.01,.94,.054))),
      leaf:new Members(g, bedding(finish('Evergreen shade',0x325c3b,.01,.93,.038))),
      lamp:new Members(g, finish('Shaded amber garden lights',0xffda9b,.035,.24,2.47)),
    };
    // Original G01 court extends to d=13.55. Its first step and the
    // building slab stay intact. The side drive continues to the back.
    const apron = [[-72,-88],[62.23,-88],[half,-13],[half,rear],[-half,rear],
      [-half,13.55],[42.76,13.55],[37.55,40.8],[-72,40.8]];
    g.extrude({points:apron.map(([x,z])=>{
      const [u,,v]=f(x,0,z);
      return [u,v];
    })},grade-.36,.36,m.base.material);
    for (const [x0,x1,d,n] of [[-48,42.1,13.55,1],[-48,47.9,rear,-1]]) {
      for (let i=0;i<3;i++) {
        const h=.31-i*.1, z=d+n*(i+.5)*.435;
        box(m.base,f,(x0+x1)/2,grade+h/2,z,x1-x0,h,.434);
        box(m.white,f,(x0+x1)/2,grade+h+.006,z+n*.176,x1-x0,.016,.076);
      }
    }
    for (let i=0;i<3;i++) {
      const h=.31-i*.1;
      box(m.base,f,-half-.214-i*.429,grade+h/2,(rear+13.54)/2,.428,h,13.54-rear);
    }
    // Joint lines lead out from the porch to the circular seal.
    for (let i=-9;i<=9;i++) {
      const x=i*3.86;
      surface(m.dark,f,x-.026,x+.026,14.86,19.55,grade+.009);
    }
    const round = (r:number,a:number,h:number): Vec3 => f(r*Math.cos(a),h,24.3+r*Math.sin(a));
    drum(m.red,f,0,24.3,grade,grade+.036,5.59,5.59,48);
    for (const r of [5.38,4.87,3.95,3.56]) {
      for (let i=0;i<48;i++) {
        const a=i*tau/48,b=(i+1)*tau/48;
        m.white.quad(round(r,a,-.115),round(r,b,-.115),round(r+.093,b,-.115),round(r+.093,a,-.115));
      }
    }
    for (const s of signs) {
      surface(m.white,f,s*1.32-.082,s*1.32+.082,21.37,27.18,-.11);
      surface(m.white,f,-3.19,3.19,24.3+s*.54-.077,24.3+s*.54+.077,-.108);
    }
    // East parterre with two curling pale bands and planted rim.
    box(m.turf,f,21.65,-.084,28.55,26.66,.17,17.62);
    for (const [x,z,r,twist] of [[19.8,27.3,7.21,1],[30.86,32.7,3.94,-1]]) {
      const curl = (i:number,w:number) => {
        const t=i/80,a=twist*(t*10.6+.34),d=.32+r*t+w;
        return f(x+d*Math.cos(a),.02,z+d*Math.sin(a));
      };
      for (let i=0;i<80;i++) {
        const a=curl(i,0),b=curl(i+1,0),c=curl(i+1,.222),d=curl(i,.222);
        if (twist>0) m.white.quad(a,b,c,d);
        else m.white.quad(d,c,b,a);
      }
    }
    // Water court, pale parapet, column bases and the tiled gallery.
    box(m.dark,f,-37.9,grade+.023,28.82,56.8,.094,17.77);
    surface(m.pool,f,-66.16,-9.63,20.07,37.59,-.077);
    for (const d of [19.96,37.8]) {
      box(m.white,f,-37.9,.14,d,57.1,.56,.42);
      box(m.white,f,-37.9,1.06,d,57.16,.141,.21);
      for (let i=0;i<=25;i++) {
        const x=-66.26+i*2.266;
        box(m.white,f,x,.77,d,.184,.92,.246);
        if (i%3===0) box(m.lamp,f,x,1.296,d,.185,.14,.204);
      }
    }
    function hall(frame:Face,w:number,d:number,height:number,posts:number) {
      box(m.teak,frame,0,.171,0,w,.47,d);
      box(m.dark,frame,0,height-.084,0,w+.12,.228,d+.081);
      for (const s of signs) {
        box(m.teak,frame,0,height-.33,s*(d/2-.27),w,.36,.28);
        for (let i=0;i<=posts;i++) {
          const x=(i/posts-.5)*(w-.78),z=s*(d/2-.27);
          drum(m.white,frame,x,z,.35,.81,.245,.207,6);
          drum(m.teak,frame,x,z,.79,height-.42,.146,.127,7);
          box(m.lamp,frame,x,height-.52,z,.447,.089,.33);
        }
      }
      // Swept corners and raised hips taper to a short central ridge.
      const ridge = (w-d)*.49;
      for (const s of signs) {
        const edge = (i:number,t:number) => {
          const x = (i/16-.5)*2*s;
          const bow = .53*Math.pow(x,6)*t*t*t;
          return frame(x*(ridge*(1-t)+(w/2+1.01)*t),height+2.32*(1-t)*(1-t)+bow,s*t*(d/2+1.13));
        };
        for (let i=0;i<=16;i++) {
          for (let j=0;j<4;j++) {
            const a=edge(i,j/4),b=edge(i,(j+1)/4);
            if (i<16) m.dark.quad(a,b,edge(i+1,(j+1)/4),edge(i+1,j/4));
            if (!i || i===16) m.dark.strut(a,b,.149);
          }
        }
        const end = (j:number,k:number) => {
          const t=j/4;
          return frame(s*(ridge*(1-t)+(w/2+1.01)*t),height+2.32*(1-t)*(1-t)+.53*t*t*t,s*t*(d/2+1.13)*k);
        };
        m.dark.triangle(end(0,0),end(1,1),end(1,-1));
        for (let j=1;j<4;j++) m.dark.quad(end(j,-1),end(j,1),end(j+1,1),end(j+1,-1));
      }
      box(m.dark,frame,0,height+2.37,0,ridge*2+.42,.175,.243);
    }
    hall(axis(f,-34.85,25.1),34.62,4.57,3.43,10);
    hall(axis(f,-60.16,28.48,Math.PI/2),13.16,8.21,4.91,4);
    box(m.teak,f,-54.12,.24,25.14,5.55,.34,2.79);
    for (const s of signs) {
      const rail=axis(f,s*8.1,25.05,-s*.432);
      for (const side of signs) {
        box(m.teak,rail,side*.561,.79,0,.178,.192,11.7);
        for (const d of [-5.57,-2.74,0,2.74,5.57]) box(m.teak,rail,side*.561,.37,d,.151,1.06,.152);
      }
    }
    let seed=717;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    function tree(x:number,z:number,h:number,r:number) {
      drum(m.teak,f,x,z,grade,h*.64,.21,.098,6);
      for (let i=0;i<4;i++) {
        const a=i*2.33+x, radius=i===3 ? 0 : r*.55;
        const u=x+radius*Math.cos(a), v=z+radius*Math.sin(a);
        const y=h*(i===3 ? .842 : .565+random()*.163);
        const b=i===3 && x<10 ? m.turf : m.leaf;
        if (i!==3) m.teak.strut(f(x,h*.313,z),f(u,y,v),.112);
        const base=f(u,y-.234*h,v), top=f(u+.07*r,y+.211*h,v);
        const point=(j:number, high:boolean) => {
          const t=a+j*tau/5+(high ? .38 : 0);
          const radius=r*(high ? .61 : .74)*(.925+.126*Math.cos(t*2+a));
          return f(u+radius*Math.cos(t),y+h*((high ? .083 : -.053)+.033*Math.sin(t*3)),v+radius*Math.sin(t));
        };
        for (let j=0;j<5;j++) {
          const low=point(j,false),next=point(j+1,false),up=point(j,true),last=point(j+1,true);
          b.triangle(base,low,next);
          b.quad(low,up,last,next);
          b.triangle(top,last,up);
        }
      }
    }
    function bed(x:number,z:number,w:number,d:number) {
      box(m.white,f,x,-.031,z,w,.27,d);
      box(m.turf,f,x,.137,z,w-.36,.122,d-.36);
      for (const s of signs) box(m.leaf,f,x,.29,z+s*(d/2-.53),w-.61,.33,.66);
    }
    bed(-65.5,-31.12,10.71,72.41);
    bed(-9.8,-82.33,109.6,7.83);
    bed(12.9,39.02,42.83,2.57);
    for (let i=0;i<8;i++) tree(-65.3+1.9*Math.sin(i*1.94),-62+i*8.73,7.87+random()*3.8,3.59);
    for (let i=0;i<9;i++) tree(-59.7+i*12.45,-82.1,8.38+random()*3.96,3.75);
    for (const [x,z] of [[-68.9,11.35],[-69.2,20.23],[-68.85,33.51],[-14.12,34.8],[12.68,34.25],[28.24,22.65],[32.49,25.17]]) {
      if (x < 0) drum(m.white,f,x,z,grade,.28,1.88,1.88,9);
      tree(x,z,5.72+random()*1.61,2.51);
    }
    for (const s of signs) {
      for (let j=0;j<6;j++) {
        const x=s*(8.72+j*5.3);
        box(m.dark,f,x,.238,16.92,.26,.8,.265);
        box(m.lamp,f,x,.703,16.92,.261,.135,.266);
        box(m.dark,f,x,.817,16.92,.303,.095,.308);
      }
    }
    for (const [x,z] of [[-58.2,9.5],[-58.2,-18.5],[-58.2,-48.5],[-49.5,-76],[27,-76],[33.4,16.9]]) {
      drum(m.dark,f,x,z,grade,5.13,.093,.066,6);
      drum(m.lamp,f,x,z,5.13,5.46,.249,.261,6);
      drum(m.dark,f,x,z,5.46,5.61,.303,.139,6);
    }
    for (const batch of Object.values(m)) batch.flush();
    return group();
  },
};
