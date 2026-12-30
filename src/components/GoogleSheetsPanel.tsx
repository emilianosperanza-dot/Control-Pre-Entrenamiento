import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  DownloadCloud,
  ExternalLink,
  FilePlus2,
  Loader2,
  LogOut,
  RefreshCw,
  Send,
  Share2,
  Sheet,
  Unlink,
} from 'lucide-react';
import { APPS_SCRIPT_CODE } from '../services/appsScriptTemplate';
import { LinkedSpreadsheet } from '../services/googleSheets';
import {
  DEFAULT_PUBLIC_APP_URL,
  DEFAULT_SHEETS_WEBHOOK_URL,
  ToastType,
  isValidWebhookUrl,
} from '../types';

interface GoogleSheetsPanelProps {
  user: User | null;
  hasToken: boolean;
  isSigningIn: boolean;
  isCreatingSheet: boolean;
  isSyncingSheet: boolean;
  isLoadingWebhook: boolean;
  linkedSheet: LinkedSpreadsheet | null;
  sheetsWebhookUrl: string;
  recordCount: number;
  authNotice: string | null;
  onGoogleSignIn: () => void;
  onGoogleSignOut: () => void;
  onCreateSpreadsheet: () => void;
  onRequestSyncSpreadsheet: () => void;
  onLinkExistingSpreadsheet: (urlOrId: string) => void;
  onUnlinkSpreadsheet: () => void;
  onSaveWebhookUrl: (url: string) => void;
  onLoadFromWebhook: () => void;
  onSendTestWebhook: () => void;
  onNotify: (message: string, type: ToastType) => void;
}

