export interface ShopVinylListing {
  vinylId: string;
  price: number;
}

export const GABE_SHOP_GEAR_IDS: string[] = [
  'keytar_3000',
  'discman',
  'zune_brick',
  'studio_cans',
  'belt_amp',
];

export const GABE_SHOP_CONSUMABLE_IDS: string[] = [
  'iced_coffee',
  'canned_air',
  'minty_brush',
];

export const GABE_SHOP_VINYLS: ShopVinylListing[] = [
  {
    vinylId: 'queens_tone',
    price: 25,
  },
];

export const GABE_REPEAT_GREETING = [
  {
    speaker: 'Gabe',
    text: 'Welcome back to Needle Drop. Looking for vintage gear, cold brew, or some fuzz-rock vinyl?',
  },
];
