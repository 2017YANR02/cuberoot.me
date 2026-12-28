import { partIds, type PartId } from './kit';

const wheel=['covers','tires','rims','brakes'] as const;
export const sections = {
  car:partIds,
  cabin:['cockpit','display','leftSeat','rightSeat','trim','leftDoor','rightDoor'],
  frontWheel:wheel,
  rearWheel:wheel,
  drive:['motor','rotor','gears','shafts','power'],
  pack:['battery','cells','charger','cooling','power'],
  frame:['chassis','suspension','brakes','shafts'],
} as const satisfies Record<string, readonly PartId[]>;
export type Section=keyof typeof sections;
export type Inspection={
  section:Section;
  selected:PartId|null;
  removed:ReadonlySet<PartId>;
  spread:number;
  open:boolean;
  running:boolean;
  regenerating:boolean;
  wheelRpm:number;
};
export function initial(section:Section='car'):Inspection {
  return {section,selected:null,removed:new Set(),spread:section==='drive'||sections[section]===wheel?1:0,
    open:section==='cabin',running:false,regenerating:false,wheelRpm:24};
}
