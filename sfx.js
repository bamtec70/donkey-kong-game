// Upgraded 1981 arcade-style Web Audio synthesizer for Donkey Kong remake
// 100% parametric synthesis (analog drum/sweep models + square/triangle synth), zero ripped samples
(function(global){
  "use strict";
  var ctx = null;
  var master = null;
  var comp = null;
  var muted = false;
  var bgmTimer = null;
  var bgmMode = null;
  var bgmStep = 0;

  function ensure(){
    if (muted) return null;
    if (!ctx) {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 12;
      comp.ratio.value = 6;
      comp.attack.value = 0.004;
      comp.release.value = 0.12;
      master = ctx.createGain();
      master.gain.value = 0.34;
      master.connect(comp);
      comp.connect(ctx.destination);
    }
    if (ctx.state === "suspended") {
      try { ctx.resume(); } catch(e){}
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, delay, endFreq, lpFreq){
    var c = ensure();
    if (!c) return;
    var t0 = c.currentTime + (delay || 0);
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = type || "square";
    osc.frequency.setValueAtTime(Math.max(28, freq), t0);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(28, endFreq), t0 + dur);
    }
    var v = vol || 0.22;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(v, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(0.02, dur));
    if (lpFreq) {
      var flt = c.createBiquadFilter();
      flt.type = "lowpass";
      flt.frequency.value = lpFreq;
      osc.connect(flt);
      flt.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.025);
  }

  function noise(dur, vol, delay, freq, filterType){
    var c = ensure();
    if (!c) return;
    var t0 = c.currentTime + (delay || 0);
    var len = Math.max(1, Math.floor(c.sampleRate * dur));
    var buf = c.createBuffer(1, len, c.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    var src = c.createBufferSource();
    src.buffer = buf;
    var flt = c.createBiquadFilter();
    flt.type = filterType || "bandpass";
    flt.frequency.value = freq || 800;
    flt.Q.value = 1.4;
    var g = c.createGain();
    g.gain.setValueAtTime(vol || 0.2, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  function seq(notes, type, vol, lpFreq){
    var t = 0;
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (n[0] > 0) tone(n[0], n[1] * 0.88, type || "square", vol || 0.2, t, n[2], lpFreq);
      t += n[1];
    }
  }

  function stopBgm(){
    if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
    bgmMode = null;
  }

  function startBgm(kind){
    if (bgmMode === kind) return;
    stopBgm();
    bgmMode = kind;
    bgmStep = 0;
    if (muted) return;

    if (kind === "hammer") {
      // Fast, bouncy, urgent arcade hammer melody + driving bass
      var lead = [523,659,784,659, 587,740,880,740, 523,659,784,1046, 988,880,784,659];
      var bass = [131,0,196,0, 147,0,220,0, 131,0,196,0, 147,165,196,0];
      bgmTimer = setInterval(function(){
        if (muted || bgmMode !== "hammer") return;
        var f = lead[bgmStep % lead.length];
        var b = bass[bgmStep % bass.length];
        tone(f, 0.075, "square", 0.17, 0, 0, 2600);
        if (b > 0) tone(b, 0.085, "triangle", 0.24, 0);
        bgmStep++;
      }, 95);
      return;
    }

    // Distinct 1981-style rhythmic bass grooves for each stage
    var stageData = {
      // 25m: driving low arcade bassline with classic syncopated pulse
      1: { ms: 165, notes: [130.8, 0, 130.8, 155.6, 174.6, 0, 155.6, 146.8, 130.8, 0, 116.5, 0, 98.0, 116.5, 130.8, 0], sub: true },
      // 50m: industrial factory conveyor pulse
      2: { ms: 150, notes: [146.8, 146.8, 174.6, 0, 196.0, 174.6, 164.8, 0, 146.8, 0, 130.8, 146.8], sub: true },
      // 75m: bouncy syncopated elevator rhythm
      3: { ms: 160, notes: [164.8, 0, 196.0, 220.0, 0, 196.0, 164.8, 146.8, 130.8, 0, 146.8, 164.8], sub: false },
      // 100m: tense urgent rivet-stage pulse
      4: { ms: 145, notes: [130.8, 155.6, 174.6, 185.0, 174.6, 155.6, 130.8, 0, 116.5, 130.8, 155.6, 0], sub: true }
    };
    var cfg = stageData[kind] || stageData[1];
    bgmTimer = setInterval(function(){
      if (muted || bgmMode !== kind) return;
      var f = cfg.notes[bgmStep % cfg.notes.length];
      if (f > 0) {
        tone(f, 0.105, "triangle", 0.22, 0);
        tone(f * 2, 0.055, "square", 0.06, 0, 0, 1200);
      } else if (cfg.sub && bgmStep % 4 === 2) {
        noise(0.03, 0.05, 0, 1200, "highpass");
      }
      bgmStep++;
    }, cfg.ms);
  }

  global.SFX = {
    unlock: function(){ ensure(); },
    isMuted: function(){ return muted; },
    setMuted: function(m){
      muted = !!m;
      if (muted) stopBgm();
      if (master && ctx) master.gain.value = muted ? 0 : 0.34;
    },
    stopBgm: stopBgm,
    stopAll: function(){ stopBgm(); },
    startStageBgm: function(board){ startBgm(board); },
    startHammerBgm: function(){ startBgm("hammer"); },

    // Authentic rhythmic two-pitch arcade footstep chirp
    playWalk: function(alt){
      var f0 = alt ? 185 : 225;
      var f1 = alt ? 98 : 122;
      tone(f0, 0.042, "triangle", 0.20, 0, f1);
      tone(f0 * 1.5, 0.025, "square", 0.06, 0, f1 * 1.2, 1100);
    },
    // Distinct wooden ladder climb step
    playClimb: function(alt){
      tone(alt ? 260 : 310, 0.035, "square", 0.11, 0, alt ? 180 : 210, 1400);
    },
    // Snappy 1981 upward arcade jump boing/whoosh
    playJump: function(){
      tone(190, 0.11, "square", 0.17, 0, 560, 2200);
      tone(195, 0.16, "triangle", 0.18, 0.02, 480);
    },
    // Deep analog-style resonant Kong stomp thud
    playStomp: function(){
      tone(145, 0.16, "sine", 0.32, 0, 38);
      tone(95, 0.13, "triangle", 0.22, 0, 34);
      noise(0.11, 0.22, 0, 260, "lowpass");
    },
    // Guttural Kong roar
    playRoar: function(){
      tone(195, 0.16, "sawtooth", 0.20, 0, 92, 950);
      tone(155, 0.20, "sawtooth", 0.18, 0.14, 68, 820);
      noise(0.24, 0.12, 0.04, 420, "bandpass");
    },
    // Dramatic opening teaser climb fanfare
    playTeaserClimb: function(){
      seq([
        [196,0.14],[220,0.14],[247,0.14],[262,0.22],
        [294,0.14],[262,0.14],[247,0.14],[220,0.22],
        [196,0.14],[233,0.14],[262,0.14],[311,0.28],
        [0,0.08],[262,0.14],[330,0.14],[392,0.30]
      ], "square", 0.17, 2400);
      seq([
        [98,0.28],[110,0.28],[131,0.28],[110,0.28],
        [98,0.28],[116,0.28],[131,0.28],[196,0.36]
      ], "triangle", 0.22);
    },
    // Classic "HOW HIGH CAN YOU GET?" brassy arcade fanfare
    playHowHigh: function(){
      seq([
        [262,0.11],[330,0.11],[392,0.11],[523,0.20],
        [0,0.05],[392,0.11],[523,0.30]
      ], "square", 0.20, 2600);
      seq([
        [131,0.22],[196,0.22],[131,0.16],[196,0.12],[131,0.30]
      ], "triangle", 0.24);
    },
    // Bright arcade barrel-jump score chime
    playBarrelJump: function(){
      seq([[659,0.05],[880,0.05],[1175,0.06],[1319,0.11]], "square", 0.18, 3200);
    },
    // Bonus prize pickup fanfare
    playPrize: function(){
      seq([[523,0.05],[659,0.05],[784,0.05],[1046,0.06],[1319,0.14]], "square", 0.20, 3200);
    },
    // Crisp metallic rivet pop
    playRivet: function(){
      tone(320, 0.075, "square", 0.20, 0, 820, 2600);
      tone(740, 0.10, "triangle", 0.22, 0.05, 1080);
    },
    // Punchy hammer smash crunch + score chime
    playSmash: function(){
      noise(0.09, 0.28, 0, 900, "bandpass");
      tone(160, 0.08, "sine", 0.26, 0, 55);
      seq([[523,0.05],[784,0.05],[1046,0.12]], "square", 0.20, 3000);
    },
    // Rubbery arcade spring bounce boing
    playSpring: function(){
      tone(165, 0.10, "sine", 0.24, 0, 620);
      tone(620, 0.10, "triangle", 0.18, 0.09, 280);
    },
    // Classic warbling descending death jingle + final thud
    playDeath: function(){
      stopBgm();
      seq([
        [494,0.10],[466,0.10],[440,0.10],[415,0.10],
        [392,0.12],[349,0.12],[311,0.14],[262,0.16],[196,0.28]
      ], "sawtooth", 0.19, 1800);
      tone(110, 0.24, "sine", 0.26, 1.08, 42);
    },
    // Upbeat stage-clear fanfare (25m/50m/75m)
    playStageClear: function(){
      stopBgm();
      seq([
        [392,0.10],[523,0.10],[659,0.10],[784,0.16],
        [659,0.09],[784,0.10],[1046,0.34]
      ], "square", 0.21, 2800);
      seq([
        [196,0.20],[262,0.20],[330,0.18],[262,0.36]
      ], "triangle", 0.24);
    },
    // 100m Kong tumble whistle + crash + triumphant victory fanfare
    playKongFall: function(){
      stopBgm();
      tone(520, 0.48, "sawtooth", 0.19, 0, 82, 1800);
      tone(130, 0.20, "sine", 0.34, 0.48, 36);
      noise(0.22, 0.30, 0.48, 340, "lowpass");
      seq([
        [0,0.74],[523,0.10],[523,0.10],[659,0.13],
        [784,0.13],[659,0.11],[784,0.11],[1046,0.40]
      ], "square", 0.22, 3000);
      seq([
        [0,0.74],[262,0.20],[330,0.26],[392,0.22],[262,0.40]
      ], "triangle", 0.24);
    },
    // Extra life sparkle arpeggio
    playExtraLife: function(){
      seq([[523,0.06],[659,0.06],[784,0.06],[1046,0.06],[1319,0.08],[1568,0.18]], "square", 0.20, 3400);
    }
  };
})(window);
