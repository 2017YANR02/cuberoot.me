import { planPoint, wall, type Face } from './space-shanghai-block';
import { both, frame, guest, level, oblong, pi, riverSetback, run, type Waldorf } from './space-shanghai-qiantan-waldorf-kit';
import { clubChair, divan, fittings, readingLamp, tulipTable } from './space-shanghai-qiantan-waldorf-fitout';
import { monogram } from './space-shanghai-qiantan-waldorf-decks';

// The front of this bay is the river-facing glazing line, not the edge of
// the balcony. Inside the two party walls there is about 52 m² of clear
// plan. Doors and furniture share the same centre lines as the shell.
const floor=.05, ceiling=2.946;
const entry=.87, back=-9.08, bedCentre=-4.147;
const width=guest.pitch, half=width/2;

function doorway(k:Waldorf, f:Face) {
  const {m}=k;
  const {box,rod,lamp}=fittings(k,f);
  // An actual carpeted stretch of hall behind the suite. Keep the front
  // wall open between the door stops and hang the leaf inside the room.
  box(m.rose,[0,.023,back-1.011],[14.13,.047,2.026]);
  box(m.plaster,[0,1.552,back-2.017],[14.1,3.117,.12]);
  box(m.linen,[0,3.014,back-1.06],[14.144,.164,2.146]);
  for(const side of both) {
    const l=side<0?-7.1:entry+.625,r=side<0?entry-.625:7.1;
    box(m.plaster,[(l+r)/2,1.561,back],[r-l,3.122,.138]);
    box(m.bronze,[(l+r)/2,.098,back-.086],[r-l,.166,.032]);
    box(m.timber,[7.04*side,1.551,back-1.028],[.158,3.109,2.085]);
    const x=entry+side*.62;
    box(m.bronze,[x,1.233,back],[.069,2.441,.196]);
    box(m.line,[side*6.898,2.116,back-1.094],[.169,.026,1.132]);
    const adjacent=side*4.97;
    box(m.timber,[adjacent,1.22,back-.094],[1.204,2.442,.102]);
    box(m.gold,[adjacent-.468,1.062,back-.155],[.059,.41,.045]);
    box(m.sill,[adjacent+.895,1.71,back-.126],[.048,.054,.174]);
    lamp(adjacent+.895,1.71,back-.196,.513,.069);
  }
  box(m.plaster,[entry,2.765,back],[1.25,.744,.139]);
  box(m.bronze,[entry,2.431,back],[1.324,.091,.193]);
  box(m.timber,[entry+.594,1.247,back+.552],[.071,2.387,1.176]);
  box(m.gold,[entry+.542,1.126,back+1.007],[.049,.293,.081]);
  rod(m.bronze,[entry+.489,1.123,back+.857],[entry+.489,1.123,back+1.029],.035);
  rod(m.gold,[entry+.487,1.123,back+1.027],[entry+.552,1.123,back+1.027],.034);
  box(m.sill,[entry,.049,back],[1.182,.015,.146]);
  box(m.sill,[entry-.939,1.773,back-.123],[.054,.064,.167]);
  lamp(entry-.939,1.773,back-.201,.452,.069);
  box(m.bronze,[entry-.926,1.304,back-.106],[.278,.201,.057]);
  monogram(k,frame(f,entry-.926,1.307,back-.141,pi),.097,m.gold);
  // Opposing luggage bench and a bank of tall, brass-edged wardrobe doors.
  box(m.timber,[2.533,1.471,-7.659],[.732,2.865,2.665]);
  for(let j=0;j<4;j++){
    const z=-8.641+j*.655;
    box(m.linen,[2.158,1.51,z],[.039,2.753,.642]);
    box(m.gold,[2.107,1.198,z+(j%2?-.267:.267)],[.051,.58,.036]);
  }
  box(m.timber,[-2.574,.249,-7.829],[.683,.427,1.948]);
  box(m.linen,[-2.545,.499,-7.829],[.702,.116,1.938],.048);
  box(m.bronze,[-2.88,1.698,-7.82],[.068,1.791,1.916]);
  box(m.mirror,[-2.846,1.698,-7.82],[.027,1.743,1.864]);
  box(m.plaster,[0,2.84,-7.587],[5.914,.232,2.947]);
  for(let i=-1;i<=1;i++)box(m.opal,[i*1.361,2.72,-7.624],[.082,.022,.082]);
}

