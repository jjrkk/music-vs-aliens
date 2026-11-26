import { useCallback, useEffect, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { VINYL_RECORDS } from '../data/vinyls';
import { useBattleStore } from '../state/battleStore';
import { useGameStore } from '../state/gameStore';

export function VictoryScreen() {
  const screen = useGameStore((s) => s.screen);
  const stats = useGameStore((s) => s.stats);
  const ownedVinyls = useGameStore((s) => s.ownedVinyls);
  const setScreen = useGameStore((s) => s.setScreen);
  const restartDemo = useGameStore((s) => s.restartDemo);

  const [selectedBtn, setSelectedBtn] = useState<0 | 1>(0);

  const handleKeepExploring = useCallback(() => {
    soundEngine.playSfx('menuConfirm');
    setScreen('playing');
  }, [setScreen]);

  const handleRestart = useCallback(() => {
    soundEngine.playSfx('vinylDrop');
    useBattleStore.getState().resetBattle();
    restartDemo();
    soundEngine.playTrack('hub_bgm', { forceRestart: true });
  }, [restartDemo]);

  useEffect(() => {
    if (screen !== 'demo_victory') return;
    setSelectedBtn(0);
    soundEngine.playSfx('victory');
  }, [screen]);

  useEffect(() => {
    if (screen !== 'demo_victory') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'KeyA' ||
        e.code === 'KeyD' ||
        e.code === 'KeyW' ||
        e.code === 'KeyS'
      ) {
        e.preventDefault();
        soundEngine.playSfx('menuMove');
        setSelectedBtn((prev) => (prev === 0 ? 1 : 0));
      } else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyZ') {
        e.preventDefault();
        if (selectedBtn === 0) handleKeepExploring();
        else handleRestart();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleKeepExploring, handleRestart, screen, selectedBtn]);

  if (screen !== 'demo_victory') return null;

  const isVibedEnding = stats.bossOutcome === 'vibed';

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-gradient-to-b from-[#17122c] via-[#241b44] to-[#172c2a] p-3 text-[#fef9ef] sm:p-6"
      role="dialog"
      aria-label="Demo Victory Screen"
    >
      <div className="rpg-window flex max-h-full w-full max-w-[680px] flex-col items-center gap-3 overflow-y-auto rounded-sm px-5 py-4 text-center sm:px-7 sm:py-5">
        <div className="rounded-sm border border-amber-400/70 bg-amber-500/20 px-3 py-0.5 font-retro text-[9px] uppercase tracking-widest text-amber-300">
          {isVibedEnding ? '♪ TRUE VIBE ENDING ♪' : '⚡ SHRED ENDING ⚡'}
        </div>

        <h2 className="font-retro text-lg text-amber-300 drop-shadow-[0_3px_0_#151221] sm:text-2xl">
          {isVibedEnding ? 'NEEDLE CREEK IS GROOVING!' : 'STATIC OVER MAPLE STREET!'}
        </h2>

        <p className="max-w-[560px] font-ui text-lg leading-snug text-slate-200 sm:text-xl">
          {isVibedEnding
            ? 'Inspector Silence tossed his decibel meter into the hedge, traded his clipboard for a stack of 180-gram soul pressings, and moved straight into the $2 Bargain Bin at Needle Drop Records. The Monotones officially repealed quiet hours across Maple Street!'
            : 'Inspector Silence retreated into his hovering chrome saucer in a dazzling cloud of amplifier feedback! Maple Street is safe for backyard guitar jams once again — though Woofer swears the saucer flew off humming a faint bassline.'}
        </p>

        {/* Run Stats Grid */}
        <div className="mt-1 grid w-full grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-sm border border-teal-400/40 bg-[#1a162b] px-2.5 py-2">
            <div className="font-retro text-[8px] text-teal-300">ALIENS VIBED</div>
            <div className="mt-1 font-retro text-base text-[#fef9ef]">{stats.aliensVibed}</div>
          </div>
          <div className="rounded-sm border border-rose-400/40 bg-[#1a162b] px-2.5 py-2">
            <div className="font-retro text-[8px] text-rose-300">SHREDDED</div>
            <div className="mt-1 font-retro text-base text-[#fef9ef]">{stats.aliensShredded}</div>
          </div>
          <div className="rounded-sm border border-amber-400/40 bg-[#1a162b] px-2.5 py-2">
            <div className="font-retro text-[8px] text-amber-300">VINYLS</div>
            <div className="mt-1 font-retro text-base text-[#fef9ef]">
              {ownedVinyls.length} / {VINYL_RECORDS.length}
            </div>
          </div>
          <div className="rounded-sm border border-emerald-400/40 bg-[#1a162b] px-2.5 py-2">
            <div className="font-retro text-[8px] text-emerald-300">BUCKS EARNED</div>
            <div className="mt-1 font-retro text-base text-[#fef9ef]">
              ${stats.totalBucksEarned}
            </div>
          </div>
        </div>

        {isVibedEnding && (
          <p className="font-ui text-base text-teal-200">
            Tip: Head inside Needle Drop Records to chat with Inspector Silence at the $2 Bargain
            Bin!
          </p>
        )}

        {/* Action Buttons */}
        <div className="mt-1 flex w-full flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onMouseEnter={() => setSelectedBtn(0)}
            onClick={handleKeepExploring}
            className={`flex-1 rounded-sm border-2 px-4 py-2 font-retro text-[9px] uppercase transition sm:text-[10px] ${
              selectedBtn === 0
                ? 'border-amber-300 bg-amber-400 text-[#1e1b2e]'
                : 'border-[#fef9ef]/35 bg-[#25203a] text-[#fef9ef] hover:border-amber-300'
            }`}
          >
            {selectedBtn === 0 ? '▸ ' : ''}Keep Exploring Needle Creek
          </button>

          <button
            type="button"
            onMouseEnter={() => setSelectedBtn(1)}
            onClick={handleRestart}
            className={`flex-1 rounded-sm border-2 px-4 py-2 font-retro text-[9px] uppercase transition sm:text-[10px] ${
              selectedBtn === 1
                ? 'border-amber-300 bg-amber-400 text-[#1e1b2e]'
                : 'border-[#fef9ef]/35 bg-[#25203a] text-[#fef9ef] hover:border-amber-300'
            }`}
          >
            {selectedBtn === 1 ? '▸ ' : ''}Restart Demo
          </button>
        </div>
      </div>
    </div>
  );
}
