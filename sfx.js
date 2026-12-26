// Original Web Audio synthesizer for Donkey Kong remake (zero ripped samples)
(function(global){
  "use strict";
  var ctx = null;
  var master = null;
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
      master = ctx.createGain();
      master.gain.value = 0.28;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") {
      try { ctx.resume(); } catch(e){}
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, delay, endFreq){
    var c = ensure();
    if (!c) return;
    var t0 = c.currentTime + (delay || 0);
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = type || "square";
    osc.frequency.setValueAtTime(Math.max(30, freq), t0);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + dur);
    }
    var v = vol || 0.22;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(v, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(0.02, dur));
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, delay, hiPass){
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
    flt.type = hiPass ? "highpass" : "lowpass";
    flt.frequency.value = hiPass || 900;
    var g = c.createGain();
    g.gain.setValueAtTime(vol || 0.2, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  function seq(notes, type, vol){
    var t = 0;
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (n[0] > 0) tone(n[0], n[1] * 0.92, type || "square", vol || 0.2, t, n[2]);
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
      var hPat = [523,659,784,659, 587,740,880,740, 523,659,784,1046, 880,784,659,587];
      bgmTimer = setInterval(function(){
        if (muted || bgmMode !== "hammer") return;
        var f = hPat[bgmStep % hPat.length];
        tone(f, 0.085, "square", 0.16, 0);
        if (bgmStep % 2 === 0) tone(f * 0.5, 0.09, "triangle", 0.18, 0);
        bgmStep++;
      }, 105);
      return;
    }
    var patterns = {
      1: [130.8, 0, 146.8, 0, 155.6, 0, 146.8, 130.8, 0, 110, 0, 130.8],
      2: [146.8, 174.6, 0, 196.0, 174.6, 0, 146.8, 130.8],
      3: [164.8, 0, 196.0, 220.0, 0, 196.0, 164.8, 0],
      4: [130.8, 155.6, 174.6, 0, 196.0, 174.6, 155.6, 0]
    };
    var pat = patterns[kind] || patterns[1];
    var stepMs = kind === 4 ? 175 : (kind === 2 ? 165 : 195);
    bgmTimer = setInterval(function(){
      if (muted || bgmMode !== kind) return;
      var f = pat[bgmStep % pat.length];
      if (f > 0) tone(f, 0.11, "triangle", 0.16, 0);
      bgmStep++;
    }, stepMs);
  }

  global.SFX = {
    unlock: function(){ ensure(); },
    isMuted: function(){ return muted; },
    setMuted: function(m){
      muted = !!m;
      if (muted) {
        stopBgm();
      }
      if (master && ctx) master.gain.value = muted ? 0 : 0.28;
    },
    stopBgm: stopBgm,
    stopAll: function(){ stopBgm(); },
    startStageBgm: function(board){ startBgm(board); },
    startHammerBgm: function(){ startBgm("hammer"); },

    playWalk: function(alt){
      tone(alt ? 155 : 195, 0.045, "triangle", 0.16, 0, alt ? 115 : 145);
    },
    playJump: function(){
      tone(220, 0.18, "square", 0.18, 0, 580);
    },
    playStomp: function(){
      tone(130, 0.14, "sawtooth", 0.24, 0, 48);
      noise(0.11, 0.18, 0, 320);
    },
    playRoar: function(){
      tone(180, 0.22, "sawtooth", 0.22, 0, 95);
      tone(140, 0.24, "square", 0.16, 0.18, 72);
    },
    playTeaserClimb: function(){
      seq([
        [196,0.16],[220,0.16],[247,0.16],[262,0.22],
        [294,0.16],[262,0.16],[247,0.16],[220,0.22],
        [196,0.16],[233,0.16],[262,0.16],[311,0.26]
      ], "square", 0.16);
    },
    playHowHigh: function(){
      seq([
        [262,0.13],[330,0.13],[392,0.13],[523,0.22],
        [0,0.06],[392,0.13],[523,0.30]
      ], "square", 0.20);
    },
    playBarrelJump: function(){
      seq([[587,0.06],[784,0.07],[1046,0.11]], "square", 0.18);
    },
    playPrize: function(){
      seq([[523,0.06],[659,0.06],[784,0.06],[1046,0.14]], "square", 0.20);
    },
    playRivet: function(){
      tone(340, 0.08, "square", 0.20, 0, 760);
      tone(680, 0.09, "triangle", 0.18, 0.06, 920);
    },
    playSmash: function(){
      noise(0.10, 0.25, 0, 700);
      seq([[440,0.06],[660,0.06],[880,0.12]], "square", 0.22);
    },
    playSpring: function(){
      tone(190, 0.15, "sine", 0.20, 0, 520);
    },
    playDeath: function(){
      stopBgm();
      seq([
        [440,0.12],[415,0.12],[392,0.12],[349,0.14],
        [330,0.16],[294,0.16],[262,0.22],[196,0.32]
      ], "sawtooth", 0.20);
    },
    playStageClear: function(){
      stopBgm();
      seq([
        [392,0.11],[523,0.11],[659,0.11],[784,0.16],
        [659,0.10],[784,0.32]
      ], "square", 0.22);
    },
    playKongFall: function(){
      stopBgm();
      tone(420, 0.45, "sawtooth", 0.20, 0, 90);
      noise(0.22, 0.26, 0.46, 300);
      seq([
        [0,0.72],[523,0.11],[523,0.11],[659,0.14],
        [784,0.14],[659,0.12],[784,0.12],[1046,0.38]
      ], "square", 0.22);
    },
    playExtraLife: function(){
      seq([[523,0.07],[659,0.07],[784,0.07],[1046,0.07],[1318,0.18]], "square", 0.22);
    }
  };
})(window);
