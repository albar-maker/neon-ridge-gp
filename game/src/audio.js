// Sound: everything is synthesised with WebAudio, no audio files. Engine hum follows speed.
export function makeAudio() {
  return { ctx: null, muted: false, engine: null, engineGain: null, master: null };
}

export function ensureAudio(a) {
  if (a.ctx || a.muted) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    a.ctx = new AC();
    a.master = a.ctx.createGain(); a.master.gain.value = 0.5; a.master.connect(a.ctx.destination);
    a.engine = a.ctx.createOscillator(); a.engine.type = 'sawtooth'; a.engine.frequency.value = 60;
    const filt = a.ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420;
    a.engineGain = a.ctx.createGain(); a.engineGain.gain.value = 0;
    a.engine.connect(filt); filt.connect(a.engineGain); a.engineGain.connect(a.master);
    a.engine.start();
  } catch { a.ctx = null; }
}

export function setMuted(a, m) {
  a.muted = m;
  if (a.master) a.master.gain.value = m ? 0 : 0.5;
  if (a.engineGain) a.engineGain.gain.value = m ? 0 : a.engineGain.gain.value;
}

export function engineSound(a, speed, boosting) {
  if (!a.ctx || a.muted || !a.engine) return;
  const t = a.ctx.currentTime;
  a.engine.frequency.setTargetAtTime(55 + Math.abs(speed) * 0.16 + (boosting ? 40 : 0), t, 0.08);
  a.engineGain.gain.setTargetAtTime(Math.abs(speed) > 20 ? 0.05 : 0.015, t, 0.1);
}

function blip(a, freq, dur, type, vol, slideTo) {
  if (!a.ctx || a.muted) return;
  const t = a.ctx.currentTime;
  const o = a.ctx.createOscillator(), g = a.ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(a.master); o.start(t); o.stop(t + dur + 0.02);
}

export function sfx(a, name) {
  if (!a.ctx || a.muted) return;
  if (name === 'count') blip(a, 440, 0.16, 'square', 0.18);
  else if (name === 'go') blip(a, 660, 0.4, 'square', 0.22, 990);
  else if (name === 'pickup') { blip(a, 880, 0.1, 'sine', 0.2); setTimeout(() => blip(a, 1320, 0.14, 'sine', 0.2), 70); }
  else if (name === 'coin') blip(a, 1568, 0.09, 'sine', 0.14, 2093);
  else if (name === 'crash') blip(a, 160, 0.25, 'sawtooth', 0.3, 60);
  else if (name === 'boost') blip(a, 300, 0.5, 'sawtooth', 0.2, 1200);
  else if (name === 'lap') { blip(a, 523, 0.12, 'sine', 0.2); setTimeout(() => blip(a, 784, 0.2, 'sine', 0.2), 110); }
  else if (name === 'finish') { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(a, f, 0.28, 'triangle', 0.22), i * 140)); }
  else if (name === 'eliminated') blip(a, 220, 0.5, 'sawtooth', 0.25, 90);
}
