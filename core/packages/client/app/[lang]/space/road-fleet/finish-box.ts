import * as THREE from 'three';
import { aggregate } from './track-surface';
import { blue, ink, steel, Structure, white } from './track-structures';

// The box dimensions describe clear asphalt. Every painted edge extends
// outwards. Integrate the coverage in metres as in the timing straight,
// so even the thin transverse marks fade smoothly at a low eye height.
const bands = /* glsl */ `
uniform vec2 bay;
float band(float d, float width, float pixel) {
  return clamp(.5 + (.5*width-abs(d))/pixel, 0., min(1.,width/pixel));
}
`;
const paint = /* glsl */ `
vec2 p = vMapUv;
vec2 px = max(fwidth(p), vec2(.001));
float edge = abs(p.x)-bay.x;
float approach = p.y-bay.y;
float sides = band(edge-.09,.18,px.x)*band(p.y,bay.y*2.,px.y);
// Five broken entry strokes and a solid amber limit at the far end.
float pitch = bay.x*.4;
float dash = band(mod(p.x+.5*pitch,pitch)-.5*pitch,.61*pitch,px.x);
dash = mix(dash,.61,smoothstep(.28,.68,px.x/pitch));
float entry = dash*band(p.x,bay.x*2.,px.x)*band(approach-.09,.18,px.y);
float limit = band(p.x,bay.x*2.+.36,px.x)*band(p.y+bay.y+.19,.38,px.y);
float corners = band(edge-.31,.12,px.x)*band(p.y+bay.y-.55,1.1,px.y);
// A pair of inward arrows marks the centre. The three, two and one
// shoulder stripes count down the last 30, 20 and 10 m before entry.
float arrow = band(p.y,.94,px.y)*band(edge-.32-.59*abs(p.y),.19,px.x+.59*px.y);
float shoulder = band(abs(p.x)-max(4.9,bay.x+1.24),1.4,px.x);
float bars = band(approach-30.,.4,px.y)+band(approach-29.,.4,px.y)
           + band(approach-28.,.4,px.y)+band(approach-20.,.4,px.y)
           + band(approach-19.,.4,px.y)+band(approach-10.,.4,px.y);
float yellow = limit+corners+arrow+shoulder*bars;
float coverage = sides+entry+yellow;
float grit = texture2D(map, p*.19).r-.5;
float fleck = texture2D(map, p*.032).r-.5;
float pigment = .92+.1*grit+.06*fleck-.21*smoothstep(.2,.5,-grit-.47*fleck);
diffuseColor.rgb = mix(vec3(.76,.763,.742),vec3(.98,.54,.023),yellow/max(.001,coverage));
diffuseColor.a = clamp(coverage,0.,1.)*pigment;
`;

function markings(width: number, length: number) {
  const material = new THREE.MeshStandardMaterial({
    // Reject unpainted asphalt before evaluating the lighting and shadows.
    map: aggregate(), roughness: .74, transparent: true, alphaTest: .001, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -.15, polygonOffsetUnits: -2,
  });
  material.onBeforeCompile = shader => {
    shader.uniforms.bay = { value: new THREE.Vector2(width/2,length/2) };
    shader.fragmentShader = bands + shader.fragmentShader.replace('#include <map_fragment>',paint);
  };
  material.customProgramCacheKey = () => 'speedway-stop-box';
  const g = new THREE.PlaneGeometry(Math.max(14,width+6),length+36);
  g.rotateX(-Math.PI/2).translate(0,0,15);
  const pos = g.attributes.position;
  for (let i=0;i<pos.count;i++) {
    pos.setY(i,0);
    g.attributes.uv.setXY(i,pos.getX(i),pos.getZ(i));
  }
  const mesh = new THREE.Mesh(g,material);
  mesh.name = 'Stopping bay and braking references';
  mesh.renderOrder = -1;
  mesh.receiveShadow = true;
  return mesh;
}

// Front-view car between two white bay edges, stopped on a yellow line.
function signMap() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d');
  if (!c) return null;
  const field = new THREE.Color(blue).getStyle();
  c.fillStyle = field;
  c.fillRect(0,0,256,256);
  c.fillStyle = c.strokeStyle = new THREE.Color(white).getStyle();
  c.lineWidth = 6;
  c.strokeRect(8,8,240,240);
  for (const x of [33,213]) c.fillRect(x,97,10,96);
  for (const x of [70,164]) c.fillRect(x,143,22,35);
  c.beginPath();
  c.moveTo(62,157);
  c.lineTo(62,111);
  c.lineTo(75,102);
  c.lineTo(91,60);
  c.lineTo(165,60);
  c.lineTo(181,102);
  c.lineTo(194,111);
  c.lineTo(194,157);
  c.fill();
  c.fillStyle = field;
  c.beginPath();
  c.moveTo(90,102);
  c.lineTo(101,73);
  c.lineTo(155,73);
  c.lineTo(166,102);
  c.fill();
  for (const x of [85,171]) {
    c.beginPath();
    c.arc(x,130,10,0,Math.PI*2);
    c.fill();
  }
  c.fillStyle = '#ffbf2b';
  c.fillRect(33,199,190,15);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

/** Metres, centred on x=0. The driver enters from +Z, facing -Z. */
export function finishBox(centerZ: number, width: number, length: number): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Precision stop';
  root.position.z = centerZ;
  const posts = new Structure();
  const faces = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.12,2.12),
    new THREE.MeshBasicMaterial({map:signMap(),polygonOffset:true,polygonOffsetFactor:-1,
      polygonOffsetUnits:-2}),2);
  faces.name = 'Stopping bay pictograms';
  // All solid parts sit beyond the safety walls, never in the runoff.
  const y=3.04, z=-length/2, height=y+.72;
  for (const side of [-1,1]) {
    const x=side*18.14;
    posts.box(x,.22,z-.19,.67,.49,.62,ink);
    posts.box(x,height/2,z-.19,.18,height,.18,steel);
    for (const dy of [-.64,.64]) posts.box(x,y+dy,z-.11,1.86,.11,.097,steel);
    posts.box(x,y,z,2.2,2.2,.14,ink);
    faces.setMatrixAt(side<0 ? 0 : 1,new THREE.Matrix4().makeTranslation(x,y,z+.08));
  }
  root.add(markings(width,length),posts.mesh('Stopping bay signs'),faces);
  return root;
}
