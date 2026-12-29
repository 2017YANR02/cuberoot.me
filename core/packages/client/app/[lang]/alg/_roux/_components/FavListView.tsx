'use client';

// Faithful de-MUI port of roux-trainers/src/components/FavListView.tsx — the
// bookmarks sidebar. Lists saved cases for the current mode; each row has a
// "play" (replay) and a "delete" (confirm-then-remove) action, plus an "add"
// dialog that parses pasted `category, setup` lines. MUI: Table*→<table>, Paper→div,
// IconButton→button, Dialog*→../ui Modal, TextField→input/textarea.
// Icons: PlaylistPlay→ListVideo, DeleteOutline→Trash2, Add→Plus (lucide).

import React from 'react';
import { ListVideo, Trash2, Plus } from '@app-foundation/icons/lucide';

import { AppState, Action, FavCase } from '@/lib/roux/Types';
import { MoveSeq } from '@/lib/roux/CubeLib';
import { all_solvers } from '@/lib/roux/CachedSolver';

import { Modal } from './ui';
import { useRT } from '../i18n';
import './FavListView.css';
import { tr } from '@/i18n/tr';

// Confirm-dialog helper (upstream signature: warnDialog({ confirm })). Upstream
// shipped only an empty stub; here it is a functional Modal-backed confirm. It
// returns { open, render } — call open() to ask, render() to mount the dialog.
export function warnDialog(props: { confirm: () => void }) {
  const { t } = useRT();
  const [shown, setShown] = React.useState(false);
  const open = () => setShown(true);
  const close = () => setShown(false);
  const onYes = () => {
    props.confirm();
    setShown(false);
  };
  const render = (message?: React.ReactNode) => (
    <Modal
      open={shown}
      onClose={close}
      title={message ?? t('Are you sure?')}
      actions={
        <>
          <button type="button" className="roux-btn roux-btn-text" onClick={close}>
            {t('No')}
          </button>
          <button type="button" className="roux-btn roux-btn-text" onClick={onYes}>
            {t('Yes')}
          </button>
        </>
      }
    >
      {null}
    </Modal>
  );
  return { open, close, render, shown };
}

const allSolvers = new Set(all_solvers);

function parseAddString(mode: AppState['mode'], text: string): FavCase[] | number {
  const cases: FavCase[] = [];
  for (const [index, line] of text.split('\n').entries()) {
    if (!line.trim()) continue;
    const cols = line.split(',');
    if (cols.length !== 2) return index + 1;
    const solver = cols[0].split('|').map(name => name.trim());
    const setup = cols[1].trim();
    if (!solver.every(name => allSolvers.has(name)) || !setup) return index + 1;
    // Replay silently skips unknown moves. Reject partial imports before writing any rows.
    const parsed = new MoveSeq(setup).moves.map(move => move.name).join('');
    if (!parsed || parsed !== setup.replace(/\s/g, '').replaceAll("2'", '2')) return index + 1;
    cases.push({ mode, solver, setup });
  }
  return cases;
}

