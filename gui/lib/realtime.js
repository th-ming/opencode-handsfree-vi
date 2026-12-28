// Adaptive endpointing toward realtime dialogue: a fixed 1.2s silence timer
// is the largest controllable latency in the cascade. Long turns are almost
// always complete thoughts, so they end sooner; short turns keep more room
// for the user to continue. The user's silenceMs stays the upper bound.
function adaptiveSilenceMs(silenceMs, turnVoiceMs) {
    const base = Number.isFinite(silenceMs) && silenceMs > 0 ? silenceMs : 1200;
    const voice = Number.isFinite(turnVoiceMs) && turnVoiceMs > 0 ? turnVoiceMs : 0;
    let target = base;
    if (voice >= 4000) target = 650;
    else if (voice >= 2000) target = 800;
    else if (voice >= 600) target = 950;
    return Math.min(base, target);
}

// Barge-in: 600ms of voice to interrupt felt sluggish next to realtime
// assistants; ducking already starts on the first sound, so a shorter
// confirm window only decides when playback fully stops.
const BARGE_CONFIRM_MS = 350;

module.exports = { adaptiveSilenceMs, BARGE_CONFIRM_MS };
