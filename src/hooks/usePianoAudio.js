import { useCallback, useEffect, useRef, useState } from 'react';
import * as Tone from 'tone';

export function usePianoAudio() {
  const samplerRef = useRef(null);
  const synthRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const compressor = new Tone.Compressor(-18, 3).toDestination();
    const reverb = new Tone.Reverb({ decay: 2.7, wet: 0.24 }).connect(compressor);

    samplerRef.current = new Tone.Sampler({
      urls: {
        A0: 'A0.mp3',
        C1: 'C1.mp3',
        'D#1': 'Ds1.mp3',
        'F#1': 'Fs1.mp3',
        A1: 'A1.mp3',
        C2: 'C2.mp3',
        'D#2': 'Ds2.mp3',
        'F#2': 'Fs2.mp3',
        A2: 'A2.mp3',
        C3: 'C3.mp3',
        'D#3': 'Ds3.mp3',
        'F#3': 'Fs3.mp3',
        A3: 'A3.mp3',
        C4: 'C4.mp3',
        'D#4': 'Ds4.mp3',
        'F#4': 'Fs4.mp3',
        A4: 'A4.mp3',
        C5: 'C5.mp3',
        'D#5': 'Ds5.mp3',
        'F#5': 'Fs5.mp3',
        A5: 'A5.mp3',
        C6: 'C6.mp3',
        'D#6': 'Ds6.mp3',
        'F#6': 'Fs6.mp3',
        A6: 'A6.mp3',
      },
      release: 1,
      baseUrl: 'https://tonejs.github.io/audio/salamander/',
      onload: () => setReady(true),
    }).connect(reverb);

    synthRef.current = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle8' },
      envelope: { attack: 0.005, decay: 0.18, sustain: 0.42, release: 0.7 },
    }).connect(reverb);

    return () => {
      samplerRef.current?.dispose();
      synthRef.current?.dispose();
      reverb.dispose();
      compressor.dispose();
    };
  }, []);

  const ensureAudio = useCallback(async () => {
    if (Tone.context.state !== 'running') {
      await Tone.start();
    }
  }, []);

  const playNote = useCallback(async (note, duration = 0.7, velocity = 0.85, when) => {
    await ensureAudio();
    const instrument = ready ? samplerRef.current : synthRef.current;
    instrument?.triggerAttackRelease(note, duration, when, velocity);
  }, [ensureAudio, ready]);

  return { playNote, ready, ensureAudio };
}
