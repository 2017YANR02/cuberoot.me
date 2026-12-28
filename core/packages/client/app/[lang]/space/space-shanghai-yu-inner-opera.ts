import inscriptions from './space-shanghai-inscriptions.json';
import { offset, type Finish, type V, type YFrame, type YuKit } from './space-shanghai-yu-kit';

const sides = [-1, 1];
const tau = Math.PI * 2;
const range = (n: number, at: (i: number) => V) => Array.from({ length: n }, (_, i) => at(i));

// Each bird has a folded belly, a crested head and two wings, raised away
// from the soffit. Seen from the stage the birds encircle the mirror.
function giltBird(k: YuKit, f: YFrame) {
  const beak = f(0, -.067, .16), tail = f(0, .009, -.144);
  for (const s of sides) {
    const tip = f(s*.157, -.137, -.077), joint = f(s*.078, -.092, .046);
    const chest = f(0, -.085, .056), back = f(0, .014, .034);
    k.tri('gold', chest, joint, beak);
    k.tri('gold', beak, joint, back);
    k.tri('gold', chest, tail, joint);
    k.tri('gold', joint, tail, back);
    k.tri('gold', joint, tail, tip);
    k.tri('gold', tip, tail, f(s*.071, -.054, .03));
    k.tri('amber', tip, joint, f(s*.071, -.054, .03));
    k.tri('cedar',tip,joint,f(s*.181,-.117,-.031));
    k.tri('gold',tail,chest,f(s*.049,-.053,-.187));
  }
  k.ball('gold',f(0,-.055,.102),[.032,.044,.032],5,3);
}

// The view up through the stage is open. The ring joints are carried round
// by a spiral, with a short gilded edge standing proud of every dark step.
function caisson(k: YuKit, f: YFrame) {
  const levels = 22, ribs = 20;
  function dome(i: number, j: number, offsetY = 0): V {
    const t = j / levels;
    const r = 2.04 - 1.85 * t;
    const a = i * tau / ribs + 1.27 * t;
    return f(r * Math.cos(a), 5.32 + 1.61 * (1 - (1 - t)**1.85) + offsetY, r * Math.sin(a));
  }
  for (let j = 0; j < levels; j++) {
    for (let i = 0; i < ribs; i++) {
      const a = dome(i, j), b = dome(i + 1, j);
      const c = dome(i + 1, j + 1), d = dome(i, j + 1);
      const lipA = dome(i, j, -.045), lipB = dome(i + 1, j, -.045);
      k.quad('cedar', a, b, lipB, lipA);
      k.quad(j%2 ? 'ebony' : 'wood', lipA, lipB, c, d);
      k.quad(j%4 ? 'cedar' : 'gold', lipA, lipB, dome(i+1,j+.18,-.058), dome(i,j+.18,-.058));
      // A chamfer on one side of each bracket picks up the warm light.
      const tooth = dome(i, j, -.092), tip = dome(i, j+1, -.092);
      k.quad('cedar', dome(i-.08, j), tooth, tip, dome(i-.08, j+1));
      k.quad('wood', tooth, dome(i+.08, j), dome(i+.08, j+1), tip);
      k.tri('gold', tooth, dome(i+.105, j, -.048), dome(i, j+.56, -.094));
    }
  }
  k.post('gold', f(0,6.847,0), .237, .112, 24);
  k.post('tileLight', f(0,6.829,0), .195, .032, 24);
  k.post('glass', f(0,6.816,0), .171, .019, 24);
  k.line('gold', range(40, i => dome(i/2, 0, -.074)), .064, 5, true);
  for (let i = 0; i < 4; i++) {
    const edge = offset(f,0,0,0,i*tau/4);
    // Square-to-circle spandrels. The solid corners are behind the birds.
    for (let n = -5; n < 5; n++) {
      const ring = (j: number, corner: boolean, y: number) => {
        const a = j*tau/40;
        const r = corner ? 2.39/Math.cos(a) : 2.01;
        return edge(r*Math.sin(a), y, r*Math.cos(a));
      };
      k.quad('wood',ring(n,false,5.32),ring(n+1,false,5.32),ring(n+1,true,5.32),ring(n,true,5.32));
      k.quad('wood',ring(n,false,5.41),ring(n,true,5.41),ring(n+1,true,5.41),ring(n+1,false,5.41));
    }
    k.panel('wood',edge,[0,5.28,2.306],[4.76,.23,.2]);
    k.panel('gold',edge,[0,5.16,2.306],[4.58,.025,.13]);
    k.panel('cedar',edge,[0,5.208,2.174],[4.372,.096,.095]);
    for (let j = -3; j <= 3; j++) giltBird(k, offset(edge, j*.62, 5.15, 2.26, Math.PI));
    const lotus = offset(edge,1.755,5.288,1.755,Math.PI/4);
    k.ball('gold',lotus(0,0,0),[.098,.056,.098],6,3);
    for(const s of sides) {
      k.line('gold', [lotus(0,0,0),lotus(.17*s,0,-.18),lotus(.286*s,0,-.116),lotus(.23*s,0,0),
        lotus(.4*s,0,.18),lotus(.48*s,0,.085),lotus(.42*s,0,.055)],.037);
      k.line('cedar',[lotus(-.027*s,0,.164),lotus(.036*s,-.012,.369),lotus(.134*s,-.014,.365),
        lotus(.186*s,-.016,.246),lotus(.314*s,-.017,.345),lotus(.431*s,-.017,.258)],.041);
    }
  }
}

