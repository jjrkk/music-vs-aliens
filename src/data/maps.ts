import type { TileType, ZoneId, ZoneMapData } from './types';

export const TILE_SIZE = 16;

export const SOLID_TILES: ReadonlySet<TileType> = new Set<TileType>([
  'void',
  'wall_apt',
  'window_apt',
  'poster_wall',
  'vinyl_wall',
  'wall_shop',
  'shop_window',
  'counter',
  'record_bin',
  'bargain_bin',
  'picket_fence',
  'tree',
  'bush',
  'house_wall_pink',
  'house_wall_blue',
  'house_wall_yellow',
  'house_roof_coral',
  'house_roof_teal',
  'house_roof_amber',
  'house_door',
  'house_window',
  'garage_door',
  'store_wall',
  'store_awning',
  'store_sign',
  'mailbox',
  'park_bench',
  'street_sign',
  'bed_top',
  'bed_bottom',
  'turntable_table',
  'milk_crate',
]);

function createGrid(width: number, height: number, fill: TileType): TileType[][] {
  return Array.from({ length: height }, () => Array.from({ length: width }, () => fill));
}

function fillRect(
  grid: TileType[][],
  x: number,
  y: number,
  w: number,
  h: number,
  tile: TileType,
): void {
  for (let row = y; row < y + h; row++) {
    if (row < 0 || row >= grid.length) continue;
    for (let col = x; col < x + w; col++) {
      if (col < 0 || col >= grid[row].length) continue;
      grid[row][col] = tile;
    }
  }
}

function buildApartmentMap(): ZoneMapData {
  const width = 14;
  const height = 10;
  const tiles = createGrid(width, height, 'wood_floor');

  // Perimeter walls
  fillRect(tiles, 0, 0, width, 2, 'wall_apt');
  fillRect(tiles, 0, height - 1, width, 1, 'wall_apt');
  fillRect(tiles, 0, 0, 1, height, 'wall_apt');
  fillRect(tiles, width - 1, 0, 1, height, 'wall_apt');

  // North wall decor (row 1)
  tiles[1][2] = 'vinyl_wall';
  tiles[1][3] = 'vinyl_wall';
  tiles[1][4] = 'vinyl_wall';
  tiles[1][6] = 'window_apt';
  tiles[1][7] = 'window_apt';
  tiles[1][9] = 'poster_wall';
  tiles[1][10] = 'poster_wall';

  // Cozy living room rug
  fillRect(tiles, 4, 4, 5, 3, 'rug');

  // Furniture (exact PRD coordinates: Turntable [3,2], Vinyl Crate [5,2], Bed [11,3], Stairs [12,8])
  tiles[2][3] = 'turntable_table';
  tiles[2][5] = 'milk_crate';
  tiles[2][1] = 'milk_crate';
  tiles[2][11] = 'bed_top';
  tiles[3][11] = 'bed_bottom';

  // Stairs down to Needle Drop Records
  tiles[8][12] = 'stairs_down';

  return {
    id: 'apartment',
    name: "Randy's Apartment (2F)",
    subtitle: 'Above Needle Drop Records',
    width,
    height,
    bgmTrackId: 'hub_bgm',
    tiles,
    portals: [
      {
        id: 'apt_to_store',
        x: 12,
        y: 8,
        targetZone: 'record_store',
        targetX: 15,
        targetY: 3,
        targetFacing: 'down',
      },
    ],
    npcs: [],
    interactables: [
      {
        id: 'apt_turntable',
        x: 3,
        y: 2,
        speaker: 'Turntable',
        action: 'turntable',
        dialogue: [
          {
            speaker: 'Turntable',
            text: "Randy's trusty direct-drive turntable. Sal Green and Franc Ocean are queued up in your crate.",
          },
          {
            speaker: 'Turntable',
            text: '(Spinning live tracks & Battle Crate management arrive in Milestone 2!)',
          },
        ],
      },
      {
        id: 'apt_crate',
        x: 5,
        y: 2,
        speaker: 'Vinyl Crate',
        action: 'crate',
        dialogue: [
          {
            speaker: 'Vinyl Crate',
            text: 'A sturdy milk crate packed with 2 records: Sal Green and Franc Ocean.',
          },
          {
            speaker: 'Vinyl Crate',
            text: '(Full 4-slot Battle Crate swapping unlocks in Milestone 2!)',
          },
        ],
      },
      {
        id: 'apt_bed_bottom',
        x: 11,
        y: 3,
        speaker: "Randy's Bed",
        action: 'heal_bed',
        dialogue: [
          {
            speaker: "Randy's Bed",
            text: 'You took a 45-RPM power nap. Woofer curled up by your feet in his earmuffs.',
          },
          {
            speaker: "Randy's Bed",
            text: 'Randy & Woofer are fully restored to max HP!',
          },
        ],
      },
      {
        id: 'apt_bed_top',
        x: 11,
        y: 2,
        speaker: "Randy's Bed",
        action: 'heal_bed',
        dialogue: [
          {
            speaker: "Randy's Bed",
            text: 'You took a 45-RPM power nap. Woofer curled up by your feet in his earmuffs.',
          },
          {
            speaker: "Randy's Bed",
            text: 'Randy & Woofer are fully restored to max HP!',
          },
        ],
      },
      {
        id: 'apt_vinyl_wall',
        x: 2,
        y: 1,
        speaker: 'Record Wall',
        action: 'dialogue',
        dialogue: [
          {
            speaker: 'Record Wall',
            text: 'Framed sleeves of local Needle Creek bands. Every single one is an original pressing.',
          },
        ],
      },
      {
        id: 'apt_poster',
        x: 9,
        y: 1,
        speaker: 'Concert Poster',
        action: 'dialogue',
        dialogue: [
          {
            speaker: 'Concert Poster',
            text: '"QUEENS OF THE TONE AGE — LIVE AT NEEDLE CREEK BOWLING ALLEY. Earplugs Strongly Advised."',
          },
        ],
      },
    ],
    enemies: [],
    props: [],
  };
}

