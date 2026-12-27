// All sound is made here with Web Audio: no files. Effects play on the phones, music on the big screen.
'use strict';
const Snd = (() => {
  let ac = null, out = null, noise = null, on = store.get('mute') !== true, tune = 0;
  const wake = () => {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* only on iPhone */ }
    if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC(); out = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = .9; out.connect(g).connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (ac.state !== 'running') ac.resume();
  };
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach((e) => addEventListener(e, wake, { passive: true }));
  const ready = () => ac && on && ac.state === 'running';
  // One tone, may slide from f to f2.
  const tone = (f, { at = 0, len = .15, type = 'triangle', vol = .2, f2 = 0 } = {}) => {
    if (!ready()) return; const s = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, s); if (f2) o.frequency.exponentialRampToValueAtTime(f2, s + len);
    g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + .012); g.gain.exponentialRampToValueAtTime(.0001, s + len); o.connect(g).connect(out); o.start(s); o.stop(s + len + .03);
  };
  // A burst of filtered noise: splash, snow, wind.
  const hiss = (f, { at = 0, len = .2, vol = .25, f2 = 0, q = .8, type = 'bandpass' } = {}) => {
    if (!ready()) return; const s = ac.currentTime + at, n = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noise; n.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, s); if (f2) b.frequency.exponentialRampToValueAtTime(f2, s + len);
    g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + .02); g.gain.exponentialRampToValueAtTime(.0001, s + len); n.connect(b).connect(g).connect(out); n.start(s, Math.random() * .5); n.stop(s + len + .03);
  };
  const run = (notes, step, o = {}) => notes.forEach((f, i) => f && tone(f, { at: i * step, len: step * 1.9, ...o }));
  const fx = {
    tap: () => tone(620, { len: .07, vol: .14 }),
    lock: () => run([440, 660], .07),
    good: () => { run([523, 659, 784, 1047], .08, { vol: .22 }); hiss(6000, { len: .3, vol: .05, at: .24 }); },
    bad: () => run([311, 262, 208], .14, { type: 'sawtooth', vol: .1 }),
    count: () => tone(440, { len: .2, vol: .25 }),
    go: () => { tone(880, { len: .55, vol: .28 }); tone(1320, { len: .5, vol: .12 }); },
    oar: () => { hiss(900, { len: .28, vol: .3, f2: 350 }); tone(180, { len: .1, vol: .1, f2: 120 }); },
    glide: () => hiss(3200, { len: .2, vol: .16, f2: 1500 }),
    turn: () => hiss(2400, { len: .22, vol: .2, f2: 900 }),
    swerve: () => hiss(1300, { len: .14, vol: .12, f2: 700 }),
    star: () => { run([988, 1319, 1976], .055, { vol: .18, type: 'square', len: .12 }); hiss(1500, { len: .6, vol: .14, f2: 5000 }); },
    crash: () => { tone(170, { len: .35, vol: .4, f2: 48 }); hiss(700, { len: .35, vol: .4, f2: 180, type: 'lowpass' }); },
    miss: () => tone(150, { len: .16, vol: .16, type: 'square', f2: 100 }),
    leap: () => { tone(280, { len: .35, vol: .2, f2: 900 }); hiss(900, { len: 1.1, vol: .16, f2: 2600 }); },
    snow: () => { hiss(1400, { len: .4, vol: .35, f2: 400 }); tone(110, { len: .2, vol: .3, f2: 55 }); },
    splash: () => { hiss(500, { len: .75, vol: .5, f2: 2600 }); tone(130, { len: .25, vol: .35, f2: 50 }); hiss(4200, { len: .7, vol: .12, at: .12, f2: 1500 }); },
    cheer: () => { hiss(1100, { len: 1.5, vol: .2, q: .5, f2: 1700 }); run([523, 659, 784, 1047, 784, 1047], .1, { vol: .2 }); },
    flap: () => hiss(700, { len: .2, vol: .2, f2: 1500 }),
    pass: () => run([660, 880], .06, { vol: .12 }),
    travel: () => run([392, 494, 587, 784], .13), ask: () => run([587, 784], .12), tick: () => tone(440, { len: .09, vol: .14 }),
    join: () => run([523, 784], .08), final: () => { run([523, 523, 523, 698, 880, 784, 880, 1047], .17, { vol: .22 }); hiss(1100, { len: 3, vol: .15, q: .5, at: .9 }); },
  };
  // Our own little polka: bass on the beat, accordion chords in between, a melody on top.
  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12), CH = { C: [48, 60, 64, 67], G: [43, 59, 62, 67], F: [41, 60, 65, 69], D: [50, 60, 62, 66] };
  const BARS = ['C', 'C', 'G', 'G', 'G', 'G', 'C', 'C', 'F', 'F', 'C', 'C', 'D', 'G', 'C', 'C'];
  const TOP = [[76, 0, 79, 76], [72, 0, 76, 0], [74, 77, 79, 77], [74, 0, 71, 0], [71, 74, 77, 74], [79, 0, 77, 0], [76, 74, 72, 74], [76, 0, 0, 0], [77, 0, 81, 77], [72, 0, 77, 0], [79, 76, 72, 76], [79, 0, 76, 0], [78, 74, 78, 81], [79, 77, 74, 71], [72, 76, 79, 76], [84, 0, 0, 0]];
  function music(yes) {
    clearInterval(tune); tune = 0; if (!yes) return; let i = 0, at = 0; const step = .102;
    tune = setInterval(() => {
      if (!ready()) { at = 0; return; } if (at < ac.currentTime) at = ac.currentTime + .06;
      while (at < ac.currentTime + .35) { const bar = Math.floor(i / 4) % 16, k = i % 4, c = CH[BARS[bar]], d = at - ac.currentTime;
        if (k === 0) tone(hz(c[0] - (bar % 2 ? 5 : 0)), { at: d, len: .2, vol: .16 }); if (k === 2) for (const n of c.slice(1)) tone(hz(n), { at: d, len: .1, vol: .035, type: 'sawtooth' }); if (k % 2 === 0) hiss(7000, { at: d, len: .04, vol: .03 });
        const m = TOP[bar][k]; if (m) { tone(hz(m), { at: d, len: .17, vol: .05, type: 'square' }); tone(hz(m) * 1.004, { at: d, len: .17, vol: .03, type: 'sawtooth' }); }
        i++; at += step; }
    }, 120);
  }
  return { play: (n) => fx[n]?.(), music, get on() { return on; }, set on(v) { on = v; store.set('mute', !v); }, get state() { return ac?.state; } };
})();
