import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { EQUIPMENT_BY_ID, EQUIPMENT_ITEMS } from '../data/equipment';
import { CONSUMABLE_BY_ID, CONSUMABLE_ITEMS } from '../data/items';
import { GABE_SHOP_CONSUMABLE_IDS, GABE_SHOP_GEAR_IDS, GABE_SHOP_VINYLS } from '../data/shop';
import type { ConsumableItem, EquipmentItem, EquipmentSlot, VinylRecord } from '../data/types';
import { VINYL_BY_ID } from '../data/vinyls';
import { computeRandyStats, useGameStore } from '../state/gameStore';

type ModalTab = 'equip' | 'bag' | 'shop' | 'sell';

const SLOT_LABELS: Record<EquipmentSlot, string> = {
  instrument: 'Instrument',
  deck: 'Playback Deck',
  headphones: 'Headphones',
  amp: 'Belt Amp',
};

type ShopRow =
  | { kind: 'gear'; id: string; item: EquipmentItem; price: number }
  | { kind: 'consumable'; id: string; item: ConsumableItem; price: number }
  | { kind: 'vinyl'; id: string; item: VinylRecord; price: number };

export function GearModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const closeModal = useGameStore((s) => s.closeModal);
  const randy = useGameStore((s) => s.party.randy);
  const ownedGear = useGameStore((s) => s.ownedGear);
  const equippedGear = useGameStore((s) => s.equippedGear);
  const inventory = useGameStore((s) => s.inventory);
  const ownedVinyls = useGameStore((s) => s.ownedVinyls);
  const vinylCounts = useGameStore((s) => s.vinylCounts);
  const vinylBucks = useGameStore((s) => s.vinylBucks);
  const equipGear = useGameStore((s) => s.equipGear);
  const unequipGear = useGameStore((s) => s.unequipGear);
  const buyEquipment = useGameStore((s) => s.buyEquipment);
  const buyConsumable = useGameStore((s) => s.buyConsumable);
  const buyVinyl = useGameStore((s) => s.buyVinyl);
  const sellDuplicateVinyl = useGameStore((s) => s.sellDuplicateVinyl);

  const isShopMode = activeModal === 'shop';
  const isOpen = activeModal === 'gear' || activeModal === 'shop';

  const tabs: ModalTab[] = useMemo(
    () => (isShopMode ? ['shop', 'equip', 'sell'] : ['equip', 'bag']),
    [isShopMode],
  );

  const [activeTab, setActiveTab] = useState<ModalTab>('equip');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const openedAtRef = useRef<number>(0);

  useEffect(() => {
    if (isOpen) {
      openedAtRef.current = performance.now();
      setActiveTab(isShopMode ? 'shop' : 'equip');
      setSelectedIndex(0);
      setNotice(null);
    }
  }, [isOpen, isShopMode]);

  // Build rows for each tab
  const equipRows = useMemo(
    () => EQUIPMENT_ITEMS.filter((item) => ownedGear.includes(item.id)),
    [ownedGear],
  );

  const bagRows = useMemo(
    () =>
      CONSUMABLE_ITEMS.map((item) => ({
        item,
        qty: inventory[item.id] ?? 0,
      })),
    [inventory],
  );

  const shopRows = useMemo<ShopRow[]>(() => {
    const rows: ShopRow[] = [];
    for (const listing of GABE_SHOP_VINYLS) {
      const vinyl = VINYL_BY_ID[listing.vinylId];
      if (vinyl) {
        rows.push({ kind: 'vinyl', id: vinyl.id, item: vinyl, price: listing.price });
      }
    }
    for (const gearId of GABE_SHOP_GEAR_IDS) {
      const gear = EQUIPMENT_BY_ID[gearId];
      if (gear) {
        rows.push({ kind: 'gear', id: gear.id, item: gear, price: gear.price });
      }
    }
    for (const itemId of GABE_SHOP_CONSUMABLE_IDS) {
      const item = CONSUMABLE_BY_ID[itemId];
      if (item) {
        rows.push({ kind: 'consumable', id: item.id, item, price: item.price });
      }
    }
    return rows;
  }, []);

  const sellRows = useMemo(
    () =>
      ownedVinyls
        .map((id) => ({
          vinyl: VINYL_BY_ID[id],
          count: vinylCounts[id] ?? 1,
        }))
        .filter((entry): entry is { vinyl: VinylRecord; count: number } => Boolean(entry.vinyl)),
    [ownedVinyls, vinylCounts],
  );

  const currentListLength =
    activeTab === 'equip'
      ? equipRows.length
      : activeTab === 'bag'
        ? bagRows.length
        : activeTab === 'shop'
          ? shopRows.length
          : sellRows.length;

  useEffect(() => {
    setSelectedIndex((prev) =>
      currentListLength === 0 ? 0 : Math.min(prev, currentListLength - 1),
    );
  }, [activeTab, currentListLength]);

  const currentStats = useMemo(
    () => computeRandyStats(randy, equippedGear),
    [equippedGear, randy],
  );

  // Compute live stat preview when inspecting a gear item (Equip tab or Shop tab)
  const previewTargetGear: EquipmentItem | null = useMemo(() => {
    if (activeTab === 'equip') {
      return equipRows[selectedIndex] ?? null;
    }
    if (activeTab === 'shop') {
      const row = shopRows[selectedIndex];
      return row?.kind === 'gear' ? row.item : null;
    }
    return null;
  }, [activeTab, equipRows, selectedIndex, shopRows]);

  const previewStats = useMemo(() => {
    if (!previewTargetGear) return currentStats;
    const isCurrentlyEquipped = equippedGear[previewTargetGear.slot] === previewTargetGear.id;
    const simulated =
      activeTab === 'equip' && isCurrentlyEquipped
        ? { ...equippedGear, [previewTargetGear.slot]: null }
        : { ...equippedGear, [previewTargetGear.slot]: previewTargetGear.id };
    return computeRandyStats(randy, simulated);
  }, [activeTab, currentStats, equippedGear, previewTargetGear, randy]);

  const handleConfirm = useCallback(() => {
    if (activeTab === 'equip') {
      const item = equipRows[selectedIndex];
      if (!item) return;
      if (equippedGear[item.slot] === item.id) {
        unequipGear(item.slot);
        soundEngine.playSfx('menuCancel');
        setNotice(`Unequipped ${item.name}.`);
      } else {
        equipGear(item.id);
        soundEngine.playSfx('menuConfirm');
        setNotice(`Equipped ${item.name}!`);
      }
      return;
    }

    if (activeTab === 'shop') {
      const row = shopRows[selectedIndex];
      if (!row) return;
      if (row.kind === 'gear') {
        const res = buyEquipment(row.id);
        soundEngine.playSfx(res.ok ? 'grooveChime' : 'menuCancel');
        setNotice(res.message);
      } else if (row.kind === 'consumable') {
        const res = buyConsumable(row.id);
        soundEngine.playSfx(res.ok ? 'menuConfirm' : 'menuCancel');
        setNotice(res.message);
      } else if (row.kind === 'vinyl') {
        const res = buyVinyl(row.id, row.price);
        soundEngine.playSfx(res.ok ? 'grooveChime' : 'menuCancel');
        setNotice(res.message);
      }
      return;
    }

    if (activeTab === 'sell') {
      const row = sellRows[selectedIndex];
      if (!row) return;
      const res = sellDuplicateVinyl(row.vinyl.id);
      soundEngine.playSfx(res.ok ? 'menuConfirm' : 'menuCancel');
      setNotice(res.message);
    }
  }, [
    activeTab,
    buyConsumable,
    buyEquipment,
    buyVinyl,
    equipGear,
    equipRows,
    equippedGear,
    selectedIndex,
    sellDuplicateVinyl,
    sellRows,
    shopRows,
    unequipGear,
  ]);

  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (performance.now() - openedAtRef.current < 100) return;

      if (e.code === 'Escape' || e.code === 'KeyX' || (!isShopMode && (e.code === 'Tab' || e.code === 'KeyI'))) {
        e.preventDefault();
        soundEngine.playSfx('menuCancel');
        closeModal();
        return;
      }

      if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'KeyQ') {
        e.preventDefault();
        soundEngine.playSfx('menuMove');
        const idx = tabs.indexOf(activeTab);
        setActiveTab(tabs[(idx - 1 + tabs.length) % tabs.length]);
        setSelectedIndex(0);
        return;
      }

      if (e.code === 'ArrowRight' || e.code === 'KeyD' || e.code === 'KeyE') {
        e.preventDefault();
        soundEngine.playSfx('menuMove');
        const idx = tabs.indexOf(activeTab);
        setActiveTab(tabs[(idx + 1) % tabs.length]);
        setSelectedIndex(0);
        return;
      }

      if (currentListLength === 0) return;

      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        soundEngine.playSfx('menuMove');
        setSelectedIndex((prev) => (prev - 1 + currentListLength) % currentListLength);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        soundEngine.playSfx('menuMove');
        setSelectedIndex((prev) => (prev + 1) % currentListLength);
      } else if (e.code === 'Enter' || e.code === 'KeyZ' || e.code === 'Space') {
        e.preventDefault();
        handleConfirm();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, closeModal, currentListLength, handleConfirm, isOpen, isShopMode, tabs]);

  if (!isOpen) return null;

  const selectedDescription = (() => {
    if (activeTab === 'equip') {
      const item = equipRows[selectedIndex];
      return item ? item.description : 'Select gear to equip or unequip.';
    }
    if (activeTab === 'bag') {
      const row = bagRows[selectedIndex];
      return row ? row.item.description : 'Consumables can be used during battle (Milestone 3).';
    }
    if (activeTab === 'shop') {
      const row = shopRows[selectedIndex];
      if (!row) return '';
      if (row.kind === 'vinyl') {
        return `${row.item.flavorText} (Genre: ${row.item.genre.toUpperCase()} • ${row.item.damage} Dmg • Shatters Noise Shields)`;
      }
      return row.item.description;
    }
    const row = sellRows[selectedIndex];
    if (!row) return 'No records owned.';
    return row.count > 1
      ? `You have ${row.count} copies. Gabe will buy a duplicate pressing for $${row.vinyl.sellPrice}.`
      : `Only 1 copy owned. Gabe only buys duplicate pressings so you keep your collection intact!`;
  })();

  const tabTitle = (tab: ModalTab) => {
    switch (tab) {
      case 'shop':
        return 'BUY FROM GABE';
      case 'equip':
        return 'EQUIP GEAR';
      case 'bag':
        return 'CONSUMABLES';
      case 'sell':
        return 'SELL DUPLICATES';
    }
  };

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#0d0a18]/80 p-2 sm:p-4"
      role="dialog"
      aria-label={isShopMode ? 'Needle Drop Records Shop' : 'Randy Gear and Inventory'}
    >
      <div className="rpg-window flex max-h-full w-full max-w-[820px] flex-col overflow-hidden rounded-sm text-[#fef9ef]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#fef9ef]/20 bg-[#27223d] px-3 py-2 sm:px-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-block h-3 w-3 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8]" />
            <h2 className="font-retro text-[10px] uppercase tracking-wider text-amber-300 sm:text-xs">
              {isShopMode ? 'Needle Drop Records — Counter' : 'Audio Gear & Loadout'}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-sm border border-amber-400/70 bg-[#1e1b2e] px-2 py-0.5 font-retro text-[10px] text-amber-300">
              <span className="text-emerald-400">$</span>
              {vinylBucks}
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

        {/* Tabs */}
        <div className="flex items-center gap-1.5 border-b border-[#fef9ef]/15 bg-[#1b172c] px-3 py-1.5 sm:px-4">
          {tabs.map((tab) => {
            const active = tab === activeTab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  if (tab !== activeTab) soundEngine.playSfx('menuMove');
                  setActiveTab(tab);
                  setSelectedIndex(0);
                }}
                className={`rounded-sm border px-2.5 py-1 font-retro text-[9px] transition ${
                  active
                    ? 'border-amber-400 bg-amber-400 text-[#1e1b2e]'
                    : 'border-[#fef9ef]/20 bg-[#26213c] text-slate-300 hover:border-amber-300/60'
                }`}
              >
                {tabTitle(tab)}
              </button>
            );
          })}
          <span className="ml-auto hidden font-ui text-sm text-slate-400 sm:inline">
            ← / → Switch Tab
          </span>
        </div>

        {/* Main Content Grid */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto p-3 sm:grid-cols-12 sm:p-4">
          {/* Left: Item List */}
          <div className="flex flex-col gap-1.5 sm:col-span-7">
            {activeTab === 'equip' &&
              equipRows.map((item, idx) => {
                const isSelected = idx === selectedIndex;
                const isEquipped = equippedGear[item.slot] === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (idx !== selectedIndex) soundEngine.playSfx('menuMove');
                      setSelectedIndex(idx);
                    }}
                    onDoubleClick={handleConfirm}
                    className={`flex items-center justify-between gap-2 rounded-sm border-2 px-2.5 py-1.5 text-left transition ${
                      isSelected
                        ? 'border-amber-400 bg-[#322b4f]'
                        : 'border-[#fef9ef]/15 bg-[#241f38] hover:border-[#fef9ef]/35'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-retro text-[10px] text-[#fef9ef]">
                        {isSelected ? '▸ ' : ''}
                        {item.name}
                      </div>
                      <div className="font-ui text-sm uppercase tracking-wider text-slate-400">
                        {SLOT_LABELS[item.slot]}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-sm px-1.5 py-0.5 font-retro text-[8px] ${
                        isEquipped
                          ? 'bg-emerald-500/25 text-emerald-300'
                          : 'bg-slate-700/60 text-slate-300'
                      }`}
                    >
                      {isEquipped ? 'EQUIPPED' : 'EQUIP'}
                    </span>
                  </button>
                );
              })}

            {activeTab === 'bag' &&
              bagRows.map(({ item, qty }, idx) => {
                const isSelected = idx === selectedIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (idx !== selectedIndex) soundEngine.playSfx('menuMove');
                      setSelectedIndex(idx);
                    }}
                    className={`flex items-center justify-between gap-2 rounded-sm border-2 px-2.5 py-1.5 text-left transition ${
                      isSelected
                        ? 'border-amber-400 bg-[#322b4f]'
                        : 'border-[#fef9ef]/15 bg-[#241f38] hover:border-[#fef9ef]/35'
                    }`}
                  >
                    <span className="truncate font-retro text-[10px] text-[#fef9ef]">
                      {isSelected ? '▸ ' : ''}
                      {item.name}
                    </span>
                    <span className="shrink-0 rounded-sm bg-sky-500/20 px-2 py-0.5 font-retro text-[9px] text-sky-200">
                      x{qty}
                    </span>
                  </button>
                );
              })}

            {activeTab === 'shop' &&
              shopRows.map((row, idx) => {
                const isSelected = idx === selectedIndex;
                const alreadyOwnedGear = row.kind === 'gear' && ownedGear.includes(row.id);
                const ownedQty =
                  row.kind === 'consumable'
                    ? inventory[row.id] ?? 0
                    : row.kind === 'vinyl'
                      ? vinylCounts[row.id] ?? 0
                      : 0;
                const canAfford = vinylBucks >= row.price && !alreadyOwnedGear;

                return (
                  <button
                    key={`${row.kind}_${row.id}`}
                    type="button"
                    onClick={() => {
                      if (idx !== selectedIndex) soundEngine.playSfx('menuMove');
                      setSelectedIndex(idx);
                    }}
                    onDoubleClick={handleConfirm}
                    className={`flex items-center justify-between gap-2 rounded-sm border-2 px-2.5 py-1.5 text-left transition ${
                      isSelected
                        ? 'border-amber-400 bg-[#322b4f]'
                        : 'border-[#fef9ef]/15 bg-[#241f38] hover:border-[#fef9ef]/35'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-retro text-[10px] text-[#fef9ef]">
                        {isSelected ? '▸ ' : ''}
                        {row.kind === 'vinyl'
                          ? `${row.item.artist} — ${row.item.title}`
                          : row.item.name}
                      </div>
                      <div className="flex items-center gap-2 font-ui text-sm text-slate-400">
                        <span className="uppercase">
                          {row.kind === 'vinyl'
                            ? 'Store Vinyl (Rock)'
                            : row.kind === 'gear'
                              ? SLOT_LABELS[row.item.slot]
                              : 'Consumable'}
                        </span>
                        {ownedQty > 0 && (
                          <span className="text-sky-300">• Owned: {ownedQty}</span>
                        )}
                      </div>
                    </div>

                    {alreadyOwnedGear ? (
                      <span className="shrink-0 rounded-sm bg-emerald-500/20 px-1.5 py-0.5 font-retro text-[8px] text-emerald-300">
                        OWNED
                      </span>
                    ) : (
                      <span
                        className={`shrink-0 rounded-sm border px-2 py-0.5 font-retro text-[9px] ${
                          canAfford
                            ? 'border-amber-400/70 bg-amber-500/15 text-amber-300'
                            : 'border-rose-400/40 bg-rose-500/10 text-rose-300/80'
                        }`}
                      >
                        ${row.price}
                      </span>
                    )}
                  </button>
                );
              })}

            {activeTab === 'sell' &&
              sellRows.map(({ vinyl, count }, idx) => {
                const isSelected = idx === selectedIndex;
                const canSell = count > 1;
                return (
                  <button
                    key={vinyl.id}
                    type="button"
                    onClick={() => {
                      if (idx !== selectedIndex) soundEngine.playSfx('menuMove');
                      setSelectedIndex(idx);
                    }}
                    onDoubleClick={handleConfirm}
                    className={`flex items-center justify-between gap-2 rounded-sm border-2 px-2.5 py-1.5 text-left transition ${
                      isSelected
                        ? 'border-amber-400 bg-[#322b4f]'
                        : 'border-[#fef9ef]/15 bg-[#241f38] hover:border-[#fef9ef]/35'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-retro text-[10px] text-[#fef9ef]">
                        {isSelected ? '▸ ' : ''}
                        {vinyl.artist}
                      </div>
                      <div className="truncate font-ui text-sm text-slate-300">
                        &ldquo;{vinyl.title}&rdquo; • Copies: {count}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-sm px-2 py-0.5 font-retro text-[8px] ${
                        canSell
                          ? 'bg-emerald-500/25 text-emerald-300'
                          : 'bg-slate-700/60 text-slate-400'
                      }`}
                    >
                      {canSell ? `SELL +$${vinyl.sellPrice}` : 'KEEPING'}
                    </span>
                  </button>
                );
              })}
          </div>

          {/* Right: Live Stat Preview & Loadout */}
          <div className="flex flex-col justify-between gap-2.5 rounded-sm border-2 border-[#fef9ef]/20 bg-[#231e36] p-3 sm:col-span-5">
            <div>
              <div className="font-retro text-[9px] uppercase tracking-wider text-amber-300">
                Randy — Live Stats
              </div>

              <div className="mt-2 grid grid-cols-2 gap-1.5 font-ui text-base">
                <StatCell label="ATK" current={currentStats.atk} next={previewStats.atk} />
                <StatCell label="DEF" current={currentStats.def} next={previewStats.def} />
                <StatCell label="MAX HP" current={currentStats.maxHp} next={previewStats.maxHp} />
                <StatCell
                  label="CRATE"
                  current={currentStats.crateSlots}
                  next={previewStats.crateSlots}
                />
              </div>

              {/* Active Equipped Slots Summary */}
              <div className="mt-2.5 space-y-1 rounded-sm border border-[#fef9ef]/10 bg-[#1a162b] p-2 font-ui text-sm">
                {(['instrument', 'deck', 'headphones', 'amp'] as EquipmentSlot[]).map((slot) => {
                  const id = equippedGear[slot];
                  const item = id ? EQUIPMENT_BY_ID[id] : null;
                  return (
                    <div key={slot} className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">{SLOT_LABELS[slot]}:</span>
                      <span className="truncate text-amber-200">{item ? item.name : '— None —'}</span>
                    </div>
                  );
                })}
              </div>

              {/* Selected Item Description */}
              <div className="mt-2.5 rounded-sm border border-sky-400/25 bg-[#191529] p-2 font-ui text-base leading-snug text-slate-200">
                {selectedDescription}
              </div>
            </div>

            {activeTab !== 'bag' && (
              <button
                type="button"
                onClick={handleConfirm}
                className="w-full rounded-sm border-2 border-amber-400 bg-amber-500/20 px-3 py-1.5 font-retro text-[9px] uppercase text-amber-200 transition hover:bg-amber-500/30"
              >
                {activeTab === 'shop'
                  ? 'Buy Selected [ENTER]'
                  : activeTab === 'sell'
                    ? 'Sell Duplicate [ENTER]'
                    : 'Equip / Unequip [ENTER]'}
              </button>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#fef9ef]/15 bg-[#191529] px-3 py-1.5 font-ui text-sm text-slate-300 sm:px-4">
          <span className="truncate text-amber-200">
            {notice ??
              (isShopMode
                ? 'Gabe: "Everything behind the counter is tested on real speakers."'
                : 'Select owned gear to preview stats and equip live.')}
          </span>
          <span className="shrink-0 text-slate-400">
            ↑/↓ Move • ←/→ Tab • Enter Confirm • Esc Close
          </span>
        </div>
      </div>
    </div>
  );
}

function StatCell({
  label,
  current,
  next,
}: {
  label: string;
  current: number;
  next: number;
}) {
  const delta = next - current;
  return (
    <div className="rounded-sm border border-[#fef9ef]/15 bg-[#1a162b] px-2 py-1">
      <div className="font-retro text-[8px] text-slate-400">{label}</div>
      <div className="flex items-baseline gap-1.5 text-lg leading-tight">
        <span className="text-[#fef9ef]">{current}</span>
        {delta !== 0 && (
          <span className={delta > 0 ? 'text-emerald-400' : 'text-rose-400'}>
            → {next} ({delta > 0 ? `+${delta}` : delta})
          </span>
        )}
      </div>
    </div>
  );
}