function buildRecordStoreMap(): ZoneMapData {
  const width = 18;
  const height = 12;
  const tiles = createGrid(width, height, 'checkered_floor');

  // Perimeter walls
  fillRect(tiles, 0, 0, width, 2, 'wall_shop');
  fillRect(tiles, 0, height - 1, width, 1, 'shop_window');
  fillRect(tiles, 0, 0, 1, height, 'wall_shop');
  fillRect(tiles, width - 1, 0, 1, height, 'wall_shop');
  tiles[height - 1][0] = 'wall_shop';
  tiles[height - 1][width - 1] = 'wall_shop';

  // Storefront front door at [8..9, 11]
  tiles[11][8] = 'door_mat';
  tiles[11][9] = 'door_mat';

  // North wall posters & vinyl display
  tiles[1][2] = 'poster_wall';
  tiles[1][3] = 'poster_wall';
  tiles[1][5] = 'vinyl_wall';
  tiles[1][6] = 'vinyl_wall';
  tiles[1][7] = 'vinyl_wall';
  tiles[1][10] = 'poster_wall';
  tiles[1][11] = 'poster_wall';

  // Front checkout counter (Gabe stands behind at [7, 3])
  fillRect(tiles, 4, 4, 6, 1, 'counter');
  tiles[2][4] = 'counter';
  tiles[3][4] = 'counter';
  tiles[2][9] = 'counter';
  tiles[3][9] = 'counter';

  // Turntable on the counter
  tiles[4][5] = 'turntable_table';

  // Wooden record bins on the right side
  tiles[6][12] = 'record_bin';
  tiles[6][13] = 'record_bin';
  tiles[6][14] = 'record_bin';
  tiles[8][12] = 'record_bin';
  tiles[8][13] = 'record_bin';
  tiles[8][14] = 'record_bin';

  // $2 Bargain Bin area [3..7, 7..9] (leaves generous room for pacified aliens in Milestone 4)
  tiles[8][4] = 'bargain_bin';
  tiles[8][5] = 'bargain_bin';

  // Stairs up to Randy's Apartment at [15, 2]
  tiles[2][15] = 'stairs_up';

  return {
    id: 'record_store',
    name: 'Needle Drop Records (1F)',
    subtitle: 'Independent Vinyl & Vintage Audio',
    width,
    height,
    bgmTrackId: 'hub_bgm',
    tiles,
    portals: [
      {
        id: 'store_to_apt',
        x: 15,
        y: 2,
        targetZone: 'apartment',
        targetX: 11,
        targetY: 8,
        targetFacing: 'left',
      },
      {
        id: 'store_to_street_left',
        x: 8,
        y: 11,
        targetZone: 'maple_street',
        targetX: 19,
        targetY: 4,
        targetFacing: 'down',
      },
      {
        id: 'store_to_street_right',
        x: 9,
        y: 11,
        targetZone: 'maple_street',
        targetX: 20,
        targetY: 4,
        targetFacing: 'down',
      },
    ],
    npcs: [
      {
        id: 'npc_gabe',
        name: 'Gabe',
        x: 7,
        y: 3,
        facing: 'down',
        spriteKey: 'npc_gabe',
        action: 'shop_clerk',
        dialogue: [
          {
            speaker: 'Gabe',
            text: "Morning, Randy. A bunch of silver space-nerds just parked a saucer in the cul-de-sac and shushed my morning espresso.",
          },
          {
            speaker: 'Gabe',
            text: 'Word on Maple Street is loud guitars rattle their antennas, while good vinyl melts their little monochrome hearts.',
          },
          {
            speaker: 'Gabe',
            text: "Grab your Thrift-Store Acoustic, keep Woofer close, and stop back if you need gear. (Shop menu opens in Milestone 2!)",
          },
        ],
      },
    ],
    interactables: [
      {
        id: 'store_bargain_bin_left',
        x: 4,
        y: 8,
        speaker: '$2 Bargain Bin',
        action: 'dialogue',
        dialogue: [
          {
            speaker: '$2 Bargain Bin',
            text: '"$2 BARGAIN BIN — Hidden gems, dusty synth classics, and mildly warped soul 45s."',
          },
          {
            speaker: '$2 Bargain Bin',
            text: 'Plenty of floor space here... almost like future alien music fans could hang out browsing.',
          },
        ],
      },
      {
        id: 'store_bargain_bin_right',
        x: 5,
        y: 8,
        speaker: '$2 Bargain Bin',
        action: 'dialogue',
        dialogue: [
          {
            speaker: '$2 Bargain Bin',
            text: '"$2 BARGAIN BIN — Hidden gems, dusty synth classics, and mildly warped soul 45s."',
          },
          {
            speaker: '$2 Bargain Bin',
            text: 'Plenty of floor space here... almost like future alien music fans could hang out browsing.',
          },
        ],
      },
      {
        id: 'store_bins_east',
        x: 13,
        y: 6,
        speaker: 'New Arrivals Bin',
        action: 'dialogue',
        dialogue: [
          {
            speaker: 'New Arrivals Bin',
            text: 'A fresh copy of Queens of the Tone Age — "No One Hears" sits right up front with a $25 sticker.',
          },
        ],
      },
    ],
    enemies: [],
    props: [],
  };
}

