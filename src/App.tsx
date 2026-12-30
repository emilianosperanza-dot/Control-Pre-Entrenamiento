import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { LayoutDashboard, UserCheck } from 'lucide-react';
import { ClubCrest } from './components/ClubCrest';
import { CoachDashboard } from './components/CoachDashboard';
import { ConfirmResetModal, ConfirmSyncModal, PinModal } from './components/Modals';
import { PlayerForm } from './components/PlayerForm';
import { ToastContainer } from './components/ToastContainer';
import {
  fetchRecordsFromWebhook,
  postRecordToWebhook,
} from './services/appsScriptTemplate';
import {
  clearAccessToken,
  getAccessToken,
  googleSignIn,
  initAuth,
  logout as googleLogout,
} from './services/googleAuth';
import {
  AuthExpiredError,
  LinkedSpreadsheet,
  appendRecordToSpreadsheet,
  createWellnessSpreadsheet,
  extractSpreadsheetId,
  getSpreadsheetMetadata,
  syncAllRecordsToSpreadsheet,
} from './services/googleSheets';
import {
  COACH_PIN,
  DEFAULT_ROSTER,
  DEFAULT_SHEETS_WEBHOOK_URL,
  INITIAL_RECORDS,
  ROSTER_KEY,
  SHEETS_URL_KEY,
  STORAGE_KEY,
  TabView,
  ToastItem,
  ToastType,
  WellnessRecord,
} from './types';

const LINKED_SHEET_KEY = 'control_pre_entreno_linked_sheet_v1';

function readInitialRecords(): WellnessRecord[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback to initial records
  }
  return [...INITIAL_RECORDS];
}

function readInitialRoster(): string[] {
  try {
    const saved = localStorage.getItem(ROSTER_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback to default roster
  }
  return [...DEFAULT_ROSTER];
}

function readInitialSheetsUrl(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get('sheet');
    if (fromQuery && /^https?:\/\//i.test(fromQuery)) {
      localStorage.setItem(SHEETS_URL_KEY, fromQuery);
      return fromQuery;
    }
    const saved = localStorage.getItem(SHEETS_URL_KEY);
    return saved !== null ? saved : DEFAULT_SHEETS_WEBHOOK_URL;
  } catch {
    return DEFAULT_SHEETS_WEBHOOK_URL;
  }
}

