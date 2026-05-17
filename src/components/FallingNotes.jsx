import { motion } from 'framer-motion';
import { KEY_BY_NOTE, WHITE_KEY_COUNT } from '../utils/keyMap.js';

const LOOKAHEAD_SECONDS = 4.2;

export function FallingNotes({ song, currentTime, speed, activeTargets }) {
  const visibleNotes = song.notes.filter((note) => {
    const adjusted = note.time / speed;
    return adjusted >= currentTime - 0.25 && adjusted <= currentTime + LOOKAHEAD_SECONDS;
  });

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-[62%] overflow-hidden">
      <div className="absolute inset-x-0 bottom-0 h-px bg-cyan-200/50 shadow-[0_0_26px_rgba(103,232,249,0.85)]" />
      {visibleNotes.map((note) => {
        const key = KEY_BY_NOTE.get(note.note);
        if (!key) return null;

        const progress = ((note.time / speed) - currentTime) / LOOKAHEAD_SECONDS;
        const y = Math.max(2, Math.min(98, progress * 100));
        const width = key.isBlack ? 3.6 : 4.6;
        const left = key.isBlack
          ? ((key.whiteIndex + 0.68) / WHITE_KEY_COUNT) * 100
          : ((key.whiteIndex + 0.5) / WHITE_KEY_COUNT) * 100;
        const isTarget = activeTargets.has(note.id);

        return (
          <motion.div
            key={note.id}
            className={`absolute flex items-center justify-center rounded-md border text-xs font-black ${isTarget ? 'border-amber-100 bg-amber-300 text-slate-950 shadow-[0_0_28px_rgba(251,191,36,0.9)]' : key.isBlack ? 'border-fuchsia-200/60 bg-fuchsia-400/75 text-white shadow-[0_0_20px_rgba(244,114,182,0.62)]' : 'border-cyan-100/60 bg-cyan-300/80 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.58)]'}`}
            initial={false}
            animate={{ top: `${y}%`, opacity: progress < 0 ? 0 : 1, scale: isTarget ? 1.08 : 1 }}
            transition={{ type: 'spring', stiffness: 130, damping: 22 }}
            style={{
              left: `${left}%`,
              width: `${width}%`,
              height: `${Math.max(30, note.duration * 56)}px`,
              transform: 'translateX(-50%)',
            }}
          >
            {note.keyboardKey}
          </motion.div>
        );
      })}
    </div>
  );
}
