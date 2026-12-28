import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { both, inside, pi, type Kit } from './space-shanghai-bund-linjiang-kit';

export function plant(k: Kit, at: Vec3, scale: number, palm=false, dark=false) {
  const { m, round }=k;
  const p=(x:number,y:number,z:number): Vec3 => [at[0]+scale*x,at[1]+scale*y,at[2]+scale*z];
  const pot = dark ? m.black : palm?m.marble:m.bronze;
  round(pot,p(0,.192,0),scale*.252,scale*.384,scale*.175,10);
  round(pot,p(0,.37,0),scale*.278,scale*.058,scale*.278,10);
  round(m.vein,p(0,.399,0),scale*.235,scale*.019,scale*.206,10);
  const whorls=palm?3:2;
  if(!palm)round(m.cedar,p(0,.542,0),.126*scale,.301*scale,.103*scale,8);
  for(let j=0;j<whorls;j++){
    const count=7-j;
    for(let i=0;i<count;i++){
      const r=2*pi*i/count+1.847*j;
      const c=Math.cos(r),s=Math.sin(r), h=.19*Math.sin(i*47+j);
      const up=palm?1.2+h+.194*j:.758+h*.39+.154*j;
      const reach=(palm?.663:.489)*(1-.187*j);
      const root=palm?.412:.667;
      const rise=up-root;
      const leaf=(t:number,d:number)=>{
        const width=(.062+(palm?.029:0))*d*Math.sin(t*pi);
        const ext=reach*t*(palm?t:1);
        const y=root+rise*(1-(1-t)**2)+.208*Math.sin(pi*t)-Math.abs(d)*.024;
        return p(c*ext-s*width,y,s*ext+c*width);
      };
      if(palm)m.leaf.strut(p(0,.371,0),leaf(.323,0),scale*.011);
      for(const side of both) {
        m.leaf.triangle(leaf(0,0),leaf(.45,side),leaf(.45,0));
        m.leaf.quad(leaf(.45,0),leaf(.45,side),leaf(.79,side),leaf(.79,0));
        m.leaf.triangle(leaf(.79,0),leaf(.79,side),leaf(1,0));
      }
    }
  }
}

