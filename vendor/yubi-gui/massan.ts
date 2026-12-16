import { SIDES, type Book, type Replay, type Exact } from './types.ts';
type Schedule = (
  url: string,
  options: { method: 'POST'; headers: Record<string, string>; body: string }
) => Promise<Response>;

// An independent list option. It never changes the model selected for free input.
const KEY = 'yubi-gui.massan.v1';
export const massanDescriptionHTML =
  '<a class="massan-profile" href="https://www.worldcubeassociation.org/persons/2019FUJI07" target="_blank" rel="noopener noreferrer" title="WCAプロフィール（新しいタブで開く）">2019FUJI07</a>' +
  'の指遣いそのものを表示します。本人の記録の一部をモデルの学習に使用しました。';
let enabled = false,
  book: Promise<Book> | null = null;
try {
  enabled = localStorage.getItem(KEY) === '1';
} catch {}
export const massanEnabled = () => enabled;

export function bindMassan(input: HTMLInputElement) {
  input.checked = enabled;
  input.onchange = () => {
    enabled = input.checked;
    try {
      localStorage.setItem(KEY, enabled ? '1' : '0');
    } catch {}
    for (const box of document.querySelectorAll<HTMLInputElement>('[data-massan]')) box.checked = enabled;
    window.dispatchEvent(new Event('massan-mode-change'));
  };
}

export function loadMassan() {
  if (!book) {
    book = fetch(new URL('./engine/massan.json?v=1822c27b885e', import.meta.url))
      .then(async (response) => {
        if (!response.ok) throw Error('記録を読み込めませんでした。');
        const data: Book = await response.json();
        if (data.version !== 1 || !Array.isArray(data.keys) || !data.cases)
          throw Error('記録の形式が正しくありません。');
        return data;
      })
      .catch((error) => {
        book = null;
        throw error;
      });
  }
  return book;
}

export function massanRequests(data: Book, id: string): Exact[] {
  const entry = data.cases[id];
  if (!entry?.paths?.length) throw Error('このケースには記録がありません。');
  return entry.paths.map(({ path, initial_holds }) => ({
    alg: entry.alg,
    initial_holds: { ...initial_holds },
    path: path.map((i) => {
      if (!Number.isInteger(i) || !data.keys[i]) throw Error('記録の形式が正しくありません。');
      return data.keys[i];
    }),
  }));
}

// Only recompute the schedule. Do not normalize, select other candidates or drop regrips.
export async function replayMassan(
  data: Book,
  id: string,
  apiFetch: Schedule
): Promise<(Replay & { id: string; massanId: string })[]> {
  return Promise.all(
    massanRequests(data, id).map(async (request, index) => {
      const response = await apiFetch('/api/refresh-schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });
      const result: Replay & { error?: string } = await response.json();
      if (!response.ok) throw Error(result.error || '記録を再生できませんでした。');
      if (
        result.alg !== request.alg ||
        JSON.stringify(result.path) !== JSON.stringify(request.path) ||
        SIDES.some((h) => result.initial_holds?.[h] !== request.initial_holds[h])
      )
        throw Error('記録と再生結果が一致しません。');
      return { ...result, massanId: id, id: 'massan-' + id + '-' + index };
    })
  );
}
