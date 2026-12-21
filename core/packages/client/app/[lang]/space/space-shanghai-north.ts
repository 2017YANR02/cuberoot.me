import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, lettering, localFace, wordmark, type Lot, type Point } from './space-shanghai-block';
import type { Lift } from './space-shanghai-loft';
import { northSurfaces, type NorthPalette } from './space-shanghai-north-surfaces';
import { northVolume } from './space-shanghai-north-walls';
import { pairedDoors, revolvingDoor } from './space-shanghai-north-doors';
import { foxconnInner } from './space-shanghai-foxconn';
import skyline from './space-shanghai-north-skyline.json';
import extra from './space-shanghai-north-extra.json';
import banks from './space-shanghai-north-banks.json';
import hotels from './space-shanghai-north-hotels.json';
import double from './space-shanghai-north-double.json';
import park from './space-shanghai-north-park.json';
import aquarium from './space-shanghai-north-aquarium.json';
import folds from './space-shanghai-north-folds.json';

type Run = {
  id:string; color:number; size:number[]; lines:Vec3[][]; closed?:boolean; round?:boolean;
  kind?:string; light?:boolean; gradient?:[number,number][];
};
type Inscription={text:string; center:Vec3; normal:Point; size:number[]; color:number; italic?:boolean};
type Building={name:string;anchor:Point;ways:string[];parts:Lift[];trim:Run[];signs:Inscription[]};

function details(palette:NorthPalette,run:Run) {
  const [width,depth]=run.size;
  const role=run.light?run.id==='crown-night'?'backdrop':depth>.7?'wash':'lit':run.kind==='sign'?'sign':
    run.kind==='glass'?'glass':run.kind==='photovoltaic'?'pv':run.kind==='plant'?'hedge':'frame';
  for(const line of run.lines){
    const y=line[0][1];
    const color=run.gradient?.find(([cut])=>y<=cut)?.[1]??run.color;
    const m=palette.hardware(color,role);
    m.chain(line,width,run.round?8:4,!!run.closed,depth);
  }
}

function frontage(key:string,q:Building) {
  return {
    key,ways:q.ways,
    build(lots:Lot,material:MaterialFactory,font:Font) {
      const site=block(q.name,q.anchor,lots,material);
      const palette=northSurfaces(site);
      const seed=(Math.abs(Math.floor(q.anchor[0]))%23)*5;
      for(const [i,p] of q.parts.entries()){
        if(p.kind==='door'&&(p.base.length===12||p.base.length===18)){
          revolvingDoor(site,palette,p,i);
          continue;
        }
        const other=/^(ccb-|residence-|south-)/.test(p.id);
        northVolume(palette,p,seed+(other?173:0));
        pairedDoors(palette,p);
      }
      if(key==='foxconn')foxconnInner(palette,q.parts);
      for(const r of q.trim)details(palette,r);
      for(const sign of q.signs) {
        const [x,y,z]=sign.center,[w,h]=sign.size,[nx,nz]=sign.normal;
        const f=localFace(x,z,Math.atan2(-nx,nz));
        const m=palette.hardware(sign.color,'sign').material;
        if(/^[A-Za-z ]+$/.test(sign.text)&&sign.text.length>1){
          wordmark(site.g,f,font,sign.text,[0,y,.032],w,h,m,
            {slant:sign.italic?.237:0,spacing:sign.italic?.002:.027,weight:.007});
        }else lettering(site.g,f,font,sign.text,[0,y,.032],w,h,m,.172);
      }
      palette.flush();
      return site.group();
    },
  };
}

const riverfront={...park,...banks,...hotels,...double,...folds,...aquarium,...extra,...skyline} as unknown as Record<string,Building>;
export const northSites=Object.entries(riverfront).map(([key,data])=>frontage(key,data));
