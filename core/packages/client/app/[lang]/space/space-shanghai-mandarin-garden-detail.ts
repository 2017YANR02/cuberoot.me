import { between, front, length, localFace, offsetPoint, panel, planPoint, wordmark, type Face, type Plan, type Point } from './space-shanghai-block';
import type { CivicWorks } from './space-shanghai-civic';
import { member, spanDeck } from './space-shanghai-walkway';
import { shrub } from './space-shanghai-furnishing';
import { border, lantern } from './space-shanghai-mandarin-garden-detail-beds';
import { gardenQuay } from './space-shanghai-mandarin-garden-detail-quay';
import { loungeTerrace } from './space-shanghai-mandarin-garden-detail-terrace';
import garden from './space-shanghai-riverside-bank-plan.json';

// Use the bronze plates already inset in the two dark stone water walls.
// The front edge runs from corner 3 to 2 on each original plate.
function address({g,surface,font}:CivicWorks) {
  for (const [m,h,,row] of garden.slabs) {
    if (m!=='bronze-metal' || typeof h!=='number' || !Array.isArray(row)) continue;
    const f=front([row[4],row[5]],[row[6],row[7]]);
    const ink=surface('off-white-paint');
    wordmark(g,f,font,'上海浦东文华东方酒店',[0,h-.161,.003],1.932,.151,ink,{depth:.012,weight:0,curveSegments:2});
    wordmark(g,f,font,'MANDARIN ORIENTAL',[0,h-.337,.003],1.623,.083,ink,{depth:.01,weight:0,curveSegments:2});
    panel(g,f,[2.614,.016,.047],[0,h+.01,.015],surface('warm-linear'));
  }
}

function directionSign({g,surface,font}:CivicWorks, f: Face) {
  const metal=surface('charcoal'), ink=surface('off-white-paint');
  panel(g,f,[1.47,.132,.356],[0,.102,0],surface('charcoal'));
  for(const x of [-.573,.573])panel(g,f,[.072,1.265,.083],[x,.737,0],metal);
  panel(g,f,[1.414,.581,.087],[0,1.148,0],metal);
  panel(g,f,[1.474,.048,.136],[0,1.456,0],surface('bronze-edging'));
  panel(g,f,[1.393,.016,.027],[0,1.426,.058],surface('warm-linear'));
  wordmark(g,f,font,'滨江步道',[-.125,1.234,.047],.727,.146,ink,{depth:.008,weight:0,curveSegments:2});
  wordmark(g,f,font,'RIVERSIDE',[-.125,1.02,.047],.681,.081,ink,{depth:.008,weight:0,curveSegments:2});
  member(g,ink,f(.331,1.155,.058),f(.594,1.155,.058),.018,.025);
  for(const h of [1.049,1.261])member(g,ink,f(.471,h,.06),f(.598,1.155,.06),.021,.024);
}

// Centre line of OSM 965030436, cut at the Binjiang Avenue kerb and the
// curved approach to the drop-off. Preserve the original paving, hedge,
// tall lamps, canopy and the overhead 965030437 hotel-to-club walkway.
function gardenPath(site:CivicWorks, local:(x:number,z:number)=>Point) {
  const {g,surface}=site;
  const path:Plan=[local(316.6,833.24),local(322.1,850.6),local(325.6,858.5),
    local(330.2,865.4),local(336.9,874.9),local(343.3,883.3),local(352.54,895.23)];
  // Avoid the ashlar shader on ground-level stone. It applies the tower
  // floodlight wash to every surface sharing that finish, even at grade.
  const stone=surface('light-concrete'), dark=surface('charcoal');
  const station=(i:number,offset:number,y:number) => {
    const [x,z]=offsetPoint(path,i,offset);
    return [x,y,z] as [number,number,number];
  };
  const outer=[3.57,3.58,3.63,3.84,4.17,4.23,4.26];
  const strip=(a:number,b:number[],h:number,name:string) => spanDeck(g,surface(name),
    path.map((_,i)=>station(i,a,h)),path.map((_,i)=>station(i,b[i],h)),h+.367);
  strip(1.4,outer,.052,'dark-turf');
  strip(1.403,outer.map(()=>1.552),.136,'pale-grey-granite');
  strip(-1.397,outer.map(()=>-1.251),.037,'charcoal');
  strip(-3.021,outer.map(()=>-1.399),.029,'pale-pavers');

  for(let i=1;i<path.length;i++) {
    const a=path[i-1], b=path[i];
    const dir=Math.atan2(b[1]-a[1],b[0]-a[0]);
    const f=localFace(...a,dir);
    const width=length(a,b);
    const n=Math.max(2,Math.round(width/2.75));
    for(let j=0;j<n;j++){
      const u=width*(j+.5)/n;
      panel(g,f,[.038,.015,2.604],[u,.026,.058],dark);
      if (j%2===0) {
        const x=u-.202;
        panel(g,f,[.286,.013,.152],[x,.028,-1.075],stone);
        for (let k=0; k<5; k++) panel(g,f,[.023,.012,.113],[x+(k-2)*.053,.035,-1.075],dark);
      }
    }
    if (i===3) continue;
    const count=Math.floor(width/1.163);
    for(let j=0;j<count;j++){
      const u=(j+.5)*width/count;
      const size=.378+.182*Math.sin((j+1)*4.256+i*.453);
      const d=Math.min(outer[i-1],outer[i])-.688;
      const p=planPoint(f,u,d+.129*Math.sin(j*.65+i));
      shrub(site,p,.054+size*.539,size,j%4 ? 'low-shrub' : 'park-grass');
    }
    if(i===5) {
      const mark=localFace(...planPoint(f,6.775,2.178),dir+Math.PI);
      directionSign(site,mark);
    }
    if (i===1 || i===4 || i===6) {
      const u=i===1 ? 1.127 : 2.314;
      border(site,f,u,u+4.89,2.185,.052,i);
      lantern(site,f,u-.344,2.078,.052);
    }
  }

  // The hotel apron slopes to .082 at its outer corner. Ease the narrow
  // return into that edge, without laying a second surface on the driveway.
  const route:Plan=[local(347.629,899.774),local(348.014,901.125),local(349.937,903.399),
    local(351.908,905.585),local(354.015,907.751),local(356.227,909.769),local(358.507,911.684),
    local(360.828,913.56),local(363.153,915.221)];
  for(let i=1; i<route.length;i++) {
    const f=front(route[i-1],route[i]);
    panel(g,f,[.042,.014,2.365],[0,.025,0],dark);
    if (i%2===0) {
      const p=between(route[i-1],route[i],.54);
      const angle=Math.atan2(route[i][1]-route[i-1][1],route[i][0]-route[i-1][0]);
      lantern(site,localFace(...p,angle),0,1.76,.072);
    }
  }
  const [x,z]=local(362.877,918.047);
  const [a,b]=local(364.78,914.898);
  const [c,d]=local(362.371,916.254);
  const [e,t]=local(363.998,914.255);
  spanDeck(g,stone,[[e,.033,t],[a,.225,b]],[[c,.033,d],[x,.081,z]],.433);
}

export function mandarinGardenDetails(site:CivicWorks) {
  const anchor=site.g.group.position;
  const local=(x:number,z:number):Point=>[x-anchor.x,z-anchor.z];
  address(site);
  gardenPath(site,local);
  loungeTerrace(site);
  gardenQuay(site);
}
