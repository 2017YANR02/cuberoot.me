import type * as THREE from 'three';

export type XYZ = [number, number, number];
// Metres, +X to passenger's right, +Y up and -Z forward. Ground is y=0.
// The wheelbase and cabin hard points are visual reconstructions.
export const body = { length:4.4704, width:1.754, height:1.408, clearance:.144, wheelbase:2.74 };
export const axles = [
  { z:-1.37, x:.744, radius:.3576, width:.215, rim:.2286 },
  { z: 1.37, x:.744, radius:.4017, width:.225, rim:.2667 },
] as const;
export const eye:XYZ = [.353,1.133,.255];
export const screen = { x:0, y:.806, z:-.592, width:.428, height:.242, tilt:-.105 };
export const partIds = [
  'shell','roof','glass','front','tail','leftDoor','rightDoor','lights',
  'cockpit','display','leftSeat','rightSeat','trim',
  'chassis','suspension','brakes','tires','rims','covers',
  'battery','cells','charger','cooling','power','motor','rotor','gears','shafts',
] as const;
export type PartId = typeof partIds[number];
export type Motion = 'wheel'|'steer'|'rotor'|'gear'|'output'|'axle'|'door';
export type CabKit = {
  // Always returns the same group, initially identity. Build in absolute vehicle coordinates.
  part(id:PartId):THREE.Group;
  // Shared studio materials. Other materials can be created directly.
  paint:THREE.MeshStandardMaterial;
  glass:THREE.MeshStandardMaterial;
  black:THREE.MeshStandardMaterial;
  alloy:THREE.MeshStandardMaterial;
  rubber:THREE.MeshStandardMaterial;
  // Tag a local pivot. Wheel/rotor/gear/output/axle on X. Steer on Y.
  // For doors axis is the opening unit vector, scale is full-open radians.
  motion(node:THREE.Object3D,kind:Motion,scale?:number,axis?:XYZ):void;
  // The cabin is also used for live rides. Skip unseen detail in that version.
  ride:boolean;
};
export const reductionRatio = 11;