// Clay finials curl back over the pierced ridge. Two on the short ridge,
// with shorter copies at the outer ends of the lateral crests.
function dragon(k: YuKit, f: YFrame, size: number) {
  const p = (x:number, y:number, z=0) => f(x*size,y*size,z*size);
  k.line('tileEdge',[p(0,0),p(.15,.16),p(.04,.32),p(-.13,.46),p(-.06,.58),p(.065,.52)],size*.121,6);
  k.ball('tileLight',p(-.03,.09),[.16*size,.099*size,.111*size],6,4);
  for (const s of sides) {
    k.ball('tile',p(-.081,.142,.087*s),[.028*size,.028*size,.021*size],5,3);
    k.line('tileLight',[p(-.075,.07,.08*s),p(-.213,.066,.154*s),p(-.34,.165,.18*s),p(-.42,.145,.13*s)],.017*size);
    for(let i=0;i<3;i++) {
      k.beam('tileLight',p(.047,.12+.044*i,s*.05),p(.175+.032*i,.29+.017*i,s*.121),.041*size);
    }
  }
}

// The unusual roof has a high, narrow central ridge between swept wings.
// Generate all four curved slopes against a common hip, including a red
// soffit and a proper fascia. The grooves then follow that same curvature.
function operaRoof(k: YuKit, f: YFrame) {
  const high = 7.94, ridge = 1.37;
  function roofFace(side: boolean, u: number, t: number, h = 0): V {
    const corner = Math.max(0, (Math.abs(u)-.43)/.57)**2.6;
    const x = 5.11-(5.11-ridge)*t;
    const z = (3.46+.36*(side ? 1 : corner))*(1-t);
    const lift = 2.25*corner*(1-t)**2.4;
    return side ? f(x,6.345+(high-6.345)*t**1.75+lift+h,u*z) :
      f(x*u,6.345+(high-6.345)*t**1.75+lift+h,z);
  }
  for(const s of sides) {
    const p = (side:boolean,u:number,t:number,h=0):V => {
      const a = roofFace(side,u,t,h);
      if(s===1) return a;
      const axis=f(0,0,0);
      return [2*axis[0]-a[0],a[1],2*axis[2]-a[2]];
    };
    for (const side of [false,true]) {
      const n=side ? 26 : 40, m=7;
      for (let j=0; j<n; j++) {
        const u=2*j/n-1, v=2*(j+1)/n-1;
        for(let i=0; i<m; i++) {
          const a=i/m, b=(i+1)/m;
          const sheet=(dy:number,mat:Finish)=>{
            const A=p(side,u,a,dy), B=p(side,v,a,dy), C=p(side,v,b,dy), D=p(side,u,b,dy);
            if (side && i===m-1) k.tri(mat,A,B,C);
            else k.quad(mat,A,B,C,D);
          };
          sheet(0,'tile');
          sheet(-.147,'ebony');
        }
        k.quad('wine',p(side,u,0),p(side,u,0,-.147),p(side,v,0,-.147),p(side,v,0));
        // Cap tiles and the light, round ends above the vermilion fascia.
        // Reduce hidden courses under the steep sides and rear ridge.
        const run = !side && s===1 ? m : 3;
        const path=range(run+1,i => p(side,u,i/m,.049));
        k.line(j%4 ? 'tileEdge' : 'tileLight',path,.112,5);
        const [x,y,z] = path[0];
        k.ball('tileLight',[x,y,z],[.078,.078,.078],5,3);
        if((!side && s===1) || (side && j%2===1)) {
          k.line('wood',range(4,i=>p(side,u,i/m,-.176)),.082);
          k.beam('cedar',p(side,u,0,-.174),p(side,u,.027,-.183),.086);
        }
      }
      if(s===1 || side) {
        for (const t of [1/m,2/m]) k.line('cedar',range(n+1,i=>p(side,2*i/n-1,t,-.191)),.051);
      }
    }
    for(const r of sides) {
      const hip = range(12, i=>p(false,r,i/11,.095));
      k.line('tileEdge',hip,.178,6);
      k.line('tileLight',range(12,i=>p(false,r,i/11,.191)),.056,5);
      dragon(k,offset(f,s*r*5.11,hip[0][1],s*3.82,s*r<0 ? Math.PI : 0),.48);
    }
  }
  k.panel('tileEdge',f,[0,high+.136,0],[2*ridge+.16,.342,.177]);
  k.panel('tileLight',f,[0,high+.33,0],[2*ridge+.27,.094,.235]);
  for(let i=-5;i<6;i++) {
    k.beam('tile',f(i*.23-.086,high+.049,.097),f(i*.23+.086,high+.23,.097),.039);
    k.beam('tile',f(i*.23+.086,high+.049,.097),f(i*.23-.086,high+.23,.097),.039);
  }
  for(const s of sides) {
    dragon(k,offset(f,s*ridge,high+.309,0,s<0 ? Math.PI : 0),1.07);
    const stem = (t:number,h:number) => {
      const w = 5.11-(5.11-ridge)*t;
      return roofFace(false, s*ridge/w,t,h);
    };
    k.line('tileEdge',range(9,i=>stem(.13+.87*i/8,.147)),.201,6);
    k.line('tileLight',range(9,i=>stem(.13+.87*i/8,.249)),.057);
    const foot=stem(.13,.155);
    k.ball('tileLight',foot,[.165,.185,.169],7,4);
    // A second, hollow crest drops into the valley and turns up again.
    const wing=(j:number,h:number)=>{
      const a=j/12;
      return roofFace(false,s*(.43+.57*a),.54*(1-a),h);
    };
    k.line('tileLight',range(13,i=>wing(i,.348)),.075,5);
    k.line('tileEdge',range(13,i=>wing(i,.125)),.132);
    for(let i=0;i<12;i++){
      k.beam('tileEdge',wing(i,.134),wing(i+1,.338),.052);
      k.beam('tileEdge',wing(i,.338),wing(i+1,.134),.052);
    }
  }
}

