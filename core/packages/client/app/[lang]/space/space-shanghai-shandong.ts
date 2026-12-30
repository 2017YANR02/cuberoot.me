import * as THREE from 'three';
import { appendTaiwanRoad } from './space-shanghai-taiwan-road';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Plan = ShanghaiPolygon & { use?: string };

// OSM shells around Shandong Road and Hankou Road. Only the stadium has
// a typed use. None of these IDs is evidence for shop doors or signage.
const shandongFronts = new Set([
  'way/378107239', 'way/414733200', 'way/380339907', 'way/1197841534',
]);

// The Jiefang tower and its lower neighbour have three identical wall
// segments in the reference map. Both exports include them down to grade.
// Stop only the coincident tower faces at the top of the podium.
export function shandongWalls(polygons: readonly Plan[]) {
  const tower = polygons.find(p => p.id === 'way/380339892');
  const podium = polygons.find(p => p.id === 'way/1197841534');
  const shared = tower?.points.slice(1).flatMap(([bx,bz],i) => {
    const [ax,az] = tower.points[i];
    const same = podium?.points.some(([x,z],j,ring) => {
      const [u,v] = ring[(j+1) % ring.length];
      return (x === ax && z === az && u === bx && v === bz)
        || (x === bx && z === bz && u === ax && v === az);
    });
    return same ? [{ax,az,bx,bz}] : [];
  });
  return (g: THREE.BufferGeometry, plan: Plan, start: number, end: number) => {
    const skin = shandongFronts.has(plan.id);
    if (!skin && plan !== tower) return false;
    const pos = g.getAttribute('position'), uv = g.getAttribute('uv'), n = g.getAttribute('normal');
    let moved = false;
    for (let i=start; i<end; i++) {
      const wall = Math.abs(n.getY(i)) < .01;
      if (skin) {
        // UV is otherwise unused on ordinary walls. Reserve negative U
        // outside the export extent. V carries estimated recess in metres.
        if (wall) uv.setXY(i, -16384, plan.use === 'stadium' ? .185 : .13);
        if (Math.abs(pos.getY(i) + .65) < .01) {
          pos.setY(i, -1.01);
          moved = true;
        }
      } else if (wall && Math.abs(pos.getY(i)+.65)<.01 && shared?.length === 3 &&
          podium?.height && podium.minHeight === 0 && podium.height < plan.height!) {
        const x = pos.getX(i), z = pos.getZ(i);
        if (shared.some(({ax,az,bx,bz}) =>
          (Math.hypot(x-ax,z-az)<.02 || Math.hypot(x-bx,z-bz)<.02)
          && Math.abs((bx-ax)*n.getX(i)+(bz-az)*n.getZ(i))<.02)) {
          pos.setY(i, podium.height-.65);
          moved = true;
        }
      }
    }
    return moved;
  };
}

