import { Midi } from '@tonejs/midi';
import { findPlayableKey, midiToNote, noteToMidi } from './keyMap.js';

export const DEMO_SONG_URL = '/songs/adigaa-inspired.json';
export const BUILT_IN_SONGS = [
  {
    id: 'adigaa-inspired',
    title: 'Adigaa Adigaa ',
    url: '/songs/adigaa-inspired.json',
  },
  {
    id: 'midnight-scale',
    title: 'Midnight Scale Warmup',
    url: '/songs/midnight-scale.json',
  },
  {
    id: 'example-scale-midi',
    title: 'Example MIDI Scale',
    url: '/songs/example-scale.mid',
  },
];

export async function loadJsonSong(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${url}`);
  return normalizeSong(await response.json());
}

export async function loadSongUrl(url, fallbackTitle = 'Practice song') {
  const extension = url.split('.').pop()?.toLowerCase();

  if (extension === 'json') {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Could not load ${url}`);
    return normalizeSong(await response.json(), fallbackTitle);
  }

  if (extension === 'mid' || extension === 'midi') {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Could not load ${url}`);
    return midiToSong(await response.arrayBuffer(), fallbackTitle);
  }

  throw new Error(`Unsupported song format: ${url}`);
}

export async function parseSongFile(file) {
  const extension = file.name.split('.').pop()?.toLowerCase();

  if (extension === 'json') {
    const text = await file.text();
    return normalizeSong(JSON.parse(text), file.name.replace(/\.[^.]+$/, ''));
  }

  if (extension === 'mid' || extension === 'midi') {
    return midiToSong(await file.arrayBuffer(), file.name.replace(/\.[^.]+$/, ''));
  }

  throw new Error('Upload a .json, .mid, or .midi song file.');
}

export function midiToSong(arrayBuffer, title) {
  const midi = new Midi(arrayBuffer);
  const notes = midi.tracks
    .flatMap((track) => track.notes)
    .map((note) => ({
      note: note.name,
      midi: note.midi,
      time: note.time,
      duration: note.duration,
      velocity: note.velocity,
    }))
    .sort((a, b) => a.time - b.time);

  return normalizeSong({
    title,
    bpm: midi.header.tempos[0]?.bpm ?? 100,
    notes,
  });
}

export function normalizeSong(song, fallbackTitle = 'Imported song') {
  const bpm = Number(song.bpm ?? 100);
  const normalizedNotes = (song.notes ?? [])
    .map((entry, index) => {
      const time = Number(entry.time ?? entry.start ?? 0);
      const duration = Number(entry.duration ?? entry.length ?? 0.35);
      const midi = Number.isFinite(entry.midi) ? Number(entry.midi) : undefined;
      const note = entry.note ?? (midi ? midiToNote(midi) : undefined);
      const resolvedMidi = midi ?? (note ? noteToMidi(note) : 60);
      const key = findPlayableKey(resolvedMidi);

      return {
        id: entry.id ?? `note-${index}-${time}`,
        note: key?.note ?? note ?? midiToNote(midi ?? 60),
        midi: key?.midi ?? resolvedMidi,
        keyboardKey: key?.keyboardKey ?? '?',
        time,
        duration: Math.max(0.12, duration),
        velocity: Number(entry.velocity ?? 0.82),
        playable: Boolean(key),
      };
    })
    .filter((note) => Number.isFinite(note.time))
    .sort((a, b) => a.time - b.time);

  const endTime = normalizedNotes.reduce((max, note) => Math.max(max, note.time + note.duration), 0);

  return {
    title: song.title ?? fallbackTitle,
    artist: song.artist ?? 'Practice library',
    bpm,
    notes: normalizedNotes,
    duration: endTime,
  };
}

export function transposeSong(song, semitones) {
  const shift = Number(semitones);
  if (!shift) return song;

  return normalizeSong({
    ...song,
    title: song.title,
    artist: song.artist,
    notes: song.notes.map((note) => ({
      ...note,
      midi: note.midi + shift,
      note: midiToNote(note.midi + shift),
    })),
  });
}
