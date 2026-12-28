import { between, front, type Plan } from './space-shanghai-block';
import { at, ground as y, pi, range, sides, type Frame, type Tower } from './space-shanghai-pudong-shimao-kit';
import { downlights, liftBank, loop, planter, rounded } from './space-shanghai-pudong-shimao-interiors';

const ceiling=7.387;

function reception(k: Tower) {
  const {m,entry:f}=k;
  // Offset panel faces turn the corner with the same radius as the light
  // slot. The two service leaves remain behind the long digital display.
  const shell=(x:number,z:number,w:number,d:number,r:number,low:number,high:number)=>
    f.floor(m.white,rounded(x,z,w,d,r,7),low,high);
  f.floor(m.ivory,rounded(-5.36,-11.788,19.23,4.795,.802,7),y-.032,ceiling+.023);
  shell(-5.36,-11.754,19.324,4.764,.83,y+.108,y+2.527);
  shell(-5.36,-11.702,19.482,4.763,.854,y+2.548,y+3.845);
  shell(-5.36,-11.711,19.394,4.813,.856,y+3.883,y+5.742);
  shell(-5.36,-11.747,19.347,4.782,.842,y+5.779,ceiling-.362);
  f.box(m.bronze,-5.33,y+.064,-9.351,17.913,.137,.098);
  f.box(m.light,-5.31,y+2.51,-9.306,17.593,.072,.092);
  f.box(m.light,-9.288,y+3.881,-9.241,9.735,.034,.058);
  f.box(m.bevel,-.568,y+4.833,-9.192,8.285,1.526,.229);
  f.box(m.screen,-.568,y+4.833,-9.066,8.163,1.438,.049);
  f.text(m.white,'上海世茂大厦',-.52,y+4.854,-9.022,4.519,.504,.039);
  for(const x of [-3.153,2.104]) {
    const t=f.sub(x,-9.304);
    for(const s of sides) {
      t.box(m.bronze,s*.417,y+1.239,.031,.822,2.487,.142);
      t.rod(m.steel,[.083*s,y+.718,.146],[.083*s,y+1.658,.146],.036);
      t.box(m.gold,s*.547,y+1.258,.111,.091,.034,.019);
    }
    t.box(m.dark,0,y+1.216,.035,.021,2.433,.099);
    t.box(m.light,0,y+2.456,.076,1.714,.029,.16);
  }
  for(let i=0;i<10;i++) f.box(m.ivory,-13.509+i*1.784,y+3.213,-9.31,.016,1.257,.018);
  for(let i=0;i<9;i++) f.box(m.ivory,-12.883+i*1.742,y+6.182,-9.331,.015,.752,.021);
  planter(k,f,.132,y,-8.681,1.215);
  planter(k,f,-.443,y,-8.719,1.003);

  // Tapered solid-surface counter with a shaped end and bronze plinth.
  const desk=f.sub(-9.373,-7.21);
  const outline=rounded(0,0,6.301,1.029,.277,7);
  const loopAt=(inset:number,height:number)=>outline.map(([x,z])=>desk.f(x*inset,height,z*inset));
  const low=loopAt(.888,y+.123), mid=loopAt(.928,y+.285), high=loopAt(1,y+1.061);
  for(let i=0;i<low.length;i++) {
    const j=(i+1)%low.length;
    m.ivory.quad(low[i],mid[i],mid[j],low[j]);
    m.white.quad(mid[i],high[i],high[j],mid[j]);
  }
  desk.floor(m.bronze,rounded(0,0,5.583,.894,.235,5),y-.016,y+.129);
  desk.floor(m.white,outline,y+1.059,y+1.099);
  desk.floor(m.bronze,rounded(3.554,-.029,1.342,.995,.152),y-.015,y+.843);
  for(const x of [-1.63,.57]) {
    desk.box(m.frame,x,y+1.162,-.095,.091,.13,.106);
    desk.box(m.dark,x,y+1.302,-.103,.562,.296,.064);
    desk.box(m.bevel,x,y+1.154,.245,.317,.106,.066);
    desk.box(m.light,x,y+1.149,.281,.21,.017,.011);
  }
  planter(k,desk,3.61,y+.846,-.029,.49);
  planter(k,desk,-2.588,y+1.105,.006,.477);
  f.box(m.mat,0,y+.004,-3.478,2.549,.013,5.186);
}

function gates(k: Tower, f: Frame) {
  const {m}=k;
  for(let i=0;i<4;i++) {
    const t=f.sub(i*1.23,0);
    t.floor(m.frame,rounded(0,0,.194,1.36,.087,3),y-.012,y+.152);
    t.floor(m.steel,rounded(0,0,.168,1.313,.08,3),y+.144,y+.936);
    t.floor(m.dark,rounded(0,0,.181,1.333,.086,3),y+.928,y+.981);
    t.box(m.light,0,y+.982,.417,.105,.017,.042);
    t.box(m.frame,0,y+1.152,.351,.053,.354,.06);
    t.box(m.dark,0,y+1.367,.343,.156,.233,.053);
    t.box(m.clear,0,y+1.367,.376,.121,.202,.013);
    t.box(m.light,0,y+1.433,.38,.047,.012,.014);
    // Open leaves rest parallel to the gate body.
    t.sub(-.111,0,-pi/2).pane(m.clear,-.534,.249,y+.157,y+.931,0);
  }
}

