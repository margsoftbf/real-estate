import { ReactNode, useEffect, useId, useRef } from 'react';
import { CloseOutline } from '@/assets/icons';

const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), a[href]';

interface DialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

const Dialog = ({ title, onClose, children }: DialogProps) => {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const keepFocusInside = (e: KeyboardEvent) => {
      const panel = panelRef.current;
      const elements = panel?.querySelectorAll<HTMLElement>(FOCUSABLE);

      if (!elements?.length) return;

      const first = elements[0];
      const last = elements[elements.length - 1];
      const { activeElement } = document;

      if (e.shiftKey && (activeElement === first || activeElement === panel)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab') keepFocusInside(e);
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    const opener = document.activeElement;
    const panel = panelRef.current;
    (panel?.querySelector<HTMLElement>('input, textarea') ?? panel)?.focus();
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = 'unset';
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[9999] overflow-y-auto">
      <div
        className="fixed inset-0 bg-black/70 transition-opacity"
        onClick={onClose}
      />

      <div className="flex min-h-full items-center justify-center p-4">
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          className="relative bg-white rounded-lg shadow-xl max-w-md w-full focus:outline-none"
        >
          <div className="flex items-start justify-between p-6 border-b">
            <h3 id={titleId} className="text-lg font-semibold text-gray-900">
              {title}
            </h3>
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <CloseOutline className="w-5 h-5" />
            </button>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
};

export default Dialog;
