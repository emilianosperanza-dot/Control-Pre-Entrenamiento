import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Send,
} from 'lucide-react';
import {
  INJURY_SEVERITIES,
  INJURY_ZONES,
  SCALE_LABELS,
  ToastType,
  WellnessRecord,
  getScoreColorClass,
} from '../types';

interface PlayerFormProps {
  roster: string[];
  onSubmitRecord: (record: WellnessRecord) => void;
  onNotify: (message: string, type: ToastType) => void;
}

const SCALE_VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

interface ScaleSelectorProps {
  stepNumber: number;
  title: string;
  subtitle: string;
  value: number | null;
  minLabel: string;
  maxLabel: string;
  onChange: (val: number) => void;
}

function ScaleSelector({
  stepNumber,
  title,
  subtitle,
  value,
  minLabel,
  maxLabel,
  onChange,
}: ScaleSelectorProps) {
  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-full bg-slate-800 text-emerald-400 text-xs flex items-center justify-center font-bold shrink-0 tabular-nums">
              {stepNumber}
            </span>
            {title}
          </h3>
          <p className="text-xs text-slate-400 mt-1 ml-8.5">{subtitle}</p>
        </div>
        <div className="text-right shrink-0">
          <span
            className={`text-2xl font-extrabold tabular-nums ${
              value === null ? 'text-emerald-400' : getScoreColorClass(value)
            }`}
          >
            {value ?? '-'}
          </span>
          <span className="text-xs text-slate-500 font-medium">/10</span>
        </div>
      </div>

      <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 pt-1" role="radiogroup" aria-label={title}>
        {SCALE_VALUES.map((num) => {
          const isSelected = value === num;
          let selectedClass = '';
          if (num <= 4) {
            selectedClass =
              'bg-rose-500 border-rose-400 text-white shadow-lg shadow-rose-950/50 scale-105';
          } else if (num <= 6) {
            selectedClass =
              'bg-amber-500 border-amber-400 text-slate-950 shadow-lg shadow-amber-950/50 scale-105';
          } else {
            selectedClass =
              'bg-emerald-500 border-emerald-400 text-slate-950 shadow-lg shadow-emerald-950/50 scale-105';
          }

          return (
            <button
              key={num}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onChange(num)}
              className={`scale-btn min-h-[44px] h-11 rounded-xl text-sm border tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                isSelected
                  ? `font-extrabold ${selectedClass}`
                  : value !== null
                    ? 'font-bold border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-100 hover:border-slate-600'
                    : 'font-bold border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500 hover:bg-slate-800'
              }`}
            >
              {num}
            </button>
          );
        })}
      </div>

      <div className="flex justify-between text-[11px] font-medium text-slate-400 px-0.5">
        <span>{minLabel}</span>
        <span className="text-slate-200 font-semibold">
          {value !== null ? SCALE_LABELS[value] : 'Selecciona un valor'}
        </span>
        <span>{maxLabel}</span>
      </div>
    </div>
  );
}

