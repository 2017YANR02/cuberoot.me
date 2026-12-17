import { Axis } from './../math.ts'
import { Arrow } from './models/arrow.ts'
import { Face, Masking } from './constants.ts'
import { FaceletDefinition } from '../constants.ts'
import type { PlanSimplifyOptions } from './plan-simplify.ts'

export interface ICubeOptions {
  dist?: number
  algorithm?: string
  case?: string
  backgroundColor?: string
  cubeColor?: string
  outlineWidth?: number
  strokeWidth?: number
  cubeSize?: number
  cubeOpacity?: number
  /** In a translucent cube, draw these hidden stickers above the shell and below the near stickers. */
  highlightHiddenFaces?: readonly Face[]
  stickerOpacity?: number
  colorScheme?: { [face: number]: string }
  maskColor?: string
  /** Plan view only: inset highlight on masked U-face stickers. Width is relative to sticker size. */
  maskedTopOutline?: { color: string; widthFraction: number }
  /** Inset outlines at final-state indices in U R F D L B order, in any view. */
  stickerOutline?: { indices: readonly number[]; color: string; widthFraction: number; includePlanSides?: boolean }
  stickerColors?: string[]
  facelets?: string[] | FaceletDefinition[]
  viewportRotations?: [Axis, number][]
  /** Intermediate pose on an opaque 3×3. Layers run left to right, top to bottom, or front to back. */
  layerTurn?: { axis: Axis; layer: 0 | 1 | 2; degrees: number }
  view?: string
  width?: number
  height?: number
  /**
   * `view: 'plan'` only — drop the side-rim ("OLL") stickers that carry the masked
   * fill instead of drawing them grey, so an OLL thumbnail keeps just the coloured
   * bars. Never touches the U face: the rim is drawn by its own pass
   * (`renderOLLStickers`), so the 9 top stickers are byte-identical either way.
   *
   * "Masked fill" = `maskColor` (default DarkGray). A caller that feeds explicit
   * `stickerColors` instead of a `mask` (the /sim plan export pushes engine colours)
   * declares its own grey by setting `maskColor` to it.
   *
   * Shorthand for `planSimplify: { hideGrey: true }` — same pipeline, one flag.
   */
  hideGreySides?: boolean
  /**
   * `view: 'plan'` only — recognition-oriented sticker simplification (auto class
   * rules + explicit show/hide lists). See cube/plan-simplify.ts.
   */
  planSimplify?: PlanSimplifyOptions
  mask?: Masking
  maskAlg?: string
  arrows?: Arrow[] | string
  // Default color for arrows that don't specify one. Mirrors PHP visualcube's `ac=` param.
  defaultArrowColor?: string
  viewbox?: {
    // SVG viewbox settings
    x: number
    y: number
    width: number
    height: number
  }
}

// Internal type used after merging with defaults — fields the renderer relies on
// are guaranteed present. Not part of the public API.
export type ResolvedCubeOptions = ICubeOptions &
  Required<
    Pick<
      ICubeOptions,
      | 'cubeSize'
      | 'width'
      | 'height'
      | 'viewportRotations'
      | 'colorScheme'
      | 'cubeColor'
      | 'cubeOpacity'
      | 'stickerOpacity'
      | 'dist'
      | 'outlineWidth'
      | 'strokeWidth'
      | 'viewbox'
    >
  >
