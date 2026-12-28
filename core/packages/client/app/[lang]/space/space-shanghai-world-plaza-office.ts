import { chair, elevator, plant, seat } from './space-shanghai-world-plaza-fittings';
import { heading, office as y, pair, quarter, type Frame, type Plaza } from './space-shanghai-world-plaza-kit';

const ceiling = y+2.8;

function core(k: Plaza, f: Frame) {
  const { m }=k;
  const { box }=f;
  // One bank opens opposite the tenant's glazed doors. The stone inlay
  // stops at the jambs so that the side aisles remain continuous.
  box(m.cream,0,y+1.411,-4.533,14.2,2.841,5.342);
  // Enter through the glass doors then pass either side of the desk.
  // The two short returns hide the lift shafts and keep this route open.
  for(const s of pair) {
    box(m.walnut,s*4.223,y+1.422,3.606,5.702,2.862,1.472);
    box(m.ash,s*5.945,y+1.411,5.761,2.312,2.818,2.882);
    box(m.trim,s*3.507,ceiling-.041,5.676,.146,.082,2.437);
    box(m.marble,s*3.481,y+.005,6.544,2.751,.012,4.253);
    for (let i=-2;i<=2;i++) box(m.walnut,s*5.955+i*.28,y+1.395,7.202,.066,2.77,.074);
  }
  box(m.marble,0,y+.007,4.421,4.394,.015,4.751);
  box(m.walnut,0,y+1.405,6.826,4.339,2.802,.302);
  box(m.ink,0,y+1.453,6.977,3.958,2.676,.102);
  box(m.trim,0,ceiling-.064,6.923,4.041,.083,.321);
  f.text(m.brass,'32',0,y+1.911,7.049,.792,.482);
  for(const z of [2.482,4.453,5.681]) box(m.diffuser,0,ceiling-.025,z,1.804,.061,.113);
  box(m.marble,0,y+.007,.057,15.559,.016,4.11);
  for (const x of [-5.456,-1.821,1.821,5.456]) {
    elevator(k,f.sub(x,-1.866),y+.009,true);
    for (const s of pair) {
      box(m.dark,x,y+.018,.047+s*1.129,3.184,.009,.071);
      box(m.dark,x+s*1.541,y+.017,.047,.062,.011,2.274);
    }
  }
  for(const s of pair) {
    const l=s<0?-7.064:1.357, r=s<0?-1.357:7.064;
    f.pane(m.clear,l,r,y+.019,ceiling,2.057);
    box(m.metal,(r+l)/2,y+.921,2.06,r-l,.183,.036);
    box(m.ink,(r+l)/2,y+1.102,2.074,r-l,.046,.036);
    for(let j=0;j<=3;j++) box(m.dark,l+(r-l)*j/3,y+1.405,2.057,.063,2.798,.081);
    box(m.dark,1.332*s,y+1.166,2.239,.092,.532,.056);
    box(m.marble,0,ceiling-.086,s*1.67,15.062,.164,.571);
    box(m.diffuser,0,ceiling-.063,s*1.308,15.081,.061,.196);
    const side=f.sub(s*7.207,0,-s*quarter);
    for(const z of [-4.614,4.514]) {
      side.box(m.ash,z,y+1.399,-.073,5.512,2.819,.21);
      side.box(m.dark,z,y+.067,.06,5.52,.143,.081);
      side.box(m.trim,z,ceiling-.146,.048,5.521,.054,.087);
    }
    for (let j=0;j<6;j++) side.box(m.walnut,2.024+j*.956,y+1.356,.046,.046,2.53,.053);
  }
  box(m.dark,0,ceiling-.138,2.064,14.177,.28,.142);
  box(m.trim,0,ceiling-.263,2.069,13.91,.036,.143);
  // Low marble desk with an offset black return.
  box(m.marble,0,y+.536,7.889,4.321,1.067,.681);
  box(m.ink,.872,y+.758,8.251,.739,.697,.078);
  box(m.ink,0,y+.576,8.229,4.252,.027,.016);
  box(m.trim,0,y+.132,8.228,4.253,.027,.021);
  box(m.ink,-1.084,y+1.198,7.809,.566,.286,.078);
  plant(k,f,.917,y+1.073,7.908,.336);
}

