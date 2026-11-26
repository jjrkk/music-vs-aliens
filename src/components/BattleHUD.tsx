import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { CONSUMABLE_ITEMS } from '../data/items';
import type { Genre } from '../data/types';
import { VINYL_BY_ID } from '../data/vinyls';
import {
  BATTLE_LOGICAL_HEIGHT,
  BATTLE_LOGICAL_WIDTH,
  BattleBgRenderer,
} from '../engine/battleBgRenderer';
import { getSpriteManifest } from '../engine/spriteRenderer';
import { type BattleEnemyState, useBattleStore } from '../state/battleStore';
import { computeRandyStats, useGameStore } from '../state/gameStore';

type SubMenu = 'root' | 'vinyl' | 'item' | 'item_target';

const GENRE_BADGE: Record<Genre, string> = {
  soul: 'bg-amber-500/25 text-amber-200 border-amber-400',
  rnb: 'bg-orange-500/25 text-orange-200 border-orange-400',
  ambient: 'bg-teal-500/25 text-teal-200 border-teal-400',
  rock: 'bg-rose-500/25 text-rose-200 border-rose-400',
  hiphop: 'bg-emerald-500/25 text-emerald-200 border-emerald-400',
};

function PixelEnemySprite({ enemy }: { enemy: BattleEnemyState }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [animClass, setAnimClass] = useState('');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 16, 16);
    const src = getSpriteManifest().getSprite(enemy.spriteKey);
    if (src) {
      ctx.drawImage(src, 0, 0, 16, 16);
    }
  }, [enemy.spriteKey]);

  useEffect(() => {
    if (enemy.flashNonce === 0) return;
    setAnimClass(enemy.flashKind === 'hit' ? 'animate-hit-shake' : 'scale-110 transition-transform');
    const id = window.setTimeout(() => setAnimClass(''), 340);
    return () => window.clearTimeout(id);
  }, [enemy.flashKind, enemy.flashNonce]);

  return (
    <div
      className={`relative flex items-center justify-center ${
        enemy.outcome === 'shredded'
          ? 'opacity-25 grayscale transition-all duration-300'
          : 'animate-alien-float'
      }`}
    >
      <canvas
        ref={canvasRef}
        width={16}
        height={16}
        className={`pixel-canvas h-20 w-20 drop-shadow-[0_6px_0_rgba(15,12,28,0.65)] sm:h-24 sm:w-24 ${animClass}`}
      />
      {enemy.outcome === 'vibed' && (
        <div className="absolute -top-3 right-0 rounded-sm border border-amber-300 bg-amber-400 px-1.5 py-0.5 font-retro text-[8px] text-[#1e1b2e] shadow">
          ♪ VIBING!
        </div>
      )}
      {enemy.noiseShieldHitsLeft > 0 && enemy.outcome === 'active' && (
        <div className="pointer-events-none absolute inset-0 rounded-full border-2 border-cyan-300/80 bg-cyan-400/15 shadow-[0_0_18px_rgba(56,189,248,0.55)]" />
      )}
    </div>
  );
}

