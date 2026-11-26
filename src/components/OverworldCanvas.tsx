import { useEffect, useRef } from 'react';
import type { Direction } from '../data/types';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH, OverworldController } from '../engine/overworldLoop';
import { useBattleStore } from '../state/battleStore';
import { useGameStore } from '../state/gameStore';

const KEY_TO_DIRECTION: Record<string, Direction> = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};

const CONFIRM_CODES = new Set(['Enter', 'Space', 'KeyZ']);

export function OverworldCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<OverworldController | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const controller = new OverworldController(canvas);
    controllerRef.current = controller;
    controller.start();

    const handleKeyDown = (e: KeyboardEvent) => {
      const state = useGameStore.getState();
      if (
        state.screen !== 'playing' ||
        state.activeDialogue ||
        state.activeModal !== 'none' ||
        state.foundVinylPopup !== null ||
        useBattleStore.getState().active
      ) {
        return;
      }

      const dir = KEY_TO_DIRECTION[e.code];
      if (dir) {
        e.preventDefault();
        controller.setDirectionHeld(dir, true);
        return;
      }

      if (CONFIRM_CODES.has(e.code) && !e.repeat) {
        const interacted = controller.tryInteract();
        if (interacted) {
          e.preventDefault();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const dir = KEY_TO_DIRECTION[e.code];
      if (dir) {
        controller.setDirectionHeld(dir, false);
      }
    };

    const handleBlur = () => {
      controller.clearHeldDirections();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      controller.stop();
      controllerRef.current = null;
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={LOGICAL_WIDTH}
      height={LOGICAL_HEIGHT}
      className="pixel-canvas block h-full w-full"
      aria-label="Music vs. Aliens overworld viewport"
    />
  );
}
