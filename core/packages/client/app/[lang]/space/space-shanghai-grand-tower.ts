import type { Font } from 'three/addons/loaders/FontLoader.js';
import labels from './space-shanghai-inscriptions.json';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { belt, between, block, counterclockwise, front, length, lettering, panel, planPoint, ribbon, scaled, wall,
  type Lot, type Plan } from './space-shanghai-block';
import { clubCurtain } from './space-shanghai-grand-tower-club-plan';
import { curtain } from './space-shanghai-curtain';
import { hotelCrest } from './space-shanghai-hotel-signs';
import { hotelStone } from './space-shanghai-hotel-materials';
import { airHandler } from './space-shanghai-roofs';

export function grandTower(lots: Lot, material: MaterialFactory, font: Font) {
  const { g,outline,finish,group } = block('Shangri-La Grand Tower',[-321.55,1710],lots,material);
  const glass = curtain(finish('silver blue glass',0x7ba6b2,.47,.21,.001),'grand');
  const dark = curtain(finish('inner folds',0x33556a,.39,.22,.001),'grand');
  const entrance = curtain(finish('lower lounge',0x577880,.38,.24,.001),'foyer');
  const green = curtain(finish('crown glazing',0x91beac,.37,.23,.001),'lantern');
  const titanium=finish('anodised fins',0xa4aeb2,.53,.36,.048);
  const rail=finish('bright steel',0xe0e0d6,.57,.26,.088);
  const slate=finish('crown framing',0x485450,.36,.42,.047);
  const shadow=finish('recesses',0x20343e,.23,.47,.059);
  const trim=finish('translucent band',0xc6b397,.38,.4,.216);
  const gilt=finish('gold crest',0xffc84a,.29,.26,1.38);
  const stone=hotelStone(finish('flamed granite',0xaf9481,.054,.73,.085));
  const roof=finish('service roof',0x777878,.02,.79,.042);
  const lamp=finish('lanterns',0xffdfb3,.12,.43,.59);
  const raw = outline(281583582);
  // The near-collinear vertices 3,4,5 meet the banquet hall at 4. Above
  // the podium this stays one continuous plane of blue glass.
  const p=[...raw.slice(0,4),...raw.slice(5)];
  const plan = counterclockwise(p);
  const side=(i:number) => front(p[(i+1)%p.length],p[i]);
  const span=(i:number) => length(p[i],p[(i+1)%p.length]);
  // Open gate under the outer end of the south wing. Both side screens
  // and the slab above stop clear of the arrival lane and entrance walk.
  const gate = 12.75;
  const first=[...p.slice(0,4),between(p[4],p[3],.49),between(p[5],p[6],.344),...p.slice(6)].reverse();
  g.extrude({points:first},-.21,.53,stone);
  wall(g,first,.32,gate,entrance);
  wall(g,plan,gate,27.24,entrance);
  g.extrude({points:plan},gate-.49,.54,stone);
  const gateFace=side(4);
  for(const u of [-8.12,0,8.012]){
    panel(g,gateFace,[1.68,gate,2.87],[u,gate*.5,-1.18],stone);
    panel(g,gateFace,[1.816,.57,3.026],[u,.266,-1.18],shadow);
    for (const k of [-1,1]){
      panel(g,gateFace,[.17,11.35,.201],[u+k*.71,6.19,.278],rail);
      panel(g,gateFace,[.51,.136,.195],[u+k*.47,.61,.452],lamp);
    }
  }
  for (const y of [6.23,10.48,18.97,22.52,26.87]) {
    const beltPlan=y<gate?first:plan;
    belt(g,beltPlan,y,.47,.49,titanium);
    belt(g,beltPlan,y+.27,.139,.191,trim,.232);
  }
  // The upper two fins rise well above the level maintenance floor.
  // Sloped returns belong to the fins, leaving both end faces flatter.
  const base = 27.24, parapet = 153.25;
  const faces = [
    {bays:12,h0:153.25,h1:153.25}, {bays:21,h0:180,h1:163.4},
    {bays:5,h0:162.9,h1:161.68}, {bays:18,h0:161.68,h1:169.46},
    {bays:12,h0:153.25,h1:153.25}, {bays:25,h0:153.25,h1:153.25},
    {bays:10,h0:153.25,h1:153.25}, {bays:7,h0:153.25,h1:153.25},
  ];
  for (const [i,{bays,h0,h1}] of faces.entries()) {
    const w=span(i), pitch=w/bays, face=side(i);
    const forward=i===1||i===3, back=i>=5, fold=i===2||i===7;
    const glassFinish = fold ? dark : glass;
    const at=(t:number,y:number,out=0) => face((t-.5)*w,y,out);
    const upper=(t:number) => h0+(h1-h0)*t;
    const rise=i===1?12.24:i===3?7.19:0;
    const sill=(t:number) => upper(t)-rise;
    const body: Plan=[planPoint(face,w/2),planPoint(face,-w/2)];
    const top = [sill(1), sill(0)];
    if (!clubCurtain(g, i, bays, body, base, top, glassFinish)) {
      wall(g,body,base,top,glassFinish,undefined,false);
    }
    // Narrow posts on the full pane centres. The service bands turn
    // back into the outer west and east faces but do not bridge the slit.
    for(let j=0;j<=bays;j++) {
      const u=j*pitch-w/2;
      if(j%2===0) {
        const cut=i===4 || i===5&&j/bays<.344 || i===3&&j/bays>.51 ? gate : 0;
        panel(g,face,[.149,26.91-cut,.32],[u,13.72+cut/2,.096],rail);
      }
      const height=upper(j/bays)-base;
      panel(g, face, [j%3?.077:.123,height,.192], [u,base+height/2,.083], titanium);
      if(forward&&j%3===0)panel(g,face,[.067,height,.074],[u,base+height/2,.193],rail);
    }
    if (!fold) {
      for (const y of [32.8,91.34]) {
        panel(g,face,[w,1.56,.19],[0,y,.133],trim);
        for (let j=-2;j<=2;j++) panel(g,face,[w,.102,.133],[0,y+j*.291,.27],titanium);
        for (let j=0;j<bays;j++) panel(g,face,[.093,1.53,.11],[(j+.5)*pitch-w/2,y,.263],slate);
      }
    } else {
      for (const sign of [-1,1]) {
        const hi=sign<0?h0:h1;
        panel(g,face,[.66,hi-base,.64],[sign*(w-.67)/2,(hi+base)/2,.015],rail);
      }
    }
    if (back) {
      // A serrated granite return, with the shorter glass facet left
      // open in every bay. Each tooth joins the same backing glass.
      for (let j=0;j<bays;j++) {
        if (i===5&&(j<3||j>=bays-4))continue;
        const a=j*pitch-w/2;
        const tooth: Plan=[planPoint(face,a,.075),planPoint(face,a+pitch*.548,.4),planPoint(face,a+pitch*.578,.013)];
        wall(g,tooth.slice().reverse(),i===5&&j/bays<.344?gate:.31,parapet,stone);
        g.extrude({points:tooth},parapet-.073,.09,titanium);
        for(const y of [22.37,89.69,147.32]) {
          panel(g,face,[.84,1.52,.42],[a+.49,y,.025],shadow);
        }
      }
    }
    if (!forward) {
      if(i!==2)continue;
      g.beam(at(0,h0),at(1,h1),.219,rail);
      g.beam(at(0,h0-.56,.15),at(1,h1-.56,.15),.146,lamp);
      continue;
    }
    // Spandrel backing closes the tall wedges above the flat roof.
    const interior: Plan = [planPoint(face,-w/2,-.321),planPoint(face,w/2,-.321)];
    wall(g,interior,148.59,[sill(0)-.089,sill(1)-.089],slate,undefined,false);
    for (const t of [0,1]) {
      const a=at(t,sill(t),-.32), b=at(t,148.61,-.32);
      g.beam(a,b,.44,rail);
    }
    // Sloping green screens are separate from the occupied floors. Their
    // frames remain visible through the outer glass from both directions.
    const edge=(height:(t:number)=>number, d:number):Vec3[]=>[at(1,height(1),d),at(0,height(0),d)];
    ribbon(g,edge(sill,.014),edge(upper,.014),green,(u,v)=>[u,155+v*rise]);
    const courses = i===1?4:3;
    for(let j=0;j<=courses;j++) {
      const y0=sill(0)+rise*j/courses, y1=sill(1)+rise*j/courses;
      g.beam(at(0,y0,-.391),at(1,y1,-.391),.214,slate,.23);
      g.beam(at(0,y0-.23,-.084),at(1,y1-.23,-.084),.083,rail,.115);
      if (j === 0 || j === courses) {
        g.beam(at(0,y0-.145,.088),at(1,y1-.145,.088),.184,rail,.24);
        g.beam(at(0,y0-.287,.076),at(1,y1-.287,.076),.081,lamp,.109);
      }
    }
    for(let j=0;j<=bays;j+=3) {
      const t=j/bays, y=upper(t)-.17;
      g.beam(at(t,148.53,-1.32),at(t,y,-1.32),.284,slate);
      g.beam(at(t,148.5,-.25),at(t,y,-.25),.19,rail);
      g.beam(at(t,y,-.26),at(t,y,-1.45),.258,titanium);
      const n=Math.ceil((y-148.62)/2.78);
      for(let k=0;k<n;k++) {
        const d=(k%2===0?-1.31:-.27);
        g.beam(at(t,y-k*(y-148.62)/n,d),at(t,y-(k+1)*(y-148.62)/n,-1.58-d),.118,titanium);
      }
      if (j<bays) {
        const r=(j+3)/bays;
        g.beam(at(t,y,-1.32),at(r,upper(r)-.17,-1.32),.241,titanium);
        g.beam(at(t,sill(t)+.11,-1.32),at(r,upper(r)-.17,-1.32),.157,slate);
        g.beam(at(t,y,-1.32),at(r,sill(r)+.11,-1.32),.112,slate);
      }
    }
    const end = i===1?0:1;
    const height=upper(end);
    const u=(end-.5)*w;
    panel(g,face,[.59,height-.31,1.54],[u,height*.5,-.494],i===3?stone:rail);
    if (i===1) {
      hotelCrest(g,face,gilt,-10.54,171.28,.412,5.91);
      for(const y of [169.13,172.85])panel(g,face,[4.39,.104,.41],[-10.54,y,.216],slate);
    }
  }
  // The roof fits inside the two half-plates on the original map. The
  // central service well and gantries sit below the raking steel frames.
  g.extrude({points:plan},148.28,.44,roof);
  wall(g,scaled(plan,.968).reverse(),148.72,parapet-.19,slate);
  for (let i=0;i<p.length;i++) {
    const f=side(i);
    if(i===1||i===2||i===3) continue;
    panel(g,f,[span(i),.293,.692],[0,parapet-.091,-.199],rail);
    if (i===0||i===4) {
      const u=i===0?1:-1;
      panel(g,f,[2.12,152.93,1.22],[u*(span(i)/2-1.083),76.79,-.337],stone);
      for(let k=0;k<28;k++)panel(g,f,[1.98,.088,.24],[u*(span(i)/2-1.084),29+k*4.51,.217],dark);
    }
  }
  // The narrow southeast return carries a second vertical inscription.
  const south=side(4);
  const u=-span(4)/2+1.275;
  panel(g,south,[2.62,167.7,.52],[u,84.08,.208],stone);
  hotelCrest(g,south,gilt,u,150.6,.55,2.58);
  [...labels.shangriLa].forEach((c,i) => lettering(g,south,font,c,[u,145.73-i*5.69,.55],2.19,2.26,gilt,.169));
  const upperFace=side(1), lowerFace=side(3);
  panel(g,upperFace,[18.6,3.2,9.11],[.77,150.31,-8],titanium);
  for (const u of [-5.33,.54,6.4]) airHandler(g,upperFace,u,151.91,-7.78,4.86,2.54,6.31,titanium,shadow);
  panel(g,lowerFace,[16.62,3.8,8.91],[.13,150.56,-8.4],rail);
  for(const u of [-4.39,2.9]) airHandler(g,lowerFace,u,152.47,-8.4,6.56,1.78,6.35,titanium,shadow);
  for(const face of [upperFace,lowerFace]) {
    panel(g,face,[19.74,.23,.32],[0,149.16,-2.4],rail);
    panel(g,face,[3.8,2.86,1.81],[4.15,150.11,-2.72],titanium);
    g.beam(face(4.32,151.58,-2.48),face(7.71,158.37,-2.21),.31,rail);
    g.beam(face(7.71,158.37,-2.21),face(11.63,158.37,-2.15),.38,rail);
  }
  return group();
}
