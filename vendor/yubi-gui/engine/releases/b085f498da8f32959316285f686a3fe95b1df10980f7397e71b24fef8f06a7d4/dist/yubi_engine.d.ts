// wasm-bindgen's JS and binary must be updated together.
export class Engine {
  constructor(bundle_json: string);
  free(): void;
  action_lanes_json(): string;
  catalog_json(): string;
  display_schedule(request_json: string): string;
  fixture(module: string, request_json: string): string;
  label_tasks_json(): string;
  normalize(request_json: string): string;
  refresh_schedule(request_json: string): string;
  search(request_json: string): string;
}
type WasmSource = BufferSource | WebAssembly.Module;
type WasmInput = WasmSource | RequestInfo | URL | Response;
export function initSync(module: {module: WasmSource} | WasmSource): WebAssembly.Exports;
export default function init(source?: {module_or_path: WasmInput | Promise<WasmInput>} | WasmInput): Promise<WebAssembly.Exports>;
