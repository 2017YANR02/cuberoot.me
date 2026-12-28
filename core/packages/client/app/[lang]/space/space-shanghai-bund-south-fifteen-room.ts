import { localFace } from './space-shanghai-block';
import { pair, pi, room as y, roomX, type Fifteen } from './space-shanghai-bund-south-fifteen-kit';

const wallTop=y+3.067;
const corridor=localFace(0,-6.69,pi);

function hall(k: Fifteen) {
  const {m,box,span,floor,rect,print,lights}=k;
  floor(m.textile,-10.195,10.195,-10,-6.657,y,.149,.485);
  span(m.ivory,-10.22,10.22,wallTop,wallTop+.167,-10,-6.63);
  for (const t of pair) {
    span(m.wood,-10.193,10.193,y+.001,y+.014,-8.342+t*.787,-8.297+t*.787);
    box(m.wood,t*10.181,y+1.534,-8.325,.166,3.076,3.368);
  }
  const l=roomX+.328, r=roomX+1.587;
  span(m.ivory,-10.185,l,y,wallTop,-6.743,-6.591);
  span(m.ivory,r,10.187,y,wallTop,-6.743,-6.591);
  span(m.wood,l,r,y+2.369,wallTop,-6.744,-6.589);
  for (const u of [-8.026,-3.043,1.138,5.957,8.965]) {
    for (const t of pair) rect(m.wood,corridor,-u+t*.657,y+1.209,.063,.106,2.434,.163);
    rect(m.wood,corridor,-u,y+2.424,.094,1.427,.132,.151);
    if (u!==5.957) {
      rect(m.oak,corridor,-u,y+1.183,.096,1.217,2.365,.064);
      rect(m.brass,corridor,-u+.489,y+1.13,.171,.078,.391,.113);
    }
    rect(m.dark,corridor,-u+.927,y+1.615,.099,.394,.583,.092);
    rect(m.globe,corridor,-u+.927,y+1.864,.154,.341,.036,.021);
    if (u===5.957) print(m.neon,corridor,'5F',[-u+.927,y+1.584,.158],.221,.178);
    else {
      rect(m.brass,corridor,-u+.926,y+1.563,.153,.094,.094,.023);
      rect(m.slate,corridor,-u+.926,y+1.417,.155,.208,.042,.027);
    }
    box(m.brass,u,wallTop-.041,-8.387,.516,.075,.142);
    box(m.globe,u,wallTop-.086,-8.387,.477,.031,.126);
    lights.push([u,wallTop-.24,-8.28,1.241]);
  }
  const door=localFace(r-.035,-6.568,pi/2-.017);
  rect(m.wood,door,.586,y+1.163,0,1.17,2.326,.079);
  rect(m.brass,door,1.025,y+1.01,.074,.211,.046,.073);
  rect(m.frame,door,1.126,y+1.119,.043,.085,.278,.033);
}

function sleeping(k: Fifteen) {
  const {m,box,drum,oval,soft,lights,feet}=k;
  const z=-2.754;
  box(m.wood,2.659,y+1.524,z,.147,3.04,3.149);
  box(m.textile,2.754,y+.804,z,.145,1.413,3.057);
  box(m.globe,2.802,y+1.541,z,.062,.041,3.039);
  for (const t of pair) {
    // A burnt-orange panel and a stepped fan inlay echo the lobby arches.
    const u=z+t*.71;
    box(m.clay,2.748,y+2.179,u,.067,1.012,1.326);
    for (let j=-4;j<=4;j++) {
      const angle=.29*j;
      m.brass.strut([2.792,y+1.756,u],[2.792,y+1.756+.788*Math.cos(angle),u+.631*Math.sin(angle)],.013);
    }
    box(m.brass,2.777,y+2.711,u,.063,.019,1.386);
  }
  box(m.wood,3.806,y+.168,z,1.912,.332,1.825);
  box(m.globe,4.784,y+.204,z,.028,.03,1.774);
  soft(m.ivory,3.848,y+.345,z,2.079,.214,1.861,.083);
  soft(m.linen,3.839,y+.514,z,2.07,.18,1.85,.073);
  soft(m.linen,4.019,y+.617,z,1.774,.169,1.997,.079);
  soft(m.linen,3.369,y+.705,z,.349,.101,1.973,.05);
  soft(m.textile,4.67,y+.709,z,.358,.028,2.003,.012);
  feet.push([3.851,y,z,.982,.897,.295]);
  for (const t of pair) {
    const u=z+t*.434;
    soft(m.linen,3.043,y+.839,u,.522,.25,.829,.107,t*.036);
    soft(m.linen,3.018,y+1.026,u,.313,.386,.752,.132,t*.043);
    soft(m.clay,3.331,y+.912,u,.197,.406,.461,.088,-t*.168);
    const v=z+t*1.261;
    drum(m.wood,3.102,y+.295,v,.224,.559,.184,12);
    drum(m.oak,3.102,y+.591,v,.282,.051,.282,16);
    feet.push([3.106,y,v,.218,.225,.169]);
    box(m.dark,2.836,y+.826,v,.048,.167,.331);
    for (const j of pair) box(m.brass,2.873,y+.823,v+j*.066,.041,.068,.081);
    box(m.brass,2.857,y+1.223,v,.057,.307,.084);
    box(m.brass,2.964,y+1.271,v,.23,.041,.045);
    oval(m.globe,3.083,y+1.222,v,.162,.212,.164);
    lights.push([3.161,y+1.174,v,.442]);
  }
  // Smart speaker and bedside controls.
  drum(m.ink,3.091,y+.692,z+1.278,.085,.136,.081,10);
  drum(m.globe,3.091,y+.764,z+1.278,.065,.009,.067,10);
}

