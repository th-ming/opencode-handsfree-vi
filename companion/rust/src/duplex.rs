//! Companion-owned audio primitives: energy/ZCR VAD (Silero-compatible
//! frame interface: 30ms frames -> speech probability) and NLMS echo
//! canceller (WebRTC-APM-style reference subtraction, dependency-free).
pub struct Vad { floor: f64, hangover: u32 }
impl Vad {
    pub fn new() -> Self { Self { floor: 0.001, hangover: 0 } }
    /// Returns speech probability 0..1 for one frame of mono f32 samples.
    pub fn probability(&mut self, frame: &[f32]) -> f64 {
        if frame.is_empty() { return 0.0; }
        let rms = (frame.iter().map(|s| (*s as f64).powi(2)).sum::<f64>() / frame.len() as f64).sqrt();
        let zcr = frame.windows(2).filter(|w| (w[0] < 0.0) != (w[1] < 0.0)).count() as f64 / frame.len() as f64;
        if rms < self.floor * 2.0 { self.floor = self.floor * 0.95 + rms * 0.05; }
        let snr = rms / self.floor.max(1e-6);
        let mut p = ((snr - 2.0) / 6.0).clamp(0.0, 1.0);
        if zcr > 0.35 { p *= 0.5; } // hiss/noise, not voice
        if p > 0.5 { self.hangover = 10; } else if self.hangover > 0 { self.hangover -= 1; p = p.max(0.6); }
        p
    }
}
pub struct EchoCanceller { taps: Vec<f64>, history: Vec<f64>, mu: f64 }
impl EchoCanceller {
    pub fn new(taps: usize) -> Self { Self { taps: vec![0.0; taps], history: vec![0.0; taps], mu: 0.3 } }
    /// Subtract estimated speaker echo (reference) from mic sample; NLMS adapt.
    pub fn process(&mut self, mic: f64, reference: f64) -> f64 {
        self.history.rotate_right(1); self.history[0] = reference;
        let est: f64 = self.taps.iter().zip(&self.history).map(|(t, h)| t * h).sum();
        let err = mic - est;
        let power: f64 = self.history.iter().map(|h| h * h).sum::<f64>() + 1e-6;
        for (t, h) in self.taps.iter_mut().zip(&self.history) { *t += self.mu * err * h / power; }
        err
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test] fn vad_detects_voice_over_silence() {
        let mut v = Vad::new();
        for _ in 0..20 { v.probability(&vec![0.001f32; 480]); }
        let voice: Vec<f32> = (0..480).map(|i| 0.3 * (i as f32 * 0.1).sin()).collect();
        assert!(v.probability(&voice) > 0.5);
    }
    #[test] fn aec_reduces_echo() {
        let mut a = EchoCanceller::new(32);
        let mut last = 0.0;
        for i in 0..4000 { let r = (i as f64 * 0.05).sin() * 0.5; last = a.process(r * 0.8, r); }
        assert!(last.abs() < 0.1, "residual {last}");
    }
}
