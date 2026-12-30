import { partIds, type PartId as CabPart, type XYZ } from './kit';

export const motorcycleParts = {
  motorFrame:{zh:'车架与动力总成',en:'Frame and powertrain',offset:[0,0,0]},
  motorBars:{zh:'车把与前灯',en:'Handlebars and headlight',offset:[0,.52,-.19]},
  motorFork:{zh:'前叉与挡泥板',en:'Fork and mudguard',offset:[0,.12,-.39]},
  motorFront:{zh:'前轮',en:'Front wheel',offset:[.64,0,-.53]},
  motorRear:{zh:'后轮',en:'Rear wheel',offset:[.64,0,.53]},
  motorStand:{zh:'侧撑',en:'Side stand',offset:[-.58,0,.18]},
} satisfies Record<string,{zh:string;en:string;offset:XYZ}>;
export type MotorcyclePart=keyof typeof motorcycleParts;
export type PartId=CabPart|MotorcyclePart;
export const motorcycleIds=Object.keys(motorcycleParts) as MotorcyclePart[];
export function isMotorcyclePart(id:PartId):id is MotorcyclePart {
  return Object.hasOwn(motorcycleParts,id);
}

const wheel=['covers','tires','rims','brakes'] as const;
export const sections = {
  car:partIds,
  cabin:['cockpit','display','leftSeat','rightSeat','trim','leftDoor','rightDoor'],
  frontWheel:wheel,
  rearWheel:wheel,
  drive:['motor','rotor','gears','shafts','power'],
  pack:['battery','cells','charger','cooling','power'],
  frame:['chassis','suspension','brakes','shafts'],
} as const satisfies Record<string, readonly CabPart[]>;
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
