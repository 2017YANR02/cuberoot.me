import * as THREE from 'three';
import { onFace, panel, type Face, type Point } from './space-shanghai-block';
import { elevation, position, type WalkKit } from './space-shanghai-lujiazui-tower-walk-kit';

function streetNames({g,m,pole,print}:WalkKit) {
  const p:Point=[276.967,1873.29];
  pole(m.iron,p,.027,3.02,.089);
  pole(m.metal,p,.072,.306,.17);
  pole(m.metal,p,2.967,3.054,.123);
  for (const h of [2.543,2.825]) pole(m.iron,p,h-.026,h+.026,.131);
  // The two blue street blades share the same corner mast. Read the
  // compass points in the opposite order on the reverse side.
  const names=[
    ['花园石桥路','Huayuanshiqiao Rd.',.116,-1,'西','W','东','E'],
    ['东泰路','Dongtai Rd.',Math.PI/2+.002,1,'北','N','南','S'],
  ] as const;
  for(const [zh,en,a,way,l,L,r,R] of names) {
    const face=elevation(p,a);
    const center:Point=[p[0]+way*1.028*Math.cos(a),p[1]+way*1.028*Math.sin(a)];
    panel(g,face,[1.874,.504,.062],[way*1.028,2.681,0],m.metal);
    for(const h of [2.543,2.825]) {
      panel(g,face,[.26,.047,.078],[way*.092,h,0],m.iron);
    }
    for(const front of [true,false]) {
      const f=elevation(center,a+(front?0:Math.PI));
      panel(g,f,[1.851,.348,.012],[0,2.75,.033],m.blue);
      panel(g,f,[1.851,.137,.012],[0,2.504,.033],m.ivory);
      print(f,m.ivory,zh,[0,2.751,.041],zh.length===5?1.127:.846,.193);
      print(f,m.dark,en,[0,2.504,.041],zh.length===5?1.002:.648,.082);
      for(const s of [-1,1]){
        const eastOrSouth=(s>0)===front;
        print(f,m.ivory,eastOrSouth?r:l,[.797*s,2.762,.041],.109,.113);
        print(f,m.dark,eastOrSouth?R:L,[.797*s,2.505,.041],.079,.086);
      }
    }
  }
}

function directory({g,m,print}:WalkKit) {
  const face=elevation([269.335,1858.52],-.32);
  panel(g,face,[1.312,2.885,.121],[0,1.48,0],m.metal);
  for (const s of [-1,1]) panel(g,face,[1.282,2.863,.018],[0,1.486,s*.067],m.glass);
  for (const x of [-.592,.592]) for(const h of [.787,2.821]) {
    onFace(g,face,new THREE.CircleGeometry(.016,9).translate(x,h,.078),m.iron);
  }
  print(face,m.dark,'金茂大厦',[-.185,2.611,.079],.678,.147);
  print(face,m.dark,'JIN MAO TOWER',[-.174,2.47,.079],.692,.057);
  // The two long labels whose characters are not in the shared font are
  // represented only by their Latin lines on the wayfinding blade.
  for (const [i,[text,english,angle]] of ([
    ['J-Life Center','',0],['Offices','',.84],
    ['中国建设银行','China Construction Bank',0],['地下停车库','Car Park',0],
  ] as const).entries()) {
    const y=2.199-.251*i,w=Math.min(.766,text.length*(english?.107:.066));
    print(face,m.dark,text,[-.328+w/2,y,.079],w,english?.085:.073);
    if(english) print(face,m.dark,english,[-.328+english.length*.014,y-.085,.079],english.length*.028,.033);
    const f:Face=(x,h,d=0)=>face(-.455+x*Math.cos(angle)+h*Math.sin(angle),
      y-x*Math.sin(angle)+h*Math.cos(angle),.08+d);
    panel(g,f,[.117,.012,.005],[0,0,0],m.dark);
    for (const s of [-1,1]) g.beam(f(-.058,0),f(-.016,s*.038),.012,m.dark);
  }
}

function recycling({g,m,pole}:WalkKit) {
  const p:Point=[275.214,1872.117];
  const face=elevation(p,Math.PI/2);
  panel(g,face,[1.003,.996,.437],[0,.583,0],m.metal);
  panel(g,face,[1.043,.042,.467],[0,1.085,0],m.iron);
  panel(g,face,[1.018,.093,.454],[0,.094,0],m.dark);
  for (const s of [-1,1]) {
    const x=s*.236;
    panel(g,face,[.448,.642,.029],[x,.474,.223],s<0?m.blue:m.dark);
    panel(g,face,[.439,.219,.019],[x,.927,.22],m.iron);
    panel(g,face,[.138,.012,.016],[x,.743,.241],m.metal);
    if(s<0) {
      onFace(g,face,new THREE.CircleGeometry(.078,20).translate(x,.928,.232),m.dark);
      onFace(g,face,new THREE.RingGeometry(.078,.089,20).translate(x,.928,.234),m.metal);
      for(let j=0;j<3;j++){
        const a=j*2*Math.PI/3, c=Math.cos(a), t=Math.sin(a);
        const f:Face=(u,v,d=0)=>face(x+u*c-(v+.032)*t,.573+u*t+(v+.032)*c,.242+d);
        panel(g,f,[.072,.018,.004],[0,0,0],m.ivory);
        g.beam(f(.036,0),f(.018,.023),.011,m.ivory);
        g.beam(f(.036,0),f(.018,-.018),.011,m.ivory);
      }
    } else {
      panel(g,face,[.359,.137,.013],[x,.937,.23],m.dark);
      panel(g,face,[.366,.025,.061],[x,1.005,.246],m.metal);
      panel(g,face,[.075,.076,.004],[x,.558,.241],m.ivory);
      panel(g,face,[.089,.012,.004],[x,.608,.241],m.ivory);
      for(const u of [-.019,.019])panel(g,face,[.006,.054,.002],[x+u,.558,.244],m.dark);
    }
    for(let i=0;i<3;i++)panel(g,face,[.029,.067,.006],[x-.048+i*.048,.389,.24],m.iron);
  }
  for(const z of [-.37,.37]) pole(m.dark,[p[0],p[1]+z],.025,.105,.179);
}

