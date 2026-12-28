import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { between, block, length, onFace, panel, removeCollinearCaps, type Face, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// East of the south lane mouth, facing Yangshupu Road. The way has no
// building height, house number or retail tag. The historical account
// records two brick-and-timber storeys. The red roof and off-centre fire
// break are visible from above. Facade divisions and lighting are estimates.
// https://www.openstreetmap.org/way/1371845615
// https://blog.sina.com.cn/s/blog_5d1bdf480102w2n8.html
// https://www.shhk.gov.cn/xwzx/002006/20190508/7199b7c0-1af5-4569-b321-b3e6f25eeab3.html
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214187/439103

type Mat = THREE.Material;
type Slot = [x: number, bottom: number, width: number, top: number];

export const bankU06: ShanghaiSite = {
  key: 'bankU06', ways: [1371845615],
  build(lots, material) {
    const {g, finish, outline, group} = block('Yangshupu Road east terrace', [900.55,18.9], lots, material);
    const ring=outline(1371845615);
    const [nw,sw,se,ne]=ring, w=length(sw,se), half=w/2;
    const depth=11.89;
    // The eastern gable runs diagonally. Interpolate both measured long
    // edges to keep the sloping roof, gables and all reveals coincident.
    const plot: Face = (x,y,z=0) => {
      const t=x/w+.5;
      const [u,v]=between(between(sw,se,t),between(nw,ne,t),-z/depth);
      return [u,y,v];
    };
    const west=-half+.342, east=half-.32, joint=-1.465;
    const frontLine=.536, rearLine=depth-.34, ridge=6.588;
    const road: Face=(x,y,d=0)=>plot(x,y,d-frontLine);
    const lane: Face=(x,y,d=0)=>plot(-x,y,-rearLine-d);
    const end: Face=(x,y,d=0)=>plot(d,y,-x);
    const both = [-1,1] as const;
    const sill=3.525, eave=7.067, peak=9.513;

    const brick=exteriorFinish(finish('pale blue brick',0x9ea7a4,.027,.82,.104),'brick');
    const clay=exteriorFinish(finish('weathered red pans',0x965342,.041,.78,.043),'tile');
    const red=heritageFinish(finish('brick details',0xa96046,.035,.79,.098),'brick');
    const trim=heritageFinish(finish('limestone',0xd3c8b6,.061,.744,.181),'granite');
    const wood=heritageFinish(finish('chestnut frames',0x593939,.047,.656,.052),'wood');
    const iron=finish('iron and gutters',0x30383a,.363,.52,.047);
    const teal=heritageFinish(finish('shutter paint',0x385856,.072,.639,.086),'wood');
    const glass=heritageFinish(finish('dark rooms',0x425561,.246,.229,.061),'window');
    const lit=heritageFinish(finish('curtained rooms',0xb79573,.109,.32,.881),'window');
    const box=(f:Face,m:Mat,x:number,y:number,d:number,width:number,height:number,thickness:number)=>
      panel(g,f,[width,height,thickness],[x,y,d],m);
    const sheet=(f:Face,m:Mat,x:number,y:number,d:number,width:number,height:number)=>
      onFace(g,f,new THREE.PlaneGeometry(width,height).translate(x,y,d),m);
    function solid(f:Face,m:Mat,points:Plan,offset:number,thickness:number,slots:Slot[]=[]) {
      const shell=new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));
      for(const [x,base,width,top] of slots) {
        const path=new THREE.Path();
        path.moveTo(x-width/2,base);
        path.lineTo(x-width/2,top);
        path.lineTo(x+width/2,top);
        path.lineTo(x+width/2,base);
        path.closePath();
        shell.holes.push(path);
      }
      const mesh=new THREE.ExtrudeGeometry(shell,{depth:thickness,bevelEnabled:false});
      removeCollinearCaps(mesh);
      onFace(g,f,mesh.translate(0,0,offset),m);
    }

    // Real openings with a recessed light layer, hardwood side jambs and
    // slender muntins. The street windows project over the ground-floor
    // doorways. Keep every projection inside the surveyed road frontage.
    function window(f:Face,slot:Slot,lights:number,warm:boolean,project=false) {
      const [x,base,width,top]=slot;
      const y=(base+top)/2, h=top-base;
      const d=project ? .204 : -.128;
      if(project) {
        box(f,wood,x,y,.03,width+.446,h+.56,.136);
        for(const s of both) {
          box(f,wood,x+s*(width+.113)/2,y,.16,.18,h+.353,.383);
          box(f,wood,x,y+s*(h+.124)/2,.171,width+.431,.178,.451);
        }
        const skew:Face=(u,v,q=0)=>f(u,v-.287*q,q);
        box(skew,clay,x,top+.334,.184,width+.583,.123,.522);
        for(const s of both) {
          g.beam(f(x+s*width*.423,base-.601,-.017),f(x+s*width*.423,base-.205,.343),.105,wood);
        }
      }
      box(f,warm?lit:glass,x,y,d-.054,width+.014,h+.011,.085);
      for(let i=0;i<=lights;i++) {
        const jamb=i===0||i===lights;
        box(f,project?wood:teal,x+width*(i/lights-.5),y,d+.018,jamb ? .083 : .049,h+.035,.103);
      }
      for(const t of [0,.624,1]) box(f,project?wood:teal,x,base+t*h,d+.025,width+.095,.071,.123);
      for(const t of [.296,.811]) sheet(f,wood,x,base+t*h,d+.032,width,.035);
      if(!project) {
        box(f,trim,x,base-.036,-.013,width+.268,.122,.334);
        box(f,red,x,top+.077,-.028,width+.286,.173,.181);
      } else {
        for(let i=0;i<lights;i++) {
          const u=x+width*((i+.5)/lights-.5);
          box(f,iron,u,base-.151,.396,width/lights-.088,.049,.018);
        }
      }
    }

    // Shallow segmental brick arches with a stone tympanum between
    // the door lintel and the radiating bricks.
    function entrance(f:Face,x:number) {
      const y=.158, w=1.322;
      for(const s of both) {
        const u=x+s*.331;
        box(f,wood,u,1.231,-.139,.671,2.186,.118);
        box(f,iron,u,1.139,-.064,.538,1.653,.046);
        for(const [h,r] of [[.698,.647],[1.558,.731]])
          box(f,wood,u,h,-.037,.448,r,.053);
        box(f,iron,x+s*.115,1.233,-.009,.081,.263,.068);
        const jamb=x+s*.755;
        box(f,trim,jamb,1.441,-.039,.196,2.664,.337);
        box(f,trim,jamb,.342,.017,.294,.492,.383);
        box(f,red,jamb,2.612,.042,.339,.148,.296);
      }
      box(f,trim,x,y-.026,.061,w+.564,.164,.476);
      box(f,glass,x,2.536,-.156,w+.062,.474,.072);
      for(const k of [-1,0,1]) box(f,teal,x+k*.327,2.532,-.113,.054,.513,.057);
      box(f,wood,x,2.312,-.067,w+.076,.091,.166);
      box(f,trim,x,2.803,.014,1.96,.167,.321);
      const head=(u:number)=>2.891+.203*(1-u*u);
      const edge=(i:number,extra:number):[number,number]=>{
        const t=i/5.5-1;
        return [x+t*(.903+extra*.065),head(t)+.142*extra];
      };
      const fan:Plan=Array.from({length:12},(_,i)=>edge(i,0));
      solid(f,trim,[[x-.897,2.85],...fan,[x+.897,2.85]],-.081,.17);
      solid(f,red,[[x-.257,2.976],[x,3.054],[x+.257,2.976],[x,2.908]],.071,.055);
      for(let j=0;j<11;j++) {
        const height=j===5?1.29:1;
        solid(f,j===5?trim:red,[edge(j+.029,0),edge(j+.029,height),edge(j+.971,height),edge(j+.971,0)],
          -.097,j===5 ? .295 : .246);
      }
    }

    const face:Slot[]=[], back:Slot[]=[];
    for(const [a,b] of [[west,joint],[joint,east]]) {
      const pitch=(b-a)/3;
      for(let i=0;i<3;i++) {
        const x=a+pitch*(i+.5), n=i+(a===west?0:3), s=n%2?1:-1;
        const door=x+s*pitch*.235;
        const living:Slot=[x-s*pitch*.18,.971,pitch*.344,2.729];
        const loft:Slot=[x,4.142,pitch*.673,6.399];
        face.push([door,.147,1.34,2.803],living,loft);
        entrance(road,door);
        window(road,living,3,n===1||n===5);
        window(road,loft,n<3?5:6,n===0||n===2||n===3,true);
        const stair:Slot=[-x,4.061,1.733,6.034];
        const kitchen:Slot=[-x+.604,1.232,1.279,2.648];
        back.push(stair,kitchen);
        window(lane,stair,3,n===1||n===4);
        window(lane,kitchen,2,n===2||n===5);
        const u=-x-1.038;
        back.push([u,.112,1.033,2.517]);
        box(lane,teal,u,1.291,-.107,1.089,2.472,.122);
        box(lane,trim,u,.101,-.025,1.262,.139,.376);
        box(lane,glass,u,1.977,-.039,.843,.746,.043);
        box(lane,teal,u,1.948,-.011,.88,.064,.051);
        box(lane,iron,u-.334,1.123,-.033,.045,.227,.066);
      }
    }
    const basement=-.462;
    g.extrude({points:ring},basement,.548,trim);
    for(const s of both) {
      const f=s===1?road:lane;
      const left=(s===1?west:-east)+.143, right=(s===1?east:-west)-.143;
      solid(f,brick,[[left,-.124],[right,-.124],[right,eave],[left,eave]],-.244,.244,s===1?face:back);
      const mid=(left+right)/2, run=right-left;
      box(f,red,mid,sill-.091,.017,run,.174,.152);
      box(f,trim,mid,sill+.034,.041,run,.118,.193);
      box(f,wood,mid,eave-.196,.036,run,.237,.195);
      box(f,trim,mid,eave-.139,.016,run,.122,.224);
      box(f,red,s*joint,sill,.028,.301,7.018,.173);
    }

    // The triangular gables have small timber attic louvres. On the west
    // keep a clear path down service way 450306851 to Yangshupu Road.
    for(const s of both) {
      const side:Face=(u,y,d=0)=>plot((s===1?east:west)+s*d,y,-s*u);
      const openings:Slot[]=[[s*4.062,.99,1.324,2.69],[s*8.613,4.253,1.461,6.126]];
      const l=frontLine-.018, r=rearLine+.018;
      solid(side,brick,[[s*l,-.182],[s*r,-.182],[s*r,eave],[s*ridge,peak],[s*l,eave]],
        -.218,.218,openings);
      openings.forEach((cut,i)=>window(side,cut,2,i===0&&s===1));
      const centre=s*(l+r)/2;
      box(side,trim,centre,sill,.031,r-l,.136,.141);
      box(side,red,centre,eave-.155,.01,r-l,.178,.093);
      box(side,iron,s*ridge,7.886,.024,1.254,.799,.111);
      for(let j=-2;j<=2;j++) box(side,wood,s*ridge,7.895+j*.139,.082,1.218,.066,.103);
      box(side,trim,s*ridge,7.431,.035,1.464,.135,.196);
      box(side,red,s*ridge,8.318,.015,1.469,.131,.121);
      for(const d of [l+.271,r-.271]) for(let j=0;j<8;j++) {
        box(side,red,s*d,.396+j*.884,.011,j%2 ? .516 : .328,.239,.071);
      }
    }

    // The rear slope is shorter. Continuous raised party walls break the
    // terrace into the two large roof fields visible on the aerial image.
    const lip=.099, toe=depth-.113;
    const height=(d:number)=>peak-(peak-eave)*(d-ridge)/(d<ridge?frontLine-ridge:rearLine-ridge);
    function cap(x:number,width:number,lo:number,hi:number,m:Mat) {
      const a=height(lip), b=height(toe);
      solid(end,m,[[lip,a+lo],[ridge,peak+lo],[toe,b+lo],[toe,b+hi],[ridge,peak+hi],[lip,a+hi]],
        x-width/2,width);
    }
    cap((west+east)/2,east-west-.061,-.136,.033,clay);
    for(const x of [west+.024,joint,east-.024]) {
      cap(x,.202,-.089,.267,brick);
      cap(x,.262,.247,.343,trim);
    }
    const pans=new Members(g,clay);
    for(const [a,b] of [[west+.176,joint-.15],[joint+.15,east-.176]]) {
      const count=Math.round((b-a)/.257);
      for (const s of both) {
        const edge=s===1?toe:lip;
        for(let k=0;k<count;k++) {
          const u=a+(b-a)*(k+.5)/count;
          const v=(i:number,d:number)=>plot(u+i*.063,height(d)+(i===0 ? .118 : .027),-d);
          const lo=Math.min(ridge,edge), hi=Math.max(ridge,edge);
          for(const i of [-1,0]) pans.quad(v(i,lo),v(i+1,lo),v(i+1,hi),v(i,hi));
          pans.triangle(v(s,edge),v(-s,edge),v(0,edge));
        }
      }
    }
    pans.flush();
    box(plot,clay,(west+east)/2,peak+.078,-ridge,east-west,.218,.384);
    for(const d of [lip,toe]) {
      const h=height(d);
      box(plot,wood,(west+east)/2,h-.113,-d,east-west+.086,.224,.128);
      // Seat each gutter against the fascia. The outer flange stays
      // inside the lot on the short east return as well.
      box(plot,iron,(west+east)/2,h-.178,-d+(d===lip ? .019 : -.019),east-west+.123,.144,.131);
    }

    // Downpipes are fixed only to the masonry piers. Their short offsets
    // turn under the red tiled overhang rather than across the casements.
    const pipes=new Members(g,iron);
    for (const s of both) {
      const f=s===1?road:lane;
      const h=height(s===1?lip:toe), d=s===1?frontLine-lip:toe-rearLine;
      for(const x of [west+.273,joint+.167,east-.274]) {
        const u=s*x;
        pipes.chain([f(u,.071,.18),f(u,6.351,.18),f(u,h-.194,d+.024),f(u,h-.094,d+.024)],.098,6);
        for(const y of [.337,2.981,5.873]) box(f,iron,u,y,.083,.169,.062,.249);
      }
    }
    pipes.flush();
    return group();
  },
};
