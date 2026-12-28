import * as THREE from 'three';
import { sides, tau, type Stonework } from './space-bund-hsbc-kit';
import { lionBay, lionDepth, sill } from './space-bund-hsbc-layout';
import type { Vec3 } from './space-state';

type Mat = THREE.Material;
type Section = [x:number, y:number, z:number, width:number, depth?:number];
type Cast = ReturnType<typeof casting>;
const up:Vec3=[0,1,0], across:Vec3=[1,0,0], forward:Vec3=[0,0,1];

// Work from the rump towards the porch, with the near flank towards the
// street. The two casts have different forelegs, tails, head turns and jaws.
function casting(k:Stonework, side:number, head=false) {
  const roaring=side>0, transform=new THREE.Matrix4().makeScale(-side,1,1);
  transform.setPosition(side*lionBay,sill,lionDepth);
  if (head) {
    const face=new THREE.Matrix4().makeRotationY(roaring ? .54 : .878);
    face.setPosition(.426,0,roaring ? .086 : .033);
    transform.multiply(face);
  }
  const add=(geo:THREE.BufferGeometry, mat:Mat) => {
    geo.applyMatrix4(transform);
    // Flip the indexed triangle winding along with the north-hand casting.
    if (roaring) {
      const index=geo.index!.array;
      for (let i=0; i<index.length; i+=3) {
        const a=index[i];
        index[i]=index[i+1];
        index[i+1]=a;
      }
    }
    k.g.add(geo,mat);
  };
  const oval=(mat:Mat, p:Vec3, r:Vec3, tilt=0, n=10, h=6) => {
    add(new THREE.SphereGeometry(1,n,h).scale(...r).rotateZ(tilt).translate(...p),mat);
  };

  // Transport one section axis along the spine. Elliptical radii are
  // interpolated independently, making the wrist, knuckles and tendons
  // continuous with the volume above them. Small end caps close the casting.
  const cast=(mat:Mat, knots:Section[], widthAxis:Vec3, facets=9, steps=(knots.length-1)*2, flute=0) => {
    const spine=new THREE.CatmullRomCurve3(knots.map(([x,y,z])=>new THREE.Vector3(x,y,z)));
    const section=new THREE.Vector3(...widthAxis);
    const xyz:number[]=[],uv:number[]=[],index:number[]=[];
    for (let i=0; i<=steps; i++) {
      const t=i/steps, p=spine.getPoint(t), reach=.272;
      // The secant spans several sections. A point tangent can turn inside
      // the thickness of the shoulder or curl and fold the inner surface.
      const tangent=spine.getPoint(Math.min(t+reach,1)).sub(spine.getPoint(Math.max(t-reach,0))).normalize();
      section.addScaledVector(tangent,-tangent.dot(section)).normalize();
      const other=tangent.clone().cross(section);
      const j=Math.min(knots.length-2,Math.floor(t*(knots.length-1)));
      const a=knots[j], b=knots[j+1], amount=t*(knots.length-1)-j;
      const w=THREE.MathUtils.lerp(a[3],b[3],amount);
      const d=THREE.MathUtils.lerp(a[4]??a[3],b[4]??b[3],amount);
      for (let h=0; h<facets; h++) {
        const angle=tau*h/facets;
        const r=1+flute*Math.cos(3*angle+1.44*t);
        const v=p.clone().addScaledVector(section,w*r*Math.cos(angle)).addScaledVector(other,d*r*Math.sin(angle));
        xyz.push(...v.toArray());
        uv.push(h/facets,t);
        if (i) {
          const start=(i-1)*facets, u=start+h, v=start+(h+1)%facets;
          index.push(u,v,u+facets,v,v+facets,u+facets);
        }
      }
    }
    for (const end of [0,1]) {
      const hub=xyz.length/3, start=end*steps*facets;
      xyz.push(...spine.getPoint(end).toArray());
      uv.push(.5,end);
      for (let h=0; h<facets; h++) {
        const a=start+h, b=start+(h+1)%facets;
        if (end) index.push(hub,a,b);
        else index.push(hub,b,a);
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(index);
    geo.computeVertexNormals();
    add(geo,mat);
  };
  return {cast,oval,add,m:k.m,roaring};
}

function body({cast,oval,m,roaring}:Cast) {
  // Reclining rib cage, rising into the shoulders. The far leg is
  // folded in under the belly.
  cast(m.lion,[[-.863,.182,0,.058,.087],[-.815,.173,0,.16,.18],[-.661,.198,0,.219,.222],
    [-.47,.201,0,.23,.218],[-.25,.191,0,.237,.204],[-.079,.208,0,.263,.212],
    [.066,.248,0,.283,.26],[.228,.29,0,.287,.296],[.367,.32,0,.196,.229]],forward,16,15);
  oval(m.lion,[.188,.23,.032],[.322,.28,.283],.41,12,9);
  cast(m.lion,[[-.847,.151,.144,.078,.082],[-.735,.198,.162,.184,.152],
    [-.591,.235,.189,.194,.16],[-.432,.264,.221,.17,.121],
    [-.324,.274,.237,.115,.093],[-.285,.284,.247,.038]],up,12,12);
  cast(m.lion,[[-.35,.337,.249,.076,.066],[-.353,.256,.281,.104,.089],[-.407,.18,.315,.079],
    [-.438,.116,.342,.068],[-.429,.069,.401,.075],[-.386,.056,.442,.069,.056],
    [-.273,.055,.466,.082,.057],[-.217,.048,.466,.074,.047]],forward,10,14);
  for (let j=0; j<4; j++) {
    oval(m.ridge,[-.207+.011*Math.sin(j),.048,.411+.034*j],[.065,.043,.025],-.17,8,5);
  }
  oval(m.lion,[-.607,.171,-.155],[.25,.176,.158],.13,12,7);
  cast(m.lion,[[-.46,.252,-.24,.091],[-.36,.16,-.24,.08],[-.368,.078,-.29,.065],
    [-.238,.049,-.33,.05],[-.145,.052,-.286,.038]],up,8,9);
  const tail:Section[]=[[-.776,.221,-.081,.039],[-.868,.173,-.048,.049],[-.925,.102,.037,.046],
    [-.91,.04,.159,.043],[-.849,.039,.295,.039],[-.719,.031,.399,.036]];
  if (roaring) {
    tail.push([-.55,.049,.446,.032],[-.417,.091,.425,.032],[-.322,.119,.361,.036],
      [-.211,.089,.259,.032],[-.149,.095,.214,.018]);
  } else {
    tail.push([-.544,.058,.481,.035],[-.406,.122,.496,.032],[-.279,.142,.439,.032],
      [-.182,.084,.364,.033],[-.12,.058,.335,.016]);
  }
  cast(m.ridge,tail,up,8,20);
  const tip=roaring ? .226 : .338;
  cast(m.ridge,[[-.214,.091,tip+.047,.023],[-.145,.078,tip,.057,.051],
    [-.069,.058,tip-.019,.048,.04],[-.025,.027,tip-.043,.006]],up,8,7,.109);
}

function foreleg({cast,oval,m,roaring}:Cast, side:number) {
  const near=side>0;
  const bent=roaring && near;
  // The open-mouthed lion hooks his left forepaw back over the plinth.
  // On the quieter animal both paws reach the edge, at unequal lengths.
  const end=bent ? .66 : near ? .885 : .947;
  const toe=side*(bent ? .258 : near ? .291 : .219);
  const arm:Section[]=[
    [.151,.428,.153*side,.152,.097],[.146,.358,.18*side,.161,.123],
    [.14,.231,.201*side,.144,.127],[.154,.127,.225*side,.123,.098],
    [.217,.082,.253*side,.111,.089],[.335,.082,.271*side,.111,.087],
  ];
  if (bent) arm.push([.456,.093,.307,.12,.093],[.562,.093,.293,.12,.092],
    [.636,.088,.227,.109,.088],[.657,.084,.151,.109,.083]);
  else arm.push([.49,.096,.278*side,.119,.097],[.642,.096,.28*side,.116,.092],
    [end-.124,.093,toe,.102,.09],[end-.057,.081,toe,.109,.076],[end,.075,toe,.093,.059]);
  cast(near ? m.ridge : m.lion,arm,forward,12,21,.031);
  const palm:Vec3=bent ? [.644,.081,.141] : [end-.014,.078,toe];
  oval(near?m.ridge:m.lion,palm,bent?[.128,.081,.134]:[.122,.081,.115],-.091,12,7);
  if (near) {
    cast(m.lion,[[.013,.489,.148,.085,.126],[.055,.368,.199,.139,.128],
      [.092,.248,.206,.146,.126],[.112,.146,.189,.124,.118],[.174,.068,.199,.091]],across,10,9);
  }
  for (let i=0; i<4; i++) {
    const offset=(i-1.5)*.054, reach=.039-Math.abs(i-1.5)*.014;
    const x=bent ? .664+offset : end+reach+.006;
    const z=bent ? .106-reach : toe+offset;
    const h=bent ? .061 : near ? .06 : .046;
    oval(near ? m.ridge : m.lion,[x,h,z],
      bent ? [.047,.058,.083] : [.09,.058,.045],-.14,8,6);
    if (!bent) {
      cast(m.wear,[[x+.041,h+.008,z,.026],[x+.071,h-.006,z,.024],
        [x+.08,h-.035,z,.015],[x+.081,h-.048,z,.004]],forward,6,5);
    }
  }
}

// The lower mane is swept over the breast, with a second tier falling
// over the shoulder. The curls are asymmetric across the neckline.
function mane({cast,oval,m,roaring}:Cast) {
  cast(m.lion,[[.34,.104,.004,.155,.147],[.32,.204,.002,.235,.212],[.289,.341,0,.3,.286],
    [.296,.497,.01,.317,.27],[.347,.666,.009,.275,.251],[.364,.792,.002,.254,.216],
    [.397,.923,.01,.172,.139],[.421,.975,.009,.093,.089]],across,20,16,.044);
  for (let j=0; j<12; j++) {
    const a=(j+.123)*tau/12, height=.16+.107*(.5+.5*Math.cos(3*a+.53));
    const s=Math.sin(a), c=Math.cos(a);
    const t=.031*Math.sin(j*4.12);
    const lock:Section[]=[
      [.413+.144*c,.796+t,.148*s,.024],
      [.35+.218*c,.657,.209*s,.079,.052],
      [.296+.284*c-.031*s,.524+t,.267*s+.053*c,.097,.057],
      [.282+.288*c+.009*s,.433+t,.271*s-.026*c,.087,.062],
      [.294+.251*c+.063*s,.341+t*.4,.229*s-.084*c,.077,.057],
      [.327+.226*c+.04*s,height+.045,.211*s-.065*c,.048,.033],
      [.307+.209*c+.025*s,height-.022,.197*s-.033*c,.004],
    ];
    cast((j+Number(roaring))%4 ? m.lion : m.ridge,lock,[-s,0,c],8,12,.082);
  }
  // Curl the outer edge of the ruff over the elbow. This strand is
  // longer on the open-mouthed sculpture and sweeps closer to the paw.
  oval(m.lion,[.145,.464,.154],[.216,.235,.165],-.062,12,7);
  for (let h=0; h<4; h++) {
    const x=h*.116+.009, d=(h===1 || h===2) ? .023 : -.043;
    const y=(roaring ? .197 : .211)+.036*Math.cos(h*1.823);
    cast(h===1?m.lion:m.ridge,[[x+.106,.646,.216,.023],
      [x+.104,.515,.284+d,.063,.038],[x+.059,.431,.303+d,.071,.039],
      [x+.036,.369,.275+d,.057,.046],[x+.064,y+.067,.282+d,.034,.019],
      [x+.043,y,.29+d,.004]],across,7,10,.121);
  }
  for (const offset of [0,.077]) {
    cast(offset?m.lion:m.ridge,[[.318,.805,.171,.04],[.257,.686,.232,.081,.045],
      [.17+offset,.549,.305,.072,.051],[.084+offset,.478,.344,.064,.034],
      [.056+offset,.379,.341,.045,.031],[.08+offset,.291,.314,.012,.008]],across,8,10,.084);
  }
  cast(m.ridge,[[.344,.846,.136,.034],[.28,.797,.197,.072,.041],[.235,.702,.236,.086,.047],
    [.156,.631,.276,.084,.054],[.102,.487,.239,.057,.029],[.026,.405,.204,.009]],across,8,12,.086);
  cast(m.lion,[[.363,.845,.158,.04],[.235,.744,.196,.041],[.147,.693,.206,.06],
    [.081,.624,.227,.036],[.071,.531,.204,.008]],up,8,10);
  cast(m.ridge,[[.34,.856,-.122,.028],[.278,.776,-.225,.047],[.192,.613,-.287,.066],
    [.118,.555,-.27,.053],[.065,.483,-.223,.012]],across,8,11);
}

// Horizontal modelling sections, from the bridge of the nose around
// the eye socket to the temple. Both cheeks are part of this one surface.
// Raise the muzzle of the roaring cast without lifting his ears.
type Skull = [y:number, width:number, ...profile:number[]];
function skull({m,add,roaring}:Cast) {
  const rows:Skull[]=[
    [.631,.145,.192,.187,.172,.141,.115,.093,.039],
    [.658,.156,.237,.254,.236,.199,.144,.097,.028],
    [.675,.161,.263,.293,.28,.244,.164,.094,.018],
    [.693,.173,.282,.309,.298,.256,.175,.117,.026],
    [.716,.181,.296,.315,.29,.23,.176,.13,.043],
    [.753,.187,.303,.302,.25,.211,.18,.123,.08],
    [.786,.196,.291,.277,.234,.196,.179,.138,.076],
    [.81,.204,.252,.238,.199,.186,.178,.14,.072],
    [.822,.202,.232,.218,.184,.179,.162,.128,.068],
    [.839,.201,.224,.207,.168,.158,.157,.119,.059],
    [.852,.203,.221,.206,.187,.174,.16,.122,.044],
    [.866,.207,.215,.211,.207,.199,.174,.126,.05],
    [.881,.211,.192,.206,.201,.188,.159,.116,.042],
    [.902,.207,.19,.187,.179,.156,.12,.083,.019],
    [.936,.18,.164,.16,.139,.123,.096,.058,.01],
    [.968,.144,.105,.101,.089,.074,.055,.024,-.019],
    [.995,.082,.048,.039,.028,.012,-.01,-.049,-.068],
  ];
  const stations=[0,.245,.443,.62,.792,.934,1];
  const xyz:number[]=[], uv:number[]=[], idx:number[]=[];
  const width=stations.length*2-1;
  for (let i=0; i<rows.length; i++) {
    const [height,w,...depths]=rows[i];
    for (let h=1-stations.length; h<stations.length; h++) {
      const j=Math.abs(h), x=stations[j]*w*Math.sign(h);
      const lift=roaring ? .036*THREE.MathUtils.smoothstep(depths[j],.16,.306) : 0;
      xyz.push(x,height+lift,depths[j]);
      uv.push(x*2+.5,height);
      if (i>0 && h>1-stations.length) {
        const t=xyz.length/3-1;
        idx.push(t-1-width,t-width,t-1,t-1,t-width,t);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  add(geo,m.lion);
}

function face(local:Cast) {
  const {cast,oval,m,roaring}=local;
  skull(local);
  const lift=roaring ? .036 : 0;
  for (const s of sides) {
    // Shadow below the projecting brow. Thin upper and lower rims
    // catch light with no painted white sclera on the bronze.
    oval(m.dark,[s*.096,.838,.172],[.039,.014,.018],s*.212,10,5);
    oval(m.ridge,[s*.088,.837,.182],[.014,.013,.012],0,8,5);
    cast(m.ridge,[[s*.051,.836,.197,.004],[s*.074,.85,.19,.009],
      [s*.122,.859,.177,.012],[s*.168,.864,.141,.006]],up,7,6);
    cast(m.lion,[[s*.041,.814,.196,.009],[s*.084,.82,.182,.012],
      [s*.125,.822,.16,.012],[s*.168,.845,.117,.007]],up,7,6);
    // Flattened ears, folded back. The face breaks into long feathered
    // locks under the cheekbone, above the much heavier shoulder mane.
    oval(m.lion,[s*.187,.889,-.072],[.063,.052,.046],s*.492);
    oval(m.gate,[s*.209,.896,-.039],[.032,.029,.017],s*.498,8,5);
    cast(m.ridge,[[s*.173,.862,-.033,.011],[s*.231,.899,-.048,.016],
      [s*.204,.924,-.073,.018],[s*.163,.917,-.072,.009]],forward,7,7);
    cast(m.ridge,[[s*.146,.849,.092,.012],[s*.187,.803,.091,.043],
      [s*.202,.743,.115,.055],[s*.205,.676,.127,.045],
      [s*.168,.614,.166,.035],[s*.097,.573,.213,.004]],across,9,11,.115);
    cast(m.lion,[[s*.166,.894,.028,.013],[s*.197,.834,.022,.056],
      [s*.229,.738,.052,.072],[s*.217,.64,.104,.064],[s*.161,.538,.153,.011]],across,8,10,.097);
    cast(m.ridge,[[s*.164,.789,.122,.012],[s*.173,.753,.146,.035],
      [s*.174,.704,.166,.033],[s*.161,.645,.179,.019],[s*.133,.604,.221,.005]],up,7,9);
    cast(m.lion,[[s*.172,.83,.062,.023],[s*.196,.795,.007,.059],
      [s*.227,.694,.006,.073],[s*.23,.649,.056,.026],[s*.216,.577,.126,.004]],across,8,9);
    for (let i=0; i<2; i++) {
      cast(m.ridge,[[s*(.089+i*.039),.883,.163-i*.04,.005],
        [s*(.161+i*.023),.904,.123-i*.039,.02],[s*(.211+i*.018),.893,.063-i*.048,.026],
        [s*(.221+i*.012),.86,.014-i*.049,.003]],up,7,8);
    }
    cast(m.gate,[[s*.008,.673+lift,.252,.012],[s*.053,.66+lift,.258,.016],
      [s*.108,.659+lift,.207,.013],[s*.146,.697+lift*.5,.133,.006]],up,7,7);
    for (let j=0; j<3; j++) {
      cast(m.ridge,[[s*.068,.693+lift+.017*j,.305-j*.003,.002],
        [s*.098,.701+lift+.017*j,.27-j*.009,.005],
        [s*.126,.714+lift*.5+.016*j,.204-j*.005,.003]],up,5,5);
    }
  }
  // The central tuft parts over the brow and bends back towards the
  // nape. Vary the heights, rake and width of the loose side curls.
  for (const s of sides) for (let j=0; j<3; j++) {
    const u=s*(.029+.053*j), dy=.009*s-.032*j;
    const rear=j===2 ? .076 : .187;
    cast(j===1 ? m.ridge : m.lion,[[u*.42,.905,.102,.012],
      [u*.87,.956+.5*dy,.114,.047,.036],[u*1.07+.014*s,.995+dy,.083,.051,.044],
      [u*1.18+.042*s,1.018+dy,-.004,.049,.035],[u*1.123+.05*s,.997+dy,-.08,.037],
      [u*1.28+.033*s,.94+dy,-rear,.011]],across,8,11,.099);
    cast(m.ridge,[[u*.636,.94+.3*dy,.14,.006],[u*.922,.973+dy*.67,.137,.016],
      [u*1.051+.024*s,1.016+dy,.102,.013],[u*1.198+.047*s,1.048+dy,.006,.009],
      [u*1.119+.055*s,1.018+dy,-.081,.003]],across,6,8);
  }
  const noseRise=roaring ? .018 : -.004;
  cast(m.wear,[[0,.747+noseRise,.311,.014,.013],[0,.767+noseRise,.314,.048,.026],
    [0,.789+noseRise,.307,.071,.029],[0,.799+noseRise,.286,.062,.026]],across,12,8);
  cast(m.wear,[[-.065,.791+noseRise,.31,.007],[-.042,.799+noseRise,.315,.013],
    [.009,.799+noseRise,.317,.018],[.042,.798+noseRise,.316,.013],[.064,.788+noseRise,.306,.005]],up,8,8);
  for (const s of sides) {
    oval(m.dark,[s*.043,.775+noseRise,.33],[.019,.011,.007],s*.383,9,5);
    cast(m.lion,[[s*.048,.762+noseRise,.321,.008],[s*.067,.773+noseRise,.308,.011],
      [s*.076,.791+noseRise,.285,.008]],up,7,5);
  }
  if (roaring) {
    oval(m.sunk,[0,.628,.178],[.136,.113,.055],0,14,8);
    cast(m.lion,[[0,.638,.061,.145,.092],[0,.57,.145,.127,.067],
      [0,.532,.218,.105,.049],[0,.554,.265,.079,.034],[0,.568,.283,.046,.016]],across,12,9);
    oval(m.gate,[0,.568,.221],[.067,.022,.071]);
    for (const s of sides) {
      cast(m.lion,[[s*.136,.693,.148,.049,.056],[s*.135,.653,.176,.042,.055],
        [s*.109,.588,.195,.036,.048],[s*.092,.544,.219,.032,.03]],across,8,8);
      cast(m.wear,[[s*.081,.717,.246,.018],[s*.077,.69,.253,.014],
        [s*.07,.641,.241,.003]],across,7,5);
      cast(m.wear,[[s*.062,.551,.245,.018],[s*.071,.586,.249,.014],
        [s*.08,.615,.244,.004]],across,7,5);
    }
    for (let j=-2; j<=2; j++) oval(m.bronze,[j*.019,.686,.242],[.01,.012,.009],0,6,4);
  } else {
    oval(m.dark,[0,.664,.207],[.117,.022,.068]);
    cast(m.lion,[[0,.625,.105,.134,.063],[0,.614,.172,.134,.061],
      [0,.628,.225,.101,.035],[0,.624,.261,.069,.022]],across,12,8);
  }
  for (const j of [-1,0,1]) {
    const y=roaring ? .532 : .623;
    cast(m.lion,[[j*.061,y+.027,.218,.034],[j*.047,y-.019,.235,.049,.041],
      [j*.053,y-.054,.219,.036,.035],[j*.045,y-.085+j*.01,.181,.014]],across,8,7,.098);
  }
}

export function bronzeLions(k:Stonework) {
  for (const side of sides) {
    const local=casting(k,side);
    body(local);
    for (const s of sides) foreleg(local,s);
    mane(local);
    face(casting(k,side,true));
  }
}