// Paired feather scrolls in deep relief on a dark recessed field.
function relief(k: YuKit, f: YFrame, w: number, h: number, turns: number) {
  k.panel('gold',f,[0,0,0],[w,h,.052]);
  k.panel('shadow',f,[0,0,.019],[w-.047,h-.046,.038]);
  for(const s of sides) {
    const band=(t:number,y:number,z:number)=>f(s*w*t*.465,(h-.071)*y,.045+z);
    const n=6*turns;
    k.line('gold',range(n+1,i=>band(i/n,.257*Math.sin(i*tau/6),.019*Math.cos(i*tau/6))),.039,5);
    for(let i=0;i<turns;i++){
      const a=i/turns,b=(i+.5)/turns;
      k.line('gold',[band(a,.01,0),band((i+.08)/turns,-.36,.013),
        band((i+.31)/turns,-.355,.015),band(b,-.01,.006)],.029);
      k.line('gold',[band(b,-.01,0),band((i+.64)/turns,.39,.016),
        band((i+.79)/turns,.23,.018),band((i+.72)/turns,.118,.007)],.028);
    }
  }
  k.ball('amber',f(0,0,.052),[.05,.057,.032],6,3);
}

// The soffit immediately in front of the spiral carries two mirrored
// dragons. Its gilding reads best looking up from beside the flower pots.
function underBeam(k:YuKit, f:YFrame) {
  const h=4.528;
  k.ball('gold',f(0,h,2.233),[.104,.069,.104],8,4);
  for (const s of sides){
    for(let i=0;i<6;i++){
      const x=s*(.263+.358*i);
      const z=2.237+(i%2-.5)*.063;
      k.line('gold',range(10,j=>f(x+s*.131*Math.cos(j*tau/10),h,z+.064*Math.sin(j*tau/10))),.023,4,true);
      k.line('cedar',[f(x-.164*s,h,z),f(x,h-.031,z-.056),f(x+.214*s,h,z+.029)],.037);
    }
    k.ball('gold',f(.202*s,h-.03,2.237),[.091,.065,.062],6,4);
    k.line('gold',[f(.185*s,h-.025,2.237),f(.225*s,h-.07,2.307),f(.337*s,h-.068,2.338)],.021);
    k.line('gold',[f(.194*s,h-.025,2.227),f(.23*s,h-.057,2.163),f(.323*s,h-.053,2.121)],.021);
    for (let i=0;i<2;i++) k.line('gold',[f((.269+.054*i)*s,h-.011,2.186),
      f((.354+.054*i)*s,h-.061,2.226),f((.438+.064*i)*s,h-.05,2.18)],.032);
  }
}

