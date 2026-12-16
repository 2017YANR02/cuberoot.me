// YUBI GUI's data at the boundary between the Rust scheduler, the viewer and saved paths.
export type Side = 'L' | 'R';
export type Hands = Record<Side, string>;
export const SIDES: readonly Side[] = ['R', 'L'];
export type Span = { start: number; end: number };
export interface Lane extends Span {
  kind: string;
  id?: string;
  event_id?: string;
  moveIndex?: number;
  role?: string;
  i?: number;
  reason?: string;
  exclusive?: boolean;
  cause?: string[];
  clip?: string;
  hand?: Side;
  sample_u0?: number;
  sample_u1?: number;
  from_frame?: number[][];
  to_frame?: number[][];
  from_pose?: string;
  to_pose?: string;
  from_hold?: string;
  to_hold?: string;
}
export type Lanes = Record<string, Lane[]>;
export interface Roles {
  driving: string[];
  supporting: string[];
  repositioning: string[];
  preserve: string[];
  wrist_moves: boolean;
}
export interface Action extends Roles {
  key: string;
  action_id: string;
  hand: Side | 'BOTH';
  move: string;
  authored_move: string;
  variant: string;
  execution: string;
  hold_before: string;
  hold_after: string;
}
export interface Row extends Action {
  state_change: string;
  engine_key: string;
  finger: string;
  companion_driving: string[];
  required_holds: Partial<Hands>;
  required_wrist_pose?: string | null;
  end_wrists?: Partial<Hands>;
  direction: number;
  clip: string | null;
  product_clip: string | null;
}
export interface Placement extends Action {
  clip: string;
  resources: string[];
  whole_cube: boolean;
  holds_before: Hands;
  holds_after: Hands;
  d_class: string;
  duration: number;
  total: number;
  drive_start: number;
  lanes: Lanes;
}
export interface Atlas {
  rows: Placement[];
  count: number;
}
export interface Case {
  id: string;
  family: string;
  name: string;
  alg: string;
  verified?: boolean;
  tag?: string;
  support?: number;
  stickers?: string[];
  done?: boolean;
  missing?: boolean;
}
export interface FrameSegment extends Span {
  instant?: boolean;
  offset: number;
  finish: number;
  axis: string;
  layers: number[];
  angle: number;
  move: string;
  u_start: number;
  u_end: number;
}
export interface Stroke extends Span {
  i: number;
  id: string;
  path_index: number;
  key: string;
  action_id: string;
  row: Row;
  hand: Side | 'BOTH';
  resource_wait?: Record<string, number>;
  ready_times?: Record<string, number>;
  wait: number;
  wait_cause?: string[];
  move: string;
  execution?: string;
  presentation?: string;
  animation?: string;
  cube_frame_before?: number[][];
  cube_frame_after?: number[][];
  clip: string | null;
  resources: string[];
  segment_index?: number;
}
export interface Turn extends Stroke {
  input_move?: string;
  changed?: boolean;
  holds_before: Hands;
  holds_after: Hands;
  hold_before: string | Hands;
  hold_after: string | Hands;
  cube_segments: FrameSegment[];
  whole_cube: boolean;
  roles: Roles;
  d_class: string;
}
export interface Regrip extends Stroke {
  cube_segments?: FrameSegment[];
  after_pos: number;
  hand: Side;
  hold_from: string;
  hold_to: string;
  hold_before: string;
  hold_after: string;
  initial_setup?: boolean;
  source_regrip_index?: number;
}
export interface Exact {
  alg: string;
  initial_holds: Hands;
  path: string[];
  start_holds?: Hands;
}
export interface Line {
  alg: string;
  comment: string;
}
export interface BoundLine extends Line {
  index: number;
  path_start: number;
  path_count: number;
  move_start: number;
  move_count: number;
}
export interface EndState {
  hold: Hands;
  t: number;
  projected_hold: Hands;
  hand_busy: Record<Side, number>;
}
export interface Route extends Exact {
  limitations: string[];
  schedule_times?: Partial<
    Pick<Route, 't_end' | 't_turn_end' | 't_task_end' | 't_motion_end' | 'playback_start'>
  > & { real?: number[] };
  pose_bindings: Record<string, Binding>;
  clip_hashes: Record<string, string> | string[];
  x_presentation?: boolean;
  id: string;
  moves: Turn[];
  regrips: Regrip[];
  lanes: Lanes;
  t_end: number;
  end_state: EndState;
  display_adjustments?: { reason?: string; multiplier: number; comparisons: number }[];
  initial_wrist_poses?: Hands;
  replay_initial_state?: EndState | null;
  t_turn_end: number;
  t_motion_end: number;
  t_task_end: number;
  cost: number;
  awk: number;
  bursts: number;
  origin: number;
  preference_score?: number;
  physical_cost?: number;
  d_u_flick?: number;
  playback_start?: number;
  model_version: {
    engine?: string;
    preference_model: string;
    params: string;
    legal: Hands;
    actions: string;
    start_from_ff?: boolean;
  };
  model_name?: string;
  provenance?: string;
  massanId?: string;
  segments?: BoundLine[];
  scramble_setup?: string[];
  recon?: boolean;
  solveSeconds?: number;
  continuation_state_version?: number;
  time_warped?: boolean;
  pace?: string;
}
// The engine omits catalog rows. A fixed replay also omits the display ID and the
// UI's boundary aliases for regrips. replayAliases and enrich add them, in that order.
type Scheduled<T extends Stroke> = Omit<T, 'row'> & { row?: Row };
export interface Schedule extends Omit<Route, 'moves' | 'regrips'> {
  moves: Scheduled<Turn>[];
  regrips: Scheduled<Regrip>[];
}
export interface Replay extends Omit<Schedule, 'id' | 'regrips'> {
  regrips: Omit<Scheduled<Regrip>, 'hold_from' | 'hold_to' | 'after_pos'>[];
}
export interface Interval extends Span {
  index: number;
  own: number;
  rg?: number;
}
export interface Need {
  hand: Side;
  to_hold: string;
}
export interface Pin {
  pos: number;
  action_id?: string;
  regrip_before?: Need;
  no_regrip_before?: boolean;
  regrip_after?: Need | boolean;
}
export type Exclusion = { pos: number; action_id: string };
export interface Search {
  alg: string;
  exclude?: Exclusion[];
  constraints: Pin[];
  start_holds: Hands;
  prefix?: Pick<Exact, 'initial_holds' | 'path'> | null;
  initial_state?: EndState | null;
}
export interface Saved {
  id: string;
  name: string;
  alg: string;
  at: string;
  route: Route;
  preference?: 'cfop' | 'bld';
}
export interface Recording {
  alg: string;
  paths: { initial_holds: Hands; path: number[] }[];
}
export interface Book {
  version: number;
  keys: string[];
  cases: Record<string, Recording>;
}
export const errorMessage = (e: unknown): string => (e instanceof Error ? e.message : String(e));
export type Binding = { sha256?: string } & (
  | { kind: 'home'; key: string; file?: string }
  | { kind: 'clip'; file: string; endpoint: 'start_pose' | 'end_pose' }
);
