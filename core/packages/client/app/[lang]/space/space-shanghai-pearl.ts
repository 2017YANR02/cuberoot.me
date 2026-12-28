import * as THREE from 'three';
import { CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

const TAU = Math.PI * 2;
const radial = (angle: number, r: number, y: number): Vec3 => [Math.cos(angle) * r, y, Math.sin(angle) * r];
const up = new THREE.Vector3(0, 1, 0);

// The flight-marked tip, service platforms, five link spheres and mast share
// the original metal finishes. Only the metal above the upper globe receives
// a continuous wash. Keep the antenna's red/white paint visible by daylight.
export function pearlMastLight(m: THREE.Material) {
  if (!/^Pearl (aluminium trim|brushed steel|aviation red|soffit and reveals)$/.test(m.name)) return;
  const compile=m.onBeforeCompile;
  m.userData.spaceShaderKey = 'shanghai-illumination-uniform-v1';
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    shader.vertexShader='varying vec3 pearlMastP, pearlMastN;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npearlMastP=position;pearlMastN=normal;');
    shader.fragmentShader='varying vec3 pearlMastP, pearlMastN;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float y=pearlMastP.y;
      vec3 outward=normalize(pearlMastN);
      float directed=max(0.,dot(outward.xz,pearlMastP.xz/max(.02,length(pearlMastP.xz))));
      float side=.12+.88*directed;
      float foot=exp(-abs(y-297.)*.061)+exp(-abs(y-356.)*.053);
      float shaft=step(292.,y)*(1.-smoothstep(396.,438.,y));
      float module=mod(y-124.,22.45);
      float pods=smoothstep(125.,129.,y)*(1.-smoothstep(228.,234.,y))*step(4.2,module)*step(module,18.25);
      vec3 violet=mix(vec3(.52,.18,1.),vec3(.17,.32,1.),smoothstep(318.,375.,y));
      vec3 lift=violet*shaft*(.32+.64*foot);
      lift+=pods*mix(vec3(.31,.07,.26),vec3(.17,.15,.47),smoothstep(8.,17.,module));
      lift+=step(406.,y)*vec3(.89,.14,.19)*(.38+max(diffuseColor.g,diffuseColor.b));
      totalEmissiveRadiance+=cityNight*side*lift;`);
  };
  m.customProgramCacheKey=()=> 'oriental-pearl-mast-lights-v1';
}

// Repeated triangular panes on the two rose-glass belts. Filter the three
// families of joints separately so grazing angles don't erase the entire grid.
export function pearlGlazing(m: THREE.Material) {
  const compile = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.vertexShader = 'varying vec2 pearlUV; varying vec3 pearlViewNormal;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npearlUV=uv; pearlViewNormal=normalize(normalMatrix*normal);');
    shader.fragmentShader = `varying vec2 pearlUV; varying vec3 pearlViewNormal;
      vec3 pearlJoints(vec3 p, float halfWidth) {
        vec3 footprint=max(fwidth(p),vec3(.0001)), d=abs(fract(p+.5)-.5);
        vec3 coverage=clamp((halfWidth+.5*footprint-d)/footprint,0.,1.);
        coverage=min(coverage,2.*halfWidth/footprint);
        return mix(coverage,vec3(2.*halfWidth),smoothstep(vec3(.28),vec3(.8),footprint));
      }
    ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 cell=pearlUV*vec2(36.,12.);
      vec3 axes=vec3(cell.x+.5*cell.y,cell.x-.5*cell.y,cell.y);
      vec3 joints=max(pearlJoints(axes,.016),.52*pearlJoints(2.*axes,.012));
      float frame=max(joints.x,max(joints.y,joints.z));
      float pane=fract(sin(dot(mod(floor(axes.xy),36.),vec2(12.9898,78.233)))*43758.5453);
      float detail=1.-smoothstep(.18,.75,max(fwidth(cell.x),fwidth(cell.y)));
      diffuseColor.rgb*=1.+(pane-.5)*.52*detail;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.68,.61),frame);
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec3 emitters=pearlJoints(vec3(cell*vec2(4.,3.),0.),.095);
      float facing=pow(abs(normalize(pearlViewNormal).z),.65);
      vec3 led=mix(vec3(.15,.29,1.),vec3(.49,.155,.94),smoothstep(.34,.54,pearlUV.y));
      led=mix(led,vec3(1.,.055,.375),smoothstep(.53,.71,pearlUV.y));
      float lattice=max(joints.x,joints.y);
      float lamps=emitters.x*emitters.y;
      // Distant views integrate many diodes per pixel. Retain the broader
      // halo on the glass as well as the pinpoints visible from the deck.
      vec3 halo=led*(.21+lamps*12.6+.27*lattice);
      totalEmissiveRadiance+=cityNight*halo*(.23+1.52*facing);
    `);
  };
  m.customProgramCacheKey = () => 'oriental-pearl-panels-v1';
  return m;
}

// Local metres are preserved on export. Lighting is a low-cost approximation
// of the lanterns and grazing uplights, not a second set of scene lights.
export function pearlCladding(m: THREE.Material, finish: 'core' | 'panel' | 'window') {
  const compile = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    const varying = 'varying vec3 pearlP, pearlN; varying vec2 pearlST;\n';
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npearlP=position; pearlN=normal; pearlST=uv;');
    shader.fragmentShader = varying + `
      float pearlLine(float t,float h) {
        float dx=max(fwidth(t),.0001), d=abs(fract(t+.5)-.5);
        return (1.-smoothstep(.24,.75,dx))*min(clamp(.5+(h-d)/dx,0.,1.),2.*h/dx);
      }
      float pearlHash(vec2 p) {
        vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
    ` + shader.fragmentShader;
    const common = `
      vec3 nPearl=normalize(pearlN);
      float elevation=pearlP.y, radius=length(pearlP.xz);
      float radialLight=clamp(dot(nPearl.xz,pearlP.xz/max(radius,.1)),0.,1.);
      vec3 pearlLight=vec3(0.);
    `;
    const finishCode = {
      core: `
        vec2 form=pearlST/vec2(2.8,2.2);
        float line=pearlLine(form.y,.009);
        float castTone=pearlHash(floor(form));
        float visible=1.-smoothstep(.12,.62,max(fwidth(form.x),fwidth(form.y)));
        float joints=.26*line+.09*pearlLine(form.x,.006);
        float occlusion=mix(.52,1.,smoothstep(5.5,12.,radius));
        float wash=exp(-max(elevation-12.,0.)*.04)+.55*exp(-abs(elevation-115.)*.027)
                  +.45*exp(-abs(elevation-247.)*.04);
        float direction=.16+.84*pow(radialLight,1.65);
        diffuseColor.rgb*=occlusion*(1.-joints+(castTone-.5)*.085*visible);
        float base=smoothstep(61.,110.,elevation);
        float high=smoothstep(155.,247.,elevation);
        vec3 tint=mix(vec3(1.,.66,.37),vec3(.79,.245,.77),base);
        tint=mix(tint,vec3(.36,.31,1.),high);
        float tier=exp(-abs(mod(elevation-124.+11.225,22.45)-11.225)*.275)*base;
        pearlLight=direction*mix(diffuseColor.rgb,vec3(1.),.45)*tint*(.36+.88*wash+.246*tier);
      `,
      panel: `
        float grid=max(pearlLine(pearlST.x*108.,.009),pearlLine(pearlST.y*24.,.009));
        float rim=pow(1.-abs(nPearl.y),2.);
        diffuseColor.rgb*=1.-grid*.35;
        float upper=step(170.,elevation);
        float center=mix(93.,mix(272.5,350.,step(320.,elevation)),upper);
        vec3 paint=mix(vec3(.22,.26,.96),vec3(1.,.118,.443),smoothstep(-16.,16.,elevation-center));
        vec3 luminaire=mix(vec3(1.,.73,.46),paint,smoothstep(43.,62.,elevation));
        pearlLight=luminaire*(.137+.51*rim+.094*grid)*(.36+.64*radialLight);
      `,
      window: `
        float bay=pearlST.x*72.;
        float panel=pearlHash(vec2(floor(bay),floor((elevation+1.)/4.)));
        float sill=pearlLine(pearlST.y,.055);
        float glow=mix(.22,1.,smoothstep(.45,1.,pearlST.y));
        float resolved=1.-smoothstep(.2,1.,fwidth(bay));
        float room=mix(.5,panel,resolved);
        diffuseColor.rgb*=.85+.28*room;
        pearlLight=mix(vec3(.068,.17,.28),vec3(.65,.39,.19),smoothstep(.47,.83,room))
                   *(.28+.82*room)*glow*(1.-sill*.8);
      `,
    }[finish];
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n' + common + finishCode);
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=cityNight*pearlLight;');
  };
  m.customProgramCacheKey = () => 'oriental-pearl-' + finish + '-v1';
  return m;
}

// Y-up metres at the existing city anchor. Tube directions follow the local
// OSM footprints. Profile heights and joints are estimates, see the author log.
export function createOrientalPearl(material: MaterialFactory) {
  const g = new CityGeometry();
  g.group.name = 'Oriental Pearl';
  g.group.position.set(-365, -.65, 1280);
  const finish = (name: string, color: number, metal: number, rough: number, light: number) => {
    const m = material(color, metal, rough, light); m.name = 'Pearl ' + name;
    pearlMastLight(m);
    return m;
  };
  const concrete = finish('champagne concrete', 0xd3c6ad, .06, .74, .12);
  const core = pearlCladding(finish('cast tubes', 0xd5c5ad, .04, .74, .001), 'core');
  const silver = finish('aluminium trim', 0xc8cdd0, .51, .38, .055);
  const panel = pearlCladding(finish('aluminium panels', 0xc8cdd0, .36, .39, .001), 'panel');
  const nickel = finish('brushed steel', 0x8b959b, .68, .34, .055);
  const recess = finish('soffit and reveals', 0x38444d, .36, .42, .035);
  const glass = pearlCladding(finish('observation windows', 0x66899b, .43, .21, .001), 'window');
  const rose = pearlGlazing(finish('rose diagrid', 0xd1698b, .37, .24, .012));
  const link = finish('bridge glass', 0x9c4769, .36, .24, .45);
  const white = finish('edge light', 0xffe4b9, .32, .34, 2.4);
  const ice = finish('blue white lamps', 0x96ceff, .23, .3, 2);
  const red = finish('aviation red', 0xc83d37, .18, .53, .34);
  const beacon = finish('obstruction lights', 0xff3721, .1, .4, 5);
  const tube = (a: Vec3, b: Vec3, radius: number, m: THREE.Material, segments = 12) => {
    const axis = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    const geo = new THREE.CylinderGeometry(radius, radius, axis.length(), segments);
    if (m === core) {
      const uv = geo.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i)*TAU*radius, uv.getY(i)*axis.length());
    }
    g.add(geo, m,
      new THREE.Vector3(...a).addScaledVector(axis, .5).toArray(), new THREE.Quaternion().setFromUnitVectors(up, axis.normalize()));
  };
  const drum = (y0: number, y1: number, r0: number, r1: number, m: THREE.Material, sides = 72) =>
    g.add(new THREE.CylinderGeometry(r1, r0, y1-y0, sides, 1, true), m, [0, (y0+y1)/2, 0]);
  const ring = (y: number, r: number, h: number, m: THREE.Material, depth = .28, sides = 72, gap?: [number, number]) => {
    const section = [[r-depth,-h/2],[r,-h/2],[r,h/2],[r-depth,h/2],[r-depth,-h/2]];
    const lathe = new THREE.LatheGeometry(section.map(([x,v]) => new THREE.Vector2(x,v)), sides);
    if (gap) {
      const indices = lathe.getIndex()!.array;
      const stride = (section.length - 1) * 6;
      lathe.setIndex([...indices.slice(0, gap[0] * stride), ...indices.slice(gap[1] * stride)]);
    }
    const geo = lathe.toNonIndexed();
    lathe.dispose();
    geo.computeVertexNormals(); g.add(geo, m, [0,y,0]);
  };
  const rails = (y0: number, y1: number, r0: number, r1: number, count: number, size: number, m: THREE.Material) => {
    for (let i=0; i<count; i++) {
      const a = TAU*i/count;
      g.beam(radial(a,r0,y0), radial(a,r1,y1), size, m);
    }
  };
  function shell(y: number, r: number, bottom: number, top: number, m: THREE.Material, rows: number, openRows = 0) {
    const profile = Array.from({ length: rows+1 }, (_, i) => {
      const h = bottom + (top-bottom)*i/rows;
      return new THREE.Vector2(Math.sqrt(Math.max(0,r*r-h*h)), h);
    });
    const geo = new THREE.LatheGeometry(profile,72);
    // Keep the original normal and UV field above the restaurant windows.
    if (openRows) geo.setIndex(Array.from(geo.getIndex()!.array).filter((_, i) => i % (rows * 6) >= openRows * 6));
    // Vertical UV remains continuous through the recessed decks.
    const uv = geo.getAttribute('uv');
    for (let i=0;i<uv.count;i++) uv.setY(i, .5+geo.getAttribute('position').getY(i)/(2*r));
    g.add(geo, m, [0,y,0]);
  }

  // The sloping struts occupy the gaps between the three vertical cores.
  // Each is supported by a smaller inward fork through a silver ball joint.
  const start = -.145;
  for (let i=0; i<3; i++) {
    const a = start+i*TAU/3, b = a+Math.PI;
    tube(radial(a,9.1,0),radial(a,9.1,286),4.5,core,32);
    const foot = radial(b,58.275,2), shoulder = radial(b,1.4,93);
    tube(foot, shoulder,3.5,core,28);
    const joint = radial(b,36.4,37);
    tube(radial(b,9,5),joint,2.05,core,20);
    g.add(new THREE.SphereGeometry(6,32,18),panel,joint);
    for (let j=0; j<8; j++) {
      const offset = new THREE.Vector3(...radial(j*TAU/8,4.15,4.12));
      const lamp = new THREE.Vector3(...joint).add(offset);
      tube(lamp.toArray(),lamp.clone().addScaledVector(offset,.085).toArray(),.2,nickel,8);
      g.add(new THREE.SphereGeometry(.17,8,5),white,lamp.addScaledVector(offset,.105).toArray());
    }
    const [x,,z] = foot;
    g.add(new THREE.CylinderGeometry(5.8,7.4,3.8,28),nickel,[x,1.9,z]);
    for (const side of [-1,1]) {
      const seam = (h: number) => new THREE.Vector3(...radial(a,9.1,h))
        .add(new THREE.Vector3(...radial(a+side*.56,4.5,0))).toArray();
      g.beam(seam(110),seam(257),.135,ice);
    }
    for (const h of [124,146.45,168.9,191.35,213.8,236.25,254]) {
      const toward = a+TAU/6;
      const end = (u: number, v: number, height: number): Vec3 =>
        [Math.cos(toward)*v-Math.sin(toward)*u,height,Math.sin(toward)*v+Math.cos(toward)*u];
      const wall = [[-6.1,8.7],[-5,9.3],[-3.7,7.85],[0,8.4],[3.7,7.85],[5,9.3],[6.1,8.7]];
      const plan = [...wall,[6.1,3.8],[-6.1,3.8]].map(([u,v]): [number,number] => {
        const [x,,z]=end(u,v,0);
        return [x,z];
      });
      for (const [offset,thickness,mat] of [[-1.95,1.12,concrete],[-.83,1.66,link],[.83,1.12,concrete]] as const)
        g.extrude({points:plan},h+offset,thickness,mat);
      for (let k=1;k<wall.length;k++) {
        const [u,v]=wall[k-1], [w,t]=wall[k];
        for (const [offset,mat] of [[-.83,nickel],[.83,white],[2.62,silver]] as const)
          g.beam(end(u,v,h+offset),end(w,t,h+offset),.09,mat);
        g.beam(end(u,v,h+1.95),end(u,v,h+2.62),.075,silver);
      }
    }
  }
  for (let i=0;i<5;i++) {
    const globe = new THREE.SphereGeometry(7.35,24,16);
    if (i===4) {
      // In the last globe, three windows replace the middle four rows.
      // The first polar strip is a 24-triangle fan. Each full row after
      // it has two triangles per bay. Keep the caps and hidden core bays.
      const startTri = 24 + 5*48, endTri = startTri + 4*48;
      globe.setIndex(Array.from(globe.getIndex()!.array).filter((_,j)=>{
        const tri = Math.floor(j/3);
        if (tri<startTri || tri>=endTri) return true;
        return (Math.floor((tri-startTri)/2)+2)%8>=5;
      }));
    }
    g.add(globe,nickel,[0,135.225+i*22.45,0]);
  }
  // Interrupt the opaque centre inside the hotel. The three load-bearing
  // shafts, the other four spheres and all transfer bridges stay in place.
  tube([0,65,0],[0,219,0],3.3,recess,20);
  tube([0,231,0],[0,257,0],3.3,recess,20);

  // Lower globe. The 90 m gallery is inset between two bands of triangular glass.
  shell(93,25,-24.98,-8,panel,14);
  shell(93,25,-8,-3,rose,3);
  shell(93,25,.65,10,rose,5);
  shell(93,25,10,24.98,panel,12);
  // The lower gallery has translucent screens and entrances in pearlLower.
  ring(90,24.88,.32,nickel,2.85);
  ring(93.65,25.1,.38,nickel,3);
  rails(90,93.65,24.45,24.45,72,.105,silver);
  ring(91.08,24.56,.095,white);
  for (let i=0;i<36;i++) {
    const a=i*TAU/36;
    tube(radial(a,20.9,80.95),radial(a,21.77,80.45),.68,nickel);
    tube(radial(a,21.75,80.46),radial(a,21.83,80.41),.55,recess);
  }
  ring(85,23.76,.24,silver);
  ring(103,23.03,.22,silver);
  for (let i=0; i<36; i++) {
    const a=i*TAU/36, b=a+TAU/72;
    tube(radial(a,19.76,107.37),radial(a,20.55,108),.46,nickel,10);
    tube(radial(b,20.33,107.65),radial(b,20.43,107.73),.23,ice,8);
    g.beam(radial(b,20.15,107.3),radial(b,20.33,107.65),.12,nickel);
  }

  // Upper globe, the 259 m glass walk, main observation floor and restaurant.
  shell(272.5,22.5,-22.48,-13.7,panel,9);
  // The glass walk and observation windows sit between retained exterior rails.
  ring(259,20.45,.65,nickel,.4);
  rails(259.2,262.92,20.2,21.22,72,.14,silver);
  ring(259.35,20.54,.12,ice);
  ring(262.95,21.43,.58,silver,1.6);
  rails(263.1,266.86,20.79,22,72,.145,nickel);
  ring(266.8,22.35,.36,silver,.86);
  ring(266.87,22.4,.105,white);
  shell(272.5,22.5,-5.7,15,rose,9,2);
  shell(272.5,22.5,15,22.48,panel,8);
  ring(287.5,16.85,.26,silver);
  ring(288.1,16.32,.12,ice);

  // pearlCapsuleMast connects the upper sphere to this retained antenna foot.
  drum(356,406,2.12,1.14,nickel,20);
  rails(356,406,2.13,1.15,8,.15,silver);
  for (const y of [364,380,397,406]) ring(y,y<390?3.45:2.7,.68,nickel,2,24);
  ring(406.38,2.7,.12,beacon,1.8,24);
  for (let i=0; i<10; i++) drum(406+i*6.1,406+(i+1)*6.1,1.14-.09*i,1.05-.09*i,i%2?red:silver,16);
  tube([0,467,0],[0,468,0],.24,beacon);

  // The visitor pavilion sits within the circular footpath. The three
  // entrances follow the approach paths, between the large inclined struts.
  const stone = finish('grey granite', 0x918f86, .04, .77, .028);
  const foliage = finish('hedges', 0x345237, .02, .88, .025);
  const post = (azimuth: number, distance: number, y: number, w: number, h: number, depth: number, m: THREE.Material) => {
    g.add(new THREE.BoxGeometry(depth,h,w).rotateY(-azimuth), m, radial(azimuth,distance,y));
  };
  // The three lower portals and the stair landing share the original 5° bays.
  // Cylinder and lathe bays count from +Z, while the rails count from +X.
  const lobby = new THREE.CylinderGeometry(24.4,24.4,6.85,72,1,true).toNonIndexed();
  const { position, uv } = lobby.attributes;
  for (let i = 0; i < position.count; i++) {
    const bay = Math.floor(i / 6);
    const sill = bay >= 22 && bay < 25 ? 6.12 : bay % 24 >= 18 && bay % 24 < 21 ? 3.5 : 0;
    if (sill && position.getY(i) < 0) {
      position.setY(i, sill - 6.85 / 2);
      uv.setY(i, sill / 6.85);
    }
  }
  g.add(lobby, glass, [0,6.85/2,0]);
  const landing = new THREE.CylinderGeometry(24.4,24.4,3.17,3,1,true,22*TAU/72,3*TAU/72);
  const st = landing.attributes.uv;
  for (let i = 0; i < st.count; i++) st.setXY(i, (22 + 3 * st.getX(i)) / 72, st.getY(i) * 3.17 / 6.85);
  g.add(landing, glass, [0,3.17/2,0]);
  for (let i = 0; i < 72; i++) {
    const a = TAU * i / 72;
    const stair = i === 66 || i === 67;
    const sill = stair ? 6.12 : i % 24 >= 22 ? 3.5 : 0;
    g.beam(radial(a,24.5,sill),radial(a,24.5,6.85),.17,nickel);
    if (stair) g.beam(radial(a,24.5,0),radial(a,24.5,3.17),.17,nickel);
  }
  ring(3.65,24.74,.34,silver,.5,72,[22,25]);
  ring(6.9,25.1,.35,stone,1.4);
  ring(.055,33.2,.11,stone,10.2);
  ring(.114,32.85,.016,nickel,.16);
  ring(.114,30.65,.016,nickel,.1);
  // Glazed lift in the central void beneath the lower sphere.
  drum(9,68.4,2.45,2.45,recess,24);
  rails(9,68.4,2.52,2.52,8,.18,nickel);
  for (let i = 0; i < 12; i++) ring(13+i*4.65,2.68,.2,nickel,.38,24);
  // Clear-span eave. Open triangles below a sloped glass roof, clear of
  // both the terraced planting and the raised pedestrian entrances.
  drum(10.18,13.15,30.8,25.2,glass);
  rails(10.18,13.15,30.91,25.32,72,.18,silver);
  ring(10.2,31.13,.52,silver,.86);
  ring(10,31.18,.085,white);
  ring(13.23,25.63,.44,silver,1.1);
  drum(13.4,14.35,25.34,14.2,nickel);
  ring(14.36,14.5,.22,silver,14.49);
  ring(8.15,28.6,.22,silver,.31);
  ring(10.12,24.91,.34,nickel,.82);
  drum(6.87,10.24,21.3,21.3,recess);
  ring(10.26,24.53,.23,recess,3.38);
  for (let i = 0; i < 72; i++) {
    const a = start+(i+.5)*TAU/72, b = a+TAU/144;
    const node = radial(b,28.45,8.15);
    g.beam(node,radial(a,30.79,10.17),.145,silver);
    g.beam(node,radial(a+TAU/72,30.79,10.17),.145,silver);
    g.beam(node,radial(a,24.75,10.14),.135,nickel);
    if (i%4 === 1) {
      tube(radial(b,28.45,.11),node,.255,silver,10);
      g.beam(radial(b,28.45,7.1),radial(b,30.74,10.18),.15,silver);
      post(b,28.45,7.87,.42,.14,.45,white);
    }
  }
  for (let i=0;i<3;i++) {
    const a = start+i*TAU/3;
    // Stone flights flank the central entrance, leaving the path clear.
    for (const side of [-1,1]) {
      const axis = a+side*.34;
      for (let j=0;j<18;j++) {
        const top=.11+.17*(j+1);
        post(axis,32.05-.37*j,top/2,4.8,top,.37,stone);
        if (j%3 === 2) post(axis,32.245-.37*j,top-.073,4.55,.036,.034,white);
      }
      post(axis,24.99,1.585,4.8,3.17,1.35,stone);
      for (const offset of [-.092,.092]) {
        const low=radial(axis+offset,32.17,1.24), high=radial(axis+offset,25.62,4.14);
        g.beam(low,high,.079,silver);
        for (let k=0;k<=4;k++) {
          const pt = new THREE.Vector3(...low).lerp(new THREE.Vector3(...high), k/4);
          g.beam(pt.toArray(),[pt.x,pt.y-1.09,pt.z],.069,nickel);
        }
      }
      post(a+side*.13,25.16,1.88,.48,3.76,1.9,stone);
      post(a+side*.11,26.09,2.37,.09,1.94,.16,white);
      for (let j=0;j<7;j++) {
        const angle=a+side*(.52+j*.078);
        post(angle,25.45,2,2.09,4,2.04,stone);
        post(angle,25.47,3.92,2.14,.17,2.34,silver);
        for (const y of [1,2,3]) post(angle,26.49,y,2.05,.035,.045,nickel);
        for (let k = 0; k < 3; k++) {
          const bush = new THREE.IcosahedronGeometry(1,1).scale(.86,.96+.34*Math.cos(j*7+k),.87);
          g.add(bush,foliage,radial(angle+(k-1)*.026,25.54+.21*Math.sin(k+j),4.39));
        }
      }
    }
    post(a,25.78,3.82,7.3,.32,3.67,nickel);
    post(a,27.63,3.79,7.34,.1,.12,white);
    for (const j of [-2,2]) post(a+j*.046,24.65,1.68,.073,3.36,.22,silver);
    for (let j=0;j<5;j++) {
      const angle = a+(j-2)*.05;
      post(angle,25.93,3.62,.21,.08,.84,white);
    }
  }
  const group = g.finish();
  return group;
}
