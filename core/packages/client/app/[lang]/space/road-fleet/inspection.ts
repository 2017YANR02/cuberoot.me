import {catalogue,cutaways} from './catalogue';
import type {FleetModel,PartId,WheelRoll} from './kit';

export const sections=['all','shell','cab','drive','frame','wheels'] as const;
export type Section=typeof sections[number];
export const corners=['fl','fr','rl','rr'] as const;
export type Corner=keyof WheelRoll;
export type Piece=PartId|`${PartId}/${Corner}`;
export type InspectState={
  section:Section; unit:Corner|null; rate:24|48|96; cut:number|null; selected:PartId|null; corner:Corner|null;
  removed:Set<Piece>; spread:number; open:boolean; lift:boolean; steer:number; running:boolean; lights:boolean; braking:boolean;
};

export function initial(section:Section='all'):InspectState {
  return {section,unit:null,rate:24,cut:null,selected:null,corner:null,removed:new Set(),spread:0,open:false,
    lift:false,steer:0,running:false,lights:false,braking:false};
}
export function pieces(id:PartId,wheel:boolean):Piece[] {
  if (!wheel) return [id];
  return corners.filter(c=>!(id.startsWith('front') && c[0]!=='f') && !(id.startsWith('rear') && c[0]!=='r'))
    .map(c=>piece(id,c));
}
export function piece(id:PartId,corner:Corner|null):Piece {
  return corner?`${id}/${corner}`:id;
}

export function inspection(model:FleetModel) {
  const parts=catalogue(model),cuts=cutaways(model);
  const items=parts.map(info=>({...info,pieces:pieces(info.id,info.group==='wheels')}));
  function list({section,cut}:InspectState) {
    if (cut!==null) return cuts[cut].ids.map(id=>items.find(p=>p.id===id)!);
    return items.filter(p=>section==='all'||p.group===section);
  }
  // Drive the controls from the visible hardware, including wheel corners.
  // Looking at a detached item is a valid inspection even when it is absent
  // from the assembly. Only a static view can stop drawing completely.
  function actions(state:InspectState) {
    const {selected,corner,cut,removed}=state;
    const shown=list(state).filter(p=>selected?p.id===selected:p.pieces.some(k=>!removed.has(k)));
    const has=(...ids:PartId[])=>shown.some(p=>ids.includes(p.id));
    const wheels=shown.some(p=>p.group==='wheels');
    const front=wheels&&shown.some(p=>p.pieces.some(k=>k.includes('/f')&&
      (selected?(!corner||corner[0]==='f'):!removed.has(k))));
    const ev=model==='u9x';
    const canRun=(selected!==null||cut===null||cuts[cut].running)&&
      (wheels||has('dash','console','trim','motors','rotors','reduction','coolant','shafts',
        'pedals','block','pistons','head','crank','turbo','radiator','axles','cvT','prop','pto')||
        (!ev&&has('seats'))||(state.lights&&has('roof')));
    const canOpen=ev?has('doors','mirrors','console'):has('bonnet','grille','headlights','glass','intake');
    const canSteer=front||has('wheel','console','arms','shafts','axles','fenders');
    const canLift=!ev&&has('hitch','hydraulics','ballast','dash','console');
    const canLight=has('headlights','tailLights','dash','console','cab','roof','fenders');
    const canBrake=has('brakes','tailLights','dash','console',ev?'trim':'pedals');
    return {canRun,canOpen,canSteer,canLift,canLight,canBrake,empty:!shown.length};
  }
  return {items,cuts,list,actions};
}
