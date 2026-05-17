import { motion } from 'framer-motion';
import { KEYBOARD_MAP, WHITE_KEY_COUNT } from '../utils/keyMap.js';

export function PianoKeyboard({ activeKeys, guidedKeys, onKeyPress, onKeyRelease }) {
  const whiteKeys = KEYBOARD_MAP.filter((key) => !key.isBlack);
  const blackKeys = KEYBOARD_MAP.filter((key) => key.isBlack);

  return (
    <div className="keyboard-bed relative h-full min-h-[230px] rounded-lg border border-white/15 bg-slate-950/90 p-2">
      <div className="relative h-full">
        <div className="grid h-full" style={{ gridTemplateColumns: `repeat(${WHITE_KEY_COUNT}, minmax(0, 1fr))` }}>
          {whiteKeys.map((key) => (
            <PianoKey
              key={key.id}
              keyInfo={key}
              active={activeKeys.has(key.keyboardKey)}
              guided={guidedKeys.has(key.keyboardKey)}
              onKeyPress={onKeyPress}
              onKeyRelease={onKeyRelease}
            />
          ))}
        </div>
        {blackKeys.map((key) => (
          <PianoKey
            key={key.id}
            keyInfo={key}
            active={activeKeys.has(key.keyboardKey)}
            guided={guidedKeys.has(key.keyboardKey)}
            onKeyPress={onKeyPress}
            onKeyRelease={onKeyRelease}
            floating
          />
        ))}
      </div>
    </div>
  );
}

function PianoKey({ keyInfo, active, guided, onKeyPress, onKeyRelease, floating = false }) {
  const className = keyInfo.isBlack
    ? `black-key absolute top-0 z-20 h-[62%] rounded-b-md border border-slate-800 ${active ? 'active' : ''}`
    : `white-key relative z-10 mx-[1px] rounded-b-md border border-slate-400/70 ${active ? 'active' : ''}`;

  const style = floating
    ? {
        left: `calc(${((keyInfo.whiteIndex + 1) / WHITE_KEY_COUNT) * 100}% - 2.1%)`,
        width: '4.2%',
      }
    : undefined;

  return (
    <motion.button
      type="button"
      aria-label={`${keyInfo.keyboardKey} plays ${keyInfo.note}`}
      className={className}
      style={style}
      animate={{ y: active ? 8 : 0, scaleY: active ? 0.985 : 1 }}
      transition={{ type: 'spring', stiffness: 520, damping: 28 }}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        onKeyPress(keyInfo, 'mouse');
      }}
      onPointerUp={() => onKeyRelease?.(keyInfo.keyboardKey)}
      onPointerCancel={() => onKeyRelease?.(keyInfo.keyboardKey)}
    >
      {guided && <span className="absolute inset-x-2 top-3 h-2 rounded-full bg-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.95)]" />}
      <span className={`absolute inset-x-0 bottom-8 text-center text-sm font-black ${keyInfo.isBlack ? 'text-slate-200' : 'text-slate-800'}`}>{keyInfo.keyboardKey}</span>
      <span className={`absolute inset-x-0 bottom-3 text-center text-[11px] font-bold ${keyInfo.isBlack ? 'text-slate-400' : 'text-slate-500'}`}>{keyInfo.note}</span>
    </motion.button>
  );
}
