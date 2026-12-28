import { grade, pair, quarter, type Frame, type Plaza } from './space-shanghai-world-plaza-kit';
import { elevator, plant } from './space-shanghai-world-plaza-fittings';

const ground=grade+.014;
const soffit=4.628;

function directory(k: Plaza, p: Frame) {
  const {m}=k;
  const {bar,quad}=p;
  for (const s of pair) {
    bar(m.metal,[s*1.42,ground,.096],[s*1.42,ground+1.313,-.256],.104);
    bar(m.dark,[s*1.42,ground,.376],[s*1.42,ground,-.369],.091);
  }
  quad(m.ink,[1.715,.946,.327],[1.715,1.66,-.289],[-1.715,1.66,-.289],[-1.715,.946,.327]);
  bar(m.metal,[-1.707,.955,.321],[1.707,.955,.321],.098);
  bar(m.brass,[-1.707,1.661,-.283],[1.707,1.661,-.283],.052);
  for(let i=0;i<=5;i++) {
    const x=-1.69+i*.676;
    bar(m.metal,[x,.95,.339],[x,1.667,-.277],.041);
  }
  for(let j=0;j<9;j++) {
    const y=.991+j*.076, z=.307-(y-.989)*.862;
    for(let i=0;i<5;i++) {
      const x=-1.617+i*.676;
      p.pane(j===8?m.brass:m.metal,x,x+.36+.132*Math.cos(2.7*i+j),y,y+.021,z+.019);
    }
  }
  for (let i=-2;i<=2;i++) plant(k,p,.592*i,ground,.664,.495);
}

function reception(k: Plaza) {
  const { m }=k;
  const { box,relief }=k.at();
  box(m.jade,0,8.252,6.976,13.48,15.984,.352);
  box(m.marble,0,8.245,7.116,3.996,16.066,.407);
  for (const s of pair) {
    for(let j=0;j<4;j++) {
      const top=4.14+j*3.557;
      const rise=s*(j%2?-1:1);
      relief(m.cream,[[s*1.944,top-2.22],[s*6.706,top-2.33+.617*rise],
        [s*6.706,top+.74*rise],[s*(j%2===0?1.46:2.163),top-.179]],7.119,.159);
      box(m.brass,s*1.989,top-1.924,7.368,.028,.584,.022);
    }
    directory(k,k.at(s*4.664,8.445,s*.144));
    plant(k,k.at(),s*5.326,ground,7.807,2.236,true);
  }
  // Warm front desk in front of the marble strip. The lower face folds
  // back into a bronze kick plate; the taller right return carries flowers.
  box(m.walnut,0,.719,9.473,4.588,.981,.796);
  relief(m.ash,[[-2.325,.224],[-.373,.224],[1.736,.527],[2.064,.262],[2.377,.59],
    [2.377,1.198],[-2.325,1.198]],9.757,.328);
  box(m.brass,.057,1.229,9.919,4.763,.219,.356);
  box(m.ink,.071,1.39,9.492,4.828,.114,1.266);
  box(m.ash,2.242,1.102,9.224,.773,.758,.928);
  box(m.dark,2.251,1.52,9.216,.828,.085,1.025);
  box(m.ink,-1.127,1.552,9.251,.481,.276,.081);
  box(m.metal,-1.127,1.466,9.254,.149,.168,.168);
  box(m.cream,.643,1.535,9.775,.321,.192,.049);
  box(m.ink,.641,1.543,9.804,.19,.038,.016);
  plant(k,k.at(),2.242,1.567,9.191,.418);
  for(let j=0;j<7;j++) {
    const stem=k.at(2.24,9.191,j*2.4);
    const y=1.992+.161*Math.sin(j*.906);
    stem.bar(m.leaf,[0,1.739,0],[.147,y,0],.013);
    stem.drum(m.red,.147,y,0,.051,.071,.073,5);
  }
  for (let j=0;j<4;j++) {
    const x=-2.599+j*1.677;
    const { drum }=k.at();
    drum(m.metal,x,.266,11.215,.183,.079,.151,10);
    drum(m.metal,x,.722,11.215,.027,.872,.03,8);
    drum(m.metal,x,1.166,11.215,.053,.104,.05,8);
    if (j!==2 && j!==3) box(m.red,x+.842,1.092,11.216,1.661,.064,.027);
  }
}

