import { block, front, length, offsetPoint, type Face, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import { box, pane, reveal } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Yaohua Jingyao 11-3, 10# on the planning drawing, east of the small pavilion.
// https://www.openstreetmap.org/way/1315336996
// https://m.thepaper.cn/newsDetail_forward_20726287 (plan, aerial and retail court)
// https://notice.10jqka.com.cn/api/pdf/cea23689be182348.pdf#page=73 (adjacent low building)
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214328/439051
// The roof has two north-south planting strips. The opening pattern, exposed
// aluminium fins, entrances, lighting and fittings are estimates for this lot.
const way = 1315336996;
const grade = .21, slab = 4.69, roof = 9.17;
const signs = [-1,1] as const;

export const bankX11: ShanghaiSite = {
  key: 'bankX11', ways: [way],
  build(lots, material) {
    const {g,outline,finish,group} = block('Jingyao courtyard pavilion',[-2490,9244],lots,material);
    const plan = outline(way);
    const [nw,ne,se,sw] = plan;
    const east = front(ne,se), west = front(sw,nw), south = front(se,sw), north = front(nw,ne);
    const pale = new Members(g, exteriorFinish(finish('Limestone reveals',0xdad8cd,.073,.68,.068),'cladding'));
    const dark = new Members(g, finish('Dark anodized frames',0x30353a,.42,.357,.022));
    const nickel = new Members(g, finish('Natural aluminium',0x92989a,.48,.313,.061));
    const clear = new Members(g, regentGlass(finish('Court glazing',0x83a4b2,.26,.185)));
    const slate = new Members(g, finish('Blue slate panels',0x485967,.24,.351,.067));
    const timber = new Members(g, finish('Beech lining',0xa58368,.05,.58,.142));
    const light = new Members(g, finish('Linen shades',0xead7b7,.071,.71,.48));
    const lamps = new Members(g, finish('Gallery lights',0xffdeb2,.094,.38,1.16));
    const sedum = new Members(g, finish('Planted roof',0x6e784f,.042,.82,.021));
    const loop = [sw,...plan,nw];
    const inset = (d:number):Plan => plan.map((_,i)=>offsetPoint(loop,i+1,d));
    g.extrude({points:plan},-.61,grade+.61,pale.material);
    g.extrude({points:inset(.56)},slab-.31,.31,nickel.material);
    g.extrude({points:plan},roof-.34,.34,nickel.material);
    g.extrude({points:plan,holes:[inset(.215)]},roof,.43,pale.material);
    g.extrude({points:inset(.235)},roof,.134,sedum.material);

    // Vertical mullions are in front of a second row of warm and shaded
    // rooms. At the doors the return extends across the recessed threshold.
    function room(f:Face,l:number,r:number,up:boolean,id:number,entry=false) {
      const w = r-l, mid = (l+r)/2, lit = id%5<2||entry;
      const low = up?slab+.56:grade, high = up?roof-.62:slab-.81;
      const depth = up?2.04:2.68;
      const glass = entry?-1.38:up?-.27:-.52;
      const n = entry?4:Math.max(3,Math.round(w/1.61));
      reveal(dark,f,l,r,low,high,-depth,-.09,up);
      pane(lit?timber:slate,f,l,r,low,high,-depth);
      pane(clear,f,l,r,low,high,glass);
      for(let j=0;j<=n;j++){
        const u=l+j*w/n;
        dark.strut(f(u,low,glass+.042),f(u,high,glass+.042),.064,4,.125);
        if(j===n)continue;
        if(lit&&j!==(id%n)) {
          const down=(j+id)%3===1?1.22:.58;
          pane(light,f,u+.087,u+w/n-.087,high-down,high-.05,glass-.243);
        }
      }
      box(dark,f,mid,high-.76,glass+.049,w,.064,.14);
      box(nickel,f,mid,low+.069,glass+.025,w,.122,.177);
      if (entry) {
        for(const sign of signs) {
          const x = mid+sign*w/4;
          box(nickel,f,x,low+1.31,glass+.122,.082,2.62,.115);
          nickel.strut(f(mid+sign*.112,.92,glass+.196),f(mid+sign*.112,1.92,glass+.196),.044,6);
        }
        box(nickel,f,mid,low+2.57,glass+.109,w/2+.12,.073,.135);
        box(pale,f,mid,.102,.31,w,.18,1.12);
        box(nickel,f,mid,-.002,1.01,w,.147,.36);
      }
      if(lit) {
        box(lamps,f,mid,high-.1,-depth+.43,w-.7,.054,.11);
        if(entry) {
          box(timber,f,mid+1.45,.7,-2.24,2.19,.96,.42);
          box(pale,f,mid+1.45,1.21,-2.217,2.32,.073,.48);
        } else {
          box(timber,f,mid,low+.47,-depth+.68,w*.54,.11,.48);
          for(const sign of signs) box(dark,f,mid+sign*w*.222,low+.225,-depth+.69,.082,.45,.34);
          box(light,f,mid-w*.13,low+.67,-depth+.28,1.76,.61,.102);
        }
      }
    }

    // The planted interior court is on the east. The west side faces the
    // much narrower service path and the projecting fins of the other hall.
    function gallery(f:Face,span:number,court:boolean) {
      const count=8, pitch=(span-1.32)/count;
      const entry=court?2:5;
      box(dark,f,0,slab-.21,-.28,span-.45,1.27,.64);
      box(nickel,f,0,slab+.484,-.195,span-.46,.152,.6);
      box(nickel,f,0,roof-.385,-.189,span-.47,.47,.59);
      for (let i=0;i<=count;i++) {
        const x=-span/2+.66+i*pitch;
        const end=i===0||i===count, portal=i===entry||i===entry+1;
        const w=end?1.32:portal?.57:.38;
        const reach=portal?.66:court?.21:.075;
        box(pale,f,x,4.568,(reach-.79)/2,w,8.715,.79+reach);
        if(i===count)continue;
        const l=x+w/2, r=x+pitch-(i===count-1?.66:i===entry-1||i===entry?.285:.19);
        const mid=(l+r)/2;
        const id=(court?0:21)+i;
        if (!court&&(i===0||i===1||i===7)) {
          box(pale,f,mid,2.17,-.27,r-l,3.92,.68);
          for(const sign of signs) {
            const u=mid+sign*(r-l)*.225;
            box(dark,f,u,2.08,.088,2.39,2.75,.13);
            for(let k=0;k<13;k++) nickel.strut(f(u-1.13,.88+k*.199,.157),f(u+1.13,.88+k*.199,.157),.059,4,.106);
          }
        } else room(f,l,r,false,id,i===entry);
        if (!court&&(i===0||i===6)) {
          box(pale,f,mid,6.83,-.23,r-l,3.41,.54);
          box(slate,f,mid,7.01,.052,r-l-1.51,1.91,.088);
          for(const sign of signs) box(dark,f,mid+sign,7.01,.128,.064,1.89,.073);
        } else room(f,l,r,true,id+11);
        if (i===entry) {
          box(pale,f,mid,4.37,.34,r-l+.61,.27,2.59);
          box(nickel,f,mid,4.206,.32,r-l+.54,.077,2.49);
          for(let k=-2;k<=2;k++)box(lamps,f,mid+k*1.18,4.152,1.18,.61,.038,.098);
        }
        if(court&&(i===0||i===3||i===4||i===7)) {
          // Groups of external blades, with a narrow gap at the head.
          for(let k=0;k<6;k++) {
            const u=l+.32+k*.355;
            nickel.strut(f(u,5.17,.273),f(u,8.62,.273),.091,4,.487);
          }
          for(const y of [5.18,8.58]) box(dark,f,l+1.235,y,.102,2.2,.071,.32);
        }
      }
    }
    gallery(east,length(ne,se),true);
    gallery(west,length(sw,nw),false);

    // South end facing the cross path has a two-storey limestone frame
    // around the glass entrance. The north stair and plant are screened.
    function endWall(f:Face,span:number,main:boolean) {
      const h = span/2;
      for(const sign of signs)box(pale,f,sign*(h-.745),4.706,.088,1.49,9.005,1.41);
      box(pale,f,0,8.98,.155,span+.14,1.11,1.54);
      box(dark,f,0,4.574,-.38,span-2.98,1.34,.78);
      for(let i=-1;i<2;i++) {
        const pitch = (span-2.98)/3, x = pitch*i;
        const l=x-pitch/2+(i>-1?.148:0), r=x+pitch/2-(i<1?.148:0);
        if(i<1) box(nickel,f,x+pitch/2,4.32,-.179,.298,8.25,.47);
        if(main||i!==0) {
          room(f,l,r,false,main?6+i:35+i,main&&i===0);
          room(f,l,r,true,main?10+i:28+i);
        } else {
          box(nickel,f,x,4.49,-.41,r-l,8.58,.84);
          box(slate,f,x,1.63,.05,2.78,2.85,.114);
          for(let j=0;j<17;j++)box(dark,f,x,5.08+j*.189,.088,r-l-.59,.086,.135);
        }
      }
      if(main) {
        box(pale,f,0,4.07,.39,6.66,.212,2.982);
        box(nickel,f,0,3.932,.49,6.45,.104,2.665);
        for (const s of signs) {
          box(lamps,f,1.28*s,3.862,1.34,1.81,.06,.108);
          box(nickel,f,s*3.16,2.035,.996,.139,3.8,.174);
          box(pale,f,s*6.09,.236,1.02,4.87,.52,1.24);
          box(sedum,f,s*6.08,.519,1.046,4.64,.154,1.071);
          for(let k=0;k<5;k++) {
            const x=s*(4.24+k*.884);
            box(timber,f,x,.62,1.61,.79,.102,.41);
          }
        }
      }
    }
    endWall(south,length(se,sw),true);
    endWall(north,length(nw,ne),false);
    box(pale,south,.39,9.359,-27.47,.85,.13,54.45);
    box(nickel,south,0,9.354,-48.52,19.69,.114,1.11);
    box(nickel,south,-6.42,9.85,-50.68,5.28,1.2,2.33);
    for(const s of signs) {
      const x=-6.42+s*1.247;
      box(dark,south,x,10.478,-50.68,1.92,.098,1.83);
      for(let i=0;i<9;i++)box(nickel,south,x,10.55,-51.48+.2*i,1.8,.044,.05);
    }
    for(const m of [pale,dark,nickel,clear,slate,timber,light,lamps,sedum])m.flush();
    return group();
  },
};
