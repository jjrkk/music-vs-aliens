import { useCallback, useEffect } from 'react';
import * as Tone from 'tone';
import { DialogBox } from './components/DialogBox';
import { OverworldCanvas } from './components/OverworldCanvas';
import { TopHud } from './components/TopHud';
import { useGameStore } from './state/gameStore';

export function App() {
  const setAudioUnlocked = useGameStore((s) => s.setAudioUnlocked);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const isMuted = useGameStore((s) => s.isMuted);

  const unlockAudio = useCallback(() => {
    if (useGameStore.getState().audioUnlocked) return;
    void Tone.start()
      .then(() => {
        setAudioUnlocked(true);
      })
      .catch(() => {
        // Browser may require another user gesture
      });
  }, [setAudioUnlocked]);

  const handleToggleMute = useCallback(() => {
    unlockAudio();
    toggleMute();
  }, [toggleMute, unlockAudio]);

  // Keep Tone master destination synchronized with mute flag
  useEffect(() => {
    Tone.getDestination().mute = isMuted;
  }, [isMuted]);

  // Global first-gesture audio unlock & M mute shortcut
  useEffect(() => {
    const onFirstGesture = () => {
      unlockAudio();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      unlockAudio();
      if (e.code === 'KeyM' && !e.repeat) {
        e.preventDefault();
        toggleMute();
      }
    };

    window.addEventListener('pointerdown', onFirstGesture, { passive: true });
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [toggleMute, unlockAudio]);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#151221] select-none">
      <TopHud onToggleMute={handleToggleMute} />

      <main className="flex min-h-0 flex-1 items-center justify-center p-2 sm:p-4">
        <div
          className="relative aspect-video max-h-full w-full max-w-[1200px] overflow-hidden rounded-sm border-4 border-[#2f2947] bg-[#151221] shadow-[0_14px_40px_rgba(0,0,0,0.65)]"
          style={{ maxWidth: 'min(100%, calc((100vh - 88px) * 16 / 9))' }}
        >
          <OverworldCanvas />
          <DialogBox />
        </div>
      </main>

      <footer className="flex items-center justify-center gap-3 border-t border-[#fef9ef]/10 bg-[#1a1728] px-3 py-1 font-ui text-sm text-slate-400 xl:hidden">
        <span>WASD / Arrows: Move</span>
        <span>•</span>
        <span>Z / Enter / Space: Talk</span>
        <span>•</span>
        <span>Esc / X: Back</span>
        <span>•</span>
        <span>M: Mute</span>
      </footer>
    </div>
  );
}

export default App;
