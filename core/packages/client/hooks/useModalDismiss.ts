import type { MouseEvent } from 'react';
import { useModalBackdrop } from '@cuberoot/timer-ui/modal-dismiss';

export { useModalBackdrop } from '@cuberoot/timer-ui/modal-dismiss';
export { useModalDismiss } from '@cuberoot/timer-ui/modal-dismiss';
export { useDialogMotion } from '@cuberoot/timer-ui/dialog-motion';

// Native ::backdrop events target the dialog itself, just like clicks in its padding.
function outsideDialog(event: MouseEvent<HTMLDialogElement>) {
  if (event.target !== event.currentTarget) return false;
  const rect = event.currentTarget.getBoundingClientRect();
  return event.clientX < rect.left || event.clientX >= rect.right
    || event.clientY < rect.top || event.clientY >= rect.bottom;
}

export function useNativeDialogBackdrop(close: () => void, disabled = false) {
  const props = useModalBackdrop(close, disabled);
  return {
    onPointerDownCapture(event: React.PointerEvent<HTMLDialogElement>) {
      if (outsideDialog(event)) props.onPointerDownCapture(event);
      else props.onPointerCancel();
    },
    onPointerCancel: props.onPointerCancel,
    onClick(event: MouseEvent<HTMLDialogElement>) {
      if (outsideDialog(event)) props.onClick(event);
      else props.onPointerCancel();
    },
  };
}
