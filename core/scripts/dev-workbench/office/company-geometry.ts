import { createNavigation, type Point, type Rect } from './navigation.ts';

// X5 406 in company-original.glb. All points are in metres, with plan (x, y)
// equal to world (X, Z). Keep the plan, the 3D actors and the navigator aligned.
function box(x: number, y: number, right: number, bottom: number): Rect {
  return { x, y, w: right - x, h: bottom - y };
}

export const companyRoom: Rect = { x: -26.58, y: -0.8, w: 5.4, h: 4.2 };
export const companyBounds: Rect = { ...companyRoom, h: 5.6 }; // includes 1.4 m of corridor
export const companyWindow = box(-26.58, -0.8, -21.18, -0.557);
export const companyColumn = { x: -21.386, y: -0.248, radius: 0.331 };
export const companyDoor = box(-22.59, 3.32, -21.59, 3.48);
export const companyEntry: Point = { x: -22.62, y: 2.99 };
export const companyCafe = {
  counter: box(-24.61, 3.54, -23.15, 4.04),
  visit: { x: -24.1, y: 4.62 },
  center: { x: -24.1, y: 3.86 },
};
export const companyHeights = { seat: 0.465, desk: 0.745, arm: 0.64, ceiling: 2.75, screen: 1.07 };
export const companyRadius = 0.12; // 0.264 m clearance at the narrowest west caster

export interface CompanyDesk {
  index: number;
  top: Rect;
  chair: Point; // swivel axis as exported, before pulling the chair out
  seat: Point; // axis with employee seated
  yaw: number; // radians around +Y, employee looks along local -Z
  facing: Point;
  screen: Point;
  screenHeight: number;
  screenYaw: number; // display's local +Z normal faces the employee
  visit: Point;
}

const banks = [box(-25.83, -0.46, -24.43, 1.96), box(-23.135, -0.46, -21.905, 1.98)];

function desk(index: number, x: number, z: number, degrees: number, visitX: number, visitZ: number): CompanyDesk {
  const chair = { x, y: z };
  const bank = banks[index < 4 ? 0 : 1];
  const side = Math.sign(degrees);
  const axis = bank.x + bank.w / 2;
  const top = {
    x: side > 0 ? axis : bank.x,
    y: bank.y + (index % 2) * (bank.h / 2),
    w: bank.w / 2,
    h: bank.h / 2,
  };
  // Keep the original swivel angles. The chair beside the window
  // column also needs 15 cm of longitudinal travel for the back to clear it.
  const seat = { x: axis + side * (top.w + 0.18), y: index === 6 ? 0.43 : z };
  const yaw = (degrees * Math.PI) / 180;
  const facing = { x: -Math.sin(yaw), y: -Math.cos(yaw) };
  const visit = { x: visitX, y: visitZ };

  // The primary workstation and its neighbour already have physical panels
  // in x5_devices.py and x5_desks.py. Only the other six need new monitors.
  const screenX = axis + side * 0.16;
  let screen = { x: screenX, y: seat.y + ((screenX - seat.x) * facing.y) / facing.x };
  let screenHeight = companyHeights.screen;
  let screenYaw = (side * Math.PI) / 2;
  if (index === 0) {
    screen = { x: -24.951, y: 0.011 };
    screenHeight = 1.107;
  } else if (index === 3) {
    screen = { x: -25.3663, y: 1.3251 };
    screenHeight = 1.201;
    screenYaw = (-100 * Math.PI) / 180;
  }
  return { index, top, chair, seat, yaw, facing, screen, screenHeight, screenYaw, visit };
}

// Preserve x5_chairs.py order in both views. Each pair runs window to door.
// The east wall leaves no through passage behind the pulled-out chairs.
// Approach 6 through the opposite gap and 7 from the end of the table.
export const companyDesks: CompanyDesk[] = [
  desk(0, -24.325, 0.25, 93.5, -23.8, 0.105),
  desk(1, -24.512, 1.488, 87, -23.824, 1.66),
  desk(2, -25.772, 0.163, -86, -26.443, 0.201),
  desk(3, -25.752, 1.306, -95, -26.448, 1.324),
  desk(4, -22.965, 0.323, -91, -23.725, 0.481),
  desk(5, -23.141, 1.398, -102, -23.72, 1.2),
  desk(6, -22.073, 0.28, 90, -23.29, 0.846),
  desk(7, -22.091, 1.412, 90, -21.722, 2.13),
];

// Bounding rectangles of the actual exported chair vertices, relative to
// each swivel axis, rounded out to millimetres to include the five wheels.
const chairExtents = [
  [-0.326, -0.312, 0.314, 0.319],
  [-0.321, -0.323, 0.292, 0.312],
  [-0.295, -0.325, 0.323, 0.312],
  [-0.306, -0.313, 0.317, 0.327],
  [-0.273, -0.314, 0.326, 0.313],
  [-0.275, -0.316, 0.326, 0.324],
  [-0.325, -0.314, 0.281, 0.312],
  [-0.326, -0.313, 0.273, 0.314],
];

// Static colliders mirror spaceObstacles on the GLB root, except that the
// chair bounds move with their owners. The outer side walls coincide with
// the plan bounds. The window column is sliced as in the Space walkthrough.
export const companyObstacles: Rect[] = [
  companyWindow,
  ...Array.from({ length: 7 }, (_, i) => {
    const { x, y, radius } = companyColumn;
    const dz = (i - 3) * 0.093;
    return box(x - Math.sqrt(radius ** 2 - dz ** 2), y + dz - 0.0465, -21.18, y + dz + 0.0465);
  }),
  ...banks,
  box(-24.942, 1.825, -24.674, 2.093),
  box(-24.427, -0.551, -24.218, -0.386),
  ...companyDesks.map(({ index, seat: { x, y } }) => {
    const [left, top, right, bottom] = chairExtents[index];
    return box(x + left, y + top, x + right, y + bottom);
  }),
  box(-21.345, 0.12, -21.18, 2.04),
  box(-21.365, 0.91, -21.345, 2.025),
  // Glazing, doorway, open door leaf and access readers.
  box(-26.58, 3.355, -23.01, 3.445),
  box(-23.01, companyDoor.y, companyDoor.x, companyDoor.y + companyDoor.h),
  box(companyDoor.x + companyDoor.w, companyDoor.y, -21.18, companyDoor.y + companyDoor.h),
  box(-21.46296, 2.33644, -21.23625, 2.58373),
  box(-21.59, 2.58373, -21.34773, 3.325),
  box(-22.906, 3.277, -22.698, 3.32),
  box(-22.888, 3.48, -22.695, 3.605),
  // Cabinets, boxes and floor equipment by the entrance.
  box(-23.9185, 3.223, -23.0215, 3.349),
  box(-25.81, 2.83, -25.044, 3.306),
  box(-26.295, 2.89, -25.893, 3.348),
  box(-26.555, 2.46, -26.215, 2.835),
  box(-23.892, 3.062, -23.346, 3.191),
  box(-23.898, 2.864, -23.542, 3.013),
  box(-26.58, 1.724, -26.564, 1.916),
  box(-25.023, 2.96, -24.669, 3.28),
  box(-24.647, 2.879, -24.413, 3.277),
  box(-24.395, 2.876, -23.951, 3.28),
  box(-21.48622, 3.74079, -20.52741, 3.94879),
  box(-21.52221, 3.70451, -21.08577, 3.93651),
  companyCafe.counter,
];

export const companyNav = createNavigation(companyBounds, companyObstacles, companyRadius);
