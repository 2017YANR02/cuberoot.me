// Coordinates in metres at the fifth connector sphere on the existing tower.
// The u axis points at the eastern column. The public stairs run northwards.
export const suite = {
  origin: [-365,1280] as [number,number],
  heading: -.145,
  floor: 222.35,
  ceiling: 2.65,
  north: 1.82, west: -1.30,
  jambs: [2.25,3.41] as const,
  partition: 3.57,
  glassRadius: 6.75,
  shaft: 9.10,
  sleeve: 4.58,
};

// Use the actual jacket intersections rather than moving these partitions
// against the circumscribed rectangle of a spherical floor.
const {north,west,sleeve,shaft}=suite;
export const eastEnd=shaft-Math.sqrt(sleeve*sleeve-north*north);
export const southEnd=shaft*Math.sin(Math.PI/3)-Math.sqrt(sleeve*sleeve-(west+shaft/2)**2);
