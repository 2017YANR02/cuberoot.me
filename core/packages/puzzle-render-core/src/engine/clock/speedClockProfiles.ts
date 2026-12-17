import { Color } from 'three';
import type { FactoryHardware } from '../turnFeel';

// Colours estimated from front and reverse catalogue photographs. The names
// refer to the physical sides in the initial clock frame, independent of y2.
type ClockStyle = 'qiyi' | 'weilong' | 'longlin' | 'estar';
type Pigment = [face: number, reverse: number, mark: number, wheel?: number, marks?: number];
const black = 0x14171e, white = 0xf3f5f7;
const qiyi: Record<string, Pigment> = {
  black: [black, white, 0xea1328],
  blue: [0x2459b6, 0xe8effc, 0x7e1832],
  lilac: [0x9775bf, 0xf6d77d, 0xa61b41],
  pink: [0xf59ba9, 0xfffbfd, 0x9a182d],
  '2024': [0xdf0024, 0xf6cc95, 0xffdc7e],
  '2025': [0xffe520, 0xf42823, 0xfff011, 0xebf6fb, 0xf9fafa],
  green: [0x609869, 0xc3e8c6, 0xd14c1e],
  emerald: [0x13a797, 0xfafefa, 0xee3926, 0xd3eee8],
  grey: [0x979696, 0xf5f5f4, 0xbd3530, 0x78797d],
  sunflower: [0xf2ca58, 0xed7213, 0xb52f0a, 0xdf8917],
};
const weilong: Record<string, Pigment> = {
  black: [black, white, 0xf42631],
  blue: [0x495fd7, 0xe9eefb, 0xdc2738],
  purple: [0x3e27a2, 0x93bc25, 0xfc6247, 0x4331aa],
  pink: [0xf7839b, 0xffe7ed, 0xd62b42],
};
const longlin: Record<string, Pigment> = {
  black: [0x1e1e25, 0xf5f4f0, 0x171416, 0x16161b],
  green: [0x03915a, 0xfff1bd, 0xe82236, 0x00764e],
  red: [0xf12a34, 0xffde81, 0x278637, 0x151411],
};
const estar: Record<string, Pigment> = {
  standard: [0x19191b, 0xf5f5f5, 0xcdad52, 0x17181c, 0xaeb0b1],
  bearing: [0x19191b, 0xf5f5f5, 0xcdad52, 0x17181c, 0xaeb0b1],
  orange: [0xfa6120, 0xfffcfa, 0xc67732, 0xe95812, 0xb0acac],
  hmm: [0x5dbbc2, 0xf8e9e3, 0xab8556, 0x278892, 0xb28c69],
};

export function clockProfile(hw?: FactoryHardware) {
  const style: ClockStyle = hw?.id === 'clock-estar' ? 'estar' : hw?.id === 'clock-weilong' ? 'weilong'
    : hw?.id === 'clock-shengshou-v2' ? 'longlin' : 'qiyi';
  const version = hw?.edition ?? 'black';
  const festive = style === 'qiyi' && version === '2025';
  const emerald = style === 'qiyi' && version === 'emerald';
  const [primary, secondary, accent, wheel = primary, marks] =
    ({ qiyi, weilong, longlin, estar })[style][version] ?? qiyi.black;
  const front = new Color(primary), back = new Color(secondary);
  const same = style === 'estar' && (version === 'standard' || version === 'bearing');
  const reverseRing = style === 'longlin' || style === 'weilong';
  const frontRing = festive || reverseRing ? back : front.clone().lerp(back, same ? .001 : .012);
  const backRing = festive || reverseRing ? front : back.clone().lerp(front, .04);
  const neutral = new Color(0x383e49);
  const gear = new Color(wheel);
  // Indices below match the hardware and scale IDs used by speedClock.
  const pigments = [front, back, new Color(accent), gear.clone().lerp(neutral, .58),
    new Color(0xc6cfd8), new Color(0x0b0b0c), gear, frontRing, backRing,
    new Color(white), new Color(0xe2b883), emerald ? new Color(0x62b6ac) : front, back,
    marks ? new Color(marks) : reverseRing ? front : back,
    marks ? new Color(marks) : reverseRing || emerald ? back : front,
    festive ? new Color(0xffae14) : emerald ? new Color(0x58bdb0) : front,
    festive ? new Color(0xe5351d) : back,
    new Color(style === 'longlin' && version === 'red' ? 0x32b84b : 0xb1392b)];
  return {
    style, pigments, same, reverseRing, festive, emerald,
    colourBadge: style === 'longlin' && (version === 'green' || version === 'red'),
    flat: style === 'estar',
    bearings: style === 'estar' && version !== 'standard',
    // Diameter changes the hardware dimensions in mm, while the on-screen
    // pitch stays in the same units as the board's existing picking planes.
    diameter: hw?.mm ?? 100,
  };
}
export type ClockProfile = ReturnType<typeof clockProfile>;
