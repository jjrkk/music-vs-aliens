import { useEffect, useRef } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { VINYL_BY_ID } from '../data/vinyls';
import { useGameStore } from '../state/gameStore';

export function VinylFoundPopup() {
  const popup = useGameStore((s) => s.foundVinylPopup);
  const dismiss = useGameStore((s) => s.dismissFoundVinylPopup);
  const openedAtRef = useRef<number>(0);

  useEffect(() => {
    if (popup) {
      openedAtRef.current = performance.now();
    }
  }, [popup]);

  useEffect(() => {
    if (!popup) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (performance.now() - openedAtRef.current < 160) return;

      if (
        e.code === 'Enter' ||
        e.code === 'Space' ||
        e.code === 'KeyZ' ||
        e.code === 'Escape' ||
        e.code === 'KeyX'
      ) {
        e.preventDefault();
        soundEngine.playSfx('menuConfirm');
        dismiss();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dismiss, popup]);

  if (!popup) return null;

  const vinyl = VINYL_BY_ID[popup.vinylId];
  if (!vinyl) return null;

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#0d0a18]/75 p-4"
      role="dialog"
      aria-label="Hidden vinyl discovered"
    >
      <div className="rpg-window flex w-full max-w-[460px] flex-col items-center gap-3 rounded-sm px-5 py-4 text-center text-[#fef9ef]">
        <div className="font-retro text-[10px] uppercase tracking-widest text-amber-300">
          ★ WOOFER SNIFFED OUT A HIDDEN VINYL! ★
        </div>

        <svg
          viewBox="0 0 32 32"
          className="animate-vinyl-spin h-20 w-20"
          style={{ shapeRendering: 'crispEdges' }}
          aria-hidden="true"
        >
          <circle cx="16" cy="16" r="15" fill="#0f0d19" stroke="#fef9ef" strokeWidth="1.2" />
          <circle cx="16" cy="16" r="12" fill="none" stroke="#2c2842" strokeWidth="1" />
          <circle cx="16" cy="16" r="9.5" fill="none" stroke="#231f36" strokeWidth="1" />
          <path d="M 16 3 A 13 13 0 0 1 26 9 L 21 13 A 6 6 0 0 0 16 10 Z" fill="#ffffff28" />
          <circle cx="16" cy="16" r="6" fill={vinyl.palette[0]} />
          <circle cx="16" cy="16" r="3.5" fill={vinyl.palette[2]} />
          <circle cx="16" cy="16" r="1.4" fill="#1e1b2e" />
        </svg>

        <div>
          <div className="font-retro text-xs text-[#fef9ef] sm:text-sm">{vinyl.artist}</div>
          <div className="mt-0.5 font-ui text-2xl leading-tight text-amber-200">
            &ldquo;{vinyl.title}&rdquo;
          </div>
          <span className="mt-1 inline-block rounded-sm border border-amber-400/70 bg-amber-500/20 px-2 py-0.5 font-retro text-[8px] uppercase text-amber-200">
            {vinyl.genre} • {vinyl.vibeCost} VIBE
          </span>
        </div>

        <p className="font-ui text-base italic leading-snug text-slate-300">{vinyl.flavorText}</p>

        <div className="rounded-sm border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 font-ui text-base text-emerald-200">
          {popup.autoPacked
            ? 'Added to your Apartment Turntable AND packed into your Battle Crate!'
            : 'Added to your Apartment Turntable shelf! (Swap it into your Battle Crate upstairs.)'}
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playSfx('menuConfirm');
            dismiss();
          }}
          className="mt-1 w-full rounded-sm border-2 border-amber-400 bg-amber-500/25 px-4 py-1.5 font-retro text-[9px] uppercase text-amber-200 hover:bg-amber-500/35"
        >
          AWESOME! [ENTER]
        </button>
      </div>
    </div>
  );
}
