import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw } from 'lucide-react';

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const resolverRef = useRef(null);

  const confirm = useCallback((options = {}) => {
    const opts =
      typeof options === 'string'
        ? { title: 'Konfirmasi Tindakan', message: options }
        : options;

    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setDialog({
        title: opts.title || 'Konfirmasi Tindakan',
        message: opts.message || 'Apakah Anda yakin ingin melanjutkan tindakan ini?',
        confirmText: opts.confirmText || 'Ya, Lanjutkan',
        cancelText: opts.cancelText || 'Batal',
        variant: opts.variant || 'save' // 'save' | 'reset' | 'danger'
      });
    });
  }, []);

  const closeWith = useCallback((result) => {
    if (resolverRef.current) {
      resolverRef.current(result);
      resolverRef.current = null;
    }
    setDialog(null);
  }, []);

  useEffect(() => {
    if (!dialog) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeWith(false);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        closeWith(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialog, closeWith]);

  const isDanger = dialog?.variant === 'danger';
  const isReset = dialog?.variant === 'reset';

  const accentHex = isDanger ? '#f43f5e' : isReset ? '#d4b675' : '#25c471';
  const Icon = isDanger ? AlertTriangle : isReset ? RotateCcw : CheckCircle2;

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}

      {dialog && (
        <div
          className="confirm-backdrop fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm select-none"
          onClick={() => closeWith(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog" aria-modal="true" aria-label={dialog.title}
            className="confirm-sheet relative w-full max-w-md bg-[#0d1210] border border-white/15 rounded-[18px] p-6 space-y-5 shadow-2xl"
          >
            {/* Tactical Corner Reticles */}
            <span
              className="confirm-reticle pointer-events-none absolute top-2.5 left-2.5 w-3 h-3 border-t-2 border-l-2"
              style={{ borderColor: accentHex }}
            />
            <span
              className="confirm-reticle pointer-events-none absolute top-2.5 right-2.5 w-3 h-3 border-t-2 border-r-2"
              style={{ borderColor: accentHex }}
            />
            <span
              className="confirm-reticle pointer-events-none absolute bottom-2.5 left-2.5 w-3 h-3 border-b-2 border-l-2"
              style={{ borderColor: accentHex }}
            />
            <span
              className="confirm-reticle pointer-events-none absolute bottom-2.5 right-2.5 w-3 h-3 border-b-2 border-r-2"
              style={{ borderColor: accentHex }}
            />

            <div className="flex items-start gap-3.5">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 border"
                style={{
                  backgroundColor: `${accentHex}1c`,
                  borderColor: `${accentHex}55`,
                  color: accentHex
                }}
              >
                <Icon className="w-5 h-5" />
              </div>

              <div className="space-y-1.5 min-w-0">
                <div
                  className="font-mono text-[10px] font-bold uppercase tracking-[0.18em]"
                  style={{ color: accentHex }}
                >
                  {isDanger
                    ? 'KONFIRMASI HAPUS'
                    : isReset
                      ? 'KONFIRMASI RESET'
                      : 'KONFIRMASI SIMPAN'}
                </div>
                <h3 className="text-base font-semibold text-white leading-snug">
                  {dialog.title}
                </h3>
                <p className="text-xs text-white/65 leading-relaxed">
                  {dialog.message}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => closeWith(false)}
                className="px-4 py-2 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/15 text-xs font-medium text-white/80 hover:text-white transition"
              >
                {dialog.cancelText}
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => closeWith(true)}
                className="px-5 py-2 rounded-full text-xs font-bold transition"
                style={{
                  backgroundColor: accentHex,
                  color: isDanger ? '#ffffff' : '#060a08'
                }}
              >
                {dialog.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    return async (opts) =>
      window.confirm(typeof opts === 'string' ? opts : opts?.message || 'Lanjutkan?');
  }
  return ctx;
}

