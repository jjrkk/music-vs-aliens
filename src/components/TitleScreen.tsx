import { useCallback, useEffect, useRef } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { getSpriteManifest } from '../engine/spriteRenderer';
import { useGameStore } from '../state/gameStore';

function PixelShowcase({
  spriteKey,
  width = 16,
  height = 16,
  className = '',
}: {
  spriteKey: string;
  width?: number;
  height?: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, width, height);
    const src = getSpriteManifest().getSprite(spriteKey);
    if (src) {
      ctx.drawImage(src, 0, 0, width, height);
    }
  }, [height, spriteKey, width]);

  return <canvas ref={ref} width={width} height={height} className={`pixel-canvas ${className}`} />;
}

export function TitleScreen() {
  const screen = useGameStore((s) => s.screen);
  const setScreen = useGameStore((s) => s.setScreen);
  const setAudioUnlocked = useGameStore((s) => s.setAudioUnlocked);

  const handleStart = useCallback(() => {
    void soundEngine.unlock().then((ok) => {
      if (ok) {
        setAudioUnlocked(true);
        soundEngine.playSfx('vinylDrop');
        soundEngine.playTrack('hub_bgm', { forceRestart: true });
      }
    });
    setScreen('playing');
  }, [setAudioUnlocked, setScreen]);

  useEffect(() => {
    if (screen !== 'title') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (useGameStore.getState().activeModal !== 'none') return;
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyZ') {
        e.preventDefault();
        handleStart();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleStart, screen]);

  if (screen !== 'title') return null;

  return (
    <div
      className="absolute inset-0 z-50 flex flex-col items-center justify-between overflow-hidden bg-gradient-to-b from-[#1a1633] via-[#2b224c] to-[#233d3a] px-6 py-6 text-[#fef9ef]"
      role="region"
      aria-label="Music vs. Aliens Title Screen"
    >
      {/* Subtle suburban night-to-dawn retro skyline stripes */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 opacity-40"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(104,184,92,0.35) 0px, rgba(104,184,92,0.35) 6px, rgba(82,156,72,0.35) 6px, rgba(82,156,72,0.35) 12px)',
        }}
      />

      {/* Top badge */}
      <div className="relative z-10 flex items-center gap-2 rounded-sm border-2 border-amber-400/80 bg-[#1e1b2e]/90 px-3 py-1 font-retro text-[9px] uppercase tracking-widest text-amber-300 shadow">
        <span>♪</span>
        <span>Needle Creek Vertical Slice Demo</span>
        <span>♪</span>
      </div>

      {/* Center Logo & Pixel Art Cast */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="flex items-center gap-4">
          <svg
            viewBox="0 0 32 32"
            className="animate-vinyl-spin hidden h-14 w-14 sm:block"
            style={{ shapeRendering: 'crispEdges' }}
            aria-hidden="true"
          >
            <circle cx="16" cy="16" r="15" fill="#0f0d19" stroke="#fef9ef" strokeWidth="1.2" />
            <circle cx="16" cy="16" r="11" fill="none" stroke="#312b4d" strokeWidth="1" />
            <path d="M 16 3 A 13 13 0 0 1 26 9 L 21 13 A 6 6 0 0 0 16 10 Z" fill="#ffffff28" />
            <circle cx="16" cy="16" r="6" fill="#f59e0b" />
            <circle cx="16" cy="16" r="3" fill="#fde68a" />
            <circle cx="16" cy="16" r="1.3" fill="#1e1b2e" />
          </svg>

          <div>
            <h1 className="font-retro text-2xl tracking-wide text-amber-300 drop-shadow-[0_4px_0_#1e1b2e] sm:text-4xl">
              MUSIC vs. ALIENS
            </h1>
            <p className="mt-2 font-ui text-xl tracking-wide text-sky-200 sm:text-2xl">
              Shred with live gear. Vibe with vinyl summons. Save Needle Creek.
            </p>
          </div>
        </div>

        {/* Pixel Cast Showcase */}
        <div className="mt-5 flex items-end justify-center gap-5 sm:gap-8">
          <div className="flex flex-col items-center">
            <PixelShowcase spriteKey="randy_down_0" className="h-14 w-14 sm:h-16 sm:w-16" />
            <span className="mt-1 font-retro text-[8px] text-sky-300">RANDY</span>
          </div>
          <div className="flex flex-col items-center">
            <PixelShowcase spriteKey="woofer_down_0" className="h-12 w-12 sm:h-14 sm:w-14" />
            <span className="mt-1 font-retro text-[8px] text-amber-300">WOOFER</span>
          </div>
          <div className="animate-alien-float flex flex-col items-center">
            <PixelShowcase
              spriteKey="prop_ufo"
              width={64}
              height={48}
              className="h-16 w-20 sm:h-20 sm:w-28"
            />
          </div>
          <div className="animate-alien-float flex flex-col items-center">
            <PixelShowcase spriteKey="enemy_inspector" className="h-14 w-14 sm:h-16 sm:w-16" />
            <span className="mt-1 font-retro text-[8px] text-rose-300">THE MONOTONES</span>
          </div>
        </div>
      </div>

      {/* Bottom CTA */}
      <div className="relative z-10 flex flex-col items-center gap-2.5">
        <button
          type="button"
          onClick={handleStart}
          className="rpg-window group flex items-center gap-2.5 rounded-sm !border-amber-400 bg-[#251f3d] px-6 py-3 font-retro text-[11px] uppercase tracking-wider text-amber-300 transition hover:scale-[1.03] hover:bg-amber-400 hover:text-[#1e1b2e] focus:outline-none focus:ring-2 focus:ring-amber-300 sm:text-xs"
        >
          <span className="animate-caret inline-block">▶</span>
          <span>Press Enter / Click to Drop the Needle</span>
        </button>

        <p className="font-ui text-base text-slate-300">
          Keyboard-ready: WASD / Arrows • Enter / Z • Tab / I (Gear) • H / ? (Controls) • M (Mute)
        </p>
      </div>
    </div>
  );
}
