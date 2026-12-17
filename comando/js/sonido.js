// Comando Catracho · sonidos hechos con Web Audio (sin archivos de terceros).
// El programador puede cambiarlos por grabaciones con licencia libre (ver README).
export function crearSonido() {
  let ctx = null, maestro = null, ruido = null, zumbido = null, zumbidoJefe = null, activo = true;

  function iniciar() {
    if (ctx) { ctx.resume?.(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    maestro = ctx.createGain(); maestro.gain.value = activo ? 0.9 : 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6;
    maestro.connect(comp); comp.connect(ctx.destination);
    ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    zumbido = crearZumbido(150, 157, 700);
    zumbidoJefe = crearZumbido(72, 76, 300);
  }
  function crearZumbido(f1, f2, fb) {
    const g = ctx.createGain(); g.gain.value = 0;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = fb; bp.Q.value = 0.9;
    [f1, f2].forEach((f) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(bp); o.start(); });
    const lfo = ctx.createOscillator(); lfo.frequency.value = 7; const lg = ctx.createGain(); lg.gain.value = 12; lfo.connect(lg); lg.connect(bp.frequency); lfo.start();
    bp.connect(g); g.connect(maestro);
    return g;
  }
  const t = () => ctx.currentTime;
  function rafaga(dur, filtro, f0, f1, vol, q = 0.8, ret = 0) {
    const s = ctx.createBufferSource(); s.buffer = ruido;
    const f = ctx.createBiquadFilter(); f.type = filtro; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t() + ret); f.frequency.exponentialRampToValueAtTime(Math.max(f1, 20), t() + ret + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t() + ret); g.gain.exponentialRampToValueAtTime(vol, t() + ret + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t() + ret + dur);
    s.connect(f); f.connect(g); g.connect(maestro); s.start(t() + ret, Math.random()); s.stop(t() + ret + dur + 0.05);
  }
  function tono(tipo, f0, f1, dur, vol, ret = 0) {
    const o = ctx.createOscillator(); o.type = tipo;
    o.frequency.setValueAtTime(f0, t() + ret); o.frequency.exponentialRampToValueAtTime(Math.max(f1, 20), t() + ret + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t() + ret); g.gain.exponentialRampToValueAtTime(vol, t() + ret + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t() + ret + dur);
    o.connect(g); g.connect(maestro); o.start(t() + ret); o.stop(t() + ret + dur + 0.05);
  }
  const ok = () => ctx && activo;

  return {
    iniciar,
    activar(on) { activo = on; if (maestro) maestro.gain.value = on ? 0.9 : 0; },
    disparo(arma) {
      if (!ok()) return;
      if (arma === 'pistola') { rafaga(0.18, 'lowpass', 5000, 400, 0.9); tono('sine', 160, 45, 0.12, 0.8); rafaga(0.35, 'bandpass', 900, 300, 0.12, 0.6, 0.05); }
      else if (arma === 'rifle') { rafaga(0.14, 'lowpass', 6500, 500, 0.85); tono('sine', 140, 40, 0.1, 0.75); rafaga(0.28, 'bandpass', 1100, 350, 0.1, 0.6, 0.04); }
      else if (arma === 'escopeta') { rafaga(0.42, 'lowpass', 3500, 120, 1.0); tono('sine', 110, 30, 0.25, 1.0); rafaga(0.6, 'bandpass', 600, 180, 0.18, 0.5, 0.07); }
      else { rafaga(0.12, 'highpass', 3000, 1200, 0.7); rafaga(0.5, 'lowpass', 4000, 150, 0.9); tono('sine', 120, 28, 0.3, 0.9); rafaga(1.1, 'bandpass', 700, 200, 0.14, 0.5, 0.15); }
    },
    vacio() { if (!ok()) return; tono('square', 2200, 1800, 0.025, 0.25); },
    recarga(dur) {
      if (!ok()) return;
      tono('square', 900, 600, 0.04, 0.2, 0.05); rafaga(0.06, 'bandpass', 2500, 1500, 0.25, 2, 0.08);
      rafaga(0.05, 'bandpass', 3000, 2000, 0.35, 2, dur * 0.6); tono('square', 1300, 800, 0.04, 0.25, dur * 0.6);
      rafaga(0.07, 'bandpass', 2000, 1200, 0.4, 2, dur * 0.9); tono('square', 700, 400, 0.05, 0.25, dur * 0.9);
    },
    explosion(fuerte = 1) { if (!ok()) return; rafaga(1.4 * fuerte, 'lowpass', 1400, 60, 1.0); tono('sine', 70, 22, 0.9 * fuerte, 1.0); rafaga(0.2, 'highpass', 4000, 2000, 0.3); },
    impacto() { if (!ok()) return; rafaga(0.06, 'bandpass', 3800, 2400, 0.35, 3); tono('triangle', 2600, 1900, 0.05, 0.15); },
    marca() { if (!ok()) return; tono('sine', 1900, 1700, 0.05, 0.25); },
    laser() { if (!ok()) return; tono('sawtooth', 1400, 260, 0.18, 0.22); },
    golpeJugador() { if (!ok()) return; tono('sine', 90, 40, 0.25, 0.9); rafaga(0.25, 'lowpass', 900, 120, 0.6); },
    agarrar() { if (!ok()) return; tono('sine', 660, 660, 0.1, 0.35); tono('sine', 990, 990, 0.16, 0.35, 0.09); rafaga(0.08, 'bandpass', 1500, 1000, 0.3, 1.5); },
    lanzar() { if (!ok()) return; rafaga(0.25, 'bandpass', 600, 1800, 0.25, 1); tono('square', 1200, 1100, 0.03, 0.2); },
    aviso() { if (!ok()) return; tono('sine', 520, 520, 0.14, 0.3); tono('sine', 780, 780, 0.2, 0.3, 0.15); },
    zumbidos(cerca, jefe) {
      if (!ctx) return;
      const v = activo ? cerca : 0;
      zumbido.gain.setTargetAtTime(v * 0.05, t(), 0.15);
      zumbidoJefe.gain.setTargetAtTime(activo ? jefe * 0.09 : 0, t(), 0.2);
    },
  };
}
