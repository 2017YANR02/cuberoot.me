import * as THREE from 'three';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, corners, front, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass, reflectivePool } from './space-shanghai-glass';
import { curtain } from './space-shanghai-curtain';
import { Members } from './space-shanghai-tower-members';

export type Plate = { y:number[]; xz:number[][]; hole?:number[][] };
export function apartments(name:string, anchor:Point,lots:Lot,material:MaterialFactory) {
  const site=block(name,anchor,lots,material);
  const {g,finish}=site;
  const light=finish('champagne downlights',0xffda99,.32,.36,2.27);
  const stone=exteriorFinish(finish('limestone',0xdacfb9,.059,.53,.036),'ashlar');
  const plaster=finish('warm porcelain',0xe8e4dc,.115,.486,.069);
  const alloy=finish('satin silver',0xb4b8b7,.516,.347,.077);
  const dark=finish('manganese bronze',0x3b3936,.482,.322,.036);
  const rail=architecturalGlass(finish('glass guard',0xa4bfbe,.422,.178,.001));
  const windows=curtain(finish('recessed glazing',0x697d89,.48,.203,.001),'apartment');
  const cladding=curtain(finish('upper return',0x657d8a,.375,.195,.001),'bluecap');
  const foyer=curtain(finish('lobby glass',0x8b999b,.499,.207,.001),'foyer');
  const timber=exteriorFinish(finish('balcony boards',0x907153,.093,.67,.069),'timber');
  const shade=exteriorFinish(finish('sunshade',0x7f8484,.46,.374,.058),'louvre');
  const concrete=finish('plant screen',0xaaa79e,.149,.635,.044);
  const surface={light,stone,plaster,alloy,dark,rail,windows,cladding,foyer,timber,shade,concrete};
  const bars={
    trim:new Members(g,alloy),post:new Members(g,dark),lamp:new Members(g,light),
    white:new Members(g,plaster),skin:new Members(g,windows),glass:new Members(g,rail),
    cap:new Members(g,cladding),
  };
  function slab(p:Plate,m:THREE.Material) {
    const [lo,hi]=p.y;
    const points=corners(p.xz as Plan);
    const holes=p.hole?[corners(p.hole as Plan)]:[];
    g.extrude({points,holes},lo,hi-lo,m);
  }
  function build(){
    for(const batch of Object.values(bars))batch.flush();
    return site.group();
  }
  return {...site,...surface,...bars,slab,build};
}
export type Apartments=ReturnType<typeof apartments>;

// The endpoints arrive in survey order. Keep the original ordering for
// balconies and setbacks, reversing only the outside face when necessary.
export function outside(a:Point,b:Point,n:number[]):Face {
  return (b[1]-a[1])*n[0]>(b[0]-a[0])*n[1]?front(a,b):front(b,a);
}

export function sheet(m:Members,f:Face,lo:number,hi:number,left:number,right:number,out:number,
  u=0,v=0,x=1,y=1) {
  if (hi-lo<.001||right-left<.001)return;
  m.quad(f(right,lo,out),f(right,hi,out),f(left,hi,out),f(left,lo,out),x,v,u,y);
}

export function edgeStrip(m:Members,f:Face,width:number,y:number,out:number,depth:number,height:number){
  m.strut(f(-width/2,y,out),f(width/2,y,out),depth,4,height);
}

export function apartmentPool(k:Apartments){
  return reflectivePool(k.finish('pool water',0x257e83,.4,.175,.001));
}