// Reuse the normal street grade in ShanghaiTerrain.floor (road half-width
// + 2.3 m), entirely outside the original carriageway. End before either
// crossing. Shoulder section and returns are visual estimates, with no
// new curb obstacle, entrance, marking or collision.
function appendShandong(roads: readonly ShanghaiRoad[], polygons: readonly Plan[], positions: number[], uv: number[]) {
  const street = roads.find(r => r.id === 490271618 && !r.bridge && r.width === 4.5);
  const north = roads.find(r => r.id === 47150988 && !r.bridge);
  const south = roads.find(r => r.id === 1064398289 && !r.bridge);
  if (!street || !north || !south) return;
  const at = (crossing: ShanghaiRoad) => street.points.findIndex(([x,z]) =>
    crossing.points.some(([a,b]) => a === x && b === z));
  const start = at(north), end = at(south);
  if (start < 0 || end !== start + 1) return;
  const [x,z] = street.points[start], [bx,bz] = street.points[end];
  const length = Math.hypot(bx-x, bz-z);
  if (Math.abs(length - 82.07) > .05) return;
  const dx = (bx-x)/length, dz = (bz-z)/length;
  // Project only consecutive, ground-level wall segments of the two
  // surveyed neighbours. The horizontal slab stops at the wall itself.
  // The terminal slopes and the public carriageway remain independent.
  const frontage = (side: number) => {
    const id = side < 0 ? 'way/378107239' : 'way/1197841534';
    const plan = polygons.find(q => q.id === id && q.kind === 'building' && q.minHeight === 0);
    if (!plan) return [];
    const points = plan.points.map(([u,v],i) => ({
      at:(u-x)*dx + (v-z)*dz,
      outer:side*((u-x)*dz - (v-z)*dx) - street.width/2,
      i,
    })).filter(q => q.at > 9 && q.at < length-7 && q.outer > 3.04 && q.outer < 10)
      .sort((a,b) => a.at-b.at);
    if (points.length !== (side < 0 ? 2 : 3) ||
        points.some((q,k) => k && Math.abs(q.i-points[k-1].i) !== 1)) return [];
    return points;
  };

  const profile = [[0,-.64], [.045,-.654], [.18,-.654], [.22,-.64],
    [2.30,-.64], [2.42,-.73], [2.61,-.73], [3.04,-1]];
  for (const sign of [1,-1]) {
    const walls = frontage(sign);
    const runs = [{at:7,outer:0}, {at:9,outer:0}, ...walls];
    // Keep a short corner return on the line to the terminal shoulder.
    // A sharp turn back to 2.61 m would expose a steep diagonal sliver.
    const last = runs[runs.length-1];
    if (last.at < length-9) {
      const outer = last.outer ? 3.04 + (last.outer-3.04)*2/(length-7-last.at) : 0;
      runs.push({at:length-9,outer});
    }
    runs.push({at:length-7,outer:0});
    const rim = profile.length-1;
    const put = (i: number, j: number) => {
      const {at:along,outer} = runs[i];
      const [offset,y] = outer && j>=rim-1 ? [outer,-.73] : profile[j];
      const across = sign * (street.width / 2 + offset);
      positions.push(x + dx*along + dz*across, i === 0 || i === runs.length-1 ? -1 : y,
        z + dz*along - dx*across);
      uv.push(offset,along);
    };
    for (let i=1; i<runs.length; i++) for (let j=1; j<=rim; j++) {
      const a = sign === 1 ? j-1 : j, b = sign === 1 ? j : j-1;
      // Between two facade vertices there is no sloped outer shoulder.
      if (j<rim || !runs[i].outer) { put(i-1,a); put(i,a); put(i,b); }
      if (j<rim || !runs[i-1].outer) { put(i-1,a); put(i,b); put(i-1,b); }
    }
  }
}

// Both streets share the existing pavement pass. Missing lots on either
// street must not suppress or alter the other street.
function shandongApproach(roads: readonly ShanghaiRoad[], polygons: readonly Plan[]) {
  const positions: number[] = [], uv: number[] = [];
  appendShandong(roads, polygons, positions, uv);
  appendTaiwanRoad(roads, polygons, positions, uv);
  if (!positions.length) return;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
  geometry.computeVertexNormals();
  return geometry;
}

const joints = /* glsl */ `

// Integrate narrow joints in metres and fade the unresolved period.
float sdBand(float x, float period, float width, float pixel) {
  float d = abs(fract(x / period + .5) - .5) * period;
  float s = max(pixel,.001);
  float h = clamp((.5 * (width + s) - d) / s, 0., min(1.,width/s));
  return mix(h, width/period, smoothstep(.23, .54, s/period));
}
float sdNoise(vec2 id) {
  vec3 q=fract(id.xyx*vec3(.1031,.0973,.1099));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z)-.5;
}
`;

