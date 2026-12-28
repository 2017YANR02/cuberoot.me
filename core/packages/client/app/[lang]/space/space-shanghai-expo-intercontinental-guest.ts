import { both, frame, roomDepth, seq, TAU, width, type Hotel } from './space-shanghai-expo-intercontinental-kit';
import { pendant } from './space-shanghai-expo-intercontinental-decor';

const bedZ=-3.085;

export function expoGuest(h:Hotel) {
  const {R,m,box,drum,bar,deck,bounce}=h;
  const bottom=-roomDepth;
  // A standard king bay occupies one 4.8 m module in the angled west
  // wing. It is cut all the way through the guest curtain, not recessed
  // behind an opaque continuation of the glass shader.
  box(R,0,-.086,bottom/2,width,.172,roomDepth,m.wool);
  box(R,0,3.062,bottom/2,width,.272,roomDepth,m.chalk);
  for(const s of both) {
    box(R,s*2.341,1.475,bottom/2,.125,2.988,roomDepth,m.chalk);
    box(R,s*2.259,.064,bottom/2,.047,.128,roomDepth-.092,m.wood);
    box(R,s*2.067,2.854,-3.157,.47,.161,4.271,m.chalk);
    box(R,s*1.829,2.857,-3.159,.013,.02,4.16,m.gold);
  }
  box(R,0,2.824,-.628,4.593,.287,1.231,m.chalk);
  box(R,0,2.822,-7.46,4.595,.284,4.428,m.chalk);
  box(R,0,2.891,-5.219,4.56,.021,.068,m.gold);
  for(const s of both) {
    for(const j of seq(12))box(R,s*(.203+j*.126),2.678,-.593,.086,.02,.278,m.storm,'y');
  }
  for(const [x,z,y] of [[-.758,-.91,2.67],[1.61,-.91,2.67],[1.06,-3.133,2.915],[-.666,-3.11,2.915],[1.087,-6.247,2.669],[1.133,-8.378,2.669],[-.914,-5.99,2.669],[-.32,-7.231,2.669],[-1.75,-8.851,2.669]]) {
    drum(R,x,y,z,.072,.039,m.brass,10);
    drum(R,x,y-.021,z,.056,.018,m.glow,10);
    bounce(R(x,y-.081,z),.174);
  }
  for(const x of [-1.2,0,1.2]){
    box(R,x,1.411,-.058,.064,2.712,.112,m.storm);
  }
  box(R,0,.039,-.054,4.62,.096,.122,m.storm);
  box(R,.6,1.069,-.065,1.189,.057,.094,m.storm);
  box(R,1.09,1.103,-.123,.106,.022,.061,m.chrome);
  for(const sign of both){
    const f=frame(R,sign*1.944,-.218);
    for(const i of seq(30)){
      const point=(u:number,y:number)=>f((u-15)*.023*(1.05-.036*y),y,.052*Math.sin(u*1.77)+.009*Math.sin(y*5+u*.04));
      h.batch(m.linen).quad(point(i,.034),point(i,2.73),point(i+1,2.73),point(i+1,.034));
      if(i%3===0)bar(point(i,.034),point(i,2.72),.011,m.brass);
    }
    box(f,.009,2.634,0,.697,.064,.146,m.brass);
  }
  // The carpet stops at a pale travertine threshold in the wet room.
  deck(R,-2.304,.423,-9.6,-5.057,.011,m.marble);
  bed(h);
  writingDesk(h);
  readingCorner(h);
  vestibule(h);
}