function windowNook(k: Fifteen) {
  const {m,box,drum,soft,feet,lights}=k;
  box(m.marble,roomX,y+.184,-.539,3.52,.212,.479);
  box(m.oak,roomX,y+.223,-.798,1.943,.443,.631);
  soft(m.textile,roomX,y+.469,-.814,1.989,.156,.641,.067);
  soft(m.textile,roomX,y+.654,-.548,2.039,.449,.179,.072,0,.101);
  feet.push([roomX,y,-.822,.965,.343,.177]);
  for (const t of pair) {
    soft(t>0?m.clay:m.ink,roomX+t*.747,y+.737,-.771,.414,.397,.19,.065,t*.25,.096);
    const u=roomX+t*1.789;
    for (let i=0;i<14;i++) {
      const a=u+(i-7)*.072, b=a+.072;
      const z0=-.721-.111*Math.cos(i*1.667), z1=-.721-.111*Math.cos((i+1)*1.667);
      m.textile.quad([a,y+.028,z0],[a,y+2.938,z0-.057],[b,y+2.938,z1-.057],[b,y+.034,z1]);
    }
  }
  box(m.wood,roomX,y+2.898,-.678,4.667,.224,.464);
  box(m.globe,roomX,y+2.813,-.922,4.323,.024,.018);
  const x=6.04,z=-1.598;
  drum(m.brass,x,y+.065,z,.266,.058,.238,14);
  drum(m.frame,x,y+.364,z,.042,.584,.046,8);
  drum(m.oak,x,y+.687,z,.414,.079,.414,22);
  feet.push([x,y,z,.232,.232,.206]);
  box(m.ink,x-.064,y+.743,z,.281,.029,.206,-.151);
  box(m.linen,x-.063,y+.752,z,.27,.018,.201,-.151);
  drum(m.linen,x+.193,y+.792,z-.073,.063,.121,.069);
  drum(m.wood,x+.193,y+.855,z-.073,.054,.007,.054);
  lights.push([roomX,y+2.682,-.91,.648]);
}

function screenAndMinibar(k: Fifteen) {
  const {m,box,drum,rect,print,feet,lights}=k;
  const f=localFace(7.411,-2.786,pi/2);
  rect(m.textile,f,0,y+1.58,.066,2.633,2.95,.107);
  rect(m.frame,f,0,y+1.511,.163,1.689,.995,.112);
  rect(m.ink,f,0,y+1.513,.225,1.634,.917,.017);
  print(m.ivory,f,'UrCove',[0,y+1.581,.241],.771,.175);
  print(m.ivory,f,'SHANGHAI ON THE BUND',[0,y+1.392,.243],.77,.048);
  rect(m.wood,f,0,y+.712,.238,2.227,.116,.347);
  rect(m.globe,f,0,y+.646,.361,2.014,.023,.042);
  rect(m.dark,f,.362,y+.806,.27,.267,.046,.067);
  lights.push([7.032,y+.583,-2.787,.38]);
  // Dry bar faces the passage, leaving 1.5 m between it and the bath.
  box(m.wood,7.064,y+1.433,-5.382,.651,2.867,2.208);
  feet.push([7.064,y,-5.38,.339,1.151,.208]);
  box(m.oak,6.713,y+1.489,-6.096,.076,2.725,.728);
  box(m.brass,6.652,y+1.109,-5.824,.04,.827,.037);
  box(m.dark,6.721,y+.494,-4.921,.076,.852,1.188);
  box(m.slate,6.644,y+.853,-4.922,.053,.047,.993);
  box(m.marble,6.784,y+1.014,-4.918,.638,.094,1.363);
  box(m.globe,6.732,y+1.977,-4.891,.178,.041,1.211);
  box(m.dark,6.568,y+1.237,-4.652,.212,.348,.222);
  box(m.frame,6.493,y+1.376,-4.652,.279,.127,.214);
  drum(m.linen,6.411,y+1.147,-4.652,.052,.113,.058,10);
  for (const t of pair) {
    const z=-5.171+t*.112;
    drum(m.brass,6.623,y+1.119,z,.065,.11,.044,10);
    drum(m.ivory,6.623,y+1.173,z,.068,.007,.067,9);
  }
  lights.push([6.428,y+1.884,-4.849,.631]);
}

