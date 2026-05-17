const letters = 'ASDFGHJKLQWERTYUIOPZXCVBNM'.split('');
const notes = [
  'C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3',
  'C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4',
  'C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'B5',
  'C6', 'D6', 'E6', 'F6', 'G6', 'A6',
];

const blackNotes = new Set(['C#', 'D#', 'F#', 'G#', 'A#']);

export const KEYBOARD_MAP = letters.map((keyboardKey, index) => {
  const note = notes[index];
  const name = note.replace(/\d/g, '');
  return {
    id: `${keyboardKey}-${note}`,
    keyboardKey,
    note,
    midi: noteToMidi(note),
    isBlack: blackNotes.has(name),
    whiteIndex: 0,
  };
});

let whiteIndex = 0;
KEYBOARD_MAP.forEach((key) => {
  if (!key.isBlack) {
    key.whiteIndex = whiteIndex;
    whiteIndex += 1;
  } else {
    key.whiteIndex = Math.max(0, whiteIndex - 1);
  }
});

export const KEY_BY_LETTER = new Map(KEYBOARD_MAP.map((key) => [key.keyboardKey, key]));
export const KEY_BY_NOTE = new Map(KEYBOARD_MAP.map((key) => [key.note, key]));
export const KEY_BY_MIDI = new Map(KEYBOARD_MAP.map((key) => [key.midi, key]));
export const WHITE_KEY_COUNT = KEYBOARD_MAP.filter((key) => !key.isBlack).length;

export function noteToMidi(note) {
  const [, pitch, accidental = '', octaveText] = note.match(/^([A-G])(#?)(-?\d)$/) ?? [];
  if (!pitch || octaveText === undefined) return 60;
  const pitchClass = {
    C: 0,
    D: 2,
    E: 4,
    F: 5,
    G: 7,
    A: 9,
    B: 11,
  }[pitch] + (accidental ? 1 : 0);
  return (Number(octaveText) + 1) * 12 + pitchClass;
}

export function midiToNote(midi) {
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const octave = Math.floor(midi / 12) - 1;
  return `${names[midi % 12]}${octave}`;
}

export function findPlayableKey(noteLike) {
  if (typeof noteLike === 'number') return KEY_BY_MIDI.get(noteLike);
  return KEY_BY_NOTE.get(noteLike) ?? KEY_BY_MIDI.get(noteToMidi(noteLike));
}
