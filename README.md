# Heartbeat BPM Tracker Demo

A tiny, no-build web app that estimates heartbeats per minute (BPM) from user taps.

## Run locally

```bash
python3 -m http.server 8000
```

Then open: <http://localhost:8000>

## Showcase the demo

1. Click **Showcase Demo** to auto-play a sample 72 BPM session.
2. Watch the estimated BPM, zone label, and session history update.
3. Click **Start New Session** and tap manually (or press **Space**) with each felt heartbeat.
4. Refresh the page to confirm previous sessions are remembered.

## Notes

- Session history is stored in browser `localStorage` under `bpm-tracker-session-history`.
- Accidental taps less than 250 ms apart are ignored to reduce double-click noise.
- This is a reference tool and not a medical diagnostic device.
