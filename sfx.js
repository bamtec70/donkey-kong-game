// Donkey Kong arcade remake v4 - layered arcade synthesis, written from scratch.
// Instruments: 2-operator FM bells and brass, wavetable pulses, triangle/sine bass,
// filtered noise drums and cymbals. Original melodies. No samples, no ROM data.
(function(global){
  "use strict";
  var ctx = null, master = null, comp = null, musicBus = null, sfxBus = null;
  var muted = false;
  var waves = {};
  var bgmTimer = null, bgmMode = null, bgmStep = 0, nextNoteTime = 0;
  var bgmNodes = [];

  function pulseWave(c, duty){
    var n = 32, real = new Float32Array(n), imag = new Float32Array(n);
    for (var k = 1; k < n; k++) imag[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
    return c.createPeriodicWave(real, imag);
  }
  function brassWave(c){
    var n = 24, real = new Float32Array(n), imag = new Float32Array(n);
    var amps = [0, 1, 0.72, 0.55, 0.32, 0.22, 0.14, 0.08, 0.05, 0.03];
    for (var k = 1; k < amps.length; k++) imag[k] = amps[k];
    return c.createPeriodicWave(real, imag);
  }

  function ensure(){
    if (muted) return null;
    if (!ctx) {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 6;
      comp.attack.value = 0.003; comp.release.value = 0.18;
      master = ctx.createGain(); master.gain.value = 0.62;
      master.connect(comp); comp.connect(ctx.destination);
      musicBus = ctx.createGain(); musicBus.gain.value = 0.72; musicBus.connect(master);
      sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
      waves.p25 = pulseWave(ctx, 0.25);
      waves.p125 = pulseWave(ctx, 0.125);
      waves.brass = brassWave(ctx);
    }
    if (ctx.state === "suspended") { try { ctx.resume(); } catch(e){} }
    return ctx;
  }

  function env(g, t0, dur, vol, atk, dec, sus, rel){
    atk = atk === undefined ? 0.006 : atk;
    dec = dec === undefined ? 0.08 : dec;
    sus = sus === undefined ? 0.55 : sus;
    rel = rel === undefined ? 0.06 : rel;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + atk);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol * sus), t0 + atk + dec);
    var endT = t0 + Math.max(dur, atk + dec + 0.02);
    g.gain.setValueAtTime(Math.max(0.0001, vol * sus), Math.max(t0 + atk + dec, endT - rel));
    g.gain.exponentialRampToValueAtTime(0.0001, endT);
    return endT;
  }

  function voice(freq, dur, opt){
    var c = ensure(); if (!c) return null;
    opt = opt || {};
    var t0 = (opt.at !== undefined) ? opt.at : c.currentTime;
    var o = c.createOscillator();
    if (opt.wave && waves[opt.wave]) o.setPeriodicWave(waves[opt.wave]);
    else o.type = opt.type || "triangle";
    o.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (opt.end) o.frequency.exponentialRampToValueAtTime(Math.max(20, opt.end), t0 + (opt.sweepTime || dur));
    var g = c.createGain();
    var endT = env(g, t0, dur, opt.vol === undefined ? 0.16 : opt.vol, opt.attack, opt.decay, opt.sustain, opt.release);
    var node = o;
    if (opt.lp) {
      var f = c.createBiquadFilter();
      f.type = "lowpass"; f.Q.value = opt.q || 0.8;
      f.frequency.setValueAtTime(opt.lp, t0);
      if (opt.lpEnd) f.frequency.exponentialRampToValueAtTime(opt.lpEnd, t0 + dur);
      node.connect(f); node = f;
    }
    if (opt.vib) {
      var lfo = c.createOscillator(); var lg = c.createGain();
      lfo.frequency.value = opt.vibRate || 5.5; lg.gain.value = opt.vib;
      lfo.connect(lg); lg.connect(o.frequency);
      lfo.start(t0); lfo.stop(endT + 0.05);
    }
    node.connect(g);
    g.connect(opt.music ? musicBus : sfxBus);
    o.start(t0); o.stop(endT + 0.03);
    if (opt.music) bgmNodes.push(o);
    return o;
  }

  // 2-operator FM. ratio and index shape the timbre.
  function fm(freq, dur, opt){
    var c = ensure(); if (!c) return;
    opt = opt || {};
    var t0 = (opt.at !== undefined) ? opt.at : c.currentTime;
    var car = c.createOscillator();
    var mod = c.createOscillator();
    var mg = c.createGain();
    car.type = "sine"; mod.type = "sine";
    car.frequency.setValueAtTime(Math.max(20, freq), t0);
    mod.frequency.setValueAtTime(Math.max(20, freq * (opt.ratio || 2)), t0);
    var idx = (opt.index === undefined ? 1.6 : opt.index) * freq;
    mg.gain.setValueAtTime(idx, t0);
    mg.gain.exponentialRampToValueAtTime(Math.max(1, idx * (opt.indexEnd === undefined ? 0.25 : opt.indexEnd)), t0 + dur);
    mod.connect(mg); mg.connect(car.frequency);
    var g = c.createGain();
    var endT = env(g, t0, dur, opt.vol === undefined ? 0.12 : opt.vol, opt.attack, opt.decay, opt.sustain, opt.release);
    car.connect(g);
    g.connect(opt.music ? musicBus : sfxBus);
    car.start(t0); mod.start(t0);
    car.stop(endT + 0.03); mod.stop(endT + 0.03);
    if (opt.music) { bgmNodes.push(car); bgmNodes.push(mod); }
  }

  function noiseHit(dur, vol, opt){
    var c = ensure(); if (!c) return;
    opt = opt || {};
    var t0 = (opt.at !== undefined) ? opt.at : c.currentTime;
    var len = Math.max(1, Math.floor(c.sampleRate * (dur + 0.02)));
    var buf = c.createBuffer(1, len, c.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    var src = c.createBufferSource(); src.buffer = buf;
    var f = c.createBiquadFilter();
    f.type = opt.filter || "bandpass"; f.Q.value = opt.q || 1.1;
    f.frequency.setValueAtTime(opt.freq || 900, t0);
    if (opt.freqEnd) f.frequency.exponentialRampToValueAtTime(opt.freqEnd, t0 + dur);
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + (opt.attack || 0.002));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(opt.music ? musicBus : sfxBus);
    src.start(t0); src.stop(t0 + dur + 0.02);
    if (opt.music) bgmNodes.push(src);
  }

  function drum(at, f0, f1, dur, vol, noiseVol, noiseFreq, music){
    voice(f0, dur, { type: "sine", end: f1, sweepTime: dur * 0.8, vol: vol, attack: 0.002, decay: dur * 0.5, sustain: 0.25, release: dur * 0.4, at: at, music: !!music });
    if (noiseVol) noiseHit(Math.min(0.07, dur), noiseVol, { at: at, freq: noiseFreq || 1600, filter: "bandpass", q: 0.8, music: !!music });
  }

  function stopBgm(){
    if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
    bgmMode = null;
    var c = ctx;
    if (c) {
      var now = c.currentTime;
      for (var i = 0; i < bgmNodes.length; i++) { try { bgmNodes[i].stop(now + 0.02); } catch(e){} }
    }
    bgmNodes = [];
  }

  var N = { C2:65.41, D2:73.42, Eb2:77.78, E2:82.41, F2:87.31, G2:98.0, Gb2:92.50, Ab2:103.83, A2:110.0, Bb2:116.54, B2:123.47,
    C3:130.81, D3:146.83, Eb3:155.56, E3:164.81, F3:174.61, G3:196.0, Ab3:207.65, A3:220.0, Bb3:233.08, B3:246.94,
    C4:261.63, D4:293.66, Eb4:311.13, E4:329.63, F4:349.23, G4:392.0, Ab4:415.30, A4:440.0, Bb4:466.16, B4:493.88,
    C5:523.25, D5:587.33, Eb5:622.25, E5:659.25, F5:698.46, G5:783.99, A5:880.0, Bb5:932.33, B5:987.77, C6:1046.5, D6:1174.7, E6:1318.5 };

  // Original stage grooves, 16 steps. lead, harmony, bass.
  var GROOVES = {
    1: { step: 0.122,
      lead: ["E4","G4","B4","G4", "A4","G4","E4","D4", "E4","G4","B4","D5", "C5","B4","A4","G4"],
      harm: ["B3","D4","G4","D4", "E4","D4","B3","A3", "B3","D4","G4","A4", "G4","G4","E4","D4"],
      bass: ["E2","B2","E3","B2", "A2","E3","A2","E3", "C3","G2","C3","G2", "D3","A2","B2","B2"],
      kick: [1,0,0,0, 1,0,0,1, 1,0,0,0, 1,0,1,0] },
    2: { step: 0.116,
      lead: ["A4","C5","E5","C5", "D5","C5","A4","G4", "F4","A4","C5","E5", "D5","C5","B4","A4"],
      harm: ["E4","G4","A4","G4", "A4","G4","E4","D4", "C4","E4","G4","A4", "A4","G4","G4","E4"],
      bass: ["A2","E3","A2","E3", "D3","A2","D3","A2", "F2","C3","F2","C3", "E3","B2","E3","G2"],
      kick: [1,0,0,1, 1,0,0,0, 1,0,0,1, 1,0,1,0] },
    3: { step: 0.120,
      lead: ["D4","F4","A4","C5", "Bb4","A4","F4","D4", "G4","Bb4","D5","Bb4", "A4","G4","F4","E4"],
      harm: ["A3","C4","F4","G4", "F4","F4","C4","A3", "D4","F4","A4","F4", "F4","D4","C4","C4"],
      bass: ["D3","A2","D3","F2", "G2","D3","G2","A2", "Bb2","F3","Bb2","F3", "A2","E3","A2","C3"],
      kick: [1,0,0,0, 1,0,1,0, 1,0,0,0, 1,0,0,1] },
    4: { step: 0.110,
      lead: ["C5","Bb4","Ab4","G4", "Ab4","Bb4","C5","Eb5", "D5","C5","Bb4","Ab4", "G4","Ab4","Bb4","G4"],
      harm: ["G4","G4","Eb4","Eb4", "Eb4","G4","Ab4","G4", "Bb4","Ab4","G4","Eb4", "Eb4","Eb4","G4","Eb4"],
      bass: ["C3","G2","C3","Eb3", "Ab2","Eb3","Ab2","G2", "F2","C3","F2","Ab2", "G2","D3","G2","B2"],
      kick: [1,0,1,0, 1,0,0,1, 1,0,1,0, 1,0,1,1] }
  };
  var HAMMER = { step: 0.086,
    lead: ["G4","Bb4","D5","G5", "F5","D5","Bb4","D5", "Eb5","G5","Bb5","G5", "F5","Eb5","D5","Bb4"],
    harm: ["D4","G4","Bb4","D5", "D5","Bb4","G4","Bb4", "Bb4","Eb5","G5","Eb5", "D5","Bb4","Bb4","G4"],
    bass: ["G2","D3","G2","D3", "Bb2","F3","Bb2","F3", "Eb3","Bb2","Eb3","Bb2", "D3","A2","D3","G2"] };

  function playStep(kind, at){
    var i = bgmStep % 16;
    if (kind === "hammer") {
      fm(N[HAMMER.lead[i]], HAMMER.step * 0.85, { at: at, ratio: 1, index: 1.1, indexEnd: 0.3, vol: 0.11, music: true, attack: 0.004, decay: 0.04, sustain: 0.45 });
      voice(N[HAMMER.harm[i]], HAMMER.step * 0.8, { wave: "p25", vol: 0.045, lp: 2800, at: at, music: true });
      fm(N[HAMMER.bass[i]], HAMMER.step * 0.9, { at: at, ratio: 1, index: 0.6, vol: 0.16, music: true, attack: 0.003, decay: 0.06, sustain: 0.4 });
      if (i % 2 === 1) noiseHit(0.02, 0.025, { at: at, freq: 6000, filter: "bandpass", q: 1.2, music: true });
      if (i % 4 === 0) drum(at, 140, 55, 0.08, 0.16, 0.03, 700, true);
      return;
    }
    var g = GROOVES[kind] || GROOVES[1];
    var l = g.lead[i], h = g.harm[i], b = g.bass[i];
    if (l) {
      fm(N[l], g.step * 1.35, { at: at, ratio: 2, index: 1.4, indexEnd: 0.2, vol: 0.12, music: true, attack: 0.006, decay: 0.07, sustain: 0.5, release: 0.05 });
      voice(N[l], g.step * 1.1, { wave: "brass", vol: 0.035, lp: 2400, lpEnd: 1400, at: at, music: true, vib: 2.5, vibRate: 5 });
    }
    if (h) voice(N[h], g.step * 1.2, { wave: "p25", vol: 0.04, lp: 2200, lpEnd: 1200, at: at, music: true, decay: 0.06, sustain: 0.4 });
    if (b) {
      fm(N[b], g.step * 0.9, { at: at, ratio: 1, index: 0.8, indexEnd: 0.15, vol: 0.18, music: true, attack: 0.003, decay: 0.06, sustain: 0.42 });
      voice(N[b] * 2, g.step * 0.45, { type: "triangle", vol: 0.05, at: at, music: true });
    }
    if (i % 2 === 1) noiseHit(0.018, 0.022, { at: at, freq: 5200, filter: "bandpass", q: 1.3, music: true });
    if (g.kick[i]) drum(at, 130, 48, 0.09, 0.18, 0.025, 600, true);
    if (i === 4 || i === 12) noiseHit(0.06, 0.05, { at: at, freq: 1800, filter: "bandpass", q: 0.7, music: true });
  }

  function scheduler(){
    var c = ctx; if (!c || !bgmMode || muted) return;
    var stepDur = bgmMode === "hammer" ? HAMMER.step : (GROOVES[bgmMode] || GROOVES[1]).step;
    var guard = 0;
    while (nextNoteTime < c.currentTime + 0.14 && guard < 8) {
      if (nextNoteTime < c.currentTime) nextNoteTime = c.currentTime + 0.01;
      playStep(bgmMode, nextNoteTime);
      nextNoteTime += stepDur;
      bgmStep++;
      guard++;
    }
  }

  function startBgm(kind){
    if (bgmMode === kind) return;
    stopBgm();
    if (muted) return;
    var c = ensure(); if (!c) return;
    bgmMode = kind; bgmStep = 0;
    nextNoteTime = c.currentTime + 0.03;
    scheduler();
    bgmTimer = setInterval(scheduler, 30);
  }

  function phrase(notes, at0, beat, opt){
    opt = opt || {};
    var t = at0;
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      var d = n[1] * beat;
      if (n[0]) {
        fm(N[n[0]], d * 0.92, { at: t, ratio: opt.ratio || 2, index: opt.index || 1.5, indexEnd: 0.25, vol: opt.vol || 0.12, music: false, attack: 0.005, decay: 0.06, sustain: 0.5 });
        if (opt.harmony) fm(N[n[0]] * opt.harmony, d * 0.9, { at: t, ratio: 1, index: 0.7, vol: (opt.vol || 0.12) * 0.4 });
      }
      t += d;
    }
    return t;
  }
  function bassline(notes, at0, beat, vol){
    var t = at0;
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (n[0]) fm(N[n[0]], n[1] * beat * 0.9, { at: t, ratio: 1, index: 0.7, vol: vol || 0.16, attack: 0.003, decay: 0.08, sustain: 0.45 });
      t += n[1] * beat;
    }
  }

  global.SFX = {
    unlock: function(){ ensure(); },
    isMuted: function(){ return muted; },
    setMuted: function(m){
      muted = !!m;
      if (muted) stopBgm();
      if (master) master.gain.value = muted ? 0 : 0.62;
    },
    stopBgm: stopBgm,
    stopAll: function(){ stopBgm(); },
    startStageBgm: function(board){ startBgm(board); },
    startHammerBgm: function(){ startBgm("hammer"); },

    playWalk: function(alt){
      var c = ensure(); if (!c) return;
      var t = c.currentTime;
      drum(t, alt ? 190 : 230, alt ? 80 : 100, 0.05, 0.34, 0.08, 1200, false);
      fm(alt ? 420 : 520, 0.035, { at: t, ratio: 3, index: 0.8, vol: 0.08 });
    },
    playClimb: function(alt){
      var c = ensure(); if (!c) return;
      var t = c.currentTime;
      noiseHit(0.035, 0.16, { at: t, freq: alt ? 1600 : 2100, freqEnd: 800, q: 2.2 });
      fm(alt ? 310 : 370, 0.045, { at: t, ratio: 2, index: 1.2, vol: 0.16 });
    },
    playJump: function(){
      var c = ensure(); if (!c) return;
      var t = c.currentTime;
      voice(240, 0.16, { wave: "brass", end: 620, sweepTime: 0.13, vol: 0.11, lp: 1600, lpEnd: 3000, at: t });
      fm(200, 0.18, { at: t, ratio: 1, index: 1.2, vol: 0.1 });
      voice(200, 0.16, { type: "triangle", end: 540, sweepTime: 0.14, vol: 0.08, at: t + 0.01 });
    },
    playStomp: function(){
      var c = ensure(); if (!c) return;
      var t = c.currentTime;
      drum(t, 140, 32, 0.24, 0.42, 0.16, 420, false);
      voice(68, 0.26, { type: "sine", end: 28, vol: 0.22, at: t });
      noiseHit(0.14, 0.14, { at: t, freq: 280, filter: "lowpass" });
    },
    playRoar: function(){
      var c = ensure(); if (!c) return;
      var t = c.currentTime;
      fm(150, 0.28, { at: t, ratio: 0.5, index: 3.2, indexEnd: 0.8, vol: 0.16 });
      voice(120, 0.32, { type: "sawtooth", end: 55, vol: 0.1, lp: 700, lpEnd: 260, at: t, vib: 10, vibRate: 14 });
      noiseHit(0.28, 0.07, { at: t + 0.04, freq: 450, filter: "bandpass", q: 0.9 });
    },
    playTeaserClimb: function(){
      var c = ensure(); if (!c) return;
      var t = c.currentTime + 0.02;
      phrase([["D4",1],["F4",1],["A4",1],["D5",2], ["C5",1],["A4",1],["F4",1],["E4",2], ["D4",1],["F4",1],["G4",1],["Bb4",2], [0,1],["A4",1],["C5",1],["D5",3]], t, 0.14, { vol: 0.12, harmony: 1.5 });
      bassline([["D3",2],["A2",2],["D3",2],["A2",2], ["Bb2",2],["F2",2],["C3",2],["D3",3]], t, 0.14, 0.16);
    },
    playHowHigh: function(){
      var c = ensure(); if (!c) return;
      var t = c.currentTime + 0.02;
      phrase([["F4",1],["A4",1],["C5",1],["F5",2], [0,0.5],["C5",1],["F5",3]], t, 0.11, { vol: 0.13, harmony: 1.25 });
      bassline([["F2",2],["C3",2],["F2",1.5],["C3",1],["F2",3]], t, 0.11, 0.16);
    },
    playBarrelJump: function(){
      var c = ensure(); if (!c) return;
      phrase([["G5",1],["B5",1],["D6",2]], c.currentTime, 0.05, { vol: 0.1, ratio: 3, index: 1.2 });
    },
    playPrize: function(){
      var c = ensure(); if (!c) return;
      phrase([["E5",1],["G5",1],["B5",1],["E6",1],["B5",2]], c.currentTime, 0.055, { vol: 0.1, ratio: 3, index: 1.4, harmony: 0.5 });
    },
    playRivet: function(){
      var c = ensure(); if (!c) return;
      var t = c.currentTime;
      fm(520, 0.09, { at: t, ratio: 3.5, index: 2.2, vol: 0.12 });
      voice(900, 0.08, { type: "triangle", end: 1400, vol: 0.08, at: t + 0.03 });
      noiseHit(0.03, 0.06, { at: t, freq: 3500, filter: "bandpass" });
    },
    playSmash: function(){
      var c = ensure(); if (!c) return;
      var t = c.currentTime;
      noiseHit(0.1, 0.24, { at: t, freq: 1400, freqEnd: 350, q: 0.8 });
      drum(t, 160, 42, 0.12, 0.28, 0.06, 500, false);
      phrase([["D5",1],["A5",1],["D6",2]], t + 0.04, 0.05, { vol: 0.09 });
    },
    playSpring: function(){
      var c = ensure(); if (!c) return;
      var t = c.currentTime;
      fm(180, 0.12, { at: t, ratio: 1.5, index: 2.4, vol: 0.14 });
      voice(180, 0.12, { type: "sine", end: 720, vol: 0.12, at: t, vib: 24, vibRate: 18 });
      voice(680, 0.1, { type: "triangle", end: 240, vol: 0.08, at: t + 0.1 });
    },
    playDeath: function(){
      stopBgm();
      var c = ensure(); if (!c) return;
      var t = c.currentTime + 0.02;
      phrase([["C5",1],["B4",1],["Bb4",1],["A4",1], ["Ab4",1.2],["G4",1.2],["F4",1.4],["Eb4",1.6],["C4",2.6]], t, 0.1, { vol: 0.11, ratio: 1, index: 1.1 });
      bassline([["Ab2",4],["F2",4],["C2",5]], t + 0.4, 0.1, 0.14);
      drum(t + 1.25, 110, 32, 0.26, 0.28, 0.07, 380, false);
    },
    playStageClear: function(){
      stopBgm();
      var c = ensure(); if (!c) return;
      var t = c.currentTime + 0.02;
      phrase([["F4",1],["A4",1],["C5",1],["F5",2], [0,1],["C5",1],["F5",1],["A5",3]], t, 0.1, { vol: 0.12, harmony: 1.5 });
      bassline([["F2",2],["C3",2],["A2",2],["F2",4]], t, 0.1, 0.16);
      for (var k = 0; k < 6; k++) {
        noiseHit(0.03, 0.06, { at: t + 1.35 + k * 0.2, freq: (k % 2) ? 1600 : 2100, freqEnd: 800, q: 2.2 });
        fm((k % 2) ? 310 : 370, 0.04, { at: t + 1.35 + k * 0.2, ratio: 2, index: 1, vol: 0.06 });
      }
    },
    playKongFall: function(){
      stopBgm();
      var c = ensure(); if (!c) return;
      var t = c.currentTime + 0.02;
      for (var k = 0; k < 5; k++) drum(t + 0.66 + k * 0.43, 120, 36, 0.16, 0.26, 0.1, 600, false);
      voice(760, 1.2, { type: "sine", end: 120, vol: 0.1, at: t + 2.5, vib: 7, vibRate: 6 });
      fm(500, 1.1, { at: t + 2.5, ratio: 1, index: 1.4, vol: 0.06 });
      drum(t + 3.75, 130, 28, 0.32, 0.42, 0.2, 320, false);
      phrase([["F4",1],["F4",1],["A4",1.3],["C5",1.3], ["A4",1.1],["C5",1.1],["F5",4]], t + 4.3, 0.1, { vol: 0.12, harmony: 1.5 });
      bassline([["F2",2],["C3",2.6],["A2",2.2],["F2",4]], t + 4.3, 0.1, 0.16);
    },
    playExtraLife: function(){
      var c = ensure(); if (!c) return;
      phrase([["C5",1],["E5",1],["G5",1],["C6",1],["G5",1],["E6",3]], c.currentTime, 0.06, { vol: 0.1, ratio: 3, index: 1.3 });
    }
  };
})(window);
