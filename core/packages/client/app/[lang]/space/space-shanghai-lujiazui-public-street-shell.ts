import type { Material } from 'three';
import { ribbon } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { AvenueKit } from './space-shanghai-lujiazui-public-street-kit';
import type { Section } from './space-shanghai-lujiazui-public-street-route';

type Strip=(s:Section)=>Vec3;
export function reveal(s:Section) {
  const wave=.421*Math.sin(s.s*.473)+.119*Math.sin(s.s*1.14);
  const center=1.878+s.k*wave;
  const half=.527+.192*Math.sin(s.s*.763)*s.k;
  return [center-half,center+half];
}

// Cross sections share every boundary vertex. In particular the ceiling
// slot meanders independently of the floor and never borrows the side wall.
export function shell(k:AvenueKit,stations:Section[],entry:number,exit:number) {
  const {g,m}=k;
  const band=(mat:Material,a:Strip,b:Strip)=>ribbon(g,stations.map(a),stations.map(b),mat);
  const river=(t:number):Strip=>q=>{
    const drift=q.k*(.47*Math.cos(q.s*.211)+.26*Math.sin(q.s*.317));
    const half=q.width*(.507+.036*Math.cos(q.s*.331));
    return q.face(drift+half*t,0);
  };
  band(m.pearl,q=>q.face(-q.width,0),river(-1));
  const cuts=[-1,-.76,-.29,.087,.566,1];
  for(let i=0;i<5;i++) band(m.blue[i],river(cuts[i]),river(cuts[i+1]));
  band(m.pearl,river(1),q=>q.face(q.width,0));
  for(const x of [0,.078,.156]) {
    const line=(w:number):Strip=>q=>q.face(q.width-.68-q.k*.636+x+w,.005);
    band(m.coffee,line(0),line(.035));
  }
  for(const side of [-1,1]) {
    const wall=(mat:Material,lower:Strip,upper:Strip)=>side>0?band(mat,lower,upper):band(mat,upper,lower);
    const at=(inset:number,h:number):Strip=>q=>q.face(side*(q.width-inset),h);
    const cornice=(inset:number,h:number):Strip=>q=>q.face(side*(q.width-inset),q.h-h);
    const deck=(inset:number,h:number):Strip=>q=>q.face(q.mid+side*(q.shell+inset),q.h-h);
    const lower=(mat:Material,a:Strip,b:Strip)=>{
      if(side<0) return wall(mat,a,b);
      for(const rows of [stations.slice(0,entry+1),stations.slice(exit)]) ribbon(g,rows.map(a),rows.map(b),mat);
    };
    lower(m.nickel,at(0,0),at(.011,.072));
    lower(m.halo,at(.011,.072),at(.014,.119));
    lower(m.plaster,at(.014,.119),at(.041,.208));
    if(side===-1) {
      const edge=(j:number,x:number,h:number):Strip=>q=>q.face(-q.width+x,reveal(q)[j]+h);
      wall(m.nacre,at(.041,.208),edge(0,.063,-.13));
      wall(m.plaster,edge(0,.063,-.13),edge(0,.098,-.05));
      wall(m.halo,edge(0,.098,-.05),edge(0,.092,-.012));
      wall(m.bronze,edge(0,.092,-.012),edge(0,-.155,.061));
      wall(m.coffee,edge(0,-.155,.061),edge(1,-.155,-.058));
      wall(m.bronze,edge(1,-.155,-.058),edge(1,.082,.012));
      wall(m.halo,edge(1,.082,.012),edge(1,.086,.051));
      wall(m.plaster,edge(1,.086,.051),cornice(.069,.841));
    } else {
      lower(m.tile,at(.041,.208),cornice(.057,.841));
    }
    // A tangent return at the top of the grotto-like plaster edge.
    wall(m.plaster,cornice(side<0?.069:.057,.841),cornice(.114,.527));
    wall(m.plaster,cornice(.114,.527),cornice(.23,.29));
    wall(m.plaster,cornice(.23,.29),cornice(.443,.112));
    wall(m.plaster,cornice(.443,.112),cornice(.73,.026));
    wall(m.plaster,cornice(.73,.026),cornice(.89,0));
    wall(m.plaster,cornice(.89,0),deck(.111,0));
    wall(m.nickel,deck(.111,0),deck(.067,.027));
    const hues=[m.halo,m.lamp,m.cool,m.mauve,m.halo,m.jade,m.lamp,m.halo,m.cool,m.lamp];
    for(let i=0;i<hues.length;i++) {
      const first=Math.floor(i*(stations.length-1)/hues.length),last=Math.floor((i+1)*(stations.length-1)/hues.length);
      const rows=stations.slice(first,last+1);
      const a=rows.map(deck(.067,.027)),b=rows.map(deck(0,-.037));
      ribbon(g,side<0?b:a,side<0?a:b,hues[i]);
    }
    wall(m.nickel,deck(0,-.037),deck(0,-.084));
  }
  // Staggered aluminium triangles in the recessed ceiling cassette.
  const head=(fraction:number):Strip=>q=>q.face(q.mid+q.shell*fraction,q.h+.084);
  band(m.canopy,head(1),head(-1));
  for(let j=1;j<6;j++) {
    const path=(w:number):Strip=>q=>q.face(q.mid+q.shell*(j/3-1)+w,q.h+.066);
    band(m.nickel,path(.011),path(-.011));
  }
  for(const sign of [-1,1]) {
    for(let lane=0;lane<6;lane++) {
      const mesh=(w:number):Strip=>q=>{
        const t=q.index%2;
        return q.face(q.mid+q.shell*((lane+t*sign+(sign<0?1:0))/3-1)+w,q.h+(sign<0?.057:.061));
      };
      band(m.nickel,mesh(.012),mesh(-.012));
    }
  }
}

