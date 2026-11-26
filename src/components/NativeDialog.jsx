import React, { useEffect, useRef } from 'react';

/**
 * A modal built on the native <dialog> element opened with showModal(): the browser
 * moves focus into it, makes the page behind inert, closes it on Escape, and keeps it
 * in the top layer. We add a click on the backdrop to close, and return focus to
 * whatever opened it, because React removes the element instead of calling close().
 */
export default function NativeDialog({ onClose, label, labelledBy, className = 'modal-backdrop', children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    if (dialog && !dialog.open) {
      try {
        dialog.showModal();
      } catch {
        dialog.setAttribute('open', '');
      }
      // Prefer the field the dialog marks for first input over its first button.
      dialog.querySelector('[data-autofocus]')?.focus();
    }
    return () => {
      try {
        dialog?.close();
      } catch {
        // already closed
      }
      if (opener && opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className={className}
      aria-label={labelledBy ? undefined : label}
      aria-labelledby={labelledBy}
      onCancel={(e) => {
        e.preventDefault();
        onClose?.();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      {children}
    </dialog>
  );
}
