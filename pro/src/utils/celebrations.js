import confetti from 'canvas-confetti';
import { toast } from 'sonner';

/**
 * Triggers a lightweight mini-celebration toast + subtle confetti burst for mid-game achievements.
 */
export function fireMiniCelebration(title, description) {
  try {
    confetti({ particleCount: 28, spread: 50, origin: { y: 0.72 } });
  } catch {
    // Ignore confetti errors in headless/test environments
  }
  toast.success(title, description ? { description } : undefined);
}

/**
 * Triggers a full two-cannon confetti celebration for match victories.
 */
export function fireVictoryCelebration() {
  try {
    confetti({ particleCount: 80, angle: 60, spread: 55, origin: { x: 0.15, y: 0.65 } });
    confetti({ particleCount: 80, angle: 120, spread: 55, origin: { x: 0.85, y: 0.65 } });
  } catch {
    // Ignore confetti errors in headless/test environments
  }
}

/**
 * Triggers an error feedback toast for invalid actions or achievement misses.
 */
export function fireErrorFeedback(title, description) {
  toast.error(title, description ? { description } : undefined);
}
