import React, { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, Flag } from 'lucide-react';
import Swal from 'sweetalert2';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { sketchPopupClass } from './SketchPopup';
import { useGameContext } from '../../context/GameContext';
import ThemeToggle from './ThemeToggle';
import SoundToggle from './SoundToggle';
import { PlayerAvatar } from './AvatarSelector';

const GameLayout = ({ players = [], children, onRematch }) => {
  const navigate = useNavigate();
  const { socket, roomId, clearRoomId, gamePrefix, reconnectionState, toggleMute } = useGameContext();
  const [copiedLabel, setCopiedLabel] = useState('');
  const [showForceLeave, setShowForceLeave] = useState(false);

  const performLeave = useCallback(() => {
    if (gamePrefix && roomId) {
      socket?.emit(`${gamePrefix}_leaveRoom`, roomId);
    }
    clearRoomId(roomId);
    navigate('/');
  }, [gamePrefix, roomId, socket, clearRoomId, navigate]);

  const handleLeave = useCallback(async () => {
    const result = await Swal.fire({
      title: 'Leave Game?',
      text: 'Your progress will be lost.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Leave',
      cancelButtonText: 'Stay',
      customClass: { popup: sketchPopupClass },
    });
    if (!result.isConfirmed) return;
    performLeave();
  }, [performLeave]);

  const handleReportPlayer = useCallback(async () => {
    const result = await Swal.fire({
      title: 'Report Player',
      input: 'select',
      inputOptions: {
        inappropriate_name: 'Inappropriate player name',
        afk_stalling: 'AFK / intentionally stalling',
        unsportsmanlike: 'Unsportsmanlike behavior',
      },
      inputPlaceholder: 'Select a reason',
      showCancelButton: true,
      confirmButtonText: 'Submit Report',
      cancelButtonText: 'Cancel',
      customClass: { popup: sketchPopupClass },
    });
    if (!result.isConfirmed || !result.value) return;
    socket?.emit('report_player', {
      roomId,
      gamePrefix,
      reason: result.value,
    });
    toast.success('Report submitted. Thank you for keeping PaperParty friendly!');
  }, [socket, roomId, gamePrefix]);

  useEffect(() => {
    if (!roomId) {
      setShowForceLeave(false);
      return;
    }
    let timer = setTimeout(() => setShowForceLeave(true), 30000);
    const resetTimer = () => {
      setShowForceLeave(false);
      clearTimeout(timer);
      timer = setTimeout(() => setShowForceLeave(true), 30000);
    };
    window.addEventListener('pointerdown', resetTimer);
    window.addEventListener('keydown', resetTimer);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pointerdown', resetTimer);
      window.removeEventListener('keydown', resetTimer);
    };
  }, [roomId]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (document.querySelector('.swal2-container')) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      if (e.key === 'Escape' || e.key === 'l' || e.key === 'L') {
        handleLeave();
      } else if (e.key === 'm' || e.key === 'M') {
        toggleMute?.();
      } else if (e.key === 'r' || e.key === 'R') {
        onRematch?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleLeave, toggleMute, onRematch]);

  const handleCopyRoomId = async () => {
    try {
      await navigator.clipboard.writeText(roomId);
      setCopiedLabel('Copied!');
      toast.success('Room code copied!');
      setTimeout(() => setCopiedLabel(''), 1500);
    } catch (error) {
      setCopiedLabel('Copy failed');
      setTimeout(() => setCopiedLabel(''), 1500);
      console.warn('GameLayout: copy room id failed', error);
    }
  };

  return (
    <div className="min-h-screen bg-paper flex flex-col overflow-x-hidden">
      <a
        href="#main-game-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 sketch-button bg-paper text-ink px-3 py-1.5 text-sm"
      >
        Skip to game
      </a>
      {/* Info Zone — respects top safe area via p-4, border-b separation */}
      <nav className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 sm:py-3 border-b border-ink/10">
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={handleLeave}
            aria-label="Back to lobby"
            className="sketch-button text-red-600 hover:bg-red-50"
          >
            <ArrowLeft size={20} />
          </button>
          <ThemeToggle />
          <SoundToggle />
          <button
            onClick={handleReportPlayer}
            aria-label="Report player"
            title="Report player"
            className="sketch-button p-2 rounded-full min-w-[44px] min-h-[44px] text-ink/70 hover:text-red-600"
          >
            <Flag size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-1">
          <button
            onClick={handleCopyRoomId}
            aria-label="Copy room code"
            className="font-sketch text-sm px-3 py-1.5 sketch-border rounded-3xl cursor-pointer hover:bg-ink/5 min-w-[48px] text-center"
            title="Click to copy room ID"
          >
            {roomId}
          </button>
          <span role="status" aria-live="polite" className="text-xs text-ink/70 mt-0.5 min-h-[1rem]">
            {copiedLabel}
          </span>
        </div>

        <div className="w-full sm:w-auto flex flex-wrap justify-center sm:justify-end gap-1.5 sm:gap-2">
          {players.map((p) => (
            <span
              key={p.id}
              aria-label={`Player ${p.name}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-paper border-2 border-ink/80 shadow-[2px_2px_0px_rgba(0,0,0,0.1)]"
            >
              <PlayerAvatar avatarIcon={p.avatarIcon || 'cat'} color={p.color || '#2a2a3e'} size={18} />
              <span className="font-handwriting text-xs sm:text-sm text-ink max-w-[72px] sm:max-w-[110px] truncate">
                {p.name}
              </span>
            </span>
          ))}
        </div>
      </nav>

      {reconnectionState === 'disconnected' && roomId && (
        <div
          role="status"
          aria-live="polite"
          className="bg-amber-100 border-b border-amber-300 text-amber-900 px-4 py-2 text-center text-sm font-handwriting flex items-center justify-center gap-3"
        >
          <span>Connection lost — reconnecting…</span>
          <button
            onClick={() => navigate('/')}
            className="underline font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink rounded px-1"
          >
            Return Home
          </button>
        </div>
      )}

      {showForceLeave && roomId && (
        <div
          role="status"
          aria-live="polite"
          className="bg-ink/5 border-b border-ink/10 px-4 py-1.5 text-center text-xs sm:text-sm font-handwriting flex items-center justify-center gap-3"
        >
          <span>Opponent AFK or stuck?</span>
          <button
            onClick={performLeave}
            aria-label="Force exit room"
            className="underline font-bold text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink rounded px-1"
          >
            Force Exit
          </button>
        </div>
      )}

      {/* Canvas Zone — centered, with bottom clearance so floating reaction bar never covers exit/end buttons */}
      <main id="main-game-content" className="flex-1 flex items-center justify-center p-4 pb-24 sm:p-6 sm:pb-24">
        {children}
      </main>
    </div>
  );
};

export default GameLayout;
