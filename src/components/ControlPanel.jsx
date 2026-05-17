import { Music, Play, RotateCcw, Square, Upload, Radio, Gauge, Repeat } from 'lucide-react';

export function ControlPanel({
  song,
  audioReady,
  isPlaying,
  isRecording,
  speed,
  score,
  songLibrary,
  selectedSongId,
  transpose,
  loopEnabled,
  loopStart,
  loopEnd,
  onPlay,
  onStop,
  onUpload,
  onSongSelect,
  onSpeedChange,
  onTransposeChange,
  onLoopChange,
  onRecordingToggle,
  onReplay,
}) {
  const playableNotes = song.notes.filter((note) => note.playable).length;

  return (
    <section className="glass-panel flex min-h-0 flex-col gap-3 rounded-lg p-4 text-slate-100">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.28em] text-cyan-200">Now practicing</p>
          <h1 className="truncate text-2xl font-black leading-tight">{song.title}</h1>
          <p className="truncate text-sm text-slate-300">{song.artist} / {Math.round(song.bpm)} BPM</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${audioReady ? 'bg-emerald-400/16 text-emerald-200' : 'bg-amber-400/18 text-amber-200'}`}>
          {audioReady ? 'Samples ready' : 'Warming audio'}
        </span>
      </div>

      <label className="rounded-md bg-white/6 p-3">
        <span className="mb-2 block text-xs uppercase tracking-[0.2em] text-slate-400">Song</span>
        <select className="w-full rounded-md border border-white/10 bg-slate-950 px-3 py-2 text-sm font-bold text-slate-100" value={selectedSongId} onChange={onSongSelect}>
          {songLibrary.map((entry) => (
            <option key={entry.id} value={entry.id}>
              {entry.imported ? 'Uploaded: ' : ''}{entry.title}
            </option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-3 gap-2">
        <button className="flex items-center justify-center gap-2 rounded-md bg-cyan-400 px-3 py-3 font-bold text-slate-950 shadow-lg shadow-cyan-950/40 transition hover:bg-cyan-300" onClick={onPlay}>
          <Play size={18} /> {isPlaying ? 'Restart' : 'Start'}
        </button>
        <button className="flex items-center justify-center gap-2 rounded-md bg-slate-800 px-3 py-3 font-bold text-slate-100 transition hover:bg-slate-700" onClick={onStop}>
          <Square size={18} /> Stop
        </button>
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md bg-slate-800 px-3 py-3 font-bold text-slate-100 transition hover:bg-slate-700">
          <Upload size={18} /> Import
          <input className="hidden" type="file" accept=".json,.mid,.midi,application/json,audio/midi" onChange={onUpload} />
        </label>
      </div>

      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3 rounded-md bg-white/6 px-3 py-3">
        <Gauge size={18} className="text-cyan-200" />
        <input className="range-thumb w-full" type="range" min="0.45" max="1.6" step="0.05" value={speed} onChange={(event) => onSpeedChange(Number(event.target.value))} />
        <span className="w-12 text-right text-sm font-bold">{speed.toFixed(2)}x</span>
      </div>

      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3 rounded-md bg-white/6 px-3 py-3">
        <Music size={18} className="text-fuchsia-200" />
        <input className="range-thumb w-full" type="range" min="-12" max="12" step="1" value={transpose} onChange={(event) => onTransposeChange(Number(event.target.value))} />
        <span className="w-16 text-right text-sm font-bold">{transpose > 0 ? `+${transpose}` : transpose} st</span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <button className={`flex items-center justify-center gap-2 rounded-md px-3 py-3 font-bold transition ${isRecording ? 'bg-rose-500 text-white shadow-lg shadow-rose-950/50' : 'bg-slate-800 text-slate-100 hover:bg-slate-700'}`} onClick={onRecordingToggle}>
          <Radio size={18} /> {isRecording ? 'Stop Rec' : 'Record'}
        </button>
        <button className="flex items-center justify-center gap-2 rounded-md bg-slate-800 px-3 py-3 font-bold text-slate-100 transition hover:bg-slate-700" onClick={onReplay}>
          <RotateCcw size={18} /> Replay
        </button>
        <button className={`flex items-center justify-center gap-2 rounded-md px-3 py-3 font-bold transition ${loopEnabled ? 'bg-fuchsia-400 text-slate-950' : 'bg-slate-800 text-slate-100 hover:bg-slate-700'}`} onClick={() => onLoopChange({ loopEnabled: !loopEnabled })}>
          <Repeat size={18} /> Loop
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 text-sm">
        <label className="rounded-md bg-white/6 p-3">
          <span className="mb-2 block text-xs uppercase tracking-[0.2em] text-slate-400">Loop in</span>
          <input className="w-full rounded-md border border-white/10 bg-slate-950 px-2 py-2 text-slate-100" type="number" min="0" max={Math.max(0, song.duration - 1)} step="0.5" value={loopStart} onChange={(event) => onLoopChange({ loopStart: Number(event.target.value) })} />
        </label>
        <label className="rounded-md bg-white/6 p-3">
          <span className="mb-2 block text-xs uppercase tracking-[0.2em] text-slate-400">Loop out</span>
          <input className="w-full rounded-md border border-white/10 bg-slate-950 px-2 py-2 text-slate-100" type="number" min="0.5" max={Math.max(1, song.duration)} step="0.5" value={loopEnd} onChange={(event) => onLoopChange({ loopEnd: Number(event.target.value) })} />
        </label>
      </div>

      <div className="grid grid-cols-4 gap-2">
        <Metric label="Accuracy" value={`${score.accuracy}%`} />
        <Metric label="Hits" value={score.hits} />
        <Metric label="Streak" value={score.streak} />
        <Metric label="Notes" value={`${playableNotes}/${song.notes.length}`} />
      </div>

      <div className="flex min-h-0 flex-1 flex-col rounded-md bg-white/6 p-3">
        <div className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-200">
          <Music size={16} className="text-cyan-200" /> Keyboard map
        </div>
        <p className="text-xs leading-5 text-slate-300">
          Start the guide, then play the falling notes yourself. Missed notes stay silent.
        </p>
      </div>
    </section>
  );
}

function Metric({ label, value }) {
  return (
    <div className="rounded-md bg-white/7 px-3 py-2">
      <p className="text-xs uppercase tracking-[0.18em] text-slate-400">{label}</p>
      <p className="text-xl font-black text-white">{value}</p>
    </div>
  );
}
