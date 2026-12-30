import { useState } from 'react';

export function ClubCrest({ className = 'w-11 h-11' }: { className?: string }) {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      className={`${className} rounded-full bg-slate-900 border border-emerald-500/40 flex items-center justify-center shrink-0 overflow-hidden shadow-md shadow-emerald-950/60`}
    >
      {!imgError ? (
        <img
          src="./assets/aistudio/escudo_42406b96.webp"
          alt="Escudo C.F.U. Mira-Sol Baco"
          className="w-full h-full object-cover scale-[1.02]"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
        />
      ) : (
        <span className="text-[11px] font-extrabold text-emerald-400 tracking-tight">
          BACO
        </span>
      )}
    </div>
  );
}