function bath(k: Fifteen) {
  const {m,span,box,drum,soft,rect,lights,feet}=k;
  const near=5.085;
  span(m.marble,2.598,near,y,y+.025,-6.61,-4.323);
  span(m.marble,2.603,near,y,wallTop,-4.377,-4.292);
  span(m.ivory,near-.013,near+.104,y,wallTop,-4.813,-4.287);
  span(m.ivory,near-.013,near+.104,y,wallTop,-6.611,-5.923);
  span(m.ivory,near-.012,near+.104,y+2.33,wallTop,-5.927,-4.811);
  box(m.brass,near+.105,y+2.313,-5.356,.042,.043,1.223);
  const f=localFace(0,-6.579,0);
  rect(m.wood,f,4.548,y+.443,.236,.946,.596,.456);
  rect(m.brass,f,4.548,y+.651,.471,.741,.028,.048);
  // Mitred stone counter with a recessed porcelain bowl and drain.
  const x=4.546, z=-6.306;
  for (const t of pair) {
    box(m.marble,x+t*.39,y+.838,z-.016,.247,.202,.537);
    box(m.ivory,x+t*.257,y+.855,z,.022,.163,.289);
  }
  box(m.marble,x,y+.838,z+.195,.533,.202,.115);
  box(m.marble,x,y+.838,z-.211,.534,.202,.147);
  box(m.ivory,x,y+.781,z,.524,.073,.275);
  drum(m.slate,x,y+.822,z-.064,.037,.015,.036,12);
  drum(m.brass,x,y+1.035,z-.201,.025,.204,.026,12);
  box(m.brass,x,y+1.131,z-.114,.046,.043,.197);
  drum(m.brass,x,y+1.106,z-.026,.021,.073,.021,8);
  for (const t of pair) {
    const u=x+.379+t*.053;
    drum(m.silver,u,y+.997,z-.16,.042,.116,.04,8);
    drum(m.brass,u,y+1.069,z-.16,.031,.033,.031,8);
  }
  soft(m.linen,x-.361,y+.973,z,.131,.074,.29,.027);
  soft(m.linen,x-.358,y+1.036,z,.129,.063,.266,.025);
  rect(m.globe,f,4.538,y+1.731,.051,.916,1.268,.033);
  rect(m.frame,f,4.538,y+1.729,.072,.863,1.209,.032);
  rect(m.silver,f,4.538,y+1.729,.089,.844,1.192,.014);
  rect(m.globe,f,4.544,y+2.599,.174,.837,.033,.143);
  lights.push([4.489,y+2.371,-6.209,1.052]);
  feet.push([4.541,y+.025,-6.348,.421,.257,.237]);
  // Wet area and WC, divided by the short shower screen.
  span(m.glass,2.678,3.716,y+.04,y+2.282,-5.528,-5.507);
  box(m.brass,3.716,y+1.154,-5.516,.038,2.256,.051);
  box(m.brass,3.16,y+2.289,-5.516,1.159,.05,.057);
  box(m.marble,2.739,y+1.357,-5.481,.143,2.71,2.176);
  box(m.brass,2.855,y+1.667,-4.966,.034,1.317,.038);
  box(m.brass,3.016,y+2.312,-4.966,.341,.047,.04);
  drum(m.dark,3.198,y+2.284,-4.966,.188,.042,.189,13);
  for (const t of pair) {
    box(m.brass,2.846,y+1.054,-4.971+t*.114,.127,.051,.041);
    drum(m.oak,3.004,y+.941,-4.514+t*.084,.041,.218,.043,8);
    drum(m.brass,3.004,y+1.073,-4.514+t*.084,.031,.048,.032,8);
  }
  box(m.marble,3.013,y+.809,-4.518,.328,.043,.281);
  soft(m.ivory,3.263,y+.255,-6.089,.708,.422,.424,.148);
  soft(m.linen,3.302,y+.479,-6.091,.707,.066,.46,.031);
  box(m.ivory,2.91,y+.425,-6.091,.189,.798,.423);
  lights.push([3.414,y+2.263,-4.637,.841]);
}

export function room(k: Fifteen) {
  const {m,span,box,floor,lights}=k;
  hall(k);
  // The finished 4.80 by 6.16 m plan is inside the 26–30 square metre
  // range published for the executive Bund view king.
  floor(m.oak,2.515,7.485,-6.657,-.283,y,.153,.233);
  span(m.ivory,2.49,7.516,wallTop,wallTop+.127,-6.665,-.277);
  span(m.ivory,2.474,2.602,y,wallTop,-6.623,-.301);
  span(m.ivory,7.398,7.511,y,wallTop,-6.626,-.298);
  for (const t of pair) {
    box(m.ivory,roomX+t*2.09,wallTop-.11,-3.432,.633,.24,6.214);
    box(m.globe,roomX+t*1.759,wallTop-.104,-3.43,.024,.16,6.173);
    box(m.wood,roomX+t*2.364,y+.062,-3.44,.075,.117,6.121);
    for (const z of [-1.46,-3.91,-5.81]) {
      box(m.brass,roomX+t*1.362,wallTop-.023,z,.153,.048,.151);
      box(m.globe,roomX+t*1.362,wallTop-.056,z,.132,.022,.134);
      lights.push([roomX+t*1.362,wallTop-.188,z,.84]);
    }
  }
  sleeping(k);
  windowNook(k);
  screenAndMinibar(k);
  bath(k);
}

