'use client';

// Faithful de-MUI port of roux-trainers/src/components/ScrambleInputView.tsx.
// An "Input" toggle button opens a dialog with a textarea where the user pastes
// scrambles / a solution (one per line); the two action buttons dispatch
// `scrambleInput` (raw, or inverted "use as solution"). Logic / dispatch / state
// preserved. MUI: Button→button, TextField(multiline)→textarea, Dialog→../ui
// Modal, EditIcon→lucide Pencil.
// react-ga removed (was not present here). props: { display, scrambles, dispatch }.

import React from 'react';
import { Pencil } from '@app-foundation/icons/lucide';

import { Action } from '@/lib/roux/Types';
import { MoveSeq } from '@/lib/roux/CubeLib';

import { Modal } from './ui';
import { useRT } from '../i18n';
import './ScrambleInputView.css';

export function ScrambleInputView(props: {
  display: string;
  scrambles: string[];
  dispatch: React.Dispatch<Action>;
}) {
  const { t } = useRT();
  let [editing, setEditing] = React.useState(false);
  let [value, setValue] = React.useState(props.scrambles.join('\n'));
  let textField = React.useRef<HTMLTextAreaElement | null>(null);

  const onChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setValue(event.target.value);
    event.stopPropagation();
  };
  const onKeyPress = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    event.stopPropagation();
  };
  const toggleEdit = () => {
    setEditing(!editing);
  };
  const handleClose = () => {
    setEditing(false);
  };
  const handleSubmit = () => {
    setEditing(false);
    props.dispatch({
      type: 'scrambleInput',
      content: value.split('\n').filter((s) => s.trim()),
    });
  };
  const handleInvert = () => {
    setEditing(false);
    const inverted = value.split('\n').map((x) => new MoveSeq(x).inv().toString());
    props.dispatch({ type: 'scrambleInput', content: inverted });
  };
  React.useEffect(() => {
    setValue(props.scrambles.join('\n'));
  }, [props.scrambles]);

  return (
    <>
      <div>
        <button
          type="button"
          className={
            'roux-btn ' + (editing ? 'roux-btn-primary' : 'roux-btn-outline') + ' roux-scrin-btn'
          }
          onClick={toggleEdit}
        >
          <Pencil size={16} />
          <span>{t('Input')}</span>
        </button>
      </div>

      <Modal
        open={editing}
        onClose={handleClose}
        title={t('Input your own solution / scrambles (one per line)')}
        actions={
          <div className="roux-scrin-actions">
            <button
              type="button"
              className="roux-btn roux-btn-outline roux-scrin-action"
              onClick={handleInvert}
            >
              {t('Use as solution')}
            </button>
            <button
              type="button"
              className="roux-btn roux-btn-outline roux-scrin-action"
              onClick={handleSubmit}
            >
              {t('Use as scramble')}
            </button>
          </div>
        }
      >
        <textarea
          autoComplete="off"
          ref={textField}
          className="roux-scrin-textarea"
          rows={3}
          autoFocus
          value={value}
          onChange={onChange}
          onKeyDown={onKeyPress}
          onKeyUp={onKeyPress}
        />
      </Modal>
    </>
  );
}