function buildMapleStreetMap(): ZoneMapData {
  const width = 40;
  const height = 30;
  const tiles = createGrid(width, height, 'grass');

  // Outer tree border
  fillRect(tiles, 0, 0, width, 1, 'tree');
  fillRect(tiles, 0, height - 1, width, 1, 'tree');
  fillRect(tiles, 0, 0, 1, height, 'tree');
  fillRect(tiles, width - 1, 0, 1, height, 'tree');

  // Extra cozy tree clusters in corners
  fillRect(tiles, 1, 1, 2, 3, 'tree');
  fillRect(tiles, 37, 1, 2, 3, 'tree');
  fillRect(tiles, 1, 26, 4, 3, 'tree');
  fillRect(tiles, 35, 26, 4, 3, 'tree');
  tiles[14][2] = 'tree';
  tiles[22][2] = 'tree';
  tiles[24][3] = 'tree';
  tiles[25][36] = 'tree';

  // Flower patches across lawns
  const flowerSpots: Array<[number, number]> = [
    [3, 5],
    [13, 4],
    [14, 5],
    [24, 4],
    [25, 5],
    [4, 15],
    [5, 20],
    [9, 22],
    [11, 24],
    [29, 22],
    [33, 23],
    [35, 19],
    [28, 13],
  ];
  for (const [fx, fy] of flowerSpots) {
    tiles[fy][fx] = 'grass_flower';
  }

  // --- NORTH SIDE BUILDINGS ---

  // 1. Pink Suburban House (Left, x=4..10, y=1..5)
  fillRect(tiles, 4, 1, 7, 2, 'house_roof_coral');
  fillRect(tiles, 4, 3, 7, 2, 'house_wall_pink');
  tiles[4][5] = 'house_window';
  tiles[4][9] = 'house_window';
  tiles[4][7] = 'house_door';
  // White picket fence around left yard (gap at x=7..8)
  fillRect(tiles, 3, 6, 4, 1, 'picket_fence');
  fillRect(tiles, 9, 6, 3, 1, 'picket_fence');
  tiles[6][12] = 'mailbox';

  // 2. Needle Drop Records Storefront (Center, x=17..22, y=1..3, door at [19..20, 3])
  fillRect(tiles, 17, 1, 6, 1, 'store_awning');
  fillRect(tiles, 17, 2, 6, 1, 'store_wall');
  tiles[2][19] = 'store_sign';
  tiles[2][20] = 'store_sign';
  tiles[3][17] = 'shop_window';
  tiles[3][18] = 'shop_window';
  tiles[3][19] = 'store_door';
  tiles[3][20] = 'store_door';
  tiles[3][21] = 'shop_window';
  tiles[3][22] = 'shop_window';
  // Storefront sidewalk apron
  fillRect(tiles, 17, 4, 6, 3, 'sidewalk');
  tiles[4][16] = 'street_sign';

  // 3. Blue Suburban House + Garage (Right, x=27..35, y=1..5)
  fillRect(tiles, 27, 1, 5, 2, 'house_roof_teal');
  fillRect(tiles, 27, 3, 5, 2, 'house_wall_blue');
  tiles[4][28] = 'house_window';
  tiles[4][29] = 'house_door';
  tiles[4][31] = 'house_window';
  // Attached Garage
  fillRect(tiles, 32, 2, 4, 1, 'house_roof_teal');
  fillRect(tiles, 32, 3, 4, 2, 'house_wall_blue');
  tiles[4][33] = 'garage_door';
  tiles[4][34] = 'garage_door';
  // Driveway & fence
  fillRect(tiles, 33, 5, 2, 2, 'sidewalk');
  fillRect(tiles, 26, 6, 3, 1, 'picket_fence');
  tiles[6][31] = 'mailbox';
  // Bushes by suburban garage (Hidden Vinyl Cache 2 spot: MF GROOVE)
  tiles[5][36] = 'bush';
  tiles[6][36] = 'bush';

  // --- MAIN ROAD & SIDEWALKS ---

  // North Sidewalk (y=7)
  fillRect(tiles, 2, 7, 36, 1, 'sidewalk');
  // Maple Street Horizontal Road (y=8..11)
  fillRect(tiles, 1, 8, 38, 4, 'road');
  for (let x = 3; x < 37; x += 3) {
    tiles[9][x] = 'road_line';
    tiles[9][x + 1] = 'road_line';
  }

  // South Sidewalk (y=12, split by cul-de-sac avenue x=18..21)
  fillRect(tiles, 2, 12, 16, 1, 'sidewalk');
  fillRect(tiles, 22, 12, 16, 1, 'sidewalk');

  // Street Sign at Maple Street intersection
  tiles[6][23] = 'street_sign';

  // --- CUL-DE-SAC AVENUE & ROUNDABOUT ---

  // Vertical avenue down to cul-de-sac
  fillRect(tiles, 18, 12, 4, 7, 'road');
  tiles[13][19] = 'road_line';
  tiles[15][19] = 'road_line';
  tiles[17][19] = 'road_line';
  // Sidewalks flanking the cul-de-sac approach
  fillRect(tiles, 17, 12, 1, 7, 'sidewalk');
  fillRect(tiles, 22, 12, 1, 7, 'sidewalk');

  // Rounded Cul-de-Sac plaza (x=14..25, y=19..26)
  fillRect(tiles, 14, 19, 12, 8, 'culdesac');
  fillRect(tiles, 15, 18, 10, 1, 'culdesac');
  fillRect(tiles, 15, 27, 10, 1, 'culdesac');
  // Trim cul-de-sac corners with sidewalk ring accents
  tiles[19][13] = 'sidewalk';
  tiles[20][13] = 'sidewalk';
  tiles[21][13] = 'sidewalk';
  tiles[22][13] = 'sidewalk';
  tiles[23][13] = 'sidewalk';
  tiles[24][13] = 'sidewalk';
  tiles[25][13] = 'sidewalk';
  tiles[19][26] = 'sidewalk';
  tiles[20][26] = 'sidewalk';
  tiles[21][26] = 'sidewalk';
  tiles[22][26] = 'sidewalk';
  tiles[23][26] = 'sidewalk';
  tiles[24][26] = 'sidewalk';
  tiles[25][26] = 'sidewalk';

  // --- WEST NEIGHBORHOOD PARK (Park Bench + Hidden Vinyl Cache 1) ---
  fillRect(tiles, 4, 13, 1, 1, 'street_sign');
  // Bushes behind park bench (Hidden Vinyl Cache 1: Boards of Kanada at [7, 16])
  tiles[16][6] = 'bush';
  tiles[16][7] = 'bush';
  tiles[16][8] = 'bush';
  // Park Bench at [7..8, 17]
  tiles[17][7] = 'park_bench';
  tiles[17][8] = 'park_bench';
  // Park walking path
  fillRect(tiles, 6, 18, 4, 1, 'sidewalk');

  // --- EAST SUBURBAN HOUSE (Yellow / Amber Roof, x=29..35, y=15..18) ---
  fillRect(tiles, 29, 15, 7, 2, 'house_roof_amber');
  fillRect(tiles, 29, 17, 7, 2, 'house_wall_yellow');
  tiles[18][30] = 'house_window';
  tiles[18][32] = 'house_door';
  tiles[18][34] = 'house_window';
  fillRect(tiles, 28, 20, 3, 1, 'picket_fence');
  fillRect(tiles, 34, 20, 3, 1, 'picket_fence');
  tiles[20][27] = 'mailbox';

  return {
    id: 'maple_street',
    name: 'Maple Street Block',
    subtitle: 'Needle Creek Suburbia',
    width,
    height,
    bgmTrackId: 'street_bgm',
    tiles,
    portals: [
      {
        id: 'street_to_store_left',
        x: 19,
        y: 3,
        targetZone: 'record_store',
        targetX: 8,
        targetY: 10,
        targetFacing: 'up',
      },
      {
        id: 'street_to_store_right',
        x: 20,
        y: 3,
        targetZone: 'record_store',
        targetX: 9,
        targetY: 10,
        targetFacing: 'up',
      },
    ],
    npcs: [
      {
        id: 'npc_pete',
        name: 'Mailman Pete',
        x: 14,
        y: 7,
        facing: 'down',
        spriteKey: 'npc_pete',
        action: 'dialogue',
        dialogue: [
          {
            speaker: 'Mailman Pete',
            text: "Hey Randy! One of those silver scout guys just issued me a formal citation for whistling on my route!",
          },
          {
            speaker: 'Mailman Pete',
            text: "Funny thing though — when Mrs. Henderson's porch radio played some smooth soul music, that little scout started tapping its boot.",
          },
          {
            speaker: 'Mailman Pete',
            text: 'If you have any classic soul vinyl in your crate, those silver spheres might completely lose their nerve!',
          },
        ],
      },
      {
        id: 'npc_henderson',
        name: 'Mrs. Henderson',
        x: 11,
        y: 14,
        facing: 'down',
        spriteKey: 'npc_henderson',
        action: 'dialogue',
        dialogue: [
          {
            speaker: 'Mrs. Henderson',
            text: "Oh, hello dear! Don't mind the flying saucer in the cul-de-sac — at least they parked parallel to the curb.",
          },
          {
            speaker: 'Mrs. Henderson',
            text: 'Your sweet pup Woofer kept staring at those bushes behind the park bench earlier. Maybe someone stashed a record out there!',
          },
        ],
      },
    ],
    interactables: [
      {
        id: 'sign_storefront',
        x: 16,
        y: 4,
        speaker: 'Needle Drop Sign',
        action: 'dialogue',
        dialogue: [
          {
            speaker: 'Needle Drop Sign',
            text: '"NEEDLE DROP RECORDS — Vinyl • Walkmans • Vintage Gear. Upstairs: Randy\'s Apartment."',
          },
        ],
      },
      {
        id: 'sign_maple_street',
        x: 23,
        y: 6,
        speaker: 'Maple Street Sign',
        action: 'dialogue',
        dialogue: [
          {
            speaker: 'Maple Street Sign',
            text: '"MAPLE ST — Cul-de-Sac Ahead. Please Observe Local Groove Ordinances."',
          },
        ],
      },
      {
        id: 'sign_pocket_park',
        x: 4,
        y: 13,
        speaker: 'Park Sign',
        action: 'dialogue',
        dialogue: [
          {
            speaker: 'Park Sign',
            text: '"NEEDLE CREEK POCKET PARK — Dogs in red earmuffs always welcome!"',
          },
        ],
      },
      {
        id: 'cache_boards_kanada',
        x: 7,
        y: 16,
        speaker: 'Park Bushes',
        action: 'hidden_cache',
        cacheVinylId: 'boards_kanada',
        dialogue: [
          {
            speaker: 'Park Bushes',
            text: 'Woofer perks up his earmuffs and sniffs the bushes behind the park bench! A turquoise vinyl sleeve glints inside.',
          },
          {
            speaker: 'Park Bushes',
            text: '(Woofer sniffing & hidden vinyl cache collection unlock in Milestone 4!)',
          },
        ],
      },
      {
        id: 'cache_mf_groove',
        x: 36,
        y: 6,
        speaker: 'Garage Bushes',
        action: 'hidden_cache',
        cacheVinylId: 'mf_groove',
        dialogue: [
          {
            speaker: 'Garage Bushes',
            text: 'Woofer lets out a curious bark by the suburban garage! A lime-green hip-hop pressing is wedged under the hedge.',
          },
          {
            speaker: 'Garage Bushes',
            text: '(Woofer sniffing & hidden vinyl cache collection unlock in Milestone 4!)',
          },
        ],
      },
    ],
    enemies: [
      {
        id: 'squad_scout',
        enemyId: 'scout',
        name: 'Suburban Scout',
        x: 26,
        y: 7,
        spriteKey: 'enemy_scout',
        patrolAxis: 'x',
        patrolRadius: 3,
        patrolSpeed: 1.35,
        encounterDialogue: [
          {
            speaker: 'Suburban Scout',
            text: '"Halt, citizen! Your footsteps exceed 38 decibels. Please desist immediately!"',
          },
          {
            speaker: 'System',
            text: 'Alien encounter: Suburban Scout! (Turn-Based Battle Engine arrives in Milestone 3!)',
          },
        ],
      },
      {
        id: 'squad_hoa',
        enemyId: 'hoa_drone',
        name: 'HOA Drone',
        x: 11,
        y: 19,
        spriteKey: 'enemy_hoa_drone',
        patrolAxis: 'y',
        patrolRadius: 2,
        patrolSpeed: 1.15,
        encounterDialogue: [
          {
            speaker: 'HOA Drone',
            text: '"BZZT. Unregistered canine footwear and unauthorized rhythm detected on municipal grass."',
          },
          {
            speaker: 'System',
            text: 'Alien encounter: HOA Drone! (Turn-Based Battle Engine arrives in Milestone 3!)',
          },
        ],
      },
      {
        id: 'squad_tripod',
        enemyId: 'tripod',
        name: 'Bass-Hater Tripod',
        x: 19,
        y: 15,
        spriteKey: 'enemy_tripod',
        patrolAxis: 'x',
        patrolRadius: 1,
        patrolSpeed: 1.0,
        encounterDialogue: [
          {
            speaker: 'Bass-Hater Tripod',
            text: '"WARNING: Sub-bass frequencies are strictly prohibited in Needle Creek Sector 4."',
          },
          {
            speaker: 'System',
            text: 'Alien encounter: Bass-Hater Tripod! (Turn-Based Battle Engine arrives in Milestone 3!)',
          },
        ],
      },
      {
        id: 'boss_inspector',
        enemyId: 'inspector_silence',
        name: 'Inspector Silence',
        x: 19,
        y: 20,
        spriteKey: 'enemy_inspector',
        isBoss: true,
        patrolAxis: 'none',
        encounterDialogue: [
          {
            speaker: 'Inspector Silence',
            text: '"Ah, the proprietor of the upstairs turntable. I am Inspector Silence of The Monotones."',
          },
          {
            speaker: 'Inspector Silence',
            text: '"By Galactic Bylaw 99-B, Maple Street is hereby declared a strictly melody-free zone."',
          },
          {
            speaker: 'System',
            text: 'Mini-Boss encounter: Inspector Silence! (Battle Engine arrives in Milestone 3, Boss Climax in Milestone 5!)',
          },
        ],
      },
    ],
    props: [
      {
        id: 'prop_ufo',
        x: 18,
        y: 22,
        widthTiles: 4,
        heightTiles: 3,
        spriteKey: 'prop_ufo',
        solid: true,
      },
    ],
  };
}

export const ZONE_MAPS: Record<ZoneId, ZoneMapData> = {
  apartment: buildApartmentMap(),
  record_store: buildRecordStoreMap(),
  maple_street: buildMapleStreetMap(),
};

export function isTileSolid(tile: TileType): boolean {
  return SOLID_TILES.has(tile);
}
