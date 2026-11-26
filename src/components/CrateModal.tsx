import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import type { TrackId } from '../audio/tracks';
import type { Genre, VinylRecord } from '../data/types';
import { VINYL_BY_ID } from '../data/vinyls';
import { computeRandyStats, useGameStore } from '../state/gameStore';

const GENRE_STYLES: Record<Genre, { label: string; badgeClass: string }> = {
  soul: { label: 'SOUL', badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-400/60' },
  rnb: { label: 'R&B', badgeClass: 'bg-orange-500/20 text-orange-300 border-orange-400/60' },
  ambient: { label: 'AMBIENT', badgeClass: 'bg-teal-500/20 text-teal-300 border-teal-400/60' },
  rock: { label: 'ROCK', badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-400/60' },
  hiphop: { label: 'HIP-HOP', badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/60' },
};

function describeSpecialEffect(vinyl: VinylRecord): string {
  const parts: string[] = [];
  if (vinyl.shattersShield) parts.push('Shatters Noise Shield');
  if (vinyl.healParty) parts.push(`Heals Party +${vinyl.healParty} HP`);
  if (vinyl.inflictsStatus === 'swaying') parts.push('Inflicts Swaying (skip 1 turn)');
  if (vinyl.inflictsStatus === 'confused') parts.push('Inflicts Confused (2 turns)');
  if (vinyl.inflictsStatus === 'atk_down') parts.push('Lowers Enemy Atk (2 turns)');
  return parts.length > 0 ? parts.join(' • ') : 'Pure musical resonance';
}

export function CrateModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const ownedVinyls = useGameStore((s) => s.ownedVinyls);
  const battleCrate = useGameStore((s) => s.battleCrate);
  const spinningVinylId = useGameStore((s) => s.spinningVinylId);
  const randy = useGameStore((s) => s.party.randy);
  const equippedGear = useGameStore((s) => s.equippedGear);
  const setSpinningVinyl = useGameStore((s) => s.setSpinningVinyl);
  const toggleBattleCrate = useGameStore((s) => s.toggleBattleCrate);
  const closeModal = useGameStore((s) => s.closeModal);

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const openedAtRef = useRef<number>(0);

  const records = useMemo(
    () => ownedVinyls.map((id) => VINYL_BY_ID[id]).filter((r): r is VinylRecord => Boolean(r)),
    [ownedVinyls],
  );

  const crateCapacity = useMemo(
    () => computeRandyStats(randy, equippedGear).crateSlots,
    [equippedGear, randy],
  );

  useEffect(() => {
    if (activeModal === 'crate') {
      openedAtRef.current = performance.now();
      setNotice(null);
      setSelectedIndex((prev) => Math.min(prev, Math.max(0, records.length - 1)));
    }
  }, [activeModal, records.length]);

  const selectedRecord = records[selectedIndex] ?? null;

  const handleToggleSpin = useCallback(
    (record: VinylRecord) => {
      if (spinningVinylId === record.id) {
        setSpinningVinyl(null);
        soundEngine.playSfx('menuCancel');
        soundEngine.playTrack('hub_bgm');
        setNotice('Stopped turntable. Back to cozy apartment lo-fi.');
      } else {
        setSpinningVinyl(record.id);
        soundEngine.playSfx('vinylDrop');
        soundEngine.playTrack(record.trackId as TrackId, { forceRestart: true });
        setNotice(`Now spinning: ${record.artist} — "${record.title}"`);
      }
    },
    [setSpinningVinyl, spinningVinylId],
  );

  const handleToggleCrate = useCallback(
    (record: VinylRecord) => {
      const wasPacked = battleCrate.includes(record.id);
      const res = toggleBattleCrate(record.id);
      if (res.ok) {
        soundEngine.playSfx(wasPacked ? 'menuCancel' : 'menuConfirm');
        setNotice(
          wasPacked
            ? `Removed "${record.title}" from Battle Crate.`
            : `Packed "${record.title}" into Battle Crate!`,
        );
      } else {
        soundEngine.playSfx('menuCancel');
        setNotice(res.reason ?? 'Cannot update crate.');
      }
    },
    [battleCrate, toggleBattleCrate],
  );

  useEffect(() => {
    if (activeModal !== 'crate') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (performance.now() - openedAtRef.current < 100) return;

      if (e.code === 'Escape' || e.code === 'KeyX') {
        e.preventDefault();
        soundEngine.playSfx('menuCancel');
        closeModal();
        return;
      }

      if (records.length === 0) return;

      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        soundEngine.playSfx('menuMove');
        setSelectedIndex((prev) => (prev - 1 + records.length) % records.length);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        soundEngine.playSfx('menuMove');
        setSelectedIndex((prev) => (prev + 1) % records.length);
      } else if (e.code === 'Enter' || e.code === 'KeyZ') {
        e.preventDefault();
        if (selectedRecord) handleToggleCrate(selectedRecord);
      } else if (e.code === 'Space' || e.code === 'KeyP') {
        e.preventDefault();
        if (selectedRecord) handleToggleSpin(selectedRecord);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal, closeModal, handleToggleCrate, handleToggleSpin, records.length, selectedRecord]);

  if (activeModal !== 'crate') return null;

  const isSelectedSpinning = Boolean(selectedRecord && spinningVinylId === selectedRecord.id);
  const isSelectedPacked = Boolean(selectedRecord && battleCrate.includes(selectedRecord.id));
  const activeDeckVinyl = spinningVinylId ? VINYL_BY_ID[spinningVinylId] : selectedRecord;
  const labelPrimary = activeDeckVinyl?.palette[0] ?? '#f59e0b';
  const labelSecondary = activeDeckVinyl?.palette[2] ?? '#fde68a';

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#0d0a18]/80 p-2 sm:p-4"
      role="dialog"
      aria-label="Apartment Turntable and Battle Crate"
    >
      <div className="rpg-window flex max-h-full w-full max-w-[780px] flex-col overflow-hidden rounded-sm text-[#fef9ef]">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[#fef9ef]/20 bg-[#27223d] px-3 py-2 sm:px-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-block h-3 w-3 rounded-full bg-amber-400 shadow-[0_0_8px_#f59e0b]" />
            <h2 className="font-retro text-[11px] uppercase tracking-wider text-amber-300 sm:text-xs">
              Turntable &amp; Battle Crate
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-sm border border-emerald-400/60 bg-emerald-500/15 px-2 py-0.5 font-retro text-[9px] text-emerald-300">
              CRATE {battleCrate.length}/{crateCapacity}
            </span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playSfx('menuCancel');
                closeModal();
              }}
              className="rounded-sm border border-[#fef9ef]/40 bg-[#1e1b2e] px-2 py-0.5 font-retro text-[9px] text-slate-200 hover:border-amber-300 hover:text-amber-200"
            >
              CLOSE [ESC]
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto p-3 sm:grid-cols-12 sm:p-4">
          {/* Left: Owned Records List */}
          <div className="flex flex-col gap-1.5 sm:col-span-5">
            <div className="font-retro text-[9px] uppercase tracking-wider text-slate-400">
              Owned Records ({records.length}/5)
            </div>

            <div className="flex flex-col gap-1.5">
              {records.map((record, idx) => {
                const isSelected = idx === selectedIndex;
                const isPacked = battleCrate.includes(record.id);
                const isSpinning = spinningVinylId === record.id;
                const genreMeta = GENRE_STYLES[record.genre];

                return (
                  <button
                    key={record.id}
                    type="button"
                    onClick={() => {
                      if (idx !== selectedIndex) soundEngine.playSfx('menuMove');
                      setSelectedIndex(idx);
                    }}
                    onDoubleClick={() => handleToggleSpin(record)}
                    className={`flex flex-col gap-1 rounded-sm border-2 px-2.5 py-2 text-left transition ${
                      isSelected
                        ? 'border-amber-400 bg-[#322b4f] shadow-[0_0_0_1px_#f59e0b]'
                        : 'border-[#fef9ef]/15 bg-[#241f38] hover:border-[#fef9ef]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="truncate font-retro text-[10px] text-[#fef9ef]">
                        {isSelected ? '▸ ' : ''}
                        {record.artist}
                      </span>
                      <span
                        className={`shrink-0 rounded-sm border px-1.5 py-0.5 font-retro text-[8px] ${genreMeta.badgeClass}`}
                      >
                        {genreMeta.label}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 font-ui text-base leading-none text-slate-300">
                      <span className="truncate">&ldquo;{record.title}&rdquo;</span>
                      <div className="flex shrink-0 items-center gap-1">
                        {isSpinning && (
                          <span className="rounded-sm bg-amber-400 px-1 py-0.5 font-retro text-[7px] text-[#1e1b2e]">
                            ♪ SPIN
                          </span>
                        )}
                        {isPacked && (
                          <span className="rounded-sm bg-emerald-500/25 px-1 py-0.5 font-retro text-[7px] text-emerald-300">
                            CRATE
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {records.length < 5 && (
              <p className="mt-1 rounded-sm border border-dashed border-slate-600 bg-[#1a1629] px-2.5 py-1.5 font-ui text-sm leading-tight text-slate-400">
                Tip: Buy more wax from Gabe downstairs or explore Maple Street with Woofer to fill
                out your collection.
              </p>
            )}
          </div>

          {/* Right: Turntable Deck & Record Inspector */}
          {selectedRecord && (
            <div className="flex flex-col justify-between gap-2.5 rounded-sm border-2 border-[#fef9ef]/20 bg-[#231e36] p-3 sm:col-span-7">
              {/* Spinning Vinyl Turntable Deck */}
              <div className="flex items-center gap-3.5 rounded-sm border border-[#fef9ef]/15 bg-[#181427] p-2.5">
                <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
                  {/* Pixel Vinyl Disc */}
                  <svg
                    viewBox="0 0 32 32"
                    className={`h-20 w-20 ${spinningVinylId ? 'animate-vinyl-spin' : ''}`}
                    style={{ shapeRendering: 'crispEdges' }}
                    aria-hidden="true"
                  >
                    <circle cx="16" cy="16" r="15" fill="#0f0d19" stroke="#fef9ef" strokeWidth="1" />
                    <circle cx="16" cy="16" r="12" fill="none" stroke="#2c2842" strokeWidth="1" />
                    <circle cx="16" cy="16" r="9.5" fill="none" stroke="#231f36" strokeWidth="1" />
                    {/* Shine wedge so rotation is super clear */}
                    <path d="M 16 3 A 13 13 0 0 1 26 9 L 21 13 A 6 6 0 0 0 16 10 Z" fill="#ffffff1e" />
                    <circle cx="16" cy="16" r="6" fill={labelPrimary} />
                    <circle cx="16" cy="16" r="3.5" fill={labelSecondary} />
                    <circle cx="16" cy="16" r="1.4" fill="#1e1b2e" />
                  </svg>
                  {/* Tonearm */}
                  <div
                    className={`pointer-events-none absolute right-0 top-1 h-12 w-1.5 origin-top rounded-full bg-slate-300 transition-transform duration-300 ${
                      spinningVinylId ? 'rotate-[22deg]' : 'rotate-[-8deg]'
                    }`}
                  >
                    <div className="absolute -top-1 -left-1 h-3.5 w-3.5 rounded-full border border-[#1e1b2e] bg-slate-400" />
                    <div className="absolute bottom-0 -left-0.5 h-2.5 w-2.5 rounded-xs bg-amber-400" />
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-retro text-[9px] uppercase text-amber-300">
                      {spinningVinylId ? 'Now Spinning' : 'Turntable Idle'}
                    </span>
                    {spinningVinylId && (
                      <div className="flex h-3 items-end gap-0.5" aria-hidden="true">
                        <span className="animate-eq h-3 w-1 bg-amber-400" />
                        <span
                          className="animate-eq h-3 w-1 bg-emerald-400"
                          style={{ animationDelay: '0.15s' }}
                        />
                        <span
                          className="animate-eq h-3 w-1 bg-sky-400"
                          style={{ animationDelay: '0.3s' }}
                        />
                      </div>
                    )}
                  </div>
                  <div className="mt-1 truncate font-retro text-[11px] text-[#fef9ef]">
                    {selectedRecord.artist}
                  </div>
                  <div className="truncate font-ui text-lg leading-tight text-amber-200">
                    &ldquo;{selectedRecord.title}&rdquo;
                  </div>
                </div>
              </div>

              {/* Stats & Flavor */}
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-1.5 font-ui text-base">
                  <div className="rounded-sm border border-sky-400/30 bg-[#1a162b] px-2 py-1">
                    <div className="font-retro text-[8px] text-sky-300">VIBE COST</div>
                    <div className="text-lg leading-tight text-[#fef9ef]">
                      {selectedRecord.vibeCost}
                    </div>
                  </div>
                  <div className="rounded-sm border border-rose-400/30 bg-[#1a162b] px-2 py-1">
                    <div className="font-retro text-[8px] text-rose-300">DAMAGE</div>
                    <div className="text-lg leading-tight text-[#fef9ef]">
                      {selectedRecord.damage > 0 ? selectedRecord.damage : '—'}
                    </div>
                  </div>
                  <div className="rounded-sm border border-emerald-400/30 bg-[#1a162b] px-2 py-1">
                    <div className="font-retro text-[8px] text-emerald-300">GROOVE</div>
                    <div className="text-lg leading-tight text-[#fef9ef]">
                      +{selectedRecord.groove} ({selectedRecord.target === 'all' ? 'ALL' : '1'})
                    </div>
                  </div>
                </div>

                <div className="rounded-sm border border-amber-400/30 bg-amber-500/10 px-2.5 py-1.5 font-ui text-base leading-tight text-amber-200">
                  <span className="font-retro text-[8px] uppercase text-amber-400">EFFECT: </span>
                  {describeSpecialEffect(selectedRecord)}
                </div>

                <p className="font-ui text-base italic leading-snug text-slate-300">
                  {selectedRecord.flavorText}
                </p>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleToggleSpin(selectedRecord)}
                  className={`flex-1 rounded-sm border-2 px-3 py-1.5 font-retro text-[9px] uppercase transition ${
                    isSelectedSpinning
                      ? 'border-rose-400 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30'
                      : 'border-amber-400 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                  }`}
                >
                  {isSelectedSpinning ? '■ Stop Spin [SPACE]' : '▶ Spin Track [SPACE]'}
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleCrate(selectedRecord)}
                  className={`flex-1 rounded-sm border-2 px-3 py-1.5 font-retro text-[9px] uppercase transition ${
                    isSelectedPacked
                      ? 'border-slate-400 bg-slate-500/20 text-slate-200 hover:bg-slate-500/30'
                      : 'border-emerald-400 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                  }`}
                >
                  {isSelectedPacked ? '− Unpack [ENTER]' : '+ Pack Crate [ENTER]'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer feedback & controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#fef9ef]/15 bg-[#191529] px-3 py-1.5 font-ui text-sm text-slate-300 sm:px-4">
          <span className="truncate text-amber-200">
            {notice ?? 'Spin any vinyl to preview its Tone.js groove in your apartment.'}
          </span>
          <span className="shrink-0 text-slate-400">
            ↑/↓ Select • Space/P Spin • Enter/Z Crate • Esc Close
          </span>
        </div>
      </div>
    </div>
  );
}