function kingBed(k:Waldorf, f:Face) {
  const {m}=k;
  const {box,drum,loop,oval,rod}=fittings(k,f);
  // +z is the foot of the bed. Two rolls of pillows nest against the
  // low lacquered panel, with a turned-back sheet over the duvet.
  box(m.bronze,[0,.574,-.039],[3.99,1.126,.19]);
  box(m.linen,[0,1.978,-.086],[3.986,1.716,.099]);
  box(m.gold,[0,1.144,.037],[3.983,.013,.056]);
  box(m.line,[0,1.133,.049],[3.974,.012,.058]);
  box(m.bronze,[0,.16,1.087],[1.94,.31,2.059],.075);
  box(m.silk,[0,.379,1.115],[2.042,.212,2.126],.1);
  box(m.silk,[0,.528,1.407],[2.152,.218,1.722],.104);
  box(m.silk,[0,.635,.785],[2.147,.121,.312],.058,.037);
  for(const side of both){
    box(m.silk,[side*1.043,.414,1.448],[.082,.43,1.55],.039,0,-side*.08);
    box(m.silk,[side*.484,.707,.256],[.884,.474,.187],.088,-.18,side*.044);
    box(m.silk,[side*.446,.664,.439],[.831,.389,.183],.077,-.36,-side*.036);
    const x=1.469*side,z=.383;
    drum(m.jade,[x,.253,z],.231,.492,.244,12);
    drum(m.bronze,[x,.078,z],.251,.093,.234,12);
    for(let j=0;j<8;j++) {
      const t=j*pi/4;
      box(m.jade,[x+.236*Math.cos(t),.288,z+.236*Math.sin(t)],[.066,.385,.056]);
    }
    drum(m.gold,[x,.498,z],.305,.024,.288,16);
    drum(m.jade,[x,.536,z],.32,.062,.311,16);
    rod(m.bronze,[x,1.141,z],[x,2.949,z],.014);
    loop(m.bronze,[x,1.118,z],.198,.011,true,18);
    loop(m.gold,[x,1.118,z],.144,.009,true,15);
    oval(m.opal,[x,1.121,z],[.064,.071,.065],10);
    if(side<0) {
      box(m.bronze,[x,.589,z],[.196,.044,.126],.014);
      box(m.gold,[x,.616,z],[.144,.012,.071]);
    }
  }
}

function salon(k:Waldorf, f:Face) {
  const {m}=k;
  const {box,rod,drum,bouquet,lamp}=fittings(k,f);
  const seat=frame(f,2.368,.073,-1.37,pi/2);
  const back=fittings(k,seat);
  box(m.rug,[1.367,.063,-1.419],[2.819,.027,2.35]);
  back.box(m.bronze,[0,1.021,-.458],[1.964,2.066,.137],.062);
  back.box(m.amber,[0,1.024,-.412],[1.926,2.019,.125],.059);
  for(const side of both)back.box(m.gold,[side*.493,1.187,-.346],[.008,1.674,.012]);
  divan(k,seat,1.86,m.silk,m.jade);
  const table=frame(f,1.221,.077,-1.379);
  tulipTable(k,table,m.jade,.478,.721);
  bouquet(1.26,.8,-1.329,.64);
  drum(m.ivory,[1.098,.813,-1.673],.083,.023,.072);
  drum(m.silk,[1.099,.86,-1.677],.049,.084,.034,10);
  clubChair(k,frame(f,.793,.078,-.674,-2.36),m.amber,m.timber);
  drum(m.linen,[.729,.296,-2.078],.295,.44,.294,18);
  drum(m.bronze,[.729,.173,-2.078],.299,.028,.299,18);
  box(m.bronze,[2.748,1.325,-.445],[.249,.042,.053]);
  lamp(2.621,1.323,-.441,.382,.062);
  // The minibar doubles as a shallow console facing the lounge.
  box(m.bronze,[-2.559,.466,-1.359],[.595,.846,1.407]);
  for(let i=0;i<18;i++) {
    const z=-2.009+i*.077;
    box(m.jade,[-2.254,.483,z],[.052,.769,.069]);
  }
  for(const side of both)box(m.gold,[-2.219,.552,-1.355+side*.073],[.043,.26,.017]);
  box(m.marble,[-2.54,.925,-1.359],[.676,.092,1.473],.042);
  drum(m.sill,[-2.462,.989,-1.629],.201,.038,.201,14);
  for(const s of both)drum(m.ivory,[-2.47,1.065,-1.627+s*.071],.05,.113,.041,9);
  readingLamp(k,frame(f,-2.593,.971,-.897),.582);
  box(m.timber,[-2.893,1.937,-1.378],[.048,.894,1.11]);
  box(m.linen,[-2.861,1.937,-1.378],[.022,.859,1.079]);
  for(const side of both)rod(m.gold,[-2.85,1.501,-1.375+side*.537],[-2.85,2.371,-1.375+side*.537],.023);
}

