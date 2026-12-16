import type { Engine } from '../dist/yubi_engine.js';

// Both the module worker and the WebView fallback use exactly these endpoints.
const handlers = {
  '/api/catalog': (engine: Engine) => engine.catalog_json(),
  '/api/action-lanes': (engine: Engine) => engine.action_lanes_json(),
  '/api/label-tasks': (engine: Engine) => engine.label_tasks_json(),
  '/api/search': (engine: Engine, json: string) => engine.search(json),
  '/api/normalize': (engine: Engine, json: string) => engine.normalize(json),
  '/api/refresh-schedule': (engine: Engine, json: string) => engine.refresh_schedule(json),
  '/api/display-schedule': (engine: Engine, json: string) => engine.display_schedule(json),
};
type Endpoint = keyof typeof handlers;
export interface Job {
  id: number;
  path: string;
  payload?: unknown;
}
export type Result = { id: number; status: number; body: string };
export type Reply = Result | { type: 'ready' } | { type: 'init-error' | 'fatal'; message: string };
function endpoint(path: string): path is Endpoint {
  return Object.hasOwn(handlers, path);
}
export function methodFor(path: string) {
  if (!endpoint(path)) return undefined;
  return path === '/api/catalog' || path === '/api/action-lanes' || path === '/api/label-tasks' ? 'GET' : 'POST';
}
export function dispatch(engine: Engine, { id, path, payload }: Job): Result {
  if (!endpoint(path)) throw new Error('Unsupported engine endpoint');
  const body = handlers[path](engine, JSON.stringify(payload));
  return { id, status: 200, body };
}
export function messageOf(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}