function bank(k: Tower) {
  const {m,entry:f,base}=k;
  // Stop at the back-of-house partition. The outer walls around this
  // section remain the actual curved lobby glazing and its bronze rails.
  const rear: Plan=[...base.slice(97),...base.slice(0,37)].map(p=>between(p,[0,0],.006));
  rear.push(f.point(4.244,-23.544),f.point(-21.179,-23.544),f.point(-26.448,-20.562));
  k.slab(m.ivory,rear,y-.019,ceiling+.027);
  f.box(m.marble,-5.317,(ceiling+y)/2,-21.329,19.573,ceiling-y+.041,4.494);
  f.box(m.white,-5.354,5.221,-16.673,19.276,4.342,5.216);
  liftBank(k,f.sub(-5.376,-14.184,pi),y,2.985,4.364);
  liftBank(k,f.sub(-5.376,-19.084),y,2.985,4.364);
  f.box(m.light,-5.287,3.026,-16.656,18.114,.067,.147);
  for(const q of sides) {
    f.box(m.steel,-5.328,y+.006,-16.63+q*1.783,18.938,.016,.043);
    f.box(m.white,-5.328,3.071,-16.63+q*1.783,19.339,.158,1.27);
  }
  f.box(m.light,3.948,3.043,-16.624,.116,.063,3.806);
  gates(k,f.sub(-21.467,-13.155));
  gates(k,f.sub(5.195,-13.371));
  // The full-height backlit stone wall stands between the front lobby
  // and the service end of the eastern frontage.
  const end=f.sub(12.712,-8.922,pi/2);
  end.box(m.ivory,0,(ceiling+y)/2,-.15,11.469,ceiling-y+.085,.38);
  for(let i=0;i<9;i++) {
    const x=1.255*(i-4);
    end.box(m.marble,x,(ceiling+y)/2,.074,1.214,ceiling-y,.142);
    end.box(m.light,x-.6275,(ceiling+y)/2,.074,.043,ceiling-y,.085);
  }
  end.box(m.steel,0,y+.082,.153,11.426,.162,.043);
  f.box(m.ivory,-18.102,y+1.324,-23.45,3.078,2.66,.226);
  for (const d of sides) f.box(m.bronze,-18.1+d*.57,y+1.231,-23.265,1.126,2.471,.182);
  planter(k,f,-30.145,y,-17.891,1.623);
  planter(k,f,-26.181,y,-12.823,1.382);
}

function ceilingAndColumns(k: Tower) {
  const {m,entry:f,base}=k;
  // Columns are set into the glazing line. The fin at bay 67 remains
  // independent of the revolving door frame and the overhead canopy.
  for(const i of [36,46,57,63,75,81,87,91,96]) {
    const q=k.frame(front(base[i],base[(i+1)%100]));
    q.floor(m.white,rounded(0,-.855,1.283,1.354,.17,4),y-.032,ceiling+.011);
    q.floor(m.bronze,rounded(0,-.855,1.324,1.396,.184,4),y-.006,y+.064);
    q.floor(m.light,rounded(0,-.855,1.402,1.467,.20,4),ceiling-.19,ceiling-.134);
    q.floor(m.ivory,rounded(0,-.855,1.459,1.53,.22,4),ceiling-.137,ceiling+.038);
  }
  loop(f,m.bevel,-1.42,ceiling-.007,-5.686,25.566,5.996,1.811,.313);
  loop(f,m.light,-1.42,ceiling-.018,-5.686,25.566,5.996,1.811,.142);
  for(const z of [-3.363,-8.038]) downlights(k,f,-12.418,ceiling-.018,z,33,.69);
  loop(f,m.light,-18.32,ceiling-.012,-14.644,5.04,11.196,1.387,.123);
  loop(f,m.light,7.527,ceiling-.012,-16.698,4.592,9.547,1.292,.117);
  downlights(k,f,-28.033,ceiling-.018,-17.274,10,.687);
  for (const u of [-3.894,3.867]) planter(k,f,u,y,-1.264,1.553);
  planter(k,f,-13.743,y,-4.524,1.684);
  planter(k,f,10.714,y,-4.279,1.933);
  // Curved waiting bench against the western return.
  for(const i of range(5)) {
    const a=base[i+81],b=base[i+82],c=between(a,[0,0],.122),d=between(b,[0,0],.122);
    const points=[between(a,c,.66),between(b,d,.66),d,c];
    k.slab(m.oak,points,y+.039,y+.441);
    const u=at(d,y+.092),v=at(c,y+.092);
    m.bronze.strut(u,v,.063);
  }
}

export function lobby(k: Tower) {
  reception(k);
  bank(k);
  ceilingAndColumns(k);
}