function bath(k:Waldorf, f:Face, base:number) {
  const {m,plate}=k;
  const {box,lamp,drum,rod}=fittings(k,f);
  box(m.marble,[-1.882,.058,-4.537],[2.069,.027,4.329]);
  box(m.timber,[-1.891,1.51,-6.665],[2.113,2.951,.161]);
  box(m.plaster,[-.818,1.518,-4.555],[.166,2.994,4.347]);
  // The screen sits on the dry face of the washroom wall.
  box(m.bronze,[-.706,1.36,-4.121],[.069,.908,1.584],.027);
  box(m.mirror,[-.663,1.36,-4.121],[.019,.864,1.537]);
  box(m.gold,[-.65,.911,-4.121],[.019,.01,.114]);
  for(const side of both)box(m.gold,[-.731,1.475,-4.555+side*2.135],[.035,2.894,.026]);
  // Two folded leaves on either side of a clear passage. Each leaf
  // carries four lights of reeded glass in a slim dark frame.
  for(const side of both)for(let j=0;j<2;j++){
    const leaf=frame(f,-1.887+side*(.859-j*.184),.072,-2.438,side*(j?1.024:-1.024));
    const p=fittings(k,leaf);
    for(const s of both)p.box(m.bronze,[s*.168,1.34,0],[.024,2.684,.055]);
    for(let i=0;i<=4;i++)p.box(m.bronze,[0,i*.662+.023,0],[.336,.045,.05]);
    k.sheet(leaf,m.clear,-.163,.163,.025,2.66,0);
  }
  box(m.bronze,[-1.88,2.766,-2.437],[2.118,.075,.317]);
  box(m.plaster,[-1.88,2.907,-2.437],[2.102,.239,.338]);
  // A real recessed bowl, water below the rim, and a floor-mounted tap.
  const rim=oblong(f,-2.396,-3.936,.813,1.834,.384,6);
  const bowl=oblong(f,-2.396,-3.936,.687,1.695,.315,6);
  plate(m.ivory,rim,base+.635,.574,[bowl]);
  plate(m.water,bowl,base+.516,.09);
  rod(m.gold,[-2.79,.073,-4.656],[-2.79,.842,-4.656],.039,true);
  rod(m.gold,[-2.79,.828,-4.656],[-2.497,.828,-4.656],.037,true);
  rod(m.gold,[-2.498,.844,-4.656],[-2.498,.751,-4.656],.036);
  box(m.ivory,[-2.395,.661,-3.414],[.858,.044,.237],.021);
  drum(m.sill,[-2.361,.747,-3.415],.042,.131,.051,10);
  // Twin vanities with inset basins, mirrored doors and a towel shelf.
  box(m.marble,[-1.896,.822,-6.249],[1.926,.104,.676],.05);
  for(const side of both) {
    const x=-1.891+side*.507;
    box(m.bronze,[x,.468,-6.294],[.823,.615,.664],.074);
    for(const d of both)box(m.gold,[x+d*.356,.105,-6.058],[.026,.169,.034]);
    box(m.gold,[x,.542,-5.958],[.746,.014,.016]);
    box(m.bronze,[x,1.739,-6.54],[.805,1.344,.088],.039);
    box(m.mirror,[x,1.74,-6.496],[.751,1.274,.016]);
    drum(m.ivory,[x,.884,-6.208],.258,.036,.224,16,.686);
    drum(m.sill,[x,.904,-6.202],.219,.008,.22,16,.694);
    rod(m.gold,[x,.837,-6.461],[x,1.082,-6.461],.028);
    rod(m.gold,[x,1.074,-6.461],[x,1.074,-6.291],.028);
    box(m.sill,[x+side*.433,1.743,-6.5],[.032,.044,.205]);
    lamp(x+side*.433,1.743,-6.397,.328,.049);
  }
  box(m.bronze,[-1.893,.899,-6.24],[.286,.05,.246]);
  for(const side of both){
    const x=-1.893+side*.065;
    drum(m.silk,[x,.994,-6.239],.044,.144,.044,9);
    drum(m.gold,[x,1.093,-6.239],.028,.054,.028,9);
  }
  box(m.timber,[-1.893,.335,-6.231],[.211,.05,.531]);
  box(m.silk,[-1.894,.414,-6.247],[.183,.11,.417],.043);
  box(m.silk,[-1.894,.533,-6.247],[.178,.127,.416],.042);
}

