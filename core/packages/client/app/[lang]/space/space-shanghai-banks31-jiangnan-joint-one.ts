import { printSign } from './space-bund-chen-square-inscriptions';
import type { Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { footing, signs, yard } from './space-shanghai-banks31-jiangnan-kit';
import { roofHeight, shedRoof, type Shed } from './space-shanghai-banks31-jiangnan-shed';
import { designAngle, designLot, designOrigin } from './space-shanghai-banks31-jiangnan-ubpa-plan';

// Former case pavilion B1. Tianhua's completed Shanghai Design Center South
// shows the arched end, three narrower trusses and three black roof boxes.
// https://www.thape.com/news/82
// https://www.thape.com/news_images/82/_10A4933_pd_%E5%89%AF%E6%9C%AC.jpg
export const designCentre: ShanghaiSite = {
  key:'bansongDesignCentre', ways:[designLot],
  build(lots,material,font) {
    const k=yard('Shanghai Design Center South',designOrigin,lots,material);
    const {g,paint,box,foundation}=k;
    const survey=k.axes([0,0],[Math.cos(designAngle),Math.sin(designAngle)]);
    const points=survey.plan(designLot);
    if (points.length!==6) throw new Error('Recheck B1 south loading recess');
    const clay=paint('Sand coloured clay',0xcdb28e,.063,.701,.092,'cladding');
    const reveals=paint('Clay joints',0x9a7e61,.059,.729,.074);
    const roof=paint('Champagne standing seam',0xd8c6a8,.198,.544,.107,'terrace');
    const flashing=paint('Flashed ridges',0xb5a68f,.373,.512,.126,'aluminium');
    const concrete=paint('Flamed granite',0x7f7b72,.087,.657,.096,'promenade');
    const black=paint('Black lacquer panels',0x282a31,.377,.231,.059,'cladding');
    const dark=paint('Dark framing',0x20232a,.439,.461,.065);
    const glass=paint('Plaza glass',0x46616e,.433,.197,.043,'glass');
    const high=paint('Study windows',0x4f6472,.486,.211,.039);
    curtain(high.material,'foyer');
    const rail=paint('Low iron balustrade',0x869796,.475,.192,.015);
    architecturalGlass(rail.material);
    const letters=paint('Silver lettering',0xe1ded6,.468,.36,.382);
    const light=paint('Portal strip',0xffda9c,.159,.415,1.921);
    const w=points[2][0], d=points[1][1], notch=points[5][0], step=points[5][1];
    const eave=13.371;
    g.extrude({points},footing,eave-footing,clay.material);
    const south:Face=(u,y,v=0)=>[u,y,d+.038+v];
    const north:Face=(u,y,v=0)=>[w-u,y,-v];
    const west:Face=(u,y,v=0)=>[-.081-v,y,u];
    const east:Face=(u,y,v=0)=>[w+.027+v,y,d-u];

    // Strip out the roof between the old trusses over the inner court.
    // The visible terrace has a dark floor, keeping the ground footprint solid.
    const spans=[0,16.552,32.981,49.264,w];
    const bays=spans.slice(1).map((right,i): Shed=>({
      left:spans[i],right,eave,peak:[17.396,18.083,18.117,18.531][i],curved:i===3,
    }));
    const materialSet={end:clay,roof,seam:reveals,flashing};
    const court0=44.691,court1=56.921;
    const first=bays[0],back=-.063,front=d+.088;
    shedRoof(first,materialSet,back,step+.069,0,notch);
    shedRoof(first,materialSet,back,front,notch,first.right);
    const edge=roofHeight(first,notch);
    // Return the cut gable at the inset loading bay.
    clay.quad([notch,edge,step],[notch,eave-.048,step],[notch,eave-.048,d],[notch,edge,d]);
    for (const bay of bays.slice(1,3)) {
      shedRoof(bay,materialSet,back,court0);
      shedRoof(bay,materialSet,court1,front);
    }
    shedRoof(bays[3],materialSet,back,front,bays[3].left,w,true);

    const deck=(spans[1]+spans[3])/2, mid=(court0+court1)/2;
    box(dark,deck,eave+.074,mid,spans[3]-spans[1],.164,court1-court0);
    box(glass,deck,eave+.213,mid,spans[3]-spans[1]-1.624,.132,court1-court0-.89);
    for(let i=0;i<=15;i++) {
      const x=spans[1]+.715+(spans[3]-spans[1]-1.43)*i/15;
      box(flashing,x,eave+.657,mid,.123,.817,court1-court0);
    }
    for (const s of signs) {
      box(flashing,deck,eave+.646,mid+4.351*s,spans[3]-spans[1]-.854,.224,.237);
      box(flashing,deck,eave+.936,mid+1.118*s,spans[3]-spans[1]-.854,.189,.194);
    }
    for (const bay of bays.slice(1,3)) {
      const x=(bay.left+bay.right)/2;
      box(black,x,bay.peak-.263,27.606,5.244,1.142,23.785);
      box(high,x,bay.peak+.418,27.606,5.075,.283,23.521);
      for(let i=0;i<=16;i++)
        box(flashing,x,bay.peak+.604,15.836+1.471*i,5.311,.119,.104);
      for(const s of signs)
        box(flashing,x+1.447*s,bay.peak+.581,27.606,.127,.109,23.716);
    }

    function joints(f:Face,lo:number,hi:number,cap=false) {
      const n=Math.round((hi-lo)/1.344);
      for (let j=1;j<n;j++) {
        const u=lo+(hi-lo)*j/n;
        const x=f===north ? w-u : u;
        const bay=cap && bays.find(b=>b.left<=x && x<=b.right);
        const top=bay ? roofHeight(bay,x)-.097 : eave;
        sheet(reveals,f,0,top,u-.017,u+.017,.091);
      }
      for(let y=1.217;y<eave;y+=1.217)
        sheet(reveals,f,y-.018,y+.018,lo,hi,.119);
      if (!cap) return;
      for(const bay of bays) {
        const {left,right,peak,curved}=bay,half=(right-left)/2,rise=peak-eave;
        const radius=(half*half+rise*rise)/(2*rise);
        const mid=f===north ? w-left-half : left+half;
        for(let y=11*1.217;y<peak-.141;y+=1.217) {
          const r=curved ? Math.sqrt(radius*radius-(y-peak+radius)**2) : half*(peak-y)/rise;
          sheet(reveals,f,y-.018,y+.018,Math.max(lo,mid-r+.097),Math.min(hi,mid+r-.097),.119);
        }
      }
    }
    joints(south,notch+.033,w-.061,true);
    // The north-east corner already meets the edge of OSM footway
    // 57399036. Keep low trim and door frames away from its centreline.
    joints(north,2.914,w-.029,true);
    joints(west,.137,step-.19);
    joints(east,.128,d-1.361);
    const recess:Face=(x,y,v=0)=>[x,y,step+.142+v];
    joints(recess,.141,notch-.15,true);

    function wall(f:Face,lo:number,hi:number,base:number,top:number,depth:number,storeys:number) {
      const pitch=(hi-lo)/Math.round((hi-lo)/1.626);
      const n=Math.round((hi-lo)/pitch);
      box(black,(lo+hi)/2,(top+base)/2,depth/2,hi-lo,top-base,depth+.085,f);
      for (let r=0;r<storeys;r++) {
        const y=base+r*(top-base)/storeys;
        const sill=y+(r===0 ? .144 : .273);
        const head=y+(top-base)/storeys-.278;
        sheet(base>1 ? high:glass,f,sill,head,lo+.093,hi-.094,depth+.112,0,r,n,r+1);
        box(dark,(lo+hi)/2,sill,depth+.129,hi-lo,.128,.189,f);
      }
      for (let j=0;j<=n;j++) {
        const x=lo+.111+(hi-lo-.222)*j/n;
        box(dark,x,(base+top)/2,depth+.153,.089,top-base,.159,f);
      }
      box(black,(lo+hi)/2,top-.114,depth+.148,hi-lo+.114,.273,.294,f);
    }
    function doors(f:Face,x:number,out:number) {
      box(dark,x,1.938,out+.326,3.428,3.971,.201,f);
      for(const s of signs) {
        box(glass,x+s*.805,1.969,out+.454,1.492,3.705,.089,f);
        box(flashing,x+s*.159,1.773,out+.587,.064,1.213,.177,f);
      }
      box(light,x,3.931,out+.436,3.101,.078,.073,f);
      foundation(concrete,x,.119,out+.693,3.619,.703,f);
    }
    function terrace(f:Face,lo:number,hi:number,depth:number,h:number) {
      const n=Math.round((hi-lo)/1.517);
      for (let i=0;i<n;i++) {
        const left=lo+(hi-lo)*i/n,right=lo+(hi-lo)*(i+1)/n;
        sheet(rail,f,h,h+1.237,left+.033,right-.033,depth);
        box(flashing,left,h+.567,depth,.061,1.239,.061,f);
      }
      box(flashing,(lo+hi)/2,h+1.219,depth,hi-lo,.061,.072,f);
      for (const s of signs) {
        const u=s<0 ? lo : hi;
        box(flashing,u,h+.591,depth,.074,1.283,.074,f);
        box(flashing,u,h+1.221,depth/2,.071,.062,depth,f);
      }
    }
    function slots(f:Face,lo:number,hi:number,upperOnly=false) {
      const n=Math.floor((hi-lo)/.758);
      const pitch=(hi-lo)/n;
      for(let i=0;i<n;i++) {
        const x=lo+(i+.5)*pitch;
        for (const y of upperOnly ? [7.437] : [1.176,7.437]) {
          sheet(dark,f,y,y+3.851,x-.167,x+.167,.145);
          box(clay,x-.204,y+1.926,.178,.074,3.849,.224,f);
          box(reveals,x,y-.042,.141,.391,.082,.278,f);
        }
      }
    }

    // Bansongyuan / Baotun corner. The upper left office projects
    // farther over the lobby than the dark balcony on the arched end.
    wall(south,17.149,47.384,-.052,4.028,.496,1);
    wall(south,16.789,47.328,3.743,9.771,2.146,1);
    doors(south,28.371,.496);
    doors(south,39.276,.496);
    box(dark,32.157,3.826,1.192,30.981,.418,2.497,south);
    box(light,32.157,3.584,1.981,27.816,.111,.139,south);
    wall(south,47.491,69.539,-.072,5.023,2.041,1);
    wall(south,52.536,69.268,4.991,10.079,.167,1);
    doors(south,54.715,2.041);
    doors(south,66.341,2.041);
    terrace(south,47.649,69.471,2.116,5.043);
    printSign(g,south,font,'上海设计中心',[66.11,11.214,.278],5.849,.771,black.material);
    printSign(g,south,font,'SHANGHAI DESIGN CENTER',[61.283,10.509,.31],15.379,.407,letters.material);
    slots(east,1.597,14.127);
    slots(east,48.294,67.669);
    slots(recess,1.093,11.892);
    const returnWall:Face=(u,y,v=0)=>[notch-v,y,step+u];
    wall(returnWall,.628,12.256,-.094,5.197,1.838,1);
    doors(returnWall,7.954,1.838);
    slots(returnWall,4.383,10.182,true);

    // North side faces the UBPA exhibition street. The four-sided
    // portal is open to the footway up to the actual glass doors.
    wall(north,3.162,21.741,-.079,10.071,.329,2);
    doors(north,7.927,.329);
    wall(north,24.367,52.131,-.072,9.43,.142,2);
    const gate=38.276,width=28.936;
    for (const s of signs) {
      foundation(black,gate+s*(width/2-.524),10.269,1.428,1.051,3.184,north);
      box(light,gate+s*(width/2-1.123),5.088,2.817,.077,9.767,.11,north);
      doors(north,gate+s*6.182,.142);
    }
    box(black,gate,9.917,1.459,width,.713,3.217,north);
    box(light,gate,9.529,2.823,width-2.259,.077,.096,north);
    wall(north,54.845,71.991,-.059,5.917,.481,1);
    wall(north,56.899,69.411,5.872,9.034,.129,1);
    doors(north,65.233,.481);
    terrace(north,54.989,71.862,.629,5.963);
    slots(west,1.252,11.721);
    slots(west,49.222,57.126);

    // Three glass lanterns on the west, one logo box on the road side.
    for (const z of [17.284,29.439,41.797]) {
      const top=19.364,depth=15.526;
      box(black,depth/2-.688,(top+eave-.083)/2,z,depth,top-eave+.128,6.936);
      box(high,depth/2-.716,top+.058,z,depth-.927,.134,5.704);
      for(let j=0;j<9;j++) box(black,.337+j*1.705,top+.139,z,.132,.112,5.817);
      box(black,6.587,top+.147,z,13.013,.096,.128);
      wall(west,z-3.461,z+3.461,-.102,top,.571,4);
      for(const s of signs) box(black,z+s*3.339,top/2,.266,.317,top,.937,west);
    }
    box(black,62.508,16.943,50.965,25.729,7.627,11.483);
    wall(east,18.351,29.437,-.045,12.143,.389,2);
    doors(east,24.536,.389);
    wall(east,18.207,29.239,11.784,17.857,2.844,1);
    for(let i=0;i<12;i++)
      box(dark,50.913+i*2.196,16.881,56.722,.067,6.761,.081);
    for(let i=0;i<3;i++)
      box(dark,62.527,16.354+i*1.533,56.742,25.389,.062,.091);
    const logo:Face=(x,y,z=0)=>[x,y,56.786+z];
    printSign(g,logo,font,'上海设计中心',[70.862,19.783,.035],6.797,.824,letters.material);
    printSign(g,logo,font,'SDC',[70.885,18.238,.045],6.538,1.758,letters.material,.171);
    return survey.build();
  },
};