export function BattleHUD() {
  const active = useBattleStore((s) => s.active);
  const phase = useBattleStore((s) => s.phase);
  const bossPhase = useBattleStore((s) => s.bossPhase);
  const bossInterjection = useBattleStore((s) => s.bossInterjection);
  const bossInterjectionIndex = useBattleStore((s) => s.bossInterjectionIndex);
  const enemies = useBattleStore((s) => s.enemies);
  const vibe = useBattleStore((s) => s.vibe);
  const maxVibe = useBattleStore((s) => s.maxVibe);
  const randyInKeyBuff = useBattleStore((s) => s.randyInKeyBuff);
  const randyToneDeafTurns = useBattleStore((s) => s.randyToneDeafTurns);
  const wooferToneDeafTurns = useBattleStore((s) => s.wooferToneDeafTurns);
  const palette = useBattleStore((s) => s.palette);
  const activeSummon = useBattleStore((s) => s.activeSummon);
  const floatingCallout = useBattleStore((s) => s.floatingCallout);
  const floatingPopups = useBattleStore((s) => s.floatingPopups);
  const screenShakeNonce = useBattleStore((s) => s.screenShakeNonce);
  const log = useBattleStore((s) => s.log);
  const victorySummary = useBattleStore((s) => s.victorySummary);

  const randyJam = useBattleStore((s) => s.randyJam);
  const randyDropVinyl = useBattleStore((s) => s.randyDropVinyl);
  const randyUseItem = useBattleStore((s) => s.randyUseItem);
  const randyCheckVibe = useBattleStore((s) => s.randyCheckVibe);
  const wooferBorkInKey = useBattleStore((s) => s.wooferBorkInKey);
  const wooferSniffFrequency = useBattleStore((s) => s.wooferSniffFrequency);
  const wooferGoodBoyHowl = useBattleStore((s) => s.wooferGoodBoyHowl);
  const advanceBossInterjection = useBattleStore((s) => s.advanceBossInterjection);
  const fleeBattle = useBattleStore((s) => s.fleeBattle);
  const finishVictory = useBattleStore((s) => s.finishVictory);
  const finishDefeat = useBattleStore((s) => s.finishDefeat);

  const randy = useGameStore((s) => s.party.randy);
  const woofer = useGameStore((s) => s.party.woofer);
  const equippedGear = useGameStore((s) => s.equippedGear);
  const battleCrate = useGameStore((s) => s.battleCrate);
  const inventory = useGameStore((s) => s.inventory);

  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgRendererRef = useRef<BattleBgRenderer | null>(null);

  const [subMenu, setSubMenu] = useState<SubMenu>('root');
  const [cursorIndex, setCursorIndex] = useState(0);
  const [pendingItemId, setPendingItemId] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState(false);
  const phaseChangedAtRef = useRef<number>(0);

  useEffect(() => {
    if (screenShakeNonce === 0) return;
    setIsShaking(true);
    const id = window.setTimeout(() => setIsShaking(false), 270);
    return () => window.clearTimeout(id);
  }, [screenShakeNonce]);

  const randyStats = useMemo(
    () => computeRandyStats(randy, equippedGear),
    [equippedGear, randy],
  );

  const firstActiveEnemy = useMemo(
    () => enemies.find((e) => e.outcome === 'active') ?? enemies[0] ?? null,
    [enemies],
  );

  const packedVinyls = useMemo(
    () =>
      battleCrate
        .map((id) => VINYL_BY_ID[id])
        .filter((v): v is NonNullable<typeof v> => Boolean(v)),
    [battleCrate],
  );

  const ownedConsumables = useMemo(
    () =>
      CONSUMABLE_ITEMS.map((item) => ({
        item,
        qty: inventory[item.id] ?? 0,
      })).filter((entry) => entry.qty > 0),
    [inventory],
  );

  // Mount psychedelic canvas renderer
  useEffect(() => {
    if (!active) return;
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    const renderer = new BattleBgRenderer(canvas, useBattleStore.getState().palette);
    bgRendererRef.current = renderer;
    renderer.start();
    return () => {
      renderer.stop();
      bgRendererRef.current = null;
    };
  }, [active]);

  // Smoothly update palette when Vinyls change it
  useEffect(() => {
    bgRendererRef.current?.setPalette(palette);
  }, [palette]);

  // Reset submenu & cursor on phase change
  useEffect(() => {
    phaseChangedAtRef.current = performance.now();
    setSubMenu('root');
    setCursorIndex(0);
    setPendingItemId(null);
  }, [phase]);

  const randyRootActions = useMemo(
    () => [
      { id: 'jam', label: 'JAM', hint: `Live attack • +${20 + randyStats.vibeGainBonus} Vibe` },
      { id: 'vinyl', label: 'DROP VINYL', hint: `${packedVinyls.length} packed in crate` },
      { id: 'item', label: 'ITEM', hint: `${ownedConsumables.length} available` },
      { id: 'check', label: 'CHECK VIBE', hint: 'Free genre & shield scan' },
      { id: 'flee', label: 'FLEE', hint: 'Slip back to Maple St' },
    ],
    [ownedConsumables.length, packedVinyls.length, randyStats.vibeGainBonus],
  );

  const wooferRootActions = useMemo(
    () => [
      { id: 'bork', label: 'BORK IN KEY', hint: 'Light dmg • +15 Vibe • 1.35x Randy' },
      { id: 'sniff', label: 'SNIFF FREQ', hint: 'Reveal Fav Genre • +18 Groove' },
      { id: 'howl', label: 'GOOD BOY HOWL', hint: '+20 Party HP • Cure Tone Deaf' },
      { id: 'flee', label: 'FLEE', hint: 'Slip back to Maple St' },
    ],
    [],
  );

  const currentMenuLength = useMemo(() => {
    if (phase === 'randy_command') {
      if (subMenu === 'root') return randyRootActions.length;
      if (subMenu === 'vinyl') return packedVinyls.length;
      if (subMenu === 'item') return ownedConsumables.length;
      if (subMenu === 'item_target') return 2;
    }
    if (phase === 'woofer_command') {
      return wooferRootActions.length;
    }
    return 0;
  }, [
    ownedConsumables.length,
    packedVinyls.length,
    phase,
    randyRootActions.length,
    subMenu,
    wooferRootActions.length,
  ]);

  const executeSelection = useCallback(
    (index: number) => {
      if (!firstActiveEnemy) return;

      if (phase === 'randy_command') {
        if (subMenu === 'root') {
          const action = randyRootActions[index];
          if (!action) return;
          if (action.id === 'jam') {
            randyJam(firstActiveEnemy.uid);
          } else if (action.id === 'vinyl') {
            soundEngine.playSfx('menuConfirm');
            setSubMenu('vinyl');
            setCursorIndex(0);
          } else if (action.id === 'item') {
            soundEngine.playSfx('menuConfirm');
            setSubMenu('item');
            setCursorIndex(0);
          } else if (action.id === 'check') {
            randyCheckVibe(firstActiveEnemy.uid);
          } else if (action.id === 'flee') {
            fleeBattle();
          }
          return;
        }

        if (subMenu === 'vinyl') {
          const vinyl = packedVinyls[index];
          if (!vinyl) return;
          randyDropVinyl(vinyl.id, firstActiveEnemy.uid);
          return;
        }

        if (subMenu === 'item') {
          const entry = ownedConsumables[index];
          if (!entry) return;
          if (entry.item.restoreVibe) {
            randyUseItem(entry.item.id);
          } else {
            soundEngine.playSfx('menuConfirm');
            setPendingItemId(entry.item.id);
            setSubMenu('item_target');
            setCursorIndex(0);
          }
          return;
        }

        if (subMenu === 'item_target' && pendingItemId) {
          const target: 'randy' | 'woofer' = index === 0 ? 'randy' : 'woofer';
          randyUseItem(pendingItemId, target);
          return;
        }
      }

      if (phase === 'woofer_command') {
        const action = wooferRootActions[index];
        if (!action) return;
        if (action.id === 'bork') {
          wooferBorkInKey(firstActiveEnemy.uid);
        } else if (action.id === 'sniff') {
          wooferSniffFrequency(firstActiveEnemy.uid);
        } else if (action.id === 'howl') {
          wooferGoodBoyHowl();
        } else if (action.id === 'flee') {
          fleeBattle();
        }
      }
    },
    [
      firstActiveEnemy,
      fleeBattle,
      ownedConsumables,
      packedVinyls,
      pendingItemId,
      phase,
      randyCheckVibe,
      randyDropVinyl,
      randyJam,
      randyRootActions,
      randyUseItem,
      subMenu,
      wooferBorkInKey,
      wooferGoodBoyHowl,
      wooferRootActions,
      wooferSniffFrequency,
    ],
  );

  // Keyboard navigation
  useEffect(() => {
    if (!active) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (useGameStore.getState().activeModal !== 'none') return;
      if (performance.now() - phaseChangedAtRef.current < 160) return;

      if (phase === 'boss_interjection') {
        if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyZ') {
          e.preventDefault();
          advanceBossInterjection();
        }
        return;
      }

      if (phase === 'victory') {
        if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyZ') {
          e.preventDefault();
          finishVictory();
        }
        return;
      }

      if (phase === 'defeat') {
        if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyZ') {
          e.preventDefault();
          finishDefeat();
        }
        return;
      }

      if (phase !== 'randy_command' && phase !== 'woofer_command') return;

      if (e.code === 'Escape' || e.code === 'KeyX') {
        if (subMenu !== 'root') {
          e.preventDefault();
          soundEngine.playSfx('menuCancel');
          setSubMenu(subMenu === 'item_target' ? 'item' : 'root');
          setCursorIndex(0);
        }
        return;
      }

      if (currentMenuLength === 0) return;

      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        soundEngine.playSfx('menuMove');
        setCursorIndex((prev) => (prev - 1 + currentMenuLength) % currentMenuLength);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        soundEngine.playSfx('menuMove');
        setCursorIndex((prev) => (prev + 1) % currentMenuLength);
      } else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyZ') {
        e.preventDefault();
        executeSelection(cursorIndex);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    active,
    advanceBossInterjection,
    currentMenuLength,
    cursorIndex,
    executeSelection,
    finishDefeat,
    finishVictory,
    phase,
    subMenu,
  ]);

  if (!active) return null;

  const latestMessages = log.slice(-2);
  const vibePct = Math.round((vibe / maxVibe) * 100);
  const currentInterjection =
    phase === 'boss_interjection' && bossInterjection
      ? bossInterjection[bossInterjectionIndex]
      : null;

  return (
    <div
      className={`absolute inset-0 z-40 flex flex-col justify-between overflow-hidden text-[#fef9ef] ${
        isShaking ? 'animate-screen-shake' : ''
      }`}
      role="region"
      aria-label="Turn-based musical battle"
    >
      {/* Psychedelic Canvas Backdrop */}
      <canvas
        ref={bgCanvasRef}
        width={BATTLE_LOGICAL_WIDTH}
        height={BATTLE_LOGICAL_HEIGHT}
        className="pixel-canvas pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* TOP: EarthBound-Style Battle Log Banner */}
      <div className="relative z-10 px-3 pt-2 sm:px-5 sm:pt-3">
        <div className="rpg-window mx-auto max-w-[740px] rounded-sm px-3.5 py-2">
          {latestMessages.map((msg, i) => (
            <p
              key={`${i}_${msg}`}
              className={`font-ui leading-tight tracking-wide ${
                i === latestMessages.length - 1
                  ? 'text-lg text-[#fef9ef] sm:text-xl'
                  : 'text-base text-slate-400'
              }`}
            >
              {i === latestMessages.length - 1 ? '▸ ' : '  '}
              {msg}
            </p>
          ))}
        </div>
      </div>

      {/* CENTER: Enemy Stage & Dual HP / Groove HUD */}
      <div className="relative z-10 flex flex-1 items-center justify-center gap-6 px-4">
        {/* Floating Combat Callout ("IT'S A BOP!", "CD SKIPPED!", etc.) */}
        {floatingCallout && (
          <div
            key={floatingCallout.id}
            className="animate-callout-pop pointer-events-none absolute top-2 z-30 flex items-center justify-center"
          >
            <div
              className={`rounded-sm border-2 px-3.5 py-1 font-retro text-xs uppercase tracking-wider shadow-[0_4px_0_#1e1b2e] sm:text-sm ${
                floatingCallout.kind === 'bop'
                  ? 'border-[#fef9ef] bg-amber-400 text-[#1e1b2e]'
                  : floatingCallout.kind === 'skip'
                    ? 'border-[#fef9ef] bg-rose-500 text-[#fef9ef]'
                    : floatingCallout.kind === 'shield'
                      ? 'border-[#fef9ef] bg-cyan-400 text-[#1e1b2e]'
                      : 'border-[#fef9ef] bg-emerald-400 text-[#1e1b2e]'
              }`}
            >
              {floatingCallout.text}
            </div>
          </div>
        )}

        {/* Floating Damage / Groove / Heal Pop-up Numbers */}
        <div className="pointer-events-none absolute inset-x-0 top-8 z-20 flex justify-center">
          {floatingPopups.map((p) => (
            <span
              key={p.id}
              style={{ marginLeft: `${p.offsetX}px` }}
              className={`animate-float-num absolute font-retro text-xs drop-shadow-[0_2px_0_#1e1b2e] sm:text-sm ${
                p.kind === 'dmg'
                  ? 'text-rose-300'
                  : p.kind === 'groove'
                    ? 'text-teal-200'
                    : p.kind === 'heal'
                      ? 'text-emerald-300'
                      : 'text-amber-300'
              }`}
            >
              {p.text}
            </span>
          ))}
        </div>

        {/* Mid-Battle Boss Phase 2 Interjection Card */}
        {currentInterjection && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0d0a18]/55 px-4">
            <button
              type="button"
              onClick={advanceBossInterjection}
              className="rpg-window relative w-full max-w-[540px] rounded-sm !border-amber-400 px-5 pb-3.5 pt-5 text-left"
            >
              <div className="absolute -top-3.5 left-4 border-2 border-[#fef9ef] bg-amber-400 px-2.5 py-0.5 font-retro text-[9px] uppercase text-[#1e1b2e]">
                {currentInterjection.speaker ?? 'Inspector Silence'} — PHASE 2!
              </div>
              <p className="font-ui text-xl leading-snug text-[#fef9ef] sm:text-2xl">
                {currentInterjection.text}
              </p>
              <div className="mt-2 flex items-center justify-between font-retro text-[8px] text-amber-300">
                <span>CRACKED FACADE — FAV GENRE SHIFTED TO R&amp;B!</span>
                <span className="animate-caret">CONTINUE [ENTER] ▼</span>
              </div>
            </button>
          </div>
        )}

        {/* Full 2.2s Final Fantasy-Style Vinyl Summon Overlay */}
        {phase === 'summoning' && activeSummon && (
          <div
            key={activeSummon.startedAt}
            className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-hidden"
          >
            <div
              className="absolute inset-0 opacity-40"
              style={{
                background: `radial-gradient(circle at center, ${activeSummon.vinyl.palette[2]} 0%, ${activeSummon.vinyl.palette[0]} 45%, transparent 78%)`,
              }}
            />
            <div className="animate-summon-sweep relative flex items-center gap-4 rounded-sm border-4 border-[#fef9ef] bg-[#1a152b]/95 px-5 py-3 shadow-[0_0_32px_rgba(0,0,0,0.75)]">
              <svg
                viewBox="0 0 32 32"
                className="animate-vinyl-spin h-20 w-20 shrink-0 sm:h-24 sm:w-24"
                style={{ shapeRendering: 'crispEdges' }}
                aria-hidden="true"
              >
                <circle cx="16" cy="16" r="15" fill="#0f0d19" stroke="#fef9ef" strokeWidth="1.2" />
                <circle cx="16" cy="16" r="12" fill="none" stroke="#2c2842" strokeWidth="1" />
                <circle cx="16" cy="16" r="9.5" fill="none" stroke="#231f36" strokeWidth="1" />
                <path
                  d="M 16 3 A 13 13 0 0 1 26 9 L 21 13 A 6 6 0 0 0 16 10 Z"
                  fill="#ffffff28"
                />
                <circle cx="16" cy="16" r="6.2" fill={activeSummon.vinyl.palette[0]} />
                <circle cx="16" cy="16" r="3.6" fill={activeSummon.vinyl.palette[2]} />
                <circle cx="16" cy="16" r="1.4" fill="#1e1b2e" />
              </svg>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-retro text-[9px] uppercase tracking-widest text-amber-300">
                    ★ VINYL SUMMON ★
                  </span>
                  <span
                    className={`rounded-sm border px-1.5 py-0.5 font-retro text-[7px] uppercase ${GENRE_BADGE[activeSummon.vinyl.genre]}`}
                  >
                    {activeSummon.vinyl.genre}
                  </span>
                </div>
                <div className="mt-1 font-retro text-sm text-[#fef9ef] sm:text-base">
                  {activeSummon.vinyl.artist}
                </div>
                <div className="font-ui text-xl leading-tight text-amber-200 sm:text-2xl">
                  &ldquo;{activeSummon.vinyl.title}&rdquo;
                </div>
                <div className="mt-1.5 flex h-3 items-end gap-1" aria-hidden="true">
                  {[0, 0.12, 0.24, 0.08, 0.2, 0.3, 0.15].map((delay, idx) => (
                    <span
                      key={idx}
                      className="animate-eq h-3 w-1.5"
                      style={{
                        animationDelay: `${delay}s`,
                        backgroundColor:
                          idx % 2 === 0
                            ? activeSummon.vinyl.palette[0]
                            : activeSummon.vinyl.palette[2],
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
        {enemies.map((enemy) => {
          const hpPct = Math.round((enemy.hp / enemy.maxHp) * 100);
          const groovePct = Math.round((enemy.groove / enemy.maxGroove) * 100);

          return (
            <div key={enemy.uid} className="flex flex-col items-center gap-2">
              <PixelEnemySprite enemy={enemy} />

              {/* Enemy Meter Card */}
              <div className="rpg-window w-56 rounded-sm px-2.5 py-1.5 sm:w-64">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="truncate font-retro text-[9px] text-amber-300">
                    {enemy.isBoss ? '★ ' : ''}
                    {enemy.name}
                  </span>
                  {enemy.revealedGenre ? (
                    <span
                      className={`shrink-0 rounded-sm border px-1 py-0.5 font-retro text-[7px] uppercase ${GENRE_BADGE[enemy.favoriteGenre]}`}
                    >
                      FAV: {enemy.favoriteGenre}
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-sm border border-slate-500/60 bg-slate-800/80 px-1 py-0.5 font-retro text-[7px] text-slate-400">
                      FAV: ???
                    </span>
                  )}
                </div>

                {enemy.isBoss && (
                  <div className="mt-1 font-retro text-[7px] uppercase tracking-wider text-orange-300">
                    {bossPhase === 1
                      ? 'PHASE 1: STRICT ORDINANCE'
                      : 'PHASE 2: CRACKED FACADE'}
                  </div>
                )}

                {/* HP Meter (Red) */}
                <div className="mt-1.5">
                  <div className="flex justify-between font-retro text-[7px] text-rose-300">
                    <span>HP</span>
                    <span>
                      {enemy.hp}/{enemy.maxHp}
                    </span>
                  </div>
                  <div className="mt-0.5 h-2 w-full overflow-hidden rounded-xs bg-[#120f1e] p-[1px]">
                    <div
                      className="h-full bg-gradient-to-r from-rose-600 to-rose-400 transition-all duration-300"
                      style={{ width: `${hpPct}%` }}
                    />
                  </div>
                </div>

                {/* Groove Meter (Teal -> Gold) */}
                <div className="mt-1.5">
                  <div className="flex justify-between font-retro text-[7px] text-teal-300">
                    <span>GROOVE</span>
                    <span>
                      {enemy.groove}/{enemy.maxGroove} ({groovePct}%)
                    </span>
                  </div>
                  <div className="mt-0.5 h-2 w-full overflow-hidden rounded-xs bg-[#120f1e] p-[1px]">
                    <div
                      className="h-full bg-gradient-to-r from-teal-400 via-emerald-300 to-amber-300 transition-all duration-300"
                      style={{ width: `${groovePct}%` }}
                    />
                  </div>
                </div>

                {/* Status Badges */}
                {(enemy.noiseShieldHitsLeft > 0 ||
                  enemy.swayingTurns > 0 ||
                  enemy.confusedTurns > 0 ||
                  enemy.atkDownTurns > 0) && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {enemy.noiseShieldHitsLeft > 0 && (
                      <span className="rounded-sm bg-cyan-500/25 px-1 py-0.5 font-retro text-[7px] text-cyan-200">
                        SHIELD x{enemy.noiseShieldHitsLeft}
                      </span>
                    )}
                    {enemy.swayingTurns > 0 && (
                      <span className="rounded-sm bg-amber-500/25 px-1 py-0.5 font-retro text-[7px] text-amber-200">
                        SWAYING
                      </span>
                    )}
                    {enemy.confusedTurns > 0 && (
                      <span className="rounded-sm bg-emerald-500/25 px-1 py-0.5 font-retro text-[7px] text-emerald-200">
                        CONFUSED
                      </span>
                    )}
                    {enemy.atkDownTurns > 0 && (
                      <span className="rounded-sm bg-indigo-500/30 px-1 py-0.5 font-retro text-[7px] text-indigo-200">
                        ATK DOWN
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* BOTTOM: Party Cards + Vibe Meter + Command Menu */}
      <div className="relative z-10 grid grid-cols-12 gap-2 px-3 pb-2.5 sm:gap-3 sm:px-5 sm:pb-3.5">
        {/* Left: Vibe Meter & Party Status Cards */}
        <div className="col-span-6 flex flex-col justify-end gap-2 sm:col-span-6">
          {/* Shared Vibe Meter */}
          <div className="rpg-window rounded-sm px-2.5 py-1.5">
            <div className="flex items-center justify-between font-retro text-[8px]">
              <span className="text-amber-300">♪ SHARED VIBE METER</span>
              <span className="text-[#fef9ef]">
                {vibe} / {maxVibe}
              </span>
            </div>
            <div className="mt-1 h-2.5 w-full overflow-hidden rounded-xs bg-[#120f1e] p-[1px]">
              <div
                className="h-full bg-gradient-to-r from-fuchsia-500 via-amber-400 to-emerald-300 transition-all duration-300"
                style={{ width: `${vibePct}%` }}
              />
            </div>
          </div>

          {/* Randy + Woofer Status Cards */}
          <div className="grid grid-cols-2 gap-2">
            {/* Randy Card */}
            <div
              className={`rpg-window rounded-sm px-2.5 py-1.5 transition ${
                phase === 'randy_command' ? '!border-amber-400 bg-[#2b2447]' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-retro text-[9px] text-sky-300">
                  {phase === 'randy_command' ? '▸ ' : ''}RANDY
                </span>
                <span className="font-ui text-base leading-none text-[#fef9ef]">
                  {randy.hp}/{randy.maxHp}
                </span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-xs bg-[#120f1e] p-[1px]">
                <div
                  className="h-full bg-sky-400 transition-all duration-300"
                  style={{ width: `${Math.round((randy.hp / randy.maxHp) * 100)}%` }}
                />
              </div>
              <div className="mt-1 flex min-h-[16px] flex-wrap gap-1">
                {randyInKeyBuff && (
                  <span className="rounded-sm bg-emerald-500/30 px-1 py-0.5 font-retro text-[7px] text-emerald-200">
                    IN KEY 1.35x
                  </span>
                )}
                {randyToneDeafTurns > 0 && (
                  <span className="rounded-sm bg-rose-500/30 px-1 py-0.5 font-retro text-[7px] text-rose-200">
                    TONE DEAF
                  </span>
                )}
              </div>
            </div>

            {/* Woofer Card */}
            <div
              className={`rpg-window rounded-sm px-2.5 py-1.5 transition ${
                phase === 'woofer_command' ? '!border-amber-400 bg-[#2b2447]' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-retro text-[9px] text-amber-300">
                  {phase === 'woofer_command' ? '▸ ' : ''}WOOFER
                </span>
                <span className="font-ui text-base leading-none text-[#fef9ef]">
                  {woofer.hp}/{woofer.maxHp}
                </span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-xs bg-[#120f1e] p-[1px]">
                <div
                  className="h-full bg-amber-400 transition-all duration-300"
                  style={{ width: `${Math.round((woofer.hp / woofer.maxHp) * 100)}%` }}
                />
              </div>
              <div className="mt-1 flex min-h-[16px] flex-wrap gap-1">
                {wooferToneDeafTurns > 0 && (
                  <span className="rounded-sm bg-rose-500/30 px-1 py-0.5 font-retro text-[7px] text-rose-200">
                    TONE DEAF
                  </span>
                )}
                {woofer.hp <= 0 && (
                  <span className="rounded-sm bg-slate-600/50 px-1 py-0.5 font-retro text-[7px] text-slate-300">
                    NAPPING
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Command / Outcome Panel */}
        <div className="col-span-6 flex flex-col justify-end">
          <div className="rpg-window flex min-h-[126px] flex-col justify-between rounded-sm px-3 py-2">
            {/* VICTORY */}
            {phase === 'victory' && victorySummary && (
              <div className="flex h-full flex-col justify-between gap-2">
                <div>
                  <div className="font-retro text-[11px] text-emerald-300">
                    {victorySummary.mode === 'vibe' ? '♪ VIBE VICTORY!' : '⚡ SHRED VICTORY!'}
                  </div>
                  <p className="mt-1 font-ui text-lg leading-tight text-[#fef9ef]">
                    Earned <span className="text-amber-300">${victorySummary.bucksEarned}</span>{' '}
                    Vinyl Bucks
                    {victorySummary.bonusDropName ? ` + ${victorySummary.bonusDropName}` : ''}!
                  </p>
                  {victorySummary.pacifiedNames.length > 0 && (
                    <p className="font-ui text-sm text-teal-200">
                      {victorySummary.pacifiedNames.join(', ')} switched sides and headed to Needle
                      Drop Records!
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={finishVictory}
                  className="w-full rounded-sm border-2 border-amber-400 bg-amber-500/25 px-3 py-1 font-retro text-[9px] text-amber-200 hover:bg-amber-500/35"
                >
                  BACK TO MAPLE STREET [ENTER]
                </button>
              </div>
            )}

            {/* DEFEAT */}
            {phase === 'defeat' && (
              <div className="flex h-full flex-col justify-between gap-2">
                <div>
                  <div className="font-retro text-[10px] text-rose-300">SHUSHED OUT!</div>
                  <p className="mt-1 font-ui text-lg leading-tight text-[#fef9ef]">
                    Woofer will drag Randy back upstairs for a quick 45-RPM nap. You keep all your
                    Vinyl Bucks &amp; records!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={finishDefeat}
                  className="w-full rounded-sm border-2 border-sky-400 bg-sky-500/20 px-3 py-1 font-retro text-[9px] text-sky-200 hover:bg-sky-500/35"
                >
                  WAKE UP IN APARTMENT [ENTER]
                </button>
              </div>
            )}

            {/* ANIMATING / SUMMONING / INTERJECTION / ENEMY TURN */}
            {(phase === 'enemy_turn' ||
              phase === 'animating' ||
              phase === 'summoning' ||
              phase === 'boss_interjection') && (
              <div className="flex h-full items-center justify-center font-retro text-[9px] tracking-wider text-amber-200/85">
                {phase === 'summoning'
                  ? '♪ SPINNING VINYL SUMMON...'
                  : phase === 'boss_interjection'
                    ? '★ PHASE SHIFT! PRESS ENTER...'
                    : phase === 'enemy_turn'
                      ? 'ALIEN TURN...'
                      : 'DROPPING THE BEAT...'}
              </div>
            )}

            {/* RANDY ROOT MENU */}
            {phase === 'randy_command' && subMenu === 'root' && (
              <div className="flex flex-col gap-0.5">
                <div className="mb-0.5 flex items-center justify-between font-retro text-[8px] text-sky-300">
                  <span>RANDY&apos;S TURN</span>
                  <span className="text-slate-400">↑/↓ • ENTER</span>
                </div>
                {randyRootActions.map((act, idx) => {
                  const selected = idx === cursorIndex;
                  return (
                    <button
                      key={act.id}
                      type="button"
                      onMouseEnter={() => setCursorIndex(idx)}
                      onClick={() => executeSelection(idx)}
                      className={`flex items-center justify-between rounded-xs px-2 py-0.5 text-left transition ${
                        selected ? 'bg-amber-400 text-[#1e1b2e]' : 'text-[#fef9ef] hover:bg-white/10'
                      }`}
                    >
                      <span className="font-retro text-[9px]">
                        {selected ? '▸ ' : '  '}
                        {act.label}
                      </span>
                      <span
                        className={`font-ui text-sm ${selected ? 'text-[#1e1b2e]/85' : 'text-slate-400'}`}
                      >
                        {act.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* RANDY VINYL SUBMENU */}
            {phase === 'randy_command' && subMenu === 'vinyl' && (
              <div className="flex flex-col gap-0.5">
                <div className="mb-0.5 flex items-center justify-between font-retro text-[8px] text-amber-300">
                  <span>DROP VINYL (BATTLE CRATE)</span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playSfx('menuCancel');
                      setSubMenu('root');
                      setCursorIndex(1);
                    }}
                    className="text-slate-300 hover:text-amber-200"
                  >
                    [ESC] BACK
                  </button>
                </div>
                {packedVinyls.length === 0 ? (
                  <p className="py-3 font-ui text-base text-slate-400">
                    Your Battle Crate is empty! Pack records at your Apartment turntable.
                  </p>
                ) : (
                  packedVinyls.map((vinyl, idx) => {
                    const cost = Math.max(0, vinyl.vibeCost - randyStats.vibeCostReduction);
                    const affordable = vibe >= cost;
                    const selected = idx === cursorIndex;
                    return (
                      <button
                        key={vinyl.id}
                        type="button"
                        onMouseEnter={() => setCursorIndex(idx)}
                        onClick={() => executeSelection(idx)}
                        className={`flex items-center justify-between gap-2 rounded-xs px-2 py-0.5 text-left transition ${
                          selected
                            ? 'bg-amber-400 text-[#1e1b2e]'
                            : affordable
                              ? 'text-[#fef9ef] hover:bg-white/10'
                              : 'text-slate-500'
                        }`}
                      >
                        <span className="truncate font-retro text-[8px]">
                          {selected ? '▸ ' : '  '}
                          {vinyl.artist} ({vinyl.genre.toUpperCase()})
                        </span>
                        <span
                          className={`shrink-0 font-ui text-sm ${
                            selected
                              ? 'text-[#1e1b2e]'
                              : affordable
                                ? 'text-emerald-300'
                                : 'text-rose-400'
                          }`}
                        >
                          {cost} VIBE
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            )}

            {/* RANDY ITEM SUBMENU */}
            {phase === 'randy_command' && subMenu === 'item' && (
              <div className="flex flex-col gap-0.5">
                <div className="mb-0.5 flex items-center justify-between font-retro text-[8px] text-emerald-300">
                  <span>USE CONSUMABLE</span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playSfx('menuCancel');
                      setSubMenu('root');
                      setCursorIndex(2);
                    }}
                    className="text-slate-300 hover:text-amber-200"
                  >
                    [ESC] BACK
                  </button>
                </div>
                {ownedConsumables.length === 0 ? (
                  <p className="py-3 font-ui text-base text-slate-400">
                    No items in bag! Visit Gabe at Needle Drop Records.
                  </p>
                ) : (
                  ownedConsumables.map(({ item, qty }, idx) => {
                    const selected = idx === cursorIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setCursorIndex(idx)}
                        onClick={() => executeSelection(idx)}
                        className={`flex items-center justify-between gap-2 rounded-xs px-2 py-0.5 text-left transition ${
                          selected ? 'bg-amber-400 text-[#1e1b2e]' : 'text-[#fef9ef] hover:bg-white/10'
                        }`}
                      >
                        <span className="truncate font-retro text-[8px]">
                          {selected ? '▸ ' : '  '}
                          {item.name}
                        </span>
                        <span
                          className={`shrink-0 font-ui text-sm ${selected ? 'text-[#1e1b2e]' : 'text-sky-300'}`}
                        >
                          x{qty}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            )}

            {/* RANDY ITEM TARGET PICKER */}
            {phase === 'randy_command' && subMenu === 'item_target' && (
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between font-retro text-[8px] text-emerald-300">
                  <span>USE ON WHO?</span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playSfx('menuCancel');
                      setSubMenu('item');
                      setCursorIndex(0);
                    }}
                    className="text-slate-300 hover:text-amber-200"
                  >
                    [ESC] BACK
                  </button>
                </div>
                {(['randy', 'woofer'] as const).map((member, idx) => {
                  const selected = idx === cursorIndex;
                  const m = member === 'randy' ? randy : woofer;
                  return (
                    <button
                      key={member}
                      type="button"
                      onMouseEnter={() => setCursorIndex(idx)}
                      onClick={() => executeSelection(idx)}
                      className={`flex items-center justify-between rounded-xs px-2 py-1 text-left ${
                        selected ? 'bg-amber-400 text-[#1e1b2e]' : 'text-[#fef9ef] hover:bg-white/10'
                      }`}
                    >
                      <span className="font-retro text-[9px]">
                        {selected ? '▸ ' : '  '}
                        {m.name.toUpperCase()}
                      </span>
                      <span className="font-ui text-base">
                        HP {m.hp}/{m.maxHp}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* WOOFER ROOT MENU */}
            {phase === 'woofer_command' && (
              <div className="flex flex-col gap-0.5">
                <div className="mb-0.5 flex items-center justify-between font-retro text-[8px] text-amber-300">
                  <span>WOOFER&apos;S TURN</span>
                  <span className="text-slate-400">↑/↓ • ENTER</span>
                </div>
                {wooferRootActions.map((act, idx) => {
                  const selected = idx === cursorIndex;
                  return (
                    <button
                      key={act.id}
                      type="button"
                      onMouseEnter={() => setCursorIndex(idx)}
                      onClick={() => executeSelection(idx)}
                      className={`flex items-center justify-between gap-2 rounded-xs px-2 py-0.5 text-left transition ${
                        selected ? 'bg-amber-400 text-[#1e1b2e]' : 'text-[#fef9ef] hover:bg-white/10'
                      }`}
                    >
                      <span className="shrink-0 font-retro text-[9px]">
                        {selected ? '▸ ' : '  '}
                        {act.label}
                      </span>
                      <span
                        className={`truncate font-ui text-sm ${selected ? 'text-[#1e1b2e]/85' : 'text-slate-400'}`}
                      >
                        {act.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
