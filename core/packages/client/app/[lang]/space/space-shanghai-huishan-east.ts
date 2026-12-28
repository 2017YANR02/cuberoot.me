import * as THREE from 'three';
import { block, front, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { member, railing, spanDeck } from './space-shanghai-walkway';
import type { Vec3 } from './space-state';

// Source plan and elevations (metres): OSM contributors, huangpu.json,
// ways 71118583 and 656626149. The two open throats are shared with the
// city's continuous water mesh. The raised promenade and planted flood wall
// follow the design team's account of the shipping centre landscape:
// https://www.archina.com/index.php?a=show&g=works&id=7750&m=index
// The building follows the surveyed kinked footprint. Storey divisions,
// operating equipment, species, berth layout and lighting are estimates.
const pavilion = 1322937147;
const anchor: Point = [906, 205];
const local = ([x,z]:Point):Point => [x-anchor[0],z-anchor[1]];
const pt = (x:number,y:number,z:number):Vec3 => [x-anchor[0],y,z-anchor[1]];
const rnd = (i:number) => {
  const f = Math.sin(i*37.71+4.32)*10357.82;
  return f-Math.floor(f);
};

export const huishanEast: ShanghaiSite = {
  key: 'huishanEast', ways: [pavilion],
  build(lots, material, _font, _roads, map) {
    const {g, group, finish, outline} = block('Huishan East Marina',anchor,lots,material);
    const stone=finish('flamed granite',0xaeaea3,.06,.79,.065);
    const face=finish('tide-stained apron',0x635f57,.05,.86,.043);
    const rail=finish('brushed marine steel',0x9bacae,.71,.31,.074);
    const black=finish('fenders and mullions',0x242c32,.28,.62,.038);
    const wood=finish('seasoned timber',0x957152,.04,.71,.085);
    const bronze=finish('canopy bronze',0xb58d5d,.55,.36,.143);
    const red=finish('port markers',0xc93719,.14,.43,.8);
    const signal=finish('fairway green',0x5ce2bf,.14,.38,1.34);
    const amber=finish('recessed handrail lamps',0xffbf7c,.18,.35,2.25);
    const light=finish('under-canopy lights',0xffda9b,.12,.35,1.32);
    const glass=finish('blue-grey spandrel',0x344e5e,.61,.24,.189);
    const mist=finish('shaded louvres',0x746550,.21,.44,.28);
    const warm=finish('lounge windows',0xffcb8a,.07,.46,.817);
    const leaves=[finish('waxleaf',0x466335,.035,.92,.083),finish('camphor',0x294e35,.02,.93,.066)];
    const planter=finish('planted terrace',0x698248,.02,.94,.092);
    const plate=(f:Face,u:number,y:number,d:number,w:number,h:number,t:number,m:THREE.Material)=>
      member(g,m,f(u-w/2,y,d),f(u+w/2,y,d),t,h);
    const crest=.73;
    // Construct the actual revetment down below the waterline. Keep the
    // 15.7 m navigation opening, including a break in the basin wall.
    const bank=map!.find(p=>p.id==='way/71118583')!.points;
    const basin=map!.find(p=>p.id==='way/656626149')!.points;
    const start=bank.findIndex(p=>p[0]===798.2&&p[1]===234.2);
    if(start<0||bank[start+4][0]!==898.1||bank[start+5][0]!==913.8||basin[15][0]!==913.8)
      throw Error('Recheck the two banks of Huishan lock');
    const edges:Plan[]=[[[704,237.47],...bank.slice(start,start+5)],
      [...bank.slice(start+5,start+8),[1153,244.57]],
      [...basin.slice(15,-1),...basin.slice(0,15)]];
    const posts=new Set<string>();
    edges.forEach((run,k)=>{
      for(let i=1;i<run.length;i++){
        const a=local(run[i-1]),b=local(run[i]),f=front(a,b);
        const width=Math.hypot(a[0]-b[0],a[1]-b[1]);
        const along=(height:number,offset=0)=>[f(-width/2,height,offset),f(width/2,height,offset)];
        plate(f,0,-.825,0,width,2.91,.76,face);
        plate(f,0,crest-.067,0,width,.134,.924,stone);
        // The cyclist bridge crosses both lock walls here.
        const crossing=k<2&&width>43&&width<48;
        const deckSide=k===2&&a[1]<-27&&b[1]<-27;
        if(!crossing&&!deckSide)railing(g,rail,along(crest),1.09,2.31,undefined,posts);
        if(k===2) continue;
        const bays=Math.max(1,Math.round(width/6.65));
        for(let j=0;j<bays;j++){
          const u=width*((j+.5)/bays-.5);
          const v=width/bays;
          for(const side of [-1,1]){
            plate(f,u,.405,side*.398,v-.033,.39,.053,stone);
            if(v>3&&j%5!==1)plate(f,u,.563,side*.435,v*(.53+.29*rnd(j+i)),.063,.044,amber);
          }
          if(v>4){
            plate(f,u-v*.36,-.195,0,.43,1.05,1.08,black);
            for(const side of [-1,1])plate(f,u-v*.36,.141,side*.55,.26,.051,.027,wood);
          }
        }
      }
    });

    // Raised esplanades track the changing shoreline. The inland edge
    // grades down to the existing walking surface, with no apron across
    // the lock mouth. Top surfaces are slightly below the wall cap.
    const path = (line:Plan) => {
      const edge=(offset:number,y:number)=>line.map(([x,z])=>pt(x,y,z-offset));
      spanDeck(g,stone,edge(5.7,.705),edge(.39,.705),.89);
      spanDeck(g,stone,edge(12,.034),edge(5.7,.705),.19);
      for(let i=1;i<line.length;i++){
        const a=line[i-1], b=line[i],n=Math.round((b[0]-a[0])/2.1);
        for(let j=1;j<n;j++){
          const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n;
          member(g,face,pt(x,.705,z-5.62),pt(x,.705,z-.47),.018,.006);
        }
      }
    };
    path([[704,237.47],[798.2,234.2],[877.4,236.5]]);
    path([[918.2,238.1],[949,238.6],[1153,244.57]]);
    // Dedicated path across the lock follows cycleway 656626152.
    const span = (z:number) => [pt(888.1,.035,z),pt(896.3,.814,z+.11),
      pt(915.1,.814,z+.37),pt(923.7,.035,z+.49)];
    spanDeck(g,wood,span(183.4),span(187.84),.278);
    for(const z of [183.51,187.73]){
      const p=span(z);
      railing(g,rail,p,1.23,1.87);
      for(let i=1;i<p.length;i++)member(g,bronze,p[i-1].map((v,j)=>j===1?v-.24:v) as Vec3,
        p[i].map((v,j)=>j===1?v-.24:v) as Vec3,.21,.41);
      for(let i=0;i<10;i++){
        const x=896.9+1.9*i,at=z+.118+i*.026;
        member(g,amber,pt(x,.732,at),pt(x+1.21,.732,at+.016),.266,.079);
      }
    }
    for(const [x,m] of [[897.52,red],[913.22,signal]] as const){
      const z=222.63;
      g.box([.76,1.44,.82],pt(x,1.42,z),black);
      for(let l=0;l<3;l++)g.box([.77,.084,.83],pt(x,1.06+l*.42,z),stone);
      g.add(new THREE.CylinderGeometry(.112,.147,2.05,10),rail,pt(x,3.14,z));
      g.add(new THREE.CylinderGeometry(.23,.21,.46,12),m,pt(x,4.384,z));
      g.add(new THREE.CylinderGeometry(.24,.27,.086,12),black,pt(x,4.65,z));
    }
    // Floating timber fingers are inside the surveyed basin, clear of
    // the central channel. Guide piles continue down past the hulls.
    for(const [x,z,len] of [[945,169.2,38],[988.7,169.6,41]]){
      g.box([len,.334,2.42],pt(x,.42,z),wood);
      for(const s of [-1,1])g.box([len,.14,.094],pt(x,.398,z+s*1.213),black);
      for(let j=0;j<6;j++){
        const px=x+(j-2.5)*(len-2)/5,depth=Math.min(12.6,9.2+j*.92);
        g.box([1.07,.28,depth],pt(px,.446,z-1.21-depth/2),wood);
        g.add(new THREE.CylinderGeometry(.159,.18,4.25,10),rail,pt(px,-.19,z-.29));
        g.add(new THREE.CylinderGeometry(.174,.184,.159,10),light,pt(px,2.013,z-.29));
        for(let k=0;k<3;k++)g.box([1.079,.12,.37],pt(px,.391,z-2.43-(depth-2)*k*.5),black);
      }
    }
    // A continuous folded roof over the pavilion's individually glazed
    // bays. Glazing and mullions follow even the short, oblique returns.
    const ring=outline(pavilion);
    g.extrude({points:ring},-.4,1.01,face);
    g.extrude({points:ring},.61,10.92,glass);
    g.extrude({points:ring},11.53,.47,stone);
    sides(ring,(a,b,i,w)=>{
      const f=front(a,b), n=Math.max(1,Math.round(w/2.58));
      for(const h of [.88,6.023,11.38]){
        plate(f,0,h,.193,w,.344,.435,bronze);
        plate(f,0,h+.107,.435,w,.087,.069,light);
      }
      for(let j=0;j<n;j++){
        const bay=w/n,u=bay*(j+.5)-w/2;
        for(let floor=0;floor<2;floor++){
          const y=3.443+5.19*floor,key=i*101+17*floor+j;
          const color=rnd(key)<.345?glass:rnd(key+22)<.512?warm:mist;
          if(color!==glass)plate(f,u,y,.029,bay-.138,4.507,.076,color);
          plate(f,u,y+1.464,.11,bay,.104,.23,rail);
          plate(f,u-bay/2+.056,y,.135,.117,4.957,.317,black);
          if(rnd(key+8)>.51)for(let l=0;l<7;l++)plate(f,u,y+1.2-l*.15,.14,bay-.164,.065,.115,bronze);
          if(color===warm)plate(f,u,y-.923,.105,bay*.57,.56,.105,wood);
        }
      }
      if(w>6){
        plate(f,0,5.691,.82,w, .168,1.708,stone);
        for(let j=0;j<n;j++)plate(f,(j+.5)*w/n-w/2,5.585,1.025,.83,.073,.139,amber);
      }
    });

    // Vary the sizes of the clusters, with intermittent clearings in
    // front of the pavilion. Plant only inside surveyed planted strips.
    for(const [x0,end,z0] of [[742,842,210],[988,1014,196],[1073,1149,208]]){
      for(let i=0,x=x0;x<end;i++,x+=6.2+3.83*rnd(3*x)){
        const z=z0+4.21*Math.sin(x),h=4.88+4.2*rnd(x);
        const core=pt(x,h*.61,z);
        g.add(new THREE.CylinderGeometry(.109,.242,h*.65,8),wood,pt(x,h*.305,z));
        g.add(new THREE.DodecahedronGeometry(1,0).scale(2.9,1.28,1.73),planter,pt(x,.13,z));
        for(let j=0;j<5;j++){
          const t=2.4*j+x,reach=j*.572,rad=1.4+rnd(t);
          const crown=pt(x+Math.cos(t)*reach,h-.58*j,z+Math.sin(t)*reach);
          g.beam(core,crown,.116,wood,.116,true);
          g.add(new THREE.DodecahedronGeometry(1,0).scale(rad,rad*1.18,rad*.96).rotateY(t),leaves[(i+j)%2],crown);
        }
        if(i%3===0){
          g.box([.21,3.45,.22],pt(x,1.723,z+3),black);
          g.box([.315,.547,.321],pt(x,3.71,z+3),warm);
          g.box([.415,.087,.411],pt(x,4.01,z+3),rail);
        }
      }
    }
    return group();
  },
};
