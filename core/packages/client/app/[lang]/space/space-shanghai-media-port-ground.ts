import { boxOffice, bridgeTop, cinema, crossingPiers, eastColumns, eastPlaza, forecourt, foyer, gardenBeds, gateSquare, lowerColumns, mediaOrigin, mediaStairHeight, northOffice, pavement, plaza, riverOffice, onMediaStairs, standards, upper, upperEast, upperNorth, upperSouth, wells } from './space-shanghai-media-port-plan';
import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import {gateBeds,gateLamps,millCourt,millNorth,factoryGrade} from './space-shanghai-gate-m-plan';
import {quayFoot} from './space-shanghai-gate-m-river-plan';
import { northDeck, northStair, northGallery, northShops, northBeds, northUpper } from './space-shanghai-gate-m-north-plan';
import { siloCourt, siloFloor, siloFoot } from './space-shanghai-gate-m-silo-plan';

const datum=-.65;
const [ox,oz]=mediaOrigin;
const atWorld=(ring:Plan):Plan=>ring.map(([x,z])=>[x+ox,z+oz]);
export const mediaCinemaLot='way/'+cinema;
export const cinemaGround=atWorld(boxOffice);
const towers=['way/'+northOffice,'way/'+riverOffice,'way/865171647'];
export const nearMediaPort=(x:number,z:number)=>x>=ox-90&&x<=ox+299&&z>=oz-176&&z<=oz+220;
const northIds = new Set(millNorth.map(id => 'way/' + id));
const gateFloor = [...northShops, ...siloFloor].map(atWorld);
const edges=[upperEast,upperNorth,upperSouth,eastPlaza.slice(0,2),eastPlaza.slice(2)];
const posts=[...lowerColumns,...eastColumns];
const high=datum+upper;
const topRail=high+1.16;
const pierSize=.69;

function byEdge(ring:Plan,x:number,z:number,r:number,closed=true) {
  let [a,b]=closed?ring[ring.length-1]:ring[0];
  for(let i=closed?0:1;i<ring.length;i++) {
    const [c,d]=ring[i];
    if(x>Math.min(a,c)-r&&x<Math.max(a,c)+r&&z>Math.min(b,d)-r&&z<Math.max(b,d)+r){
      const u=c-a,v=d-b,t=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));
      if((x-a-t*u)**2+(z-b-t*v)**2<r*r)return true;
    }
    a=c;b=d;
  }
  return false;
}
const nearPost=([a,b]:Point,x:number,z:number,r:number)=>(x-a)**2+(z-b)**2<r*r;

// Two stacked public routes occupy the same XZ. Use the previous foot
// elevation to stay on one of them, independent of the loaded mesh LOD.
// Stair height and raised obstacles are queried by jump as well as walk.
export class MediaPortGround {
  private readonly offices:Plan[];
  private readonly hasGate: boolean;
  constructor(polygons:ShanghaiPolygon[], private contains:(ring:Plan,x:number,z:number)=>boolean) {
    this.offices=polygons.filter(p=>towers.includes(p.id)).map(p=>p.points.map(([x,z])=>[x-ox,z-oz] as Point));
    this.hasGate=polygons.filter(p=>northIds.has(p.id)).length===northIds.size;
  }
  // Index once alongside the surrounding streets. The old joined
  // footprints sealed both the market lane and the silo colonnade.
  indexGate(add:(polygon:ShanghaiPolygon)=>void) {
    if(!this.hasGate)return;
    gateFloor.forEach((points,i)=>add({id:'gate-m/'+i,kind:'building',points}));
    return northIds;
  }
  surface(wx:number,wz:number,previous:number|undefined,allowCrossing:boolean) {
    const x=wx-ox,z=wz-oz;
    if(this.hasGate && x>132 && z< -65) {
      const step=northStair(x,z);
      if(step!==undefined)return datum+step;
      if(previous!==undefined && previous>datum+northGallery-.53 && northDeck.some(p=>this.contains(p,x,z))) {
        if(!allowCrossing && northUpper.some(p=>this.contains(p,x,z)||byEdge(p,x,z,.19)))return null;
        return datum+northGallery;
      }
      if(!allowCrossing && northBeds.some(p=>nearPost(p,x,z,.345)))return null;
    }
    if(this.hasGate && z>=83 && x>=65 && x<=204) {
      const silo=siloFoot(x,z,allowCrossing,previous===undefined?undefined:previous-datum);
      if(silo!==undefined)return silo===null?null:datum+silo;
      if(this.contains(siloCourt,x,z))return datum+factoryGrade;
    }
    const tread=mediaStairHeight(x,z);
    if(tread!==undefined)return datum+tread;
    if(previous===undefined||previous>=high-1.05) {
      const bridge=bridgeTop(x,z);
      if(bridge!==undefined)return allowCrossing?high:datum+bridge;
      if(this.contains(plaza,x,z)||this.contains(eastPlaza,x,z)){
        for(const hole of wells){
          if(!allowCrossing&&byEdge(hole,x,z,.178))return topRail;
          if(this.contains(hole,x,z))return datum+pavement;
        }
        if(allowCrossing)return high;
        if(edges.some(edge=>byEdge(edge,x,z,.172,false)))return topRail;
        if(this.contains(foyer,x,z)||byEdge(foyer,x,z,.205))return null;
        if(this.offices.some(ring=>this.contains(ring,x,z)||byEdge(ring,x,z,.273)))return null;
        if(standards.some(p=>nearPost(p,x,z,.224)))return null;
        for(const [a,b,r] of gardenBeds) {
          const d=(x-a)**2+(z-b)**2;
          if(d<.34**2)return null;
          if(d<(r+.11)**2)return high+.475;
        }
        return high;
      }
    }
    if(this.contains(forecourt,x,z))return datum+pavement;
    if(x>94&&(this.contains(gateSquare,x,z)||this.contains(millCourt,x,z))){
      const quay=quayFoot(x,z,allowCrossing);
      if(quay!==undefined)return quay===null?null:datum+quay;
      if(!allowCrossing)for(const tree of gateBeds) {
        if(nearPost(tree,x,z,.34))return null;
        if(nearPost(tree,x,z,1.103))return datum+factoryGrade+.357;
      }
      return datum+factoryGrade;
    }
  }
  obstructed(wx:number,wz:number,y:number,r:number) {
    const x=wx-ox,z=wz-oz;
    if(y>high-1.05)return false;
    if(r>.16&&onMediaStairs(x,z,r))return true;
    if(x>94&&(gateLamps.some(p=>nearPost(p,x,z,r+.092))||(r>.16&&gateBeds.some(p=>nearPost(p,x,z,r+1.061)))))return true;
    if(posts.some(p=>nearPost(p,x,z,r+.472)))return true;
    for(const {foot:[a,b]} of crossingPiers) {
      const u=Math.max(0,Math.abs(x-a)-pierSize),v=Math.max(0,Math.abs(z-b)-.927);
      if(u*u+v*v<r*r)return true;
    }
    return false;
  }
}
