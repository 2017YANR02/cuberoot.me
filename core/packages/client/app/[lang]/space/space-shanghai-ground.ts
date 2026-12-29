import * as THREE from 'three';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { Plan } from './space-shanghai-block';

// The original plane sits at (-2000,-1,6000), facing up after a -90° X
// rotation. Keep the outer corners, UV convention, shadows and draw order
// when cutting through it for a below-grade courtyard.
export function cityGround(holes: Plan[]) {
  if(!holes.length)return new THREE.PlaneGeometry(200000,200000);
  const edge=100000;
  const shape=new THREE.Shape([
    new THREE.Vector2(-edge,edge),new THREE.Vector2(edge,edge),
    new THREE.Vector2(edge,-edge),new THREE.Vector2(-edge,-edge),
  ]);
  for(const plan of holes) {
    shape.holes.push(new THREE.Path(plan.map(([x,z])=>new THREE.Vector2(x+2000,6000-z))));
  }
  const g=new THREE.ShapeGeometry(shape);
  const pos=g.getAttribute('position'),uv=g.getAttribute('uv');
  for(let i=0;i<pos.count;i++)uv.setXY(i,.5+pos.getX(i)/200000,.5+pos.getY(i)/200000);
  return g;
}

// The city backing is one plane, including every gap between mapped lots.
// Project contact shade and spill from streets onto that plane only. OSM
// footprints stay fixed as each streamed high-detail mesh comes and goes.
export function streetSurface(
  material: THREE.MeshStandardMaterial,
  { polygons, roads }: { polygons: ShanghaiPolygon[]; roads: ShanghaiRoad[] },
  night: { value: number },
  narrow: boolean,
) {
  const map = document.createElement('canvas');
  const cell = narrow ? 12 : 8;
  map.width = 12288 / cell;
  map.height = 15360 / cell;
  const ctx = map.getContext('2d');
  if (!ctx) return;
  // Red is building coverage, green is verge light and blue is green space.
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, map.width, map.height);
  ctx.setTransform(1 / cell, 0, 0, 1 / cell, 7168 / cell, 2304 / cell);
  function path(points: [number, number][]) {
    ctx!.moveTo(points[0][0], points[0][1]);
    for (let i=1; i<points.length; i++) ctx!.lineTo(points[i][0], points[i][1]);
  }
  for (const parcel of polygons) {
    if (parcel.kind==='water' || (parcel.minHeight ?? 0)>2 || parcel.points.length<3) continue;
    ctx.beginPath();
    path(parcel.points);
    for (const hole of parcel.holes ?? []) if (hole.length) path(hole);
    ctx.fillStyle = parcel.kind==='building' ? '#f00' : '#00f';
    ctx.fill('evenodd');
  }
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = '#00a000';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const road of roads) {
    if (road.bridge || road.width<3 || road.points.length<2) continue;
    ctx.beginPath();
    path(road.points);
    ctx.lineWidth = road.width+6;
    ctx.stroke();
  }
  const plan = new THREE.CanvasTexture(map);
  plan.name = 'Shanghai street edge and contact';
  plan.flipY = false;
  material.onBeforeCompile = shader => {
    shader.uniforms.streetPlan = { value: plan };
    shader.uniforms.streetNight = night;
    // The four area sources belong to the separate room, never the city
    // pavement. Keep the sun, its shadows and vehicle headlamps, without
    // expanding the four indoor LTC integrals over the entire street map.
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>',
      THREE.ShaderChunk.lights_fragment_begin.replaceAll('NUM_RECT_AREA_LIGHTS', '0'));
    shader.vertexShader = 'varying vec2 streetPos;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nstreetPos=(modelMatrix*vec4(position,1.)).xz;');
    shader.fragmentShader = `
      varying vec2 streetPos;
      uniform sampler2D streetPlan;
      uniform float streetNight;
      float slabTone(vec2 p) {
        vec3 q=fract(vec3(p.xyx)*.1031);
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z)-.5;
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 planUV=(streetPos+vec2(7168.,2304.))/vec2(12288.,15360.);
      vec2 rim=min(planUV,1.-planUV);
      float extent=smoothstep(0.,.008,min(rim.x,rim.y));
      vec3 site=texture2D(streetPlan,planUV).rgb*extent;
      vec3 radius=textureLod(streetPlan,planUV,1.42).rgb*extent;
      vec2 tile=streetPos/vec2(1.2,.6);
      vec2 aa=max(fwidth(tile),vec2(.001));
      tile.x+=.5*mod(floor(tile.y),2.);
      vec2 d=abs(fract(tile)-.5);
      vec2 joint=smoothstep(.493-aa,.493+aa,d);
      float fade=1.-smoothstep(.15,.8,max(aa.x,aa.y));
      float textureTone=fade*(.13*slabTone(floor(tile))-.25*max(joint.x,joint.y));
      vec2 blocks=streetPos/38.;
      vec2 t=smoothstep(0.,1.,fract(blocks)), block=floor(blocks);
      float grain=mix(mix(slabTone(block),slabTone(block+vec2(1,0)),t.x),
                      mix(slabTone(block+vec2(0,1)),slabTone(block+1.),t.x),t.y);
      float shade=1.-.57*site.r-.3*radius.r;
      vec3 paving=mix(vec3(.84,.862,.895),vec3(.72,.78,.7),radius.b);
      diffuseColor.rgb*=paving*shade*(1.+textureTone+.18*grain+.072*site.g);
    `).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance+=streetNight*vec3(.039,.023,.011)*(.7*site.g+.46*radius.g)*shade;
    `);
  };
  material.customProgramCacheKey = ()=>'shanghai-street-surface-v2';
  material.needsUpdate = true;
  return plan;
}