function terrace(k:Waldorf, f:Face) {
  const {m,g}=k;
  const {box,lamp,drum}=fittings(k,f);
  const left=-1.327, right=.187;
  k.sheet(f,m.clear,-half,left,.04,3.068,0);
  k.sheet(f,m.clear,right,half,.04,3.068,0);
  for(const x of [-2.959,left,right,1.567,2.959])box(m.bronze,[x,1.579,0],[.059,3.157,.089]);
  for(const y of [.049,3.052])box(m.bronze,[0,y,.039],[width,.048,.142]);
  for(const y of [.971,1.347])box(m.gold,[right+.055,y,-.069],[.148,.024,.071]);
  box(m.gold,[right+.123,1.158,-.101],[.021,.407,.028]);
  // The lining and the sheer both carry a pleated silhouette.
  for(const d of both)for(let j=0;j<2;j++) {
    const pleat=(depth:number)=>run(36,t=>planPoint(f,d*(2.897-(j?.541:.781)*t),
      -depth-j*.129+.054*Math.sin(t*pi*18)));
    const hem=[...pleat(.132),...pleat(.151).reverse()];
    const base=f(0,0)[1];
    wall(g,hem,base+.062,base+2.955,j?m.linen:m.silk);
  }
  const deck=frame(f,0,.039,0);
  box(m.oak,[0,.019,1.146],[5.827,.04,2.194]);
  box(m.oak,[0,3.119,1.146],[5.981,.123,2.315]);
  box(m.sill,[0,1.099,2.271],[5.912,.044,.075]);
  for(const x of [-2.943,-1.47,0,1.47,2.943])box(m.bronze,[x,.568,2.27],[.023,1.066,.023]);
  clubChair(k,frame(deck,-2.193,0,.876,-1.156),m.linen);
  box(m.bronze,[-1.294,.206,1.168],[.543,.331,.511],.047);
  box(m.linen,[-1.292,.415,1.169],[.607,.154,.543],.074);
  lamp(-2.818,1.646,.909,.297,.071);
  box(m.bronze,[-2.885,1.646,.909],[.132,.416,.172],.049);
  lamp(2.792,1.636,1.26,.302,.069);
  box(m.bronze,[2.877,1.635,1.26],[.179,.414,.183],.047);
  tulipTable(k,frame(deck,2.144,0,1.44),m.bronze,.308,.491);
  drum(m.opal,[2.144,.61,1.44],.062,.161,.064,9);
  clubChair(k,frame(deck,2.192,0,.544,1.178),m.linen);
}

export function riverRoom(k:Waldorf) {
  const {m}=k;
  const y=level(guest.floor);
  const f=frame(k.west,guest.centre,y,-riverSetback-guest.reveal);
  const {box}=fittings(k,f);
  box(m.timber,[0,floor/2,-4.53],[5.932,floor,9.07]);
  box(m.plaster,[0,3.058,-4.52],[5.989,.224,9.031]);
  for(const side of both) {
    box(m.plaster,[side*2.97,1.575,-4.51],[.126,3.166,9.063]);
    box(m.bronze,[side*2.899,.094,-4.523],[.026,.107,9.044]);
    box(m.line,[side*2.69,ceiling-.013,-4.507],[.044,.037,8.766]);
  }
  doorway(k,f);
  kingBed(k,frame(f,2.787,floor,bedCentre,pi/2));
  salon(k,f);
  bath(k,f,y);
  terrace(k,f);
}
