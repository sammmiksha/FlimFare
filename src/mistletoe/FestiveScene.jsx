import { decorationUrl } from './decorations';

// Generated once at module load so renders stay pure and flakes don't jump.
const SNOWFLAKES = Array.from({ length: 42 }, (_, i) => ({
  id: i,
  left: Math.random() * 100,
  size: 3 + Math.random() * 6,
  duration: 9 + Math.random() * 12,
  delay: -Math.random() * 20,
  drift: (Math.random() - 0.5) * 60,
  opacity: 0.35 + Math.random() * 0.5
}));

const BULBS = Array.from({ length: 18 }, (_, i) => i);
const MISTLETOE_URL = decorationUrl('mistletoe');

// Decorative, non-interactive backdrop: velvet drapes, valance, string lights,
// hanging mistletoe, warm light and snowfall.
const FestiveScene = () => (
  <div className="mt-scene" aria-hidden="true">
    <div className="mt-glow" />
    <div className="mt-snow">
      {SNOWFLAKES.map((f) => (
        <span
          key={f.id}
          className="mt-flake"
          style={{
            left: `${f.left}%`,
            width: `${f.size}px`,
            height: `${f.size}px`,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            '--mt-drift': `${f.drift}px`
          }}
        />
      ))}
    </div>
    <div className="mt-drape mt-drape-left"><span className="mt-tieback" /></div>
    <div className="mt-drape mt-drape-right"><span className="mt-tieback" /></div>
    <div className="mt-valance">
      <div className="mt-lights">
        {BULBS.map((i) => <span key={i} className="mt-bulb" style={{ animationDelay: `${(i % 3) * 0.5}s` }} />)}
      </div>
    </div>
    <div className="mt-hanging mt-hanging-left"><img src={MISTLETOE_URL} alt="" /></div>
    <div className="mt-hanging mt-hanging-right"><img src={MISTLETOE_URL} alt="" /></div>
  </div>
);

export default FestiveScene;
