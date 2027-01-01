import { between, counterclockwise, front, length, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { footing, lattice, signs, yard } from './space-shanghai-banks31-jiangnan-kit';
import { infillLot, terracottaAngle, terracottaOrigin } from './space-shanghai-banks31-jiangnan-ubpa-plan';

// The old Chengdu case label covers a two-storey infill at the south
// edge of the fish pond. The pale folded shell and corner glazing are
// visible between the living wall of Alsace and Hamburg's red brick.
// https://www.thape.com/news_images/82/_10A4933_pd_%E5%89%AF%E6%9C%AC.jpg
// https://www.21hu.cn/wp-content/uploads/2020/04/1586245819-1585237914-1585237820-1585236917-N2-5.jpg
export const practiceInfill: ShanghaiSite = {
  key:'bansongPracticeInfill', ways:[infillLot],
  build(lots,material) {
    const k=yard('UBPA N2-5 Infill',terracottaOrigin,lots,material);
    const {g,paint,box}=k;
    const survey=k.axes([0,0],[Math.cos(terracottaAngle),Math.sin(terracottaAngle)]);
    const outline=counterclockwise(survey.plan(infillLot));
    if(outline.length!==4||outline[1][0]<46||outline[2][1]<150)
      throw new Error('Recheck the tapered N2-5 plan at the pond');
    const bronze=paint('Satin champagne',0xc8b695,.371,.543,.128,'aluminium');
    const folded=paint('Panel folds',0x978263,.456,.386,.106,'bronze');
    const shadow=paint('Open joints',0x4f4639,.239,.717,.059);
    const slab=paint('Concrete edge',0x8b8882,.147,.779,.091,'promenade');
    const panel=paint('Dark metal base',0x484843,.279,.528,.06,'cladding');
    const clear=paint('Street glass',0x496061,.448,.206,.072,'glass');
    const glass=paint('Angled glazing',0x364c53,.489,.201,.046,'glass');
    const transom=paint('Champagne frames',0xc8c4b2,.501,.339,.137);
    const glow=paint('Entrance downlights',0xffda90,.084,.42,1.65);
    const roof=paint('Pale membrane',0xbabcd0,.196,.675,.107,'terrace');
    const zinc=paint('Zinc flashings',0x999fa1,.576,.354,.086);
    const centre:Point=[32.714,138.575];
    const inner=outline.map(p=>between(p,centre,.129));
    const lower=4.611,high=10.691;
    g.extrude({points:outline},footing,.116-footing,slab.material);
    g.extrude({points:inner},.1,lower-.068,panel.material);
    g.extrude({points:outline},lower,high-lower,bronze.material);
    g.extrude({points:outline},lower-.177,.173,folded.material);
    g.extrude({points:inner},high,.076,roof.material);

    // Facet joints continue around the corner. Windows use their own
    // perimeter extrusion rather than a rectangular background panel.
    function window(f:Face,width:number,polygon:Plan) {
      const ring=counterclockwise(polygon);
      const c=ring.reduce<Point>((p,q)=>[p[0]+q[0]/ring.length,p[1]+q[1]/ring.length],[0,0]);
      const point=([x,y]:Point,offset:number):Vec3=>f((x-.5)*width,lower+(high-lower)*y,offset);
      function layer(m:Members,scale:number,depth:number) {
        const remap=(q:Point)=>point(between(c,q,scale),depth);
        for(let i=1;i<ring.length-1;i++)m.triangle(remap(ring[0]),remap(ring[i]),remap(ring[i+1]));
      }
      layer(shadow,1,.083);
      layer(glass,.934,.107);
      for(let i=0;i<ring.length;i++) {
        const a=ring[i],b=ring[(i+1)%ring.length];
        folded.strut(point(a,.092),point(b,.092),.122,4,.139);
        transom.strut(point(between(c,a,.923),.129),point(between(c,b,.923),.129),.037);
      }
      if (ring.length>=5) {
        const a=between(ring[0],ring[1],.371),b=between(ring[2],ring[3],.649);
        zinc.strut(point(a,.137),point(b,.137),.077);
      }
    }

    // The southwest side has a broad skew pentagon over a corner entry,
    // flanked by two small triangular lights. The longer public faces
    // carry three successive panels, as in the published N2-5 perspective.
    const windows:Plan[][]=[
      [
        [[.051,.54],[.128,.786],[.193,.539],[.172,.212],[.113,.243]],
        [[.244,.514],[.317,.773],[.584,.66],[.606,.24],[.326,.232]],
        [[.637,.331],[.649,.581],[.79,.726],[.907,.523],[.876,.388],[.759,.256]],
      ],[
        [[.074,.278],[.112,.624],[.219,.744],[.342,.451],[.304,.257]],
        [[.37,.433],[.501,.764],[.644,.589],[.689,.305],[.452,.299]],
        [[.746,.513],[.852,.788],[.937,.609],[.908,.265],[.807,.202]],
      ],[
        [[.041,.378],[.106,.536],[.109,.204]],
        [[.156,.635],[.484,.763],[.573,.474],[.388,.264],[.224,.233]],
        [[.618,.511],[.872,.724],[.946,.167],[.701,.249]],
      ],[
        [[.163,.307],[.163,.542],[.43,.733],[.617,.403],[.488,.144]],
        [[.658,.509],[.769,.747],[.881,.564],[.786,.294]],
      ],
    ];
    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      const a=outline[i],b=outline[j],f=front(a,b),w=length(a,b);
      const line=(x:number,y:number,u:number,v:number)=>{
        lattice(folded,f(w*(x-.5),lower+(high-lower)*y,.034),
          f(w*(u-.5),lower+(high-lower)*v,.034),.064,[(b[1]-a[1])/w,0,(a[0]-b[0])/w]);
      };
      const count=Math.max(3,Math.round(w/3.846));
      for(let n=0;n<count;n++) {
        const x=n/count,u=(n+1)/count;
        line(x,0,u,1);
        line(x,1,u,0);
        if(n%2===1)line(x,0,x,1);
      }
      line(0,.207,1,.154);
      line(0,.809,1,.737);
      for(const shape of windows[i])window(f,w,shape);
      box(zinc,0,high+.075,-.082,w,.202,.278,f);
      box(shadow,0,lower+.053,.036,w,.095,.082,f);
      for(let n=0;n<count;n++) {
        const u=w*((n+.5)/count-.5);
        box(glow,u,lower-.189,-.412,.398,.056,.129,f);
      }

      const base=front(inner[i],inner[j]),v=length(inner[i],inner[j]);
      const l=-v/2,r=v/2;
      // One inclined opaque pier on the inner corner of each wing.
      const near=i===0||i===3 ? 1 : -1;
      const cap=Math.min(4.15,v*.275);
      const toe=near*(v/2-cap),top=near*(v/2-cap*.524);
      const core=(u:number,y:number)=>base(u,y,.451);
      const face=(u:number,y:number)=>base(u,y,.532);
      const m=near<0 ? panel : folded;
      const wall=near*v/2;
      if(near>0) {
        m.quad(core(toe,.121),core(wall,.121),core(wall,lower-.119),core(top,lower-.119));
        bronze.quad(face(toe-.418,.121),face(toe,.121),face(top,lower-.119),face(top-.755,lower-.119));
      } else {
        m.quad(core(wall,.121),core(toe,.121),core(top,lower-.119),core(wall,lower-.119));
        bronze.quad(face(toe,.121),face(toe+.418,.121),face(top+.755,lower-.119),face(top,lower-.119));
      }
      const left=near<0 ? l+cap*.52 : l,right=near<0 ? r : r-cap*.52;
      sheet(clear,base,.205,lower-.124,left,right,.071);
      const bays=Math.floor((right-left)/1.644);
      for(let n=0;n<=bays;n++) {
        const u=left+(right-left)*n/bays;
        box(transom,u,2.305,.103,.087,4.246,.134,base);
        if(n===0||n===bays||n%3!==0)continue;
        for(const s of signs) {
          const a=u+s*.124;
          box(zinc,a,1.672,.211,.061,.983,.073,base);
          box(panel,a+s*.561,2.885,.145,1.269,.118,.098,base);
        }
      }
      for(const y of [.183,3.572,4.386])box(panel,(left+right)/2,y,.157,right-left,.153,.174,base);
      for(const u of [l+.163,r-.163])box(panel,u,2.335,.183,.356,4.386,.36,base);
    }

    // Dark access hatch and vent strip seen on the shallow pale roof.
    const edge=front(outline[2],outline[3]);
    box(panel,.791,10.898,-2.114,5.932,.412,1.282,edge);
    for(let i=0;i<15;i++)box(zinc,-1.871+.383*i,11.123,-2.114,.191,.094,1.371,edge);
    box(panel,30.856,10.996,134.128,1.699,.492,2.17);
    box(zinc,30.856,11.261,134.128,1.9,.172,2.356);
    for(let i=0;i<6;i++)box(shadow,30.149+i*.278,11.369,134.128,.087,.045,1.862);
    return survey.build();
  },
};
