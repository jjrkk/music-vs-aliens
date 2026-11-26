import { useCallback, useEffect } from 'react';
import { soundEngine } from './audio/soundEngine';
import type { TrackId } from './audio/tracks';
import { BattleHUD } from './components/BattleHUD';
import { ControlsModal } from './components/ControlsModal';
import { CrateModal } from './components/CrateModal';
import { DialogBox } from './components/DialogBox';
import { GearModal } from './components/GearModal';
import { OverworldCanvas } from './components/OverworldCanvas';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { TouchControls } from './components/TouchControls';
import { VictoryScreen } from './components/VictoryScreen';
import { VinylFoundPopup } from './components/VinylFoundPopup';
import { ZONE_MAPS } from './data/maps';
import { VINYL_BY_ID } from './data/vinyls';
import { useBattleStore } from './state/battleStore';
import { useGameStore } from './state/gameStore';

export function App() {
  const screen = useGameStore((s) => s.screen);
  const bossOutcome = useGameStore((s) => s.stats.bossOutcome);
  const currentZone = useGameStore((s) => s.currentZone);
  const spinningVinylId = useGameStore((s) => s.spinningVinylId);
  const readyBattleTrigger = useGameStore((s) => s.readyBattleTrigger);
  const audioUnlocked = useGameStore((s) => s.audioUnlocked);
  const isMuted = useGameStore((s) => s.isMuted);
  const setAudioUnlocked = useGameStore((s) => s.setAudioUnlocked);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const openModal = useGameStore((s) => s.openModal);
  const closeModal = useGameStore((s) => s.closeModal);
  const consumeReadyBattleTrigger = useGameStore((s) => s.consumeReadyBattleTrigger);

  const battleActive = useBattleStore((s) => s.active);
  const battleIsBoss = useBattleStore((s) => s.isBossBattle);

  const unlockAudio = useCallback(() => {
    if (soundEngine.isUnlocked()) return;
    void soundEngine.unlock().then((ok) => {
      if (ok) setAudioUnlocked(true);
    });
  }, [setAudioUnlocked]);

  const handleToggleMute = useCallback(() => {
    unlockAudio();
    toggleMute();
  }, [toggleMute, unlockAudio]);

  const handleOpenGear = useCallback(() => {
    unlockAudio();
    const state = useGameStore.getState();
    if (state.screen !== 'playing' || useBattleStore.getState().active) return;
    if (state.activeDialogue || state.foundVinylPopup) return;
    if (state.activeModal === 'gear') {
      soundEngine.playSfx('menuCancel');
      closeModal();
    } else if (state.activeModal === 'none') {
      soundEngine.playSfx('menuConfirm');
      openModal('gear');
    }
  }, [closeModal, openModal, unlockAudio]);

  const handleToggleControls = useCallback(() => {
    unlockAudio();
    const state = useGameStore.getState();
    if (state.screen === 'demo_victory') return;
    if (state.activeModal === 'controls') {
      soundEngine.playSfx('menuCancel');
      closeModal();
    } else if (state.activeModal === 'none') {
      soundEngine.playSfx('menuConfirm');
      openModal('controls');
    }
  }, [closeModal, openModal, unlockAudio]);

  // Launch battle queued right after boss confrontation dialogue finishes
  useEffect(() => {
    if (!readyBattleTrigger) return;
    const trigger = consumeReadyBattleTrigger();
    if (trigger) {
      useBattleStore.getState().startBattle(trigger.squadId, trigger.enemyIds);
    }
  }, [consumeReadyBattleTrigger, readyBattleTrigger]);

  // Synchronize mute state with Tone.js master bus without interrupting Transport
  useEffect(() => {
    soundEngine.setMuted(isMuted);
  }, [isMuted]);

  // Synchronize BGM across Title, Demo Victory, Battle, Boss, Street, Store & Apartment Turntable
  useEffect(() => {
    if (screen === 'title') {
      return;
    }

    if (screen === 'demo_victory') {
      soundEngine.playTrack(bossOutcome === 'vibed' ? 'vinyl_sal_green' : 'street_bgm');
      return;
    }

    if (battleActive) {
      soundEngine.playTrack(battleIsBoss ? 'boss_bgm' : 'battle_bgm');
      return;
    }

    const apartmentVinyl =
      currentZone === 'apartment' && spinningVinylId ? VINYL_BY_ID[spinningVinylId] : null;
    const targetTrackId = (
      apartmentVinyl ? apartmentVinyl.trackId : ZONE_MAPS[currentZone].bgmTrackId
    ) as TrackId;

    soundEngine.playTrack(targetTrackId);
  }, [audioUnlocked, battleActive, battleIsBoss, bossOutcome, currentZone, screen, spinningVinylId]);

  // Clean up audio loops on unmount
  useEffect(() => {
    return () => {
      soundEngine.stopAll();
    };
  }, []);

  // Global first-gesture audio unlock, M mute, Tab/I gear, and H/? controls legend
  useEffect(() => {
    const onFirstGesture = () => {
      unlockAudio();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      unlockAudio();

      if (e.code === 'KeyM' && !e.repeat) {
        e.preventDefault();
        toggleMute();
        return;
      }

      if ((e.code === 'KeyH' || e.key === '?') && !e.repeat) {
        const state = useGameStore.getState();
        if (state.screen === 'demo_victory') return;
        if (state.activeModal === 'none') {
          e.preventDefault();
          soundEngine.playSfx('menuConfirm');
          openModal('controls');
        }
        return;
      }

      if ((e.code === 'Tab' || e.code === 'KeyI') && !e.repeat) {
        if (useBattleStore.getState().active) return;
        const state = useGameStore.getState();
        if (state.screen !== 'playing') return;
        if (state.activeDialogue || state.foundVinylPopup) return;
        if (state.activeModal === 'none') {
          e.preventDefault();
          soundEngine.playSfx('menuConfirm');
          openModal('gear');
        }
      }
    };

    window.addEventListener('pointerdown', onFirstGesture, { passive: true });
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [openModal, toggleMute, unlockAudio]);

  return (
    <div className="flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#151221] select-none">
      <TopHud
        onToggleMute={handleToggleMute}
        onOpenGear={handleOpenGear}
        onToggleControls={handleToggleControls}
      />

      <main className="flex min-h-0 flex-1 items-center justify-center p-1.5 sm:p-4">
        <div
          className="relative aspect-video max-h-full w-full max-w-[1200px] overflow-hidden rounded-sm border-4 border-[#2f2947] bg-[#151221] shadow-[0_14px_40px_rgba(0,0,0,0.65)]"
          style={{ maxWidth: 'min(100%, calc((100dvh - 88px) * 16 / 9))' }}
        >
          <OverworldCanvas />
          <DialogBox />
          <CrateModal />
          <GearModal />
          <VinylFoundPopup />
          <BattleHUD />
          <TitleScreen />
          <VictoryScreen />
          <ControlsModal />
        </div>
      </main>

      <TouchControls
        onOpenGear={handleOpenGear}
        onToggleControls={handleToggleControls}
      />

      <footer className="hidden items-center justify-center gap-3 border-t border-[#fef9ef]/10 bg-[#1a1728] px-3 py-1 font-ui text-sm text-slate-400 md:flex 2xl:hidden">
        <span>WASD / Arrows: Move</span>
        <span>•</span>
        <span>Z / Enter: Talk</span>
        <span>•</span>
        <span>Tab / I: Gear</span>
        <span>•</span>
        <span>H / ?: Help</span>
        <span>•</span>
        <span>M: Mute</span>
      </footer>
    </div>
  );
}

export default App;
