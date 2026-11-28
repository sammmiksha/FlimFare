import { Music, VolumeX } from 'lucide-react';

const MusicToggle = ({ on, onToggle }) => (
  <button
    type="button"
    className={`mt-music-toggle ${on ? 'is-on' : ''}`}
    onClick={onToggle}
    aria-pressed={on}
    title={on ? 'Pause Christmas music' : 'Play Christmas music'}
  >
    {on ? <Music size={16} /> : <VolumeX size={16} />}
    <span>{on ? 'Music on' : 'Music off'}</span>
    {on && (
      <span className="mt-eq" aria-hidden="true">
        <i /><i /><i />
      </span>
    )}
  </button>
);

export default MusicToggle;
