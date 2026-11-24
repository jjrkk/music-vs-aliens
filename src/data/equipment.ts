import type { EquipmentItem } from './types';

export const EQUIPMENT_ITEMS: EquipmentItem[] = [
  {
    id: 'acoustic_guitar',
    name: 'Thrift-Store Acoustic',
    slot: 'instrument',
    price: 0,
    atkBonus: 4,
    description: 'Slightly scuffed spruce top with a warm campfire twang. +4 Atk.',
  },
  {
    id: 'keytar_3000',
    name: 'Keytar 3000',
    slot: 'instrument',
    price: 35,
    atkBonus: 8,
    vibeGainBonus: 8,
    grooveGainBonus: 12,
    description:
      'Neon strap-on synth majesty. +8 Atk, +8 Vibe per Jam, and +12 Groove on every strum.',
  },
  {
    id: 'walkman',
    name: 'Beat-Up Walkman',
    slot: 'deck',
    price: 0,
    grooveBonusPct: 0.1,
    description: 'Held together with electrical tape, pure analog heart. +10% Groove on all summons.',
  },
  {
    id: 'discman',
    name: 'Portable Discman',
    slot: 'deck',
    price: 40,
    summonPowerPct: 0.25,
    skipChanceOnHit: 0.15,
    description:
      'Crisp digital punch (+25% Summon Power), but 15% chance to skip if Randy took HP damage since last turn.',
  },
  {
    id: 'zune_brick',
    name: 'Cult-Classic Zune',
    slot: 'deck',
    price: 55,
    crateSlotsBonus: 2,
    hpBonus: 10,
    vibeCostReduction: 5,
    description:
      'Brown brick of pure devotion. +2 Battle Crate slots, +10 Max HP, and -5 Vibe cost on summons.',
  },
  {
    id: 'foam_buds',
    name: 'Orange Foam Earbuds',
    slot: 'headphones',
    price: 0,
    defBonus: 2,
    description: 'Classic 1990s foam cushions that barely stay put. +2 Def.',
  },
  {
    id: 'studio_cans',
    name: 'Studio Monitor Cans',
    slot: 'headphones',
    price: 30,
    defBonus: 7,
    immuneToneDeaf: true,
    description: 'Flat-response closed-back headphones. +7 Def and immunity to Tone Deaf.',
  },
  {
    id: 'belt_amp',
    name: 'Clip-On Belt Amp',
    slot: 'amp',
    price: 45,
    splashPct: 0.3,
    description: 'Runs on one 9V battery and pure audacity. 30% splash damage/groove to other foes.',
  },
];

export const EQUIPMENT_BY_ID: Record<string, EquipmentItem> = Object.fromEntries(
  EQUIPMENT_ITEMS.map((item) => [item.id, item]),
);
