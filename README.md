# SayListen

A browser-based listening companion with gentle scripted acknowledgements and quiet mode.

## GitHub Pages
1. Extract the ZIP. Upload the extracted files directly to the root of your GitHub repository on main. Keep index.html at the top level.
2. In Settings → Pages → Build and deployment, choose Deploy from a branch, main, / (root). Save.
3. Open the HTTPS address shown by Pages. Allow microphone access when prompted for voice mode.

## Local preview
Run `python -m http.server 8000` in this folder and open http://localhost:8000. On Windows you can use `py -m http.server 8000`.

No build, API keys or backend required. The split circle changes the palette and the moon toggles dark mode. Theme preferences use local storage. Session messages remain in memory. Browser speech recognition may send audio to a remote service and depends on browser support and permissions. Use Type instead when unavailable. This prototype provides no emergency monitoring.

Choose Listen only for local sound-level detection without transcription. Talk with captions uses browser speech recognition where supported. On Windows check Settings → Privacy and security → Microphone if access is blocked.