const wall = /* glsl */ `
// Only marked ordinary walls use these estimates. Keep the exact bay pattern,
// window occupancy and night material. No second room texture lookup.
if (cityUV.x < -16000. && cityNight < 1. && wall > .99) {
  vec3 eye = cameraPosition - cityPosition;
  float range = length(eye);
  float detail = (1. - smoothstep(38., 125., range)) * resolution * (1. - cityNight);
  if (detail > .001) {
    vec2 scale = vec2(bay, floorHeight);
    vec2 span = max(footprint * scale, vec2(.003));
    vec2 p = (posInBay - .5) * scale;
    vec2 halfPane = pane * scale;
    float first = 1. - smoothstep(.92, 1., localHeight / floorHeight);
    float foot = 1. - smoothstep(.12, .48, localHeight);
    // Intersect the viewer ray with the recessed pane. Front mask stays
    // fixed. At a grazing angle a jamb occludes the glass, not its neighbour.
    vec2 slope = vec2(dot(eye.xz, tangent), eye.y) / max(.18 * range, dot(eye, facing));
    vec2 rear = p - slope * (cityUV.y + .058 * first);
    vec2 edge = halfPane - abs(rear);
    vec2 backMask = smoothstep(-.55 * span, .55 * span, edge);
    float back = backMask.x * backMask.y;
    float border = 1. - min(smoothstep(.026 - span.x, .064 + span.x, edge.x),
                             smoothstep(.026 - span.y, .064 + span.y, edge.y));
    float crossbar = gridCoverage(rear.y / floorHeight - .158, .019, footprint.y);
    float centre = gridCoverage(rear.x / bay, .015, footprint.x);
    float rail = gridCoverage((rear.y + halfPane.y - .30) / floorHeight, .021, footprint.y);
    float frame = max(max(border, centre), max(crossbar * step(.44, variant.y), rail * first));
    // Avoid a uniform black base. Resolve the low kick panel, recessed head,
    // curtains and cool grazing reflection in daylight, with no added lamps.
    float head = smoothstep(.20, .92, rear.y / halfPane.y);
    float kick = 1. - smoothstep(.26 - span.y, .31 + span.y, rear.y + halfPane.y);
    float grazing = 1. - clamp(dot(eye, facing) / max(range, .01), 0., 1.);
    vec3 paneDay = stone * (glazingTint * (1.06 + .26 * room.g) * floorTone
                      + vec3(.12,.165,.20) * (.32 + .78 * grazing + .32 * first));
    paneDay *= 1. - .29 * head;
    paneDay = mix(paneDay, stone * vec3(.305,.329,.33), first * kick * .76);
    vec3 metal = stone * mix(vec3(.65,.645,.61), vec3(.30,.33,.34), first);
    paneDay = mix(paneDay, metal, frame);
    float top = step(0., rear.y);
    float side = smoothstep(-span.x - span.y, span.x + span.y, edge.y - edge.x);
    vec3 inward = -sign(rear.x) * vec3(tangent.x, 0., tangent.y);
    vec3 jamb = mix(vec3(0., 1. - 2. * top, 0.), inward, side);
    float reveal = windowMask * (1. - back);
    vec3 innerStone = stone * mix(mix(1.03, .52, top), .74, side);
    float sill = gridCoverage((p.y + halfPane.y + .043) / floorHeight, .082 / floorHeight, footprint.y)
        * (1. - smoothstep(halfPane.x + .03, halfPane.x + .10 + span.x, abs(p.x)));
    float cut = gridCoverage((p.y + halfPane.y + .115) / floorHeight, .034 / floorHeight, footprint.y);
    vec3 surround = stone * (1. - .13 * first - .18 * foot - .21 * cut * opening.x + .16 * sill);
    vec3 finish = mix(surround, mix(innerStone, paneDay, back), windowMask);
    diffuseColor.rgb = mix(diffuseColor.rgb, finish, detail);
    float clear = windowMask * back * (1. - frame) * (1. - first * kick);
    roughnessFactor = mix(roughnessFactor, mix(.79, .285, clear), detail);
    normal = normalize(mix(normal, mat3(viewMatrix) * jamb, .72 * detail * reveal));
  }
}

// Continue the existing bays into the first storey. Detail lives on the
// original wall, with a recessed curb-side plinth and no projected signs.
if (cityUV.x < -16000. && cityNight < 1. && wall > .99 && localHeight < 7.7) {
  float close = (1.-smoothstep(23.,63.,length(cameraPosition-cityPosition))) * (1.-cityNight)
              * resolution * (1.-smoothstep(5.,7.7,localHeight));
  if (close>.001) {
    vec2 stepM = vec2(bay,floorHeight);
    vec2 span = max(footprint * stepM,vec2(.001));
    float h = cityPosition.y - cityBuilding.z;
    float s = dot(tangent,cityPosition.xz);
    float base = 1.-smoothstep(.31-span.y,.345+span.y,h);
    float raw = s+.78*mod(floor((h+.36)/.41),2.);
    float seam = max(sdBand(h+.36,.41,.014,span.y),sdBand(raw,1.56,.014,span.x));
    float block = sdNoise(floor(vec2(raw/1.56,(h+.36)/.41))) * (1.-smoothstep(.12,.38,span.y));
    float sill = sdBand(h-.331,10.,.049,span.y);
    float line = sdBand(h-.28,10.,.028,span.y);
    float apron = sdBand(h-floorHeight+.237,12.,.231,span.y);
    float shadow = sdBand(h-floorHeight+.386,12.,.052,span.y);
    float edge = sdBand(h-floorHeight+.137,12.,.036,span.y);
    float pier = sdBand(facadeUV.x*bay,bay,.302,span.x);
    float bevel = sdBand(facadeUV.x*bay-.14,bay,.032,span.x);
    float arris = sdBand(facadeUV.x*bay+.134,bay,.041,span.x);
    float ground = 1.-smoothstep(floorHeight-.08,floorHeight+.1,h);
    vec3 masonry = diffuseColor.rgb * (1. + .13*pier + .17*bevel - .17*arris);
    vec3 ashlar = stone * vec3(.63,.64,.60) * (1. + .21*block - .50*seam);
    masonry = mix(masonry,ashlar,base);
    masonry *= 1. + .26*sill - .34*line - .28*shadow + .26*edge;
    masonry = mix(masonry,stone*vec3(.54,.553,.533)*(1.-.31*sdBand(s,1.8,.014,span.x)),apron*.69);
    vec3 day = mix(masonry,diffuseColor.rgb,windowMask);
    // Louvered fanlights sit behind the original head and glazing. A small
    // light reveal on the upright frame makes its shadow legible at speed.
    vec3 eye = cameraPosition-cityPosition;
    vec2 slope = vec2(dot(eye.xz,tangent),eye.y)/max(.18*length(eye),dot(eye,facing));
    vec2 p = (posInBay-.5)*stepM - slope*(cityUV.y+.058*ground);
    vec2 edgeM = pane*stepM-abs(p);
    vec2 clear = smoothstep(.044-span,.108+span,edgeM);
    float inside = windowMask*clear.x*clear.y*ground;
    float fan = smoothstep(.50-span.y,.57+span.y,p.y) * mix(.24,.74,step(.16,cityUV.y));
    float grille = sdBand(p.y,.104,.026,span.y);
    float trim = sdBand(p.x-.034,5.,.024,span.x);
    float upright = sdBand(p.x+.033,5.,.034,span.x);
    float fine = sdBand(p.y-.50,4.,.024,span.y);
    float inner = 1.-smoothstep(.045-span.x,.07+span.x,abs(abs(p.x)-.59));
    float lower = 1.-smoothstep(.239-span.y,.30+span.y,p.y+pane.y*floorHeight);
    vec3 glazed = diffuseColor.rgb * (1.+(.19-.58*grille)*fan+.094*inner-.24*lower);
    glazed = mix(glazed,stone*vec3(.96,.98,1.),.67*max(trim,fine));
    glazed *= 1.-.38*upright;
    day = mix(day,glazed,inside);
    diffuseColor.rgb = mix(diffuseColor.rgb,day,close);
  }
}
`;

