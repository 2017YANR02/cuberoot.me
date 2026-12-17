import type { PerspectiveCamera, Vector3 } from 'three';

// The scheduler's physical clock stays separate from the display clock.
export type Side = 'L' | 'R';
export type Hands = Record<Side, string>;
export type Span = { start: number; end: number };
export type Lane = Span & { kind: string; id?: string; event_id?: string; moveIndex?: number; role?: string; i?: number; reason?: string; exclusive?: boolean; cause?: string[] };
export type Lanes = Record<string, Lane[]>;
export type Action = {
  hand: Side | 'BOTH'; key: string; action_id: string; move: string; authored_move: string;
  variant: string; execution: string; hold_before: string; hold_after: string;
  driving: string[]; supporting: string[]; repositioning: string[];
};
export type Row = Action & {
  engine_key: string; finger: string; companion_driving: string[]; required_holds: Partial<Hands>;
  required_wrist_pose?: string; end_wrists?: Partial<Hands>;
};
export type Placement = Action & {
  whole_cube: boolean; holds_before: Hands; holds_after: Hands;
  d_class: string; duration: number; total: number; drive_start: number; clip: string | null; lanes: Lanes;
};
export type Atlas = { rows: Placement[]; count: number };
export type Case = { id: string; family: string; name: string; alg: string; verified?: boolean; support?: number; stickers?: string[] };
export type Turn = Span & {
  i: number; id: string; changed?: boolean; path_index: number; key: string; input_move?: string; move: string; action_id: string;
  hand: Side | 'BOTH'; holds_before: Hands; holds_after: Hands; row: Row;
  wait: number; wait_cause?: string[]; cube_segments: (Span & { axis: string; layers: number[] })[];
};
export type Regrip = Span & {
  row: Row; after_pos: number; path_index: number; hand: Side; hold_from: string; hold_to: string;
  initial_setup?: boolean; segment_index?: number; source_regrip_index?: number;
};
export type Exact = { alg: string; initial_holds: Hands; path: string[]; start_holds?: Hands };
export type Route = Exact & {
  displayAdjustments?: Record<number, { multiplier: number; comparisons: number }>;
  displayFallback?: boolean;
  id: string; rank?: number; d_u_flick?: number; massanId?: string; moves: Turn[]; preference_score?: number; regrips: Regrip[]; lanes: Lanes;
  t_end: number; end_state: object; origin: number; playback_start?: number; provenance: string;
  initial_wrist_poses?: Hands; replay_initial_state?: object; model_name?: string; model_version: { preference_model: string };
  segments?: (Line & { move_start: number; move_count: number })[]; scramble_setup?: string[];
  reconDraft?: ReconInput; reconPaths?: string[]; recon?: boolean; solveSeconds?: number; time_warped?: boolean; pace?: string;
};
export type Interval = Span & { index: number; own: number; rg?: number };
export type Need = { hand: Side; to_hold: string };
export type Pin = { pos: number; action_id?: string; regrip_before?: Need; no_regrip_before?: boolean; regrip_after?: Need | boolean };
export type Request = {
  alg: string; constraints: Pin[]; start_holds: Hands;
  prefix?: Pick<Exact, 'initial_holds' | 'path'> | null; initial_state?: object | null;
};
export type Line = { alg: string; comment: string };
export type ReconInput = { solution: string; scramble: string; time: string };
export type Segment = Line & { request: Request; route: Route; routes: Route[] };
export type Document = {
  route: Route; parts: Segment[]; source: 'search' | 'record' | 'recon' | 'file' | 'share';
  scramble?: string[]; seconds?: number; draft?: ReconInput;
};
export type Saved = { id: string; name: string; alg: string; at: string; route: Route; preference?: 'cfop' | 'bld' };
export type Api = typeof fetch & { dispose(): void };
export type Book = { cases: Record<string, { alg: string; paths: unknown[] }> };
export interface Frame { time: number; duration: number; index: number }
export interface Stage {
  route: Route; cubeStyle: string; playing: boolean; speed: number; time: number; duration: number; visible: boolean;
  load(route: Route): Promise<void>; seek(t: number): void; dispose(): void;
  view(name: string): void; setCubeStyle(style: string): Promise<void>;
  scene: { background: { setStyle(color: string): void } };
  camera: PerspectiveCamera;
  controls: { target: Vector3 };
  pitch: number[];
  renderer: { domElement: HTMLCanvasElement; render(scene: Stage['scene'], camera: Stage['camera']): void };
  needsRender: boolean;
}
export interface Runtime {
  captureRadius(stage: Stage): number;
  fitDistance(radius: number, fov: number, aspect: number): number;
  loadMassan(): Promise<Book>;
  replayMassan(book: Book, id: string, api: Api): Promise<Route[]>;
  replayAliases(route: Route, id: string): Route;
  createEngineFetch(opts: { preference: 'cfop' | 'bld' }): Promise<Api>;
  enrich(route: Route, rows: Row[]): Route;
  ScheduleStage: new (element: HTMLElement, frame: (value: Frame) => void, status: () => void) => Stage;
  filterActions(rows: Placement[], filter: { query: string; hand: string; move: string; hold: string }): Placement[];
  filterTasks(tasks: Case[], family: string, query: string): Case[];
  withoutLeadingY(task: Case): Case;
  validateRoute(route: Route): Route;
  actionMatchesToken(row: Row, token: string): boolean;
  continuationState(route: Route): object | null;
  filterRoutes(routes: Route[], constraints: Pin[]): Route[];
  shareTable(rows: Row[]): object;
  encodeShareCode(exact: Exact, table: object): string;
  decodeShareCode(code: string, table: object): Exact;
  shareCodeFrom(hash: string): string | null;
  formatScore(route: Route, ascii?: boolean): string;
  stepTarget(action: string, cursor: number, count: number, selected?: number): { play: number | null; selected: number; cursor: number };
  validFronts(up: string): string[];
  schemeFor(up: string, front: string): Record<string, string> | null;
  paint(stage: Stage, layout: { cubeU: string; cubeF: string }): void;
  presentX(route: Route): Promise<Route>;
  warpRoute(route: Route): Route;
  uniformRoute(route: Route): Route;
  restoreRealTimes(route: Route): Route;
  mapper(starts: number[], end: number, width: number, even: boolean): (time: number) => number;
  selectionIntervals(route: Route): Interval[];
  movedRegripPins(pins: Pin[], old: number, boundary: number, rg: Regrip, count: number): Pin[];
  parseSolution(solution: string): Line[];
  parseScramble(text: string): string[];
  parseTime(text: string): number | null;
  combineSegments(segments: Segment[], scramble: string[]): Route;
  examples: string[];
  expandAndSimplify(text: string): string[];
  loadRoutes(): Saved[];
  addRoutes(entries: Saved[]): boolean;
  importRows(input: unknown): Saved[];
  deleteRoute(id: string): boolean;
  renameRoute(id: string, name: string): boolean;
  isRouteStorageKey(key: string | null): boolean;
}
export type Engine = { lib: Runtime; api: Api; rows: Row[]; table: object };
