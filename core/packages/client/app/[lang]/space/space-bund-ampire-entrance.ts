import * as THREE from 'three';
import { localFace, wordmark } from './space-shanghai-block';
import { east, ends, opening, sequence, type Ampire } from './space-bund-ampire-kit';

const inset = localFace(0, .112, 0);

// The small brass plate carries a line elevation of the building, including
// both aisles and the taller bay above the entrance.
function plaque({ box, plane, g, m, print }: Ampire) {
  const x = 1.995, y = 1.84, z = .437;
  box(east, x, y, z-.029, .421, .665, .046, m.plaque);
  for (const s of ends) {
    box(east, x+s*.207, y, z, .012,.67,.023,m.grey);
    box(east, x, y+s*.329, z, .408,.011,.019,m.grey);
    box(east, x+s*.198, y, z-.003, .006,.641,.008,m.copper);
    box(east, x, y+s*.321, z-.003, .394,.006,.009,m.copper);
    const u=x+s*.071;
    g.beam(east(u-.022,y+.133,z), east(u,y+.154,z),.003,m.shade);
    g.beam(east(u+.022,y+.133,z), east(u,y+.154,z),.003,m.shade);
    for (const j of [0,1,2,3]) {
      const v=x+s*(.032+j*.032);
      plane(east,v,y+.088,z,.0026,j===3?.069:.092,m.shade);
      for (const row of [0,1,2])
        plane(east,v-s*.011,y+.064+row*.026,z,.006,.014,m.shade);
    }
    plane(east,x+s*.108,y+.099,z,.0026,.111,m.shade);
    plane(east,x+s*.008,y+.11,z,.0026,.119,m.shade);
  }
  for (const i of [0,1,2,3]) plane(east,x,y+.042+i*.029,z,i?.258:.315,.0028,m.shade);
  plane(east,x,y+.172,z,.026,.006,m.shade);
  print(east,'优秀历史建筑',x,y+.26,z,.175,.026,m.ink);
  print(east,'HERITAGE ARCHITECTURE',x,y+.229,z,.247,.017,m.ink);
  print(east,'安培洋行',x,y-.016,z,.135,.029,m.ink);
  print(east,'AMPIRE & CO. BUILDING',x,y-.049,z,.231,.019,m.ink);
  print(east,'1905',x,y-.115,z,.073,.024,m.shade);
  print(east,'ALGAR & BEESLEY',x,y-.153,z,.165,.014,m.shade);
  print(east,'QUEEN ANNE REVIVAL',x,y-.179,z,.193,.014,m.shade);
  print(east,'ROCKBUND',x-.093,y-.243,z,.145,.022,m.ink);
}

