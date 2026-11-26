import { useEffect, useRef } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { useGameStore } from '../state/gameStore';

const CONTROL_ROWS = [
  { keys: 'WASD / Arrow Keys', action: 'Walk around Needle Creek & navigate menus' },
  { keys: 'Enter / Z / Space', action: 'Talk, inspect signs/turntable, confirm actions' },
  { keys: 'Escape / X', action: 'Cancel, go back in submenus, close popups' },
  { keys: 'Tab / I', action: 'Open Audio Gear & Consumables loadout' },
  { keys: 'Space / P (Turntable)', action: 'Spin or stop previewing owned vinyl records' },
  { keys: 'M', action: 'Mute or unmute Tone.js music & SFX instantly' },
  { keys: 'H / ?', action: 'Toggle this Controls Legend anytime' },
];

export function ControlsModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const closeModal = useGameStore((s) => s.closeModal);
  const openedAtRef = useRef<number>(0);

  useEffect(() => {
    if (activeModal === 'controls') {
      openedAtRef.current = performance.now();
    }
  }, [activeModal]);

  useEffect(() => {
    if (activeModal !== 'controls') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (performance.now() - openedAtRef.current < 120) return;

      if (
        e.code === 'Escape' ||
        e.code === 'KeyX' ||
        e.code === 'KeyH' ||
        e.key === '?' ||
        e.code === 'Enter' ||
        e.code === 'Space'
      ) {
        e.preventDefault();
        soundEngine.playSfx('menuCancel');
        closeModal();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal, closeModal]);

  if (activeModal !== 'controls') return null;

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#0d0a18]/80 p-3"
      role="dialog"
      aria-label="Controls Legend"
    >
      <div className="rpg-window flex w-full max-w-[520px] flex-col gap-3 rounded-sm px-4 py-3.5 text-[#fef9ef]">
        <div className="flex items-center justify-between border-b border-[#fef9ef]/20 pb-2">
          <h2 className="font-retro text-xs uppercase tracking-wider text-amber-300">
            Controls Legend
          </h2>
          <button
            type="button"
            onClick={() => {
              soundEngine.playSfx('menuCancel');
              closeModal();
            }}
            className="rounded-sm border border-[#fef9ef]/40 bg-[#1e1b2e] px-2 py-0.5 font-retro text-[9px] text-slate-200 hover:border-amber-300"
          >
            CLOSE [ESC]
          </button>
        </div>

        <div className="space-y-1.5">
          {CONTROL_ROWS.map((row) => (
            <div
              key={row.keys}
              className="flex items-center justify-between gap-3 rounded-sm border border-[#fef9ef]/10 bg-[#25203a] px-2.5 py-1.5"
            >
              <kbd className="shrink-0 rounded border border-amber-400/50 bg-[#1a162b] px-2 py-0.5 font-retro text-[8px] text-amber-200">
                {row.keys}
              </kbd>
              <span className="text-right font-ui text-base leading-tight text-slate-200">
                {row.action}
              </span>
            </div>
          ))}
        </div>

        <div className="rounded-sm border border-teal-400/30 bg-teal-500/10 px-3 py-1.5 font-ui text-base leading-tight text-teal-200">
          Combat Tip: Use Woofer&apos;s <strong className="text-amber-200">Sniff Freq</strong> to
          reveal an alien&apos;s favorite genre, then drop a matching vinyl for{' '}
          <strong className="text-amber-200">1.6x Groove</strong>!
        </div>
      </div>
    </div>
  );
}
