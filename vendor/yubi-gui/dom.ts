import type { Case, Saved } from './types.ts';
export interface LabelDetail {
  task: Case;
  recorded: boolean;
  resolve: () => void;
  reject: (error: unknown) => void;
}
declare global {
  interface WindowEventMap {
    'open-label-task': CustomEvent<LabelDetail>;
    'open-saved-route': CustomEvent<{ entry: Saved }>;
  }
}

// IDs of controls in index.html and in the dialogs created by app.ts.
// Other IDs are plain containers. Dynamic lookups may still be guarded with ?. at call sites.
interface Controls {
  button:
    | 'all-download'
    | 'all-reset'
    | 'all-retry'
    | 'choose-file'
    | 'clear-pins'
    | 'confirm-path'
    | 'credits-back'
    | 'dialog-close'
    | 'download-score'
    | 'examples'
    | 'export'
    | 'export-request'
    | 'label-back'
    | 'm-play'
    | 'main-play'
    | 'myroute-save'
    | 'myroute-share'
    | 'myroute-video'
    | 'open-credits'
    | 'open-files'
    | 'panel-collapse'
    | 'panel-expand'
    | 'paste-alg'
    | 'queue-next'
    | 'recon-add'
    | 'recon-run'
    | 'redo'
    | 'saved-delete'
    | 'saved-delete-cancel'
    | 'saved-delete-confirm'
    | 'saved-export'
    | 'saved-import'
    | 'saved-rename'
    | 'search-button'
    | 'settings'
    | 'share-copy'
    | 'share-copy-url'
    | 'share-native'
    | 'tab-all'
    | 'tab-cand'
    | 'tab-label'
    | 'tab-saved'
    | 'tab-search'
    | 'undo';
  dialog: 'dialog';
  form: 'algorithm-form';
  input:
    | 'alg'
    | 'all-query'
    | 'diff-only'
    | 'file-input'
    | 'label-massan'
    | 'label-query'
    | 'm-scrub'
    | 'myroute-name'
    | 'preference-bld'
    | 'preference-cfop'
    | 'recon-mode'
    | 'recon-scramble'
    | 'recon-time'
    | 'saved-import-file'
    | 'saved-name'
    | 'saved-query'
    | 'scrubber'
    | 'settings-massan';
  select:
    | 'all-hand'
    | 'all-hold'
    | 'all-move'
    | 'all-scale'
    | 'cube-style'
    | 'initial-state'
    | 'label-family'
    | 'main-view';
  textarea: 'recon-solution' | 'share-text';
}
type ControlTag<Id> = { [K in keyof Controls]: Id extends Controls[K] ? K : never }[keyof Controls];
type ById<Id> = [ControlTag<Id>] extends [never] ? HTMLElement : HTMLElementTagNameMap[ControlTag<Id>];
export function byId<Id extends string>(id: Id): ById<Id>;
export function byId(id: string) {
  return document.getElementById(id);
}

export function select<Id extends string>(selector: `#${Id}`): ById<Id>;
export function select(selector: string): HTMLElement;
export function select(selector: string) {
  return document.querySelector<HTMLElement>(selector);
}
export const selectAll = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];

// Delegated listeners may receive events dispatched directly on Window or Document.
export function closestTarget<K extends keyof HTMLElementTagNameMap>(
  event: Event,
  selector: K
): HTMLElementTagNameMap[K] | null;
export function closestTarget<E extends Element = HTMLElement>(event: Event, selector: string): E | null;
export function closestTarget(event: Event, selector: string) {
  return event.target instanceof Element ? event.target.closest(selector) : null;
}
