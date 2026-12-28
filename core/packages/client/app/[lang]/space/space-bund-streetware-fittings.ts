import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { paintedSign, type makePlanterKit } from './space-bund-streetware-planter';
import { onFace, panel, ribbon, type block, type Face, type Point } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import text from './space-shanghai-inscriptions.json';

type Mat = THREE.Material;
type Section = [height: number, halfWidth: number, centre?: number][];
const turn = (f: Face, a: number): Face => {
  const c = Math.cos(a), s = Math.sin(a);
  return (u,y,d=0) => f(c*u + s*d, y, c*d - s*u);
};

export function makeStreetFittings(g: CityGeometry, finish: ReturnType<typeof block>['finish'],
  font: Font, kit: ReturnType<typeof makePlanterKit>) {
  const { metal, brass, brown, shadow, enamel } = kit;
  const gilt = heritageFinish(finish('champagne alloy', 0xe9bd86, .29, .49, .056), 'bronze');
  const buff = heritageFinish(finish('bowed bronze slats', 0xc89561, .35, .48, .052), 'bronze');
  const dark = finish('recessed iron', 0x18191b, .2, .67, .028);
  const charcoal = heritageFinish(finish('graphite enamel', 0x49484a, .23, .56, .062),'bronze');
  const silver = finish('galvanised steel', 0xa6a4a1, .49, .47, .058);
  const vermilion = finish('hydrant lacquer', 0xbc2023, .26, .43, .069);
  const oxide = heritageFinish(finish('weathered iron', 0x86432c, .24, .67, .052),'bronze');
  const green = heritageFinish(finish('postal green', 0x158464, .23, .34, .074),'bronze');
  const deep = finish('green castings', 0x07614d, .27, .39, .068);
  const gold = finish('letterbox gilt', 0xf3bd44, .39, .37, .14);
  const blue = finish('recycling blue', 0x0758be, .085, .69, .088);
  const granite = heritageFinish(finish('light grey cladding', 0xd5d0c7, .028, .84, .06), 'granite');
  gilt.side = buff.side = THREE.DoubleSide;
  const spun = (f: Face, profile: Point[], m: Mat, n = 24) =>
    g.add(new THREE.LatheGeometry(profile.map(([r,h]) => new THREE.Vector2(r,h)),n),m,f(0,0));
  const strip = (f: Face, section: Section, m: Mat, depth = 0) => {
    const positions: number[] = [], uv: number[] = [], faces: number[] = [];
    for (const [i,[h,w,x=0]] of section.entries()) {
      positions.push(...f(x-w,h,depth),...f(x+w,h,depth));
      uv.push(x-w,h,x+w,h);
      const a = i*2;
      if (a) faces.push(a-2,a-1,a,a,a-1,a+1);
    }
    const mesh = new THREE.BufferGeometry();
    mesh.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    mesh.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    mesh.setIndex(faces);
    mesh.computeVertexNormals();
    g.add(mesh,m);
  };

  // At Nos 23 and 24 the warm-coloured baskets have a ten-sided foot.
  // Alternating bowed straps carry keyhole slots and little skyline cutouts.
  function bronze(f: Face, seed: number) {
    const foot = new THREE.CylinderGeometry(.529,.53,.079,10).toNonIndexed();
    onFace(g,f,foot.translate(0,.035,0),gilt);
    spun(f,[[.383,.07],[.451,.163],[.516,.277],[.523,.726],[.507,.866],[.439,.893]],brown,20);
    // Two folded annular straps tie the bent metalwork to the inner bowl.
    for (const h of [.234,.787])
      spun(f,[[.455,h-.014],[.599,h+.014]],buff,20);
    // Both the slats and their inlays break at the same three heights.
    // Interpolating the bent sheet keeps the engraving against its surface.
    const radius = (h: number) => {
      const t = (h-.52)/.18, k = Math.floor(t);
      return .632 - .014*(k*k+(t-k)*(2*k+1));
    };
    for (let i=0;i<40;i++) {
      const axis = turn(f,i*Math.PI/20);
      const front: Face = (u,h,d=0) => axis(u,h,radius(h)+d);
      if (i%2) {
        strip(front,[[.137,.006],[.147,.029],[.174,.044],[.34,.044],[.52,.044],
          [.70,.044],[.873,.044],[.898,.031],[.91,.006]],buff);
        strip(front,[[.16,.006],[.34,.006],[.52,.006],[.70,.006],[.881,.006]],brass,.0018);
        for (const h of [.177,.87])
          strip(front,[[h-.026,.004],[h-.004,.011],[h+.009,.007]],brown,.0031);
      } else {
        // Light edges stand free of the dark inner pot. A continuous reveal
        // along both edges keeps the openings legible in oblique views.
        const frame: Section = [[.155,.009],[.168,.032],[.19,.043],[.34,.043],
          [.52,.043],[.70,.043],[.84,.043],[.867,.032],[.879,.008]];
        strip(front,frame,gilt);
        for (const s of [-1,1]) {
          const edge = (d: number) => frame.slice(2,-2).map(([h,w]) => front(s*w,h,d));
          ribbon(g,edge(-.016),edge(0),buff);
        }
        strip(front,[[.223,.036],[.34,.036],[.52,.036],[.70,.036],
          [.79,.036],[.812,.023],[.819,.006]],brown,.0016);
        if (i%8===0) {
          // Twin spheres, three splayed legs and a needle mast.
          strip(front,[[.309,.007],[.34,.007],[.52,.007],[.70,.006],[.801,.002]],gilt,.0032);
          for (const x of [-.026,0,.026]) strip(front,[[.224,.003,x],[.334,.004]],gilt,.0035);
          for (const h of [.327,.564]) strip(front,[[h-.028,.006],[h-.018,.021],
            [h+.006,.027],[h+.023,.014],[h+.026,.004]],gilt,.0048);
        } else {
          const tall = i%8===4;
          strip(front,[[.223,.028],[.34,.028],[.52,.027],[.70,.026],
            [tall ? .738 : .707,.025],[tall ? .746 : .718,.015],[tall ? .788 : .731,.012]],gilt,.0032);
          for (const h of [.309,.397,.485,.573,.66])
            strip(front,[[h,.019],[h+.023,.02]],buff,.0048);
        }
      }
    }
    for (const side of [-1,1])
      g.add(new THREE.SphereGeometry(.026,6,3),brass,f(side*.622,.643));
    kit.flowers(f,seed,'basket');
  }

  // The narrower, darker barrels beside the temporary barrier at No 17
  // have broad rounded staves and fine vertical channels between them.
  function barrel(f: Face, seed: number) {
    spun(f,[[.412,-.006],[.411,.088],[.426,.176],[.441,.804],[.399,.892]],brown,16);
    for (const h of [.19,.801]) spun(f,[[.404,h-.008],[.489,h+.008]],buff,24);
    for (let i=0; i<24; i++) {
      const axis = turn(f,i*Math.PI/12);
      const face: Face = (u,h,d=0) => axis(u,h,d + .496 - .115*(h-.5)**2);
      strip(face,[[.081,.033],[.107,.059],[.49,.062],[.847,.059],[.888,.044],[.902,.016]],
        i%2 ? brass : buff);
      if (i%2)
        strip(face,[[.122,.004],[.49,.005],[.825,.005],[.838,.012],[.864,.004]],brown,.003);
    }
    kit.flowers(f,seed,'barrel');
  }

  const plaque = (f: Face, p: Point[], d: number, m: Mat) => {
    const s = new THREE.Shape(p.map(([x,y]) => new THREE.Vector2(x,y)));
    onFace(g,f,new THREE.ShapeGeometry(s).translate(0,0,d),m);
  };
  function wasteLabel(f: Face, recycle: boolean, side: number) {
    const x = (recycle ? .217 : -.217) * side;
    const face: Face = (u,y,d=0) => f(u+x,y+.424,d+.192);
    panel(g,face,[.204,.296,.008],[0,-.063,0],recycle ? blue : dark);
    if (recycle) {
      for (let i=0;i<3;i++) {
        const a = i * 2 * Math.PI / 3;
        const arrow: Face = (u,v,d) => face(u*Math.cos(a)-v*Math.sin(a),u*Math.sin(a)+v*Math.cos(a),d);
        plaque(arrow,[[-.042,.016],[-.028,.045],[.009,.045],[.009,.056],
          [.033,.034],[.009,.012],[.009,.024],[-.016,.024],[-.023,.01]],.007,enamel);
      }
    } else {
      for (const s of [-1,1]) {
        const path: Point[] = [[0,.046],[.007,.045],[.048,-.018],[.039,-.031],
          [.016,-.031],[.016,-.052],[.004,-.052],[.004,-.018],[.032,-.018],[0,.026]];
        plaque(face,path.map(([u,v]) => [s*u,v]),.007,enamel);
      }
    }
    paintedSign(g,face,font,recycle ? text.bundRecycling : text.bundResidualWaste,
      [0,-.086,.007],recycle ? .141 : .109,.032,enamel);
    // Printed divider and the little red tab on the municipal decal.
    panel(g,face,[.013,.015,.005],[-.043,.068,.006],vermilion);
    panel(g,face,[.056,.011,.005],[0,.068,.006],enamel);
    panel(g,face,[.144,.006,.005],[0,-.163,.006],enamel);
  }

  // Shanghai's two-compartment roadside model, 950 × 380 × 1000 mm.
  // The slots pierce both steel fascias. A dark central divider separates
  // the two drop chutes; the small red opening is for cigarette ends.
  function bin(f: Face) {
    panel(g,f,[.914,.616,.355],[0,.339,0],charcoal);
    panel(g,f,[.878,.059,.331],[0,.025,0],dark);
    panel(g,f,[.9,.028,.367],[0,.644,0],dark);
    panel(g,f,[.091,.271,.33],[0,.786,0],dark);
    for (const side of [-1,1]) {
      const face = turn(f,side===1 ? 0 : Math.PI);
      panel(g,f,[.033,.901,.372],[side*.455,.481,0],metal);
      panel(g,face,[.89,.586,.022],[0,.336,.179],charcoal);
      const opening = (x: number, w: number, h: number, r: number) => {
        const l=x-w/2, u=x+w/2, lo=.797-h/2, hi=.797+h/2;
        return new THREE.Shape().moveTo(l+r,lo).lineTo(u-r,lo).quadraticCurveTo(u,lo,u,lo+r)
          .lineTo(u,hi-r).quadraticCurveTo(u,hi,u-r,hi).lineTo(l+r,hi)
          .quadraticCurveTo(l,hi,l,hi-r).lineTo(l,lo+r).quadraticCurveTo(l,lo,l+r,lo).closePath();
      };
      const bottle = (inset: number) => {
        const wing = .099 - inset, top=.073-inset;
        const profile = new THREE.Shape().moveTo(-.104,-.031+inset)
          .lineTo(-.062,-.031+inset).quadraticCurveTo(0,-top-.035,.062,-.031+inset)
          .lineTo(.104,-.031+inset).quadraticCurveTo(wing+.061,0,.104,.031-inset)
          .lineTo(.062,.031-inset).quadraticCurveTo(0,top+.035,-.062,.031-inset)
          .lineTo(-.104,.031-inset).quadraticCurveTo(-wing-.061,0,-.104,-.031+inset).closePath();
        return new THREE.Shape(profile.getPoints(5).map(v => v.add(new THREE.Vector2(.233*side,.797))));
      };
      const casing = new THREE.Shape().moveTo(-.439,.661).lineTo(.439,.661)
        .lineTo(.439,.927).lineTo(-.439,.927).closePath();
      casing.holes.push(opening(-.236*side,.254,.163,.034),opening(0,.098,.081,.021),bottle(.006));
      onFace(g,face,new THREE.ExtrudeGeometry(casing,{bevelEnabled:false,depth:.021,curveSegments:3})
        .translate(0,0,.16),metal);
      const ring = (outer: THREE.Shape, hole: THREE.Shape, m: Mat) => {
        outer.holes.push(hole);
        onFace(g,face,new THREE.ShapeGeometry(outer,3).translate(0,0,.183),m);
      };
      ring(opening(-.236*side,.271,.18,.043),opening(-.236*side,.252,.161,.033),dark);
      ring(opening(0,.114,.097,.028),opening(0,.097,.08,.021),vermilion);
      ring(bottle(-.004),bottle(.006),blue);
      // Printed disc below the red ashtray, between the two drop chutes.
      onFace(g,face,new THREE.CircleGeometry(.026,12).translate(0,.705,.184),enamel);
      plaque(face,[[-.018,.704],[.018,.704],[.018,.709],[-.018,.709]],.185,dark);
      plaque(face,[[-.019,.72],[-.015,.724],[.019,.69],[.015,.686]],.186,vermilion);
      wasteLabel(face,false,side);
      wasteLabel(face,true,side);
    }
    const lid = new THREE.Shape().moveTo(-.475,.922).lineTo(.475,.922).lineTo(.473,.946)
      .quadraticCurveTo(0,1.053,-.473,.946).closePath();
    onFace(g,f,new THREE.ExtrudeGeometry(lid,{bevelEnabled:false,depth:.38,curveSegments:8})
      .translate(0,0,-.19),metal);
  }

  // The road-facing side at Fuzhou Road is plain green. Mount all mail
  // hardware on the pavement side, following the Shanghai pillar-box type.
  function postBox(kerb: Face) {
    const f = turn(kerb,Math.PI);
    spun(f,[[.336,-.005],[.336,.033],[.312,.057],[.306,.107],[.291,.127],[.283,.2],
      [.282,.227],[.27,.242],[.268,.262],[.254,.272],[.253,.293],[.23,.308],
      [.222,.333],[.222,1.327],[.231,1.337],[.231,1.351],[.219,1.365],[.219,1.39]],green,32);
    spun(f,[[.202,1.375],[.202,1.484]],dark);
    onFace(g,f,new THREE.CylinderGeometry(.219,.219,.064,29,1,true,.554,Math.PI*2-1.108)
      .translate(0,1.42,0),green);
    spun(f,[[.219,1.45],[.219,1.495],[.266,1.544],[.269,1.584],[.28,1.593],
      [.282,1.606],[.27,1.622],[.189,1.65],[.093,1.663],[.01,1.668]],green,32);
    g.add(new THREE.CircleGeometry(.013,12).rotateX(-Math.PI/2),green,f(0,1.668));
    for (let j=0;j<22;j++)
      g.add(new THREE.SphereGeometry(.012,6,4),gold,turn(f,j*Math.PI/11)(0,1.566,.269));
    panel(g,f,[.248,.016,.079],[0,1.454,.218],deep);
    panel(g,f,[.229,.012,.052],[0,1.387,.215],green);
    for (const s of [-1,1]) panel(g,f,[.013,.058,.064],[s*.111,1.419,.22],deep);
    // Curved gilding follows the drum rather than sitting on a flat board.
    const curved: Face = (u,y,d=0) => f((.222+d)*Math.sin(u/.222),y,(.222+d)*Math.cos(u/.222));
    paintedSign(g,curved,font,text.bundPostalBox,[0,1.278,.004],.217,.048,gold);
    panel(g,f,[.206,.202,.052],[0,1.124,.224],deep);
    panel(g,f,[.17,.165,.009],[0,1.124,.249],enamel);
    paintedSign(g,f,font,text.bundPostalCollection,[0,1.163,.256],.122,.027,dark);
    // The collection schedule varies. Leave the replaceable time tile blank.
    panel(g,f,[.121,.048,.004],[0,1.089,.255],silver);
    panel(g,f,[.112,.041,.004],[0,1.089,.258],enamel);
    for (const s of [-1,1]) {
      const path: Point[] = [[-.035,.011],[.012,.011],[.017,.027],[.052,.027],
        [.052,.041],[.004,.041],[-.001,.024],[-.035,.024]];
      const line: Point[] = [[-.032,.029],[-.013,.029],[-.009,.046],[.055,.046],
        [.055,.059],[-.019,.059],[-.024,.042],[-.032,.042]];
      for (const shape of [path,line]) plaque(curved,shape.map(([x,h]) => [x,.914+s*h]),.005,gold);
    }
    for (const [x,w] of [[-.051,.014],[-.032,.016],[-.011,.013]])
      strip(curved,[[.904,w/2,x],[.924,w/2,x]],gold,.004);
    paintedSign(g,curved,font,text.bundChinaPost,[0,.809,.004],.208,.04,gold);
    paintedSign(g,curved,font,'CHINA POST',[0,.765,.004],.212,.026,gold);
    panel(g,f,[.294,.304,.096],[0,.522,.212],green);
    panel(g,f,[.254,.261,.018],[0,.522,.256],deep);
    panel(g,f,[.232,.239,.019],[0,.522,.26],green);
    panel(g,f,[.201,.211,.013],[0,.522,.266],deep);
    g.add(new THREE.SphereGeometry(.011,8,5),silver,f(-.076,.522,.274));
    panel(g,f,[.004,.011,.004],[-.076,.52,.284],dark);
  }

  // The older rust-coloured hydrants at Nos 7 and 9 have two opposing
  // sockets on a tilted axis, and a much flatter bonnet than the red ones.
  function oldHydrant(f: Face) {
    spun(f,[[.078,-.009],[.072,.207],[.083,.256],[.083,.332],[.056,.405],
      [.052,.431],[.092,.443],[.098,.463],[.041,.488],[.017,.489]],oxide,16);
    g.add(new THREE.CylinderGeometry(.027,.026,.032,6),oxide,f(0,.501));
    for (const s of [-1,1]) {
      const outlet = turn(f,s<0 ? -.89 : Math.PI-.89);
      const angle = Math.PI/2 + s*.448;
      const profile = [[.071,.035],[.064,.086],[.073,.101],[.073,.124],[.053,.134],[.009,.141]];
      const casting = new THREE.LatheGeometry(profile.map(([r,d]) => new THREE.Vector2(r,d)),12);
      onFace(g,outlet,casting.rotateX(angle).translate(0,.303,0),oxide);
      onFace(g,outlet,new THREE.CylinderGeometry(.022,.024,.02,6)
        .translate(0,.143,0).rotateX(angle).translate(0,.303,0),oxide);
      onFace(g,outlet,new THREE.CylinderGeometry(.074,.074,.008,12,1,true)
        .translate(0,.118,0).rotateX(angle).translate(0,.303,0),brown);
    }
  }

  function hydrant(f: Face) {
    const m = vermilion;
    spun(f,[[.081,-.009],[.081,.122],[.094,.124]],charcoal,14);
    spun(f,[[.105,.116],[.107,.144],[.085,.153],[.083,.407],
      [.092,.439],[.091,.497],[.076,.539],[.061,.554]],m,16);
    spun(f,[[.062,.539],[.086,.55],[.083,.571],[.067,.601],[.035,.628],[.017,.63]],m,16);
    g.add(new THREE.CylinderGeometry(.034,.033,.035,6),m,f(0,.635));
    for (const side of [-1,0,1]) {
      const axis = turn(f,side * Math.PI/2);
      const y = side ? .483 : .422;
      const size = side ? .69 : 1;
      const profile = [[.07,.039],[.073,.101],[.081,.112],[.082,.135],[.072,.146],
        [.067,.158],[.053,.158],[.047,.152],[.044,.162],[.012,.167]];
      const barrel = new THREE.LatheGeometry(profile.map(([r,d]) => new THREE.Vector2(r*size,d)),12);
      onFace(g,axis,barrel.rotateX(Math.PI/2).translate(0,y,0),m);
      onFace(g,axis,new THREE.CylinderGeometry(.027*size,.029*size,.032,6)
        .rotateX(Math.PI/2).translate(0,y,.176),m);
      if (side===-1) {
        const points = [[.017,.104,0],[.038,.119,-.108],[.031,.15,-.144],[.029,.17,-.097],[.022,.166,-.017]];
        const path = new THREE.CatmullRomCurve3(points.map(([x,d,dy]) => new THREE.Vector3(...axis(x,y+dy,d))));
        g.add(new THREE.TubeGeometry(path,12,.004,4,false),metal);
      }
    }
  }

  // Brass-coloured cabinet just north of the two old hydrants. Its long
  // faces carry three pointed panels and the ends have rectilinear grilles.
  function cabinet(f: Face) {
    panel(g,f,[.853,.134,.592],[0,.061,0],brown);
    panel(g,f,[.901,1.498,.619],[0,.871,0],brass);
    panel(g,f,[.887,.023,.611],[0,1.622,0],buff);
    for (const side of [-1,1]) {
      const face = turn(f,side===1 ? 0 : Math.PI);
      const end = turn(f,side*Math.PI/2);
      for (const x of [-.249,0,.249]) {
        const arch: Point[] = [[x-.091,.239],[x+.091,.239],[x+.091,1.141],
          [x+.056,1.147],[x,1.219],[x-.056,1.147],[x-.091,1.141]];
        plaque(face,arch,.312,brown);
        for (let j=0;j<21;j++) {
          const h = .254+j*.042;
          strip(face,[[h,.089,x],[h+.036,.089,x]],brass,.314);
        }
      }
      panel(g,end,[.487,1.313,.012],[0,.87,.452],brown);
      for (let i=0;i<31;i++) {
        const h = .225+i*.042;
        strip(end,[[h,.239],[h+.023,.239]],brass,.46);
      }
      for (let i=-5;i<=5;i++)
        strip(end,[[.223,.009,i*.043],[1.516,.009,i*.043]],brass,.461);
    }
  }

  // The two cones beside Lane 8 have eyes, but no hanging chain in
  // the photograph. Leave the lane clear between their weighted bases.
  function cone(f: Face) {
    panel(g,f,[.354,.047,.354],[0,.019,0],charcoal);
    const foot = new THREE.CylinderGeometry(.14,.184,.049,4,1,false,Math.PI/4).toNonIndexed();
    onFace(g,f,foot.translate(0,.058,0),dark);
    spun(f,[[.115,.063],[.108,.156],[.061,.544],[.054,.574],[.021,.58]],dark,12);
    spun(f,[[.114,.144],[.069,.526]],enamel,12);
    panel(g,f,[.111,.022,.051],[0,.632,0],charcoal);
    for (const s of [-1,1]) panel(g,f,[.024,.071,.049],[s*.044,.593,0],charcoal);
  }

  // Four paired grilles on the long elevation and a smaller return
  // opening on the south end of the Fuzhou Road ventilation shaft.
  function vent(f: Face) {
    const width = 9.36, depth = 1.24;
    panel(g,f,[width-.224,1.596,depth-.228],[0,.79,0],shadow);
    const grille = (face: Face, w: number, d: number, offset: number) => {
      const middle = .926;
      panel(g,face,[w,.328,.04],[offset,middle,d-.092],dark);
      for (let j=0;j<7;j++) {
        const blade = new THREE.BoxGeometry(w-.018,.013,.049).rotateX(.44);
        onFace(g,face,blade.translate(offset,middle+(j-3)*.043,d-.044),silver);
      }
      panel(g,face,[.019,.329,.034],[offset,middle,d-.024],charcoal);
    };
    for (const s of [-1,1]) {
      const face = turn(f,s<0 ? Math.PI : 0);
      const end = turn(f,s*Math.PI/2);
      for (let i=0;i<10;i++) {
        const x = (i-4.5)*width/10, w = width/10-.006;
        for (const [y,h] of [[.376,.762],[1.344,.503]])
          panel(g,face,[w,h,.086],[x,y,.58],granite);
      }
      for (let j=0;j<5;j++) {
        const endPier = j===0 || j===4;
        const x = (j-2) * (endPier ? 2.161 : 2.06);
        panel(g,face,[endPier ? .714 : .313,.33,.094],[x,.925,.574],granite);
        if (j<4) grille(face,1.749,.612,(j-1.5)*2.06);
      }
      for (const [y,h] of [[.376,.756],[1.344,.502]])
        panel(g,end,[1.081,h,.084],[0,y,width/2-.034],granite);
      for (const k of [-1,1])
        panel(g,end,[.153,.332,.089],[k*.467,.925,width/2-.038],granite);
      grille(end,.785,width/2-.002,0);
    }
    for (let j=0;j<10;j++) panel(g,f,[width/10-.005,.055,1.266],
      [(j-4.5)*width/10,1.611,0],granite);
  }

  return { bronze, barrel, bin, postBox, hydrant, oldHydrant, cabinet, cone, vent };
}
