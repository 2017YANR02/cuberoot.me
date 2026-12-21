import { BluetoothConnectError, describeError } from './connect_error';

const STORAGE_KEY = 'cuberoot.bluetooth.connectionLog';
const LIMIT = 120;
let recent: string[] | undefined;

function lines(): string[] {
  if (!recent) {
    try { recent = sessionStorage.getItem(STORAGE_KEY)?.split('\n').slice(-LIMIT) ?? []; }
    catch { recent = []; }
  }
  return recent;
}

export function bluetoothConnectionLog(): string {
  return lines().join('\n');
}

type Fields = Record<string, string | number | boolean | null | undefined>;
export type ConnectionTrace = (event: string, fields?: Fields, error?: unknown) => void;

export function startConnectionTrace(): ConnectionTrace {
  const started = performance.now();
  const attempt = Math.random().toString(36).slice(2, 8);
  return (event, fields, error) => {
    try {
      const raw = error instanceof BluetoothConnectError ? error.raw : error;
      const code = (raw as { code?: unknown } | null)?.code;
      const line = JSON.stringify({
        at: new Date().toISOString(), attempt, ms: Math.round(performance.now() - started),
        event, ...fields,
        stage: error instanceof BluetoothConnectError ? error.stage : undefined,
        error: error === undefined ? undefined : describeError(raw),
        code: typeof code === 'number' || typeof code === 'string' ? code : undefined,
      });
      if (process.env.NODE_ENV === 'development') console.info('[smart-cube]', line);
      const history = lines();
      history.push(line);
      if (history.length > LIMIT) history.shift();
      sessionStorage.setItem(STORAGE_KEY, history.join('\n'));
    } catch { /* Storage or diagnostics must never interrupt a connection. */ }
  };
}
