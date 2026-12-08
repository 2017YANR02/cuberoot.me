// Shared timing for picture and sound. All times sit on the 24 fps frame grid.
export const W = 1920;
export const H = 1080;
export const FPS = 24;
export const DURATION = 15;

// One shot per scene; every cut is a graphic match on the red capital T.
export const CUTS = [
  { id: 'cube', t: 0 },        // macro · plastic stickers on a cube face
  { id: 'monolith', t: 1.75 }, // landscape · a 30 m stone T in desert dunes
  { id: 'metal', t: 3.25 },    // studio · candy-red anodised metal
  { id: 'neon', t: 4.5 },      // night · a neon tube flickers on
  { id: 'swarm', t: 5.5 },     // micro · seven thousand tiny cubes
  { id: 'paper', t: 6.25 },    // craft · letterpress deboss in cotton paper
  { id: 'lacquer', t: 6.75 },  // gallery · lacquered sculpture on travertine
  { id: 'portal', t: 7.25 },   // architecture · light pouring through concrete
];
export const BLACK = 8.375;    // one breath of black before the drop

export const LOGO = {
  drop: 8.5,                   // flat red T lands on ivory
  split: 9.0,                  // the T separates into five tiles
  blue: [9.5, 9.625, 9.75, 9.875], // four blue tiles lock in
  assemble: 10.0,              // face settles into the lockup, radical draws
  word: 11.0,                  // CubeRoot / 魔方根
  url: 12.0,                   // cuberoot.me
};