const paving = /* glsl */ `

{
  vec2 px = max(fwidth(sdPaving), vec2(.001));
  // The 9 cm return on Taiwan Road is hidden from above. Resolve the
  // worn upper arris and contact shadow in metres along its surveyed rim.
  vec2 yard = streetPos - vec2(-2241.8,1528.5);
  float lip = dot(yard,vec2(-.178282,-.9839794)) + 4.3;
  float blur = max(.001,fwidth(lip));
  if (sdPaving.y==0. && abs(lip)<.24 && streetNight<1.) {
    float run = dot(yard,vec2(.9839794,-.178282));
    float rimFade = smoothstep(0.,.08,min(run-7.163,14.731-run))
               * (1.-smoothstep(.026,.096,blur)) * (1.-streetNight);
    float top = smoothstep(-blur,blur,lip);
    float edge = top * (1.-smoothstep(.022-blur,.046+blur,lip));
    float toe = (1.-top) * smoothstep(-.165,-.031,lip);
    diffuseColor.rgb *= 1. + rimFade * (.85*edge - .52*toe);
  }
  if (abs(sdPaving.y)>5. && streetNight<1.) {
    float side = step(0.,sdPaving.y);
    float x = sdPaving.x;
    float y = abs(sdPaving.y);
    float t = smoothstep(7.,9.,y) * (1.-smoothstep(73.,75.,y));
    float weight = t * (1.-streetNight) * (1.-smoothstep(1.,3.,px.y)) * (1.-smoothstep(2.5,3.04,x));
    float kerb = 1. - smoothstep(.399-px.x,.42+px.x,x);
    float inset = y+.46*mod(floor((x-.41)/.52),2.) + .27*side;
    vec2 block = floor(vec2((x-.41)/.52,inset/.92));
    float grout = max(sdBand(x-.41,.52,.015,px.x), sdBand(inset,.92,.014,px.y));
    float cut = max(sdBand(y+.41*side,1.18,.026,px.y),sdBand(x-.215,4.,.022,px.x));
    float channel = 1.-smoothstep(.176-px.x,.217+px.x,x);
    float bevel = sdBand(x-.245,4.,.032,px.x);
    float edge = sdBand(x-.41,4.,.026,px.x);
    float ramp = smoothstep(2.17,2.60,x);
    float grain = sdNoise(block+vec2(9.*side,0.)) * (1.-smoothstep(.26,.97,px.y));
    vec3 paving = diffuseColor.rgb * vec3(1.04,1.067,1.087) * (1. + .24*grain - .46*grout - .19*ramp);
    vec3 granite = diffuseColor.rgb * vec3(1.40,1.435,1.46) * (1. + .23*bevel - .44*cut - .48*channel);
    vec3 apron = mix(paving,granite,kerb) * (1.-.32*edge);
    // Recessed slot drains within the existing outer shoulder.
    float dy = mod(y+side*6.8,13.6)-6.8;
    float grate = (1.-smoothstep(.094-px.x,.102+px.x,abs(x-.106)))
                 * (1.-smoothstep(.392-px.y,.414+px.y,abs(dy))) * (1.-smoothstep(.33,.80,px.y));
    float slots = sdBand(dy,.083,.039,px.y) * (1.-smoothstep(.042,.073+px.x,abs(x-.106)));
    apron = mix(apron,vec3(.036,.046,.052)*(1.-.76*slots),grate);
    diffuseColor.rgb = mix(diffuseColor.rgb,apron,weight);
    roughnessFactor = mix(roughnessFactor,.87-.14*kerb-.21*grate,weight);
  }
}
`;

