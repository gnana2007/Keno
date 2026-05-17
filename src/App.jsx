import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ControlPanel } from './components/ControlPanel.jsx';
import { FallingNotes } from './components/FallingNotes.jsx';
import { PianoKeyboard } from './components/PianoKeyboard.jsx';
import { useKeyboardInput } from './hooks/useKeyboardInput.js';
import { usePianoAudio } from './hooks/usePianoAudio.js';
import { BUILT_IN_SONGS, loadSongUrl, parseSongFile, transposeSong } from './utils/songParser.js';

const HIT_WINDOW = 0.24;

export default function App() {
  const { playNote, ready: audioReady } = usePianoAudio();
  const [song, setSong] = useState({ title: 'Loading...', artist: '', bpm: 100, notes: [], duration: 0 });
  const [sourceSong, setSourceSong] = useState(null);
  const [songLibrary, setSongLibrary] = useState(BUILT_IN_SONGS.map((entry) => ({ ...entry, imported: false })));
  const [selectedSongId, setSelectedSongId] = useState(BUILT_IN_SONGS[0].id);
  const [transpose, setTranspose] = useState(0);
  const [activeKeys, setActiveKeys] = useState(new Set());
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [loopEnabled, setLoopEnabled] = useState(false);
  const [loopStart, setLoopStart] = useState(0);
  const [loopEnd, setLoopEnd] = useState(12);
  const [toast, setToast] = useState('');
  const [recording, setRecording] = useState([]);
  const [isRecording, setIsRecording] = useState(false);
  const [score, setScore] = useState({ hits: 0, misses: 0, streak: 0, accuracy: 100, matchedIds: new Set() });
  const rafRef = useRef();
  const playStartRef = useRef(0);
  const timeStartRef = useRef(0);
  const judgedRef = useRef(new Set());
  const replayingRef = useRef([]);

  const resetScore = useCallback(() => {
    judgedRef.current.clear();
    setScore({ hits: 0, misses: 0, streak: 0, accuracy: 100, matchedIds: new Set() });
  }, []);

  const stopPlayback = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    setIsPlaying(false);
    replayingRef.current.forEach(clearTimeout);
    replayingRef.current = [];
  }, []);

  const applySong = useCallback((nextSourceSong, options = {}) => {
    stopPlayback();
    const nextTranspose = options.keepTranspose ? transpose : 0;
    const nextSong = transposeSong(nextSourceSong, nextTranspose);
    setSourceSong(nextSourceSong);
    setSong(nextSong);
    setTranspose(nextTranspose);
    setCurrentTime(0);
    setLoopStart(0);
    setLoopEnd(Math.max(1, Math.ceil(nextSong.duration)));
    resetScore();
  }, [resetScore, stopPlayback, transpose]);

  useEffect(() => {
    loadSongUrl(BUILT_IN_SONGS[0].url, BUILT_IN_SONGS[0].title)
      .then((loaded) => applySong(loaded, { keepTranspose: false }))
      .catch((error) => setToast(error.message));
  }, []);

  const handleSongSelect = async (event) => {
    const id = event.target.value;
    const entry = songLibrary.find((item) => item.id === id);
    if (!entry) return;

    try {
      const loaded = entry.song ?? await loadSongUrl(entry.url, entry.title);
      setSelectedSongId(id);
      applySong(loaded, { keepTranspose: false });
      setToast(`Selected ${loaded.title}`);
    } catch (error) {
      setToast(error.message);
    }
  };

  const handleTransposeChange = (nextTranspose) => {
    if (!sourceSong) return;
    stopPlayback();
    const nextSong = transposeSong(sourceSong, nextTranspose);
    setTranspose(nextTranspose);
    setSong(nextSong);
    setCurrentTime(0);
    setLoopStart(0);
    setLoopEnd(Math.max(1, Math.ceil(nextSong.duration)));
    resetScore();
  };

  const activeTargets = useMemo(() => {
    const ids = new Set();
    song.notes.forEach((note) => {
      const noteTime = note.time / speed;
      if (Math.abs(noteTime - currentTime) <= HIT_WINDOW) ids.add(note.id);
    });
    return ids;
  }, [currentTime, song.notes, speed]);

  const guidedKeys = useMemo(() => {
    const keys = new Set();
    song.notes.forEach((note) => {
      const noteTime = note.time / speed;
      if (noteTime >= currentTime - 0.05 && noteTime <= currentTime + 0.5) keys.add(note.keyboardKey);
    });
    return keys;
  }, [currentTime, song.notes, speed]);

  const playFrom = useCallback((startAt = 0) => {
    stopPlayback();
    judgedRef.current.clear();
    playStartRef.current = performance.now();
    timeStartRef.current = startAt;
    setCurrentTime(startAt);
    setIsPlaying(true);
  }, [stopPlayback]);

  useEffect(() => {
    if (!isPlaying) return undefined;

    const tick = () => {
      const elapsed = (performance.now() - playStartRef.current) / 1000;
      const nextTime = timeStartRef.current + elapsed;
      const loopLimit = loopEnabled ? Math.max(loopStart + 0.5, loopEnd) : song.duration + 0.75;

      if (nextTime >= loopLimit) {
        if (loopEnabled) {
          playFrom(loopStart);
          return;
        }
        stopPlayback();
        return;
      }

      setCurrentTime(nextTime);
      const missedNotes = song.notes.filter((note) => (
        note.playable
        && !judgedRef.current.has(note.id)
        && (note.time / speed) < nextTime - HIT_WINDOW
      ));

      if (missedNotes.length) {
        missedNotes.forEach((note) => judgedRef.current.add(note.id));
        setScore((previous) => {
          const misses = previous.misses + missedNotes.length;
          const accuracy = Math.round((previous.hits / Math.max(1, previous.hits + misses)) * 100);
          return { ...previous, misses, streak: 0, accuracy };
        });
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [isPlaying, loopEnabled, loopEnd, loopStart, playFrom, song.duration, song.notes, speed, stopPlayback]);

  const updateScore = useCallback((keyInfo) => {
    setScore((previous) => {
      const matchedIds = new Set(previous.matchedIds);
      const hit = song.notes.find((note) => (
        note.keyboardKey === keyInfo.keyboardKey
        && !judgedRef.current.has(note.id)
        && !matchedIds.has(note.id)
        && Math.abs((note.time / speed) - currentTime) <= HIT_WINDOW
      ));
      let hits = previous.hits;
      let misses = previous.misses;
      let streak = previous.streak;

      if (hit) {
        matchedIds.add(hit.id);
        judgedRef.current.add(hit.id);
        hits += 1;
        streak += 1;
      } else if (isPlaying) {
        misses += 1;
        streak = 0;
      }

      const accuracy = Math.round((hits / Math.max(1, hits + misses)) * 100);
      return { hits, misses, streak, accuracy, matchedIds };
    });
  }, [currentTime, isPlaying, song.notes, speed]);

  const flashKey = useCallback((letter, duration = 180) => {
    setActiveKeys((previous) => new Set(previous).add(letter));
    window.setTimeout(() => {
      setActiveKeys((previous) => {
        const next = new Set(previous);
        next.delete(letter);
        return next;
      });
    }, duration);
  }, []);

  const handlePress = useCallback((keyInfo, source) => {
    setActiveKeys((previous) => new Set(previous).add(keyInfo.keyboardKey));
    playNote(keyInfo.note, 0.75, source === 'mouse' ? 0.9 : 0.82);
    updateScore(keyInfo);

    if (isRecording) {
      setRecording((previous) => [...previous, {
        note: keyInfo.note,
        keyboardKey: keyInfo.keyboardKey,
        time: currentTime,
        duration: 0.45,
      }]);
    }
  }, [currentTime, isRecording, playNote, updateScore]);

  const handleRelease = useCallback((letter) => {
    setActiveKeys((previous) => {
      const next = new Set(previous);
      next.delete(letter);
      return next;
    });
  }, []);

  useKeyboardInput({ disabled: false, onPress: handlePress, onRelease: handleRelease });

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const imported = await parseSongFile(file);
      const id = `imported-${Date.now()}`;
      setSongLibrary((previous) => [...previous, {
        id,
        title: imported.title,
        song: imported,
        imported: true,
      }]);
      setSelectedSongId(id);
      applySong(imported, { keepTranspose: false });
      setToast(`Loaded ${imported.title}`);
    } catch (error) {
      setToast(error.message);
    } finally {
      event.target.value = '';
    }
  };

  const handlePlay = () => {
    resetScore();
    playFrom(loopEnabled ? loopStart : 0);
  };

  const handleReplay = () => {
    if (!recording.length) {
      setToast('Record a performance first, then replay it.');
      return;
    }
    stopPlayback();
    replayingRef.current.forEach(clearTimeout);
    replayingRef.current = recording.map((note) => window.setTimeout(() => {
      playNote(note.note, note.duration, 0.86);
      flashKey(note.keyboardKey);
    }, note.time * 1000));
  };

  return (
    <main className="piano-shell relative h-screen w-screen overflow-hidden p-4 text-white">
      <div className="grid h-full grid-rows-[auto_1fr] gap-4 lg:grid-cols-[360px_1fr] lg:grid-rows-1">
        <ControlPanel
          song={song}
          audioReady={audioReady}
          isPlaying={isPlaying}
          isRecording={isRecording}
          speed={speed}
          score={score}
          songLibrary={songLibrary}
          selectedSongId={selectedSongId}
          transpose={transpose}
          loopEnabled={loopEnabled}
          loopStart={loopStart}
          loopEnd={loopEnd}
          onPlay={handlePlay}
          onStop={stopPlayback}
          onUpload={handleUpload}
          onSongSelect={handleSongSelect}
          onTransposeChange={handleTransposeChange}
          onSpeedChange={setSpeed}
          onLoopChange={(changes) => {
            setLoopEnabled(changes.loopEnabled ?? loopEnabled);
            setLoopStart(changes.loopStart ?? loopStart);
            setLoopEnd(changes.loopEnd ?? loopEnd);
          }}
          onRecordingToggle={() => {
            setIsRecording((value) => !value);
            if (!isRecording) setRecording([]);
          }}
          onReplay={handleReplay}
        />

        <section className="glass-panel relative min-h-0 overflow-hidden rounded-lg p-4">
          <FallingNotes song={song} currentTime={currentTime} speed={speed} activeTargets={activeTargets} />
          <div className="absolute left-4 right-4 top-4 z-10 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Guided piano</p>
              <p className="text-sm font-semibold text-slate-200">{formatTime(currentTime)} / {formatTime(song.duration / speed)}</p>
            </div>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
              <motion.div className="h-full rounded-full bg-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.8)]" animate={{ width: `${Math.min(100, (currentTime / Math.max(1, song.duration / speed)) * 100)}%` }} />
            </div>
          </div>
          <div className="absolute inset-x-4 bottom-4 h-[38%]">
            <PianoKeyboard activeKeys={activeKeys} guidedKeys={guidedKeys} onKeyPress={handlePress} onKeyRelease={handleRelease} />
          </div>
        </section>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            className="fixed right-5 top-5 z-50 rounded-md border border-white/15 bg-slate-950/90 px-4 py-3 text-sm font-bold text-white shadow-2xl"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            onAnimationComplete={() => window.setTimeout(() => setToast(''), 2500)}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

function formatTime(value) {
  const minutes = Math.floor(value / 60);
  const seconds = Math.floor(value % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}
