import clsx from 'clsx';
import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import styles from './Dialog.module.scss';

const FOCUSABLE =
  'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href]';

interface DialogProps {
  title: string;
  /** `drawer` fills the height on the right side of the screen. */
  layout?: 'dialog' | 'drawer';
  onClose: () => void;
  /** Hides the close button and ignores Escape and backdrop clicks. */
  locked?: boolean;
  children: ReactNode;
}

export function Dialog({
  title,
  layout = 'dialog',
  onClose,
  locked = false,
  children,
}: DialogProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    panelRef.current?.focus();
    return () => {
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, []);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    // dialogs can be nested; only the top one reacts
    event.stopPropagation();
    if (event.key === 'Escape' && !locked) onClose();
    if (event.key === 'Tab') keepFocusInside(event);
  }

  function keepFocusInside(event: KeyboardEvent<HTMLDivElement>) {
    const focusable = [...(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
    const first = focusable[0];
    const last = focusable.at(-1);
    if (!first || !last) return;

    if (event.shiftKey && [first, panelRef.current].includes(document.activeElement as never)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return createPortal(
    <div
      className={clsx(styles.backdrop, layout === 'drawer' ? styles.side : styles.centered)}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !locked) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className={clsx(styles.panel, styles[layout])}
      >
        <header className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {!locked && (
            <button type="button" aria-label="Close" onClick={onClose} className={styles.close}>
              <span aria-hidden="true">×</span>
            </button>
          )}
        </header>
        <div className={styles.content}>{children}</div>
      </div>
    </div>,
    document.body,
  );
}
