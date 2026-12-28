import * as THREE from 'three';
import { lettering, onFace, type Face, type Plan } from './space-shanghai-block';
import labels from './space-shanghai-inscriptions.json';
import { hands, type Bank } from './space-bund-communications-kit';
import { portalInscription } from './space-bund-communications-inscription';

// Small engraved letters use the front face of the local sign font.
// The brushed gold heading has its own raised channel work.
function inscription(k: Bank, text: string, x: number, y: number, out: number, w: number, h: number, mat: THREE.Material) {
  const geo = new THREE.ShapeGeometry(k.font.generateShapes(text,1),h<.05?1:2);
  geo.computeBoundingBox();
  const bounds = geo.boundingBox!;
  const size = bounds.getSize(new THREE.Vector3());
  geo.translate(-(bounds.min.x+bounds.max.x)/2,-(bounds.min.y+bounds.max.y)/2,0);
  geo.scale(w/size.x,h/size.y,1);
  onFace(k.g,k.street,geo.translate(x,y,out),mat);
}

export function entrance(k: Bank) {
  const {street:f,g,m,box,pane,washer} = k;
  // The polished surround has two stepped arrises and aligned slab joints.
  // A thin outer layer contributes grazing reflections of the Huangpu sky.
  for(const s of hands) {
    box(f,s*2.933,-.19,.396,1.53,9.026,.829,m.shadow);
    for(let j=0;j<15;j++) {
      const y = j*.586;
      box(f,s*2.933,y+.005,.454,1.514,.579,.098,m.marble);
    }
    pane(f,s*2.933,.019,.464,1.492,8.761,m.clear);
    for(const [x,w,h,z] of [[3.674,.072,8.805,.495],[3.602,.049,8.731,.473],
      [2.245,.068,7.575,.494],[2.178,.089,7.485,.439],[2.098,.095,7.404,.365]]) {
      box(f,s*x,-.05,z,w,h+.049,z+.532,m.marble);
    }
    for(const [x,y,span] of [[3.605,.19,8.523],[2.298,.073,7.485],[2.156,.08,7.375]]) {
      box(f,s*x,y,.485,.009,span,.03,m.zinc);
    }
    // White historical plaques on the two black jambs.
    const x = s*2.855;
    box(f,x,1.741,.498,.598,.637,.054,m.zinc);
    box(f,x,1.756,.515,.581,.608,.027,m.opal);
    for (const t of hands) for(const y of [1.795,2.326]) {
      onFace(g,f,new THREE.CircleGeometry(.009,8).translate(x+t*.251,y,.519),m.brass);
    }
    const heading = s<0 ? labels.bundHistoricBuilding.slice(3) : labels.bundCommunications.slice(0,4);
    inscription(k,heading,x,2.259,.522,s<0?.371:.255,.054,m.shadow);
    inscription(k,s<0?'HISTORIC BUILDING':labels.bundNationalHeritage,x,2.185,.522,.402,s<0?.02:.032,m.shadow);
    box(f,x,2.139,.52,.437,.006,.009,m.zinc);
    inscription(k,s<0 ? labels.bundCommunications : labels.bundHeritage,x,2.057,.522,.302,.033,m.shadow);
    inscription(k,s<0?'1946 - 1948':'1996',x,1.982,.522,s<0?.212:.098,.026,m.shadow);
    box(f,x,1.878,.521,.385,.005,.01,m.brass);
  }
  box(f,0,7.48,.385,4.414,1.348,.964,m.shadow);
  for(let i=-2;i<=2;i++) box(f,i*.873,7.538,.454,.866,1.25,.09,m.marble);
  pane(f,0,7.56,.463,4.344,1.211,m.clear);
  for (const [y,w,z,h] of [[7.333,4.211,.369,.091],[7.402,4.367,.44,.11],
    [7.505,4.555,.492,.078],[8.732,7.298,.473,.057],[8.789,7.418,.49,.058]]) {
    box(f,0,y,z,w,h,z+.55,m.marble);
  }
  portalInscription(k);
  for (const x of [-2.912,0,2.912]) washer(f,x,8.838,.489,x===0?1:2);
  grille(k);
  vestibule(k);
  hall(k);
}

