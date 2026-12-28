# Toward Muse-level continuous dialogue

Goal: say "hey opencode" -> OpenCode opens -> speak a command -> agent works
with tools -> reply is spoken -> keep talking, interrupt anytime.

## Latency budget (voice-to-voice, target < 1s perceived)

| Stage | Muse-class | This plugin today | Gap |
|---|---|---|---|
| Wake word | always-on on-device | companion (Win Speech / Rust) opens app, cannot press in-app button | host API |
| Endpointing | semantic turn model ~150-300ms | adaptive silence 650-1200ms (this change) | partial transcripts |
| STT | streaming partials ~50ms | whole-utterance whisper/cloud | streaming ASR |
| Agent first token | 150-400ms | depends on model (Kilo free: tens of seconds) | fast model |
| TTS first audio | 100-200ms streaming | chunked, 60-180 char first chunk, prefetch | streaming TTS |
| Barge-in | full-duplex + AEC | duck instantly, stop after 350ms voice, echo guard | AEC |

## Architecture choices

1. **Streaming cascade (recommended, open/free):** Silero VAD (MIT) +
   streaming ASR (sherpa-onnx zipformer / whisper.cpp server) + OpenCode agent
   (tools stay) + streaming TTS (VieNeu-TTS local command / cloud). Tuned
   cascades reach ~400-800ms voice-to-voice and keep tool use controllable.
2. **Native speech-to-speech (Gemini Live free tier / OpenAI Realtime):**
   most natural turn-taking, but closed, metered, audio leaves the machine,
   and the voice model must delegate coding work back to OpenCode — two
   brains to keep in sync. Optional mode, not the default.
3. **Local full-duplex (Moshi etc.):** ~200ms but heavy GPU, weak Vietnamese,
   no OpenCode tools. Not viable on a busy Windows laptop.

## Roadmap

- [x] Wake companion opens Desktop/CLI/web; wake gate + ack in plugin
- [x] Adaptive endpointing + faster barge-in (this change)
- [ ] Streaming partial transcripts into captions; speculative send on
      stable partial (needs host streaming capture or companion-side ASR)
- [ ] Companion-side Silero VAD + openWakeWord so "hey opencode" also
      starts conversation mode (needs host deep-link/API to press the button)
- [ ] AEC: WebRTC APM in companion, or headphones guidance; echo guard is
      the interim mitigation
- [ ] Thinking filler: short spoken ack when agent run exceeds ~2s
- [ ] Optional Gemini Live mode delegating tasks to OpenCode session

Honest limit: inside the Desktop plugin host, capture returns whole buffers
and there is no AEC/streaming API, so true full-duplex needs the companion
process to own audio. The cascade above is the lightest path that keeps
OpenCode tools, Vietnamese, free and open source.