function bed(h:Hotel) {
  const {R,m,box,soft,drum,batch,oval}=h;
  const f=frame(R,0,bedZ);
  const wall=frame(f,-2.238,0,-Math.PI/2);
  box(wall,0,1.381,-.011,4.713,2.739,.085,m.brass);
  for(const s of both){
    box(wall,s*1.831,1.4,.05,1.119,2.696,.073,m.mirror);
    box(wall,s*1.372,1.411,.09,.014,2.629,.013,m.chrome);
  }
  for(let u=0;u<7;u++)for(let v=0;v<7;v++){
    const x=(u-3)*.348,y=.237+v*.378;
    const mat=m.storm;
    box(wall,x,y,.083,.342,.369,.112,mat);
  }
  box(f,-1.015,.188,0,1.948,.329,1.927,m.wood);
  soft(f,-1.115,.391,0,2.128,.28,2.003,.121,m.linen);
  // Sweep the cover across the mattress. Further sections fold down on
  // both sides and at the foot. Stitch the silk strip to the same curve.
  const section=(u:number,v:number,dy=0)=>{
    const t=Math.max(0,Math.min(Math.PI/2,(u-1.92)*8.56));
    const s=Math.max(0,Math.min(Math.PI/2,(Math.abs(v)-.898)*8.278));
    const x=-2.046+Math.min(u,1.92)+.184*Math.sin(t);
    const z=Math.sign(v)*(Math.min(.898,Math.abs(v))+.152*Math.sin(s));
    const fluff=.018*Math.cos(2.94*v)-.016*Math.cos(3.156*u)+.008*Math.sin(13.973*v+3.04*u);
    const y=.662+fluff-.314*(1-Math.cos(t))-.281*(1-Math.cos(s));
    return f(x,y+dy,z);
  };
  const rows=[-1.086,-1.031,-.975,-.933,-.898,...seq(11).map(i=>(i-5)*.148),.898,.933,.975,1.031,1.086];
  const cols=[0,.262,.506,.653,.778,.923,1.066,1.214,1.344,1.477,1.615,1.713,1.82,1.92,1.951,1.997,2.05,2.071,2.103];
  for(let i=0;i<cols.length-1;i++)for(let j=0;j<rows.length-1;j++){
    const x=cols[i],u=cols[i+1],z=rows[j],v=rows[j+1];
    batch(m.white).quad(section(x,z),section(x,v),section(u,v),section(u,z));
    if(i>=7&&i<=10){
      batch(m.red).quad(section(x,z,.009),section(x,v,.009),section(u,v,.009),section(u,z,.009));
    }
  }
  // Woven double-ring medallions lie flat on the runner.
  for(const z of [-.597,0,.597])for(const radius of [.105,.082]){
    const dot=(a:number,r:number)=>section(1.457+r*Math.cos(a),z+r*Math.sin(a),.020);
    for(let j=0;j<20;j++){
      const a=j*TAU/20,b=(j+1)*TAU/20;
      batch(m.brass).quad(dot(a,radius),dot(a,radius-.012),dot(b,radius-.012),dot(b,radius));
    }
  }
  for(const s of both) {
    for(const [x,y,l] of [[-1.942,.898,.31],[-1.714,.792,.276]]){
      oval(f,x,y,s*.484,l*.861,.278,.505,m.white,14,9,.27);
    }
    const z=bedZ+s*1.508;
    box(R,-1.892,.437,z,.675,.07,.671,m.red);
    for(const dir of both)box(R,-1.893,.219,z+.311*dir,.663,.392,.061,m.red);
    box(R,-1.895,.111,z,.646,.064,.653,m.wood);
    box(R,-2.107,.768,z,.061,.152,.522,m.chalk);
    for(let i=0;i<5;i++){
      const t=z+(i-2)*.088;
      box(R,-2.061,.766,t,.03,.091,.073,m.taupe);
      box(R,-2.044,.759,t,.024,.069,.052,i%3?m.chalk:m.storm);
    }
    pendant(h,R,-1.852,z,1.206,.158,2.784);
    if(s===1){
      box(R,-1.883,.505,z,.317,.057,.22,m.night);
      box(R,-1.957,.545,z,.096,.052,.216,m.zinc);
      box(R,-1.826,.559,z,.062,.051,.191,m.night);
      for(const i of both)box(R,-1.824,.557,z+.091*i,.096,.069,.046,m.night);
    } else {
      drum(R,-1.812,.541,z,.081,.132,m.chrome);
      drum(R,-1.812,.617,z,.073,.015,m.white);
    }
  }
  oval(f,-1.509,.929,-.036,.139,.306,.351,m.red,12,9,.23);
  const bench=frame(f,.372,0);
  soft(bench,0,.414,0,.453,.139,1.554,.057,m.linen);
  for(const i of both) {
    box(bench,0,.057,i*.663,.412,.042,.04,m.chrome);
    for(const j of both)box(bench,j*.187,.192,i*.663,.04,.357,.043,m.chrome);
  }
  for(let i=-2;i<=2;i++)box(bench,0,.484,.257*i,.364,.005,.008,m.taupe);
}

