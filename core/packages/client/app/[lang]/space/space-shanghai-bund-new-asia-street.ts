import inscriptions from './space-shanghai-inscriptions.json';
import * as THREE from 'three';
import { front, length, onFace, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import {
  bayX, bow, east, eastJoint, eastLength, frontZ, ground, halfGate, lobby, pair,
  podium, round, signs, tiantong, westJoint, type NewAsia,
} from './space-shanghai-bund-new-asia-kit';

function pavement({g,m}: NewAsia) {
  // Offset to the inside of the mapped carriageways. The difference in
  // height to the lobby is 38 mm; no platform or kerb crosses the doorway.
  const rim: Plan=[
    ...round.arc(1.57).reverse(),[westJoint,1.58],[-31.7,.595],[-20.86,.198],
    [24,-.473],...bow.path(0,bow.to,17,1.416),planPoint(east,eastLength,1.416),
  ];
  const points: Plan=[
    ...rim,planPoint(east,eastLength,-.117),...bow.arc(-.117),[westJoint,frontZ-.117],...round.arc(-.117),
  ];
  g.extrude({points},.006,.201,m.paver);
  rim.forEach(([x,z],i)=>{
    if (!i) return;
    const [a,b]=rim[i-1];
    g.beam([x,.151,z],[a,.151,b],.14,m.base,.14);
  });
}

function display(k: NewAsia, f: Face, x: number, span: number, clear: boolean) {
  const {m,box,pane,relief}=k;
  const w=span*.689;
  const sill=.617, top=4.006;
  const surface=clear?m.glass:m.display;
  const mid=(top+sill)/2, h=top-sill;
  const pier=(span-w)/2;
  for (const d of signs) {
    const u=x+d*(w+pier)/2;
    relief(f,pier+.004,podium,[u,podium/2,0],.39,m.base);
    box(f,[.081,h+.093,.16],[x+d*(w/2-.046),mid,-.154],m.iron);
  }
  relief(f,w+.009,sill,[x,sill/2,.015],.398,m.base);
  relief(f,w+.009,podium-top,[x,top+(podium-top)/2,.005],.403,m.base);
  relief(f,w+.072,.071,[x,sill-.026,.05],.397,m.cap,'sill');
  pane(f,w-.041,h+.038,[x,mid,-.188],surface);
  for (const d of signs) {
    for (let j=0;j<3;j++) {
      const u=x+d*(w/2-.187-j*.084);
      const y=mid+d*(h/2-.191-j*.088);
      if (clear) {
        box(f,[.023,h,.026],[u,mid,-.119],m.iron);
        box(f,[w,.022,.03],[x,y,-.093],m.iron);
      } else {
        pane(f,.027,h,[u,mid,-.117],m.iron);
        pane(f,w,.029,[x,y,-.091],m.iron);
      }
    }
  }
}

// The modern hotel entrance moved down Tiantong Road. The old shuttered
// opening in the curved bow has a separate, much smaller canopy.
function canopy(k: NewAsia, f: Face, width: number, base: number, depth: number) {
  const {m,g,box}=k;
  box(f,[width,.175,depth],[0,base,depth/2-.061],m.iron);
  box(f,[width+.137,.081,depth+.129],[0,base+.109,depth/2-.047],m.iron);
  box(f,[width-.393,.064,depth-.111],[0,base-.115,depth/2-.116],m.iron);
  const count=Math.ceil(width/.293);
  for (let i=0;i<count;i++) {
    const x=(width-.59)*((i+.5)/count-.5);
    box(f,[.034,.057,depth-.15],[x,base-.162,depth/2-.125],m.roof);
    if (i%3===1) box(f,[.124,.04,.129],[x,base-.206,.551*depth],m.lamp);
  }
  for (const d of signs) {
    const x=d*(width/2-.562);
    g.beam(f(x,base+.842,-.016),f(x,base+.093,depth-.12),.057,m.iron);
    box(f,[.123,.137,.101],[x,base+.839,.015],m.iron);
  }
}

function drumDoor(k: NewAsia) {
  const {m,box,pane,cylinder}=k;
  const f=lobby;
  const y=ground+2.29;
  const z=-.863;
  for (const d of signs) {
    const arc=(a: number,out=0): Point => [d*(1.142+out)*Math.cos(a),z+(1.142+out)*Math.sin(a)];
    for (let i=0;i<9;i++) {
      const a=arc((i/9-.5)*1.524), b=arc(((i+1)/9-.5)*1.524);
      const side: Face=(u,h,depth=0)=>f(...front(a,b)(u,h,depth));
      const width=length(a,b);
      pane(side,width+.002,y-ground,[0,(y+ground)/2,0],m.glass);
      for (const h of [ground+.044,y-.029]) box(side,[width+.018,.074,.067],[0,h,0],m.iron);
    }
    for (const t of [-.762,0,.762]) {
      const [x,v]=arc(t);
      box(f,[.062,y-ground,.065],[x,(y+ground)/2,v],m.iron);
    }
    // The leaves are parked against the sides, leaving the centre open.
    const leaf=new THREE.PlaneGeometry(1.002,y-ground).rotateY(Math.PI/2);
    onFace(k.g,f,leaf.translate(d*.866,(y+ground)/2,z),m.glass);
    box(f,[.043,1.098,.048],[d*.811,ground+1.103,z+.421],m.brass);
  }
  cylinder(f(0,y+.032,z),1.247,.154,m.iron,28);
  cylinder(f(0,y-.056,z),1.138,.03,m.brass,28);
  cylinder(f(0,y-.078,z),.853,.025,m.shade,24);
  for (const d of signs) {
    for (const x of [1.244,2.284,2.42,2.934]) {
      const thick=x===2.934?.087:.041;
      box(f,[thick,3.969,.089],[d*x,2.172,-.169],m.iron);
    }
    pane(f,.515,2.329,[d*2.672,1.394,-.203],m.glass);
    pane(f,1.041,2.285,[d*1.763,1.392,-.153],m.glass);
    for (const v of [.904,1.824]) box(f,[.039,.039,.13],[d*2.064,v,-.101],m.brass);
    for (const v of [.904,1.824]) box(f,[.275,.043,.062],[d*2.198,v,-.059],m.brass);
    box(f,[.043,.956,.056],[d*2.064,1.367,-.037],m.brass);
  }
  pane(f,5.975,1.532,[0,3.347,-.219],m.glass);
  for (const h of [2.535,2.688,3.609,3.739]) box(f,[5.963,.055,.113],[0,h,-.167],m.iron);
  for (let i=-2;i<=2;i++) for (const d of signs) {
    box(f,[.026,1.576,.048],[i*.986+d*.085,3.356,-.129],m.iron);
  }
}

function entrance(k: NewAsia) {
  const {m,box,sign,monogram,lamps}=k;
  const f=lobby;
  box(f,[halfGate*2+.05,1.969,.569],[0,5.09,-.178],m.base);
  box(f,[8.694,.193,.672],[0,6.09,-.115],m.cap);
  for (const d of signs) {
    box(f,[1.316,4.166,.592],[d*3.65,2.083,-.171],m.base);
    // The narrow inscription on the east plaque is not legible in the
    // entrance photograph. Preserve the plate and its rules without text.
    if (d===1) {
      box(f,[.639,.482,.067],[3.538,1.849,.146],m.cap);
      for (let i=0;i<5;i++) k.pane(f,i?.443:.33,i?.014:.049,[3.538,1.972-.064*i,.183],m.roof);
    } else {
      k.soft(f,[.617,.373,.122],[-3.548,1.832,.145],m.iron,.057);
      sign(f,'422',[-3.551,1.844,.211],.371,.135,m.fascia,.018);
      for (const y of [1.734,1.952]) k.pane(f,.399,.016,[-3.552,y,.213],m.fascia);
    }
    lamps.push(f(d*2.393,3.875,.45));
  }
  box(f,[6.009,.057,.773],[0,ground-.029,-.253],m.roof);
  canopy(k,f,8.113,4.096,1.016);
  sign(f,inscriptions.bundNewAsia,[-.241,5.437,.109],5.956,.681,m.iron,.055);
  sign(f,inscriptions.bundNewAsia,[-.272,5.472,.166],5.956,.681);
  sign(f,'GOLDEN TULIP',[1.192,4.496,.946],3.90,.412,m.iron,.048);
  sign(f,'GOLDEN TULIP',[1.171,4.512,.996],3.90,.412);
  monogram(f,3.632,4.559,1.065,.672);
  for (let i=-2;i<=2;i++) box(f,[.032,.337,.054],[1.132+i*.913,4.305,.907],m.iron);
  drumDoor(k);
}

function oldCorner(k: NewAsia) {
  const {m,g,pane,box,relief}=k;
  const angle=.159;
  const f=bow.chord(bow.mid-angle,bow.mid+angle);
  const span=2*bow.radius*Math.sin(angle);
  box(f,[span+.026,podium-2.518,.389],[0,(podium+2.518)/2,-.174],m.base);
  box(f,[span+.019,2.596,.168],[0,1.328,-.382],m.iron);
  for (let j=0;j<25;j++) relief(f,span,.043,[0,.273+.09*j,-.273],.047,m.roof,'sill');
  for (const d of signs) box(f,[.154,2.427,.379],[d*(span/2-.041),1.355,-.17],m.iron);
  canopy(k,f,4.422,3.045,.968);
  for (const d of signs) {
    const a=d===1?bow.mid+angle:0, b=d===1?bow.to:bow.mid-angle;
    for (let i=0;i<3;i++) {
      const start=a+(b-a)*i/3, end=a+(b-a)*(i+1)/3;
      const wall=bow.chord(start,end), w=length(bow.at(start),bow.at(end));
      relief(wall,w+.023,podium,[0,podium/2,.004],.394,m.base);
      if (d===1 && i===1) {
        box(wall,[1.143,2.078,.094],[0,1.601,.047],m.iron);
        pane(wall,.912,1.801,[0,1.624,.097],m.display);
        for (const h of [1.262,2.231]) pane(wall,.755,.116,[0,h,.116],m.fascia);
      }
    }
  }
  const lip=[...bow.path(0,bow.to,16,.105),...bow.path(bow.to,0,16,-.37)];
  g.extrude({points:lip},podium-.188,.192,m.cap);
}

function shop(k: NewAsia, x: number, span: number, index: number) {
  const {m,box,pane,relief}=k;
  const f=east;
  const h=index===0?2.432:3.076;
  const top=h+ground;
  for (const d of signs) box(f,[.471,podium,.523],[x+d*(span/2-.236),podium/2,-.263],m.base);
  box(f,[span-.452,podium-top,.541],[x,top+(podium-top)/2,-.282],m.base);
  const colour=index===2?m.rust:m.cobalt;
  if (index) {
    box(f,[span-.79,1.03,.173],[x,top+.692,.044],colour);
    for (const d of signs) box(f,[span-.766,.056,.238],[x,top+.677+d*.513,.062],m.cap);
    // Unidentified tenants retain the photographed band colours and lit
    // display cases. No conjectural shop names are painted on the fascia.
    for (const d of signs) {
      pane(f,span*.178,.81,[x+d*span*.339,top+.695,.142],index===1?m.blue:m.fascia);
      relief(f,.056,.962,[x+d*(span*.27),top+.671,.162],.055,m.cap,'jamb');
    }
    if (index===1) {
      for (let j=0;j<5;j++) {
        box(f,[.086,h-.082,.073],[x+.781+j*.082,ground+h*.5,-.046],m.base);
      }
      box(f,[1.12,.66,.091],[x+2.076,top-.372,-.021],m.iron);
      for (const d of signs) {
        pane(f,.324,.331,[x+2.078+d*.217,top-.372,.046],m.rust);
      }
    }
    box(f,[span-.55,h+.148,.208],[x,ground+h/2,-1.819],m.wood);
    for (const d of signs) box(f,[.184,h,1.671],[x+d*(span/2-.48),ground+h/2,-.945],m.cream);
    box(f,[span-.49,.132,1.639],[x,top-.052,-.986],m.shade);
    box(f,[span-.411,.064,1.75],[x,ground-.033,-.994],m.onyx);
    for (let j=0;j<4;j++) {
      const y=ground+.493+.445*j;
      box(f,[span-.96,.062,.696],[x,y,-1.257],m.brass);
      const n=index===2 ? 7:12;
      for (let i=0;i<n;i++) {
        const w=(span-1.511)/n, u=x+(i+.5-n/2)*w;
        box(f,[w*.715,.214+(i%3)*.063,.277],[u,y+.139+(i%3)*.031,-1.144],(i+j)%3?m.linen:colour);
        pane(f,w*.594,.039,[u,y+.163,-.997],colour);
      }
    }
    pane(f,span-.872,h,[x,ground+h/2,-.152],m.glass);
    for (let i=0;i<=6;i++) box(f,[.073,h,.109],[x+(span-.98)*(i/6-.5),ground+h/2,-.118],m.iron);
    for (const d of signs) box(f,[.043,.678,.073],[x+d*.162,1.412,-.033],m.brass);
    relief(f,span-.867,.151,[x,ground+.067,.04],.241,m.base);
  }
}

function cafe(k: NewAsia) {
  const {m,box,sign,pane,cylinder,lamps}=k;
  const f=east;
  sign(f,'luckin coffee',[3.55,3.478,.021],4.424,.507,m.iron,.052);
  sign(f,'luckin coffee',[3.529,3.5,.074],4.424,.507,m.neon);
  // Blue roundel and a two-fork antler at the turn of the street.
  const medallion=bow.chord(bow.to-.178,bow.to);
  onFace(k.g,medallion,new THREE.CircleGeometry(.603,28).translate(0,3.36,.076),m.cobalt);
  const stroke: Point[]=[[-.204,.206],[-.125,.111],[-.168,-.196],[-.095,-.349],[.156,-.464],[.317,-.372],
    [.249,-.229],[.051,-.156],[-.042,-.094],[-.035,.096],[.104,.178],[.047,.246],[-.161,.238]];
  onFace(k.g,medallion,new THREE.ShapeGeometry(new THREE.Shape(stroke.map(([x,y])=>new THREE.Vector2(x,y)))).translate(0,3.376,.09),m.neon);
  for (const d of signs) {
    k.g.beam(medallion(-.069,3.588,.097),medallion(-.076+d*.268,3.864,.104),.061,m.neon);
    k.g.beam(medallion(-.069+d*.227,3.828,.103),medallion(-.082+d*.267,4.093,.091),.056,m.cobalt);
  }
  // Door at u=6.02. Keep the threshold, counter approach and pavement
  // in the same mesh group as the hotel so walking can continue round.
  pane(f,4.743,2.439,[2.831,1.459,-.117],m.glass);
  for (const u of [.5,2.079,3.616,5.16,6.703]) box(f,[.082,2.527,.117],[u,1.46,-.094],m.iron);
  box(f,[4.779,.056,.164],[2.837,.416,-.121],m.iron);
  box(f,[6.467,.083,.154],[3.628,2.626,-.11],m.iron);
  box(f,[6.461,.093,4.666],[3.631,ground-.047,-2.372],m.marble);
  box(f,[6.505,.101,4.744],[3.623,2.853,-2.337],m.cream);
  for (const u of [.48,6.744]) box(f,[.146,2.587,4.475],[u,1.529,-2.368],m.cream);
  box(f,[6.439,2.63,.152],[3.614,1.531,-4.561],m.cream);
  box(f,[5.864,1.019,.133],[3.561,2.039,-4.434],m.cobalt);
  for (let i=0;i<3;i++) {
    const u=1.776+i*1.782;
    box(f,[1.563,.746,.095],[u,2.062,-4.308],m.onyx);
    pane(f,1.442,.631,[u,2.071,-4.247],m.shade);
    for (let j=0;j<4;j++) {
      pane(f,.415-j*.032,.032,[u+.203,2.236-j*.114,-4.238],m.wood);
      pane(f,.087,.032,[u+.561,2.236-j*.114,-4.238],m.cobalt);
    }
    const cup=new THREE.Shape();
    cup.moveTo(0,0).lineTo(.037,-.32).lineTo(.216,-.32).lineTo(.253,0);
    onFace(k.g,f,new THREE.ShapeGeometry(cup).translate(u-.486,2.227,-4.235),[m.cobalt,m.flax,m.ochre][i]);
    pane(f,.28,.028,[u-.359,2.246,-4.229],m.iron);
    pane(f,.197,.079,[u-.359,2.069,-4.217],m.linen);
    cylinder(f(u,2.762,-2.65),.118,.091,m.lamp,10);
    lamps.push(f(u,2.523,-2.594));
  }
  box(f,[4.825,.93,.726],[3.281,.692,-2.874],m.cobalt);
  box(f,[4.932,.085,.866],[3.279,1.17,-2.868],m.marble);
  for (let i=-5;i<=5;i++) box(f,[.034,.852,.063],[3.286+.414*i,.687,-2.497],m.iron);
  for (const x of [1.36,2.177,4.852]) {
    box(f,[.468,.374,.362],[x,1.384,-2.814],m.iron);
    pane(f,.335,.251,[x,1.421,-2.622],m.blue);
    pane(f,.271,.054,[x,1.489,-2.618],m.cobalt);
    for (const d of signs) pane(f,.113,.053,[x+.079*d,1.381,-2.618],m.linen);
    cylinder(f(x+.327,1.324,-2.728),.063,.216,m.linen,9,.086);
  }
  for (const x of [1.406,3.456]) {
    cylinder(f(x,.621,-.941),.046,.752,m.iron,9);
    cylinder(f(x,.974,-.941),.393,.056,m.wood);
    cylinder(f(x,.264,-.941),.21,.057,m.iron);
    for (const d of signs) {
      cylinder(f(x+d*.601,.495,-.942),.048,.51,m.iron,8);
      cylinder(f(x+d*.601,.713,-.942),.217,.083,m.blue,12);
    }
  }
}

export function street(k: NewAsia) {
  const {g,m,rear,relief}=k;
  pavement(k);
  for (let i=-6;i<=6;i++) {
    if (!i) continue;
    const x=bayX(i);
    const span=pair/2;
    for (const d of signs) display(k,tiantong,x+d*span/2,span,i>=-3 && i<=1);
  }
  const a: Point=[westJoint,frontZ], b=round.at(round.to);
  const end = front(a,b), span=length(a,b);
  for (const d of signs) display(k,end,d*span/4,span/2,false);
  const eastW=bow.at(0)[0]-eastJoint;
  display(k,tiantong,eastJoint+eastW/2,eastW,false);
  const width=bow.at(0)[0]-westJoint;
  relief(tiantong,width,.178,[westJoint+width/2,podium-.089,.161],.474,m.cap);
  relief(end,span,.194,[0,podium-.091,.146],.42,m.cap);
  g.extrude({points:[...round.arc(),...round.path(round.from,round.to,16,-.408)]},.035,podium-.035,m.base);
  g.extrude({points:[...round.arc(.115),...round.path(round.from,round.to,16,-.296)]},podium-.181,.188,m.cap);
  relief(front(rear[0],rear[1]),length(rear[0],rear[1]),.21,[0,podium-.099,.127],.364,m.cap);
  entrance(k);
  oldCorner(k);
  shop(k,3.62,7.24,0);
  shop(k,11.66,8.84,1);
  shop(k,(16.08+eastLength)/2,eastLength-16.08,2);
  relief(east,eastLength,.179,[eastLength/2,podium-.086,.166],.423,m.cap);
  cafe(k);
}
