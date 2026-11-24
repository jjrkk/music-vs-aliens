import type { VinylRecord } from './types';

export const VINYL_RECORDS: VinylRecord[] = [
  {
    id: 'sal_green',
    artist: 'Sal Green',
    title: "Let's Stay Together-ish",
    genre: 'soul',
    vibeCost: 40,
    damage: 0,
    groove: 42,
    target: 'all',
    inflictsStatus: 'swaying',
    palette: ['#f59e0b', '#7c2d12', '#fde68a'],
    trackId: 'vinyl_sal_green',
    flavorText:
      'Velvet organ swells and a pocket so deep even alien parking inspectors have to nod along.',
    sellPrice: 12,
  },
  {
    id: 'franc_ocean',
    artist: 'Franc Ocean',
    title: 'Channel Tangerine',
    genre: 'rnb',
    vibeCost: 50,
    damage: 0,
    groove: 60,
    target: 'single',
    healParty: 25,
    palette: ['#fb923c', '#ea580c', '#ffedd5'],
    trackId: 'vinyl_franc_ocean',
    flavorText:
      'Sun-drenched electric piano chords that soothe bruised eardrums and melt galactic bureaucracy.',
    sellPrice: 15,
  },
  {
    id: 'boards_kanada',
    artist: 'Boards of Kanada',
    title: 'Roy G. Vib',
    genre: 'ambient',
    vibeCost: 45,
    damage: 0,
    groove: 48,
    target: 'all',
    inflictsStatus: 'atk_down',
    palette: ['#14b8a6', '#1e3a5f', '#d9f99d'],
    trackId: 'vinyl_boards_kanada',
    flavorText:
      'Warped cassette-tape nostalgia that makes hostile drones fondly remember 1970s science filmstrips.',
    sellPrice: 15,
  },
  {
    id: 'queens_tone',
    artist: 'Queens of the Tone Age',
    title: 'No One Hears',
    genre: 'rock',
    vibeCost: 55,
    damage: 46,
    groove: 10,
    target: 'all',
    shattersShield: true,
    palette: ['#dc2626', '#450a0a', '#fca5a5'],
    trackId: 'vinyl_queens_tone',
    flavorText:
      'Desert-fuzz riffs cranked past HOA limits. Guaranteed to shatter alien Noise Shields on contact.',
    sellPrice: 14,
  },
  {
    id: 'mf_groove',
    artist: 'MF GROOVE',
    title: 'All Caps Lock',
    genre: 'hiphop',
    vibeCost: 45,
    damage: 30,
    groove: 38,
    target: 'single',
    inflictsStatus: 'confused',
    palette: ['#22c55e', '#14532d', '#a3e635'],
    trackId: 'vinyl_mf_groove',
    flavorText:
      'Choppy jazzy synth stabs and off-kilter boom-bap loops that short-circuit alien rhythm processors.',
    sellPrice: 16,
  },
];

export const VINYL_BY_ID: Record<string, VinylRecord> = Object.fromEntries(
  VINYL_RECORDS.map((record) => [record.id, record]),
);