function readInitialLinkedSheet(): LinkedSpreadsheet | null {
  try {
    const saved = localStorage.getItem(LINKED_SHEET_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed?.spreadsheetId && parsed?.spreadsheetUrl) return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

export default function App() {
  const [records, setRecords] = useState<WellnessRecord[]>(readInitialRecords);
  const [roster, setRoster] = useState<string[]>(readInitialRoster);
  const [sheetsUrl, setSheetsUrl] = useState<string>(readInitialSheetsUrl);
  const [linkedSheet, setLinkedSheet] = useState<LinkedSpreadsheet | null>(
    readInitialLinkedSheet
  );

  // Firebase Auth / Google Sheets state (token cached strictly in memory)
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [isSigningInGoogle, setIsSigningInGoogle] = useState(false);
  const [googleAuthNotice, setGoogleAuthNotice] = useState<string | null>(null);
  const [isCreatingSheet, setIsCreatingSheet] = useState(false);
  const [isSyncingSheet, setIsSyncingSheet] = useState(false);
  const [isLoadingWebhook, setIsLoadingWebhook] = useState(false);
  const [webhookReadError, setWebhookReadError] = useState<string | null>(null);
  const [lastWebhookSync, setLastWebhookSync] = useState<string | null>(null);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);

  const [activeTab, setActiveTab] = useState<TabView>('player');
  const [isCoachUnlocked, setIsCoachUnlocked] = useState(false);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const todayFormatted = useMemo(() => {
    return new Date().toLocaleDateString('es-ES', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  }, []);

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, token) => {
        setGoogleUser(signedInUser);
        setGoogleToken(token);
      },
      () => {
        setGoogleUser(null);
        setGoogleToken(null);
      }
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch (err) {
      console.error('Error guardando registros localmente:', err);
    }
  }, [records]);

  useEffect(() => {
    try {
      localStorage.setItem(ROSTER_KEY, JSON.stringify(roster));
    } catch (err) {
      console.error('Error guardando plantilla localmente:', err);
    }
  }, [roster]);

  useEffect(() => {
    try {
      localStorage.setItem(SHEETS_URL_KEY, sheetsUrl);
    } catch (err) {
      console.error('Error guardando URL de Google Sheets:', err);
    }
  }, [sheetsUrl]);

  useEffect(() => {
    try {
      if (linkedSheet) {
        localStorage.setItem(LINKED_SHEET_KEY, JSON.stringify(linkedSheet));
      } else {
        localStorage.removeItem(LINKED_SHEET_KEY);
      }
    } catch (err) {
      console.error('Error guardando metadatos de la hoja:', err);
    }
  }, [linkedSheet]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 3600);
    },
    [dismissToast]
  );

  const handleAuthExpired = useCallback(() => {
    clearAccessToken();
    setGoogleToken(null);
    setGoogleAuthNotice('Tu sesión de Google caducó. Vuelve a iniciar sesión.');
    showToast('Sesión de Google caducada. Inicia sesión de nuevo.', 'error');
  }, [showToast]);

  const handleGoogleSignIn = async () => {
    setIsSigningInGoogle(true);
    setGoogleAuthNotice(null);
    try {
      const result = await googleSignIn();
      setGoogleUser(result.user);
      setGoogleToken(result.accessToken);

      if (!linkedSheet) {
        setIsCreatingSheet(true);
        try {
          const created = await createWellnessSpreadsheet(result.accessToken, records);
          setLinkedSheet(created);
          showToast('¡Hoja de Google Sheets creada y enlazada!', 'success');
        } catch (sheetErr) {
          if (sheetErr instanceof AuthExpiredError) {
            handleAuthExpired();
          } else {
            console.error('Error creando hoja tras iniciar sesión:', sheetErr);
            showToast(
              sheetErr instanceof Error
                ? `Conectado, pero no se pudo crear la hoja: ${sheetErr.message}`
                : 'Conectado, pero no se pudo crear la hoja.',
              'error'
            );
          }
        } finally {
          setIsCreatingSheet(false);
        }
      } else {
        showToast('Conectado con Google Sheets.', 'success');
      }
    } catch (err) {
      console.error('Error iniciando sesión con Google:', err);
      setGoogleAuthNotice(
        'No se pudo completar el inicio de sesión. Permite las ventanas emergentes e inténtalo de nuevo.'
      );
    } finally {
      setIsSigningInGoogle(false);
    }
  };

  const handleGoogleSignOut = async () => {
    try {
      await googleLogout();
      setGoogleUser(null);
      setGoogleToken(null);
      showToast('Sesión de Google cerrada.', 'info');
    } catch (err) {
      console.error('Error cerrando sesión:', err);
    }
  };

  const handleCreateSpreadsheet = async () => {
    const token = getAccessToken() || googleToken;
    if (!token) {
      handleAuthExpired();
      return;
    }

    setIsCreatingSheet(true);
    try {
      const created = await createWellnessSpreadsheet(token, records);
      setLinkedSheet(created);
      showToast('Hoja de Google Sheets creada y lista.', 'success');
    } catch (err) {
      if (err instanceof AuthExpiredError) {
        handleAuthExpired();
      } else {
        console.error('Error creando hoja de cálculo:', err);
        showToast(
          err instanceof Error
            ? `No se pudo crear la hoja: ${err.message}`
            : 'No se pudo crear la hoja de Google Sheets.',
          'error'
        );
      }
    } finally {
      setIsCreatingSheet(false);
    }
  };

  const handleLinkExistingSpreadsheet = async (urlOrId: string) => {
    const token = getAccessToken() || googleToken;
    if (!token) {
      handleAuthExpired();
      return;
    }

    const id = extractSpreadsheetId(urlOrId);
    if (!id) {
      showToast('URL o ID de Google Sheets no válido.', 'error');
      return;
    }

    setIsCreatingSheet(true);
    try {
      const meta = await getSpreadsheetMetadata(token, id);
      setLinkedSheet({
        ...meta,
        lastSyncedAt: undefined,
      });
      showToast(`Hoja "${meta.title}" vinculada correctamente.`, 'success');
    } catch (err) {
      if (err instanceof AuthExpiredError) {
        handleAuthExpired();
      } else {
        showToast(
          err instanceof Error
            ? `No se pudo vincular la hoja: ${err.message}`
            : 'No se pudo acceder a esa hoja.',
          'error'
        );
      }
    } finally {
      setIsCreatingSheet(false);
    }
  };

  const handleConfirmSyncSpreadsheet = async () => {
    setIsSyncModalOpen(false);
    const token = getAccessToken() || googleToken;
    if (!token) {
      handleAuthExpired();
      return;
    }
    if (!linkedSheet) return;

    setIsSyncingSheet(true);
    try {
      await syncAllRecordsToSpreadsheet(
        token,
        linkedSheet.spreadsheetId,
        linkedSheet.sheetTitle,
        records
      );
      setLinkedSheet((prev) =>
        prev
          ? {
              ...prev,
              lastSyncedAt: new Date().toLocaleTimeString('es-ES', {
                hour: '2-digit',
                minute: '2-digit',
              }),
            }
          : prev
      );
      showToast('Respuestas sincronizadas en Google Sheets.', 'success');
    } catch (err) {
      if (err instanceof AuthExpiredError) {
        handleAuthExpired();
      } else {
        console.error('Error sincronizando hoja:', err);
        showToast(
          err instanceof Error
            ? `Error al sincronizar: ${err.message}`
            : 'No se pudo sincronizar la hoja.',
          'error'
        );
      }
    } finally {
      setIsSyncingSheet(false);
    }
  };

  const handleUnlinkSpreadsheet = () => {
    setLinkedSheet(null);
    showToast('Hoja desvinculada de la aplicación.', 'info');
  };

  const handleSwitchTab = (tab: TabView) => {
    if (tab === 'coach' && !isCoachUnlocked) {
      setIsPinModalOpen(true);
      return;
    }
    setActiveTab(tab);
  };

  const handleSubmitPin = (pin: string): boolean => {
    if (pin === COACH_PIN) {
      setIsCoachUnlocked(true);
      setIsPinModalOpen(false);
      setActiveTab('coach');
      return true;
    }
    showToast('PIN incorrecto.', 'error');
    return false;
  };

  const handleLockCoach = () => {
    setIsCoachUnlocked(false);
    setActiveTab('player');
    showToast('Panel de entrenador bloqueado.', 'info');
  };

  const handleSubmitRecord = (newRecord: WellnessRecord) => {
    setRecords((prev) => {
      const existingIndex = prev.findIndex(
        (r) => r.name.toLowerCase() === newRecord.name.toLowerCase()
      );
      if (existingIndex !== -1) {
        const updated = [...prev];
        updated[existingIndex] = newRecord;
        return updated;
      }
      return [newRecord, ...prev];
    });

    // Apps Script webhook (no Google login required)
    if (sheetsUrl) {
      postRecordToWebhook(sheetsUrl, newRecord).catch((err) => {
        console.error('Error enviando a webhook de Google Sheets:', err);
      });
    }

    // Direct Google Sheets API append when coach session is connected
    const activeToken = getAccessToken() || googleToken;
    if (activeToken && linkedSheet) {
      appendRecordToSpreadsheet(
        activeToken,
        linkedSheet.spreadsheetId,
        linkedSheet.sheetTitle,
        newRecord
      )
        .then(() => {
          setLinkedSheet((prev) =>
            prev
              ? {
                  ...prev,
                  lastSyncedAt: new Date().toLocaleTimeString('es-ES', {
                    hour: '2-digit',
                    minute: '2-digit',
                  }),
                }
              : prev
          );
        })
        .catch((err) => {
          if (err instanceof AuthExpiredError) {
            handleAuthExpired();
          } else {
            console.error('Error añadiendo fila en Google Sheets:', err);
          }
        });
    }

    const shortName = newRecord.name.split('-').pop()?.trim() || newRecord.name;
    showToast(`¡Gracias, ${shortName}! Registro enviado.`, 'success');
  };

  const handleAddPlayer = (name: string) => {
    setRoster((prev) =>
      [...prev, name].sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }))
    );
    showToast('Jugador añadido a la plantilla.', 'success');
  };

  const handleRemovePlayer = (index: number) => {
    setRoster((prev) => prev.filter((_, i) => i !== index));
    showToast('Jugador eliminado.', 'info');
  };

  const handleSaveSheetsUrl = (url: string) => {
    setSheetsUrl(url);
    showToast(
      url ? 'Webhook de Apps Script guardado.' : 'Webhook eliminado.',
      'info'
    );
  };

  const handleSendTestWebhook = async () => {
    if (!sheetsUrl) {
      showToast('Primero guarda la URL /exec de Apps Script.', 'error');
      return;
    }
    try {
      await postRecordToWebhook(sheetsUrl, {
        id: `test-${Date.now()}`,
        name: 'PRUEBA - Conexión correcta',
        sleep: 8,
        energy: 8,
        hasInjury: false,
        injuryDetails: '',
        timestamp: new Date().toLocaleTimeString('es-ES', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
      showToast(
        'Prueba enviada. Revisa la pestaña "Respuestas" en tu Google Sheet.',
        'success'
      );
    } catch (err) {
      console.error('Error enviando prueba al webhook:', err);
      showToast('No se pudo enviar la prueba al webhook.', 'error');
    }
  };

  const loadFromWebhook = useCallback(
    async (silent = false) => {
      if (!sheetsUrl) {
        if (!silent) {
          showToast('Primero guarda la URL del webhook de Apps Script.', 'error');
        }
        return;
      }
      setIsLoadingWebhook(true);
      setWebhookReadError(null);
      try {
        const fetched = await fetchRecordsFromWebhook(sheetsUrl);
        // Deduplicate keeping the latest submission per player name
        const byName = new Map<string, WellnessRecord>();
        for (const rec of fetched) {
          const key = rec.name.toLowerCase().trim();
          if (!byName.has(key)) {
            byName.set(key, rec);
          }
        }
        const unique = Array.from(byName.values());
        setRecords(unique);
        setLastWebhookSync(
          new Date().toLocaleTimeString('es-ES', {
            hour: '2-digit',
            minute: '2-digit',
          })
        );
        if (!silent) {
          showToast(
            `${unique.length} registro(s) cargados desde Google Sheets.`,
            'success'
          );
        }
      } catch (err) {
        console.error('Error leyendo respuestas desde webhook:', err);
        const msg =
          err instanceof Error
            ? err.message
            : 'No se pudieron cargar las respuestas de Google Sheets.';
        setWebhookReadError(msg);
        if (!silent) {
          showToast(msg, 'error');
        }
      } finally {
        setIsLoadingWebhook(false);
      }
    },
    [sheetsUrl, showToast]
  );

  const handleLoadFromWebhook = () => {
    void loadFromWebhook(false);
  };

  const handleConfirmReset = () => {
    setRecords([]);
    setIsResetModalOpen(false);
    showToast('Registros del día reiniciados correctamente.', 'info');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <PinModal
        isOpen={isPinModalOpen}
        onClose={() => setIsPinModalOpen(false)}
        onSubmitPin={handleSubmitPin}
      />

      <ConfirmResetModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        onConfirm={handleConfirmReset}
      />

      <ConfirmSyncModal
        isOpen={isSyncModalOpen}
        sheetTitle={linkedSheet?.sheetTitle || 'Respuestas'}
        recordCount={records.length}
        onClose={() => setIsSyncModalOpen(false)}
        onConfirm={handleConfirmSyncSpreadsheet}
      />

      {/* Cabecera Principal */}
      <header className="sticky top-0 z-40 bg-slate-950/88 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <ClubCrest className="w-11 h-11" />
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white leading-tight whitespace-nowrap truncate">
                Control <span className="text-emerald-400">Pre-Entreno</span>
              </h1>
              <div className="flex items-center gap-1.5 text-[11px] leading-tight mt-0.5 whitespace-nowrap truncate">
                <span className="text-emerald-400/90 font-semibold">
                  C.F.U. Mira-Sol Baco
                </span>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-400 font-medium capitalize truncate">
                  {todayFormatted}
                </span>
              </div>
            </div>
          </div>

          <nav
            className="flex p-1 bg-slate-900 rounded-xl border border-slate-800 w-full sm:w-auto shrink-0"
            aria-label="Cambiar vista"
          >
            <button
              type="button"
              onClick={() => handleSwitchTab('player')}
              className={`flex-1 sm:flex-none min-h-[40px] flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'player'
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <UserCheck className="w-4 h-4 shrink-0" />
              <span>Jugador</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchTab('coach')}
              className={`flex-1 sm:flex-none min-h-[40px] flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'coach'
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              <span>Entrenador</span>
              <span
                className={`ml-0.5 px-1.5 py-0.5 text-[11px] rounded-md font-bold tabular-nums leading-none ${
                  activeTab === 'coach'
                    ? 'bg-slate-950/20 text-slate-950'
                    : 'bg-slate-800 text-emerald-400'
                }`}
              >
                {records.length}
              </span>
            </button>
          </nav>
        </div>
      </header>

      {/* Contenido Principal */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-16">
        {activeTab === 'player' ? (
          <PlayerForm
            roster={roster}
            onSubmitRecord={handleSubmitRecord}
            onNotify={showToast}
          />
        ) : (
          <CoachDashboard
            records={records}
            roster={roster}
            sheetsUrl={sheetsUrl}
            googleUser={googleUser}
            hasGoogleToken={Boolean(googleToken)}
            isSigningInGoogle={isSigningInGoogle}
            isCreatingSheet={isCreatingSheet}
            isSyncingSheet={isSyncingSheet}
            isLoadingWebhook={isLoadingWebhook}
            webhookReadError={webhookReadError}
            lastWebhookSync={lastWebhookSync}
            linkedSheet={linkedSheet}
            googleAuthNotice={googleAuthNotice}
            onAddPlayer={handleAddPlayer}
            onRemovePlayer={handleRemovePlayer}
            onSaveSheetsUrl={handleSaveSheetsUrl}
            onLoadFromWebhook={handleLoadFromWebhook}
            onSendTestWebhook={handleSendTestWebhook}
            onGoogleSignIn={handleGoogleSignIn}
            onGoogleSignOut={handleGoogleSignOut}
            onCreateSpreadsheet={handleCreateSpreadsheet}
            onRequestSyncSpreadsheet={() => setIsSyncModalOpen(true)}
            onLinkExistingSpreadsheet={handleLinkExistingSpreadsheet}
            onUnlinkSpreadsheet={handleUnlinkSpreadsheet}
            onOpenResetModal={() => setIsResetModalOpen(true)}
            onLockCoach={handleLockCoach}
            onNotify={showToast}
          />
        )}
      </main>

      <footer className="border-t border-slate-900 py-4 px-4 text-center text-xs text-slate-500">
        Control Pre-Entreno · C.F.U. Mira-Sol Baco · Datos guardados localmente en este dispositivo
      </footer>
    </div>
  );
}