// Split and fielded doors sit at the back of the brick tunnel. The arch is
// cut right through the central risalit and the three treads meet the paving.
export function entrance(k: Ampire) {
  const { m, g, box, arch, print, lamp, relief, wall, sash, font } = k;
  const door = opening(0, .345, 1.84, 3.49, .92, 1.045);
  const casement = opening(0, 5.69, 1.89, 2.155, 0, .31);
  wall(inset, [[-2.34,-.135],[2.34,-.135],[2.34,9.93],[-2.34,9.93]], [door, casement]);
  const section=localFace(0,.112,Math.PI/2);
  for (const [lo,hi,back,edge,w] of [
    [-.037,.129,-.203,.668,3.158],[.129,.258,-.171,.419,2.971],[.258,.3945,-1.064,.156,1.853],
  ]) {
    // The stone nose projects above a recessed riser. The last tread runs
    // all the way back under the double doors.
    relief(section,[[back,lo],[edge-.026,lo],[edge-.026,hi-.039],[edge-.006,hi-.039],
      [edge,hi-.033],[edge,hi-.012],[edge-.012,hi],[back,hi]],-w/2,w,m.step);
    box(inset,0,hi-.047,edge-.023,w-.03,.012,.012,m.grey);
  }
  arch(inset,door,-.122,.003,-1.048,.114,m.timber);
  for (const s of ends) {
    // Swing the original panelled leaves, including their pulls,
    // inward around the jambs. The fanlight stays over the threshold.
    const leaf = (u: number,y: number,d = 0) => inset(s*(.821-(d+1.009)),y,-1.009+s*u-.821);
    const x = s*.418;
    box(leaf,x,1.617,-1.009,.817,2.46,.071,m.timber);
    box(inset,s*.868,1.637,-.985,.105,2.497,.123,m.wood);
    for (const [cy,h] of [[.83,.562],[1.59,.575],[2.352,.566]]) {
      box(leaf,x,cy,-.972,.621,h,.046,m.wood);
      box(leaf,x,cy,-.941,.548,h-.072,.026,m.ink);
      box(leaf,x,cy,-.923,.495,h-.131,.036,m.timber);
      for (const v of ends)
        box(leaf,x,cy+v*(h/2-.024),-.92,.592,.024,.029,m.wood);
    }
    const grip = s*.091;
    box(leaf,grip,1.535,-.939,.053,.301,.035,m.brass);
    for (const t of ends)
      g.beam(leaf(grip,1.535+t*.112,-.926),leaf(grip,1.535+t*.112,-.826),.025,m.brass,.025,true);
    g.beam(leaf(grip,1.414,-.824),leaf(grip,1.656,-.824),.033,m.brass,.033,true);
    box(inset,s*.855,1.612,-.665,.14,2.422,.109,m.shade);
    box(inset,s*1.136,2.914,.028,.445,.286,.085,m.stone);
    g.add(new THREE.SphereGeometry(.061,10,6), m.grey, inset(s*1.257,2.956,.058));
    box(inset,s*1.257,2.982,.122,.129,.03,.09,m.ink);
    for (const a of [.6,1.04]) {
      const ray = (r: number) => inset(s*r*Math.sin(a),2.915+r*Math.cos(a),-.963);
      g.beam(ray(.15),ray(.817),.039,m.wood);
    }
    lamp(east, s*2.016, 3.188, .403);
  }
  box(inset,0,2.886,-.973,1.79,.117,.122,m.wood);
  g.beam(inset(0,2.906,-.962),inset(0,3.694,-.962),.045,m.wood);
  arch(inset,opening(0,2.8,.483,.356,.2415),-.032,.019,-.966,.039,m.wood);
  arch(inset,door,.004,.377,-.009,.018,m.shade);
  arch(inset,door,.01,.369,.004,.044,m.clay,41);
  arch(inset,door,.361,.397,.019,.064,m.fired);
  arch(inset,door,.396,.424,.013,.048,m.clay);
  for (const s of ends) {
    const sector: [number, number][] = [];
    for (const [a,r] of [[.67,.896],[.67,1.294],[.98,1.294],[.98,.896]])
      sector.push([s*Math.sin(a)*r, 2.915+Math.cos(a)*r]);
    relief(inset,sector,.037,.117,m.stone);
    g.beam(inset(s*.695,3.546,.153),inset(s*.933,3.79,.154),.021,m.cream);
  }
  relief(inset,[[-.161,3.781],[.161,3.781],[.333,4.622],[-.333,4.622]],.041,.188,m.stone);
  relief(inset,[[-.116,3.805],[.116,3.805],[.226,4.604],[-.226,4.604]],.218,.061,m.cream);
  plaque(k);
  box(inset,1.292,2.165,.061,.497,.412,.069,m.cream);
  print(inset,'安培洋行',1.292,2.235,.101,.31,.062,m.ink);
  print(inset,'圆明园路97号',1.292,2.105,.101,.377,.049,m.shade);
  for (const s of ends) {
    const u = s*1.98;
    k.illuminated(east,new THREE.BoxGeometry(.826,4.589,.49).translate(u,2.152,.159),s*2.016,3.188,2.89);
    box(east,u,4.362,.188,.911,.234,.551,m.russet);
    box(east,u,4.544,.176,.971,.132,.629,m.clay);
    box(east,u,4.681,.175,1.135,.146,.698,m.grey);
    box(east,u,4.794,.178,1.184,.082,.751,m.cream);
    box(east,u,5.146,.133,.823,.708,.476,m.russet);
    box(east,u,4.954,.188,.912,.199,.52,m.stone);
    box(east,u,5.61,.145,.962,.097,.772,m.grey);
    box(east,u,6.898,.163,.832,2.462,.492,m.brick);
    for (const [y,h,w,z,mat] of [
      [8.147,.177,.884,.439,m.grey],[8.294,.146,.952,.463,m.cream],
      [8.466,.188,1.074,.519,m.stone],[8.604,.094,1.17,.56,m.shade],
      [8.7,.1,1.214,.607,m.cream],
    ] as const) box(east,u,y,z/2-.025,w,h,z+.05,mat);
    box(east,s*1.248,1.335,.132,.652,.084,.098,m.stone);
    wordmark(g,east,font,'AMPIRE',[s*3.936,5.187,.155],2.176,.18,m.ink,{weight:0,spacing:1.49,depth:.037});
  }
  box(east,0,4.621,.12,3.099,.117,.248,m.shade);
  box(east,0,4.699,.127,3.057,.059,.246,m.clay);
  box(east,0,5.616,.139,3.101,.096,.269,m.grey);
  wordmark(g,east,font,'安培洋行',[0,5.166,.119],2.238,.334,m.ink,{weight:0,spacing:.474,depth:.049});
  sash(inset,casement,null);
  box(inset,0,7.882,.056,2.117,.094,.173,m.grey);
  box(inset,0,8.056,.048,3.16,.278,.203,m.stone);
  box(inset,0,8.254,.102,3.12,.099,.197,m.cream);
  box(inset,0,8.414,.088,3.09,.132,.31,m.grey);
  box(inset,0,8.5,.094,3.13,.092,.39,m.stone);
}