function grille(k: Bank) {
  const {street:f,box,pane,m,g,font} = k;
  // Seven pierced golden straps in front of the bronze transom. The centre
  // panes are dark and the short lower lights have an opalescent backing.
  pane(f,0,3.278,-.553,4.338,4.178,m.panes[1]);
  pane(f,0,3.373,-.54,4.196,.702,m.opal);
  pane(f,0,6.981,-.539,4.195,.236,m.panes[0]);
  for(let j=-8;j<=8;j++) {
    const x = j*.252;
    box(f,x,3.362,-.413,.069,3.935,.147,m.steel);
    if (Math.abs(j)%2===1) {
      for(const s of hands) {
        box(f,x+s*.044,3.422,-.379,.026,3.844,.059,m.steel);
        box(f,x+s*.042,4.101,-.372,.013,2.836,.016,m.zinc);
      }
      for(const [y,h] of [[3.39,.243],[3.899,.207],[5.111,.236],[6.272,.197],[6.9,.218]]) {
        box(f,x,y,-.355,.124,h,.091,m.steel);
        box(f,x,y+.022,-.343,.042,h-.044,.052,m.zinc);
      }
    }
  }
  for (const y of [3.432,4.072,5.228,6.351,6.968,7.252]) {
    box(f,0,y,-.317,4.264,.075,.188,m.steel);
    box(f,0,y+.064,-.306,4.249,.021,.057,m.zinc);
  }
  for(let j=-3;j<=3;j++) {
    const x = j*.504;
    box(f,x,3.475,-.245,.078,3.548,.146,m.brass);
    for(const [y,h] of [[3.609,.389],[4.179,.961],[5.332,.932],[6.454,.333]]) {
      box(f,x,y,-.156,.119,h,.126,m.gold);
      box(f,x-.037,y+.02,-.145,.012,h-.04,.023,m.honey);
      for(const yy of [y+.03,y+h-.03]) {
        onFace(g,f,new THREE.CircleGeometry(.014,8).translate(x+.009,yy,-.151),m.brass);
      }
    }
    for(const v of [3.531,4.086,5.237,6.359,6.877]) {
      box(f,x,v-.095,-.181,.042,.194,.09,m.gold);
      for(const s of hands) {
        box(f,x+s*.052,v-.068,-.167,.024,.164,.06,m.gold);
        box(f,x,v+s*.047-.014,-.151,.153,.029,.068,m.gold);
      }
    }
    for (const v of [3.449,6.94]) {
      box(f,x,v,-.197,.158,.043,.118,m.gold);
      for(const s of hands) box(f,x+s*.048,v+.031,-.165,.033,.107,.071,m.gold);
    }
  }
  box(f,0,2.947,.208,4.283,.481,.911,m.steel);
  for(let j=0;j<5;j++) {
    const y = 2.969+j*.092;
    box(f,0,y,.268,4.246,.05,.11,m.zinc);
    box(f,0,y+.029,.287,4.256,.028,.092,m.steel);
  }
  box(f,0,3.076,.312,.327,.235,.068,m.brass);
  box(f,0,3.085,.323,.313,.219,.02,m.gold);
  lettering(g,f,font,'14',[0,3.226,.328],.208,.099,m.shadow,.008);
  inscription(k,labels.bundZhongshan,0,3.127,.33,.253,.034,m.shadow);
}

