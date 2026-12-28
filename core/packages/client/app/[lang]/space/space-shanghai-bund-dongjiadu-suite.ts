import { localFace, roundedPlan, type Plan } from './space-shanghai-block';
import { pi, residence as y, sides2, type DongKit } from './space-shanghai-bund-dongjiadu-kit';
import { dongSalon } from './space-shanghai-bund-dongjiadu-salon';

// The columns and the L-shaped property boundary follow the north-east A
// unit in the published executive-floor plan. Furniture is a display fit-out.
const boundary: Plan=[[-1.5,-25.5],[25.5,-25.5],[25.5,-6],[12.24,-6],[12.24,-12],[-1.5,-12]];
const height=3.65;
function partitions(k:DongKit) {
  const {m,slab,box,bar}=k;
  slab(m.slate,boundary,y,.184);
  slab(m.paint,boundary,y+height+.152,.153);
  const divider=(x:number,z:number,w:number,d:number)=>box(m.wood,x,y+height/2,z,w,height,d);
  divider(-1.403,-18.759,.181,13.511);
  divider(5.419,-12.118,13.723,.221);
  divider(12.33,-9.086,.195,6.123);
  divider(18.922,-6.089,13.086,.168);
  divider(13.37,-12.222,2.453,.146);
  divider(20.715,-12.213,9.492,.174);
  divider(19.703,-10.497,.153,3.352);
  divider(19.71,-6.723,.168,1.367);
  // Real door gaps at x=14.60..15.96 and z=-8.82..-7.41.
  box(m.wood,15.289,y+3.143,-12.222,1.408,1.04,.146);
  box(m.wood,19.71,y+3.139,-8.112,.152,1.047,1.453);
  for(const x of [14.568,15.973])box(m.brass,x,y+1.342,-12.219,.048,2.688,.202);
  const openLeaf=localFace(14.452,-11.56,-pi*.462);
  bar(m.wood,openLeaf,0,y+1.322,0,1.34,2.646,.07);
  bar(m.brass,openLeaf,-.463,y+1.112,.047,.308,.038,.076);
  // Entry grille, inset double door and tall mesh light.
  const f=localFace(9.427,-12.243,pi);
  bar(m.slate,f,0,y+1.468,.039,2.864,2.926,.132);
  for(const s of sides2) {
    bar(m.wood,f,s*.563,y+1.367,.126,1.104,2.718,.12);
    bar(m.brass,f,s*.172,y+1.223,.226,.048,.905,.082);
    bar(m.strip,f,1.94*s,y+1.391,.062,.367,2.783,.131);
    for(let j=-4;j<=4;j++)bar(m.bronze,f,1.94*s+.044*j,y+1.409,.147,.019,2.817,.023);
  }
  // Deep statically placed columns with a fine brass reveal on the edge.
  for (const [x,z] of [[2.54,-22.314],[12.549,-22.318],[22.382,-18.811],[22.4,-9.571]]) {
    box(m.ivory,x,y+1.825,z,1.482,3.66,1.422);
    box(m.bronze,x,y+.091,z,1.523,.185,1.46);
    for(const s of sides2)box(m.brass,x+s*.658,y+1.795,z+.722,.021,3.483,.044);
  }
  for(const x of [2.41,12.47,24.867]) {
    for(let j=-4;j<=4;j++) {
      const z=-24.952+.107*Math.cos(j*2.958);
      k.drum(m.linen,[x+j*.122,y+1.826,z],.101,3.582,.126,6);
    }
  }
  for (const z of [-18.81,-9.56]) {
    for(let j=-4;j<=4;j++){
      const x=24.901+.106*Math.cos(j*2.904);
      k.drum(m.rug,[x,y+1.826,z+j*.119],.092,3.576,.137,6);
    }
  }
  // Slot diffusers and cove lines describe the ceiling grid. The reading
  // and bedside lights have their own housings at the occupied level.
  for(const z of [-24.58,-17.943,-13.176]){
    box(m.paint,11.859,y+3.578,z,26.413,.169,.751);
    box(m.strip,11.904,y+3.518,z+.394,26.056,.067,.057);
    box(m.slate,11.891,y+3.493,z-.272,24.993,.018,.066);
  }
  for(const x of [3.831,9.662,13.82,19.609,23.964])for(const z of [-23.527,-19.217,-14.634]){
    k.drum(m.bronze,[x,y+3.601,z],.126,.114);
    k.drum(m.lamp,[x,y+3.533,z],.086,.037);
  }
}

