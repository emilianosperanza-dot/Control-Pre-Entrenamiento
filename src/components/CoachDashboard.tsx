import React, { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  AlertOctagon,
  ClipboardX,
  Loader2,
  Lock,
  Moon,
  RefreshCw,
  RotateCcw,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { LinkedSpreadsheet } from '../services/googleSheets';
import {
  FilterKey,
  StatusKey,
  ToastType,
  WellnessRecord,
  getPlayerStatus,
  getScoreColorClass,
} from '../types';
import { GoogleSheetsPanel } from './GoogleSheetsPanel';

interface CoachDashboardProps {
  records: WellnessRecord[];
  roster: string[];
  sheetsUrl: string;
  googleUser: User | null;
  hasGoogleToken: boolean;
  isSigningInGoogle: boolean;
  isCreatingSheet: boolean;
  isSyncingSheet: boolean;
  isLoadingWebhook: boolean;
  webhookReadError: string | null;
  lastWebhookSync: string | null;
  linkedSheet: LinkedSpreadsheet | null;
  googleAuthNotice: string | null;
  onAddPlayer: (name: string) => void;
  onRemovePlayer: (index: number) => void;
  onSaveSheetsUrl: (url: string) => void;
  onLoadFromWebhook: () => void;
  onSendTestWebhook: () => void;
  onGoogleSignIn: () => void;
  onGoogleSignOut: () => void;
  onCreateSpreadsheet: () => void;
  onRequestSyncSpreadsheet: () => void;
  onLinkExistingSpreadsheet: (urlOrId: string) => void;
  onUnlinkSpreadsheet: () => void;
  onOpenResetModal: () => void;
  onLockCoach: () => void;
  onNotify: (message: string, type: ToastType) => void;
}

const PRIORITY_ORDER: Record<StatusKey, number> = {
  red: 0,
  yellow: 1,
  green: 2,
};

export function CoachDashboard({
  records,
  roster,
  sheetsUrl,
  googleUser,
  hasGoogleToken,
  isSigningInGoogle,
  isCreatingSheet,
  isSyncingSheet,
  isLoadingWebhook,
  webhookReadError,
  lastWebhookSync,
  linkedSheet,
  googleAuthNotice,
  onAddPlayer,
  onRemovePlayer,
  onSaveSheetsUrl,
  onLoadFromWebhook,
  onSendTestWebhook,
  onGoogleSignIn,
  onGoogleSignOut,
  onCreateSpreadsheet,
  onRequestSyncSpreadsheet,
  onLinkExistingSpreadsheet,
  onUnlinkSpreadsheet,
  onOpenResetModal,
  onLockCoach,
  onNotify,
}: CoachDashboardProps) {
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');
  const [newPlayerName, setNewPlayerName] = useState('');

  const stats = useMemo(() => {
    const count = records.length;
    if (count === 0) {
      return { count: 0, avgSleep: '-', avgEnergy: '-', alerts: 0 };
    }
    const avgSleep = (records.reduce((acc, r) => acc + r.sleep, 0) / count).toFixed(1);
    const avgEnergy = (records.reduce((acc, r) => acc + r.energy, 0) / count).toFixed(1);
    const alerts = records.filter((r) => getPlayerStatus(r).key === 'red').length;
    return { count, avgSleep, avgEnergy, alerts };
  }, [records]);

  const filteredRecords = useMemo(() => {
    return records
      .filter((r) => activeFilter === 'all' || getPlayerStatus(r).key === activeFilter)
      .sort(
        (a, b) =>
          PRIORITY_ORDER[getPlayerStatus(a).key] - PRIORITY_ORDER[getPlayerStatus(b).key]
      );
  }, [records, activeFilter]);

  const handleAddPlayerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPlayerName.trim();
    if (!trimmed) return;
    if (roster.some((p) => p.toLowerCase() === trimmed.toLowerCase())) {
      onNotify('Ese jugador ya está en la plantilla.', 'error');
      return;
    }
    onAddPlayer(trimmed);
    setNewPlayerName('');
  };

  const filterOptions: { key: FilterKey; label: string; dotClass?: string; activeText?: string }[] = [
    { key: 'all', label: 'Todos' },
    { key: 'red', label: 'Alerta', dotClass: 'bg-rose-500', activeText: 'text-rose-400' },
    { key: 'yellow', label: 'Precaución', dotClass: 'bg-amber-500', activeText: 'text-amber-400' },
    { key: 'green', label: 'Óptimo', dotClass: 'bg-emerald-500', activeText: 'text-emerald-400' },
  ];

  return (
    <section className="fade-in space-y-6">
      {/* Tarjetas de Métricas del Equipo */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold">Registros</span>
            <Users className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-extrabold text-white tabular-nums">
              {stats.count}
            </span>
            <span className="text-xs text-slate-500 font-medium">hoy</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold">Media Descanso</span>
            <Moon className="w-4 h-4 text-sky-400" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-extrabold text-white tabular-nums">
              {stats.avgSleep}
            </span>
            <span className="text-xs text-slate-500 font-medium">/10</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold">Media Energía</span>
            <Zap className="w-4 h-4 text-amber-400" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-extrabold text-white tabular-nums">
              {stats.avgEnergy}
            </span>
            <span className="text-xs text-slate-500 font-medium">/10</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold">Con Alerta</span>
            <AlertOctagon className="w-4 h-4 text-rose-400" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-extrabold text-rose-400 tabular-nums">
              {stats.alerts}
            </span>
            <span className="text-xs text-slate-500 font-medium">jug.</span>
          </div>
        </div>
      </div>

      {/* Barra de Filtros y Acciones */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0"
          role="group"
          aria-label="Filtrar jugadores por estado"
        >
          {filterOptions.map((opt) => {
            const isActive = activeFilter === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setActiveFilter(opt.key)}
                className={`shrink-0 min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-slate-800 text-white border-slate-600'
                    : `bg-slate-900 border-slate-800 hover:border-slate-600 ${
                        opt.activeText ?? 'text-slate-300'
                      }`
                }`}
              >
                {opt.dotClass && (
                  <span className={`w-2 h-2 rounded-full ${opt.dotClass}`} aria-hidden="true" />
                )}
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {sheetsUrl && (
            <button
              type="button"
              disabled={isLoadingWebhook}
              onClick={onLoadFromWebhook}
              className="min-h-[38px] flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-bold transition-colors whitespace-nowrap disabled:opacity-60 cursor-pointer"
              title={lastWebhookSync ? `Última lectura: ${lastWebhookSync} h` : 'Leer registros desde Google Sheets'}
            >
              {isLoadingWebhook ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              {isLoadingWebhook ? 'Actualizando...' : 'Actualizar'}
            </button>
          )}
          <button
            type="button"
            onClick={onLockCoach}
            className="min-h-[38px] flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
            title="Volver a pedir PIN"
          >
            <Lock className="w-3.5 h-3.5" />
            Bloquear
          </button>
          <button
            type="button"
            onClick={onOpenResetModal}
            className="flex-1 sm:flex-none min-h-[38px] flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-rose-950/50 border border-slate-700 hover:border-rose-500/40 text-slate-300 hover:text-rose-300 text-xs font-bold transition-all whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Limpiar / Reiniciar día
          </button>
        </div>
      </div>

      {webhookReadError && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3.5 flex items-start gap-2.5 text-xs text-amber-200 leading-relaxed">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1 min-w-0">
            <p className="font-bold text-amber-300">
              No se pudieron leer las respuestas automáticamente desde Google Sheets
            </p>
            <p>{webhookReadError}</p>
          </div>
        </div>
      )}

      {/* Layout principal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Lista de Tarjetas de Jugadores */}
        <div className="lg:col-span-7 space-y-3">
          {filteredRecords.length === 0 ? (
            <div className="bg-slate-900/50 border border-dashed border-slate-800 rounded-2xl p-10 text-center">
              <div className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center mx-auto mb-3 text-slate-500">
                <ClipboardX className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-200">
                No hay registros para mostrar
              </h3>
              <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                Los cuestionarios que envíen los jugadores aparecerán aquí al instante.
              </p>
            </div>
          ) : (
            filteredRecords.map((record) => {
              const status = getPlayerStatus(record);
              return (
                <article
                  key={record.id}
                  className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-4 sm:p-5 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h4 className="font-bold text-white text-base leading-snug truncate">
                        {record.name}
                      </h4>
                      <div className="flex items-center gap-2 mt-1 text-xs">
                        <span
                          className={`inline-flex items-center gap-1.5 font-bold ${status.textClass}`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${status.dotClass}`}
                            aria-hidden="true"
                          />
                          {status.label}
                        </span>
                        <span className="text-slate-600" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-400 font-medium tabular-nums">
                          {record.date ? `${record.date} · ` : ''}
                          {record.timestamp ? `${record.timestamp} h` : ''}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="flex-1 sm:flex-none bg-slate-950 border border-slate-800/90 rounded-xl px-3.5 py-2 text-center min-w-[84px]">
                        <span className="block text-[11px] font-medium text-slate-400">
                          Descanso
                        </span>
                        <span
                          className={`text-lg font-extrabold tabular-nums ${getScoreColorClass(
                            record.sleep
                          )}`}
                        >
                          {record.sleep}
                          <span className="text-xs text-slate-500 font-medium">/10</span>
                        </span>
                      </div>
                      <div className="flex-1 sm:flex-none bg-slate-950 border border-slate-800/90 rounded-xl px-3.5 py-2 text-center min-w-[84px]">
                        <span className="block text-[11px] font-medium text-slate-400">
                          Energía
                        </span>
                        <span
                          className={`text-lg font-extrabold tabular-nums ${getScoreColorClass(
                            record.energy
                          )}`}
                        >
                          {record.energy}
                          <span className="text-xs text-slate-500 font-medium">/10</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {record.hasInjury && record.injuryDetails && (
                    <div className="mt-3.5 bg-rose-500/10 border border-rose-500/25 rounded-xl p-3.5 flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <div className="text-xs sm:text-sm text-rose-100 leading-relaxed space-y-1 min-w-0">
                        {(record.injuryZone || record.injurySeverity) && (
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                            {record.injuryZone && (
                              <span className="font-bold text-rose-300">
                                {record.injuryZone}
                              </span>
                            )}
                            {record.injuryZone && record.injurySeverity && (
                              <span className="text-rose-400/60" aria-hidden="true">
                                ·
                              </span>
                            )}
                            {record.injurySeverity && (
                              <span className="font-medium text-rose-200/90">
                                {record.injurySeverity}
                              </span>
                            )}
                          </div>
                        )}
                        <p>
                          <strong className="font-bold text-rose-300">Molestia:</strong>{' '}
                          {record.injuryDetails}
                        </p>
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>

        {/* Paneles de Configuración: Google Sheets y Plantilla */}
        <div className="lg:col-span-5 space-y-4">
          <GoogleSheetsPanel
            user={googleUser}
            hasToken={hasGoogleToken}
            isSigningIn={isSigningInGoogle}
            isCreatingSheet={isCreatingSheet}
            isSyncingSheet={isSyncingSheet}
            isLoadingWebhook={isLoadingWebhook}
            linkedSheet={linkedSheet}
            sheetsWebhookUrl={sheetsUrl}
            recordCount={records.length}
            authNotice={googleAuthNotice}
            onGoogleSignIn={onGoogleSignIn}
            onGoogleSignOut={onGoogleSignOut}
            onCreateSpreadsheet={onCreateSpreadsheet}
            onRequestSyncSpreadsheet={onRequestSyncSpreadsheet}
            onLinkExistingSpreadsheet={onLinkExistingSpreadsheet}
            onUnlinkSpreadsheet={onUnlinkSpreadsheet}
            onSaveWebhookUrl={onSaveSheetsUrl}
            onLoadFromWebhook={onLoadFromWebhook}
            onSendTestWebhook={onSendTestWebhook}
            onNotify={onNotify}
          />

          {/* Gestión de Plantilla */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-400" />
                Gestionar plantilla
              </h3>
              <span className="text-xs font-semibold text-slate-400 tabular-nums">
                {roster.length} jugadores
              </span>
            </div>

            <form onSubmit={handleAddPlayerSubmit} className="flex gap-2">
              <input
                type="text"
                value={newPlayerName}
                onChange={(e) => setNewPlayerName(e.target.value)}
                placeholder="Ej: 15 - Iker López"
                className="flex-1 min-w-0 min-h-[42px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              />
              <button
                type="submit"
                className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-colors shrink-0 whitespace-nowrap cursor-pointer"
              >
                Añadir
              </button>
            </form>

            <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
              {roster.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4">
                  No hay jugadores en la lista.
                </p>
              ) : (
                roster.map((player, index) => (
                  <div
                    key={`${player}-${index}`}
                    className="flex items-center justify-between gap-2 bg-slate-950 border border-slate-800/80 rounded-xl px-3 py-2"
                  >
                    <span className="text-xs sm:text-sm text-slate-200 truncate">
                      {player}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemovePlayer(index)}
                      className="text-slate-500 hover:text-rose-400 transition-colors p-1.5 -mr-1 rounded-lg cursor-pointer"
                      title="Eliminar jugador"
                      aria-label={`Eliminar a ${player}`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