// The flags hang from inclined poles. The upper edge is restrained along
// the staff and the lower edge has free vertical folds.
export function pennant({ box, g, m }: Ampire, s: number, x: number) {
  box(east,x,5.154,.18,.243,.313,.093,m.copper);
  for (const side of ends) for (const tier of ends) {
    g.add(new THREE.SphereGeometry(.014,6,4),m.brass,east(x+side*.086,5.154+tier*.112,.227));
  }
  const pole = (t: number) => east(x+t*(s<0?-.327:.17),5.154+t*2.76,.215+t*2.19);
  g.beam(pole(0),pole(1.038),.046,m.copper,.046,true);
  g.add(new THREE.SphereGeometry(.057,8,6), m.brass, pole(1.039));
  for (const t of [.052,.447,.981]) g.beam(pole(t-.008),pole(t+.008),.075,m.brass,.075,true);
  // The current two banners have contrasting overprints. Divide one
  // continuous sheet at the ink boundaries so both sides share the folds
  // and the drawn bays never float off the cloth or shimmer at a distance.
  const columns=28, rows=25;
  const sheet = new THREE.PlaneGeometry(1,1,columns,rows);
  const pos = sheet.getAttribute('position');
  const thin=s<0 ? .394 : 0;
  const rules=[10,13,18,22];
  for (const i of sequence(pos.count)) {
    const col=i%(columns+1), row=Math.floor(i/(columns+1));
    const u=(col+thin*((col%4===1?1:0)-(col%4===2?1:0)))/columns;
    const t=.447+.534*u;
    const v=(row+thin*(rules.includes(row)?1:rules.includes(row-1)?-1:0))/rows;
    const [px,y,z]=pole(t);
    const fold=v*(.072*Math.sin(u*14.65-v*2.1+s)+.034*Math.sin(u*24+v*1.5));
    const sweep=s<0?.576-.535*u:.19+.087*u;
    pos.setXYZ(i,px+fold+v*v*sweep,y-2.085*v-.104*Math.sin(u*Math.PI)*v,
      z+v*(.15+.163*u+.049*Math.sin(u*8.2+v*3.2)));
  }
  sheet.computeVertexNormals();
  const panels=new Map<THREE.Material,number[]>();
  const index=sheet.getIndex()!.array;
  for (let j=0; j<rows; j++) for (let i=0; i<columns; i++) {
    const crown=Math.abs(i-13.5)<2 ? 7 : Math.abs(i-13.5)<10 ? 10 : 13;
    const bay=s<0 ? i%4===1 : (i%4===1 || i%4===2) && j%4!==1;
    const drawn=j===crown || (j>crown && (j===18 || j===22 || bay));
    const ink=drawn || j===2 || s>0&&j===rows-1;
    const mat=s<0&&j<10 ? (ink?m.white:m.red) : ink?m.printInk:s<0?m.white:m.red;
    const list=panels.get(mat)??[];
    const n=(j*columns+i)*6;
    for (let k=n; k<n+6; k++) list.push(index[k]);
    panels.set(mat,list);
  }
  for (const [mat,triangles] of panels) g.add(sheet.clone().setIndex(triangles),mat);
  sheet.dispose();
}
