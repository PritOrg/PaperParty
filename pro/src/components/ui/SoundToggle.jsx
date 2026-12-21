import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useGameContext } from '../../context/GameContext';

/**
 * Accessible sound mute/unmute toggle button persisted via GameContext.
 */
const SoundToggle = () => {
  const { isMuted, toggleMute } = useGameContext();

  return (
    <button
      onClick={toggleMute}
      aria-label={isMuted ? 'Unmute game sounds' : 'Mute game sounds'}
      title={isMuted ? 'Unmute game sounds' : 'Mute game sounds'}
      className="sketch-button p-2 rounded-full min-w-[44px] min-h-[44px]"
    >
      {isMuted ? <VolumeX size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
    </button>
  );
};

export default SoundToggle;
