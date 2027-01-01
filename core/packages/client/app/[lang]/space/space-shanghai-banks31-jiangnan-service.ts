import { front, localFace, sides, type Face } from './space-shanghai-block';
import { printSign } from './space-bund-chen-square-inscriptions';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { footing, signs, yard } from './space-shanghai-banks31-jiangnan-kit';
import { serviceHeight, serviceKey, servicePavilion, serviceStairs, terracottaAngle, terracottaLot,
  terracottaOrigin } from './space-shanghai-banks31-jiangnan-ubpa-plan';

// Public services building C1 at No. 387 Bansongyuan Road. Recessed
// triangular windows, a stair to the second floor and red screen panels.
// https://www.area-arch.it/en/ubpa-b2-and-c1-pavilion/
// https://www.21hu.cn/wp-content/uploads/2020/04/1586245816-1585237913-1585237819-1585236459-1585236387-751.jpg.thumb_.460x305.jpg
export const practiceService: ShanghaiSite = {
  key:serviceKey, ways:[], requires:[terracottaLot],
  build(lots,material,font) {
    const k=yard('UBPA C1 Service Pavilion',terracottaOrigin,lots,material);
    const {box,g,paint,foundation}=k;
    const survey=k.axes([0,0],[Math.cos(terracottaAngle),Math.sin(terracottaAngle)]);
    const white=paint('Off white panels',0xe3ded3,.1,.642,.11,'cladding');
    const frame=paint('Warm grey reveals',0xb2a89b,.091,.683,.096,'ashlar');
    const beam=paint('Recessed soffits',0x797472,.098,.742,.081);
    const red=paint('Baked terracotta',0xb36349,.087,.739,.086,'brick');
    const earth=paint('Fired clay louvres',0x884737,.094,.715,.077);
    const glass=paint('Restaurant windows',0x375359,.439,.184,.046,'glass');
    const steel=paint('Bronze frames',0x514645,.423,.469,.064,'bronze');
    const silver=paint('Satin escalator panels',0xb1b6b3,.572,.41,.096,'aluminium');
    const dark=paint('Escalator steps',0x353738,.337,.599,.064);
    const light=paint('Canopy lights',0xffdea8,.164,.439,1.938);
    const zinc=paint('Screened roof',0xccc4b8,.211,.677,.108,'terrace');
    const pv=paint('Solar modules',0x314459,.421,.317,.039);
    const h=serviceHeight;
    g.extrude({points:servicePavilion},footing,h-footing,white.material);
    g.extrude({points:servicePavilion},h+.027,.061,zinc.material);

    function store(f:Face,x:number,w:number,door:boolean,redScreen:boolean) {
      if(redScreen) {
        box(red,x,2.635,.142,w+.097,5.457,.312,f);
        for(let i=0;i<6;i++) {
          const u=x+w*((i+.5)/6-.5);
          box(earth,u,2.537,.331,.081,4.612,.126,f);
          for(let j=0;j<6;j++) {
            const y=.678+j*.745;
            if((i+j)%5===0) continue;
            sheet(earth,f,y,y+.251,u-.141,u+.141,.39);
          }
        }
        return;
      }
      box(steel,x,2.562,.128,w,5.236,.284,f);
      for(let j=0;j<4;j++) {
        const u=x+(j-1.5)*w/4;
        sheet(glass,f,.162,4.617,u-w*.119,u+w*.119,.316,j,0,j+1,1);
      }
      box(steel,x,3.158,.374,w,.124,.158,f);
      if(door) {
        for(const s of signs) {
          box(glass,x+s*w*.123,1.603,.381,w*.221,3.047,.133,f);
          box(silver,x+s*.133,1.429,.507,.052,.924,.14,f);
        }
        foundation(beam,x,.143,.788,w*.631,1.621,f);
        box(steel,x,4.276,.979,w+.379,.203,2.012,f);
        box(frame,x,4.421,1.056,w+.412,.119,2.113,f);
        box(light,x,4.117,1.754,w*.617,.102,.112,f);
      }
    }
    function brace(f:Face,x:number,w:number,backwards:boolean,terracotta:boolean) {
      const a=x-w/2,b=x+w/2;
      const m=terracotta?red:white;
      const lo=6.676,top=10.927;
      box(beam,x,(lo+top)/2,.233,w+.081,top-lo+.376,.531,f);
      sheet(glass,f,lo,top,a+.108,b-.111,.612,0,0,5,1);
      for(let j=1;j<4;j++) box(steel,a+j*w/4,(lo+top)/2,.681,.073,top-lo,.142,f);
      box(m,a,8.763,.627,.579,5.349,1.477,f);
      box(m,x,6.417,.647,w+.161,.602,1.486,f);
      box(m,x,11.845,.618,w+.097,1.834,1.483,f);
      const from=f(a+.114,backwards?top:lo,1.119),to=f(b-.114,backwards?lo:top,1.119);
      m.strut(from,to,.826,4,.729);
      if(terracotta) {
        for(let i=0;i<5;i++)
          sheet(earth,f,11.136+i*.314,11.172+i*.314,a,b,1.381);
      }
    }

    sides(servicePavilion,(a,b,i,span)=>{
      const f=front(a,b);
      const n=Math.max(1,Math.round(span/5.677)),pitch=(span-.179)/n;
      const long=i===0 || i===3 || i===4;
      box(beam,0,.316,.073,span,.663,.159,f);
      for(let j=0;j<n;j++) {
        const u=pitch*(j+.5-n/2);
        const arrival=i===0 && j>=n-3;
        if(!arrival) store(f,u,pitch-.377,long && j%4===2,long && (j%5===1 || i===4 && j===0));
        else sheet(red,f,.179,5.474,u-pitch/2,u+pitch/2,.245);
        brace(f,u,pitch,(j+2*i)%3===0,i===0 && j<5 || i===1 || i===3 && j>5);
      }
      box(white,span/2-.107,8.809,.648,.498,5.261,1.513,f);
      box(frame,0,5.604,.587,span+.311,.572,1.361,f);
      box(white,0,5.904,.806,span+.461,.378,1.487,f);
      box(white,0,h-.183,.544,span+.489,.554,1.689,f);
      box(silver,0,h+.192,.368,span+.526,.154,1.389,f);
      box(frame,0,h+.147,-.073,span+.072,.431,.271,f);
      for (let j=0;j<n;j++) box(light,pitch*(j+.5-n/2),5.271,.937,.632,.092,.227,f);
    });

    // Paired escalators. The whole stair mass, but not the route next
    // to it, shares an obstacle with the ground plan.
    const stair=serviceStairs;
    const axis=localFace(stair.x+stair.w/2,stair.z+stair.d,0);
    const step=.171, total=31;
    const point=(x:number,t:number,dy:number)=>axis(x,.161+t*total*step+dy,-.552-t*9.474);
    foundation(beam,0,.153,-stair.d/2,stair.w,stair.d,axis);
    for(const s of signs) {
      const x=s*1.006;
      for(let j=0;j<total;j++) {
        const z=-.552-(j+.5)*9.474/total;
        box(dark,x,.213+j*step,z,1.773,.211,.312,axis);
        box(silver,x,.332+j*step,z+.139,1.772,.047,.058,axis);
      }
      // Cladding below the escalator closes the service cavity. Its
      // sloping edge follows the steps all the way to the top landing.
      const side=s*2.114;
      const low=axis(side,.152,-.714);
      const far=axis(side,.151,-11.06);
      const high=axis(side,5.276,-11.06);
      const lip=axis(side,5.276,-10.014);
      if(s>0) red.quad(low,far,high,lip);
      else red.quad(lip,high,far,low);
      for(let j=0;j<12;j++) {
        const t=.186+j*.064, p=5.236*t-.481;
        box(earth,side+s*.045,p/2+.176,-.619-9.47*t,.111,p,.162,axis);
      }
    }
    for (const x of [-2.061,0,2.061]) {
      silver.strut(point(x,0,-.173),point(x,1,-.173),.282,4,.612);
      dark.strut(point(x,0,1.087),point(x,1,1.087),.146,6);
      for(const s of signs) {
        const a=x+s*.072;
        glass.quad(point(a,s>0?0:1,.098),point(a,s>0?1:0,.098),
          point(a,s>0?1:0,1.037),point(a,s>0?0:1,1.037));
      }
      for(let i=0;i<=6;i++) silver.strut(point(x,i/6,-.076),point(x,i/6,1.091),.075);
    }
    foundation(red,0,5.287,-10.779,4.226,.74,axis);
    box(frame,0,5.361,-11.857,4.487,.319,3.966,axis);
    box(dark,0,5.557,-11.857,4.013,.149,3.957,axis);
    box(steel,0,6.077,-13.562,4.117,.92,.15,axis);
    box(steel,-2.084,6.077,-11.883,.146,.938,3.811,axis);
    box(silver,-2.084,6.602,-11.883,.141,.121,3.815,axis);
    for (let i=0;i<14;i++) {
      const z=109.976+.319*i;
      box(earth,87.719,2.61,z,.179,4.722,.076);
      if (i%3===0) box(light,87.573,3.541,z,.127,.837,.122);
    }
    const fascia:Face=(u,y,v=0)=>[84.482-v,y,97.173+u];
    box(earth,0,5.563,.257,4.118,.989,.646,fascia);
    printSign(g,fascia,font,'C1',[0,5.571,.617],1.437,.641,white.material);

    // A shallow glazed link between the B2 flank and C1. Columns and
    // bulkheads end above the separate public passage.
    box(beam,86.563,5.56,78.482,4.671,.519,5.786);
    box(frame,86.653,9.16,78.482,4.852,.383,5.904);
    for(const s of signs) {
      box(glass,86.536,7.271,78.482+s*2.663,4.594,3.158,.213);
      for(let j=0;j<=3;j++) box(silver,84.329+j*1.414,7.269,78.482+s*2.771,.124,3.341,.191);
    }

    // Roof equipment and panel rows are set back from the plaster rim.
    const roofAxis=localFace(99.174,108.873,-.439);
    for (const [i,n] of [14,14,13,12].entries()) {
      const z=-2.214*i;
      for(let j=0;j<n;j++) {
        const x=(j+.5-n/2)*1.289+.397*i;
        box(steel,x,h+.289,z,.142,.403,.312,roofAxis);
        pv.quad(roofAxis(x-.609,h+.211,z+.797),roofAxis(x+.609,h+.211,z+.797),
          roofAxis(x+.609,h+.651,z-.797),roofAxis(x-.609,h+.651,z-.797));
      }
    }
    const long=localFace(94.923,76.352,.014);
    box(frame,0,h+.382,0,6.551,.596,31.281,long);
    box(beam,0,h+.726,0,6.247,.143,30.683,long);
    for (let j=0;j<7;j++) {
      const z=(j-3)*4.124;
      box(zinc,-.132,h+1.091,z,4.138,.702,3.389,long);
      for(const s of signs) {
        box(steel,s*.974,h+1.492,z,1.668,.105,2.541,long);
        for(let k=0;k<5;k++) box(silver,s*.974,h+1.574,z-1.029+k*.517,1.741,.082,.115,long);
      }
    }
    const plant=localFace(110.748,85.581,1.138);
    for(let i=0;i<4;i++) {
      const x=(i-1.5)*5.182;
      box(zinc,x,h+.563,0,3.858,.963,2.715,plant);
      box(steel,x,h+1.071,0,3.121,.09,2.041,plant);
    }
    return survey.build();
  },
};
