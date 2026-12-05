import { useEffect, useId, useRef } from 'react';
import { t } from '../i18n';

export interface ConfirmDialogProps {
  open: boolean;
  message: string;
  /** The text of the confirm button. Default: the translated "Confirm". */
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * An in-page dialog. Escape closes it. Tab stays inside it.
 * The focus returns to the element that had it when the dialog opened.
 */
export function ConfirmDialog({ open, message, confirmLabel, onConfirm, onCancel }: ConfirmDialogProps) {
  const msgId = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const cancelFn = useRef(onCancel);
  cancelFn.current = onCancel;

  useEffect(() => {
    if (!open) return;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        cancelFn.current();
      } else if (e.key === 'Tab') {
        const items = boxRef.current?.querySelectorAll<HTMLElement>('button');
        if (!items || items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      if (trigger?.isConnected) trigger.focus();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div id="confirm">
      <div className="box" ref={boxRef} role="alertdialog" aria-modal="true" aria-labelledby={msgId}>
        <p id={msgId} style={{ marginTop: 0 }}>
          {message}
        </p>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn" ref={cancelRef} onClick={onCancel}>
            {t('cf.cancel')}
          </button>
          <button type="button" className="btn primary" onClick={onConfirm}>
            {confirmLabel ?? t('cf.confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}