function ceilingLight(k: Plaza, f: Frame, width: number, depth: number) {
  const { m }=k;
  const { box }=f;
  for (const s of pair) {
    box(m.cream,0,ceiling-.064,s*depth/2,width+.518,.13,.489);
    box(m.diffuser,0,ceiling-.096,s*(depth/2-.266),width-.404,.034,.049);
    box(m.cream,s*width/2,ceiling-.051,0,.484,.103,depth-.471);
    box(m.diffuser,s*(width/2-.269),ceiling-.088,0,.049,.037,depth-.443);
    for(let j=-1;j<=1;j++) {
      box(m.ink,j*width*.263,ceiling-.025,s*.838,.366,.066,.235);
      for(const d of pair) box(m.diffuser,j*width*.263+.09*d,ceiling-.059,s*.838,.083,.035,.129);
    }
    box(m.roof,s*(width/2-.84),ceiling-.018,0,.218,.059,depth*.473);
  }
}

function executive(k: Plaza, frame: Frame) {
  const { m }=k;
  const suite=frame.sub(-15.617,0);
  const { box }=suite;
  for(const s of pair) {
    const l=s<0?-6.617:1.23, r=s<0?-1.23:6.617;
    box(m.cream,-.073,y+1.397,6.675*s,8.853,2.821,.143);
    box(m.ash,.135,y+1.401,6.574*s,8.402,2.803,.111);
    box(m.dark,.135,y+.082,6.455*s,8.398,.167,.132);
    for (const x of [-2.404,-.812,.812,2.404]) box(m.walnut,x,y+1.388,6.511*s,.019,2.709,.042);
    const partition=suite.sub(4.249,0,quarter);
    partition.pane(m.clear,l,r,y+.01,ceiling,0);
    partition.box(m.metal,(l+r)/2,y+.916,.008,r-l,.138,.031);
    partition.box(m.dark,(l+r)/2,y+.065,-.028,r-l,.129,.106);
    for (let j=0;j<=3;j++) partition.box(m.dark,l+(r-l)*j/3,y+1.409,0,.063,2.813,.093);
  }
  const desk=suite.sub(-.366,-2.477,.053);
  desk.box(m.walnut,0,y+.749,0,2.675,.085,1.024);
  desk.box(m.dark,0,y+.692,0,2.581,.042,.927);
  desk.box(m.ink,0,y+.432,.435,2.207,.45,.038);
  for(const t of pair) {
    for(const v of pair) desk.bar(m.metal,[t*1.207,y+.004,v*.455],[t*.971,y+.696,v*.38],.056);
    chair(k,desk.sub(t*.568,1.237,Math.PI-t*.124),y,m.linen);
  }
  chair(k,desk.sub(.116,-1.131,-.182),y,m.ash);
  box(m.walnut,0,y+.418,-6.103,6.752,.832,.721);
  box(m.marble,0,y+.864,-6.094,6.79,.061,.746);
  for (let j=-3;j<=3;j++) box(m.linen,.901*j,y+.464,-5.737,.878,.663,.03);
  plant(k,desk,-.853,y+.796,.011,.378);
  plant(k,suite,2.751,y+.897,-6.081,.814);
  desk.box(m.cream,.091,y+.802,-.143,.312,.022,.244);
  desk.box(m.dark,.336,y+.814,-.136,.017,.018,.186);
  // Adjustable arm lamp, closed file, upholstered pad and a leather tray.
  desk.drum(m.ink,.977,y+.813,-.217,.136,.048,.134);
  desk.bar(m.brass,[.977,y+.822,-.217],[1.165,y+1.269,-.143],.027);
  desk.bar(m.brass,[1.165,y+1.269,-.143],[.792,y+1.419,-.062],.031);
  desk.drum(m.ink,.782,y+1.387,-.051,.123,.141,.052,10);
  desk.drum(m.diffuser,.782,y+1.322,-.051,.104,.028,.102,10);
  desk.box(m.jade,.024,y+.797,-.118,.899,.009,.577);
  desk.box(m.linen,-.543,y+.809,.219,.371,.029,.251);
  desk.box(m.dark,-.534,y+.825,.219,.383,.008,.252);
  desk.box(m.ink,.75,y+.823,.219,.311,.061,.203);
  desk.box(m.walnut,.75,y+.854,.219,.27,.013,.169);
  box(m.walnut,-.229,y+1.776,-6.392,3.883,.971,.135);
  box(m.linen,-.221,y+1.766,-6.313,3.789,.879,.048);
  const skyline = [1,3,5,2,2,5,6,7,2,1,2,4,2,4,1,2,1,1,4,2];
  for(const [i,h] of skyline.entries()) {
    const x=-1.889+.172*i;
    box(i%3===0?m.walnut:m.ash,x,y+1.439+h*.043,-6.269,.145,.086*h,.052);
    box(m.brass,x,y+1.426,-6.267,.159,.026,.059);
  }
  for(let j=0;j<7;j++) {
    const h=.214+.163*Math.abs(Math.sin(7.41*j));
    box(j%2?m.linen:m.ink,-2.422+j*.079,y+.891+h*.5,-6.081,.071,h,.23);
  }
  seat(k,suite.sub(.065,4.906,Math.PI),y,3.412);
  box(m.walnut,0,y+.409,3.536,1.327,.071,.682);
  for(const s of pair) box(m.ash,s*.524,y+.195,3.536,.071,.389,.641);
  suite.drum(m.cream,.19,y+.515,3.532,.074,.15,.066,8);
  box(m.linen,-.362,y+.459,3.401,.382,.032,.263);
  plant(k,suite,-2.943,y,4.216,1.503,true);
  ceilingLight(k,suite.sub(0,0,quarter),11.999,7.107);
}