// Recessed revolving entrance and two swing leaves in their own jambs.
// The four glass wings are held at rest, clear of the curved outer drum.
function vestibule(k: Bank) {
  const {street:f,g,box,pane,m} = k;
  box(f,0,-.092,.898,7.367,.115,.933,m.paving);
  box(f,0,.004,.446,4.204,.056,2.841,m.ochre);
  box(f,0,.061,.326,4.014,.009,.098,m.teak);
  box(f,0,.064,.302,.106,.009,1.794,m.teak);
  box(f,0,2.828,.218,4.224,.144,2.838,m.teak);
  box(f,0,2.817,.174,3.857,.062,1.459,m.ochre);
  box(f,0,2.791,.164,3.906,.05,.067,m.zinc);
  for(const s of hands) {
    const x = s*1.951;
    box(f,x,.006,.233,.239,2.874,1.623,m.teak);
    for(let j=0;j<4;j++) {
      box(f,s*(1.849+j*.055),.019,.246-j*.011,.037,2.789,.071,m.steel);
    }
    // The folded outer screens sit just forward of the glazed doors.
    const stack = s>0 ? 5 : 2;
    for(let j=0;j<stack;j++) {
      const x = s*(1.795-j*.073);
      box(f,x,.042,.117,.074,2.739,.142,m.teak);
      box(f,x+.009,.059,.138,.057,2.697,.048,m.steel);
      box(f,x-.016,.077,.149,.009,2.643,.047,m.zinc);
    }
    box(f,s*(1.758-(stack-1)*.073),.031,.166,.023,2.798,.033,m.zinc);
    const tag = s>0 ? 1.569 : -1.751;
    box(f,tag,1.56,.154,.106,.193,.031,m.opal);
    box(f,tag,1.604,.159,.052,.058,.013,m.enamel);
    box(f,s*1.198,2.801,.057,.731,.049,.32,m.shadow);
    for(let j=0;j<7;j++) box(f,s*1.198,2.788,.05-.043*j,.718,.017,.018,m.zinc);
    for(const [x,z] of [[1.617,.563],[1.894,.744]]) {
      g.add(new THREE.CylinderGeometry(.105,.104,.03,16),m.steel,f(s*x,.028,z));
      g.add(new THREE.CylinderGeometry(.077,.078,.019,16),m.zinc,f(s*x,.038,z));
      g.add(new THREE.CylinderGeometry(.069,.071,.009,16),m.shadow,f(s*x,.046,z));
    }
    // Small red equipment cabinets appear on both sides in the May 2025 view.
    box(f,s*2.034,.026,.562,.217,.524,.271,m.red);
    box(f,s*2.034,.538,.583,.229,.041,.312,m.red);
    box(f,s*2.034,.436,.568,.074,.044,.019,m.gold);
    box(f,s*2.034,.372,.567,.057,.024,.019,m.opal);
    // Bronze jambs and fluted mullions beside the drum.
    box(f,s*.749,.042,-.714,.353,2.394,.587,m.steel);
    box(f,s*.749,.052,-.674,.384,.181,.646,m.rebate);
    for(const u of [-.111,0,.111]) {
      box(f,s*.749+u,.222,-.683,.042,2.183,.084,m.brass);
      box(f,s*.749+u-.009,.235,-.678,.018,2.159,.037,m.honey);
    }
    // Hold the south swing leaf open beside the fixed drum. Both jambs stay put.
    const leaf: Face = s>0 ? f : (u,y,t=0) => f(-.985-(t+1.137),y,-1.137+(u+.985));
    box(leaf,s*1.377,.049,-1.044,.873,.327,.131,m.teak);
    box(leaf,s*1.377,2.269,-1.046,.883,.097,.151,m.teak);
    pane(leaf,s*1.377,.371,-1.137,.861,1.905,m.clear);
    for(const u of [.954,1.782]) box(f,s*u,.093,-1.042,.065,2.237,.137,m.teak);
    box(leaf,s*1.375,1.016,-.997,.829,.072,.153,m.brass);
    box(leaf,s*1.368,1.101,-1.047,.858,.039,.109,m.teak);
    box(leaf,s*1.693,.914,-.951,.036,.421,.101,m.brass);
    box(f,s*1.628,.058,-.012,.053,.007,.955,m.teak);
    box(f,s*.911,.062,.005,1.412,.009,.047,m.teak);
    box(f,s*.226,.061,.264,.047,.008,.302,m.teak);
  }
  box(f,0,2.363,-.74,3.861,.402,.821,m.teak);
  box(f,0,2.451,-.719,3.814,.033,.109,m.brass);
  box(f,0,2.765,-.728,3.844,.049,.317,m.steel);
  const z = -1.548;
  for(const [r,y,h,mat] of [[.921,2.364,.341,m.teak],[.932,2.413,.046,m.brass],
    [.94,2.655,.061,m.steel],[.932,2.544,.019,m.zinc],
    [.042,.043,2.363,m.brass],[.911,.032,.047,m.zinc]] as const) {
    g.add(new THREE.CylinderGeometry(r,r,h,r>.1?32:12),mat,f(0,y+h/2,z));
  }
  for (let j=0;j<4;j++) {
    const angle = .466+j*Math.PI/2;
    const c = Math.cos(angle), s = Math.sin(angle);
    const leaf: Face = (x,y,d=0) => f(c*x-s*d,y,z+s*x+c*d);
    pane(leaf,.451,.346,0,.803,1.917,m.clear);
    box(leaf,.453,.084,.035,.804,.283,.069,m.teak);
    box(leaf,.453,2.253,.027,.802,.091,.064,m.teak);
    box(leaf,.833,.091,.042,.052,2.248,.083,m.brass);
    box(leaf,.464,1.068,.025,.765,.033,.052,m.brass);
  }
  for(const s of hands) {
    const shield = new THREE.CylinderGeometry(.889,.889,2.316,14,1,true,s*Math.PI/2-.725,1.45);
    onFace(g,f,shield.translate(0,1.227,z),m.clear);
  }
}

