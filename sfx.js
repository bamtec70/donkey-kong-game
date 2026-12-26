// Donkey Kong arcade remake - layered Web Audio synthesis, written from scratch.
// Voices: band-limited pulse waves (custom PeriodicWave), triangle/sine bass, filtered noise percussion,
// pitch-swept analog-style drums. No samples, no ROM data.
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
  function softWave(c){
    // rounded pulse: strong fundamental, gentle upper harmonics
    var n = 16, real = new Float32Array(n), imag = new Float32Array(n);
    var amps = [0, 1, 0.5, 0.33, 0.12, 0.08, 0.04, 0.03];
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
      comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 5;
      comp.attack.value = 0.003; comp.release.value = 0.15;
      master = ctx.createGain(); master.gain.value = 0.55;
      master.connect(comp); comp.connect(ctx.destination);
      musicBus = ctx.createGain(); musicBus.gain.value = 0.8; musicBus.connect(master);
      sfxBus = ctx.createGain(); sfxBus.gain.value = 1.0; sfxBus.connect(master);
      waves.p25 = pulseWave(ctx, 0.25);
      waves.p125 = pulseWave(ctx, 0.125);
      waves.p50 = pulseWave(ctx, 0.5);
      waves.soft = softWave(ctx);
    }
    if (ctx.state === "suspended") { try { ctx.resume(); } catch(e){} }
    return ctx;
  }

  // Generic voice. opt: {wave, type, vol, attack, decay, sustain, release, end, lp, lpEnd, vib, vibRate, dest, at}
  function voice(freq, dur, opt){
    var c = ensure(); if (!c) return null;
    opt = opt || {};
    var t0 = (opt.at !== undefined) ? opt.at : c.currentTime + (opt.delay || 0);
    var o = c.createOscillator();
    if (opt.wave && waves[opt.wave]) o.setPeriodicWave(waves[opt.wave]);
    else o.type = opt.type || "triangle";
    o.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (opt.end) o.frequency.exponentialRampToValueAtTime(Math.max(20, opt.end), t0 + (opt.sweepTime || dur));
    var g = c.createGain();
    var v = opt.vol === undefined ? 0.2 : opt.vol;
    var atk = opt.attack === undefined ? 0.004 : opt.attack;
    var dec = opt.decay === undefined ? 0.06 : opt.decay;
    var sus = opt.sustain === undefined ? 0.55 : opt.sustain;
    var rel = opt.release === undefined ? 0.05 : opt.release;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(v, t0 + atk);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, v * sus), t0 + atk + dec);
    var endT = t0 + Math.max(dur, atk + dec + 0.01);
    g.gain.setValueAtTime(Math.max(0.0001, v * sus), Math.max(t0 + atk + dec, endT - rel));
    g.gain.exponentialRampToValueAtTime(0.0001, endT);
    var node = o;
    if (opt.lp) {
      var f = c.createBiquadFilter();
      f.type = "lowpass"; f.Q.value = opt.q || 0.9;
      f.frequency.setValueAtTime(opt.lp, t0);
      if (opt.lpEnd) f.frequency.exponentialRampToValueAtTime(opt.lpEnd, t0 + dur);
      node.connect(f); node = f;
    }
    if (opt.vib) {
      var lfo = c.createOscillator(); var lg = c.createGain();
      lfo.frequency.value = opt.vibRate || 6; lg.gain.value = opt.vib;
      lfo.connect(lg); lg.connect(o.frequency);
      lfo.start(t0); lfo.stop(endT + 0.05);
    }
    node.connect(g);
    g.connect(opt.music ? musicBus : sfxBus);
    o.start(t0); o.stop(endT + 0.03);
    if (opt.music) { bgmNodes.push(o); if (bgmNodes.length > 64) bgmNodes.splice(0, 32); }
    return o;
  }

  function noiseHit(dur, vol, opt){
    var c = ensure(); if (!c) return;
    opt = opt || {};
    var t0 = (opt.at !== undefined) ? opt.at : c.currentTime + (opt.delay || 0);
    var len = Math.max(1, Math.floor(c.sampleRate * (dur + 0.02)));
    var buf = c.createBuffer(1, len, c.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    var src = c.createBufferSource(); src.buffer = buf;
    var f = c.createBiquadFilter();
    f.type = opt.filter || "bandpass"; f.Q.value = opt.q || 1.2;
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

  // Analog-style drum: sine body with fast downward pitch sweep + noise transient
  function drum(at, f0, f1, dur, vol, noiseVol, noiseFreq){
    voice(f0, dur, { type: "sine", end: f1, sweepTime: dur * 0.8, vol: vol, attack: 0.002, decay: dur * 0.5, sustain: 0.3, release: dur * 0.4, at: at, music: false });
    if (noiseVol) noiseHit(Math.min(0.06, dur), noiseVol, { at: at, freq: noiseFreq || 1800, filter: "bandpass", q: 0.8 });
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

  // Note helpers
  var N = { C2:65.41, D2:73.42, Eb2:77.78, E2:82.41, F2:87.31, G2:98.0, Gb2:92.50, Ab2:103.83, A2:110.0, Bb2:116.54, B2:123.47,
    C3:130.81, D3:146.83, Eb3:155.56, E3:164.81, F3:174.61, G3:196.0, Ab3:207.65, A3:220.0, Bb3:233.08, B3:246.94,
    C4:261.63, D4:293.66, Eb4:311.13, E4:329.63, F4:349.23, G4:392.0, Ab4:415.30, A4:440.0, Bb4:466.16, B4:493.88,
    C5:523.25, D5:587.33, Eb5:622.25, E5:659.25, F5:698.46, G5:783.99, A5:880.0, B5:987.77, C6:1046.5 };

  // Original stage grooves (composed for this remake): [bass, lead] per step, 0 = rest
  var GROOVES = {
    1: { step: 0.125, bass: ["C2",0,"C2","G2", "C2",0,"Bb2","G2", "C2",0,"C2","Eb2", "F2","Eb2","D2","G2"],
         lead: [0,0,"G4",0, 0,"Eb4",0,0, 0,0,"G4",0, "Bb4",0,"G4",0], hat: [0,1,0,1, 0,1,0,1, 0,1,0,1, 0,1,1,1] },
    2: { step: 0.118, bass: ["F2","F2",0,"C3", "Eb3",0,"C3",0, "D3","D3",0,"A2", "C3",0,"Bb2","C3"],
         lead: [0,"C5",0,0, 0,"A4",0,"C5", 0,"D5",0,0, 0,"C5",0,"A4"], hat: [1,0,1,0, 1,0,1,1, 1,0,1,0, 1,0,1,1] },
    3: { step: 0.122, bass: ["G2",0,"D3",0, "Eb3",0,"D3",0, "C3",0,"G2",0, "Bb2",0,"D3","Eb3"],
         lead: ["D5",0,0,"Bb4", 0,"G4",0,0, "C5",0,0,"G4", 0,"Eb5",0,"D5"], hat: [0,1,0,1, 0,1,0,1, 0,1,0,1, 0,1,0,1] },
    4: { step: 0.112, bass: ["C2","Eb2","F2","Gb2", "F2","Eb2","C2",0, "Ab2","C3","Eb3",0, "D3","C3","Bb2","G2"],
         lead: [0,0,"Eb5",0, 0,"D5",0,"C5", 0,0,"Eb5",0, "F5",0,"Eb5",0], hat: [1,1,0,1, 1,1,0,1, 1,1,0,1, 1,1,1,1] }
  };
  var HAMMER = { step: 0.088,
    lead: ["C5","E5","G5","E5", "D5","F5","A5","F5", "E5","G5","B5","G5", "F5","A5","G5","E5"],
    bass: ["C3",0,"G2",0, "D3",0,"A2",0, "E3",0,"B2",0, "F3",0,"G3",0] };

  function playStep(kind, at){
    if (kind === "hammer") {
      var hl = HAMMER.lead[bgmStep % 16], hb = HAMMER.bass[bgmStep % 16];
      voice(N[hl], HAMMER.step * 0.8, { wave: "p25", vol: 0.11, lp: 3200, lpEnd: 1600, at: at, music: true, decay: 0.05, sustain: 0.5 });
      voice(N[hl] * 2, HAMMER.step * 0.4, { wave: "p125", vol: 0.025, lp: 5000, at: at, music: true });
      if (hb) voice(N[hb] * 2, HAMMER.step * 0.9, { type: "triangle", vol: 0.12, at: at, music: true, decay: 0.08, sustain: 0.4 });
      voice(N[hl], HAMMER.step * 0.8, { wave: "soft", vol: 0.06, lp: 3600, at: at, music: true });
      if (bgmStep % 2 === 1) noiseHit(0.018, 0.014, { at: at, freq: 4800, filter: "bandpass", q: 1.2, music: true });
      return;
    }
    var g = GROOVES[kind] || GROOVES[1];
    var i = bgmStep % 16;
    var b = g.bass[i], l = g.lead[i];
    if (b) {
      // Bass sits in the mid-low register of the cabinet mix, not a sub-bass rumble.
      voice(N[b] * 2, g.step * 0.85, { type: "triangle", vol: 0.16, at: at, music: true, attack: 0.003, decay: 0.07, sustain: 0.45, release: 0.03 });
      voice(N[b] * 4, g.step * 0.55, { wave: "soft", vol: 0.07, lp: 1800, at: at, music: true });
    }
    if (l) {
      voice(N[l], g.step * 1.6, { wave: "p25", vol: 0.20, lp: 3000, lpEnd: 1800, at: at, music: true, decay: 0.08, sustain: 0.5, vib: 3, vibRate: 5.5 });
      voice(N[l] * 2, g.step * 0.7, { wave: "soft", vol: 0.035, lp: 4200, at: at, music: true });
    }
    if (g.hat[i]) noiseHit(0.018, 0.012, { at: at, freq: 5200, filter: "bandpass", q: 1.4, music: true });
    if (i === 0 || i === 8) drum(at, 150, 70, 0.08, 0.08, 0.015, 700);
  }

  function scheduler(){
    var c = ctx; if (!c || !bgmMode || muted) return;
    var stepDur = bgmMode === "hammer" ? HAMMER.step : (GROOVES[bgmMode] || GROOVES[1]).step;
    while (nextNoteTime < c.currentTime + 0.12) {
      if (nextNoteTime < c.currentTime) nextNoteTime = c.currentTime + 0.01;
      playStep(bgmMode, nextNoteTime);
      nextNoteTime += stepDur;
      bgmStep++;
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

  function melody(notes, at0, opt){
    // notes: [name or 0, beats]
    var t = at0, beat = opt.beat || 0.12;
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      var d = n[1] * beat;
      if (n[0]) {
        voice(N[n[0]], d * 0.9, { wave: opt.wave || "p25", vol: opt.vol || 0.13, lp: opt.lp || 3000, lpEnd: opt.lpEnd || 1500, at: t, decay: 0.07, sustain: 0.55, vib: opt.vib || 0, vibRate: 5 });
        if (opt.harmony) voice(N[n[0]] * opt.harmony, d * 0.9, { wave: "p125", vol: (opt.vol || 0.13) * 0.35, lp: 3500, at: t });
      }
      t += d;
    }
    return t;
  }
  function bassline(notes, at0, beat, vol){
    var t = at0;
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (n[0]) voice(N[n[0]], n[1] * beat * 0.9, { type: "triangle", vol: vol || 0.24, at: t, decay: 0.1, sustain: 0.5 });
      t += n[1] * beat;
    }
  }

  global.SFX = {
    unlock: function(){ ensure(); },
    isMuted: function(){ return muted; },
    setMuted: function(m){
      muted = !!m;
      if (muted) stopBgm();
      if (master) master.gain.value = muted ? 0 : 0.55;
    },
    stopBgm: stopBgm,
    stopAll: function(){ stopBgm(); },
    startStageBgm: function(board){ startBgm(board); },
    startHammerBgm: function(){ startBgm("hammer"); },

    // Footsteps: alternating low analog thump + short mid chirp
    playWalk: function(alt){
      var c = ensure(); if (!c) return;
      var t = c.currentTime;
      drum(t, alt ? 210 : 250, alt ? 90 : 110, 0.05, 0.22, 0.05, 1400);
      voice(alt ? 520 : 640, 0.03, { wave: "p125", end: alt ? 300 : 380, vol: 0.05, lp: 1800, at: t });
    },
    playClimb: function(alt){
      var c = ensure(); if (!c) return;
      var t = c.currentTime;
      noiseHit(0.03, 0.10, { at: t, freq: alt ? 1800 : 2300, freqEnd: 900, q: 2.5 });
      voice(alt ? 330 : 392, 0.035, { type: "triangle", end: alt ? 220 : 260, vol: 0.12, at: t });
    },
    // Jump: rising filtered pulse sweep with a soft body
    playJump: function(){
      var c = ensure(); if (!c) return;
      var t = c.currentTime;
      voice(220, 0.16, { wave: "p25", end: 660, sweepTime: 0.13, vol: 0.13, lp: 1400, lpEnd: 3200, at: t, decay: 0.1, sustain: 0.5 });
      voice(180, 0.18, { type: "triangle", end: 520, sweepTime: 0.15, vol: 0.14, at: t + 0.01 });
    },
    // Kong stomp: deep analog drum
    playStomp: function(){
      var c = ensure(); if (!c) return;
      var t = c.currentTime;
      drum(t, 150, 32, 0.22, 0.55, 0.18, 500);
      voice(70, 0.25, { type: "triangle", end: 30, vol: 0.25, at: t });
      noiseHit(0.12, 0.18, { at: t, freq: 300, filter: "lowpass" });
    },
    playRoar: function(){
      var c = ensure(); if (!c) return;
      var t = c.currentTime;
      voice(180, 0.22, { type: "sawtooth", end: 80, vol: 0.16, lp: 700, lpEnd: 300, at: t, vib: 12, vibRate: 18 });
      voice(140, 0.26, { type: "sawtooth", end: 60, vol: 0.14, lp: 600, lpEnd: 250, at: t + 0.2, vib: 10, vibRate: 16 });
      noiseHit(0.3, 0.08, { at: t + 0.05, freq: 500, filter: "bandpass", q: 1.0 });
    },
    playTeaserClimb: function(){
      var c = ensure(); if (!c) return;
      var t = c.currentTime + 0.02;
      melody([["G3",1],["A3",1],["B3",1],["C4",2], ["D4",1],["C4",1],["B3",1],["A3",2], ["G3",1],["Bb3",1],["C4",1],["Eb4",2], [0,1],["C4",1],["E4",1],["G4",3]], t, { beat: 0.14, vol: 0.13, harmony: 1.5 });
      bassline([["G2",2],["D2",2],["G2",2],["D2",2], ["Eb2",2],["Bb2",2],["C3",2],["G2",3]], t, 0.14, 0.24);
    },
    playHowHigh: function(){
      var c = ensure(); if (!c) return;
      var t = c.currentTime + 0.02;
      melody([["C4",1],["E4",1],["G4",1],["C5",2], [0,0.5],["G4",1],["C5",3]], t, { beat: 0.11, vol: 0.15, harmony: 1.25 });
      bassline([["C3",2],["G2",2],["C3",1.5],["G2",1],["C3",3]], t, 0.11, 0.26);
    },
    playBarrelJump: function(){
      var c = ensure(); if (!c) return;
      var t = c.currentTime;
      melody([["E5",1],["A5",1],["C6",2]], t, { beat: 0.05, vol: 0.12, wave: "p125", lp: 5000 });
    },
    playPrize: function(){
      var c = ensure(); if (!c) return;
      var t = c.currentTime;
      melody([["C5",1],["E5",1],["G5",1],["C6",1],["E5",2]], t, { beat: 0.055, vol: 0.12, wave: "p125", lp: 5200, harmony: 0.5 });
    },
    playRivet: function(){
      var c = ensure(); if (!c) return;
      var t = c.currentTime;
      voice(380, 0.07, { wave: "p25", end: 900, vol: 0.13, lp: 3000, at: t });
      voice(820, 0.10, { type: "triangle", end: 1200, vol: 0.16, at: t + 0.05 });
      noiseHit(0.03, 0.08, { at: t, freq: 4000, filter: "highpass" });
    },
    playSmash: function(){
      var c = ensure(); if (!c) return;
      var t = c.currentTime;
      noiseHit(0.09, 0.30, { at: t, freq: 1600, freqEnd: 400, q: 0.9 });
      drum(t, 170, 45, 0.1, 0.35, 0, 0);
      melody([["C5",1],["G5",1],["C6",2]], t + 0.04, { beat: 0.05, vol: 0.12, lp: 4500 });
    },
    playSpring: function(){
      var c = ensure(); if (!c) return;
      var t = c.currentTime;
      voice(160, 0.11, { type: "sine", end: 700, vol: 0.24, at: t, vib: 30, vibRate: 22 });
      voice(700, 0.11, { type: "triangle", end: 260, vol: 0.14, at: t + 0.1, vib: 25, vibRate: 20 });
    },
    playDeath: function(){
      stopBgm();
      var c = ensure(); if (!c) return;
      var t = c.currentTime + 0.02;
      melody([["B4",1],["Bb4",1],["A4",1],["Ab4",1], ["G4",1.2],["F4",1.2],["Eb4",1.4],["C4",1.6],["G3",2.6]], t, { beat: 0.1, vol: 0.13, wave: "soft", lp: 2200, vib: 6 });
      bassline([["G2",4],["Eb2",4],["C2",5]], t + 0.4, 0.1, 0.18);
      drum(t + 1.25, 120, 35, 0.25, 0.35, 0.08, 400);
    },
    // Stage clear / rescue: short bright phrase, then climbing steps while Kong carries Pauline
    playStageClear: function(){
      stopBgm();
      var c = ensure(); if (!c) return;
      var t = c.currentTime + 0.02;
      melody([["G4",1],["C5",1],["E5",1],["G5",2], [0,1],["E5",1],["G5",1],["C6",3]], t, { beat: 0.1, vol: 0.14, harmony: 1.5 });
      bassline([["C3",2],["G2",2],["E3",2],["C3",4]], t, 0.1, 0.24);
      for (var k = 0; k < 6; k++) {
        noiseHit(0.035, 0.09, { at: t + 1.35 + k * 0.2, freq: (k % 2) ? 1800 : 2300, freqEnd: 900, q: 2.5 });
        voice((k % 2) ? 330 : 392, 0.04, { type: "triangle", vol: 0.10, at: t + 1.35 + k * 0.2 });
      }
    },
    playKongFall: function(){
      stopBgm();
      var c = ensure(); if (!c) return;
      var t = c.currentTime + 0.02;
      // girders collapsing: a run of low thuds
      for (var k = 0; k < 5; k++) drum(t + 0.66 + k * 0.43, 130, 40, 0.14, 0.3, 0.1, 700);
      // falling whistle
      voice(700, 1.2, { wave: "soft", end: 110, vol: 0.12, at: t + 2.5, vib: 8, vibRate: 7 });
      drum(t + 3.75, 140, 30, 0.3, 0.55, 0.25, 350);
      melody([["C5",1],["C5",1],["E5",1.3],["G5",1.3], ["E5",1.1],["G5",1.1],["C6",4]], t + 4.3, { beat: 0.1, vol: 0.14, harmony: 1.5 });
      bassline([["C3",2],["G2",2.6],["E3",2.2],["C3",4]], t + 4.3, 0.1, 0.24);
    },
    playExtraLife: function(){
      var c = ensure(); if (!c) return;
      melody([["C5",1],["E5",1],["G5",1],["C6",1],["E5",1],["G5",3]], c.currentTime, { beat: 0.06, vol: 0.12, wave: "p125", lp: 5200 });
    }
  };
})(window);