function pavementBed(k:WalkKit) {
  const {g,m,slab}=k;
  for(const [north,south,hedge] of [[1856.05,1867.83,true],[1868.07,1877.94,false]] as const) {
    const l=south-north,face=elevation([276.118,(north+south)*.5],Math.PI/2);
    panel(g,face,[l,.482,.986],[0,.272,0],m.stone);
    panel(g,face,[l+.067,.076,1.109],[0,.548,0],m.stone);
    panel(g,face,[l-.239,.058,.578],[0,.603,-.059],m.hedge);
    for (let j=1;j<10;j++) panel(g,face,[.007,.461,.009],[l*(j/10-.5),.268,.493],m.iron);
    if(hedge) {
      panel(g,face,[l-.237,.546,.619],[0,.887,-.057],m.hedge);
      continue;
    }
    // Low, irregularly interleaved blooms allow people on the edge to
    // see the traffic and the green centre railing through the planting.
    for (let j=0;j<61;j++) {
      const z=north+.164+(l-.328)*j/60;
      const x=276.195+.038*Math.sin(j*2.17);
      for (const s of [-1,1]) {
        const p:Point=[x+s*.115,z+s*.037],r=.138+.018*Math.sin(j*3.46);
        g.add(new THREE.IcosahedronGeometry(r).scale(1,.81,1.13),m.hedge,position(p,.683+.021*Math.sin(j)));
        for(let t=0;t<2;t++) {
          if ((j*3+t+(s+1)*2)%7===2) continue;
          const b:Point=[p[0]+.071*Math.sin(j*2.8+t*2.17),p[1]+t*.07-.039];
          g.add(new THREE.IcosahedronGeometry(.045+.014*Math.sin(j+t)).scale(1,.92,.94),
            m.red,position(b,.754+.038*Math.sin(j*2.97+t)));
        }
      }
    }
  }
  slab(m.kerb,[[275.51,1867.894],[276.91,1867.894],[276.91,1868.005],[275.51,1868.005]],.028,.049);
}

function poles({g,m,pole}:WalkKit) {
  // Three shafts are visible behind the polished south return. Leave
  // them unflagged because the photographs do not show what was flown.
  for(const [i,x] of [254.33,256.22,258.11].entries()) {
    const p:Point=[x,1879.84+.13*i];
    const h=12.4+(i===1?.87:0);
    pole(m.stone,p,.045,.764,.453);
    pole(m.metal,p,.758,.81,.297);
    g.add(new THREE.CylinderGeometry(.039,.079,h-.787,10),m.metal,position(p,(h+.787)*.5));
    g.add(new THREE.SphereGeometry(.088,9,5),m.metal,position(p,h+.073));
    pole(m.iron,[x+.085,p[1]],1.405,h,.007);
  }
}

// Fixed photo position at the south return. The portable easel is
// represented with the camera symbol and direction only, without the
// temporary campaign copy, police equipment or a scannable code.
function photoPoint({m,g,pole,rail}:WalkKit) {
  for(const x of [245.17,247.09]){
    for(const z of [1874.23,1876.68,1879.13]){
      const p:Point=[x,z];
      pole(m.iron,p,.02,.056,.338);
      pole(m.metal,p,.053,.082,.248);
      pole(m.metal,p,.078,.942,.045);
      pole(m.dark,p,.831,.937,.067);
      pole(m.metal,p,.936,.951,.07);
      if(z<1879)rail(m.iron,p,[x,z+2.45],.892,.012,.047);
    }
  }
  const face=elevation([249.71,1881.96],.2);
  for(const s of [-1,1]) {
    for(const x of [-.347,.347]) g.beam(face(x,.025,.314*s),face(x,1.13,0),.035,m.dark);
    g.beam(face(.344,.178,.274*s),face(-.344,.178,.274*s),.034,m.dark);
    g.beam(face(.345,.348,.205*s),face(.345,.348,0),.018,m.iron);
  }
  g.beam(face(-.372,1.13),face(.372,1.13),.046,m.iron,.046,true);
  const angle=Math.atan(.314/1.105),c=Math.cos(angle),s=Math.sin(angle);
  const f:Face=(x,y,d=0)=>face(x,1.13+c*y+s*d,-s*y+c*d);
  panel(g,f,[.677,.88,.022],[0,-.481,0],m.dark);
  panel(g,f,[.641,.842,.019],[0,-.481,.014],m.blue);
  panel(g,f,[.296,.168,.006],[0,-.328,.028],m.ivory);
  panel(g,f,[.114,.052,.006],[0,-.228,.028],m.ivory);
  onFace(g,f,new THREE.CircleGeometry(.066,18).translate(0,-.328,.033),m.blue);
  onFace(g,f,new THREE.CircleGeometry(.044,18).translate(0,-.328,.036),m.ivory);
  panel(g,f,[.313,.073,.008],[.034,-.657,.028],m.ivory);
  for(const h of [-1,1]) g.beam(f(-.157,-.657,.029),f(-.021,-.657+h*.138,.029),.064,m.ivory,.009);
}

export function signs(k:WalkKit) {
  streetNames(k);
  directory(k);
  pavementBed(k);
  recycling(k);
  poles(k);
  photoPoint(k);
}
