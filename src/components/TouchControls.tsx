import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { useBattleStore } from '../state/battleStore';
import { useGameStore } from '../state/gameStore';

function dispatchKey(type: 'keydown' | 'keyup', code: string, key: string): void {
  window.dispatchEvent(
    new KeyboardEvent(type, {
      code,
      key,
      bubbles: true,
      cancelable: true,
    }),
  );
}

interface TouchControlsProps {
  onOpenGear: () => void;
  onToggleControls: () => void;
}

export function TouchControls({ onOpenGear, onToggleControls }: TouchControlsProps) {
  const screen = useGameStore((s) => s.screen);
  const battleActive = useBattleStore((s) => s.active);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const activeDirRef = useRef<{ code: string; key: string } | null>(null);

  useEffect(() => {
    const check = () => {
      const coarse =
        window.matchMedia('(pointer: coarse)').matches ||
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        window.innerWidth < 768;
      setIsTouchDevice(coarse);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const releaseDirection = useCallback(() => {
    const active = activeDirRef.current;
    if (!active) return;
    activeDirRef.current = null;
    dispatchKey('keyup', active.code, active.key);
  }, []);

  useEffect(() => {
    return () => releaseDirection();
  }, [releaseDirection]);

  const pressDirection = useCallback(
    (code: string, key: string) => {
      void soundEngine.unlock();
      releaseDirection();
      activeDirRef.current = { code, key };
      dispatchKey('keydown', code, key);
    },
    [releaseDirection],
  );

  const tapAction = useCallback((code: string, key: string) => {
    void soundEngine.unlock();
    dispatchKey('keydown', code, key);
    window.setTimeout(() => dispatchKey('keyup', code, key), 40);
  }, []);

  if (!isTouchDevice || screen !== 'playing') {
    return null;
  }

  return (
    <div
      className="touch-none select-none border-t-2 border-[#fef9ef]/15 bg-[#1b172c] px-4 py-3 sm:px-6"
      aria-label="Mobile handheld controls"
    >
      <div className="mx-auto flex max-w-[520px] items-center justify-between gap-4">
        {/* Left: Retro Cross D-Pad */}
        <div className="grid h-[126px] w-[126px] grid-cols-3 grid-rows-3 gap-1">
          <div />
          <button
            type="button"
            aria-label="Move Up"
            onPointerDown={(e) => {
              e.preventDefault();
              pressDirection('ArrowUp', 'ArrowUp');
            }}
            onPointerUp={releaseDirection}
            onPointerLeave={releaseDirection}
            onPointerCancel={releaseDirection}
            className="flex items-center justify-center rounded-t-md border-2 border-[#fef9ef]/35 bg-[#2d2747] font-retro text-xs text-amber-200 active:bg-amber-400 active:text-[#1e1b2e]"
          >
            ▲
          </button>
          <div />

          <button
            type="button"
            aria-label="Move Left"
            onPointerDown={(e) => {
              e.preventDefault();
              pressDirection('ArrowLeft', 'ArrowLeft');
            }}
            onPointerUp={releaseDirection}
            onPointerLeave={releaseDirection}
            onPointerCancel={releaseDirection}
            className="flex items-center justify-center rounded-l-md border-2 border-[#fef9ef]/35 bg-[#2d2747] font-retro text-xs text-amber-200 active:bg-amber-400 active:text-[#1e1b2e]"
          >
            ◄
          </button>
          <div className="flex items-center justify-center rounded-xs bg-[#241f3a]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#151221]" />
          </div>
          <button
            type="button"
            aria-label="Move Right"
            onPointerDown={(e) => {
              e.preventDefault();
              pressDirection('ArrowRight', 'ArrowRight');
            }}
            onPointerUp={releaseDirection}
            onPointerLeave={releaseDirection}
            onPointerCancel={releaseDirection}
            className="flex items-center justify-center rounded-r-md border-2 border-[#fef9ef]/35 bg-[#2d2747] font-retro text-xs text-amber-200 active:bg-amber-400 active:text-[#1e1b2e]"
          >
            ►
          </button>

          <div />
          <button
            type="button"
            aria-label="Move Down"
            onPointerDown={(e) => {
              e.preventDefault();
              pressDirection('ArrowDown', 'ArrowDown');
            }}
            onPointerUp={releaseDirection}
            onPointerLeave={releaseDirection}
            onPointerCancel={releaseDirection}
            className="flex items-center justify-center rounded-b-md border-2 border-[#fef9ef]/35 bg-[#2d2747] font-retro text-xs text-amber-200 active:bg-amber-400 active:text-[#1e1b2e]"
          >
            ▼
          </button>
          <div />
        </div>

        {/* Center: Utility Pills */}
        <div className="flex flex-col items-center gap-2">
          {!battleActive && (
            <button
              type="button"
              onClick={onOpenGear}
              className="rounded-full border border-sky-400/60 bg-[#2a2540] px-3 py-1 font-retro text-[8px] text-sky-200 active:bg-sky-400 active:text-[#1e1b2e]"
            >
              GEAR
            </button>
          )}
          <button
            type="button"
            onClick={onToggleControls}
            className="rounded-full border border-[#fef9ef]/30 bg-[#2a2540] px-3 py-1 font-retro text-[8px] text-slate-300 active:bg-amber-400 active:text-[#1e1b2e]"
          >
            HELP
          </button>
        </div>

        {/* Right: Retro B / A Buttons */}
        <div className="flex items-center gap-3">
          <div className="mt-7 flex flex-col items-center gap-1">
            <button
              type="button"
              aria-label="Back / Cancel"
              onPointerDown={(e) => {
                e.preventDefault();
                tapAction('Escape', 'Escape');
              }}
              className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-rose-300/80 bg-rose-600/80 font-retro text-xs text-[#fef9ef] shadow-[0_4px_0_#151221] active:translate-y-0.5 active:bg-rose-400"
            >
              B
            </button>
            <span className="font-retro text-[7px] text-slate-400">BACK</span>
          </div>

          <div className="-mt-5 flex flex-col items-center gap-1">
            <button
              type="button"
              aria-label="Confirm / Talk"
              onPointerDown={(e) => {
                e.preventDefault();
                tapAction('Enter', 'Enter');
              }}
              className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-amber-200 bg-amber-500 font-retro text-sm text-[#1e1b2e] shadow-[0_4px_0_#151221] active:translate-y-0.5 active:bg-amber-300"
            >
              A
            </button>
            <span className="font-retro text-[7px] text-amber-300">TALK / OK</span>
          </div>
        </div>
      </div>
    </div>
  );
}