export function PlayerForm({ roster, onSubmitRecord, onNotify }: PlayerFormProps) {
  const [isManualName, setIsManualName] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState('');
  const [manualName, setManualName] = useState('');
  const [sleep, setSleep] = useState<number | null>(null);
  const [energy, setEnergy] = useState<number | null>(null);
  const [hasInjury, setHasInjury] = useState(false);
  const [injuryZone, setInjuryZone] = useState('');
  const [injurySeverity, setInjurySeverity] = useState(INJURY_SEVERITIES[0]);
  const [injuryDetails, setInjuryDetails] = useState('');

  const manualInputRef = useRef<HTMLInputElement>(null);
  const injuryTextRef = useRef<HTMLTextAreaElement>(null);

  const handleToggleMode = () => {
    setIsManualName((prev) => {
      const next = !prev;
      if (next) {
        window.setTimeout(() => manualInputRef.current?.focus(), 40);
      }
      return next;
    });
  };

  const handleSelectInjury = (value: boolean) => {
    setHasInjury(value);
    if (value) {
      window.setTimeout(() => injuryTextRef.current?.focus(), 60);
    }
  };

  const resetForm = () => {
    setSelectedPlayer('');
    setManualName('');
    setSleep(null);
    setEnergy(null);
    setHasInjury(false);
    setInjuryZone('');
    setInjurySeverity(INJURY_SEVERITIES[0]);
    setInjuryDetails('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const name = (isManualName ? manualName : selectedPlayer).trim();
    if (!name) {
      onNotify('Por favor, selecciona o escribe tu nombre.', 'error');
      return;
    }
    if (sleep === null) {
      onNotify('Indica cómo has descansado (1 al 10).', 'error');
      return;
    }
    if (energy === null) {
      onNotify('Indica tu nivel de energía actual (1 al 10).', 'error');
      return;
    }
    const cleanInjuryDetails = hasInjury ? injuryDetails.trim() : '';
    if (hasInjury && !cleanInjuryDetails) {
      onNotify('Por favor, describe brevemente tu molestia.', 'error');
      return;
    }

    const timestamp = new Date().toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const record: WellnessRecord = {
      id: Date.now().toString(),
      name,
      sleep,
      energy,
      hasInjury,
      injuryZone: hasInjury ? injuryZone : '',
      injurySeverity: hasInjury ? injurySeverity : '',
      injuryDetails: cleanInjuryDetails,
      timestamp,
    };

    onSubmitRecord(record);
    resetForm();
  };

  return (
    <section className="fade-in max-w-3xl mx-auto space-y-5">
      {/* Tarjeta de Bienvenida */}
      <div className="bg-gradient-to-r from-emerald-950/60 to-slate-900 border border-emerald-500/20 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5">
        <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 shrink-0">
          <ClipboardList className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-sm sm:text-base font-bold text-white">
            Cuestionario de Bienestar Diario
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5 leading-relaxed">
            Responde con sinceridad antes de saltar al campo. Tu cuerpo técnico ajustará las cargas si es necesario.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* 1. Identificación del Jugador */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor={isManualName ? 'player-input' : 'player-select'}
              className="text-sm sm:text-base font-bold text-white flex items-center gap-2.5"
            >
              <span className="w-6 h-6 rounded-full bg-slate-800 text-emerald-400 text-xs flex items-center justify-center font-bold shrink-0 tabular-nums">
                1
              </span>
              ¿Quién eres?
            </label>
            <button
              type="button"
              onClick={handleToggleMode}
              className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold transition-colors whitespace-nowrap shrink-0 py-1 px-2 rounded-lg hover:bg-emerald-500/10"
            >
              {isManualName ? 'Elegir de la lista' : 'Escribir nombre manual'}
            </button>
          </div>

          {!isManualName ? (
            <div className="relative">
              <select
                id="player-select"
                value={selectedPlayer}
                onChange={(e) => setSelectedPlayer(e.target.value)}
                className="w-full min-h-[48px] bg-slate-950 border border-slate-700 rounded-xl px-4 pr-10 py-3.5 text-sm font-medium text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:border-emerald-500 appearance-none cursor-pointer"
              >
                <option value="" disabled>
                  Selecciona tu nombre...
                </option>
                {roster.map((player) => (
                  <option key={player} value={player}>
                    {player}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          ) : (
            <input
              ref={manualInputRef}
              id="player-input"
              type="text"
              value={manualName}
              onChange={(e) => setManualName(e.target.value)}
              placeholder="Ej: 17 - David García"
              className="w-full min-h-[48px] bg-slate-950 border border-slate-700 rounded-xl px-4 py-3.5 text-sm font-medium text-white placeholder-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:border-emerald-500"
            />
          )}
        </div>

        {/* 2. Escala de Descanso */}
        <ScaleSelector
          stepNumber={2}
          title="¿Cómo has descansado?"
          subtitle="Calidad y horas de sueño de anoche"
          value={sleep}
          minLabel="Muy mal (1)"
          maxLabel="Excelente (10)"
          onChange={setSleep}
        />

        {/* 3. Escala de Energía */}
        <ScaleSelector
          stepNumber={3}
          title="Nivel de energía actual"
          subtitle="¿Con cuántas fuerzas llegas al entrenamiento?"
          value={energy}
          minLabel="Agotado (1)"
          maxLabel="Al 100% (10)"
          onChange={setEnergy}
        />

        {/* 4. Molestia o Lesión */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-white flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-full bg-slate-800 text-emerald-400 text-xs flex items-center justify-center font-bold shrink-0 mt-0.5 tabular-nums">
                4
              </span>
              <span>¿Tienes alguna molestia que te limite entrenar al 100%?</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1 ml-8.5">
              Dolor muscular, sobrecarga o golpe reciente
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => handleSelectInjury(false)}
              className={`min-h-[48px] flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl border-2 font-bold text-sm transition-all whitespace-nowrap ${
                !hasInjury
                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                  : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-600 hover:text-slate-200'
              }`}
            >
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              No, estoy bien
            </button>
            <button
              type="button"
              onClick={() => handleSelectInjury(true)}
              className={`min-h-[48px] flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl border-2 font-bold text-sm transition-all whitespace-nowrap ${
                hasInjury
                  ? 'border-rose-500 bg-rose-500/10 text-rose-400'
                  : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-600 hover:text-slate-200'
              }`}
            >
              <AlertCircle className="w-5 h-5 shrink-0" />
              Sí, tengo molestia
            </button>
          </div>

          {hasInjury && (
            <div className="pt-2 fade-in space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="injury-zone"
                    className="block text-xs font-semibold text-rose-300 mb-1.5"
                  >
                    Zona afectada
                  </label>
                  <select
                    id="injury-zone"
                    value={injuryZone}
                    onChange={(e) => setInjuryZone(e.target.value)}
                    className="w-full min-h-[44px] bg-slate-950 border border-rose-500/40 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                  >
                    <option value="">Selecciona una zona...</option>
                    {INJURY_ZONES.map((zone) => (
                      <option key={zone} value={zone}>
                        {zone}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="injury-severity"
                    className="block text-xs font-semibold text-rose-300 mb-1.5"
                  >
                    Nivel de limitación
                  </label>
                  <select
                    id="injury-severity"
                    value={injurySeverity}
                    onChange={(e) => setInjurySeverity(e.target.value)}
                    className="w-full min-h-[44px] bg-slate-950 border border-rose-500/40 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                  >
                    {INJURY_SEVERITIES.map((sev) => (
                      <option key={sev} value={sev}>
                        {sev}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label
                  htmlFor="injury-text"
                  className="block text-xs font-semibold text-rose-300 mb-1.5"
                >
                  Describe brevemente la molestia
                </label>
                <textarea
                  ref={injuryTextRef}
                  id="injury-text"
                  rows={2}
                  value={injuryDetails}
                  onChange={(e) => setInjuryDetails(e.target.value)}
                  placeholder="Ej: Ligera sobrecarga al esprintar..."
                  className="w-full bg-slate-950 border border-rose-500/50 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                />
              </div>
            </div>
          )}
        </div>

        {/* Botón Principal de Envío */}
        <button
          type="submit"
          className="w-full min-h-[54px] py-4 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 active:scale-[0.99] text-slate-950 font-extrabold text-base shadow-xl shadow-emerald-950/50 transition-all flex items-center justify-center gap-2.5 cursor-pointer"
        >
          <Send className="w-5 h-5 stroke-[2.5]" />
          Enviar registro
        </button>
      </form>
    </section>
  );
}