function study(k:DongKit) {
  const {m,box,bar,slab,drum}=k;
  const wall=localFace(20.875,-12.321,pi);
  bar(m.wood,wall,0,y+1.732,.069,7.448,3.504,.19);
  bar(m.slate,wall,0,y+.341,.351,7.429,.714,.56);
  for(let j=0;j<7;j++) {
    const u=(j-3)*1.041;
    bar(m.wood,wall,u,y+1.996,.155,.984,2.517,.101);
    bar(m.brass,wall,u-.508,y+2.011,.394,.024,2.619,.332);
    bar(m.wood,wall,u,y+.33,.641,.99,.569,.045);
    bar(m.brass,wall,u,y+.537,.671,.277,.019,.027);
    for(let i=0;i<3;i++) {
      const h=y+.859+i*.772;
      bar(m.wood,wall,u,h,.378,.977,.052,.364);
      bar(m.strip,wall,u,h+.036,.514,.834,.031,.053);
      if(j===3)continue;
      if((j+i)%3===0) {
        drum(m.brass,wall(u,h+.199,.382),.106,.327,.132,9);
        drum(m.ivory,wall(u,h+.403,.382),.087,.101,.126,9);
      } else for(let n=0;n<4;n++){
        const high=.219+.109*Math.sin(n*3.445+j);
        bar(n%2?m.rug:m.linen,wall,u-.234+n*.069,h+.032+high*.5,.358,.056,high,.194);
      }
    }
  }
  bar(m.slate,wall,0,y+2.019,.608,.971,1.323,.072);
  for(let j=0;j<16;j++){
    const q=(j-7.5)*.049;
    m.brass.strut(wall(q-.151,y+1.635+q*.38,.65),wall(q+.143,y+2.438-q*.381,.65),.015);
  }
  // A sloping trestle desk, soft-edged mat and individual brass pendant.
  slab(m.rug,roundedPlan(localFace(20.716,-15.31,0),2.709,1.639,5,16),y+.017,.021);
  for(const s of sides2) {
    const xx=20.614+s*1.426;
    m.wood.strut([xx,y+.012,-15.804],[xx-s*.249,y+.818,-15.804],.188,4,.702);
    m.brass.strut([xx+s*.113,y+.019,-15.45],[xx-s*.151,y+.747,-15.45],.034);
  }
  box(m.wood,20.618,y+.806,-15.779,3.725,.079,1.02);
  box(m.slate,20.522,y+.856,-15.805,1.359,.015,.707);
  box(m.linen,20.336,y+.871,-15.773,.336,.016,.424);
  box(m.brass,20.522,y+.898,-15.712,.014,.018,.178);
  box(m.bronze,20.56,y+2.485,-15.66,2.871,.062,.11);
  box(m.lamp,20.56,y+2.441,-15.66,2.782,.037,.082);
  for(const s of sides2)box(m.bronze,20.56+s*1.249,y+3.076,-15.661,.014,1.153,.014);
  for (const [x,z,s] of [[20.585,-14.783,1],[19.772,-16.916,-1],[21.335,-16.928,-1]]) {
    drum(m.bronze,[x,y+.112,z],.136,.153,.331,10);
    drum(m.grey,[x,y+.336,z],.049,.314,.062,8);
    drum(m.linen,[x,y+.493,z],.36,.128,.324,12);
    box(m.rug,x,y+.672,z+s*.289,.625,.59,.092);
  }
}