function writingDesk(h:Hotel) {
  const {R,box,m,soft,bar,drum,oval}=h;
  const f=frame(R,2.186,-2.765,Math.PI/2);
  box(f,0,1.39,-.031,4.412,2.761,.154,m.pear);
  for(const x of [-1.651,-.55,.55,1.651]) {
    box(f,x,1.407,.053,.011,2.722,.008,m.brass);
  }
  box(f,-.225,1.432,.105,1.396,.842,.112,m.night);
  box(f,-.225,1.432,.168,1.314,.77,.023,m.storm);
  box(f,-.225,1.027,.172,.062,.008,.012,m.chrome);
  soft(f,.882,.768,.479,2.174,.078,.912,.192,m.pear,5);
  box(f,.824,.688,.453,1.974,.103,.752,m.wood);
  for(const x of [-.048,1.821]){
    box(f,x,.351,.489,.055,.701,.573,m.chrome);
    box(f,x,.032,.487,.157,.053,.603,m.storm);
  }
  const laptop=frame(f,.611,.601,.045);
  box(laptop,0,.824,0,.389,.026,.241,m.chrome);
  box(laptop,0,.842,0,.362,.012,.196,m.night);
  box(laptop,0,.951,-.117,.39,.239,.023,m.storm);
  box(laptop,0,.953,-.101,.361,.21,.009,m.mirror);
  drum(f,1.429,.824,.32,.127,.028,m.chrome,12);
  bar(f(1.429,.839,.32),f(1.598,1.291,.245),.025,m.chrome,6);
  bar(f(1.598,1.291,.245),f(1.153,1.422,.401),.027,m.chrome,6);
  soft(f,1.129,1.428,.417,.187,.053,.096,.022,m.brass,2);
  box(f,1.133,1.396,.419,.15,.011,.079,m.glow);
  const chair=frame(f,1.21,.953,Math.PI+.245);
  drum(chair,0,.256,0,.056,.384,m.zinc,10);
  for(const j of seq(5)) {
    const s=frame(chair,0,0,j*TAU/5);
    bar(s(0,.14,0),s(.311,.093),.039,m.chrome,6);
    oval(s,.314,.056,0,.046,.053,.045,m.night,7,4);
  }
  soft(chair,0,.48,0,.554,.113,.496,.095,m.linen);
  soft(chair,0,.759,-.193,.569,.413,.118,.052,m.linen);
  for(const x of [-.298,.298]){
    bar(chair(x,.461,-.168),chair(x,.589,-.183),.026,m.chrome,6);
    bar(chair(x,.589,-.183),chair(x,.589,.163),.027,m.chrome,6);
    bar(chair(x,.589,.163),chair(x,.478,.198),.028,m.chrome,6);
  }
}

function readingCorner(h:Hotel) {
  const {R,box,m,soft,bar,drum,oval}=h;
  const f=frame(R,-1.291,-.851,Math.PI+.795);
  for(const [z,w,d,height] of [[0,.812,.763,.386],[.883,.649,.481,.369]]) {
    drum(f,0,.209,z,.041,.312,m.chrome,9);
    for(const i of seq(4)){
      const q=frame(f,0,z,TAU*i/4);
      bar(q(0,.095),q(.273,.031),.043,m.storm,5);
    }
    soft(f,0,height,z,w,.179,d,.086,m.linen);
  }
  soft(f,0,.747,-.292,.793,.506,.202,.092,m.linen);
  for(const s of both) {
    oval(f,.217*s,.756,-.186,.038,.034,.011,m.taupe,6,4);
    soft(f,s*.392,.546,0,.142,.207,.58,.065,m.linen);
  }
  for(const [i,x] of [-.547,-.386].entries()){
    const y=.579-.116*i,z=-.503-.074*i;
    soft(R,x,y,z,.451,.057,.416,.047,m.red,2);
    for(const s of both)box(R,x+.195*s,y*.5,z,.037,y-.014,.36,m.red);
  }
  drum(R,-.633,.634,-.521,.109,.033,m.white,12);
  for(const i of seq(4))oval(R,-.626+.054*Math.cos(i*1.69),.684,-.526+.054*Math.sin(i*1.69),.041,.04,.039,m.red,6,4);
}