// Only the visible portion of the entrance hall is represented. The two
// stair rails sweep to a landing over the May 2025 model workers exhibition.
// The terrazzo, brass highlights and new sign follow the opening photographs.
function hall(k: Bank) {
  const {street:f,g,m,box,pane,section,slab} = k;
  box(f,0,.013,-1.147,8.114,.051,7.967,m.ochre);
  box(f,0,6.503,-.792,8.251,.176,8.268,m.opal);
  // The four glazed landing leaves belong to the hall. Keep the old reveals and lintel.
  for (const s of hands) box(f,s*2.6725,3.15,-7.621,2.713,3.411,.16,m.ochre);
  box(f,0,5.296,-7.621,2.632,1.265,.16,m.ochre);
  box(f,0,2.922,-.759,8.127,3.678,.116,m.ochre);
  for(const y of [5.301,5.399,5.497]) box(f,0,y,-7.532,2.724,.037,.122,m.teak);
  box(f,0,.061,-2.18,.126,.014,3.96,m.brass);
  for (const s of hands) {
    box(f,s*4.014,.017,-.326,.186,6.637,8.613,m.ochre);
    box(f,s*3.004,.026,-.915,2.23,2.916,.181,m.ochre);
    box(f,s*3.927,.057,-.428,.087,.179,8.598,m.teak);
    for (const [x,z,d] of [[1.731,-1.247,5.351],[.247,-2.134,3.864],[.798,-2.899,3.117]]) {
      box(f,s*x,.059,z,.074,.016,d,m.teak);
    }
    box(f,s*.521,.058,-2.885,.577,.018,.069,m.teak);
    for (const d of [1.427,2.7,3.763,5.067,6.398,7.534]) {
      box(f,s*3.913,.11,-d,.097,6.364,.06,m.teak);
    }
    for (const u of [1.355,1.707,2.144,3.321]) {
      box(f,s*u,3.146,-7.557,.059,3.382,.084,m.teak);
    }
    // Straight lower treads, then a quarter-turn of six tapered steps.
    const turnX = 2.115, turnZ = -5.624, lift = .164;
    const flank: Face = (u,y,d=0) => f(s*(2.599-d),y,-2.569+s*u);
    section(flank,[[0,.049],[-3.159*s,.049],[-3.159*s,2.872],[0,.711]],.044,.094,m.ochre);
    section(flank,[[0,.062],[-3.15*s,.062],[-3.15*s,.17],[0,.17]],.056,.071,m.teak);
    for(const [y,h,depth,mat] of [[.348,.039,.052,m.teak],[.627,.077,.071,m.steel],
      [.661,.021,.079,m.zinc],[.705,.019,.087,m.brass]] as const) {
      section(flank,[[0,y],[-3.157*s,y+2.161],[-3.157*s,y+2.161+h],[0,y+h]],depth,.112,mat);
    }
    box(flank,-2.181*s,.168,.068,1.131,1.59,.093,m.teak);
    box(flank,-2.181*s,.312,.089,.956,1.329,.085,m.opal);
    box(flank,-2.184*s,.357,.103,.89,1.228,.064,m.clear);
    for (const end of [.071,3.114]) box(flank,-end*s,.093,.094,.058,.637+end*.681,.136,m.teak);
    box(flank,-.082*s,.123,.105,.122,.633,.152,m.steel);
    box(flank,-.08*s,.174,.115,.058,.511,.047,m.ochre);
    const rail = (i: number) => {
      const a = Math.max(0,i-13)*Math.PI/12;
      return f(s*(turnX+.489*Math.cos(a)),.933+lift*i,
        turnZ+.235*Math.max(0,13-i)-.489*Math.sin(a));
    };
    // One continuous rail avoids a pair of internal end caps at every tread.
    const spline = new THREE.CatmullRomCurve3(Array.from({length:20},(_,i)=>new THREE.Vector3(...rail(i))));
    g.add(new THREE.TubeGeometry(spline,32,.029,8,false),m.brass);
    g.add(new THREE.SphereGeometry(.042,8,6),m.brass,rail(0));
    for(let j=0;j<19;j++) {
      const top = .064+lift*(j+1);
      if (j<13) {
        const d = -2.569-.235*j;
        box(f,s*3.223,top-.169,d,1.277,.17,.257,m.teak);
        box(f,s*3.223,top-.018,d+.009,1.262,.021,.229,m.ochre);
        box(f,s*3.223,top-.037,d+.017,1.267,.023,.043,m.brass);
      } else {
        const pt = (r:number,i:number): [number,number] =>
          [s*(turnX+r*Math.cos(i*Math.PI/12)),turnZ-r*Math.sin(i*Math.PI/12)];
        const step: Plan = [pt(.482,j-13),pt(1.743,j-13),pt(1.743,j-12),pt(.482,j-12)];
        slab(f,step,top-.172,.173,m.ochre);
      }
      const a = rail(j), b = rail(j+1);
      g.beam([a[0],a[1]-.118,a[2]],[b[0],b[1]-.118,b[2]],.046,m.teak);
      g.beam([a[0],a[1]-.598,a[2]],[b[0],b[1]-.598,b[2]],.048,m.teak);
      g.beam(a,[a[0],a[1]-.896,a[2]],.037,m.teak);
    }
    // Keep the landing support inside the winders, clear of all six tapered steps.
    box(f,s*1.83,.066,-6.096,.544,3.11,1.567,m.ochre);
    box(f,s*2.119,3.123,-6.028,.201,.928,.213,m.brass);
    for (const x of [-.062,0,.062]) box(f,s*2.119+x,3.198,-6.002,.037,.759,.045,m.opal);
    box(f,s*2.119,3.934,-5.994,.226,.082,.247,m.steel);
  }
  box(f,0,2.987,-6.071,4.263,.198,1.614,m.ochre);
  // The two handrails join a shallow bowed landing.
  const arc = (i:number) => .183*(1-(i/10)**2)-6.113;
  for(let i=-9;i<=9;i++) {
    const x = i*.2115, z = arc(i);
    box(f,x,3.153,z+.024,.034,.88,.057,m.teak);
    if(i%3===0) {
      box(f,x,3.704,z+.029,.084,.081,.093,m.brass);
      box(f,x,3.721,z+.035,.051,.046,.104,m.opal);
    }
  }
  for(const [y,r] of [[3.171,.044],[3.396,.029],[3.719,.021],[3.933,.021],[4.049,.029]]) {
    const curve = new THREE.CatmullRomCurve3(Array.from({length:21},(_,j) =>
      new THREE.Vector3(...f((j-10)*.2115,y,arc(j-10)))));
    g.add(new THREE.TubeGeometry(curve,21,r,6,false),y>4?m.brass:m.teak);
  }
  for (const s of hands) {
    box(f,s*1.608,.048,-6.009,1.01,2.479,.566,m.brass);
    box(f,s*1.666,.127,-5.984,.68,2.227,.085,m.honey);
    wavePanel(k,s);
    planter(k,s*1.652,-5.662,.111,.296);
    planter(k,s*1.964,-5.258,.129,.328);
    planter(k,s*2.216,-5.052,.229,1.132);
    planter(k,s*2.126,-4.612,.173,.462);
    planter(k,s*2.251,-4.174,.178,.734);
    planter(k,s*2.124,-3.766,.203,.645);
    box(f,s*1.138,.044,-5.965,.127,2.397,.35,m.zinc);
    box(f,s*1.016,.079,-5.931,.047,2.26,.141,m.brass);
    pane(f,s*.815,.11,-6.002,.333,2.224,m.clear);
    box(f,s*.624,.104,-5.979,.036,2.209,.075,m.brass);
    for (const y of [1.049,1.106,1.163]) {
      box(f,s*.677,y,-5.848,.185,.026,.152,m.brass);
    }
    for(const [x,w,h] of [[1.529,.251,.436],[1.819,.305,.402],[2.077,.186,.323]]) {
      box(f,s*x,2.407,-5.884,w,h,.165,m.honey);
    }
  }
  box(f,0,2.373,-5.904,4.519,.062,.747,m.brass);
  box(f,0,2.419,-5.929,4.223,.333,.258,m.honey);
  section(f,[[-1.741,2.723],[-1.741,2.82],[-.451,2.82],[-.451,2.906],
    [-.155,2.906],[-.155,3.005],[.155,3.005],[.155,2.906],[.451,2.906],
    [.451,2.82],[1.741,2.82],[1.741,2.723]],-5.928,.238,m.honey);
  inscription(k,labels.bundModelWorkers,0,2.619,-5.918,2.625,.236,m.shadow);
  box(f,0,2.314,-6.042,2.157,.107,2.311,m.zinc);
  box(f,0,2.298,-6.255,1.922,.042,1.913,m.opal);
  box(f,0,.063,-6.071,2.153,.045,2.265,m.zinc);
  box(f,0,.067,-6.097,2.149,.071,.084,m.steel);
  // The May 2025 projection and plants stand beyond the sill in the museum.
}

