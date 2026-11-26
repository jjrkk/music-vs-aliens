export interface BargainBinSpot {
  enemyId: string;
  x: number;
  y: number;
}

/**
 * Coordinates inside Needle Drop Records' Bargain Bin zone ([3..7, 7..9])
 * where pacified alien species appear and browse records after a Vibe Victory.
 */
export const BARGAIN_BIN_SPOTS: BargainBinSpot[] = [
  { enemyId: 'scout', x: 3, y: 7 },
  { enemyId: 'hoa_drone', x: 6, y: 7 },
  { enemyId: 'tripod', x: 3, y: 9 },
  { enemyId: 'inspector_silence', x: 6, y: 9 },
];