function vestibule(h:Hotel) {
  const {R,box,bar,drum,m,label}=h;
  const wall=-roomDepth+.046;
  const portal=frame(R,1.137,wall,Math.PI);
  box(R,-.977,1.498,wall,3.093,3.01,.12,m.wood);
  box(R,2.032,1.498,wall,.661,3.012,.12,m.wood);
  box(R,1.137,2.678,wall,1.189,.637,.118,m.wood);
  for(const s of both) box(portal,s*.555,1.205,0,.061,2.39,.213,m.brass);
  const swing=frame(R,.612,wall+.555,-.031);
  box(swing,0,1.182,0,.068,2.327,1.014,m.wood);
  box(swing,.04,1.492,.005,.01,.332,.294,m.chalk);
  box(swing,.051,1.076,.395,.053,.265,.088,m.chrome);
  bar(swing(.079,1.082,.399),swing(.079,1.082,.228),.024,m.night,6);
  // Guest lift corridor. This is a single open demonstration room.
  box(R,0,-.097,-roomDepth-1.014,7.424,.194,2.028,m.wool);
  box(R,1.137,.004,-roomDepth,1.11,.012,.089,m.brass);
  box(R,0,2.865,-10.644,7.423,.254,2.06,m.chalk);
  box(R,0,1.412,-11.631,7.428,2.854,.147,m.wood);
  for(const s of both) {
    box(R,s*3.67,1.392,-10.61,.11,2.822,2.074,m.wood);
    box(R,s*3.039,1.391,wall,1.416,2.808,.136,m.wood);
    box(R,s*2.073,1.372,-11.539,2.891,1.801,.058,m.brass);
    box(R,s*2.073,1.372,-11.491,2.786,1.699,.041,m.taupe);
    box(R,s*2.068,2.334,-11.503,2.814,.037,.088,m.gold);
    box(R,s*2.624,1.432,-9.721,.101,.471,.102,m.glow);
    box(R,s*2.624,1.429,-9.663,.136,.561,.051,m.brass);
  }
  label(portal,'18',[.89,1.546,.083],.252,.14,m.glow,.011);
  drum(R,1.172,2.735,-10.466,.109,.046,m.glow,10);
  box(R,2.058,1.322,-8.06,.449,2.654,2.602,m.wood);
  box(R,1.818,1.318,-8.044,.116,2.641,2.627,m.pear);
  for(const z of [-9.37,-8.124,-6.771])box(R,1.789,1.31,z,.061,2.584,.032,m.brass);
  for(const z of [-8.212,-8.046])box(R,1.717,1.201,z,.092,.35,.022,m.chrome);
  box(R,2.017,.465,-5.961,.646,.889,1.547,m.wood);
  box(R,2.016,.926,-5.956,.673,.061,1.603,m.marble);
  box(R,2.214,1.574,-5.956,.068,1.225,1.54,m.mirror);
  box(R,1.913,.986,-6.147,.376,.046,.689,m.wood);
  drum(R,1.953,1.153,-6.317,.119,.272,m.storm,12);
  drum(R,1.953,1.29,-6.317,.121,.03,m.chrome,12);
  for(const z of [-6.076,-5.919]){
    drum(R,1.903,1.072,z,.066,.121,m.white,10);
    drum(R,1.903,1.137,z,.057,.019,m.wood,10);
  }
  box(R,1.982,.291,-4.568,.683,.539,1.014,m.wood);
  for(let i=0;i<5;i++)box(R,1.949,.571,-4.926+.172*i,.653,.033,.083,m.brass);
}