// The backlit wave motif turns in opposite directions on the two piers.
// The curved inlay sits behind the slim brass glazing bars.
function wavePanel(k: Bank,s: number) {
  const {street:f,g,m,box} = k;
  const crest = new THREE.Shape();
  crest.moveTo(0,0);
  crest.lineTo(0,.416);
  crest.bezierCurveTo(.183,.781,.51,.867,.842,.685);
  crest.bezierCurveTo(.977,.61,.881,.453,.728,.455);
  crest.bezierCurveTo(.612,.455,.595,.552,.702,.59);
  crest.bezierCurveTo(.602,.62,.458,.587,.482,.478);
  crest.bezierCurveTo(.579,.282,.962,.337,1,.532);
  crest.lineTo(1,0);
  crest.closePath();
  const foam = new THREE.Shape();
  foam.moveTo(.02,.11);
  foam.bezierCurveTo(.367,.513,.802,.243,.97,.132);
  foam.bezierCurveTo(.451,.306,.198,.099,.159,.031);
  foam.closePath();
  for (const t of hands) {
    for(const [shape,out,mat] of [[crest,-5.97,m.enamel],[foam,-5.962,m.opal]] as const) {
      const curve = new THREE.ShapeGeometry(shape,10);
      const turn = t*s;
      curve.scale(.674*turn,.829,1);
      if(turn<0) {
        const ix = curve.index!;
        for(let j=0;j<ix.count;j+=3) {
          const v = ix.getX(j);
          ix.setX(j,ix.getX(j+1)); ix.setX(j+1,v);
        }
      }
      onFace(g,f,curve.translate(turn<0?1.665*s+.337:1.665*s-.337,t<0?.142:.876,out),mat);
    }
  }
  for(let j=0;j<=6;j++) {
    const x = s*(1.329+j*.112);
    box(f,x,.134,-5.932,.012,2.207,.061,m.brass);
    if(j===6) break;
    for (let i=0;i<2;i++) {
      const y = 1.611+i*.372, u = x+s*.056;
      box(f,u,y,-5.953,.101,.353,.07,i===1 && (j%3===1) ? m.enamel:m.opal);
      const border = new THREE.Shape();
      border.moveTo(-.049,.343);border.lineTo(-.049,.056);
      border.quadraticCurveTo(0,-.014,.049,.056);
      border.lineTo(.049,.343);border.closePath();
      onFace(g,f,new THREE.ShapeGeometry(border,6).translate(u,y,-5.943),i===1 && j%3===1 ? m.enamel : m.honey);
    }
  }
  for(const y of [1.599,1.975,2.345]) box(f,s*1.664,y,-5.929,.698,.013,.059,m.brass);
}

