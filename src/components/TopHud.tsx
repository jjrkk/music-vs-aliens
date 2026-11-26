import { ZONE_MAPS } from '../data/maps';
import { VINYL_BY_ID } from '../data/vinyls';
import { computeRandyStats, useGameStore } from '../state/gameStore';

interface TopHudProps {
  onToggleMute: () => void;
  onOpenGear: () => void;
  onToggleControls: () => void;
}

export function TopHud({ onToggleMute, onOpenGear, onToggleControls }: TopHudProps) {
  const currentZone = useGameStore((s) => s.currentZone);
  const vinylBucks = useGameStore((s) => s.vinylBucks);
  const randy = useGameStore((s) => s.party.randy);
  const woofer = useGameStore((s) => s.party.woofer);
  const equippedGear = useGameStore((s) => s.equippedGear);
  const battleCrateCount = useGameStore((s) => s.battleCrate.length);
  const spinningVinylId = useGameStore((s) => s.spinningVinylId);
  const audioUnlocked = useGameStore((s) => s.audioUnlocked);
  const isMuted = useGameStore((s) => s.isMuted);

  const zone = ZONE_MAPS[currentZone];
  const stats = computeRandyStats(randy, equippedGear);
  const spinningVinyl =
    currentZone === 'apartment' && spinningVinylId ? VINYL_BY_ID[spinningVinylId] : null;

  return (
    <header className="flex w-full items-center justify-between gap-2 border-b-2 border-[#fef9ef]/20 bg-[#1e1b2e] px-3 py-2 text-[#fef9ef] shadow-md sm:px-4">
      {/* Zone & Party Status */}
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex items-center gap-2 rounded-sm border-2 border-[#fef9ef]/70 bg-[#2a2540] px-2.5 py-1">
          <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-amber-400 shadow-[0_0_6px_#f59e0b]" />
          <div className="min-w-0">
            <div className="truncate font-retro text-[10px] leading-tight text-amber-300 sm:text-[11px]">
              {zone.name}
            </div>
            <div className="hidden truncate font-ui text-sm leading-none text-slate-300 md:block">
              {spinningVinyl ? `♪ ${spinningVinyl.artist} — ${spinningVinyl.title}` : zone.subtitle}
            </div>
          </div>
        </div>

        <div className="hidden items-center gap-1.5 font-ui text-base lg:flex">
          <span className="rounded-sm border border-sky-400/40 bg-[#2a2540] px-2 py-0.5 text-sky-200">
            RANDY {randy.hp}/{randy.maxHp}
          </span>
          <span className="rounded-sm border border-rose-400/40 bg-[#2a2540] px-2 py-0.5 text-rose-200">
            WOOFER {woofer.hp}/{woofer.maxHp}
          </span>
          <span className="rounded-sm border border-emerald-400/40 bg-[#2a2540] px-2 py-0.5 text-emerald-200">
            CRATE {battleCrateCount}/{stats.crateSlots}
          </span>
        </div>
      </div>

      {/* Center Controls Hint */}
      <div className="hidden items-center gap-1.5 font-ui text-base tracking-wide text-slate-300 2xl:flex">
        <kbd className="rounded border border-slate-500 bg-[#2a2540] px-1.5 py-0.5 text-xs text-amber-200">
          WASD/ARROWS
        </kbd>
        <span>Move</span>
        <span className="text-slate-600">•</span>
        <kbd className="rounded border border-slate-500 bg-[#2a2540] px-1.5 py-0.5 text-xs text-amber-200">
          Z/ENTER
        </kbd>
        <span>Talk</span>
        <span className="text-slate-600">•</span>
        <kbd className="rounded border border-slate-500 bg-[#2a2540] px-1.5 py-0.5 text-xs text-amber-200">
          TAB/I
        </kbd>
        <span>Gear</span>
      </div>

      {/* Right: Gear Button, Controls Button, Vinyl Bucks & Audio Indicator */}
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onOpenGear}
          className="flex items-center gap-1.5 rounded-sm border-2 border-sky-400/60 bg-[#2a2540] px-2 py-1 font-retro text-[9px] text-sky-200 transition hover:border-amber-300 hover:text-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-400"
          title="Open Audio Gear & Bag (Tab / I)"
        >
          <span>GEAR</span>
          <span className="hidden text-slate-400 sm:inline">[I]</span>
        </button>

        <button
          type="button"
          onClick={onToggleControls}
          className="flex items-center gap-1 rounded-sm border-2 border-[#fef9ef]/40 bg-[#2a2540] px-2 py-1 font-retro text-[9px] text-slate-200 transition hover:border-amber-300 hover:text-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-400"
          title="Controls Legend (H or ?)"
        >
          <span>?</span>
          <span className="hidden md:inline text-slate-400">[H]</span>
        </button>

        <div
          className="flex items-center gap-1.5 rounded-sm border-2 border-amber-400/80 bg-[#2a2540] px-2.5 py-1 font-retro text-[11px] text-amber-300"
          title="Vinyl Bucks"
        >
          <span className="text-emerald-400">$</span>
          <span>{vinylBucks}</span>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          className="flex items-center gap-1.5 rounded-sm border-2 border-[#fef9ef]/50 bg-[#2a2540] px-2 py-1 font-retro text-[9px] text-slate-200 transition hover:border-amber-300 hover:text-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-400"
          title="Toggle Audio Mute (M)"
          aria-pressed={isMuted}
        >
          <span>{isMuted ? '🔇' : audioUnlocked ? '🔊' : '♪'}</span>
          <span className="hidden sm:inline">
            {isMuted ? 'MUTED' : audioUnlocked ? 'BGM ON' : 'AUDIO'}
          </span>
          <span className="text-slate-400">[M]</span>
        </button>
      </div>
    </header>
  );
}