function stageFront(k: YuKit, f: YFrame) {
  // Raised stone columns continue through the timber stage floor. The
  // inscriptions run top-down on the outer pair, clear of all cornices.
  for (const s of sides) {
    for(const x of [s*2.62,s*1.16]){
      k.panel('granite',f,[x,.122,2.25],[.48,.192,.48]);
      k.post('stone',f(x,.21,2.25),.315,.096,8,.341);
      k.post('stone',f(x,.306,2.25),.341,.122,8,.245);
      const top = Math.abs(x)>2 ? 5.16 : 2.132;
      k.panel('stone',f,[x,(top+.418)/2,2.25],[.347,top-.418,.341]);
      k.panel('gold',f,[x,2.008,2.46],[.099,.193,.09]);
    }
    const couplet=s>0?inscriptions.yuRight:inscriptions.yuLeft;
    Array.from(couplet).forEach((c,i)=>k.sign(f,c,[s*2.62,4.275-.281*i,2.422],.166,.173,'gold',null));
    k.panel('gold',f,[s*2.62,5.256,2.283],[.374,.19,.421]);
    k.panel('wood',f,[s*2.775,4.855,2.29],[.199,.639,.31]);
    for(let j=0;j<3;j++) {
      const spiral=range(10,i=>{
        const a=i*.741;
        return f(s*(2.795+(.177-.013*i)*Math.cos(a)),5.081-.176*j+(.138-.011*i)*Math.sin(a),2.479);
      });
      k.line('gold',spiral,.067,5);
    }
    k.panel('ebony',f,[s*1.316,4.53,2.352],[.224,.431,.375]);
    for(let i=0;i<4;i++) {
      k.panel(i%2?'cedar':'gold',f,[s*1.316,4.349+i*.082,2.372],[.166+.041*i,.078,.365+.038*i]);
    }
    k.line('wine',[f(s*2.795,2.207,2.476),f(s*2.934,2.416,2.476),
      f(s*2.989,2.632,2.476),f(s*2.994,2.805,2.476)],.095);
    k.ball('gold',f(s*2.993,2.81,2.477),[.084,.119,.085],6,4);
  }
  k.panel('ebony',f,[0,4.957,2.251],[5.279,.777,.367]);
  k.panel('cedar',f,[0,4.565,2.235],[5.192,.031,.305]);
  k.panel('wood',f,[0,4.551,2.235],[5.177,.027,.236]);
  for(const z of [2.103,2.364]) k.panel('gold',f,[0,4.539,z],[5.108,.029,.027]);
  underBeam(k,f);
  relief(k,offset(f,0,5.063,2.44),1.351,.304,3);
  relief(k,offset(f,0,4.685,2.441),2.362,.278,4);
  for (const s of sides) {
    relief(k,offset(f,s*1.912,5.063,2.44),.933,.304,2);
    relief(k,offset(f,s*1.94,4.685,2.441),.939,.278,2);
    relief(k,offset(f,s*.937,5.063,2.44),.272,.304,1);
  }
  for (const y of [4.835,5.305]) k.panel('gold',f,[0,y,2.448],[5.485,.029,.056]);

  // Seven bracket clusters under the long eave, each stepping out both
  // ways. The return beams above them continue back to the caisson.
  for(let i=-3;i<=3;i++){
    const x=i*.797;
    for(let j=0;j<3;j++){
      const y=5.393+j*.244, z=2.325+.174*j;
      k.panel('wood',f,[x,y,z],[.31+.055*j,.149,.438+.1*j]);
      k.panel('gold',f,[x,y-.067,z+.185+j*.05],[.339+.062*j,.045,.137]);
      k.panel('ebony',f,[x,y+.105,z],[.627,.141,.23]);
      for(const s of sides) {
        k.beam('gold',f(x+s*.1,y,z+.23+.05*j),f(x+s*.24,y+.138,z+.23+.05*j),.062);
        k.panel('gold',f,[x+s*.237,y+.122,z+.206+j*.05],[.132,.044,.101]);
      }
    }
    k.panel('wood',f,[x,6.131,2.582],[.138,.232,1.223]);
  }
  k.panel('wine',f,[0,6.145,2.947],[5.756,.18,.167]);
}