export function GoogleSheetsPanel({
  user,
  hasToken,
  isSigningIn,
  isCreatingSheet,
  isSyncingSheet,
  isLoadingWebhook,
  linkedSheet,
  sheetsWebhookUrl,
  recordCount,
  authNotice,
  onGoogleSignIn,
  onGoogleSignOut,
  onCreateSpreadsheet,
  onRequestSyncSpreadsheet,
  onLinkExistingSpreadsheet,
  onUnlinkSpreadsheet,
  onSaveWebhookUrl,
  onLoadFromWebhook,
  onSendTestWebhook,
  onNotify,
}: GoogleSheetsPanelProps) {
  const [webhookInput, setWebhookInput] = useState(sheetsWebhookUrl);
  const [showScriptCode, setShowScriptCode] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [copiedPlayerLink, setCopiedPlayerLink] = useState(false);
  const [publicAppUrl, setPublicAppUrl] = useState(() => {
    try {
      return (
        localStorage.getItem('control_pre_entreno_public_url_v1') ||
        DEFAULT_PUBLIC_APP_URL
      );
    } catch {
      return DEFAULT_PUBLIC_APP_URL;
    }
  });
  const [showPublicUrlInput, setShowPublicUrlInput] = useState(false);
  const [showGoogleAuth, setShowGoogleAuth] = useState(Boolean(linkedSheet || hasToken));
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [existingUrl, setExistingUrl] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);

  const isPreviewHost =
    typeof window !== 'undefined' &&
    (window.location.hostname.startsWith('ais-dev-') ||
      window.location.hostname.startsWith('ais-pre-'));

  useEffect(() => {
    setWebhookInput(sheetsWebhookUrl);
  }, [sheetsWebhookUrl]);

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_CODE);
      setCopiedScript(true);
      onNotify('Código Apps Script copiado.', 'success');
      window.setTimeout(() => setCopiedScript(false), 2200);
    } catch {
      onNotify('No se pudo copiar el código.', 'error');
    }
  };

  const handleCopyUrl = async () => {
    if (!linkedSheet?.spreadsheetUrl) return;
    try {
      await navigator.clipboard.writeText(linkedSheet.spreadsheetUrl);
      setCopiedUrl(true);
      onNotify('Enlace copiado al portapapeles.', 'info');
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      onNotify('No se pudo copiar el enlace.', 'error');
    }
  };

  const handleSavePublicUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = publicAppUrl.trim();
    if (trimmed && !isValidWebhookUrl(trimmed)) {
      onNotify('Introduce una URL válida (https://...).', 'error');
      return;
    }
    try {
      if (trimmed) {
        localStorage.setItem('control_pre_entreno_public_url_v1', trimmed);
      } else {
        localStorage.removeItem('control_pre_entreno_public_url_v1');
      }
    } catch {
      // ignore storage errors
    }
    setShowPublicUrlInput(false);
    onNotify(
      trimmed
        ? 'URL pública guardada para compartir con jugadores.'
        : 'URL pública eliminada.',
      'info'
    );
  };

  const handleCopyPlayerLink = async () => {
    if (!sheetsWebhookUrl) return;
    try {
      const base =
        publicAppUrl.trim() || window.location.origin + window.location.pathname;
      const shareUrl = new URL(base);
      if (sheetsWebhookUrl !== DEFAULT_SHEETS_WEBHOOK_URL) {
        shareUrl.searchParams.set('sheet', sheetsWebhookUrl);
      }
      await navigator.clipboard.writeText(shareUrl.toString());
      setCopiedPlayerLink(true);
      onNotify(
        isPreviewHost && !publicAppUrl.trim()
          ? 'Enlace copiado (aviso: es el link de vista previa, pega la URL publicada para evitar "Cookie check").'
          : 'Enlace publicado para jugadores copiado.',
        isPreviewHost && !publicAppUrl.trim() ? 'info' : 'success'
      );
      window.setTimeout(() => setCopiedPlayerLink(false), 2800);
    } catch {
      onNotify('No se pudo copiar el enlace para jugadores.', 'error');
    }
  };

  const handleWebhookSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = webhookInput.trim();
    if (!isValidWebhookUrl(trimmed)) {
      onNotify('Introduce una URL válida (https://script.google.com/...).', 'error');
      return;
    }
    if (trimmed && trimmed.includes('docs.google.com/spreadsheets')) {
      onNotify(
        'Esa es la URL de la hoja. Debes pegar la URL /exec de Apps Script.',
        'error'
      );
      return;
    }
    if (trimmed && trimmed.endsWith('/dev')) {
      onNotify(
        'Usa la URL terminada en /exec (Implementar → Aplicación web), no /dev.',
        'error'
      );
      return;
    }
    onSaveWebhookUrl(trimmed);
  };

  const handleLinkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!existingUrl.trim()) return;
    onLinkExistingSpreadsheet(existingUrl.trim());
    setExistingUrl('');
    setShowLinkInput(false);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Sheet className="w-4 h-4 text-emerald-400" />
          Google Sheets (sin iniciar sesión)
        </h3>
        <span
          className={`text-xs font-bold ${
            sheetsWebhookUrl
              ? 'text-emerald-400'
              : linkedSheet && hasToken
                ? 'text-emerald-400'
                : 'text-slate-400'
          }`}
        >
          {sheetsWebhookUrl
            ? 'Conectado'
            : linkedSheet && hasToken
              ? 'Conectado'
              : 'Sin conectar'}
        </span>
      </div>

      {/* Flujo principal: Apps Script Webhook (SIN iniciar sesión) */}
      <div className="space-y-3">
        <p className="text-xs text-slate-400 leading-relaxed">
          Conecta tu hoja con{' '}
          <strong className="text-slate-200 font-semibold">Google Apps Script</strong>{' '}
          para enviar y leer respuestas desde cualquier móvil{' '}
          <strong className="text-emerald-300 font-semibold">sin iniciar sesión</strong>.
        </p>

        <form onSubmit={handleWebhookSubmit} className="flex gap-2">
          <input
            type="url"
            value={webhookInput}
            onChange={(e) => setWebhookInput(e.target.value)}
            placeholder="https://script.google.com/macros/s/.../exec"
            className="flex-1 min-w-0 min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          />
          <button
            type="submit"
            className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-colors shrink-0 whitespace-nowrap cursor-pointer"
          >
            Guardar
          </button>
        </form>

        {sheetsWebhookUrl && (
          <div className="space-y-2">
            {isPreviewHost && !publicAppUrl.trim() && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-2.5 text-[11px] text-amber-200 leading-snug space-y-1.5">
                <p>
                  Estás en la vista previa (puede mostrar{' '}
                  <strong className="text-amber-300">"Cookie check"</strong> en WhatsApp).{' '}
                  Publica la app y pega tu enlace público para que salga el título{' '}
                  <strong className="text-white">Control Pre-Entreno</strong> y el escudo.
                </p>
                <button
                  type="button"
                  onClick={() => setShowPublicUrlInput(true)}
                  className="text-amber-300 hover:text-amber-200 font-bold underline underline-offset-2 cursor-pointer"
                >
                  Pegar URL pública publicada
                </button>
              </div>
            )}
            {(showPublicUrlInput || publicAppUrl) && (
              <form onSubmit={handleSavePublicUrl} className="flex gap-2 fade-in">
                <input
                  type="url"
                  value={publicAppUrl}
                  onChange={(e) => setPublicAppUrl(e.target.value)}
                  placeholder="https://tu-app-publicada.run.app"
                  className="flex-1 min-w-0 min-h-[38px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                />
                <button
                  type="submit"
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs shrink-0 cursor-pointer"
                >
                  Guardar
                </button>
              </form>
            )}
            <button
              type="button"
              onClick={handleCopyPlayerLink}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 font-bold text-xs transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              {copiedPlayerLink ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  Enlace para jugadores copiado
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4" />
                  Copiar enlace para móviles de jugadores
                </>
              )}
            </button>
            <p className="text-[11px] text-slate-400 leading-snug">
              Comparte ese enlace por WhatsApp con el equipo: así cada móvil enviará sus respuestas automáticamente a la pestaña{' '}
              <strong className="text-slate-200">Respuestas</strong> de tu Sheet.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onSendTestWebhook}
                className="flex-1 min-w-[140px] min-h-[38px] px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-sky-400" />
                Enviar prueba
              </button>
              <button
                type="button"
                disabled={isLoadingWebhook}
                onClick={onLoadFromWebhook}
                className="flex-1 min-w-[140px] min-h-[38px] px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-emerald-500/35 text-emerald-300 font-bold text-xs transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-60 cursor-pointer"
              >
                {isLoadingWebhook ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <DownloadCloud className="w-3.5 h-3.5" />
                )}
                {isLoadingWebhook ? 'Cargando...' : 'Cargar de Sheets'}
              </button>
            </div>
          </div>
        )}

        {/* Guía rápida + Código Apps Script */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-3">
          <ol className="text-[11px] text-slate-300 space-y-1.5 list-decimal list-inside leading-relaxed">
            <li>
              Crea una hoja en Google Sheets y abre{' '}
              <strong className="text-white">Extensiones → Apps Script</strong>.
            </li>
            <li>Borra lo que haya, pega el código de abajo y pulsa <strong className="text-white">Guardar</strong>.</li>
            <li>
              Pulsa <strong className="text-white">Implementar → Nueva implementación → Aplicación web</strong>.
            </li>
            <li>
              En <em>Ejecutar como</em> elige <strong className="text-white">Yo</strong> y en{' '}
              <em>Quién tiene acceso</em> elige <strong className="text-white">Cualquier usuario</strong>. Copia la URL <code className="text-emerald-300">/exec</code> y pégala arriba.
            </li>
          </ol>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopyScript}
              className="flex-1 min-h-[38px] px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              {copiedScript ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  Código copiado
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copiar código Apps Script
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowScriptCode((v) => !v)}
              className="min-h-[38px] px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5" />
              {showScriptCode ? 'Ocultar' : 'Ver código'}
            </button>
          </div>

          {showScriptCode && (
            <pre className="max-h-56 overflow-auto bg-[#070b14] border border-slate-800 rounded-lg p-3 text-[11px] leading-relaxed text-emerald-200/90 font-mono select-all">
              <code>{APPS_SCRIPT_CODE}</code>
            </pre>
          )}
        </div>
      </div>

      {/* Opción alternativa: Conexión directa con cuenta Google */}
      <div className="pt-2 border-t border-slate-800/80">
        <button
          type="button"
          onClick={() => setShowGoogleAuth((v) => !v)}
          className="w-full flex items-center justify-between text-[11px] font-semibold text-slate-400 hover:text-slate-200 transition-colors cursor-pointer py-1"
        >
          <span>Alternativa: conectar con cuenta Google</span>
          {showGoogleAuth ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>

        {showGoogleAuth && (
          <div className="mt-3 space-y-3 fade-in">
            {hasToken && user ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-100 truncate">
                      {user.displayName || 'Cuenta de Google'}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={onGoogleSignOut}
                    className="text-slate-400 hover:text-slate-100 transition-colors p-1.5 rounded-lg shrink-0 flex items-center gap-1 text-xs font-medium cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Salir</span>
                  </button>
                </div>

                {linkedSheet ? (
                  <div className="bg-emerald-950/30 border border-emerald-500/25 rounded-xl p-3 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-emerald-300 truncate">
                          {linkedSheet.title}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Pestaña: {linkedSheet.sheetTitle}
                          {linkedSheet.lastSyncedAt
                            ? ` · Actualizada ${linkedSheet.lastSyncedAt} h`
                            : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={onUnlinkSpreadsheet}
                        className="text-slate-500 hover:text-rose-400 transition-colors p-1 rounded-lg shrink-0 cursor-pointer"
                        title="Desvincular hoja"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <a
                      href={linkedSheet.spreadsheetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block w-full bg-slate-950/80 border border-slate-800 hover:border-emerald-500/40 rounded-lg px-2.5 py-1.5 text-[11px] text-emerald-300 underline underline-offset-2 truncate"
                    >
                      {linkedSheet.spreadsheetUrl}
                    </a>

                    <div className="flex flex-wrap gap-2">
                      <a
                        href={linkedSheet.spreadsheetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 min-w-[130px] min-h-[38px] px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Abrir hoja
                      </a>
                      <button
                        type="button"
                        onClick={handleCopyUrl}
                        className="min-h-[38px] px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {copiedUrl ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        Copiar
                      </button>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={isSyncingSheet}
                        onClick={onRequestSyncSpreadsheet}
                        className="flex-1 min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-100 font-semibold text-xs flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
                      >
                        {isSyncingSheet ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <RefreshCw className="w-3.5 h-3.5" />
                        )}
                        Sincronizar ({recordCount})
                      </button>
                      <button
                        type="button"
                        disabled={isCreatingSheet}
                        onClick={onCreateSpreadsheet}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-semibold text-xs flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
                      >
                        {isCreatingSheet ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <FilePlus2 className="w-3.5 h-3.5" />
                        )}
                        Nueva
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={isCreatingSheet}
                      onClick={onCreateSpreadsheet}
                      className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                    >
                      {isCreatingSheet ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <FilePlus2 className="w-4 h-4" />
                      )}
                      Crear hoja de Google Sheets
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowLinkInput((v) => !v)}
                      className="w-full text-[11px] text-slate-400 hover:text-slate-200 font-medium py-1 cursor-pointer"
                    >
                      {showLinkInput ? 'Ocultar enlace' : 'Vincular hoja existente'}
                    </button>
                    {showLinkInput && (
                      <form onSubmit={handleLinkSubmit} className="flex gap-2">
                        <input
                          type="text"
                          value={existingUrl}
                          onChange={(e) => setExistingUrl(e.target.value)}
                          placeholder="URL de Google Sheets..."
                          className="flex-1 min-w-0 min-h-[38px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                        />
                        <button
                          type="submit"
                          className="min-h-[38px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs cursor-pointer"
                        >
                          Vincular
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                {authNotice && (
                  <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-xl px-3 py-2">
                    {authNotice}
                  </p>
                )}
                <button
                  type="button"
                  disabled={isSigningIn || isCreatingSheet}
                  onClick={onGoogleSignIn}
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-[#1f1f1f] border border-slate-300 font-semibold text-xs sm:text-sm transition-all flex items-center justify-center gap-2.5 disabled:opacity-70 cursor-pointer"
                >
                  {isSigningIn || isCreatingSheet ? (
                    <Loader2 className="w-4 h-4 animate-spin text-slate-700" />
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 48 48"
                      className="w-[16px] h-[16px] shrink-0"
                      aria-hidden="true"
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                      <path fill="none" d="M0 0h48v48H0z" />
                    </svg>
                  )}
                  <span>
                    {isCreatingSheet
                      ? 'Creando hoja...'
                      : isSigningIn
                        ? 'Conectando...'
                        : 'Conectar con Google y generar hoja'}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
