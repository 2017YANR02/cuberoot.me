import * as THREE from 'three';
import { between, block, length, localFace, onFace, panel, type Point } from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { deck, drop, mix } from './space-shanghai-wangjiang-three-kit';
import type { Vec3 } from './space-state';

// The architect's photograph shows the tall glass corner on the RIGHT
// from the track at No. 15, opposite to the arrangement at No. 16.
// https://www.openstreetmap.org/way/865188860
// https://www.gooood.cn/river-view-service-stations-east-bund-pudong-shanghai-china-atelier-z.htm
// https://oss.gooood.cn/uploads/2018/12/35-rever-view-service-station_atelier-z-960x640.jpg
// https://oss.gooood.cn/uploads/2018/12/17-rever-view-service-station_atelier-z-960x540.jpg
// The published plan and sections set out the two wings, radiating purlins,
// split rear eave, rooflight and four reading tables. The pitch of the
// boards, fittings, lamps and exact footing levels are estimates.
const way = 865188860;
const anchor: Point = [-3350.35, 8632.55];
const passage = -2.5, lounge = 6.08, river = 3.82, rear = -4.26, outer = -7.8;
const diagonal = (x: number) => river - (x-passage)*1.2/5.3;

export const bankAC01: ShanghaiSite = {
  key: 'bankAC01', ways: [way],
  build(lots, material, font) {
    const { g, finish, outline, group } = block('Wangjiang station 15', anchor, lots, material);
    const [a,b,c,d] = outline(way);
    if (Math.abs(length(a,d)-16.7)>.12 || Math.abs(length(a,b)-11.51)>.12 ||
      Math.hypot(...between(a,c,.5))>.08) throw Error('Check No. 15 station against the greenway');
    const axis = Math.atan2(d[1]-a[1],d[0]-a[0]);
    const copper = new Members(g,finish('rose copper seams',0xb35d49,.39,.396,.124));
    const fir = new Members(g,heritageFinish(finish('honey fir',0xd59858,.043,.672,.473),'wood'));
    const edge = new Members(g,heritageFinish(finish('ash purlins',0xf0bf81,.052,.628,.796),'wood'));
    const oak = new Members(g,heritageFinish(finish('hardwood planks',0x86543b,.063,.694,.136),'deck'));
    const steel = new Members(g,finish('aluminium frames',0xbac6c7,.549,.309,.188));
    const shadow = new Members(g,finish('graphite',0x303542,.307,.425,.059));
    const cream = new Members(g,finish('pale fittings',0xe7dbc1,.089,.576,.303));
    const glass = new Members(g,architecturalGlass(finish('clear east bank glazing',0xa9d0dd,.29,.161,.012)));
    const lit = new Members(g,finish('warm white light',0xffd294,.087,.254,2.796));
    const box = (m:Members,x:number,y:number,z:number,w:number,h:number,l:number) =>
      g.box([w,h,l],[x,y,z],m.material);

    // Four straight boundaries around a ruled roof. The purlins spread
    // from the triangular skylight, following the fall of each roof field.
    const nw:Vec3 = [-8.39,4.49,5.72], sw:Vec3 = [8.39,5.55,5.72];
    const ne:Vec3 = [-8.39,4.13,-5.72], se:Vec3 = [8.39,3.25,-5.51];
    const high:Vec3 = [.132,3.33,-5.72], low:Vec3 = [.132,2.77,-5.51];
    const left:Vec3 = [-2.45,4.1,2.63], right:Vec3 = [3.65,4.42,2.63], tip:Vec3 = [.012,3.57,.28];
    const facets:[Vec3,Vec3,Vec3][] = [];
    function cover(p:Vec3,q:Vec3,r:Vec3,wood:Members) {
      facets.push([p,q,r]);
      copper.triangle(p,q,r);
      wood.triangle(drop(p,.181),drop(r,.181),drop(q,.181));
    }
    function canopy(p:Vec3,q:Vec3,u:Vec3,v:Vec3,n:number) {
      copper.quad(drop(p,.181),drop(q,.181),q,p);
      copper.strut(drop(p,.082),drop(q,.082),.076,4,.223);
      oak.strut(drop(p,.192),drop(q,.192),.067,4,.044);
      for(let i=0;i<n;i++) {
        const t=i/n, k=(i+1)/n;
        const a=mix(p,q,t),b=mix(p,q,k),c=mix(u,v,t),d=mix(u,v,k);
        const board=i%5===0 ? fir : edge;
        cover(a,b,c,board);
        if(u!==v) cover(c,b,d,board);
        const e=mix(a,b,.5), f=mix(c,d,.5);
        const last=mix(e,f,u===v ? .806 : .991);
        const start=mix(e,f,.012);
        fir.strut(drop(start,.295),drop(last,.295),.099,4,.287);
        if(i%3===1) {
          const [x,y,z]=mix(start,last,.493);
          box(lit,x,y-.443,z,.074,.037,.083);
        }
        if(i) copper.strut(a,c,.039,4,.066);
        // Split the midpoint seam where it crosses the triangulation.
        const mid = mix(b,c,.5);
        copper.chain([e,mid,f],.027,4,false,.045);
      }
    }
    canopy(nw,sw,left,right,18);
    canopy(sw,se,right,tip,15);
    canopy(se,low,tip,tip,10);
    canopy(high,ne,tip,tip,10);
    canopy(ne,nw,tip,left,15);
    glass.triangle(left,right,tip);
    facets.push([left,right,tip]);
    glass.triangle(tip,high,low);
    for (const [p,q] of [[left,right],[right,tip],[tip,left],[tip,low],[tip,high]]) {
      steel.strut(p,q,.09,4,.163);
      edge.strut(drop(p,.218),drop(q,.218),.146,4,.326);
    }
    for (const t of [.404,.713]) {
      const start=mix(left,right,t), end=mix(tip,right,(start[0]-tip[0])/(right[0]-tip[0]));
      steel.strut(start,end,.062,4,.112);
    }

    // Intersect each cladding course, column or glazing bar with its
    // triangle on the roof, including the dropped lip over the entrance.
    function soffit(x:number,z:number) {
      for(const [a,b,c] of facets) {
        const bx=b[0]-a[0], bz=b[2]-a[2], cx=c[0]-a[0], cz=c[2]-a[2];
        const det=bx*cz-cx*bz;
        const u=((x-a[0])*cz-(z-a[2])*cx)/det;
        const v=((z-a[2])*bx-(x-a[0])*bz)/det;
        if(u>=-1e-7 && v>=-1e-7 && u+v<=1.0000001)
          return a[1]+u*(b[1]-a[1])+v*(c[1]-a[1])-.155;
      }
      throw Error('Check Wangjiang 15 roof limits');
    }

    // A raised floating timber edge on a recessed subfloor. Keep the
    // three central steps and the parallel cycle path clear of furniture.
    box(shadow,0,-.131,-.008,15.52,.568,10.126);
    box(oak,.091,.213,.246,16.274,.197,11.667);
    box(fir,.098,.242,6.083,16.291,.164,.066);
    for(let j=0;j<65;j++) {
      const z=-5.565+(j+.5)*.179;
      const point=(x:number,z:number):Vec3=>[x,deck,z];
      const a=point(-8.036,z+.087),b=point(8.218,z+.087);
      const c=point(8.218,z-.087),d=point(-8.036,z-.087);
      fir.quad(a,b,c,d);
      oak.quad(drop(a,.033),drop(b,.033),b,a);
      oak.quad(drop(c,.033),drop(d,.033),d,c);
    }
    box(cream,-1.283,.327,-.322,2.49,.046,9.945);
    for (let j=0;j<3;j++) {
      const h=deck-.107*(j+1);
      const foot=-.41-j*.003;
      box(oak,-1.272,(h+foot)/2,6.239+j*.308,1.778-.009*j,h-foot,.318);
      box(fir,-1.272,h-.017,6.404+j*.308,1.807,.043,.059);
    }

    // Raking Douglas fir walls. The back of the lounge also carries the
    // bookshelves. Leave the covered central corridor open at both ends.
    function boards(p:Point,q:Point,base=deck) {
      const w=length(p,q),n=Math.ceil(w/.149);
      const dx=(q[1]-p[1])/w,dz=(p[0]-q[0])/w;
      const at=(u:number,h:number,t:number):Vec3=>[
        p[0]+(q[0]-p[0])*u+dx*t,h,p[1]+(q[1]-p[1])*u+dz*t];
      const top=(u:number)=>soffit(...between(p,q,u));
      for(let j=0;j<n;j++) {
        const lo=j/n,hi=(j+1)/n,yl=top(lo),yh=top(hi);
        const l=lo+.014/n,r=hi-.014/n;
        oak.quad(at(lo,base,.039),at(lo,yl,.039),at(hi,yh,.039),at(hi,base,.039));
        const tint=j%9===1 ? edge : fir;
        tint.quad(at(l,base,.053),at(l,yl,.053),at(r,yh,.053),at(r,base,.053));
        fir.quad(at(hi,base,-.052),at(hi,yh,-.052),at(lo,yl,-.052),at(lo,base,-.052));
      }
      oak.quad(at(0,base,-.052),at(0,top(0),-.052),at(0,top(0),.053),at(0,base,.053));
      oak.quad(at(1,base,.053),at(1,top(1),.053),at(1,top(1),-.052),at(1,base,-.052));
      if(base>deck) edge.quad(at(0,base,.053),at(0,base,-.052),at(1,base,-.052),at(1,base,.053));
    }
    boards([passage,river],[outer,diagonal(outer)]);
    boards([outer,diagonal(outer)],[outer,-5.081]);
    boards([outer,-5.081],[passage,-5.081]);
    boards([passage,-5.081],[passage,-1.926]);
    boards([passage,-1.926],[passage,.386],deck+2.185);
    boards([passage,.386],[passage,river]);
    boards([-3.403,-2.492],[-3.403,1.257]);
    boards([0,rear],[lounge,rear]);
    boards([0,.36],[0,rear]);
    for (let i=0;i<3;i++) {
      const z=-3.297+1.43*i;
      box(oak,-.453,deck+1.082,z,.911,2.157,1.423);
      box(shadow,-.941,deck+.979,z,.099,1.929,1.32);
      box(cream,-1.016,deck+1.109,z,.071,1.305,1.186);
      box(lit,-1.052,deck+1.786,z,.064,.052,1.212);
      for(let j=0;j<4;j++) box(steel,-1.05,deck+.646+.277*j,z,.047,.046,1.197);
    }
    box(cream,-3.035,.342,-.736,1.078,.067,2.602);
    for(const z of [-1.919,.383]) box(steel,-2.479,deck+1.094,z,.173,2.212,.079);
    box(steel,passage,deck+2.209,-.77,.142,.095,2.317);
    for (const z of [-.746,-.521]) box(steel,-3.335,deck+1.152,z,.069,.304,.065);

    // Six full-height panes under the upturned fascia, with a clear
    // corner return and a door opening onto the passage.
    function glazing(p:Point,q:Point,n:number,door=-1) {
      const point=(i:number,y:number):Vec3=>{
        const [x,z]=between(p,q,i/n);
        return [x,y,z];
      };
      for(let i=0;i<=n;i++) {
        const [x,z] = between(p,q,i/n), top = soffit(x,z);
        const a=point(i,top);
        const corner = i===0 || i===n;
        if(!(i===0 && x===lounge) && !(i===n && x===0))
          steel.strut(point(i,deck-.008),a,corner ? .087 : .041,4,.082);
        if (i===n) continue;
        const b=point(i+1,soffit(...between(p,q,(i+1)/n)));
        const sill=i===door ? deck+2.203 : deck+.048+(n-6)*.002;
        glass.quad(point(i,sill),a,b,point(i+1,sill));
        steel.strut(point(i,sill),point(i+1,sill),.081,4,.071);
        steel.strut(a,b,.085-.002*(i%2),4,.118);
      }
    }
    glazing([0,river],[lounge,river],6);
    glazing([lounge,river],[lounge,rear],8);
    glazing([0,.36],[0,river],3,1);
    const bench = localFace((outer+passage)/2,diagonal((outer+passage)/2),Math.atan2(-1.2,5.3));
    panel(g,bench,[5.509,.071,.414],[0,deck+.417,.231],fir.material);
    for (const x of [-2.31,-1.16,0,1.16,2.31]) {
      panel(g,bench,[.081,.384,.303],[x,deck+.195,.158],oak.material);
    }
    box(fir,3.329,deck+.407,4.075,5.54,.073,.397);
    box(fir,6.319,deck+.41,.08,.422,.074,8.373);
    for(let i=0;i<5;i++) {
      box(steel,.953+1.204*i,deck+.191,4.073,.063,.401,.29);
      box(steel,6.314,deck+.192,-3.354+1.771*i,.291,.412,.061);
    }
    // Reading counter, four shared tables and a low line of library stacks.
    box(oak,3.032,deck+.739,3.412,5.817,.069,.513);
    for(let i=0;i<6;i++) box(steel,.534+i,deck+.36,3.449,.066,.731,.374);
    for(const x of [2.527,4.811]) for(const z of [-1.359,1.168]) {
      box(edge,x,deck+.735,z,1.333,.069,.721);
      for (const s of [-1,1]) {
        box(steel,x+s*.513,deck+.357,z,.051,.722,.579);
        for(const u of [-.354,.354]) {
          const cx=x+u, cz=z+s*.668;
          box(oak,cx,deck+.431,cz,.409,.067,.403);
          box(fir,cx,deck+.691,cz+s*.177,.398,.143,.056);
          for (const hand of [-1,1]) {
            box(shadow,cx+hand*.151,deck+.333,cz+s*.155,.036,.678,.041);
            box(shadow,cx+hand*.151,deck+.207,cz-s*.142,.042,.423,.043);
          }
        }
      }
    }
    box(oak,3.91,deck+.866,rear+.116,4.181,1.735,.289);
    for(let i=0;i<=4;i++) {
      box(edge,3.893,deck+.094+.409*i,rear+.335,4.242,.047,.242);
      if (i===4) break;
      for(let j=0;j<11;j++) {
        const height=.201+((i*7+j*3)%5)*.03;
        box([cream,copper,shadow,fir][(i*5+j*7)%4],2.137+j*.348,deck+.115+.409*i+height/2,
          rear+.327,.279,height,.175);
      }
    }
    for (const x of [.88,3.676,5.769]) {
      const y=soffit(x,-.167);
      steel.strut([x,y,-.167],[x,2.935,-.167],.028,4);
      box(lit,x,2.917,-.167,.843,.062,.136);
    }

    // The photographed plaque is mounted on the angled wooden wall at
    // the left of the passage. Use the shared typeface at its physical size.
    panel(g,bench,[1.253,.345,.043],[1.941,deck+1.695,.07],shadow.material);
    panel(g,bench,[.611,.331,.032],[2.249,deck+1.696,.096],cream.material);
    function label(text:string,y:number,pitch:number) {
      [...text].forEach((ch,i)=>{
        const glyph = new THREE.ShapeGeometry(font.generateShapes(ch,1),1);
        glyph.computeBoundingBox();
        const bounds=glyph.boundingBox!,size=bounds.getSize(new THREE.Vector3());
        const centre=bounds.getCenter(new THREE.Vector3()), k=Math.min(pitch*.931/size.x,.104/size.y);
        glyph.translate(-centre.x,-centre.y,0).scale(k,k,1);
        const indices=glyph.getIndex()!, p=glyph.attributes.position, valid:number[]=[];
        for(let j=0;j<indices.count;j+=3) {
          const a=indices.getX(j), b=indices.getX(j+1), c=indices.getX(j+2);
          const x=(q:number)=>p.getX(q)-p.getX(a), y=(q:number)=>p.getY(q)-p.getY(a);
          if(Math.abs(x(b)*y(c)-x(c)*y(b))>.0000016) valid.push(a,b,c);
        }
        // Short returns on exposed stroke edges key the raised lettering
        // into the plaque, retaining the counters of the smaller glyphs.
        const edges=new Map<string,[number,number]>();
        const key=(a:number,b:number)=>a+','+b;
        for(let j=0;j<valid.length;j+=3) for(let k=0;k<3;k++) {
          const a=valid[j+k], b=valid[j+(k+1)%3];
          if(!edges.delete(key(b,a))) edges.set(key(a,b),[a,b]);
        }
        const at=(j:number,d:number)=>bench(1.622+pitch*(i-(text.length-1)/2)+p.getX(j),deck+y+p.getY(j),d);
        for(const [a,b] of edges.values()) cream.quad(at(a,.087),at(b,.087),at(b,.098),at(a,.098));
        glyph.setIndex(valid);
        onFace(g,bench,glyph.translate(1.622+pitch*(i-(text.length-1)/2),deck+y,.098),cream.material);
      });
    }
    label('15号',1.762,.129);
    label('望江驿',1.626,.154);
    for(const x of [2.098,2.232]) {
      panel(g,bench,[.037,.122,.018],[x,deck+1.668,.117],shadow.material);
      panel(g,bench,[.046,.046,.021],[x,deck+1.769,.119],copper.material);
    }
    panel(g,bench,[.142,.026,.018],[2.423,deck+1.701,.118],shadow.material);
    for(const sign of [-1,1]) shadow.strut(bench(2.502,deck+1.701,.118),
      bench(2.447,deck+1.701+sign*.054,.118),.022);
    for(const m of [copper,fir,edge,oak,steel,shadow,cream,glass,lit]) m.flush();
    const building=group();
    for(const mesh of building.children as THREE.Mesh[]) mesh.geometry.rotateY(-axis);
    return building;
  },
};