function gallery(k: Plaza, f: Frame) {
  const { m }=k;
  const { box,pane }=f;
  // The ground-floor shops are tucked behind the cantilever. Above them
  // short glazing sections sit between the slab edge and the handrail.
  for (let j=0;j<4;j++) {
    const x=-7.5+j*5;
    box(m.ink,x,2.398,-.317,4.958,4.33,.315);
    pane(m.retail,x-2.438,x+2.438,.392,3.754,-.126,4,1,j*5,71);
    box(m.jade,x,4.103,-.076,5,.779,.434);
    box(m.trim,x,3.728,.129,4.47,.047,.077);
    box(m.metal,x,2.121,-.012,.07,3.725,.145);
    for(const s of pair) box(m.metal,x+s*.226,1.427,.069,.044,.773,.063);
    box(m.jade,x-2.47,2.422,-.021,.251,4.428,.423);
  }
  for (const [j,y] of [soffit,9.335,13.579].entries()) {
    const top=j===2?16.22:y+4.712;
    box(m.cream,0,y+.151,3.483,20,.308,7.057);
    box(m.jade,0,y+.711,6.816,19.986,1.414,.362);
    box(m.brass,0,y+.036,7.001,20.034,.061,.067);
    pane(m.clear,-9.936,9.936,y+1.394,y+1.94,6.953);
    box(m.brass,0,y+1.94,6.971,19.99,.067,.084);
    box(m.cream,0,(top+y)/2,-.046,19.997,top-y,.178);
    for (let n=-2;n<=2;n++) {
      const x=n*3.832;
      f.relief(m.marble,[[x-.344,y+1.258],[x+.361,y+1.258],[x+.083,y+.657],[x-.078,y+.61]],6.995,.065);
      box(m.dark,x,y+1.656,6.932,.046,.599,.043);
      box(m.diffuser,x,y-.012,4.296,.226,.051,.203);
      if(j<2) {
        box(m.walnut,x,y+1.776,.11,2.902,2.997,.194);
        box(m.linen,x,y+1.63,.267,2.685,2.659,.172);
        box(m.trim,x,y+3.362,.147,2.721,.067,.083);
      }
    }
    for (const x of [-8,-3.1,2.4,7.1]) {
      box(m.cream,x,y+1.128,6.328,.496,1.631,.462);
      f.drum(m.leaf,x,y+2.021,6.313,.355,.377,.255,7);
    }
    box(m.trim,0,top-.173,1.612,19.82,.061,.075);
  }
  for (const x of [-7.093,0,7.093]) {
    f.drum(m.jade,x,2.414,5.093,.703,4.427,.703,12);
    f.drum(m.brass,x,.324,5.093,.731,.134,.726,12);
    for (const s of pair) {
      box(m.brass,x+s*.681,2.42,5.093,.084,4.324,.036);
      const lamp=f.sub(x+s*.709,5.093,-s*quarter);
      lamp.box(m.brass,0,3.974,.046,.205,.321,.176);
      lamp.relief(m.diffuser,[[-.438,4.354],[.431,4.354],[.086,3.617],[-.093,3.617]],.115,.066);
    }
  }
}

