import type { Vector3 } from 'three';
import type { MaglevSettings } from './maglev';
import type { MoYuDials } from './aolong';
import type { Mold } from './speedMold';

/** Geometry is normalised to the 56-unit envelope. Colours are sRGB. */
export type HardwareFinish = 'plastic' | 'metal' | 'clear' | 'ink' | 'rubber' | 'carbon';
export type HardwarePalette = Readonly<Record<number, readonly [number, HardwareFinish]>>;
export type MovePart = (surface: number, lift: number, clockwise?: number, axis?: Vector3, pivot?: Vector3) => void;
export type MoveCoil = (surface: number, lower: number, upper: number) => void;
export interface HardwareMold {
  palette: HardwarePalette;
  paints?(settings: MaglevSettings): Record<number, number>;
  /** Cap-to-axis positioning. The lid keeps its own magnets even when
   * a non-magnetic carrier is fitted on the spindle. */
  capMagnets?: { lid: number; carrier: number; empty: (settings: MaglevSettings) => boolean };
  bodySurface?: number;
  padSurface?: number;
  /** Linked MoYu feet record the depth of each oil well in the rim attribute. */
  wellSurface?: number;
  core(m: Mold): void;
  /** The common coloured cap is added separately. */
  center?(m: Mold, charging: boolean): void;
  /** Contacts behind the perforated centre cap. */
  chargingSeat?(m: Mold): void;
  /** Concentric and square grooves embossed around a magnet socket. */
  padGrooves?: { surface: number; seat: number };
  /** Housing behind the faces. Early square shells lack a rounded magnet carrier. */
  carriage?(m: Mold, edge: boolean): void;
  cornerFoot?(m: Mold): void;
  edgeFoot?(m: Mold): void;
  pad?(m: Mold, w: number, plane: number, min: number, max: number, edge: boolean): void;
  edgeRelief?: number;
  cornerRelief?: number;
  /** Radius of the sliding shaft opening, in the diagonal plane. */
  cornerBore?: number;
  /** Choose whether to animate the standard GAN rods or centre stack. */
  ganRods?: boolean;
  ganCenter?: boolean;
  moyu?: MoYuDials & { coil?: number; seam?: number };
  guided?: boolean;
  lining?: number;
  /** Draw internal clips before the clear walls enclosing them. */
  preform?(m: Mold, corner: boolean): void;
  /** The dials follow fractional, unwrapped detents, including across zero. */
  pose?(kind: 'core' | 'center' | 'corner' | 'edge', settings: MaglevSettings,
        spread: number, gap: number, move: MovePart, moveCoil: MoveCoil): void;
}
