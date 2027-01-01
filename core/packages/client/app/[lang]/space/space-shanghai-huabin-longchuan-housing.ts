import { block, front, length, type Face, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import {
  eastEdge, housingBeds, housingCourts, housingGrade, housingKey, housingLawn, housingOrigin, housingPlot,
  housingTrees, housingWings, lowWing,
} from './space-shanghai-huabin-longchuan-housing-plan';
import { housingApron } from './space-shanghai-huabin-longchuan-plan';
import { paintedLetters } from './space-shanghai-huabin-street-lettering';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

const ground=.65+housingGrade;
const local=([x,z]:Point):Point=>[x-housingOrigin[0],z-housingOrigin[1]];
function palette({g,finish}:ReturnType<typeof block>){
  const ivory=new Members(g,exteriorFinish(finish('Ivory panels',0xe1dfd2,.106,.591,.032),'cladding'));
  const spandrel=new Members(g,finish('Light stone',0xe6e4db,.126,.579,.039));
  const bronze=new Members(g,finish('Burnished bronze',0xb68058,.258,.438,.058));
  const metal=new Members(g,finish('Ochre slats',0xa2693e,.271,.433,.048));
  const grey=new Members(g,finish('Slate panels',0x646e75,.192,.516,.038));
  const silver=new Members(g,finish('Brushed metal',0xa4acae,.387,.452,.055));
  const black=new Members(g,finish('Dark extrusions',0x21333a,.237,.459,.024));
  const lettering=new Members(g,finish('Bronze characters',0x885431,.321,.384,.246));
  const lamp=new Members(g,finish('Warm diffuser',0xffdf92,.168,.42,.983));
  const glass=new Members(g,curtain(finish('Blue windows',0x4d697c,.37,.31,.019),'apartment'));
  const guard=new Members(g,regentGlass(finish('Blue guard rail',0x628182,.154,.292,.011)));
  const shade=new Members(g,exteriorFinish(finish('Grey vents',0x404a4f,.193,.57,.021),'louvre'));
  const batches=[ivory,spandrel,bronze,metal,grey,silver,black,lettering,lamp,glass,guard,shade];
  return {g,finish,ivory,spandrel,bronze,metal,grey,silver,black,lettering,lamp,glass,guard,shade,batches};
}
type Trim=ReturnType<typeof palette>;

// The upper balcony wraps around the street end of each block. Lower
// bands are deeper in the shadow of the white projecting corner.
function ribbon(m:Trim,f:Face,y:number,start:number,end:number,depth:number){
  const w=end-start,u=(start+end)*.5;
  box(f,m.spandrel,u,y,depth*.44,w,.421,depth*1.21);
  box(f,m.bronze,u,y+.696,depth,w,.996,.127);
  box(f,m.metal,u,y+1.22,depth+.014,w,.081,.149);
  const n=Math.floor(w/.201);
  for(let j=1;j<n;j++){
    const x=start+w*j/n;
    sheet(m.metal,f,y+.287,y+1.177,x-.024,x+.024,depth+.077);
  }
}
function wing(m:Trim,{points,width,levels,top,pitch}:typeof housingWings[number]){
  const p=points.map(local);
  botanySlab(m.g,p,top,m.ivory.material);
  for(let side=0;side<4;side++){
    const a=p[side],b=p[(side+1)%4],w=length(a,b),r=w/2,f=front(a,b);
    const sunny=side===2,tip=side===1;
    const n=Math.round(w/4.826),step=(w-.793)/n;
    box(f,m.grey,0,pitch,.04,w,2*pitch,.147);
    for(let j=0;j<levels;j++){
      const y=j*pitch+.154;
      if(sunny&&j>=2)ribbon(m,f,y,-r+.181,r+.347,.691);
      if(tip&&j>=2){
        const width=r*.892;
        ribbon(m,f,y,-r-.605,-r+width,.347);
        sheet(m.glass,f,y+.291,y+pitch-.361,-r+.081,-r+width,.177);
        box(f,m.bronze,-r+width-.535,y+pitch*.514,.331,1.122,pitch-.489,.217);
        sheet(m.guard,f,y+1.213,y+1.42,-r-.469,-r+width-.467,.361);
      }
      if(side%2===0){
        for(let k=0;k<n;k++){
          const x=(k+.5-n*.5)*step;
          const lo=y+(j<2?.66:.537),hi=y+pitch-.318;
          const left=x-step*.449,right=x+step*.444;
          sheet(m.black,f,lo-.044,hi+.069,left,right,.128);
          sheet(m.glass,f,lo,hi,left+.077,right-step*.235,.152,0,j,2,j+1);
          sheet(m.shade,f,lo,hi,right-step*.211,right-.052,.173);
          sheet(m.silver,f,lo,hi,x-.428,x-.368,.19);
          if(j>=2)box(f,m.silver,right-step*.218,(lo+hi)/2,.244,.073,hi-lo,.287);
          if(j<2&&k%2===0)box(f,m.spandrel,left,y+pitch*.5,.222,.211,pitch-.04,.247);
        }
        if(!sunny&&j>=2)box(f,m.grey,0,y+.06,.086,w,.232,.188);
      }else if(j===0||j===1){
        sheet(m.black,f,y+.397,y+pitch-.071,-r+.48,r-.488,.147);
        sheet(m.glass,f,y+.49,y+pitch-.246,-r+.612,r-.605,.173,0,j,5,j+1);
        for(let k=0;k<=6;k++){
          const v=(k/6-.5)*(w-.797);
          box(f,m.grey,v,y+pitch*.5,.202,.117,pitch-.124,.187);
        }
      }else sheet(m.grey,f,y+.009,y+.052,tip?-.628:-r,r,.029);
    }
    box(f,m.spandrel,0,top-.631,.138,w+.261,1.366,.361);
    box(f,m.black,0,top+.079,.089,w+.249,.084,.287);
    if(!tip)continue;
    box(f,m.spandrel,r*.458,pitch,.347,r*1.085,pitch*2,.612);
    for(let j=0;j<7;j++){
      const u=r*.619+j*.213;
      m.silver.strut(f(u,ground,.687),f(u,2*pitch,.687),.077);
    }
  }
  const f=front(p[2],p[3]);
  const n=Math.round(width/9.84);
  for(let j=0;j<n;j++){
    const u=(j+.5-n/2)*(width-7.5)/n;
    box(f,m.silver,u,top+.459,-5.102,5.412,.96,4.836);
    box(f,m.shade,u,top+1,-5.102,5.067,.217,4.457);
    for(let q=0;q<5;q++)box(f,m.silver,u-2+q,top+1.127,-5.102,.072,.063,4.602);
  }
  box(f,m.grey,0,top+.176,-10.2,width*.76,.29,1.923);
}

// A continuous dark frame turns the corner below the light fascia.
function corner(m:Trim,f:Face){
  const side:Face=(u,y,d=0)=>f(9.05-d,y,.124+u);
  const panes=(g:Face,a:number,b:number,d:number,n:number)=>{
    const w=b-a,mid=(a+b)/2;
    sheet(m.black,g,1.107,3.542,a,b,d);
    sheet(m.glass,g,1.178,3.483,a+.029,b-.029,d+.022,0,0,n,1);
    sheet(m.guard,g,1.171,3.487,a+.025,b-.022,d+.048);
    for(let j=0;j<=n;j++)box(g,m.black,a+w*j/n,2.337,d+.078,.082,2.387,.123);
    box(g,m.black,mid,2.878,d+.084,w,.089,.133);
    box(g,m.grey,mid,1.136,d+.113,w+.251,.096,.287);
    box(g,m.spandrel,mid,3.594,d+.102,w+.338,.127,.417);
  };
  panes(f,8.992,14.691,.137,5);
  panes(side,-2.826,.074,.017,2);
  for(let j=0;j<11;j++){
    const u=15.307+.418*j;
    m.silver.strut(f(u,.117,.185),f(u,6.12,.185),.053);
  }
}

function entrance(m:Trim,f:Face){
  botanySlab(m.g,lowWing.map(local),5.91,m.ivory.material);
  box(f,m.spandrel,.968,6.251,-1.161,38.293,.293,3.953);
  box(f,m.spandrel,-4.315,3.049,-1.391,2.229,6.161,2.843);
  for(let i=0;i<14;i++){
    const u=-5.244+.146*i;
    box(f,m.silver,u,3.184,.067,.057,5.81,.076);
  }
  // Street end of the pale arcade. A shallow tinted return behind the
  // close-set uprights catches skylight, keeping the outer screen legible.
  box(f,m.grey,-11.667,3.029,-3.495,12.628,6.063,1.119);
  sheet(m.glass,f,3.443,5.948,-17.782,-5.884,-2.902,0,0,6,1);
  box(f,m.spandrel,-11.825,3.175,-1.45,12.844,.323,2.945);
  sheet(m.guard,f,3.339,4.721,-17.889,-5.423,-.421);
  for(let j=0;j<6;j++){
    const u=-17.853+2.465*j;
    box(f,m.grey,u,4.056,-.442,.054,1.408,.093);
    box(f,m.grey,u,4.762,-2.833,.108,2.639,.145);
  }
  box(f,m.black,-11.684,4.747,-.431,12.538,.076,.083);
  for(let j=0;j<=61;j++){
    const u=-17.814+.202*j;
    m.bronze.strut(f(u,3.246,-.132),f(u,4.37,-.132),.042);
  }
  m.metal.strut(f(-17.859,4.373,-.132),f(-5.437,4.373,-.132),.081);
  for(const [l,r]of [[-20.04,-12.32],[-3.22,9.05]]){
    const open=l>-4,n=Math.round((r-l)/(open?.455:.173));
    const top=open?1.913:2.26;
    box(f,m.grey,(l+r)/2,.182,-.073,r-l,open?.203:.387,.253);
    for(let j=0;j<=n;j++){
      const x=l+(r-l)*j/n;
      m.black.strut(f(x,.217,-.065),f(x,top,-.065),.062);
      if(!open||j===n)continue;
      const u=l+(r-l)*(j+1)/n;
      m.grey.strut(f(x,.367,-.019),f(u,top-.136,-.019),.053);
      m.grey.strut(f(u,.367,-.114),f(x,top-.136,-.114),.053);
    }
    for(const y of [.367,top-.066])m.black.strut(f(l,y,-.049),f(r,y,-.049),.074);
  }
  const x=-8.823;
  box(f,m.spandrel,x,1.592,-.105,7.388,3.116,.392);
  sheet(m.silver,f,.263,3.037,x-3.592,x+3.592,.111);
  for(let i=-27;i<=27;i++)for(let j=0;j<19;j++){
    if(Math.sin(i*76.33+j*144.39+Math.cos(j+i))<.247)continue;
    const u=x+i*.126,y=.393+j*.142;
    sheet(m.lamp,f,y-.017,y+.017,u-.017,u+.017,.119);
  }
  box(f,m.spandrel,x+.115,1.931,.138,5.416,.696,.154);
  corner(m,f);
  for(let j=0;j<4;j++)box(f,m.lamp,-2.1+j*3.258,6.069,-1.337,1.806,.084,.183);
}

export const longchuanHousing:ShanghaiSite={
  key:housingKey,ways:[],requires:[163798693],
  build(lots,material,font){
    const site=block('Longchuan North Road residences',housingOrigin,lots,material);
    const m=palette(site),plot=new Plot(material,font,0,0,'Longchuan green court');
    plot.surface('bark-ridge','bark',0x584837,.021,.913,.014);
    const plants=new Plants(plot);
    const turf=plot.surface('Court turf','turf',0x697c4e,.018,.931,.01);
    botanySlab(m.g,housingPlot.map(local),.65+housingLawn,turf);
    const pavers=new Members(m.g,civicFinishes(site.finish)('pale-pavers'));
    botanySlab(m.g,housingCourts.map(local),ground,pavers.material);
    housingApron.build(pavers,housingOrigin);
    pavers.flush();
    const f=front(local(eastEdge[0]),local(eastEdge[1]));
    for(const row of housingWings)wing(m,row);
    entrance(m,f);
    paintedLetters(m.g,font,f,'上海中学教职工宿舍',-8.708,1.964,.227,.394,m.lettering);
    for(const strip of housingBeds){
      const q=strip.map(local);
      botanySlab(m.g,q,ground+.089,turf);
      const w=length(q[2],q[3]),g=front(q[2],q[3]);
      for(let i=0;i<w;i+=1.133){
        const [x,,z]=g(i-w/2+.534,ground,-.82);
        plants.tuft(i%3>2?leaf.spiraea:leaf.privet,x,ground,z,2.411,.83+.078*Math.sin(i),4,.127);
      }
    }
    for(const [i,p]of housingTrees.entries()){
      const [x,z]=local(p),h=i<2?4.119:6.388;
      plants.tree(i%2?'camphor':'plane',x,-.062,z,h+.617*Math.cos(i),h*.347);
    }
    const [x,y,z]=f(-4.289,ground+.083,1.387);
    plants.tree('lime',x,y,z,4.017,1.325);
    plants.bush(x,y,z,.899,.773);
    plants.flush();
    m.g.group.add(...plot.finish().children);
    for(const batch of m.batches)batch.flush();
    return site.group();
  },
};
