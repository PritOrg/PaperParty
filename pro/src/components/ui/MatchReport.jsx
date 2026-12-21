import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { Trophy, Frown, Award, Users } from 'lucide-react';
import SketchButton from './SketchButton';
import SketchCard from './SketchCard';

/**
 * MatchReport — end-of-match results card.
 *
 * - 60fps-safe: animate-in uses opacity + transform only (no layout properties).
 * - Accessible: result announced via aria-live; buttons have labels; touch targets enforced.
 */
const normalizeScores = (scores, players = []) => {
  if (!scores) return [];
  if (Array.isArray(scores)) {
    return scores.map((score, idx) => {
      const raw = score;
      let value = typeof raw === 'number' ? raw : (raw?.value ?? raw?.score ?? 0);
      const name = (typeof raw === 'object' && raw?.name) || players[idx]?.name || `Player ${idx + 1}`;
      return { name, score: value };
    });
  }
  return Object.entries(scores).map(([name, value], idx) => ({
    name,
    score: typeof value === 'number' ? value : (value?.value ?? 0),
    ...(players[idx] ? { profileName: players[idx].name } : {}),
  }));
};

const MatchReport = ({ winner, isWinner, stats = {}, scores, onRematch, onNewRoom, players = [] }) => {
  const scoreList = normalizeScores(scores, players);
  const winnerName = typeof winner === 'object' && winner !== null ? winner.name || winner.id : winner;
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (winner) {
      try {
        confetti({
          particleCount: 110,
          spread: 85,
          origin: { y: 0.55 },
        });
      } catch (err) {
        console.warn('MatchReport: confetti unavailable', err);
      }
    }
    return () => {
      try {
        confetti?.reset?.();
      } catch (err) {
        console.warn('MatchReport: confetti reset skipped', err);
      }
    };
  }, [winner]);

  useEffect(() => {
    if (!onRematch) return;
    const onKeyDown = (e) => {
      if (document.querySelector('.swal2-container')) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      if (e.key === 'r' || e.key === 'R') {
        onRematch();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onRematch]);

  const getScoreDisplay = () => {
    if (!scoreList.length) return null;

    if (scoreList.length === 2) {
      const [p1, p2] = scoreList;
      return (
        <div className="flex justify-center items-center gap-6 mb-4">
          <div className="flex flex-col items-center">
            <span className="paper-font text-sm text-ink/70">{p1.name}</span>
            <span className={`font-sketch text-3xl ${p1.score > p2.score ? 'text-yellow-600' : ''}`}>{p1.score}</span>
          </div>
          <Award size={24} className="text-ink/50" aria-hidden="true" />
          <div className="flex flex-col items-center">
            <span className="paper-font text-sm text-ink/70">{p2.name}</span>
            <span className={`font-sketch text-3xl ${p2.score > p1.score ? 'text-yellow-600' : ''}`}>{p2.score}</span>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-3 mb-4">
        <div className="flex items-center justify-center gap-2 text-ink/70 mb-1">
          <Users size={18} aria-hidden="true" />
          <span className="paper-font text-sm">Standings</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 justify-items-center">
          {scoreList.map((entry, idx) => {
            const maxScore = Math.max(...scoreList.map((item) => item.score));
            const isTop = scoreList.length > 1 && entry.score === maxScore;
            return (
              <div
                key={`${entry.name}-${idx}`}
                className={`flex flex-col items-center p-3 rounded-2xl border-4 border-ink ${
                  isTop ? 'border-[#F59E0B]/70 bg-[#F59E0B]/10' : 'border-ink/20 bg-white/60'
                } shadow-[2px_2px_0px_rgba(0,0,0,0.1)]`}
              >
                <span className="paper-font text-xs text-ink/70 truncate max-w-[7rem]">{entry.name}</span>
                <span className={`font-sketch text-3xl ${isTop ? 'text-yellow-700' : ''}`}>{entry.score}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const getWinnerDisplay = () => {
    if (!winner && !isWinner && scoreList.length > 1) {
      const topScore = Math.max(...scoreList.map((item) => item.score));
      const winners = scoreList.filter((item) => item.score === topScore);
      if (winners.length > 1) {
        return (
          <>
            <div className="flex justify-center mb-2">
              <Frown size={40} className="text-gray-400" aria-hidden="true" />
            </div>
            <h2 className="text-2xl font-sketch mb-1 text-ink">It&apos;s a Tie!</h2>
            <p className="paper-font text-sm text-ink/70">{winners.map((w) => w.name).join(' & ')}</p>
          </>
        );
      }
    }

    if (scores && scoreList.length > 1) {
      const topScore = Math.max(...scoreList.map((item) => item.score));
      const winnerEntry = scoreList.find((item) => item.score === topScore);
      if (winnerEntry) {
        const displayName = winnerEntry.profileName || winnerEntry.name;
        return (
          <>
            <div className="flex justify-center mb-2">
              <Trophy size={40} className="text-yellow-500" aria-hidden="true" />
            </div>
            <h2 className="text-2xl font-sketch mb-1 text-ink">{displayName} Wins!</h2>
          </>
        );
      }
    }

    if (!winner && !isWinner) {
      return (
        <>
          <div className="flex justify-center mb-2">
            <Frown size={40} className="text-gray-400" aria-hidden="true" />
          </div>
          <h2 className="text-2xl font-sketch mb-1 text-ink">It&apos;s a Tie!</h2>
        </>
      );
    }

    if (isWinner) {
      return (
        <>
          <div className="flex justify-center mb-2">
            <Trophy size={40} className="text-yellow-500" aria-hidden="true" />
          </div>
          <h2 className="text-2xl font-sketch mb-1 text-ink">You Win!</h2>
        </>
      );
    }

    return (
      <>
        <div className="flex justify-center mb-2">
          <Trophy size={40} className="text-yellow-500" aria-hidden="true" />
        </div>
        <h2 className="text-2xl font-sketch mb-1 text-ink">{winnerName} Wins!</h2>
      </>
    );
  };

  const resultText = winnerName ? `${winnerName} Wins!` : isWinner ? 'You Win!' : 'It\'s a Tie!';

  return (
    <SketchCard
      className={[
        'p-6 max-w-sm w-full text-center text-ink',
        mounted ? 'animate-in' : '',
      ].join(' ')}
      style={{ opacity: mounted ? 1 : 0, transform: mounted ? 'none' : 'scale(0.9)' }}
      aria-live="polite"
      aria-label={resultText}
    >
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes match-report-in {
          0% { opacity: 0; transform: scale(0.9); }
          100% { opacity: 1; transform: scale(1); }
        }
        .animate-in { animation: match-report-in 0.4s cubic-bezier(0.2, 0, 0, 1) forwards both; }
      `}} />
      {getScoreDisplay()}
      {getWinnerDisplay()}
      {(stats.moves || stats.time) && (
        <div className="text-sm font-handwriting text-ink/70 mb-4 space-y-1">
          {stats.moves && <div>Moves: {stats.moves}</div>}
          {stats.time && <div>Time: {stats.time}</div>}
        </div>
      )}
      <div className="flex gap-3 justify-center mt-4">
        {onRematch && <SketchButton onClick={onRematch}>Rematch</SketchButton>}
        {onNewRoom && <SketchButton onClick={onNewRoom}>New Room</SketchButton>}
      </div>
    </SketchCard>
  );
};

export default MatchReport;