// Three stone pots of arching leaves stand immediately below the platform.
function stagePots(k:YuKit, f:YFrame) {
  for(const x of [-2.014,0,2.014]){
    k.post('granite',f(x,.153,2.829),.198,.097,8,.142);
    k.post('stone',f(x,.248,2.829),.16,.27,9,.344);
    k.post('granite',f(x,.487,2.829),.365,.052,9);
    for(let i=0;i<29;i++){
      const a=tau*i*.381966, h=.247+.06*(i%3), len=.355+.042*(i%5);
      const leaf=(r:number,y:number,t=0)=>f(x+len*r*Math.cos(a)-t*Math.sin(a),y,2.829+len*r*Math.sin(a)+t*Math.cos(a));
      const m=i%4?'leaf':'bamboo';
      k.tri(m,leaf(0,.514),leaf(.52,.514+h,-.051),leaf(.52,.528+h,.043));
      k.quad(m,leaf(.52,.514+h,-.051),leaf(.52,.528+h,.043),leaf(.848,.43+h,.04),leaf(.848,.42+h,-.03));
      k.tri(m,leaf(.848,.43+h,.04),leaf(1,.287+h*.57),leaf(.848,.42+h,-.03));
    }
  }
}

export function opera(k:YuKit, f:YFrame): void {
  k.panel('granite',f,[0,.063,0],[6.566,.123,6.363]);
  k.panel('stone',f,[0,.13,0],[6.326,.071,6.137]);
  k.panel('ebony',f,[0,2.122,0],[5.761,.182,4.934]);
  k.panel('wine',f,[0,2.227,0],[5.775,.042,4.964]);
  k.panel('gold',f,[0,2.195,2.489],[5.789,.021,.027]);
  k.panel('plaster',f,[0,2.46,-2.54],[5.644,4.801,.182]);
  k.panel('granite',f,[0,1.016,-2.424],[5.215,1.919,.105]);
  k.panel('rockDark',f,[0,.253,-2.365],[5.227,.305,.059]);
  k.panel('ebony',f,[0,1.977,-2.074],[5.287,.184,.416]);
  k.panel('ebony',f,[0,3.472,-2.356],[2.745,2.648,.169]);
  k.panel('wood',f,[0,5.294,-2.221],[5.511,1.682,.338]);
  for(const s of sides) relief(k,offset(f,s*1.739,4.796,-2.032),1.22,.286,2);
  relief(k,offset(f,0,4.796,-2.032),1.497,.286,2);
  k.panel('cedar',f,[0,4.555,-2.031],[5.1,.047,.069]);
  k.panel('gold',f,[0,4.566,-1.986],[5.099,.017,.036]);
  for (const s of sides) {
    k.panel('ebony',f,[2.533*s,5.291,0],[.322,.585,4.686]);
    k.panel('ebony',f,[2.625*s,5.77,0],[.188,.616,4.82]);
    k.panel('wood',f,[s*2.594,2.603,-2.24],[.28,4.986,.362]);
    k.panel('wood',f,[s*2.689,5.975,0],[.89,.257,4.635]);
    for(let i=-3;i<=3;i++){
      k.panel('wood',f,[s*2.958,6.18,.612*i],[1.317,.298,.129]);
      k.panel('gold',f,[s*2.682,5.45,.612*i],[.186,.085,.236]);
    }
    // Corrugated silk curtains, with a valance over each.
    for(let i=0;i<12;i++) {
      k.panel(i%2 ? 'lime' : 'gold',f,[s*(1.408+i*.094),3.103,-2.204+(i%2)*.014],[.098,1.757,.066]);
    }
    k.panel('gold',f,[s*1.919,4.118,-2.174],[1.138,.41,.092]);
    k.panel('cedar',f,[s*1.919,4.386,-2.176],[1.187,.146,.109]);
    k.sign(f,s===1?'入相':inscriptions.yuEnter,[s*1.919,4.117,-2.119],.627,.275,'black',null);
  }
  // Short tie posts bear on the upper returns, holding up the side slopes.
  for(const s of sides) for(const i of [-1,0,1]) {
    k.panel('ebony',f,[s*3.36,6.374,i*1.456],[.129,.605,.167]);
  }
  for(let i=0;i<6;i++){
    const x=(i-2.5)*.435;
    k.panel('wood',f,[x,3.413,-2.242],[.412,2.316,.096]);
    k.panel('ebony',f,[x,3.754,-2.184],[.354,1.115,.054]);
    k.line('gold',range(11,j=>f(x+.096*Math.sin(i+j*.744),3.233+.103*j,-2.129)),.027,5);
    for(let j=0;j<4;j++){
      const y=3.298+j*.238;
      k.line('gold',[f(x-.12,y+.08,-2.145),f(x,y,-2.125),f(x+.123,y+.121,-2.145)],.022);
      k.ball('gold',f(x+.064*Math.sin(i+2*j),y+.145,-2.153),[.064,.045,.028],5,3);
    }
  }
  stageFront(k,f);
  stagePots(k,f);
  caisson(k,f);
  operaRoof(k,f);
}
