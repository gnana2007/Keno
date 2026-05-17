# Song formats

The app loads `.json`, `.mid`, and `.midi` files.

JSON songs use seconds for `time` and `duration`:

```json
{
  "title": "My song",
  "artist": "Practice",
  "bpm": 100,
  "notes": [
    { "note": "C4", "time": 0, "duration": 0.5 },
    { "note": "E4", "time": 0.5, "duration": 0.5 }
  ]
}
```

MIDI files are parsed with `@tonejs/midi` in the browser. Notes outside the A-Z keyboard range still appear in the import, but only mapped notes become guided playable notes.
