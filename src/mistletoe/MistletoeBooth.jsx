import { useEffect, useState } from 'react';
import { POSE_COUNT, createDefaultDesign } from './config';
import { createChristmasMusic } from './christmasMusic';
import FestiveScene from './FestiveScene';
import MistletoeCapture from './MistletoeCapture';
import MistletoeStudio from './MistletoeStudio';
import './mistletoe.css';

// Seasonal Mistletoe mode. Owns the eight original captures, the strip design
// and per-strip decorations, so moving between capture and studio never loses
// work and layouts can be restyled without reshooting.
const MistletoeBooth = ({ onExit }) => {
  const [stage, setStage] = useState('capture');
  const [photos, setPhotos] = useState(() => Array(POSE_COUNT).fill(null));
  const [design, setDesign] = useState(createDefaultDesign);
  const [decorations, setDecorations] = useState([[], []]);
  const [music] = useState(createChristmasMusic);
  const [musicOn, setMusicOn] = useState(false);

  // Stop the music (and release its audio nodes) when leaving the experience.
  useEffect(() => () => music.stop(), [music]);

  const toggleMusic = () => {
    if (music.playing) {
      music.stop();
      setMusicOn(false);
    } else {
      setMusicOn(music.start());
    }
  };

  return (
    <div className="mt-booth">
      <FestiveScene />
      <div className="mt-content">
        {stage === 'capture' ? (
          <MistletoeCapture
            photos={photos}
            onPhotosChange={setPhotos}
            music={music}
            musicOn={musicOn}
            onToggleMusic={toggleMusic}
            onExit={onExit}
            onContinue={() => setStage('studio')}
          />
        ) : (
          <MistletoeStudio
            photos={photos}
            design={design}
            onDesignChange={setDesign}
            decorations={decorations}
            onDecorationsChange={setDecorations}
            musicOn={musicOn}
            onToggleMusic={toggleMusic}
            onBack={() => setStage('capture')}
          />
        )}
      </div>
    </div>
  );
};

export default MistletoeBooth;