function throughHall(k: Plaza) {
  const {m}=k;
  const { box }=k.at();
  const roofY=4.306;
  box(m.jade,1.447,ground-.035,0,67.739,.07,6.973);
  box(m.cream,1.459,roofY+.187,0,67.785,.378,7.31);
  box(m.jade,1.203,2.331,-3.486,67.346,4.346,.231);
  box(m.jade,0,2.249,-2.964,15.127,4.109,.912);
  box(m.cream,0,2.294,4.727,13.846,4.181,4.437);
  for (const s of pair) {
    // Central double bank. Visitors enter at either end from the lobby.
    const bank=k.at(0,-s*2.023,s===1?0:Math.PI);
    bank.box(m.cream,0,2.293,-.252,15.328,4.187,.503);
    bank.box(m.jade,0,.292,.021,15.348,.142,.048);
    for (const x of [-5.712,-1.904,1.904,5.712]) {
      elevator(k,bank.sub(x,0),ground);
      bank.box(m.metal,x+1.313,1.781,.052,.42,.512,.134);
      bank.box(m.crown,x+1.313,1.788,.137,.369,.41,.058);
      bank.box(m.cream,x,3.992,.684,1.21,.662,1.381);
    }
    const row=k.at(s*14.661,-3.369);
    // Eight central doors, two here and the other two at the hotel.
    // The east return points towards those lifts and the cafe beyond.
    if (s<0) {
      for (const x of [-1.619,1.619]) elevator(k,row.sub(x,0),ground);
    } else {
      row.box(m.walnut,0,2.271,.055,6.501,4.117,.197);
      row.box(m.ink,0,2.203,.163,5.911,1.626,.143);
      row.box(m.trim,0,3.169,.133,5.789,.057,.133);
      row.text(m.brass,'3F - 5F',-1.514,2.197,.264,1.729,.284);
      row.text(m.white,'CAFE',.454,2.197,.264,1.228,.284);
      row.box(m.brass,1.786,2.204,.263,.783,.056,.049);
      row.relief(m.brass,[[2.55,2.201],[2.165,2.364],[2.165,2.043]],.247,.041);
    }
    const wing=k.at(s*23.828,-3.323);
    for (let j=-1;j<=1;j++) {
      wing.pane(m.hotel,j*4.44-2.185,j*4.44+2.185,.387,3.348,.057,3,1,18*j,28);
      wing.box(m.brass,j*4.44,3.354,.087,4.433,.071,.076);
      wing.box(m.cream,j*4.44-2.224,2.302,.011,.105,4.15,.221);
    }
    const length=s<0?19.25:21.851;
    box(m.jade,s*(12.966+length/2),2.314,3.441,length,4.216,.215);
    box(m.trim,s*(12.966+length/2),3.187,3.294,length-.317,.049,.089);
    box(m.cream,s*12.951,2.446,5.045,.247,4.581,3.363);
    box(m.cream,s*10.305,roofY+.129,5.163,5.589,.257,3.516);
    for(const side of pair) {
      const x=s*8.035,z=1.733*side;
      box(m.ink,x,.79,z,1.142,1.131,.389);
      box(m.metal,x,1.374,z,1.18,.123,.411);
      box(m.leaf,x+.314,1.454,z,.239,.045,.153);
      box(m.clear,x,1.017,z-side*.387,.329,.776,.352);
    }
    for(let j=0;j<7;j++) {
      const x=s*(10.524+j*3.202);
      box(m.diffuser,x,roofY-.037,0,.413,.073,1.059);
      box(m.metal,x,roofY-.008,.017,.53,.044,1.258);
    }
    for(const z of [-2.74,2.74]) box(m.brass,s*20.078,ground+.004,z,22.834,.009,.05);
    const sign=k.at(s*7.74,5.119,s<0?quarter:-quarter);
    sign.box(m.cream,0,2.28,-.451,3.835,4.18,.888);
    sign.text(m.brass,'OFFICE TOWER',0,2.925,.023,2.326,.21);
    sign.text(m.ink,'6F - 38F',0,2.528,.025,1.107,.172);
    sign.box(m.brass,0,1.349,.168,2.516,.048,.37);
    for (let j=-1;j<=1;j++) sign.box(m.clear,j*.855,1.752,.108,.028,.821,.343);
  }
  for(let j=-3;j<=3;j++) {
    const x=j*2.051;
    for(const s of pair) {
      const upper: [number,number,number]=[x-1.01,4.201,s*.435];
      const lower: [number,number,number]=[x-1.01,3.675,0];
      if (s>0) k.at().quad(m.diffuser,upper,lower,[x+1.01,3.675,0],[x+1.01,4.201,s*.435]);
      else k.at().quad(m.diffuser,lower,upper,[x+1.01,4.201,s*.435],[x+1.01,3.675,0]);
      k.at().bar(m.ink,upper,lower,.059);
    }
    box(m.jade,x,4.278,0,2.037,.068,1.014);
  }
  box(m.metal,0,3.679,0,14.416,.046,.061);
  for (const s of pair) box(m.brass,0,4.217,s*.446,14.456,.073,.074);
}

