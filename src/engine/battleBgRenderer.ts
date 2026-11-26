export const BATTLE_LOGICAL_WIDTH = 480;
export const BATTLE_LOGICAL_HEIGHT = 270;

export const DEFAULT_BATTLE_PALETTE: [string, string, string] = [
  '#6366f1', // electric indigo
  '#1e1b4b', // deep retro navy
  '#ec4899', // vibrant synth magenta
];

export const BOSS_BATTLE_PALETTE: [string, string, string] = [
  '#9333ea', // authoritarian violet
  '#1c102e', // dark cosmic void
  '#f59e0b', // inspector amber gold
];

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: string): Rgb {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return {
    r: Math.round(lerp(a.r, b.r, t)),
    g: Math.round(lerp(a.g, b.g, t)),
    b: Math.round(lerp(a.b, b.b, t)),
  };
}

function rgbString(c: Rgb): string {
  return `rgb(${c.r}, ${c.g}, ${c.b})`;
}

/**
 * Animated EarthBound-inspired psychedelic sine-wave canvas backdrop.
 * Renders crisp retro 2px scanline bands with layered wave distortions
 * and exposes `setPalette([c1, c2, c3])` for smooth Vinyl Summon shifts.
 */
export class BattleBgRenderer {
  private ctx: CanvasRenderingContext2D;
  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;

  private currentPalette: [Rgb, Rgb, Rgb];
  private targetPalette: [Rgb, Rgb, Rgb];

  constructor(canvas: HTMLCanvasElement, initialPalette = DEFAULT_BATTLE_PALETTE) {
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D context for BattleBgRenderer');
    }
    this.ctx = context;
    this.ctx.imageSmoothingEnabled = false;

    const rgb = [
      hexToRgb(initialPalette[0]),
      hexToRgb(initialPalette[1]),
      hexToRgb(initialPalette[2]),
    ] as [Rgb, Rgb, Rgb];

    this.currentPalette = [
      { ...rgb[0] },
      { ...rgb[1] },
      { ...rgb[2] },
    ];
    this.targetPalette = [
      { ...rgb[0] },
      { ...rgb[1] },
      { ...rgb[2] },
    ];
  }

  public setPalette(palette: [string, string, string]): void {
    this.targetPalette = [
      hexToRgb(palette[0]),
      hexToRgb(palette[1]),
      hexToRgb(palette[2]),
    ];
  }

  public start(): void {
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.elapsed += dt;
      this.updatePalette(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private updatePalette(dt: number): void {
    const blend = Math.min(1, dt * 3.5);
    for (let i = 0; i < 3; i++) {
      this.currentPalette[i] = {
        r: lerp(this.currentPalette[i].r, this.targetPalette[i].r, blend),
        g: lerp(this.currentPalette[i].g, this.targetPalette[i].g, blend),
        b: lerp(this.currentPalette[i].b, this.targetPalette[i].b, blend),
      };
    }
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    const [c1, c2, c3] = this.currentPalette;
    const t = this.elapsed;

    // Precompute 6-step retro quantized color ramp for crisp 16-bit banding
    const ramp: string[] = [
      rgbString(c2),
      rgbString(mixRgb(c2, c1, 0.35)),
      rgbString(mixRgb(c2, c1, 0.72)),
      rgbString(c1),
      rgbString(mixRgb(c1, c3, 0.5)),
      rgbString(c3),
    ];

    // Layer 1: Horizontal scanline sine-wave color bands (2px strips)
    const stripH = 2;
    for (let y = 0; y < BATTLE_LOGICAL_HEIGHT; y += stripH) {
      const waveA = Math.sin(y * 0.045 + t * 1.9);
      const waveB = Math.cos(y * 0.022 - t * 1.15);
      const val = (waveA * 0.6 + waveB * 0.4 + 1) * 0.5;
      const idx = Math.min(ramp.length - 1, Math.floor(val * ramp.length));
      ctx.fillStyle = ramp[idx];
      ctx.fillRect(0, y, BATTLE_LOGICAL_WIDTH, stripH);
    }

    // Layer 2: EarthBound-style scrolling oscillating ribbon blocks (pixelated)
    const blockH = 6;
    const blockW = 24;
    for (let y = 0; y < BATTLE_LOGICAL_HEIGHT; y += blockH) {
      const shiftX = Math.round(Math.sin(y * 0.055 + t * 2.4) * 28 + Math.cos(t * 0.9) * 14);
      const rowPhase = Math.floor(y / blockH);
      for (let x = -blockW * 2; x < BATTLE_LOGICAL_WIDTH + blockW * 2; x += blockW * 2) {
        const dx = x + shiftX + (rowPhase % 2 === 0 ? 0 : blockW);
        const pulse = Math.sin((x + y) * 0.02 + t * 2.1);
        ctx.fillStyle = pulse > 0 ? 'rgba(255, 255, 255, 0.08)' : 'rgba(18, 12, 34, 0.16)';
        ctx.fillRect(dx, y, blockW, blockH - 1);
      }
    }

    // Layer 3: Subtle wavy oscilloscope ribbons across upper-middle stage
    for (let ribbon = 0; ribbon < 3; ribbon++) {
      const baseY = 56 + ribbon * 46;
      ctx.fillStyle = ribbon === 1 ? 'rgba(254, 249, 239, 0.16)' : 'rgba(254, 249, 239, 0.09)';
      for (let x = 0; x < BATTLE_LOGICAL_WIDTH; x += 4) {
        const wy =
          baseY +
          Math.round(
            Math.sin(x * 0.028 + t * (2.2 + ribbon * 0.5) + ribbon * 1.7) * (10 + ribbon * 3),
          );
        ctx.fillRect(x, wy, 4, 2);
      }
    }

    // Layer 4: Subtle CRT scanline contrast & dark vignette at top/bottom for HUD clarity
    ctx.fillStyle = 'rgba(16, 12, 28, 0.18)';
    for (let y = 0; y < BATTLE_LOGICAL_HEIGHT; y += 4) {
      ctx.fillRect(0, y, BATTLE_LOGICAL_WIDTH, 1);
    }

    ctx.fillStyle = 'rgba(16, 12, 28, 0.34)';
    ctx.fillRect(0, 0, BATTLE_LOGICAL_WIDTH, 34);
    ctx.fillRect(0, BATTLE_LOGICAL_HEIGHT - 84, BATTLE_LOGICAL_WIDTH, 84);
  }
}
