# SayListen
Just SAY. It LISTENS.

Just listen starts a silent transcript. Reply to me responds to the next message sent. Both modes use one editable draft. Tap Talk, speak, pause or tap Done, then edit and send. Resume adds words. Clear chat removes the conversation and returns to silent mode.

Browser dictation may process speech online. English Whisper Tiny runs locally as a fallback (about 40 MB). Voice takes are limited to two minutes. No chat history is saved by the app. Themes and model downloads may be cached.

Replies combine contextual patterns with browser AI when available or Qwen2.5-0.5B-Instruct in a worker. The latter requires a roughly 550 MB download on first use. During loading or on unsupported devices responses are rule-based. Responses can be wrong. No emergency monitoring is provided.

Serve this directory on HTTPS or use python -m http.server 8000 on localhost.