function boardroom(k: Plaza, f: Frame) {
  const {m}=k;
  const {box}=f;
  const room=f.sub(-3.141,-14.047);
  room.box(m.walnut,0,y+.727,0,5.178,.111,1.768);
  room.box(m.dark,0,y+.659,0,5.003,.046,1.593);
  for(const side of pair) {
    room.box(m.ash,side*1.589,y+.322,0,.423,.651,1.176);
    room.box(m.ink,side*1.233,y+.791,0,.891,.019,.111);
    for (const u of [-1.783,-.59,.59,1.783]) {
      chair(k,room.sub(u,side*1.227,side>0?Math.PI:0),y,m.carpet);
      room.box(m.linen,u,y+.794,side*.493,.359,.013,.247);
      room.box(m.ink,u+.249,y+.803,side*.491,.016,.017,.201);
    }
  }
  ceilingLight(k,room,8.413,6.849);
  room.box(m.dark,0,ceiling-.49,0,4.118,.12,.187);
  room.box(m.diffuser,0,ceiling-.551,0,4.049,.036,.183);
  for(const s of pair) room.bar(m.metal,[1.738*s,ceiling,0],[1.738*s,ceiling-.49,0],.024);
  // Fully glazed end wall, with an open door onto the ring corridor.
  f.pane(m.clear,-9.45,-1.669,y,ceiling,-9.373);
  f.pane(m.clear,.067,2.234,y,ceiling,-9.373);
  for(const x of [-9.45,-7.5,-5.551,-3.614,-1.669,.067,2.234])
    box(m.dark,x,y+1.406,-9.373,.079,2.797,.093);
  box(m.metal,-5.564,y+1.011,-9.376,7.812,.156,.043);
  box(m.metal,1.145,y+1.016,-9.376,2.175,.144,.044);
  box(m.dark,-3.61,ceiling-.113,-9.373,11.76,.24,.098);
  box(m.cream,2.281,y+1.394,-14.771,.127,2.797,10.858);
  box(m.ash,2.181,y+1.397,-14.034,.114,2.79,7.79);
  box(m.ink,2.094,y+1.597,-14.024,.143,1.582,2.715);
  box(m.crown,2.017,y+1.599,-14.024,.046,1.485,2.632);
  box(m.walnut,1.816,y+.276,-14.084,.592,.524,3.657);
  const side=f.sub(-9.44,-13.776,quarter);
  side.pane(m.clear,-4.402,4.411,y,ceiling,0);
  for(let j=-2;j<=2;j++) side.box(m.dark,j*2.192,y+1.398,0,.052,2.794,.064);
  plant(k,room,-4.648,y,-2.756,1.148);
}