const road = /* glsl */ `
// The two mapped links share a cumulative distance. Retain the shallow
// texture of the crossing instead of painting across Hankou Road.
{
  float sdWidth = max(fwidth(2.25*streetLightUV.y),.001);
  if (streetLightUV.x < -1999. && cityNight < 1.) {
    float along = -2000. - streetLightUV.x;
    float across = 2.25 * streetLightUV.y;
    float d = max(.005, max(footprint.x*.6, footprint.y*1.2));
    float t = smoothstep(6.,9.,along) * (1.-smoothstep(117.,127.,along));
    t *= smoothstep(3.5,6.6,abs(along-82.06735));
    float sdWeight = t * (1.-cityNight) * (1.-smoothstep(.8,3.2,d));
    float x = abs(across);
    float edge = smoothstep(1.66,2.19,x);
    float track = 1.-smoothstep(.094,.42,abs(x-.81));
    float coarse = sdNoise(floor(vec2(across/.64,along/1.55)));
    float grit = sdNoise(floor(vec2(across/.09,along/.24))) * (1.-smoothstep(.09,.29,d));
    float rebate = sdBand(x-2.042,8.,.032,sdWidth);
    float lip = smoothstep(2.038-sdWidth,2.08+sdWidth,x);
    vec3 asphalt = diffuseColor.rgb * (1.54 + .16*coarse + .24*grit - .21*track - .15*edge);
    asphalt *= (1.-.42*rebate);
    asphalt = mix(asphalt,vec3(.163,.165,.154) * (1.-.36*sdBand(along,1.24,.026,d)),lip);
    // Flush iron access cover. Diameter, seat and service spacing
    // are material estimates only. There is no raised collision.
    vec2 q = vec2(across+.42, mod(along-17.6+19.8,39.6)-19.8);
    float rad = length(q);
    float aa = max(.002,.58 * (abs(q.y)*d + abs(q.x)*sdWidth)/max(rad,.01));
    float cap = (1. - step(76.,along)) * (1.-smoothstep(.396-aa,.396+aa,rad)) * (1.-smoothstep(.32,.84,d));
    float ring = sdBand(rad-.334,2.,.023,2.*aa)+.63*sdBand(rad-.255,2.,.012,2.*aa);
    float tread = sdBand(q.x+q.y,.086,.016,d+sdWidth)*sdBand(q.x-q.y,.086,.048,d+sdWidth);
    float keyhole = (1.-smoothstep(.019,.040+aa,abs(abs(q.x)-.174))) * (1.-smoothstep(.038,.069+aa,abs(q.y)));
    vec3 casting = vec3(.032,.041,.046) * (1. + .54*tread + 1.42*ring - .66*keyhole);
    casting += vec3(.042,.043,.040) * smoothstep(.28-aa,.345+aa,rad);
    asphalt = mix(asphalt, casting, cap);
    diffuseColor.rgb = mix(diffuseColor.rgb, asphalt, sdWeight);
    roughnessFactor = mix(roughnessFactor,.86-.16*track-.24*cap,sdWeight);
    metalnessFactor = mix(metalnessFactor,.41,sdWeight*cap);
  }
}
`;

