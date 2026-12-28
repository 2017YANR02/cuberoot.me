// Keep the facade cut and the five replacement chords at identical stations.
// https://www.swfc-shanghai.com/images/common/8-lease/map_94f.png
export const arenaHalf = 27.5 / 2;
export const arenaCourses = [423.6, 425.7, 427.8, 427.95, 429.9, 432] as const;
export const arenaFloor = arenaCourses[0];
export const arenaTop = arenaCourses[arenaCourses.length - 1];
export const arenaClear = 8;