function benches(k: Plaza, row: Frame) {
  const { m }=k;
  row.box(m.ash,0,y+.723,0,3.152,.074,1.536);
  row.box(m.linen,0,y+.936,0,2.919,.423,.057);
  for(const s of pair) {
    row.box(m.dark,s*1.38,y+.365,0,.183,.698,1.315);
    row.box(m.ink,s*1.405,y+.121,0,.097,.241,1.342);
    row.box(m.metal,s*1.04,y+.898,.012,.067,.263,.115);
    for(const t of pair) {
      const station=row.sub(s*.751,0,t>0?0:Math.PI);
      chair(k,station.sub(0,1.102,Math.PI),y,m.linen);
      station.box(m.dark,0,y+.924,.281,.071,.319,.073);
      station.box(m.dark,0,y+1.161,.253,.619,.364,.047);
      station.box(m.crown,0,y+1.163,.278,.577,.322,.023);
      station.box(m.ink,0,y+.781,.573,.434,.037,.145);
      station.box(m.ink,.337,y+.781,.551,.076,.028,.119);
    }
  }
  row.box(m.cream,0,ceiling-.041,0,3.889,.099,.521);
  row.box(m.diffuser,0,ceiling-.096,0,3.754,.045,.203);
  plant(k,row,0,y+.768,.235,.302);
}

export function upperOffice(k: Plaza) {
  const {m}=k;
  const f=k.at(0,0,heading);
  core(k,f);
  executive(k,f);
  boardroom(k,f);
  for(const s of pair) {
    for(const z of [3.61,9.241]) benches(k,f.sub(12.965,s*z));
    for(let j=-3;j<=3;j++) f.box(m.diffuser,s*9.292,ceiling-.036,j*2.793,.248,.079,.345);
    for(let j=-3;j<=3;j++) f.box(m.diffuser,2.619*j,ceiling-.038,s*8.586,.171,.073,.184);
    for(let j=0;j<7;j++) f.box(m.cream,9.638+j*1.133,ceiling-.035,s*5.728,.047,.073,11.44);
    const cabinet=f.sub(4.37,s*11.147,s<0?0:Math.PI);
    cabinet.box(m.walnut,0,y+.392,0,3.382,.779,.76);
    cabinet.box(m.marble,0,y+.811,0,3.466,.068,.791);
    for (const u of [-1.124,0,1.124]) cabinet.box(m.linen,u,y+.451,.385,1.096,.633,.046);
    plant(k,cabinet,-.942,y+.846,0,.78);
    // Storage divides the desk clusters. Keep the long aisle at u=15.17
    // and the access to the corner window clear of the pull-out drawers.
    const files=f.sub(17.116,3.93*s,quarter);
    files.box(m.walnut,0,y+.485,0,3.507,.964,.619);
    files.box(m.ash,0,y+1.001,0,3.581,.088,.659);
    for(const x of [-1.302,-.438,.438,1.302]) {
      for(const h of [.248,.701]) {
        files.box(m.linen,x,y+h,.318,.843,.412,.044);
        files.box(m.ink,x,y+h+.109,.348,.204,.041,.047);
      }
    }
    for(let j=0;j<8;j++) {
      const x=-1.39+.109*j;
      files.box(j%3?m.cream:m.walnut,x,y+1.227,.083,.097,.364,.24);
      files.box(m.ink,x,y+1.256,.206,.037,.084,.018);
    }
    plant(k,files,1.219,y+1.049,.059,.792);
  }
  const waiting=f.sub(-4.501,14.864);
  for(const s of pair) seat(k,waiting.sub(s*2.286,0,s*quarter),y,2.697);
  waiting.drum(m.ash,0,y+.252,0,.344,.474,.236,9);
  waiting.drum(m.marble,0,y+.529,0,.879,.066,.879,16);
  plant(k,waiting,0,y+.565,0,.423);
  ceilingLight(k,waiting,7.174,5.602);
  for(const z of [-16.276,16.276]) plant(k,f,6.453,y,z,1.708,true);
}
