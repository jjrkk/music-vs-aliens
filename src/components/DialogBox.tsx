import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { useGameStore } from '../state/gameStore';

const CHARS_PER_SEC = 42;
const OPEN_GUARD_MS = 90;

export function DialogBox() {
  const activeDialogue = useGameStore((s) => s.activeDialogue);
  const dialogueIndex = useGameStore((s) => s.dialogueIndex);
  const advanceDialogue = useGameStore((s) => s.advanceDialogue);
  const closeDialogue = useGameStore((s) => s.closeDialogue);

  const [visibleChars, setVisibleChars] = useState(0);
  const openedAtRef = useRef<number>(0);

  const currentPage = activeDialogue ? activeDialogue[dialogueIndex] : null;
  const fullText = currentPage?.text ?? '';
  const isComplete = visibleChars >= fullText.length;

  useEffect(() => {
    if (activeDialogue) {
      openedAtRef.current = performance.now();
    }
  }, [activeDialogue]);

  useEffect(() => {
    if (!currentPage) {
      setVisibleChars(0);
      return;
    }

    setVisibleChars(0);
    const intervalMs = Math.max(12, Math.floor(1000 / CHARS_PER_SEC));
    const timer = window.setInterval(() => {
      setVisibleChars((prev) => {
        if (prev >= currentPage.text.length) {
          window.clearInterval(timer);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [currentPage]);

  const handleAdvance = useCallback(() => {
    if (!currentPage) return;
    if (visibleChars < currentPage.text.length) {
      setVisibleChars(currentPage.text.length);
    } else {
      soundEngine.playSfx('menuConfirm');
      advanceDialogue();
    }
  }, [advanceDialogue, currentPage, visibleChars]);

  useEffect(() => {
    if (!activeDialogue) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (useGameStore.getState().activeModal !== 'none') return;
      if (performance.now() - openedAtRef.current < OPEN_GUARD_MS) return;

      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyZ') {
        e.preventDefault();
        handleAdvance();
      } else if (e.code === 'Escape' || e.code === 'KeyX') {
        e.preventDefault();
        if (!isComplete) {
          setVisibleChars(fullText.length);
        } else {
          soundEngine.playSfx('menuCancel');
          closeDialogue();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeDialogue, closeDialogue, fullText.length, handleAdvance, isComplete]);

  if (!activeDialogue || !currentPage) {
    return null;
  }

  const pageNumber = dialogueIndex + 1;
  const totalPages = activeDialogue.length;

  return (
    <div
      className="pointer-events-auto absolute inset-x-3 bottom-3 z-20 sm:inset-x-6 sm:bottom-4"
      role="dialog"
      aria-live="polite"
    >
      <button
        type="button"
        onClick={handleAdvance}
        className="rpg-window relative block w-full rounded-sm px-4 pb-3.5 pt-4 text-left focus:outline-none focus:ring-2 focus:ring-amber-400"
      >
        {currentPage.speaker && (
          <div className="absolute -top-3.5 left-3 border-2 border-[#fef9ef] bg-amber-500 px-2.5 py-0.5 font-retro text-[10px] uppercase tracking-wider text-[#1e1b2e] shadow-[0_2px_0_#1e1b2e]">
            {currentPage.speaker}
          </div>
        )}

        <p className="min-h-[3.25rem] font-ui text-xl leading-snug tracking-wide text-[#fef9ef] sm:text-2xl">
          {fullText.slice(0, visibleChars)}
        </p>

        <div className="mt-1.5 flex items-center justify-between font-retro text-[9px] text-amber-200/80">
          <span>
            {pageNumber}/{totalPages}
          </span>
          <span className="flex items-center gap-1.5">
            <span>{isComplete ? (pageNumber < totalPages ? 'NEXT' : 'CLOSE') : 'SKIP'}</span>
            <span className="animate-caret inline-block text-amber-400">
              {isComplete ? '▼' : '▸'}
            </span>
          </span>
        </div>
      </button>
    </div>
  );
}