type Shader = Parameters<THREE.MeshStandardMaterial['onBeforeCompile']>[0];

// Retain the current lighting and room atlas. The apron already has
// longitudinal metres in UV.y, whereas the base plane uses [0,1].
function shandongFinish(shader: Shader, kind: 'wall'|'road'|'paving') {
  const varying = kind === 'paving' ? 'varying vec2 sdPaving;\n' : '';
  if (varying) shader.vertexShader = varying + shader.vertexShader.replace(
    '#include <begin_vertex>', '#include <begin_vertex>\nsdPaving=uv;');
  const code = kind === 'wall' ? wall : kind === 'road' ? road : paving;
  const anchor = '#include <emissivemap_fragment>';
  shader.fragmentShader = varying + joints + shader.fragmentShader.replace(anchor, anchor+'\n'+code);
}

// Use only the two low, unlit links of mapped way 490271618. Confirm all
// twelve exported corners before assigning cumulative metres in the unused
// U channel. Both -1000 and -2000 remain outside the lamp atlas.
function shandongMark(g: THREE.BufferGeometry, roads: readonly ShanghaiRoad[]) {
  const r = roads.find(q => q.id === 490271618 && q.width === 4.5 && !q.bridge);
  const p = g.getAttribute('position'), uv = g.getAttribute('uv');
  if (!r || r.points.length<3 || !p || !uv) return false;
  const vertices: { x:number; z:number; side:number; at:number; count:number }[] = [];
  let length = 0;
  for (let k=0; k<2; k++) {
    const [x,z] = r.points[k], [u,v] = r.points[k+1];
    const d = Math.hypot(u-x,v-z);
    if (Math.abs(d - (k===0 ? 82.06735 : 46.78632))>.02) return false;
    for (const side of [-1,1]) {
      const dx = side * (z-v) * 2.25/d, dz = side * (u-x) * 2.25/d;
      vertices.push({x:x+dx,z:z+dz,side,at:length,count:0},
        {x:u+dx,z:v+dz,side,at:length+d,count:0});
    }
    length += d;
  }
  const match: [number,number][] = [];
  for (let i=0; i<p.count; i++) {
    const x = p.getX(i);
    if (x < -1847 || x > -1823 || uv.getX(i) !== -1000 || Math.abs(p.getY(i)+.64)>.002) continue;
    const q = vertices.find(v => Math.abs(x-v.x)<.002 && Math.abs(p.getZ(i)-v.z)<.002 && v.side===uv.getY(i));
    if (q) { q.count++; match.push([i,q.at]); }
  }
  if (match.length!==12 || vertices.some(v=>v.count===0)) return false;
  for (const [i,at] of match) uv.setX(i,-2000-at);
  uv.needsUpdate = true;
  return true;
}

