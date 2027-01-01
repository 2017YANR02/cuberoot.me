import { block, counterclockwise, front, length, sides, type Face, type Point } from './space-shanghai-block';
import { civicFinishes } from './space-shanghai-civic-materials';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { box } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// North bank of Chunshengang. The first four blocks have a pair of stair
// projections, the lower pitched roofs inland follow rectangular outlines.
// Each record stores the OSM way, surveyed roof height and estimated floors.
type Roof = [way:number,height:number,storeys:number];
export const huabinXitaiCorner = redRoofs('huabinXitaiCorner',[-4986,12095],[
  [865171520,20.1,6],[865171521,19,6],[865171509,20,6],[865171510,19.9,6],
]);
export const huabinXitaiQuay = redRoofs('huabinXitaiQuay',[-4918,12102],[
  [865171522,19.3,6],[865171512,11.3,3],[865171513,13.3,4],[865171514,13.4,4],
  [865171523,13.8,4],[865171524,11.1,3],[865171525,13.4,4],
]);
function redRoofs(key:string,center:Point,roofs:Roof[]):ShanghaiSite {
  const build:ShanghaiSite['build']=(lots,material)=>{
    const { g, finish, group, outline } = block(key,center,lots,material);
    const civic = civicFinishes(finish);
    const wall = new Members(g,finish('Pale render',0xe9e0d2,.044,.812,.041));
    const rose = new Members(g,finish('Salmon bands',0xc48b77,.053,.814,.035));
    const cap = new Members(g,civic('light-concrete'));
    const steel = new Members(g,civic('grey-zinc'));
    const sash = new Members(g,civic('aluminium-edge'));
    const tile = new Members(g,exteriorFinish(finish('Red pantiles',0x984538,.035,.86,.034),'tile'));
    const glass = new Members(g,curtain(finish('Apartment glazing',0x526b73,.21,.267,.001),'apartment'));
    const doors = new Members(g,curtain(finish('Stair entrances',0x577078,.23,.25,.001),'entrance'));

    function window(f: Face,x: number,y: number,w: number,h: number,j: number,i: number,bay=false) {
      const back = bay ? .412 : .046, panes = bay ? 4 : 2;
      const l = x-w/2, r = x+w/2;
      if (bay) box(cap,f,x,y+h/2,.189,w+.171,h+.15,.398);
      sheet(steel,f,y-.049,y+h+.05,l-.059,r+.059,back);
      sheet(glass,f,y,y+h,l,r,back+.017,j*5,i,j*5+panes,i+1);
      sheet(sash,f,y+h*.742,y+h*.742+.041,l,r,back+.04);
      for (let k=1;k<panes;k++) {
        const u = l+w*k/panes;
        sheet(sash,f,y,y+h,u-.022,u+.022,back+.036);
      }
      box(cap,f,x,y-.079,back*.5+.012,w+.214,.086,back+.162);
    }

    // The bridge view shows separate condensers on the pale bands below
    // the enclosed balconies. Vary their placement without identifying units.
    function condenser(f:Face,x:number,y:number,d:number) {
      box(cap,f,x,y,d+.139,.753,.471,.313);
      const rim=(i:number)=>f(x-.087+.191*Math.cos(i*Math.PI/4),y+.191*Math.sin(i*Math.PI/4),d+.306);
      for(let k=0;k<8;k++) steel.triangle(f(x-.087,y,d+.306),rim(k),rim(k+1));
      sheet(sash,f,y-.033,y+.033,x-.12,x-.054,d+.315);
      sheet(steel,f,y-.095,y+.104,x+.252,x+.279,d+.308);
    }

    for (const [way,mappedHeight,storeys] of roofs) {
      const plan = counterclockwise(outline(way));
      const tall = storeys===6, height = lots.get('way/'+way)?.height ?? mappedHeight;
      const eave = height-(tall ? 1.87 : 1.36), pitch = (eave-.41)/storeys;
      g.extrude({points:plan},-.19,eave+.19,wall.material);
      // Select the south face by its east-west extent. In the rectangular
      // rows the opposite edge can be just as long, or even slightly longer.
      const westward = (i: number) => plan[i][0]-plan[(i+1)%plan.length][0];
      const south = plan.reduce((best,_,i) => westward(i)>westward(best) ? i : best,0);
      const a = plan[south], b = plan[(south+1)%plan.length], face = front(a,b), span = length(a,b);
      const along = ([x,z]: Point) => ((x-b[0])*(a[0]-b[0])+(z-b[1])*(a[1]-b[1]))/span;
      const depth = ([x,z]: Point) => ((x-b[0])*(a[1]-b[1])-(z-b[1])*(a[0]-b[0]))/span;
      const rear = Math.max(...plan.map(depth))+.22, mid = rear/2;
      const half = span/2+.24, ridge = half-2.8;
      const crest = (s: number) => face(s*ridge,height-.074,-mid);
      const edge = (s: number,v: number) => face(s*half,eave+.108,v);
      for (const s of [-1,1]) {
        const v = s>0 ? .25 : -rear;
        tile.quad(edge(-s,v),edge(s,v),crest(s),crest(-s));
        tile.triangle(edge(s,v),edge(s,s>0 ? -rear : .25),crest(s));
        box(rose,face,0,eave-.016,v,half*2,.247,.134);
        box(cap,face,s*(half-.162),eave-.052,-mid, .335,.298,rear+.28);
      }
      tile.strut(crest(-1),crest(1),.155,6);
      if(tall)for(let i=-1;i<=1;i++) {
        const u=i*span*.253;
        box(wall,face,u,eave+.708,-1.96,1.635,.842,1.983);
        box(tile,face,u,eave+1.16,-1.96,1.864,.12,2.261);
        sheet(steel,face,eave+.552,eave+1.051,u-.61,u+.61,-.95);
        for(let j=0;j<4;j++)sheet(sash,face,eave+.596+j*.111,eave+.63+j*.111,u-.581,u+.581,-.937);
      }
      // The northwest projection of the northern building sits beyond
      // the main roof plane. Cover just this measured stairwell return.
      const overhang = -Math.min(...plan.map(along));
      if (overhang>.4) {
        const l = -span/2-overhang-.18;
        box(tile,face,l+overhang/2,eave+.033,-rear+2.68,overhang+.17,.13,5.42);
      }
      sides(plan,(start,end,index,w) => {
        const f = front(start,end), normal = f(0,0,1)[2]-f(0,0)[2];
        box(cap,f,0,.294,.03,w,.48,.095);
        box(rose,f,0,eave-.37,.042,w,.17,.111);
        if (w < 2.4) return;
        const back = normal < -.7, gable = Math.abs(normal)<.7;
        // Along Longwu the stair returns have glass at the outer corners
        // with a narrow vertical opening set back between the two stacks.
        if(tall && gable && plan.length>4 && w>4.66) {
          const direction=f(0,0,1)[0]<f(0,0)[0] ? 1 : -1;
          const rear=w<6, bay=direction*(rear?-1:1)*(w/2-1.49);
          const stair=direction*(w/2-.82);
          if(rear) sheet(rose,f,.491,eave-.291,stair-.81,stair+.81,.019);
          for(let i=0;i<storeys;i++) {
            const y=.329+i*pitch;
            window(f,bay,y+.73,2.51,1.728,0,i,true);
            box(wall,f,bay,y+.292,.178,2.692,.541,.416);
            if(rear)window(f,stair,y+.847,.796,1.29,1,i);
            if(!rear && i>0 && (i+way)%3===0) condenser(f,bay+.67*direction,y+.217,.395);
          }
          sash.strut(f(-direction*(w/2-.11),.36,.122),f(-direction*(w/2-.11),eave-.1,.122),.093,6);
          return;
        }
        const count = index===south && tall ? (w>40 ? 12 : 10) : gable ? (w>6 ? 2 : 1) : Math.round(w/3.95);
        const step = w/count;
        for (let j=0;j<count;j++) {
          const x = (j+.5)*step-w/2;
          const enclosed = tall && index===south && (way===865171521 || way===865171522);
          const bay = tall && index===south && (enclosed || j===0 || j===count-1 || Math.abs(j+.5-count/2)<1);
          const stair = back && (w<10 ? j===0 : plan.length===4 && (j===2 || j===count-3));
          if (bay || stair) sheet(rose,f,.546,eave-.535,x-step*.418,x+step*.418,.018);
          if (stair) {
            sheet(doors,f,.094,2.32,x-.81,x+.81,.056,0,0,2,1);
            box(cap,f,x,2.412,.392,2.101,.174,.892);
            box(steel,f,x,1.11,.079,.053,2.032,.049);
          }
          for (let i=stair ? 1 : 0;i<storeys;i++) {
            const y = .329+i*pitch;
            const width = enclosed ? step-.326 : Math.min(step*.74,bay ? 2.59 : stair ? .91 : 1.657);
            window(f,x,y+(bay ? .714 : .814),width,bay ? 1.801 : 1.494,j,i,bay);
            if (bay) box(wall,f,x,y+.292,.191,width+.216,.548,.422);
            if (index===south && i>0 && (j*7+i*3+way)%(enclosed ? 5 : 11)<(enclosed ? 3 : 2))
              condenser(f,x+step*((j+i)%2 ? .245 : -.245),y+.248,bay ? .411 : .068);
          }
        }
        if (gable && w>=5) {
          for (let i=1;i<storeys;i++) box(rose,f,0,.29+pitch*i,.044,w,.154,.094);
          sash.strut(f(w/2-.095,.365,.136),f(w/2-.095,eave-.114,.136),.098,6);
        }
      });
    }
    for (const m of [wall,rose,cap,steel,sash,tile,glass,doors]) m.flush();
    return group();
  };
  return {key,ways:roofs.map(([way])=>way),build};
}