function planter(k: Bank,x: number,z: number,r: number,h: number) {
  const {g,street:f,m} = k;
  const base = .064+r*1.58;
  g.add(new THREE.CylinderGeometry(r,r*.708,base-.062,12),m.steel,f(x,(base+.062)/2,z));
  for (const i of [.35,.68,.951]) {
    const radius = r*(.725+.293*i);
    g.add(new THREE.CylinderGeometry(radius,radius*.98,.014,12),m.zinc,f(x,.064+(base-.064)*i,z));
  }
  const leaves = new THREE.Shape();
  leaves.moveTo(0,0); leaves.bezierCurveTo(-.18,.32,-.152,.784,0,1);
  leaves.bezierCurveTo(.144,.65,.132,.286,0,0); leaves.closePath();
  for (let i=0;i<23;i++) {
    const angle = i*2.399+x;
    const flower = i<4 && h>.411 && h<.99;
    const blade = new THREE.ShapeGeometry(leaves,6);
    blade.scale(r*(flower ? 1.33 : 2.791),h*(.807+.235*Math.cos(i*4.36)),1);
    const position = blade.attributes.position;
    for(let j=0;j<position.count;j++) {
      position.setZ(j,-r*(position.getY(j)/h)**2);
    }
    blade.rotateX(.234+.741*(i/23)).rotateY(angle);
    onFace(g,f,blade.translate(x,base-.024,z),flower ? m.red : m.green);
  }
}
