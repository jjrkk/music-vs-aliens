import type { ConsumableItem } from './types';

export const CONSUMABLE_ITEMS: ConsumableItem[] = [
  {
    id: 'iced_coffee',
    name: 'Iced Coffee',
    price: 12,
    healHp: 40,
    description: 'Oat milk cold brew from the corner cafe. Restores 40 HP to one party member.',
  },
  {
    id: 'canned_air',
    name: 'Canned Air',
    price: 10,
    healHp: 10,
    curesStatus: true,
    description: 'Clears Tone Deaf dust right out of your ears and restores 10 HP.',
  },
  {
    id: 'minty_brush',
    name: 'Minty Vinyl Brush',
    price: 15,
    restoreVibe: 35,
    description: 'Anti-static carbon fibers with a brisk peppermint scent. Restores +35 Vibe.',
  },
];

export const CONSUMABLE_BY_ID: Record<string, ConsumableItem> = Object.fromEntries(
  CONSUMABLE_ITEMS.map((item) => [item.id, item]),
);