function kitchen(k:DongKit) {
  const {m,box,drum}=k;
  box(m.wood,.641,y+1.596,-13.127,3.906,3.203,1.721);
  for (let i=0;i<5;i++) {
    const x=-.88+i*.762;
    box(m.wood,x,y+1.596,-14.015,.736,3.098,.039);
    box(m.brass,x-.253,y+1.159,-14.042,.024,.522,.053);
  }
  for(const z of [-21.392,-17.158]) {
    box(m.wood,-.936,y+.452,z,.71,.923,4.194);
    box(m.ivory,-.932,y+.947,z,.859,.087,4.211);
    box(m.wood,-1.012,y+2.824,z,.562,1.645,4.151);
    box(m.strip,-.865,y+1.989,z,.184,.058,4.022);
  }
  box(m.slate,-.945,y+.998,-19.775,.523,.012,1.094);
  for (const s of sides2)drum(m.grey,[-.942,y+1.012,-19.775+s*.276],.187,.026,.187,12);
  box(m.wood,3.112,y+.472,-18.485,1.159,.938,4.265);
  box(m.ivory,3.182,y+.969,-18.493,1.431,.133,4.379);
  box(m.slate,3.136,y+1.041,-18.259,.685,.013,1.044);
  m.strut.chain([[2.681,y+1.025,-18.247],[2.681,y+1.372,-18.247],
    [2.974,y+1.373,-18.247],[2.974,y+1.27,-18.247]],.031,6);
}

function bedroom(k:DongKit) {
  const {m,box,drum,slab}=k;
  box(m.wood,16.817,y+.91,-6.365,5.298,1.867,.272);
  box(m.linen,16.819,y+.914,-6.587,3.399,1.429,.221);
  box(m.strip,16.818,y+1.727,-6.49,4.866,.054,.056);
  box(m.rug,16.829,y+.014,-8.324,4.415,.032,3.343);
  box(m.wood,16.822,y+.222,-7.889,2.385,.397,2.496);
  const f=localFace(16.822,-7.889,0);
  slab(m.linen,roundedPlan(f,1.16,1.224,6.8,20),y+.684,.284);
  slab(m.paint,roundedPlan(localFace(16.822,-8.353,0),1.183,.832,5.8,20),y+.753,.176);
  box(m.rug,16.824,y+.773,-8.686,2.247,.048,.463);
  for(const s of sides2) {
    slab(m.paint,roundedPlan(localFace(16.825+s*.554,-7.229,0),.494,.289,4,14),y+.846,.184);
    const x=16.817+1.768*s;
    drum(m.wood,[x,y+.296,-7.278],.364,.553,.342);
    drum(m.brass,[x,y+.602,-7.278],.373,.086,.371);
    drum(m.brass,[x,y+.889,-7.278],.064,.524,.083,8);
    drum(m.lamp,[x,y+1.258,-7.278],.133,.322,.21);
  }
  box(m.slate,17.634,y+1.442,-12.071,2.223,1.213,.131);
  box(m.strut,17.635,y+1.442,-11.992,2.105,1.082,.034);
}

function bath(k:DongKit) {
  const {m,box,slab}=k;
  const tub=localFace(24.209,-8.552,-pi/2);
  const rim=roundedPlan(tub,.912,.443,2.6,26),inside=roundedPlan(tub,.803,.355,2.55,26);
  slab(m.paint,rim,y+.575,.58,[inside]);
  slab(m.ivory,inside,y+.198,.21);
  m.strut.chain([tub(1.072,y+.011,-.147),tub(1.072,y+.841,-.147),
    tub(.713,y+.841,-.147),tub(.713,y+.745,-.147)],.045,7);
  box(m.wood,22.405,y+.484,-6.731,3.687,.576,.862);
  box(m.ivory,22.405,y+.818,-6.746,3.736,.132,.942);
  box(m.grey,22.41,y+1.953,-6.245,3.851,1.69,.086);
  for(const s of sides2) {
    const x=22.401+s*.912;
    const f=localFace(x,-6.751,0);
    slab(m.paint,roundedPlan(f,.322,.223,3,12),y+.956,.083);
    m.strut.chain([[x,y+.866,-6.433],[x,y+1.167,-6.433],[x,y+1.167,-6.731]],.033,6);
    box(m.strip,x+s*.939,y+1.944,-6.313,.043,1.645,.064);
  }
}

export function dongSuite(k:DongKit) {
  partitions(k);
  dongSalon(k);
  kitchen(k);
  study(k);
  bedroom(k);
  bath(k);
}
