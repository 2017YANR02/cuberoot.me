import * as THREE from 'three';
import {
  front, length, lettering, onFace, ribbon, type Face,
} from './space-shanghai-block';
import labels from './space-shanghai-inscriptions.json';
import { ground, offset, pair, range, type Yifeng } from './space-bund-yifeng-masonry';

// South elevation of the retained building. The smaller rear court is on
// the axis of the first stair. Keep the cut-back in the old masonry above
// the new glazed arcade, including the two short perpendicular returns.
export function yifengGallery(site: Yifeng) {
  const { ring, xz, m, box, sheet, band, opening } = site;
  for (const i of range(6)) {
    const a=ring[i], b=ring[i+1], f=front(xz(...b),xz(...a)), w=length(a,b);
    const n=[26,2,3,2,13,0][i];
    if (!n) {
      sheet(f,0,8.92,0,w,17.968,m.reveal);
      continue;
    }
    const bay=w/n;
    for (const j of range(n)) {
      const side=offset(f,(j+.5)*bay-w/2);
      const outside=(i===0 && j<5)||(i===4 && j>=8);
      if (outside) {
        opening(side,bay,.03,4.983,.803,3.444,.716,.642,.159,m.shops[j%2]);
        opening(side,bay,4.983,9.021,5.838,8.036,.618,.127,.147,m.windows[j%3]);
        opening(side,bay,9.021,13.162,9.822,12.18,.618,.127,.147,m.windows[(j+1)%3]);
        for (const y of [7.52,11.652]) box(side,0,y,-.115,1.229,.057,.064,m.dark);
      } else {
        sheet(side,0,6.596,0,bay,13.132,m.reveal);
      }
      opening(side,bay,13.162,17.996,13.924,16.423,.636,0,.141,m.windows[(2*j+1)%3]);
      box(side,0,15.66,-.09,1.243,.054,.069,m.dark);
      box(side,0,13.886,.021,1.425,.089,.193,m.stone);
      box(side,0,16.489,.018,1.466,.142,.158,m.red);
    }
    // The last sill dies into the party wall with Jardine. A projecting
    // outside mitre at that end would cut into the neighbouring building.
    const trim=site.mitred(ring,i,i===4);
    for (const h of [.562,4.971,9.042,13.079,17.343,17.97]) band(trim,w,h,.103,.129,h<1 ? m.granite : m.stone);
  }
  arcade(site);
}