// Never modify a shared Shanghai material. In the original export the two
// low-rise swatches serve 59 batches. Only two have tagged frontage UVs.
function streetCopy(source: THREE.MeshStandardMaterial, kind: 'wall'|'road'|'paving') {
  const m = source.clone(), key = source.customProgramCacheKey();
  const compile = source.onBeforeCompile;
  m.userData = { ...source.userData };
  m.onBeforeCompile = (shader,renderer) => {
    compile.call(source,shader,renderer);
    shandongFinish(shader,kind);
  };
  m.customProgramCacheKey = () => key + '-shandong-' + kind;
  return m;
}

export function shandongWallFinish(mesh: THREE.Mesh) {
  const m = mesh.material;
  if (m instanceof THREE.MeshStandardMaterial && m.customProgramCacheKey() === 'shanghai-facade-false-false') {
    mesh.material = streetCopy(m,'wall');
  }
}

export function shandongRoadFinish(root: THREE.Object3D | undefined, roads: readonly ShanghaiRoad[]) {
  root?.traverse(o => {
    if (!(o instanceof THREE.Mesh)) return;
    const m = o.material;
    if (!(m instanceof THREE.MeshStandardMaterial) || !m.customProgramCacheKey().includes('-bund-street-false-true')) return;
    if (shandongMark(o.geometry,roads)) o.material = streetCopy(m,'road');
  });
}

export function addShandongApproach(root: THREE.Group, roads: readonly ShanghaiRoad[], base: THREE.MeshStandardMaterial,
  polygons: readonly Plan[]) {
  const geometry = shandongApproach(roads, polygons);
  if (!geometry) return;
  const pavement = new THREE.Mesh(geometry,streetCopy(base,'paving'));
  pavement.name = 'Shandong Road approach';
  // Local depth occludes the shell toe below the walking surface. The
  // city backing plane still has depth writes disabled.
  pavement.material.depthWrite = true;
  pavement.receiveShadow = true;
  // Share the canvas plan, not the city plane's program. The backing
  // plane draws first (-1), followed by this strip and then traffic.
  pavement.renderOrder = -.5;
  root.add(pavement);
}
