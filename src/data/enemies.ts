import type { EnemyDefinition } from './types';

export const ENEMY_DEFINITIONS: EnemyDefinition[] = [
  {
    id: 'scout',
    name: 'Suburban Scout',
    maxHp: 55,
    maxGroove: 80,
    atk: 12,
    def: 4,
    speed: 9,
    favoriteGenre: 'soul',
    rewardBucks: 18,
    pacifiedDialogue:
      'I used to enforce quiet hours on Maple Street. Now I only collect 180-gram Japanese pressings.',
    flavorHint: 'Its chrome antenna quietly taps along whenever smooth soul chords drift by.',
    spriteKey: 'enemy_scout',
    moves: [
      {
        name: 'Polite Shushing',
        damage: 8,
        vibeDrain: 10,
        message: 'Suburban Scout raises a gloved finger and lets out a piercing "Shhhh!"',
      },
      {
        name: 'Laser Tap',
        damage: 12,
        message: 'Suburban Scout zaps a tidy warning beam at your sneakers!',
      },
    ],
  },
  {
    id: 'hoa_drone',
    name: 'HOA Drone',
    maxHp: 75,
    maxGroove: 90,
    atk: 14,
    def: 6,
    speed: 8,
    favoriteGenre: 'ambient',
    rewardBucks: 22,
    pacifiedDialogue:
      'Your lawn grass is 2mm over spec, yet these warm analog synthesizer pads make me forgive everything.',
    flavorHint: 'Hums at a dreamy tape-loop pitch. Hates loud rock, adores hazy ambient synths.',
    spriteKey: 'enemy_hoa_drone',
    moves: [
      {
        name: 'Noise Ordinance',
        damage: 0,
        grantsNoiseShield: true,
        message: 'HOA Drone deploys a translucent Noise Shield citing Section 4B!',
      },
      {
        name: 'Citation Beam',
        damage: 15,
        message: 'HOA Drone prints a glowing laser ticket directly onto your shirt!',
      },
    ],
  },
  {
    id: 'tripod',
    name: 'Bass-Hater Tripod',
    maxHp: 95,
    maxGroove: 95,
    atk: 17,
    def: 7,
    speed: 11,
    favoriteGenre: 'rock',
    rewardBucks: 28,
    pacifiedDialogue:
      'All three of my legs now stomp in 4/4 time. Do you carry anything with extra fuzz pedal?',
    flavorHint: 'Claims to hate heavy bass, yet its tripod knees secretly bounce to fuzzy rock riffs.',
    spriteKey: 'enemy_tripod',
    moves: [
      {
        name: 'Feedback Screech',
        damage: 12,
        inflictsToneDeaf: true,
        message: 'Bass-Hater Tripod emits an awful microphone feedback shriek!',
      },
      {
        name: 'Stomp',
        damage: 18,
        message: 'Bass-Hater Tripod drops a metallic foot with shocking force!',
      },
    ],
  },
  {
    id: 'inspector_silence',
    name: 'Inspector Silence',
    isBoss: true,
    maxHp: 180,
    maxGroove: 120,
    atk: 20,
    def: 8,
    speed: 12,
    favoriteGenre: 'ambient',
    rewardBucks: 100,
    pacifiedDialogue:
      'Between us, Randy... I hosted a 2 AM college radio show on Zeta Reticuli. Got any rare soul cuts?',
    flavorHint:
      'Hides behind Noise Shields and strict bylaws. Try Ambient or Rock first—then smooth R&B/Soul once his facade cracks.',
    spriteKey: 'enemy_inspector',
    moves: [
      {
        name: 'Strict Bylaw',
        damage: 0,
        grantsNoiseShield: true,
        message: 'Inspector Silence stamps a crimson form and raises a reinforced Noise Shield!',
      },
      {
        name: 'Cease & Desist',
        damage: 22,
        message: 'Inspector Silence fires a devastating Cease & Desist wave!',
      },
      {
        name: 'Feedback Screech',
        damage: 15,
        inflictsToneDeaf: true,
        message: 'Inspector Silence blows a supersonic decibel whistle!',
      },
    ],
  },
];

export const ENEMY_BY_ID: Record<string, EnemyDefinition> = Object.fromEntries(
  ENEMY_DEFINITIONS.map((enemy) => [enemy.id, enemy]),
);
