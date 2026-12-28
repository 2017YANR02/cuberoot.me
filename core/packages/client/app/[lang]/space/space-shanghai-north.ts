import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, lettering, localFace, wordmark, type Lot, type Point } from './space-shanghai-block';
import type { Lift } from './space-shanghai-loft';
import { northSurfaces, type NorthPalette } from './space-shanghai-north-surfaces';
import { northVolume, type NorthOpenings } from './space-shanghai-north-walls';
import { pairedDoors, revolvingDoor } from './space-shanghai-north-doors';
import { foxconnInner } from './space-shanghai-foxconn';
import skyline from './space-shanghai-north-skyline.json';
import extra from './space-shanghai-north-extra.json';
import banks from './space-shanghai-north-banks.json';
import hotels from './space-shanghai-north-hotels.json';
import double from './space-shanghai-north-double.json';
import park from './space-shanghai-north-park.json';
import { openAquariumShell } from './space-shanghai-ocean-aquarium-openings';
import aquarium from './space-shanghai-north-aquarium.json';
import folds from './space-shanghai-north-folds.json';
import { kempinskiSuiteWindow } from './space-shanghai-kempinski-suite';
import { mandarinSuiteWindow } from './space-shanghai-mandarin-suite';
import { mandarinRiverRoomWindow } from './space-shanghai-mandarin-river-room-frame';

// The lobby owns the curved street enclosure. Both ends of the short
// vestibule lead through real doorways. Keep its ceiling and floor.
const mandarinOpenings: Partial<Record<string,NorthOpenings>> = {
  'hotel-soffit': {openBase:true},
  'hotel-lobby-spur': {sides:[0,8]},
  'hotel-rooms': {window:[mandarinSuiteWindow, mandarinRiverRoomWindow]},
};

// Keep the canopy, three revolving doors, end posts and upper transoms.
// The lobby replaces the street glass and refits the lower rails around
// the three drums and the pedestrian opening in bay 4.
const kempinskiOpenings: Partial<Record<string,NorthOpenings>> = {
  'kh-rooms': {window:kempinskiSuiteWindow},
  'kh-base-1': {window:{start:0,end:10,slice:1,skin:'khLobby'},sides:[3,4,5,8,9]},
};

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
      const openings=key==='mandarin'?mandarinOpenings:key==='kempinski'?kempinskiOpenings:undefined;
      const seed=(Math.abs(Math.floor(q.anchor[0]))%23)*5;
      for(const [i,p] of q.parts.entries()){
        if(key==='mandarin'&&p.id==='hotel-lobby')continue;
        if(key==='aquarium'&&(p.id==='aq-entry-2'||p.id==='aq-entry-4'))continue;
        if(p.kind==='door'&&(p.base.length===12||p.base.length===18)){
          revolvingDoor(site,palette,p,i);
          continue;
        }
        const other=/^(ccb-|residence-|south-)/.test(p.id);
        northVolume(palette,p,seed+(other?173:0),openings?.[p.id]);
        pairedDoors(palette,p);
      }
      if(key==='foxconn')foxconnInner(palette,q.parts);
      for(const r of q.trim){
        if(key==='kempinski'&&r.id==='kh-entrance-transoms'){
          const [bottom,...upper]=r.lines;
          details(palette,{...r,lines:[bottom.slice(0,4),bottom.slice(6,9),...upper]});
        }else details(palette,r);
      }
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
      const group=site.group();
      if(key==='aquarium')openAquariumShell(group);
      return group;
    },
  };
}

const riverfront={...park,...banks,...hotels,...double,...folds,...aquarium,...extra,...skyline} as unknown as Record<string,Building>;
export const northSites=Object.entries(riverfront).map(([key,data])=>frontage(key,data));
export const mandarinWays=riverfront.mandarin.ways;