export function lobby(k: Plaza) {
  const { m }=k;
  const frame=k.at();
  const { box,slab }=frame;
  slab(m.jade,[[-12.983,3.44],[12.983,3.44],[12.983,26.931],[8.731,31.008],
    [-8.731,31.008],[-12.983,26.931]],grade-.037,ground+.002);
  slab(m.marble,[[-5.316,9.284],[5.316,9.284],[4.964,26.95],[-4.964,26.95]],ground-.018,ground+.008);
  throughHall(k);
  reception(k);
  for(const s of pair) {
    gallery(k,k.at(s*13.832,16.765,s*quarter));
    // Leave the jambs open below each lintel on the passage under the sign.
    box(m.jade,s*8.982,10.364,26.844,8.118,11.703,.29);
    box(m.cream,s*10.87,2.359,26.844,4.383,4.331,.291);
    box(m.jade,s*8.357,2.344,26.836,.641,4.327,.483);
    box(m.jade,s*5.208,2.411,26.873,.569,4.439,.446);
    box(m.brass,s*6.711,4.463,26.984,3.289,.174,.415);
    box(m.jade,s*13.27,10.449,5.326,1.291,11.61,3.227);
    box(m.cream,s*10.069,6.353,6.786,7.447,3.843,.316);
    box(m.marble,s*10.075,12.193,6.763,7.697,8.315,.376);
    box(m.jade,s*13.531,2.465,6.818,1.127,4.667,.333);
    box(m.jade,s*13.531,8.245,26.798,1.149,16.109,.365);
    box(m.brass,s*6.814,10.45,6.991,.104,11.654,.074);
    box(m.cream,s*6.199,14.562,27.088,4.478,3.295,.516);
    for(let j=0;j<5;j++) {
      const z=8.446+3.542*j;
      for(const x of [8.293,11.717]) box(m.diffuser,s*x,soffit-.046,z,.167,.107,.161);
      // Bronze strips follow the glossy jade floor into the two lift bays.
      box(m.brass,s*7.272,ground+.007,z,.033,.012,3.52);
      if (j%2===1) {
        const inset=frame.sub(s*6.325,z,quarter*.5);
        inset.box(m.brass,0,ground+.005,0,.774,.009,.774);
        inset.box(m.jade,0,ground+.009,0,.722,.008,.722);
        inset.box(m.brass,0,ground+.011,0,.238,.01,.238);
      }
    }
    for(const x of [1.792,5.917]) box(m.diffuser,s*x,16.139,16.986,.213,.173,17.643);
    for(const z of [7.68,14.424,21.186,25.834]) {
      box(m.cream,s*3.3,15.972,z,6.6,.527,.749);
      box(m.trim,s*3.291,15.717,z,5.854,.046,.116);
    }
    for (const x of [8.547,12.657]) plant(k,frame,s*x,ground,23.572,1.255,true);
  }
  box(m.cream,0,14.601,27.141,8.064,3.259,.302);
}
