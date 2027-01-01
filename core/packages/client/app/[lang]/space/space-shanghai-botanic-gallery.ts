import { DoubleSide } from 'three';
import { block, type Point } from './space-shanghai-block';
import { galleryLine, galleryPiers } from './space-shanghai-botanic-gallery-plan';
import { northPark } from './space-shanghai-botanic-north-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

const origin:Point=[804,299];
type Section=typeof galleryLine[number];
function at(p:Point,h:number):Vec3 { return [p[0]-origin[0],h+.65,p[1]-origin[1]]; }

function buildDeck({g,finish}:ReturnType<typeof block>) {
  const top=new Members(g,finish('Pale blue aggregate',0xa0b4b6,.07,.88,.064));
  const web=new Members(g,finish('Folded steel edge',0xe1e4df,.24,.46,.055));
  const rib=new Members(g,finish('Tapered column',0xb2b7af,.31,.52,.048));
  const curb=new Members(g,finish('Brushed aluminium',0x909894,.45,.43));
  const rail=new Members(g,finish('Timber rail',0x926549,.03,.6,.047));
  const led=new Members(g,finish('Recessed path light',0xffd9a1,.08,.32,.52));
  const screen=new Members(g,finish('Woven infill',0xb3bfbd,.52,.46));
  for(const m of [screen,web,led]) m.material.side=DoubleSide;

  const pt=(s:Section,f:number,y:number):Vec3=>at([
    s.p[0]+f*(s.right[0]-s.p[0]),s.p[1]+f*(s.right[1]-s.p[1]),
  ],s.y+y);

  for(let i=1;i<galleryLine.length;i++) {
    const a=galleryLine[i-1],b=galleryLine[i];
    top.quad(pt(a,-1,0),pt(a,1,0),pt(b,1,0),pt(b,-1,0),0,a.at,3.45,b.at);
    web.quad(pt(a,-.63,-.415),pt(b,-.63,-.415),pt(b,.63,-.415),pt(a,.63,-.415));
    if (Math.max(a.y,b.y)<.83) {
      for (const side of [-.62,.62]) web.quad(pt(a,side,-.413),pt(b,side,-.413),
        pt(b,side,-1.67),pt(a,side,-1.67));
    } else if (a.y<1.75 && i%4===0) {
      rib.strut(at(a.p,-.84),at(a.p,a.y-.41),.42,8);
    }
    for(const side of [-1,1]) {
      const join=(m:Members,u:number,y:number,v:number,z:number)=>
        m.quad(pt(a,u*side,y),pt(b,u*side,y),pt(b,v*side,z),pt(a,v*side,z));
      join(web,1,0,1,-.16);
      join(web,1,-.16,.63,-.415);
      curb.strut(pt(a,side*.971,.058),pt(b,side*.971,.058),.098,4,.128);
      rail.strut(pt(a,side*.969,1.135),pt(b,side*.969,1.135),.097,4,.068);
      join(led,.949,1.082,.949,1.103);
      join(led,.94,.078,.94,.113);
      for(let j=0;j<5;j++) join(screen,.971,.254+.172*j,.971,.267+.172*j);
      const n=Math.max(1,Math.round((b.at-a.at)/1.65));
      for(let j=0;j<n;j++) {
        const u=pt(a,side*.971,.095),v=pt(b,side*.971,.095);
        const p=u.map((x,k)=>x+(v[k]-x)*j/n) as Vec3;
        curb.strut(p,[p[0],p[1]+1.018,p[2]],.046,4,.062);
      }
      if(i===galleryLine.length-1) curb.strut(pt(b,side*.971,.095),pt(b,side*.971,1.11),.046);
    }
  }
  for (const s of galleryPiers) {
    rib.strut(at(s.p,-.84),at(s.p,s.y-.42),.45,10);
    for (const side of [-1,1]) {
      rib.strut(at(s.p,s.y-1.47),pt(s,side*.571,-.38),.191,6);
    }
  }
  for(const m of [top,web,rib,curb,rail,led,screen])m.flush();
}

export const gallerySite:ShanghaiSite={
  key:'huabinBotanicGallery',ways:[],requires:[163798693],
  build(lots,material) {
    const plot=block('North garden canopy walk',northPark(origin),lots,material);
    buildDeck(plot);
    return plot.group();
  },
};