export default function FavListView(props: { state: AppState; dispatch: React.Dispatch<Action> }) {
  const { state, dispatch } = props;
  const { t } = useRT();
  const favList = state.favList.filter((c) => c.mode === state.mode);

  const play = (i: number) => {
    dispatch({ type: 'favList', content: [favList[i]], action: 'replay' });
  };
  const remove = () => {
    if (dialogID >= 0 && dialogID < favList.length)
      dispatch({ type: 'favList', content: [favList[dialogID]], action: 'remove' });
  };
  const [dialogID, setDialogID] = React.useState(-1);

  const handleClose = () => setDialogID(-1);
  const handleRemove = () => {
    remove();
    setDialogID(-1);
  };
  const dialogDelete = (
    <Modal
      open={dialogID >= 0}
      onClose={handleClose}
      title={t('Delete this alg from favorites?')}
      actions={
        <>
          <button type="button" className="roux-btn roux-btn-text" onClick={handleClose}>
            {t('No')}
          </button>
          <button type="button" className="roux-btn roux-btn-text" onClick={handleRemove}>
            {t('Yes')}
          </button>
        </>
      }
    >
      {null}
    </Modal>
  );

  const [addDialogOpen, setAddDialogOpen] = React.useState(false);
  const [addString, setAddString] = React.useState('');
  const [invalidLine, setInvalidLine] = React.useState<number | null>(null);
  const errorId = React.useId();
  const handleAdd = () => setAddDialogOpen(true);
  const handleAddClose = () => {
    setAddDialogOpen(false);
    setAddString('');
    setInvalidLine(null);
  };
  const handleAddSuccess = () => {
    const result = parseAddString(state.mode, addString);
    if (typeof result === 'number') {
      setInvalidLine(result);
      return;
    }
    if (!result.length) return;
    dispatch({ type: 'favList', content: result, action: 'add' });
    handleAddClose();
  };
  const dialogAdd = (
    <Modal
      open={addDialogOpen}
      onClose={handleAddClose}
      title={t('Add New Cases')}
      actions={
        <>
          <button type="button" className="roux-btn roux-btn-text" onClick={handleAddClose}>
            {t('Cancel')}
          </button>
          <button type="button" className="roux-btn roux-btn-primary" disabled={!addString.trim()} onClick={handleAddSuccess}>
            {t('Add All')}
          </button>
        </>
      }
    >
      <p className="roux-fav-add-help">
        {tr({
          zh: '每行输入一条情况，用英文逗号分隔类别和打乱，例如 fb, R U2。',
          en: 'Enter one case per line. Separate the category and scramble with a comma, e.g. fb, R U2.',
        })}
        <br />
        {tr({ zh: '常用类别有 fb、fbdr、ss-front 和 ss-back。', en: 'Common categories include fb, fbdr, ss-front and ss-back.' })}
      </p>
      <textarea
        autoComplete="off"
        autoFocus
        className="roux-fav-add-input"
        rows={4}
        value={addString}
        aria-label={t('Add New Cases')}
        aria-invalid={invalidLine !== null}
        aria-describedby={invalidLine !== null ? errorId : undefined}
        onChange={(event) => {
          setAddString(event.target.value);
          setInvalidLine(null);
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Escape') event.stopPropagation();
        }}
      />
      {invalidLine !== null && (
        <p id={errorId} className="roux-fav-add-error" role="alert">
          {tr({
            zh: `请检查第 ${invalidLine} 行的类别和打乱，格式示例为 fb, R U2。`,
            en: `Check the category and scramble on line ${invalidLine}. Example: fb, R U2.`,
          })}
        </p>
      )}
    </Modal>
  );

  return (
    <div>
      {dialogDelete}
      {dialogAdd}
      <div className="roux-fav-card">
        <table className="roux-fav-table">
          <thead>
            <tr>
              <th className="roux-fav-th">{t('Scramble')}</th>
              <th className="roux-fav-th roux-fav-th-action">
                <button
                  type="button"
                  className="roux-icon-btn roux-icon-btn-active roux-fav-icon"
                  onClick={handleAdd}
                  aria-label={t('Add cases')}
                >
                  <Plus size={18} />
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {favList.map((value, i) => (
              <tr key={i}>
                <td className="roux-fav-td roux-fav-td-case">
                  {value.solver.join('|') + ',' + value.setup}
                </td>
                <td className="roux-fav-td roux-fav-td-action">
                  <button
                    type="button"
                    className="roux-icon-btn roux-icon-btn-active roux-fav-icon"
                    onClick={() => play(i)}
                    aria-label={t('Replay')}
                  >
                    <ListVideo size={18} />
                  </button>
                  <button
                    type="button"
                    className="roux-icon-btn roux-icon-btn-active roux-fav-icon"
                    onClick={() => setDialogID(i)}
                    aria-label={t('Delete')}
                  >
                    <Trash2 size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
