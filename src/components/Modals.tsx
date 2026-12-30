import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Lock } from 'lucide-react';

interface PinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitPin: (pin: string) => boolean;
}

export function PinModal({ isOpen, onClose, onSubmitPin }: PinModalProps) {
  const [pin, setPin] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setPin('');
      const id = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => window.clearTimeout(id);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onSubmitPin(pin.trim());
    if (!ok) {
      setPin('');
      inputRef.current?.focus();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-xs w-full p-6 shadow-2xl fade-in"
      >
        <div className="flex items-center gap-3 text-emerald-400 mb-3">
          <div className="p-2 bg-emerald-500/10 rounded-xl">
            <Lock className="w-5 h-5" />
          </div>
          <h3 id="pin-modal-title" className="text-lg font-bold text-white">
            Acceso Entrenador
          </h3>
        </div>
        <p className="text-slate-400 text-xs leading-relaxed mb-4">
          Introduce tu PIN para ver los registros y gestionar la plantilla.
        </p>
        <input
          ref={inputRef}
          type="password"
          inputMode="numeric"
          maxLength={6}
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          placeholder="Introduce el PIN"
          className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-center text-lg font-bold tracking-widest text-white placeholder-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 mb-4 tabular-nums"
        />
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[42px] py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition-colors whitespace-nowrap"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="flex-1 min-h-[42px] py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-colors whitespace-nowrap"
          >
            Entrar
          </button>
        </div>
      </form>
    </div>
  );
}

interface ConfirmResetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function ConfirmResetModal({ isOpen, onClose, onConfirm }: ConfirmResetModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-modal-title"
    >
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-sm w-full p-6 shadow-2xl fade-in">
        <div className="flex items-center gap-3 text-amber-400 mb-3">
          <div className="p-2 bg-amber-500/10 rounded-xl">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h3 id="reset-modal-title" className="text-lg font-bold text-white">
            ¿Reiniciar registros?
          </h3>
        </div>
        <p className="text-slate-400 text-sm mb-6 leading-relaxed">
          Esta acción eliminará todos los cuestionarios del día actual para comenzar la siguiente sesión de entrenamiento desde cero.
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm transition-colors whitespace-nowrap"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 min-h-[44px] py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-sm transition-colors shadow-lg shadow-rose-900/30 whitespace-nowrap"
          >
            Sí, limpiar día
          </button>
        </div>
      </div>
    </div>
  );
}

interface ConfirmSyncModalProps {
  isOpen: boolean;
  sheetTitle: string;
  recordCount: number;
  onClose: () => void;
  onConfirm: () => void;
}

export function ConfirmSyncModal({
  isOpen,
  sheetTitle,
  recordCount,
  onClose,
  onConfirm,
}: ConfirmSyncModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="sync-modal-title"
    >
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-sm w-full p-6 shadow-2xl fade-in">
        <div className="flex items-center gap-3 text-emerald-400 mb-3">
          <div className="p-2 bg-emerald-500/10 rounded-xl">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h3 id="sync-modal-title" className="text-lg font-bold text-white">
            ¿Actualizar hoja de Google Sheets?
          </h3>
        </div>
        <p className="text-slate-400 text-sm mb-6 leading-relaxed">
          Se reemplazarán las filas de la pestaña{' '}
          <strong className="text-slate-200 font-semibold">{sheetTitle}</strong> con los{' '}
          <strong className="text-slate-200 font-semibold tabular-nums">{recordCount}</strong>{' '}
          registros actuales del día.
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm transition-colors whitespace-nowrap"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 min-h-[44px] py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-colors whitespace-nowrap"
          >
            Confirmar
          </button>
        </div>
      </div>
    </div>
  );
}