// The north edge of the separate south wing (way 177930863) runs between
// [-1347.1,1222.7] and [-1441.8,1221.4]. Finish the glass and bronze
// connection at its edge. Its walls, roof and footprint remain independent.
function arcade({ g, m, font, plane, xz, box, sheet }: Yifeng) {
  const left=13.02, right=107.74, width=right-left;
  const z = (u: number) => -21.516 - .255*(u-left)/width + .084;
  const north = (u: number) => -14.147 - (u-left)*.011;
  const shell = [[left,north(left)],[right,north(right)],[right,z(right)],[left,z(left)]];
  g.extrude({points:shell.map(([u,d])=>xz(u,d))},.062,12.421,m.shops[2]);
  const arch = (u: number, dy=0) => range(9).map(i =>
    plane(u,0)(0,12.505+dy+.829*Math.sin(Math.PI*i/8),north(u)+(z(u)-north(u))*i/8));
  const n=42;
  for (const j of range(n+1)) {
    const x=left+j*width/n;
    const row=arch(x);
    if (j<n) ribbon(g,row,arch(x+width/n),m.shops[2]);
    // A continuous rib follows the sampled curve. Close only its ends,
    // so adjoining lengths never leave coplanar faces at their joints.
    const h = j%7===0 ? .0705 : .036;
    const l=arch(x-h,.021-h), r=arch(x+h,.021-h);
    const a=arch(x-h,.037+h), b=arch(x+h,.037+h);
    for (const [p,q] of [[l,a],[a,b],[b,r],[r,l]]) ribbon(g,p,q,m.zinc);
    const end=row.length-1;
    ribbon(g,[l[0],a[0]],[r[0],b[0]],m.zinc);
    ribbon(g,[r[end],b[end]],[l[end],a[end]],m.zinc);
  }
  const a=arch(left,.041), b=arch(right,.041);
  for (const [i,p] of a.entries()) g.beam(p,b[i],i%4===0 ? .088 : .048,m.dark);
  const back=front(xz(left,z(left)),xz(right,z(right)));
  for (const j of range(n+1)) sheet(back,width*(j/n-.5),6.337,.014,.083,12.361,m.zinc);
  for (const y of [.516,4.964,9.046,12.417]) box(back,0,y,.016,width,.157,.066,m.dark);
  for (const u of [24.09,61.981,97.235]) {
    const f=plane(u,z(u));
    const d=north(u)-z(u);
    box(f,0,15.857,d/2,6.81,5.007,d-.111,m.shops[2]);
    for (const y of [13.308,17.454,18.357])
      box(f,0,y,d/2,7.018,.276,d-.028,m.zinc);
    for (const side of pair) for (const i of range(5))
      box(f,side*3.415,15.76,(i+.5)*d/5,.092,4.91,.071,m.dark);
    for (const x of [-3.257,-1.606,0,1.606,3.257])
      box(f,x,15.816,.054,.077,4.892,.086,m.dark);
    for (const x of [-3.292,3.292]) for (const z of [.268,d-.268])
      box(f,x,12.819,z,.28,.967,.359,m.zinc);
    box(f,0,18.539,d/2,6.87,.147,d-.139,m.granite);
  }

  // Recessed west entrance between the two wings. Glass above, suspended
  // bronze lettering and a grid of twelve brass ceiling lights below it.
  // At the southwest return the new wall steps back. Its innermost
  // corner is 107.66 m west of Jardine. Stop the jambs short of that
  // line and of the south wing's second return at local z = -27.87 m.
  const entry = plane(116.82,-21.637,-Math.PI/2);
  const west: Face = (u,y,z) => entry(u*.966,y,z);
  const bottom=ground+.024;
  const half=6.278;
  box(west,0,bottom-.109,1.588,half*2,.223,7.01,m.coping);
  box(west,0,9.403,-4.528,12.605,11.62,9.184,m.shops[2]);
  box(west,0,15.271,-4.48,12.618,.216,9.16,m.zinc);
  box(west,0,9.963,.177,12.421,10.39,.201,m.shops[2]);
  for (let i=0;i<=8;i++) box(west,(i-4)*1.542,10.074,.307,.084,10.178,.102,m.dark);
  for (const y of [5.12,8.98,12.991,15.117]) box(west,0,y,.32,12.411,.134,.126,m.zinc);
  const returnWall:Face=(u,y,z=0)=>west(6.303+z,y,-4.536-u);
  for (const j of range(7)) sheet(returnWall,(j-3)*1.492,9.436,.019,.077,11.514,m.dark);
  for (const y of [5.12,8.98,12.991,15.117]) box(returnWall,0,y,.022,9.168,.128,.096,m.zinc);
  // A glazed vestibule is visible through the two pairs of doors, with
  // a light stone panel on the centre line and a directory on the return.
  // The south gallery continues beyond the vestibule. Its open door leaves
  // and the lobby behind them belong to bundJardineStreet.
  box(west,0,bottom-.091,-2.561,11.551,.194,1.581,m.stone);
  box(west,0,bottom+.016,1.159,9.273,.021,2.321,m.dark);
  box(west,0,3.599,-1.612,11.285,.191,3.413,m.shadow);
  for (const s of pair) {
    box(west,s*5.814,1.867,-1.586,.926,3.449,3.448,m.bronze);
    box(west,s*4.398,1.933,-3.127,1.691,3.364,.139,m.shops[1]);
    box(west,s*2.986,1.878,-2.188,.338,3.386,.54,m.stone);
    box(west,s*2.986,3.433,-2.156,.457,.146,.668,m.brass);
    for (const d of [-2.68,-1.299,-.339]) box(west,s*2.527,3.481,d,4.578,.055,.077,m.light);
    for (const j of range(5)) {
      if (s>0 && (j===1 || j===2)) continue;
      const x=s*(j+.5)*1.067;
      sheet(west,x,1.881,.145,1.057,3.282,j ? m.clear : m.stone);
      box(west,x,.324,.193,1.065,.139,.097,m.zinc);
      box(west,x,1.459,.159,1.013,.037,.023,m.brass);
      box(west,x,1.394,.16,1.017,.023,.024,m.brass);
      if (j===1 || j===2) {
        const u=s*(2.134+(j===1 ? -.138 : .138));
        box(west,u,1.573,.317,.049,.964,.059,m.brass);
        for (const y of [1.182,1.952]) box(west,u,y,.237,.029,.056,.161,m.bronze);
      }
    }
  }
  box(west,0,3.364,.235,10.68,.149,.177,m.bronze);
  for (let i=-5;i<=5;i++) if (i!==2) box(west,i*1.067,1.89,.213,.071,3.351,.119,m.bronze);
  box(west,0,3.63,.342,10.771,.503,.784,m.bronze);
  box(west,5.792,2.045,1.549,.992,3.695,2.953,m.bronze);
  const directory: Face = (x,y,z=0) => west(5.294-z,y,1.586+x);
  box(directory,0,2.283,.047,2.52,1.938,.091,m.zinc);
  for (const i of range(5)) for (const j of range(5))
    sheet(directory,(i-2)*.486,1.579+j*.354,.102,.455,.321,m.white);
  box(directory,0,3.357,.13,2.489,.039,.117,m.light);
  box(west,0,4.341,1.482,12.589,.959,3.202,m.bronze);
  for (const y of [3.899,4.796]) box(west,0,y,3.097,12.637,.071,.097,m.zinc);
  lettering(g,west,font,labels.bundYifeng,[-2.633,4.337,3.106],4.462,.502,m.brass,.078);
  const text = new THREE.ShapeGeometry(font.generateShapes(labels.bundYifengEn,1),3);
  text.center();
  text.computeBoundingBox();
  const size=text.boundingBox!.getSize(new THREE.Vector3());
  text.scale(5.006/size.x,.466/size.y,1);
  text.applyMatrix4(new THREE.Matrix4().makeShear(0,0,.36,0,0,0));
  onFace(g,west,text.translate(2.43,4.314,3.107),m.brass);
  for (const x of [-4.606,-2.235,0,2.235,4.606]) box(west,x,3.811,1.987,.072,.116,2.031,m.zinc);
  for (const x of [-3.878,-2.877,-.574,.574,2.877,3.878]) {
    for (const d of [1.378,2.383]) {
      g.add(new THREE.CylinderGeometry(.271,.232,.089,12),m.bronze,west(x,3.809,d));
      g.add(new THREE.SphereGeometry(.164,10,5).scale(1,.576,1),m.light,west(x,3.748,d));
    }
  }
  for (const u of [-5.856,-5.169,5.172,5.861])
    for (const d of [2.07,3.61,4.63]) box(west,u,bottom+.005,d,.274,.013,.141,m.granite);

  // Narrow perimeter planting above the new glazing, below the brick
  // roofline. No planting or extra service units on the historic roof.
  box(west,0,15.365,-4.475,10.881,.121,8.998,m.coping);
  box(west,0,15.443,-4.479,6.749,.104,4.757,m.zinc);
  box(west,0,15.494,-4.479,6.581,.061,4.612,m.shops[2]);
  for (const j of range(7)) box(west,(j-3)*1.097,15.528,-4.479,.058,.059,4.697,m.zinc);
  for (const j of range(5)) box(west,0,15.519,-4.479+(j-2)*1.153,6.654,.052,.058,m.zinc);
  for (const d of [-8.879,-.068]) {
    box(west,0,15.563,d,11.308,.341,.161,m.granite);
    box(west,0,16.369,d,11.316,.061,.079,m.zinc);
    for (const i of range(8)) {
      const x=(i-3.5)*1.406;
      sheet(west,x,16.032,d,1.367,.619,m.clear);
      box(west,x+.697,16.038,d,.041,.648,.063,m.zinc);
    }
    box(west,-5.621,16.038,d,.041,.648,.063,m.zinc);
  }
  for (const side of pair) {
    const bed = offset(west,side*5.833);
    box(bed,0,15.503,-4.745,.644,.261,8.624,m.granite);
    for (const i of range(25)) {
      const r=.204+.078*Math.cos(i*1.413+side);
      g.add(new THREE.IcosahedronGeometry(r,0).scale(1.24,.87,1.346),
        i%4 ? m.green : m.pale,bed(.102*Math.sin(i*1.66),15.708,-.65-i*.338));
      if (i%4===2) {
        g.add(new THREE.IcosahedronGeometry(.268,0).scale(1.03,1.648,1.252),
          i%8===2 ? m.pale : m.green,bed(-side*.074,15.986,-.669-i*.338));
      }
    }
  }
  const east: Face=plane(left,-17.891,Math.PI/2);
  for (const i of range(5)) box(east,(i-2)*1.466,6.256,.058,.078,12.413,.086,m.zinc);
  for (const y of [.48,4.945,9.071,12.43]) box(east,0,y,.041,7.126,.145,.112,m.zinc);
}
