import { between, length, planPoint, roundedPlan, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import {
  expand, face, fillet, pitch, plot, point, rect, retail, roof, service, signs, stretch, taikooSite, type Site,
} from './space-shanghai-qiantan-taikoo-kit';
import { Members } from './space-shanghai-tower-members';

// The dashed division on the L01 plan crosses the park. A single shared
// breakline keeps both pavement batches flush and clear of the existing
// Yangsi West Road and Dongyu Road alignments.
export const joint:Plan=[[455,393],[519,421],[660,488],[769,531],[891,551]];
export function gallery(k:Site,raw:Plan,y:number,w:number,barrier=true) {
  const path=plot(raw);
  k.crossings.push({start:path[0],end:path[path.length-1],level:y,width:w});
  k.stroke(path,y+.026,.668,w,k.m.pearl);
  for(const side of signs){
    const a=path[0],b=path[path.length-1],f=stretch(a,b);
    const l=length(a,b);
    const flank=[planPoint(f,-l*.5,side*(w*.5-.09)),planPoint(f,l*.5,side*(w*.5-.09))];
    k.stroke(flank,y-.31,.086,.214,k.m.night);
    if(barrier)k.rail(flank,y+.026,1.184);
  }
}

function outerStreet(k:Site) {
  const {m,plate,tree,planting}=k;
  const end=812-20/.497;
  const site=plot([...joint,[925,end],[339,end],[341,697],[345,650],[354,599],[364,565],[375,530],
    [388,504],[413,456],[438,418]]);
  plate(site,0,.181,m.pave);
  // Long pale kerbs separate the forecourt from the drop-off. The opening
  // to the public lane lines up with the western door of Qiantan Center.
  for(const [a,b] of [[363,414],[429,489],[529,608],[735,845],[861,881]]){
    const edge=plot([[a,748],[b,748]]);
    planting(edge,0,1.488,.587,Math.ceil((b-a)*.25),a*.43);
    const n=Math.max(1,Math.floor((b-a)/17));
    for(let j=0;j<n;j++)tree(between(edge[0],edge[1],(j+.5)/n),.329,5.2+.53*Math.sin(j),a+j);
  }
  for(const [x,z,w,h,a] of [[379,721,12,5.4,.427],[903,708,3.28,12,-.158],[467,626,12.54,2.29,.399],[486,483,4.41,1.56,-1.143]]){
    const r=roundedPlan(face(x,z,a),w,h,2.48,23);
    plate(r,.18,.212,m.pearl);
    plate(expand(r,-.127),.297,.142,m.grass);
    for(const side of signs){
      const q=planPoint(face(x,z,a),w*side*.55);
      tree(q,.289,4.61+side*.58,z);
    }
  }
  for(const [x,z] of [[372,560],[405,487],[426,448],[437,435]]){
    tree(point(x,z),0,5.96+.6*Math.sin(z),x*.15);
  }
  // Slender pole lights along the three pedestrian approaches.
  for(const [x,z] of [[516,747],[631,745],[707,745],[891,647],[761,589],[741,621],[455,596],[419,475],[515,489]]){
    const p=point(x,z);
    k.pillar(p,0,4.278,.072,m.dark);
    k.pillar(p,4.216,.097,.431,m.night);
    k.pillar(p,4.315,.092,.554,m.dark);
  }
}

const westFace = stretch(point(375,545),point(404,479));
const garden = { span: 28.64, centre: -.267, depth: .345 };
const slot = { span: 29.12, centre: -.57, depth: .179, y: 5.123, height: .06 };
const streetTrees = [-12.42, -6, 0, 6, 12.42].map(x => ({
  x, root: planPoint(westFace, x, -3.455), height: 4.43 + .18 * Math.sin(x),
}));

function west(k:Site) {
  const {m,planting,beam}=k;
  const westCorner:Plan=[[427,459],[464,413],[506,431],[479,483]];
  retail(k,plot(westCorner),3,{radius:2.715,ledge:[1.25,2.21,2.68],tones:[1,0,0]});
  service(k,face(467,441,.414),roof+.12,10.26,6.8);
  const plinth:Plan=[[366,584],[375,545],[404,479],[484,510],[456,561],[436,570],[414,606]];
  retail(k,plot(plinth),3,{tones:[0,2,1],radius:3.02,ledge:[1.29,2.99,1.43]});
  service(k,face(413,540,-1.082),roof+.129,20.83,8.67,2.48);
  // On the western approach the low window band gives way to a continuous
  // planted plane, with strip lighting under the white rainscreen.
  const f=westFace;
  beam(f,0,2.603,garden.centre,garden.span,5.08,garden.depth,m.bush);
  beam(f,0,slot.y,slot.centre,slot.span,slot.height,slot.depth,m.night);
  for (const { x, root, height } of streetTrees) k.tree(root, 0, height, x);
  planting(plot([[386,571],[398,541],[421,497]]),roof+.106,1.86,.757,16,3.1);
  planting(plot([[451,465],[464,467],[479,472]]),roof+.098,1.134,.769,10,1.23,true);
  const deck=fillet(plot([[470,467],[496,467],[507,478],[535,485],[535,496],[499,490],[479,484]]),1.77,4);
  k.plate(deck,roof+.038,.694,m.stone);
}

function southFront(k:Site) {
  const {m,plate,planting}=k;
  const a:Plan=[[352,669],[363,616],[471,661],[503,692],[502,732],[421,732],[414,712],[368,697]];
  const b:Plan=[[517,692],[557,673],[683,673],[656,731],[516,732]];
  retail(k,plot(a),3,{radius:3.39,tones:[2,0,0],ledge:[1.311,1.973,1.69]});
  retail(k,plot(b),3,{radius:3.29,tones:[1,1,0],ledge:[1.216,1.732,1.506]});
  const aTop=fillet(plot([[418,676],[453,685],[487,697],[489,726],[422,726]]),1.55);
  plate(aTop,roof+.337,.332,m.lime);
  service(k,face(454,709),roof+.333,21.25,6.193,2.125);
  service(k,face(625,698),roof+.13,22.76,8.645,2.365);
  planting(plot([[538,698],[564,683],[589,683]]),roof+.134,1.18,.875,16,5.4);
  // Folded fascia wrapping the gate on the hotel side. It rises from
  // the first-floor band into the next cornice, framing the shop canopy.
  const steps:Plan=[[604,736],[618,736],[633,736],[651,736],[661,727],[670,708],[677,690]];
  const chain=plot(steps),ramp=[0,.2,1.3,4.44,5.4,5.76,5.9];
  for(let i=1;i<chain.length;i++){
    const a=chain[i-1],b=chain[i],f=stretch(a,b);
    const low=pitch[1]+ramp[i-1],high=pitch[1]+ramp[i];
    const l=length(a,b);
    for(const off of [-.771,-.407,-.043,.321]){
      k.g.beam(f(-l/2,low+off,.214),f(l/2,high+off,.214),.373,m.pearl,.373);
    }
    k.g.beam(f(-l/2,low-.977,.24),f(l/2,high-.977,.24),.052,m.night);
  }
  const cross=fillet(plot([[515,658],[536,649],[616,649],[627,660],[624,674],[522,671]]),2.54,4);
  plate(cross,pitch[2]+.06,.93,m.pearl);
  planting(plot([[539,655],[602,655],[617,659]]),pitch[2]+.051,1.178,.794,16,1.84,true);
  // A circular oculus is set into the widened east end of the upper link.
  k.plate(fillet(rect(face(689,697),0,0,31.94,12.93),4.36,6),pitch[2]+.07,.969,m.pearl,
    [roundedPlan(face(696,697),3.14,4.13,2.12,24)]);
  k.fence(roundedPlan(face(696,697),3.18,4.18,2.12,24),pitch[2]+.073);
}

function east(k:Site) {
  const {m,planting}=k;
  const wing:Plan=[[773,604],[773,566],[852,597],[858,622],[846,629],[820,616],[798,617]];
  retail(k,plot(wing),2,{radius:2.462,tones:[0,1]});
  const base:Plan=[[718,669],[769,668],[791,646],[824,656],[872,655],[886,739],[718,734]];
  retail(k,plot(base),3,{radius:2.8,ledge:[1,1.7,2.12],tones:[1,2,0]});
  // A planted L3 gallery connects the separate northern shop to the
  // Dongyu Road block without closing off the crossing lane below.
  const link=fillet(plot([[797,615],[821,610],[855,623],[866,668],[827,680],[793,661]]),2.26,4);
  k.plate(link,pitch[2]+.034,.904,m.pearl);
  const eastCap=fillet(plot([[776,592],[787,575],[853,601],[867,669],[860,682],[823,663],[819,625]]),2.16,4);
  k.band(eastCap,pitch[2]+.033,roof-.732,m.blue);
  k.plate(eastCap,roof+.022,.766,m.pearl);
  k.trim(eastCap,roof+.626,.669,.295,m.pearl);
  k.band(eastCap,roof-.621,roof-.57,m.night,.021);
  k.plate(expand(eastCap,-.32),roof+.155,.185,m.grass);
  service(k,face(820,608,.403),roof+.154,19.8,4.8,1.86);
  service(k,face(779,705),roof+.13,29.66,9.04,2.12);
  service(k,face(849,696,-.133),roof+.125,11.62,19.83,1.46);
  planting(plot([[727,722],[760,722],[816,726]]),roof+.13,1.81,.718,16,5.13);
  planting(plot([[729,685],[763,685],[789,669]]),roof+.103,1.11,.951,15,1.1,true);
  for(const q of plot([[761,588],[788,636],[483,587],[418,611],[508,706]]))k.pillar(q,0,pitch[2]-.601,.452,m.stone);
}

export function stoneLanes(k:Site) {
  outerStreet(k);
  // Crossing the two separate western pavilions and linking the Stone House.
  for(const y of [pitch[1],pitch[2]]){
    gallery(k,[[462,473],[450,499]],y,5.53);
    gallery(k,[[488,460.84],[544,485]],y,5.035);
    gallery(k,[[449,565],[497,587]],y,4.65);
  }
  // The flat L4 link meets the lower side of the red crossover.
  gallery(k,[[489,470],[528,487]],roof,6.06,false);
  for(const y of [pitch[1],pitch[2]]){
    gallery(k,[[497,705],[525,705]],y,5.3);
    gallery(k,[[414,590],[400,643]],y,5.51);
    gallery(k,[[561,635],[561,686]],y,5.2);
    gallery(k,[[642,636],[642,686]],y,5.2);
    if(y===pitch[1])gallery(k,[[667,689],[731,689]],y,6.63);
  }
  for(const y of [pitch[1],pitch[2]]){
    gallery(k,[[729,570],[792,597]],y,6.06);
  }
  k.crossings.push({start:point(654,697),end:point(727,697),level:pitch[2],width:11.37});
  k.crossings.push({start:point(813,615),end:point(818,668),level:pitch[2],width:16.22});
  west(k);
  southFront(k);
  east(k);
}

export function rainGarden(k:Site) {
  const {plate,m,planting,tree}=k;
  const rain=plot([[781,483],[819,495],[869,507],[884,532],[879,560],[860,572],[816,556],[843,539],[850,516]]);
  const r=fillet(rain,2.83,3);
  plate(r,.266,.31,m.grass);
  planting(plot([[864,514],[873,536],[866,555]]),.23,1.26,.76,16,4.7,true);
  for(const [x,z] of [[875,551],[862,541],[857,513],[839,506],[813,495]]){
    tree(point(x,z),0,5.96+.6*Math.sin(z),x*.15);
  }
}

// The modular planting follows the horizontal movement of the stonework.
// Leave dark pockets of the original hedge visible between the higher runs.
// https://sghexport.shobserver.com/html/baijiahao/2023/11/04/1168685.html
function westPlanting({ g, m }: Site) {
  const leaf = new Members(g, m.turf), shade = new Members(g, m.bush);
  const back = garden.centre - garden.depth / 2;
  const end = garden.span / 2 - .092;
  // Bend all courses in the same frame. The falloff keeps both edges
  // clear of the footway and the existing warm light under the eave.
  function height(x: number, h: number) {
    const ripple = .32 * Math.sin(.334 * x + .37 * h) + .16 * Math.cos(.72 * x - .29 * h);
    return h + ripple * Math.sin(.616 * h);
  }
  // Short, staggered clumps grow from the existing bed. A few broad
  // hanging leaves curl over its shaded lower edges at walking height.
  for (let row = 0; row < 7; row++) {
    const count = [24, 19, 22, 25, 21, 23, 18][row];
    const join = (i: number) => end * (2 * i / count - 1)
      + (i === 0 || i === count ? 0 : .188 * Math.sin(i * 2.39 + row * 3.72));
    for (let i = 0; i < count; i++) {
      const start = join(i), width = join(i + 1) - start;
      const phase = i * 2.4 + row * 3.79;
      const c = Math.cos(phase), s = Math.sin(phase), d = .092 + .037 * Math.cos(phase * 1.61);
      function pointAt(t: number, h: number, out = 0) {
        const x = start + t * width;
        return westFace(x, height(x, .146 + .689 * (row + h)), back - out);
      }
      const leftHeight = .56 + .116 * s, rightHeight = .53 - .13 * c;
      const a = pointAt(.31, leftHeight, d), b = pointAt(.69, rightHeight, d * .89);
      const rim = [
        pointAt(.024, .55 - .22 * c), pointAt(.18 + .1 * s, .82 + .14 * c),
        pointAt(.49 + .087 * c, .94 - .035 * s), pointAt(.85 - .069 * s, .81 + .11 * c),
        pointAt(.97, .4 - .17 * s), pointAt(.84 - .12 * s, .121 + .095 * c),
        pointAt(.36 + .079 * s, .068 - .057 * c), pointAt(.12, .166 + .108 * s),
      ];
      shade.quad(a, rim[0], rim[1], rim[2]);
      shade.quad(rim[2], rim[3], b, a);
      shade.quad(b, rim[3], rim[4], rim[5]);
      shade.quad(a, b, rim[5], rim[6]);
      shade.quad(a, rim[6], rim[7], rim[0]);
      for (const side of signs) {
        const twist = Math.sin(3.057 * phase + side * 1.515);
        if (twist < -.54) continue;
        const stem = side < 0 ? a : b;
        const u = .5 + side * .19, lean = .204 * s - .044 * c * side;
        const v = .033 + .095 * c * side;
        const h = (v + (side < 0 ? leftHeight : rightHeight)) * .5;
        const w = .084 + .042 * twist, x = u + lean * .5;
        const blade = s * side > -.12 ? leaf : shade;
        const tip = pointAt(u + lean, v, d + .06 + .032 * s);
        const right = pointAt(x + w, h + .022, d + .035);
        const mid = pointAt(x, h, d + .086 + .026 * twist);
        const left = pointAt(x - w, h - .022, d + .041);
        blade.quad(mid, stem, right, tip);
        blade.quad(mid, tip, left, stem);
      }
    }
  }
  shade.flush();
  leaf.flush();
}

// The strip is already present in the baked model. Only close the gap
// from the top of its lens to the underside of the projecting slab.
// https://www.toto.com/en/project/pdf/Shangri-La_Qiantan.pdf
function westSoffit({ g, m }: Site) {
  const metal = new Members(g, m.bronze);
  const low = slot.y + slot.height / 2, high = pitch[1] - .71;
  const front = slot.centre - slot.depth / 2, rear = slot.centre + slot.depth / 2;
  const end = (u: number) => [
    westFace(u, low, front), westFace(u, high, front - .083),
    westFace(u, high, rear + .058), westFace(u, low, rear),
  ] as const;
  const a = end(-slot.span / 2), b = end(slot.span / 2);
  metal.quad(a[0], a[1], b[1], b[0]);
  metal.quad(b[3], b[2], a[2], a[3]);
  metal.quad(...b);
  metal.quad(a[3], a[2], a[1], a[0]);
  metal.flush();
}

export const qiantanTaikooWestDetails: ShanghaiSite = {
  key: 'qiantanTaikooWestDetails',
  ways: [],
  requires: [1206370537, 1206370536, 1206364719],
  build(lots, material, font) {
    const site = taikooSite(lots, material, font);
    const { g, m } = site;
    g.group.name = 'Taikoo Li Qiantan west frontage';
    m.turf.name = g.group.name + ' foliage';
    m.bush.name = g.group.name + ' shaded leaves';
    m.bronze.name = g.group.name + ' bronze and trunks';
    westPlanting(site);
    westSoffit(site);
    // The pavement stops before the trees. Extend their open hexagonal
    // trunks to the baked street at -0.9985 m and the last kerb at -0.64 m.
    for (const { root, x, height } of streetTrees) {
      const drop = x === 12.42 ? .20 : .5585;
      site.pillar(root, -drop, drop, .023 * height, m.bronze);
    }
    const p = g.group.position;
    p.set(Math.fround(p.x), Math.fround(p.y), Math.fround(p.z));
    return site.group();
  },
};