// A small set of reliefs carved into irregular log sections, along the
// left-hand wall in the lobby photographs. They remain fixed to the plinths.
export function carvings(k: Kit){
  const { m }=k;
  const sculpt=(index:number,depth:number,scale:number)=>{
    k.footprint('ground',-6.403,depth,.63*scale,.894*scale,.59,.512);
    const p=(x:number,h:number,z:number)=>inside(-6.403+scale*(.481*x+.876*z),
      scale*h,depth+scale*(.876*x-.481*z));
    type Rib=[h:number,x:number,z:number,rx:number,rz:number];
    function loft(material:Members,ribs:Rib[],n=8,split=0) {
      const sections=ribs.map(([h,x,z,rx,rz])=>Array.from({length:n},(_,i)=>{
        const a=2*pi*i/n;
        const t=1+split*Math.sin(i*8.6+4.77*h);
        return p(x+t*rx*Math.cos(a),h,z+t*rz*Math.sin(a));
      }));
      for(let i=0;i<n;i++){
        const j=(i+1)%n;
        for(let s=1;s<sections.length;s++){
          const a=sections[s-1],b=sections[s];
          material.quad(a[i],b[i],b[j],a[j]);
        }
        const [h,x,z]=ribs[0],[t,u,v]=ribs[ribs.length-1];
        material.triangle(p(x,h,z),sections[0][i],sections[0][j]);
        material.triangle(p(u,t,v),sections[sections.length-1][j],sections[sections.length-1][i]);
      }
    }
    const bead=(x:number,y:number,z:number,sx:number,sy:number,sz:number,b=m.cedar)=>{
      loft(b,[[y-sy,x,z,sx*.32,sz*.32],[y-.29*sy,x,z,sx*.99,sz*.95],
        [y+.47*sy,x,z,sx*.87,sz*.91],[y+sy,x,z,sx*.31,sz*.29]],7);
    };
    const tall=index===0, head=tall?1.924:1.73;
    const s=index===1?-1:1;
    loft(m.cedar,[[0,0,0,.553,.469],[.051,0,0,.58,.484],[.404,-.035,0,.532,.401],
      [.708,.026,-.046,.477,.383],[1.057,-.071,-.106,.353,.304]],12,.087);
    for(let j=0;j<9;j++){
      const a=pi*(j+.63)/10,c=Math.cos(a),q=Math.sin(a);
      m.vein.chain([p(c*.559,.054,.46*q),p(c*.549-.03,.391,.415*q),p(.426*c,.67,.306*q)],.013);
    }
    loft(m.cedar,[[.482,.036,.055,.398,.283],[.737,-.023,.095,.504,.338],
      [.917,.047,.12,.453,.369],[1.162,-.01,.112,.378,.348],[head-.297,-.032,-.015,.463,.234],
      [head-.189,-.071,-.015,.273,.172]],10,.053);
    bead(-.042,head,.011,.228,.257,.227);
    bead(-.041,head-.013,.231,.047,.063,.045);
    for(const l of both){
      bead(-.041+l*.205,head,.042,.044,.07,.037);
      m.vein.chain([p(-.04+l*.039,head+.058,.226),p(-.04+l*.099,head+.051,.204),
        p(-.04+l*.136,head+.068,.187)],.018);
      m.cedar.chain([p(-.04+l*.034,head+.089,.216),p(-.04+l*.098,head+.113,.202),
        p(-.04+l*.173,head+.093,.16)],.034,6);
      const x=l*.367;
      const lift=tall?-.146:l===s?.374:-.229;
      const elbow=p(x*1.48,head-.421+lift*.23,.13);
      m.cedar.chain([p(x*.768,head-.292,0),elbow,p(x,head-.346+lift,.36)],.268,8,false,.213);
      bead(x,head-.346+lift,.326,.106,.119,.093);
      for(let i=0;i<3;i++){
        m.bronze.chain([p(l*(.153+.046*i),head-.211,.131),
          p(l*(.263+.048*i),head-.441,.221),p(l*(.113+.04*i),1.053,.409)],.023,4);
      }
      bead(.341*l,.765,.325,.204,.202,.17);
    }
    if(tall){
      loft(m.vein,[[1.226,.081,.448,.035,.049],[1.48,.003,.377,.119,.1],
        [1.641,-.036,.239,.158,.126],[1.812,-.042,.168,.181,.117]],9,.051);
      for(let i=-2;i<=2;i++){
        m.cedar.chain([p(-.034+i*.063,1.806,.251),p(-.03+i*.058,1.595,.411),
          p(.077+i*.025,1.293,.504)],.019);
      }
      loft(m.cedar,[[2.034,-.039,.028,.246,.237],[2.131,-.042,0,.232,.229],
        [2.265,-.036,-.028,.166,.178],[2.316,-.036,0,.086,.073]]);
      m.bronze.strut(p(-.6,.413,.446),p(-.326,2.072,.317),.052,8);
      const blade=[p(-.347,1.91,.322),p(-.529,2.013,.344),p(-.585,2.153,.369),
        p(-.423,2.304,.315),p(-.366,2.144,.265),p(-.291,2.069,.279)];
      for(let j=1;j<blade.length-1;j++)m.cedar.triangle(blade[0],blade[j],blade[j+1]);
      m.bronze.chain(blade,.025,4,true);
    }else{
      bead(-.022,1.132,.291,.344,.336,.271);
      m.vein.chain([p(-.123,head-.093,.213),p(-.052,head-.125,.223),p(.054,head-.091,.206)],.023);
      for(let j=0;j<7;j++){
        const a=pi*j/6;
        bead(.258*Math.cos(a),1.499-.149*Math.sin(a),.196+.221*Math.sin(a),.036,.04,.035,m.bronze);
      }
      bead(.331*s,head+.153,.251,.159,.199,.128);
    }
  };
  sculpt(0,3.67,1.04);
  sculpt(1,7.11,1.022);
  sculpt(2,9.533,.93);
}
