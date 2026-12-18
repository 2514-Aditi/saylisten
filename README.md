# SayListen

Just SAY. It LISTENS.

A full-screen chat with one composer for text and voice. Tap Talk and choose live text or on-device English dictation. Pause or Done leaves an editable draft. Resume appends to the draft. Only the arrow sends dictated messages. Dictation takes are limited to two minutes. Optional on-device speech transcription downloads Whisper Tiny English from Hugging Face on first use. Listen only shows sound levels without transcription. Just listen silences regular replies.

## Replies

Basic replies match common feelings and simple questions locally. Browser AI uses the built-in LanguageModel API where available. The optional Local AI download runs Qwen2.5-0.5B-Instruct with Transformers.js in a Web Worker. Allow about 550 MB for the initial download and sufficient memory. Models can make mistakes. This is a listening companion with no emergency monitoring.

## Privacy

Conversation text lives in the tab. Clear chat removes it. Theme preferences persist and the browser may cache model files. Browser dictation may process audio online.

## Run

Serve this directory over HTTPS or run `python -m http.server 8000` and open http://localhost:8000. No build or API key is required.
