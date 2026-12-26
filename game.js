// Donkey Kong (US Set 1) Arcade Browser Remake
// Hand-drawn pixel art & Web Audio synthesis - no ROM data
(function(global){
  "use strict";

  var W = 224, H = 256;
  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  var startBtn = document.getElementById("startBtn");
  var soundBtn = document.getElementById("soundBtn");
  var dpadEl = document.getElementById("dpad");
  var jumpBtn = document.getElementById("jumpBtn");

  // High score persistence
  var LS_KEY = "wtp_dkong_scores_v1";
  var DEFAULT_SCORES = [
    { score: 7650, name: "JPM" },
    { score: 6100, name: "DKG" },
    { score: 5950, name: "PLN" },
    { score: 5050, name: "ARC" },
    { score: 4300, name: "WTP" }
  ];

  function loadScores(){
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length >= 5) return parsed.slice(0, 5);
      }
    } catch(e){}
    return DEFAULT_SCORES.map(function(s){ return { score: s.score, name: s.name }; });
  }

  function saveScores(list){
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(list.slice(0, 5)));
    } catch(e){}
  }

  var highScores = loadScores();

  // Input state
  var keys = { left:false, right:false, up:false, down:false, jump:false };
  var touchKeys = { left:false, right:false, up:false, down:false, jump:false };
  var gpKeys = { left:false, right:false, up:false, down:false, jump:false, start:false };
  var jumpEdge = false;
  var prevJumpHeld = false;
  var prevGpStart = false;

  function inp(){
    return {
      left: keys.left || touchKeys.left || gpKeys.left,
      right: keys.right || touchKeys.right || gpKeys.right,
      up: keys.up || touchKeys.up || gpKeys.up,
      down: keys.down || touchKeys.down || gpKeys.down,
      jump: keys.jump || touchKeys.jump || gpKeys.jump
    };
  }

  // US Set 1 stage progression
  function getLevelSequence(level){
    if (level === 1) return [1, 4];
    if (level === 2) return [1, 3, 4];
    if (level === 3) return [1, 2, 3, 4];
    if (level === 4) return [1, 2, 1, 3, 4];
    return [1, 2, 1, 3, 1, 4];
  }

  function getHowHighMeters(board, stageIdx){
    if (board === 1) return 25;
    if (board === 2) return 50;
    if (board === 3) return 75;
    if (board === 4) return 100;
    return (stageIdx + 1) * 25;
  }

  // Helper: girder Y at x
  function girderY(g, x){
    if (g.x2 === g.x1) return g.y1;
    var t = (x - g.x1) / (g.x2 - g.x1);
    if (t < 0) t = 0;
    if (t > 1) t = 1;
    return g.y1 + (g.y2 - g.y1) * t;
  }

  // Build board geometry (224x256)
  function createBoard(board){
    var geo = {
      board: board,
      girders: [],
      ladders: [],
      rivets: [],
      hammers: [],
      prizes: [],
      elevators: [],
      oilDrum: null,
      kong: { x: 46, y: 84, pose: "idle", timer: 0, dir: 1 },
      pauline: { x: 100, y: 56 },
      marioSpawn: { x: 48, y: 248 },
      goal: { x1: 84, x2: 144, yMax: 60 },
      conveyorDirs: [1, -1, 1],
      conveyorTimer: 0,
      retractTimer: 0,
      retractExtended: true
    };

    if (board === 1) {
      // 25m Barrels - sloped red girders
      geo.girders = [
        { id: 0, x1: 0,   x2: 112, y1: 248, y2: 248, style: "red", slopeDir: 0 },
        { id: 1, x1: 112, x2: 224, y1: 248, y2: 242, style: "red", slopeDir: -1 },
        { id: 2, x1: 0,   x2: 208, y1: 207, y2: 219, style: "red", slopeDir: 1 },
        { id: 3, x1: 16,  x2: 224, y1: 186, y2: 174, style: "red", slopeDir: -1 },
        { id: 4, x1: 0,   x2: 208, y1: 141, y2: 153, style: "red", slopeDir: 1 },
        { id: 5, x1: 16,  x2: 224, y1: 120, y2: 108, style: "red", slopeDir: -1 },
        { id: 6, x1: 0,   x2: 144, y1: 84,  y2: 84,  style: "red", slopeDir: 1 },
        { id: 7, x1: 144, x2: 208, y1: 84,  y2: 88,  style: "red", slopeDir: 1 },
        { id: 8, x1: 88,  x2: 136, y1: 56,  y2: 56,  style: "red", slopeDir: 0 }
      ];
      geo.ladders = [
        { x: 184, yTop: 218, yBot: 244, color: "#40e8ff" },
        { x: 84,  yTop: 212, yBot: 248, color: "#40e8ff", broken: true },
        { x: 100, yTop: 181, yBot: 213, color: "#40e8ff" },
        { x: 36,  yTop: 185, yBot: 209, color: "#40e8ff" },
        { x: 184, yTop: 152, yBot: 176, color: "#40e8ff" },
        { x: 116, yTop: 148, yBot: 180, color: "#40e8ff" },
        { x: 68,  yTop: 145, yBot: 183, color: "#40e8ff", broken: true },
        { x: 76,  yTop: 117, yBot: 145, color: "#40e8ff" },
        { x: 36,  yTop: 119, yBot: 143, color: "#40e8ff" },
        { x: 172, yTop: 111, yBot: 151, color: "#40e8ff", broken: true },
        { x: 184, yTop: 87,  yBot: 110, color: "#40e8ff" },
        { x: 92,  yTop: 84,  yBot: 116, color: "#40e8ff", broken: true },
        { x: 132, yTop: 56,  yBot: 84,  color: "#40e8ff" },
        // Decorative Kong climb ladders left of Pauline
        { x: 68,  yTop: 36,  yBot: 84,  color: "#40e8ff", decor: true },
        { x: 84,  yTop: 36,  yBot: 84,  color: "#40e8ff", decor: true }
      ];
      geo.hammers = [
        { x: 176, y: 194, active: true },
        { x: 32,  y: 102, active: true }
      ];
      geo.oilDrum = { x: 24, y: 248, lit: false };
      geo.kong = { x: 46, y: 84, pose: "idle", timer: 40, dir: 1 };
      geo.pauline = { x: 100, y: 56 };
      geo.marioSpawn = { x: 48, y: 248 };
      geo.goal = { x1: 88, x2: 140, yMax: 60 };
    } else if (board === 2) {
      // 50m Conveyors / Pie Factory
      geo.girders = [
        { id: 0, x1: 0,   x2: 224, y1: 248, y2: 248, style: "conveyor", conveyorIdx: -1 },
        { id: 1, x1: 0,   x2: 224, y1: 208, y2: 208, style: "conveyor", conveyorIdx: 0 },
        { id: 2, x1: 0,   x2: 48,  y1: 168, y2: 168, style: "conveyor", conveyorIdx: -1 },
        { id: 3, x1: 64,  x2: 152, y1: 168, y2: 168, style: "conveyor", conveyorIdx: -1 },
        { id: 4, x1: 168, x2: 224, y1: 168, y2: 168, style: "conveyor", conveyorIdx: -1 },
        { id: 5, x1: 0,   x2: 100, y1: 128, y2: 128, style: "conveyor", conveyorIdx: 1 },
        { id: 6, x1: 124, x2: 224, y1: 128, y2: 128, style: "conveyor", conveyorIdx: 2 },
        { id: 7, x1: 0,   x2: 224, y1: 88,  y2: 88,  style: "conveyor", conveyorIdx: -1 },
        { id: 8, x1: 88,  x2: 136, y1: 56,  y2: 56,  style: "conveyor", conveyorIdx: -1 }
      ];
      geo.ladders = [
        { x: 28,  yTop: 208, yBot: 248, color: "#ffffff" },
        { x: 84,  yTop: 208, yBot: 248, color: "#ffffff" },
        { x: 140, yTop: 208, yBot: 248, color: "#ffffff" },
        { x: 196, yTop: 208, yBot: 248, color: "#ffffff" },
        { x: 68,  yTop: 168, yBot: 208, color: "#ffffff" },
        { x: 148, yTop: 168, yBot: 208, color: "#ffffff" },
        { x: 28,  yTop: 128, yBot: 168, color: "#ffffff" },
        { x: 84,  yTop: 128, yBot: 168, color: "#ffffff" },
        { x: 140, yTop: 128, yBot: 168, color: "#ffffff" },
        { x: 196, yTop: 128, yBot: 168, color: "#ffffff" },
        // Retractable ladders to top girder
        { x: 20,  yTop: 88,  yBot: 128, color: "#ffffff", retractable: true, active: true },
        { x: 204, yTop: 88,  yBot: 128, color: "#ffffff", retractable: true, active: true },
        { x: 132, yTop: 56,  yBot: 88,  color: "#ffffff" },
        { x: 68,  yTop: 36,  yBot: 88,  color: "#ffffff", decor: true },
        { x: 84,  yTop: 36,  yBot: 88,  color: "#ffffff", decor: true }
      ];
      geo.hammers = [
        { x: 20,  y: 144, active: true },
        { x: 108, y: 184, active: true }
      ];
      geo.prizes = [
        { x: 124, y: 248, kind: "purse", active: true },
        { x: 70,  y: 168, kind: "hat", active: true },
        { x: 204, y: 168, kind: "umbrella", active: true }
      ];
      geo.oilDrum = { x: 112, y: 136, lit: true };
      geo.kong = { x: 64, y: 88, pose: "idle", timer: 0, dir: 1 };
      geo.pauline = { x: 100, y: 56 };
      geo.marioSpawn = { x: 48, y: 248 };
      geo.goal = { x1: 88, x2: 140, yMax: 60 };
    } else if (board === 3) {
      // 75m Elevators & Springs
      geo.girders = [
        // Left start ledges
        { id: 0,  x1: 0,   x2: 28,  y1: 232, y2: 232, style: "red" },
        { id: 1,  x1: 0,   x2: 28,  y1: 192, y2: 192, style: "red" },
        { id: 2,  x1: 0,   x2: 28,  y1: 144, y2: 144, style: "red" },
        // Center island
        { id: 3,  x1: 60,  x2: 92,  y1: 208, y2: 208, style: "red" },
        { id: 4,  x1: 60,  x2: 92,  y1: 144, y2: 144, style: "red" },
        // Right staircase & upper ledges
        { id: 5,  x1: 124, x2: 148, y1: 232, y2: 232, style: "red" },
        { id: 6,  x1: 152, x2: 172, y1: 224, y2: 224, style: "red" },
        { id: 7,  x1: 176, x2: 196, y1: 216, y2: 216, style: "red" },
        { id: 8,  x1: 200, x2: 224, y1: 208, y2: 208, style: "red" },
        { id: 9,  x1: 184, x2: 224, y1: 172, y2: 172, style: "red" },
        { id: 10, x1: 156, x2: 176, y1: 164, y2: 164, style: "red" },
        { id: 11, x1: 128, x2: 152, y1: 136, y2: 136, style: "red" },
        { id: 12, x1: 184, x2: 224, y1: 144, y2: 144, style: "red" },
        { id: 13, x1: 156, x2: 176, y1: 124, y2: 124, style: "red" },
        { id: 14, x1: 184, x2: 224, y1: 112, y2: 112, style: "red" },
        // Top girder under Kong
        { id: 15, x1: 0,   x2: 168, y1: 88,  y2: 88,  style: "red" },
        { id: 16, x1: 88,  x2: 136, y1: 56,  y2: 56,  style: "red" }
      ];
      geo.ladders = [
        { x: 14,  yTop: 192, yBot: 232, color: "#40e8ff" },
        { x: 20,  yTop: 144, yBot: 192, color: "#40e8ff" },
        { x: 68,  yTop: 144, yBot: 208, color: "#40e8ff" },
        { x: 84,  yTop: 144, yBot: 208, color: "#40e8ff" },
        { x: 210, yTop: 172, yBot: 208, color: "#40e8ff" },
        { x: 190, yTop: 144, yBot: 172, color: "#40e8ff" },
        { x: 210, yTop: 112, yBot: 144, color: "#40e8ff" },
        { x: 140, yTop: 136, yBot: 164, color: "#40e8ff" },
        { x: 164, yTop: 88,  yBot: 124, color: "#40e8ff" },
        { x: 132, yTop: 56,  yBot: 88,  color: "#40e8ff" },
        { x: 68,  yTop: 36,  yBot: 88,  color: "#40e8ff", decor: true },
        { x: 84,  yTop: 36,  yBot: 88,  color: "#40e8ff", decor: true }
      ];
      // Elevator platforms (2 shafts: left goes UP, right goes DOWN)
      geo.elevators = [
        { shaft: 0, x1: 32, x2: 56, y: 224, dir: -1, yMin: 96, yMax: 240, speed: 0.48 },
        { shaft: 0, x1: 32, x2: 56, y: 152, dir: -1, yMin: 96, yMax: 240, speed: 0.48 },
        { shaft: 1, x1: 96, x2: 120, y: 116, dir: 1,  yMin: 96, yMax: 240, speed: 0.48 },
        { shaft: 1, x1: 96, x2: 120, y: 188, dir: 1,  yMin: 96, yMax: 240, speed: 0.48 }
      ];
      geo.prizes = [
        { x: 12,  y: 144, kind: "umbrella", active: true },
        { x: 76,  y: 208, kind: "hat", active: true },
        { x: 210, y: 112, kind: "purse", active: true }
      ];
      geo.kong = { x: 44, y: 88, pose: "idle", timer: 0, dir: 1 };
      geo.pauline = { x: 100, y: 56 };
      geo.marioSpawn = { x: 10, y: 232 };
      geo.goal = { x1: 88, x2: 140, yMax: 60 };
    } else {
      // 100m Rivets - blue girders, yellow ladders, 8 gold rivets
      geo.girders = [
        { id: 0, x1: 8,  x2: 216, y1: 248, y2: 248, style: "blue" },
        { id: 1, x1: 12, x2: 212, y1: 208, y2: 208, style: "blue" },
        { id: 2, x1: 16, x2: 208, y1: 168, y2: 168, style: "blue" },
        { id: 3, x1: 24, x2: 200, y1: 128, y2: 128, style: "blue" },
        { id: 4, x1: 32, x2: 192, y1: 88,  y2: 88,  style: "blue" },
        { id: 5, x1: 56, x2: 168, y1: 56,  y2: 56,  style: "blue" }
      ];
      geo.ladders = [
        { x: 14,  yTop: 208, yBot: 248, color: "#ffd820" },
        { x: 108, yTop: 208, yBot: 248, color: "#ffd820" },
        { x: 210, yTop: 208, yBot: 248, color: "#ffd820" },
        { x: 20,  yTop: 168, yBot: 208, color: "#ffd820" },
        { x: 76,  yTop: 168, yBot: 208, color: "#ffd820" },
        { x: 148, yTop: 168, yBot: 208, color: "#ffd820" },
        { x: 204, yTop: 168, yBot: 208, color: "#ffd820" },
        { x: 28,  yTop: 128, yBot: 168, color: "#ffd820" },
        { x: 108, yTop: 128, yBot: 168, color: "#ffd820" },
        { x: 196, yTop: 128, yBot: 168, color: "#ffd820" },
        { x: 36,  yTop: 88,  yBot: 128, color: "#ffd820" },
        { x: 68,  yTop: 88,  yBot: 128, color: "#ffd820" },
        { x: 156, yTop: 88,  yBot: 128, color: "#ffd820" },
        { x: 188, yTop: 88,  yBot: 128, color: "#ffd820" }
      ];
      var rRows = [208, 168, 128, 88];
      for (var ri = 0; ri < rRows.length; ri++) {
        geo.rivets.push({ x: 60,  y: rRows[ri], present: true });
        geo.rivets.push({ x: 164, y: rRows[ri], present: true });
      }
      geo.hammers = [
        { x: 12,  y: 148, active: true },
        { x: 112, y: 108, active: true }
      ];
      geo.prizes = [
        { x: 132, y: 248, kind: "purse", active: true },
        { x: 200, y: 208, kind: "hat", active: true },
        { x: 36,  y: 88,  kind: "umbrella", active: true }
      ];
      geo.kong = { x: 112, y: 88, pose: "idle", timer: 0, dir: 1 };
      geo.pauline = { x: 112, y: 56 };
      geo.marioSpawn = { x: 48, y: 248 };
      geo.goal = null; // 100m clears when all 8 rivets are removed
    }
    return geo;
  }

  // Main game state
  var state = {
    mode: "ATTRACT_TITLE", // ATTRACT_TITLE, ATTRACT_SCORES, ATTRACT_DEMO, TEASER, HOW_HIGH, PLAYING, PAUSED, DYING, STAGE_CLEAR, HIGHSCORE_ENTRY, GAME_OVER
    modeTimer: 0,
    tick: 0,
    level: 1,
    stageIdx: 0,
    board: 1,
    score: 0,
    highScore: highScores[0] ? highScores[0].score : 7650,
    lives: 3,
    extraLifeAwarded: false,
    bonus: 5000,
    bonusTick: 0,
    bonusPeriod: 120,
    geo: null,
    mario: null,
    barrels: [],
    fireballs: [],
    pies: [],
    springs: [],
    popups: [],
    barrelSpawnTimer: 60,
    firstBarrelSent: false,
    fireSpawnTimer: 180,
    pieSpawnTimer: 90,
    springSpawnTimer: 80,
    hammerSmashCount: 0,
    // Teaser animation state
    teaserStep: 0,
    teaserKongY: 248,
    teaserKongX: 112,
    teaserTilt: 0,
    teaserShake: 0,
    // Stage clear animation
    clearTimer: 0,
    kongFallY: 88,
    // High score entry
    hsLetters: [0, 0, 0], // A=0..Z=25
    hsPos: 0,
    hsRank: -1,
    hsCooldown: 0
  };

  function resetMario(spawn){
    return {
      x: spawn.x,
      y: spawn.y,
      vx: 0,
      vy: 0,
      facing: 1,
      moving: false,
      anim: 0,
      onLadder: false,
      ladderRef: null,
      airborne: false,
      airStartY: spawn.y,
      airFrames: 0,
      jumpedIds: {},
      hammerTimer: 0,
      alive: true,
      deathTimer: 0,
      walkSoundTick: 0,
      onElevator: null
    };
  }

  function addScore(pts, px, py){
    if (state.mode === "ATTRACT_DEMO") return;
    state.score += pts;
    if (state.score > state.highScore) state.highScore = state.score;
    if (!state.extraLifeAwarded && state.score >= 7000) {
      state.extraLifeAwarded = true;
      state.lives++;
      global.SFX.playExtraLife();
      if (px !== undefined) state.popups.push({ text: "1UP", x: px, y: py - 10, timer: 60, color: "#40ff40" });
    }
    if (px !== undefined) {
      state.popups.push({ text: String(pts), x: px, y: py, timer: 45, color: "#ffffff" });
    }
  }

  function initBoardPlay(board, isAttract){
    state.board = board;
    state.geo = createBoard(board);
    state.mario = resetMario(state.geo.marioSpawn);
    state.barrels = [];
    state.fireballs = [];
    state.pies = [];
    state.springs = [];
    state.popups = [];
    state.firstBarrelSent = false;
    state.barrelSpawnTimer = 35;
    state.fireSpawnTimer = board === 4 ? 70 : (board === 3 ? 60 : 120);
    state.pieSpawnTimer = 40;
    state.springSpawnTimer = 50;
    state.hammerSmashCount = 0;

    var startBonus = Math.min(10 * state.level + 40, 80) * 100;
    state.bonus = startBonus;
    state.bonusPeriod = Math.max(120 - (state.level - 1) * 20, 40);
    state.bonusTick = 0;

    if (board === 3) {
      // Spawn initial patrolling fireballs on 75m
      state.fireballs.push({ x: 76, y: 144, vx: 0.45, vy: 0, dir: 1, onLadder: false, id: 1001 });
      state.fireballs.push({ x: 200, y: 112, vx: -0.45, vy: 0, dir: -1, onLadder: false, id: 1002 });
    } else if (board === 4) {
      // Spawn initial fireball on 100m far right (matching arcade start)
      state.fireballs.push({ x: 192, y: 208, vx: -0.5, vy: 0, dir: -1, onLadder: false, id: 2001, grace: 30 });
    } else if (board === 2) {
      // Spawn initial cement pies on 50m
      state.pies.push({ x: 24, y: 208, girderId: 1, id: 3001 });
      state.pies.push({ x: 190, y: 128, girderId: 6, id: 3002 });
    }

    if (!isAttract) {
      global.SFX.startStageBgm(board);
    } else {
      global.SFX.stopAll();
    }
  }

  function startNewGame(){
    global.SFX.unlock();
    global.SFX.stopAll();
    state.level = 1;
    state.stageIdx = 0;
    state.board = getLevelSequence(1)[0];
    state.score = 0;
    state.lives = 3;
    state.extraLifeAwarded = false;
    // Start with the authentic Teaser / Intro Climb!
    state.mode = "TEASER";
    state.modeTimer = 0;
    state.teaserStep = 0;
    state.teaserKongY = 248;
    state.teaserKongX = 112;
    state.teaserTilt = 0;
    state.teaserShake = 0;
    global.SFX.playTeaserClimb();
  }

  function beginHowHigh(){
    var seq = getLevelSequence(state.level);
    state.board = seq[state.stageIdx % seq.length];
    state.mode = "HOW_HIGH";
    state.modeTimer = 0;
    global.SFX.stopBgm();
    global.SFX.playHowHigh();
  }

  // Find supporting girder under (x, y)
  function findSupport(x, y, maxDist){
    var gList = state.geo.girders;
    var best = null;
    var bestD = maxDist !== undefined ? maxDist : 6;
    for (var i = 0; i < gList.length; i++) {
      var g = gList[i];
      if (x < g.x1 - 2 || x > g.x2 + 2) continue;
      // Check removed rivet gap on 100m
      if (state.board === 4) {
        var inGap = false;
        for (var r = 0; r < state.geo.rivets.length; r++) {
          var rv = state.geo.rivets[r];
          if (!rv.present && Math.abs(x - rv.x) <= 4 && Math.abs(g.y1 - rv.y) <= 2) {
            inGap = true;
            break;
          }
        }
        if (inGap) continue;
      }
      var gy = girderY(g, x);
      var d = Math.abs(gy - y);
      if (d <= bestD) {
        bestD = d;
        best = { type: "girder", girder: g, y: gy };
      }
    }
    // Check elevators on 75m
    if (state.board === 3) {
      for (var e = 0; e < state.geo.elevators.length; e++) {
        var el = state.geo.elevators[e];
        if (x >= el.x1 - 2 && x <= el.x2 + 2) {
          var ed = Math.abs(el.y - y);
          if (ed <= bestD) {
            bestD = ed;
            best = { type: "elevator", elevator: el, y: el.y };
          }
        }
      }
    }
    return best;
  }

  function killMario(){
    if (!state.mario.alive) return;
    state.mario.alive = false;
    state.mario.deathTimer = 0;
    state.mario.hammerTimer = 0;
    if (state.mode === "ATTRACT_DEMO") {
      state.mode = "ATTRACT_TITLE";
      state.modeTimer = 0;
      return;
    }
    state.mode = "DYING";
    state.modeTimer = 0;
    global.SFX.playDeath();
  }

  function triggerStageClear(){
    if (state.mode !== "PLAYING") return;
    state.mode = "STAGE_CLEAR";
    state.clearTimer = 0;
    state.kongFallY = state.geo.kong.y;
    state.mario.hammerTimer = 0;
    addScore(state.bonus, 150, 40);
    if (state.board === 4) {
      global.SFX.playKongFall();
    } else {
      global.SFX.playStageClear();
    }
  }

  // Simple AI for 25m attract demo
  function getAttractInput(){
    var m = state.mario;
    var ai = { left:false, right:false, up:false, down:false, jump:false };
    if (!m || !m.alive) return ai;
    if (m.onLadder) { ai.up = true; return ai; }
    // Walk right on bottom, climb ladder at x=184, walk left on row 1
    if (m.y > 230) {
      ai.right = true;
      if (Math.abs(m.x - 184) < 3) { ai.right = false; ai.up = true; }
    } else if (m.y > 195) {
      ai.left = true;
      if (Math.abs(m.x - 100) < 3) { ai.left = false; ai.up = true; }
    } else {
      ai.right = true;
    }
    // Jump over nearby barrels
    for (var i = 0; i < state.barrels.length; i++) {
      var b = state.barrels[i];
      if (Math.abs(b.y - m.y) < 12 && Math.abs(b.x - m.x) < 22 && Math.abs(b.x - m.x) > 8) {
        if (!m.airborne) ai.jump = true;
      }
    }
    return ai;
  }

  var nextEntId = 5000;

  function updateMario(control, isJumpEdge){
    var m = state.mario;
    if (!m.alive) return;

    // Hammer countdown
    if (m.hammerTimer > 0) {
      m.hammerTimer--;
      if (m.hammerTimer === 0 && state.mode === "PLAYING") {
        global.SFX.startStageBgm(state.board);
      }
    }

    // Ladder climbing
    if (m.onLadder) {
      var lad = m.ladderRef;
      m.moving = false;
      if (control.up) {
        m.y -= 0.68;
        m.anim++;
        m.moving = true;
        if (m.anim % 14 === 0 && state.mode === "PLAYING") global.SFX.playClimb(m.anim % 28 === 0);
        if (m.y <= lad.yTop) {
          m.y = lad.yTop;
          m.onLadder = false;
          m.ladderRef = null;
        }
      } else if (control.down) {
        m.y += 0.68;
        m.anim++;
        m.moving = true;
        if (m.anim % 14 === 0 && state.mode === "PLAYING") global.SFX.playClimb(m.anim % 28 === 0);
        if (m.y >= lad.yBot) {
          m.y = lad.yBot;
          m.onLadder = false;
          m.ladderRef = null;
        }
      }
      // If retractable ladder retracted while climbing, drop Mario
      if (lad && lad.retractable && !lad.active) {
        m.onLadder = false;
        m.ladderRef = null;
        m.airborne = true;
        m.airStartY = m.y;
        m.vx = 0;
        m.vy = 0;
        m.airFrames = 20;
      }
      return;
    }

    // Airborne physics (exact 42-frame arcade arc: vy0 = -1.28125, g = 0.0625, vx = +/-0.5)
    if (m.airborne) {
      var prevY = m.y;
      m.x += m.vx;
      m.y += m.vy;
      m.vy += 0.0625;
      m.airFrames++;
      if (m.x < 8) m.x = 8;
      if (m.x > W - 8) m.x = W - 8;

      // Track jumped-over hazards for bonus points
      checkJumpOvers(m);

      // Check landing once descending
      if (m.vy >= 0 && m.airFrames >= 16) {
        var sup = findSupport(m.x, m.y, 5);
        if (sup && prevY <= sup.y + 3 && m.y >= sup.y) {
          var fallDist = sup.y - m.airStartY;
          m.y = sup.y;
          m.airborne = false;
          m.vx = 0;
          m.vy = 0;
          m.onElevator = sup.type === "elevator" ? sup.elevator : null;
          if (fallDist > 15) {
            killMario();
            return;
          }
          // Award jump-over bonus points on safe landing!
          var jumpedCount = Object.keys(m.jumpedIds).length;
          if (jumpedCount > 0) {
            var pts = jumpedCount >= 2 ? 300 : 100;
            addScore(pts, m.x, m.y - 18);
            if (state.mode === "PLAYING") global.SFX.playBarrelJump();
          }
          m.jumpedIds = {};
        }
      }
      if (m.y > H + 8) {
        killMario();
      }
      return;
    }

    // Grounded movement
    m.moving = false;
    var moveDir = 0;
    if (control.left) moveDir = -1;
    else if (control.right) moveDir = 1;

    // Try grabbing a ladder (cannot climb while holding hammer)
    if (m.hammerTimer === 0 && (control.up || control.down)) {
      var lads = state.geo.ladders;
      for (var i = 0; i < lads.length; i++) {
        var L = lads[i];
        if (L.decor || L.broken) continue;
        if (L.retractable && !L.active) continue;
        if (Math.abs(m.x - L.x) <= 5) {
          if (control.up && m.y <= L.yBot + 5 && m.y > L.yTop + 2) {
            m.onLadder = true;
            m.ladderRef = L;
            m.x = L.x;
            m.onElevator = null;
            return;
          }
          if (control.down && Math.abs(m.y - L.yTop) <= 6) {
            m.onLadder = true;
            m.ladderRef = L;
            m.x = L.x;
            m.y = L.yTop + 2;
            m.onElevator = null;
            return;
          }
        }
      }
    }

    // Jump trigger (cannot jump while holding hammer)
    if (isJumpEdge && m.hammerTimer === 0) {
      m.airborne = true;
      m.airStartY = m.y;
      m.airFrames = 0;
      m.vx = moveDir * 0.5;
      m.vy = -1.28125;
      m.jumpedIds = {};
      m.onElevator = null;
      if (moveDir !== 0) m.facing = moveDir;
      if (state.mode === "PLAYING") global.SFX.playJump();
      return;
    }

    // Horizontal walk (1.0 px/frame)
    if (moveDir !== 0) {
      m.x += moveDir * 1.0;
      m.facing = moveDir;
      m.moving = true;
      m.anim++;
      m.walkSoundTick++;
      if (m.walkSoundTick % 12 === 0 && state.mode === "PLAYING") {
        global.SFX.playWalk(m.walkSoundTick % 24 === 0);
      }
    }

    // Conveyor belt push on 50m
    var curSup = findSupport(m.x, m.y, 7);
    if (curSup && curSup.type === "girder" && curSup.girder.conveyorIdx >= 0) {
      var cDir = state.geo.conveyorDirs[curSup.girder.conveyorIdx];
      m.x += cDir * 0.35;
    }

    if (m.x < 8) m.x = 8;
    if (m.x > W - 8) m.x = W - 8;

    // Re-check ground support after movement
    var sup2 = findSupport(m.x, m.y, 7);
    if (sup2) {
      m.y = sup2.y;
      m.onElevator = sup2.type === "elevator" ? sup2.elevator : null;
    } else {
      // Walked off a ledge or into a rivet gap
      m.airborne = true;
      m.airStartY = m.y;
      m.airFrames = 20;
      m.vx = 0;
      m.vy = 0;
      m.onElevator = null;
      m.jumpedIds = {};
    }
  }

  function checkJumpOvers(m){
    var hazards = state.barrels.concat(state.fireballs, state.pies, state.springs);
    for (var i = 0; i < hazards.length; i++) {
      var h = hazards[i];
      if (!h.id || m.jumpedIds[h.id]) continue;
      if (Math.abs(h.x - m.x) <= 9 && h.y > m.y + 1 && (h.y - m.y) <= 28) {
        m.jumpedIds[h.id] = true;
      }
    }
  }

  function updatePickupsAndGoal(){
    var m = state.mario;
    if (!m.alive) return;

    // Hammers
    for (var i = 0; i < state.geo.hammers.length; i++) {
      var hm = state.geo.hammers[i];
      if (hm.active && Math.abs(m.x - hm.x) <= 10 && Math.abs((m.y - 8) - hm.y) <= 12) {
        hm.active = false;
        m.hammerTimer = 512;
        state.hammerSmashCount = 0;
        if (state.mode === "PLAYING") global.SFX.startHammerBgm();
      }
    }

    // Bonus prizes (umbrella, purse, hat)
    for (var p = 0; p < state.geo.prizes.length; p++) {
      var pr = state.geo.prizes[p];
      if (pr.active && Math.abs(m.x - pr.x) <= 10 && Math.abs(m.y - pr.y) <= 10) {
        pr.active = false;
        var pts = state.level === 1 ? 300 : (state.level === 2 ? 500 : 800);
        addScore(pts, pr.x, pr.y - 12);
        if (state.mode === "PLAYING") global.SFX.playPrize();
      }
    }

    // Rivets on 100m (authentic edge-triggered: arm on contact, pop once Mario clears the gap)
    if (state.board === 4) {
      var leftCount = 0;
      for (var r = 0; r < state.geo.rivets.length; r++) {
        var rv = state.geo.rivets[r];
        if (rv.present) {
          var onRivet = Math.abs(m.x - rv.x) <= 5 && Math.abs(m.y - rv.y) <= 18;
          if (onRivet) {
            rv.armed = true;
          } else if (rv.armed) {
            rv.present = false;
            rv.armed = false;
            addScore(100, rv.x, rv.y - 12);
            if (state.mode === "PLAYING") global.SFX.playRivet();
            continue;
          }
          leftCount++;
        }
      }
      if (leftCount === 0 && state.mode === "PLAYING") {
        triggerStageClear();
        return;
      }
    }

    // Goal check (25m, 50m, 75m)
    if (state.geo.goal && state.mode === "PLAYING") {
      var g = state.geo.goal;
      if (m.y <= g.yMax && m.x >= g.x1 && m.x <= g.x2 && !m.airborne) {
        triggerStageClear();
      }
    }
  }

  function hammerHitbox(m){
    if (m.hammerTimer <= 0) return null;
    var swingDown = (Math.floor(m.hammerTimer / 8) % 2 === 0);
    if (swingDown) {
      return { x: m.x + (m.facing >= 0 ? 11 : -11), y: m.y - 7, rx: 10, ry: 10 };
    }
    return { x: m.x, y: m.y - 20, rx: 9, ry: 9 };
  }

  function smashAward(x, y){
    var table = [300, 500, 800];
    var pts = table[Math.min(state.hammerSmashCount, 2)];
    state.hammerSmashCount++;
    addScore(pts, x, y - 10);
    if (state.mode === "PLAYING") global.SFX.playSmash();
  }

  function updateBarrels(){
    var m = state.mario;
    var diff = Math.min(state.level, 5);
    var spd = 1.15 + (diff - 1) * 0.12;

    // Kong throws barrels on 25m
    state.barrelSpawnTimer--;
    if (state.barrelSpawnTimer <= 18 && state.barrelSpawnTimer > 8) {
      state.geo.kong.pose = "grab";
    } else if (state.barrelSpawnTimer <= 8 && state.barrelSpawnTimer > 0) {
      state.geo.kong.pose = state.firstBarrelSent ? "roll" : "dropBlue";
    } else if (state.barrelSpawnTimer <= 0) {
      var isBlue = !state.firstBarrelSent || (Math.random() < 0.14);
      state.firstBarrelSent = true;
      state.barrels.push({
        id: nextEntId++,
        x: 68,
        y: 84,
        vx: spd,
        vy: 0,
        blue: isBlue,
        falling: false,
        onLadder: false,
        ladderTargetY: 0,
        frame: 0,
        wild: isBlue && state.barrels.length === 0
      });
      state.geo.kong.pose = "idle";
      state.barrelSpawnTimer = Math.max(75, 145 - diff * 14);
    }

    var hb = hammerHitbox(m);

    for (var i = state.barrels.length - 1; i >= 0; i--) {
      var b = state.barrels[i];
      b.frame++;

      if (b.wild) {
        // First blue skull barrel tumbles straight down to light the oil drum
        b.y += 1.8;
        b.x += Math.sin(b.frame * 0.18) * 0.6;
        if (b.x > 26) b.x -= 0.45;
        if (b.y >= 244) {
          state.geo.oilDrum.lit = true;
          spawnFireball(26, 248);
          state.barrels.splice(i, 1);
          continue;
        }
      } else if (b.onLadder) {
        b.y += 1.35;
        if (b.y >= b.ladderTargetY) {
          b.y = b.ladderTargetY;
          b.onLadder = false;
          // Reverse direction on new girder
          var sNew = findSupport(b.x, b.y, 8);
          if (sNew && sNew.type === "girder" && sNew.girder.slopeDir !== 0) {
            b.vx = sNew.girder.slopeDir * spd;
          } else {
            b.vx = -b.vx;
          }
        }
      } else if (b.falling) {
        b.y += b.vy;
        b.vy += 0.14;
        var supF = findSupport(b.x, b.y, 6);
        if (supF && b.vy > 0) {
          b.y = supF.y;
          b.falling = false;
          b.vy = 0;
          if (supF.type === "girder" && supF.girder.slopeDir !== 0) {
            b.vx = supF.girder.slopeDir * spd;
          } else {
            b.vx = -b.vx;
          }
        }
      } else {
        b.x += b.vx;
        var supB = findSupport(b.x, b.y, 8);
        if (supB) {
          b.y = supB.y;
          // Maybe roll down a ladder (including broken ladders!)
          for (var li = 0; li < state.geo.ladders.length; li++) {
            var L = state.geo.ladders[li];
            if (L.decor || L.yTop < 82) continue;
            if (Math.abs(b.x - L.x) < 1.2 && Math.abs(b.y - L.yTop) < 5) {
              var chance = (m.y > b.y + 10) ? (0.28 + diff * 0.05) : 0.12;
              if (Math.random() < chance) {
                b.onLadder = true;
                b.x = L.x;
                b.ladderTargetY = L.yBot;
                break;
              }
            }
          }
        } else {
          b.falling = true;
          b.vy = 0.5;
        }
      }

      // Oil drum arrival at bottom-left
      if (b.y >= 242 && b.x <= 28) {
        if (b.blue || !state.geo.oilDrum.lit) {
          state.geo.oilDrum.lit = true;
          if (state.fireballs.length < Math.min(2 + state.level, 5)) {
            spawnFireball(28, 248);
          }
        }
        state.barrels.splice(i, 1);
        continue;
      }
      if (b.y > H + 10 || b.x < -12 || b.x > W + 12) {
        state.barrels.splice(i, 1);
        continue;
      }

      // Hammer smash check
      if (hb && Math.abs(b.x - hb.x) <= hb.rx + 4 && Math.abs((b.y - 5) - hb.y) <= hb.ry + 4) {
        smashAward(b.x, b.y);
        state.barrels.splice(i, 1);
        continue;
      }

      // Mario collision check
      if (m.alive && Math.abs(b.x - m.x) <= 7 && Math.abs((b.y - 5) - (m.y - 7)) <= 7) {
        killMario();
        return;
      }
    }
  }

  function spawnFireball(x, y){
    state.fireballs.push({
      id: nextEntId++,
      x: x,
      y: y,
      vx: 0.52,
      vy: 0,
      dir: 1,
      onLadder: false,
      ladderRef: null,
      climbDir: -1,
      grace: 40
    });
  }

  function updateFireballs(){
    var m = state.mario;
    var maxFires = state.board === 4 ? Math.min(3 + state.level, 5) : Math.min(2 + state.level, 4);
    var spd = 0.48 + Math.min(state.level - 1, 4) * 0.06;

    // Periodic fireball spawn from oil drum (25m / 50m) or top girders (100m)
    state.fireSpawnTimer--;
    if (state.fireSpawnTimer <= 0) {
      state.fireSpawnTimer = Math.max(160, 280 - state.level * 25);
      if (state.fireballs.length < maxFires) {
        if (state.board === 1 && state.geo.oilDrum && state.geo.oilDrum.lit) {
          spawnFireball(28, 248);
        } else if (state.board === 2 && state.geo.oilDrum) {
          spawnFireball(112, 128);
        } else if (state.board === 4) {
          var sx = (m.x < 112) ? 180 : 44;
          spawnFireball(sx, 128);
        }
      }
    }

    var hb = hammerHitbox(m);

    for (var i = state.fireballs.length - 1; i >= 0; i--) {
      var f = state.fireballs[i];
      if (f.grace > 0) { f.grace--; continue; }
      if (f.onLadder) {
        f.y += f.climbDir * 0.55;
        if (f.climbDir < 0 && f.y <= f.ladderRef.yTop) {
          f.y = f.ladderRef.yTop;
          f.onLadder = false;
          f.dir = (m.x >= f.x) ? 1 : -1;
        } else if (f.climbDir > 0 && f.y >= f.ladderRef.yBot) {
          f.y = f.ladderRef.yBot;
          f.onLadder = false;
          f.dir = (m.x >= f.x) ? 1 : -1;
        }
      } else {
        var nextX = f.x + f.dir * spd;
        // Fireballs cannot cross removed rivet gaps on 100m or walk off girders!
        var supN = findSupport(nextX, f.y, 7);
        if (!supN || nextX < 10 || nextX > W - 10) {
          f.dir = -f.dir;
        } else {
          f.x = nextX;
          f.y = supN.y;
          // Occasionally climb a ladder toward Mario
          if (Math.random() < 0.025) {
            for (var li = 0; li < state.geo.ladders.length; li++) {
              var L = state.geo.ladders[li];
              if (L.decor || L.broken || (L.retractable && !L.active)) continue;
              if (Math.abs(f.x - L.x) <= 2) {
                if (m.y < f.y - 10 && Math.abs(f.y - L.yBot) <= 5) {
                  f.onLadder = true; f.ladderRef = L; f.climbDir = -1; f.x = L.x; break;
                } else if (m.y > f.y + 10 && Math.abs(f.y - L.yTop) <= 5) {
                  f.onLadder = true; f.ladderRef = L; f.climbDir = 1; f.x = L.x; break;
                }
              }
            }
          }
          // Random slight chase turn
          if (Math.random() < 0.008) {
            f.dir = (m.x >= f.x) ? 1 : -1;
          }
        }
      }

      // Hammer smash check
      if (hb && Math.abs(f.x - hb.x) <= hb.rx + 4 && Math.abs((f.y - 6) - hb.y) <= hb.ry + 4) {
        smashAward(f.x, f.y);
        state.fireballs.splice(i, 1);
        continue;
      }

      // Mario collision
      if (m.alive && Math.abs(f.x - m.x) <= 7 && Math.abs((f.y - 6) - (m.y - 7)) <= 7) {
        killMario();
        return;
      }
    }
  }

  function update50mMechanics(){
    var m = state.mario;
    var geo = state.geo;

    // Conveyor belt reversals
    geo.conveyorTimer++;
    if (geo.conveyorTimer >= 240) {
      geo.conveyorTimer = 0;
      geo.conveyorDirs[0] = -geo.conveyorDirs[0];
      geo.conveyorDirs[1] = -geo.conveyorDirs[1];
      geo.conveyorDirs[2] = -geo.conveyorDirs[2];
    }

    // Retractable top ladders
    geo.retractTimer++;
    if (geo.retractTimer >= 260) {
      geo.retractTimer = 0;
      geo.retractExtended = !geo.retractExtended;
      for (var i = 0; i < geo.ladders.length; i++) {
        if (geo.ladders[i].retractable) geo.ladders[i].active = geo.retractExtended;
      }
    }

    // Kong paces across top girder on 50m
    geo.kong.x += geo.kong.dir * 0.45;
    if (geo.kong.x < 34) { geo.kong.x = 34; geo.kong.dir = 1; }
    if (geo.kong.x > 186) { geo.kong.x = 186; geo.kong.dir = -1; }
    geo.kong.pose = (Math.floor(state.tick / 16) % 2 === 0) ? "thumpL" : "thumpR";

    // Spawn cement pies
    state.pieSpawnTimer--;
    if (state.pieSpawnTimer <= 0 && state.pies.length < 5) {
      state.pieSpawnTimer = 110;
      var pick = Math.floor(Math.random() * 3);
      if (pick === 0) {
        var d0 = geo.conveyorDirs[0];
        state.pies.push({ id: nextEntId++, x: d0 > 0 ? 6 : 218, y: 208, conveyorIdx: 0 });
      } else if (pick === 1) {
        var d1 = geo.conveyorDirs[1];
        state.pies.push({ id: nextEntId++, x: d1 > 0 ? 6 : 96, y: 128, conveyorIdx: 1 });
      } else {
        var d2 = geo.conveyorDirs[2];
        state.pies.push({ id: nextEntId++, x: d2 > 0 ? 128 : 218, y: 128, conveyorIdx: 2 });
      }
    }

    var hb = hammerHitbox(m);
    for (var pi = state.pies.length - 1; pi >= 0; pi--) {
      var pie = state.pies[pi];
      var cdir = geo.conveyorDirs[pie.conveyorIdx];
      pie.x += cdir * 0.65;
      // Despawn into center oil drum or off screen
      if (pie.x < -8 || pie.x > W + 8 || (pie.y === 128 && Math.abs(pie.x - 112) < 10)) {
        state.pies.splice(pi, 1);
        continue;
      }
      if (hb && Math.abs(pie.x - hb.x) <= hb.rx + 4 && Math.abs((pie.y - 4) - hb.y) <= hb.ry + 4) {
        smashAward(pie.x, pie.y);
        state.pies.splice(pi, 1);
        continue;
      }
      if (m.alive && Math.abs(pie.x - m.x) <= 7 && Math.abs((pie.y - 4) - (m.y - 7)) <= 7) {
        killMario();
        return;
      }
    }
  }

  function update75mMechanics(){
    var m = state.mario;
    var geo = state.geo;

    // Move elevator platforms
    for (var i = 0; i < geo.elevators.length; i++) {
      var el = geo.elevators[i];
      var oldY = el.y;
      el.y += el.dir * el.speed;
      if (el.dir < 0 && el.y < el.yMin) el.y = el.yMax;
      if (el.dir > 0 && el.y > el.yMax) el.y = el.yMin;
      if (m.alive && !m.airborne && !m.onLadder && m.onElevator === el) {
        var dy = el.y - oldY;
        if (Math.abs(dy) > 20) {
          // Elevator wrapped past pulley -> fatal!
          killMario();
          return;
        }
        m.y = el.y;
      }
    }

    // Spawn bouncing springs from top-left near Kong
    state.springSpawnTimer--;
    if (state.springSpawnTimer <= 0) {
      state.springSpawnTimer = Math.max(85, 140 - state.level * 12);
      state.springs.push({
        id: nextEntId++,
        x: 64,
        y: 88,
        vx: 1.05,
        vy: -2.2,
        plunging: false
      });
      if (state.mode === "PLAYING") global.SFX.playSpring();
    }

    for (var si = state.springs.length - 1; si >= 0; si--) {
      var sp = state.springs[si];
      if (!sp.plunging) {
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vy += 0.12;
        if (sp.y >= 88) {
          sp.y = 88;
          sp.vy = -2.25;
          if (state.mode === "PLAYING") global.SFX.playSpring();
        }
        if (sp.x >= 174) {
          sp.plunging = true;
          sp.vx = 0.25;
          sp.vy = 0.6;
        }
      } else {
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vy += 0.10;
      }
      if (sp.y > H + 12) {
        state.springs.splice(si, 1);
        continue;
      }
      if (m.alive && Math.abs(sp.x - m.x) <= 7 && Math.abs((sp.y - 5) - (m.y - 7)) <= 7) {
        killMario();
        return;
      }
    }
  }

  function enterHighScoreOrGameOver(){
    global.SFX.stopAll();
    var rank = -1;
    for (var i = 0; i < highScores.length; i++) {
      if (state.score > highScores[i].score) {
        rank = i;
        break;
      }
    }
    if (rank >= 0 && state.score > 0) {
      state.hsRank = rank;
      state.hsLetters = [0, 0, 0];
      state.hsPos = 0;
      state.hsCooldown = 12;
      state.mode = "HIGHSCORE_ENTRY";
      state.modeTimer = 0;
    } else {
      state.mode = "GAME_OVER";
      state.modeTimer = 0;
    }
  }

  function commitHighScore(){
    var letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    var name = letters[state.hsLetters[0]] + letters[state.hsLetters[1]] + letters[state.hsLetters[2]];
    highScores.splice(state.hsRank, 0, { score: state.score, name: name });
    highScores = highScores.slice(0, 5);
    state.highScore = highScores[0].score;
    saveScores(highScores);
    state.mode = "GAME_OVER";
    state.modeTimer = 0;
  }

  // Fixed 60Hz update step
  function step(){
    state.tick++;
    pollGamepad();

    var control = inp();
    jumpEdge = control.jump && !prevJumpHeld;
    prevJumpHeld = control.jump;

    if (state.mode === "PAUSED") return;

    // Update floating score popups
    for (var pi = state.popups.length - 1; pi >= 0; pi--) {
      state.popups[pi].timer--;
      state.popups[pi].y -= 0.15;
      if (state.popups[pi].timer <= 0) state.popups.splice(pi, 1);
    }

    if (state.mode === "ATTRACT_TITLE") {
      state.modeTimer++;
      if (state.modeTimer >= 360) {
        state.mode = "ATTRACT_SCORES";
        state.modeTimer = 0;
      }
      return;
    }

    if (state.mode === "ATTRACT_SCORES") {
      state.modeTimer++;
      if (state.modeTimer >= 360) {
        state.mode = "ATTRACT_DEMO";
        state.modeTimer = 0;
        initBoardPlay(1, true);
      }
      return;
    }

    if (state.mode === "ATTRACT_DEMO") {
      state.modeTimer++;
      var ai = getAttractInput();
      updateMario(ai, ai.jump);
      updateBarrels();
      updateFireballs();
      if (state.modeTimer >= 720) {
        state.mode = "ATTRACT_TITLE";
        state.modeTimer = 0;
      }
      return;
    }

    if (state.mode === "TEASER") {
      state.modeTimer++;
      // Allow skip after 0.5s on Jump press
      if (state.modeTimer > 30 && jumpEdge) {
        beginHowHigh();
        return;
      }
      // Authentic ~12.7s (760 frames) teaser climb & girder stomp
      if (state.modeTimer < 300) {
        // Kong climbs up center double ladders carrying Pauline
        state.teaserKongY = 248 - (state.modeTimer / 300) * 164;
        state.teaserKongX = 112;
      } else if (state.modeTimer < 560) {
        // Kong stomps & hops left across top girder, tilting girders 1..5
        var hopT = state.modeTimer - 300;
        var stompIdx = Math.floor(hopT / 52);
        if (hopT % 52 === 12) {
          state.teaserTilt = Math.min(5, stompIdx + 1);
          state.teaserShake = 10;
          global.SFX.playStomp();
        }
        state.teaserKongX = 112 - (hopT / 260) * 66;
        state.teaserKongY = 84 - Math.abs(Math.sin((hopT % 52) / 52 * Math.PI)) * 10;
      } else {
        // Kong grins & chest-thumps at perch
        state.teaserKongX = 46;
        state.teaserKongY = 84;
        if (state.modeTimer === 580 || state.modeTimer === 650) global.SFX.playRoar();
      }
      if (state.teaserShake > 0) state.teaserShake--;
      if (state.modeTimer >= 740) {
        beginHowHigh();
      }
      return;
    }

    if (state.mode === "HOW_HIGH") {
      state.modeTimer++;
      if (state.modeTimer >= 150) {
        state.mode = "PLAYING";
        state.modeTimer = 0;
        initBoardPlay(state.board, false);
      }
      return;
    }

    if (state.mode === "PLAYING") {
      // Bonus countdown
      state.bonusTick++;
      if (state.bonusTick >= state.bonusPeriod) {
        state.bonusTick = 0;
        state.bonus = Math.max(0, state.bonus - 100);
        if (state.bonus === 0) {
          killMario();
          return;
        }
      }

      updateMario(control, jumpEdge);
      if (state.mode !== "PLAYING") return;
      updatePickupsAndGoal();
      if (state.mode !== "PLAYING") return;

      if (state.board === 1) {
        updateBarrels();
        updateFireballs();
      } else if (state.board === 2) {
        update50mMechanics();
        updateFireballs();
      } else if (state.board === 3) {
        update75mMechanics();
        updateFireballs();
      } else if (state.board === 4) {
        // Kong chest-thumps on 100m
        state.geo.kong.pose = (Math.floor(state.tick / 18) % 2 === 0) ? "thumpL" : "thumpR";
        updateFireballs();
      }
      return;
    }

    if (state.mode === "DYING") {
      state.mario.deathTimer++;
      if (state.mario.deathTimer >= 190) {
        state.lives--;
        if (state.lives <= 0) {
          enterHighScoreOrGameOver();
        } else {
          beginHowHigh();
        }
      }
      return;
    }

    if (state.mode === "STAGE_CLEAR") {
      state.clearTimer++;
      if (state.board === 4) {
        // Kong tumbles down on 100m victory
        if (state.clearTimer > 70 && state.kongFallY < 236) {
          state.kongFallY = Math.min(236, state.kongFallY + 3.4);
        }
      }
      if (state.clearTimer >= 180) {
        var seq = getLevelSequence(state.level);
        state.stageIdx++;
        if (state.stageIdx >= seq.length) {
          state.stageIdx = 0;
          state.level = Math.min(99, state.level + 1);
        }
        beginHowHigh();
      }
      return;
    }

    if (state.mode === "HIGHSCORE_ENTRY") {
      if (state.hsCooldown > 0) { state.hsCooldown--; return; }
      if (control.up) {
        state.hsLetters[state.hsPos] = (state.hsLetters[state.hsPos] + 1) % 26;
        state.hsCooldown = 10;
      } else if (control.down) {
        state.hsLetters[state.hsPos] = (state.hsLetters[state.hsPos] + 25) % 26;
        state.hsCooldown = 10;
      } else if (control.right) {
        state.hsPos = Math.min(2, state.hsPos + 1);
        state.hsCooldown = 12;
      } else if (control.left) {
        state.hsPos = Math.max(0, state.hsPos - 1);
        state.hsCooldown = 12;
      } else if (jumpEdge) {
        if (state.hsPos < 2) {
          state.hsPos++;
          state.hsCooldown = 12;
        } else {
          commitHighScore();
        }
      }
      return;
    }

    if (state.mode === "GAME_OVER") {
      state.modeTimer++;
      if (state.modeTimer >= 220) {
        state.mode = "ATTRACT_TITLE";
        state.modeTimer = 0;
      }
    }
  }

  // Rendering
  function renderBoard(geo){
    var A = global.ART;

    // 75m Elevator shafts & pulleys
    if (geo.board === 3) {
      var shafts = [44, 108];
      for (var s = 0; s < shafts.length; s++) {
        var sx = shafts[s];
        ctx.fillStyle = "#582018";
        ctx.fillRect(sx - 1, 92, 2, 154);
        // Top & bottom yellow pulleys
        ctx.fillStyle = "#ffd820";
        ctx.fillRect(sx - 8, 88, 16, 10);
        ctx.fillRect(sx - 8, 240, 16, 10);
        ctx.fillStyle = "#981038";
        ctx.fillRect(sx - 5, 91, 10, 4);
        ctx.fillRect(sx - 5, 243, 10, 4);
      }
    }

    // 100m cyan support struts under Pauline's platform
    var collapseNow = (state.mode === "STAGE_CLEAR" && geo.board === 4) ? state.clearTimer : -1;
    if (geo.board === 4 && !(collapseNow > 16 + 4 * 12)) {
      ctx.fillStyle = "#40e8ff";
      ctx.fillRect(68, 64, 3, 24);
      ctx.fillRect(152, 64, 3, 24);
    }

    // 50m crosshatch support under center oil drum
    if (geo.board === 2) {
      ctx.strokeStyle = "#e88020";
      ctx.lineWidth = 1;
      for (var cx = 96; cx <= 124; cx += 7) {
        ctx.beginPath();
        ctx.moveTo(cx, 136);
        ctx.lineTo(cx + 8, 168);
        ctx.moveTo(cx + 8, 136);
        ctx.lineTo(cx, 168);
        ctx.stroke();
      }
    }

    // Ladders. On the 100m ending a ladder falls away with the girder under its foot.
    var collapseL = (state.mode === "STAGE_CLEAR" && geo.board === 4) ? state.clearTimer : -1;
    for (var li = 0; li < geo.ladders.length; li++) {
      var L = geo.ladders[li];
      if (collapseL >= 0) {
        var foot = -1;
        for (var gk = 0; gk < geo.girders.length; gk++) {
          if (Math.abs(geo.girders[gk].y1 - L.yBot) <= 3) foot = geo.girders[gk].id;
        }
        if (foot >= 0 && foot <= 4 && collapseL > 16 + foot * 12) continue;
      }
      if (L.retractable && !L.active) {
        // Draw retracted stub at top
        A.drawLadder(ctx, L.x, L.yTop, L.yTop + 12, L.color, false);
        continue;
      }
      A.drawLadder(ctx, L.x, L.yTop, L.yBot, L.color, L.broken);
    }

    // Girders
    var collapse = (state.mode === "STAGE_CLEAR" && geo.board === 4) ? state.clearTimer : -1;
    for (var gi = 0; gi < geo.girders.length; gi++) {
      var g = geo.girders[gi];
      if (collapse >= 0) {
        // supports give way from the bottom girder upward
        var order = [0, 1, 2, 3, 4];
        var idx = order.indexOf(g.id);
        if (idx >= 0 && collapse > 16 + idx * 12) continue;
      }
      A.drawGirderSegment(ctx, g.x1, g.x2, function(x){ return girderY(g, x); }, g.style, geo.board === 4 ? geo.rivets : null);
    }

    // 50m conveyor pulley wheels
    if (geo.board === 2) {
      A.drawPulley(ctx, 6, 208, geo.conveyorDirs[0], state.tick);
      A.drawPulley(ctx, 218, 208, geo.conveyorDirs[0], state.tick);
      A.drawPulley(ctx, 98, 128, geo.conveyorDirs[1], state.tick);
      A.drawPulley(ctx, 126, 128, geo.conveyorDirs[2], state.tick);
      A.drawPulley(ctx, 6, 88, 1, state.tick);
      A.drawPulley(ctx, 218, 88, -1, state.tick);
    }

    // 75m Elevator platforms
    if (geo.board === 3) {
      for (var ei = 0; ei < geo.elevators.length; ei++) {
        var el = geo.elevators[ei];
        A.drawGirderSegment(ctx, el.x1, el.x2, function(){ return el.y; }, "red", null);
      }
    }

    // 100m Rivets
    if (geo.board === 4) {
      for (var ri = 0; ri < geo.rivets.length; ri++) {
        if (collapseL >= 0) {
          var rg = -1;
          for (var gj = 0; gj < geo.girders.length; gj++) {
            if (Math.abs(geo.girders[gj].y1 - geo.rivets[ri].y) <= 3) rg = geo.girders[gj].id;
          }
          if (rg >= 0 && rg <= 4 && collapseL > 16 + rg * 12) continue;
        }
        if (geo.rivets[ri].present) A.drawRivet(ctx, geo.rivets[ri].x, geo.rivets[ri].y);
      }
    }

    // 25m Stacked barrels
    if (geo.board === 1) {
      A.drawStackedBarrels(ctx, 2, 84);
    }

    // Oil drum
    if (geo.oilDrum) {
      A.drawOilDrum(ctx, geo.oilDrum.x, geo.oilDrum.y, geo.oilDrum.lit, state.tick);
    }

    function goneWithGirder(y){
      if (collapseL < 0) return false;
      // props hang from the girder above them; find the closest girder at or above the prop
      var best = -1, bestD = 1e9;
      for (var q2 = 0; q2 < geo.girders.length; q2++) {
        var d2 = y - geo.girders[q2].y1;
        if (d2 >= -2 && d2 < bestD) { bestD = d2; best = geo.girders[q2].id; }
      }
      if (best >= 0 && best <= 4 && collapseL > 16 + best * 12) return true;
      for (var q = 0; q < geo.girders.length; q++) {
        var gg = geo.girders[q];
        if (gg.id <= 4 && Math.abs(gg.y1 - y) <= 4 && collapseL > 16 + gg.id * 12) return true;
      }
      return false;
    }

    // Hammers
    for (var hi = 0; hi < geo.hammers.length; hi++) {
      if (geo.hammers[hi].active && !goneWithGirder(geo.hammers[hi].y)) A.drawHammerPickup(ctx, geo.hammers[hi].x, geo.hammers[hi].y);
    }

    // Bonus prizes
    for (var pri = 0; pri < geo.prizes.length; pri++) {
      var pr = geo.prizes[pri];
      if (pr.active && !goneWithGirder(pr.y)) A.drawPrize(ctx, pr.x, pr.y, pr.kind);
    }

    // Pauline
    var showHelp = (state.mode === "PLAYING" && (state.tick % 160) < 60);
    var rescue = (state.mode === "STAGE_CLEAR" && geo.board !== 4);
    var ct = state.clearTimer;
    var carried = rescue && ct >= 104;
    var finale = (state.mode === "STAGE_CLEAR" && geo.board === 4);

    if (finale) {
      // 100m ending: Pauline comes down to the top girder, then she and Mario reunite
      if (ct < 120) {
        A.drawPauline(ctx, geo.pauline.x, geo.pauline.y, state.tick, false);
      } else if (ct < 145) {
        // descend from her platform down onto the top girder
        A.drawPauline(ctx, geo.pauline.x, geo.pauline.y, state.tick, false);
      } else {
        // Stand on the top girder (surface y=56), not floating below it
        A.drawPauline(ctx, 100, 56, state.tick, false);
        if (state.mario) A.drawMario(ctx, { x: 124, y: 56, alive: true, facing: -1, anim: 0 }, state.tick);
        var hb = Math.floor(ct / 16) % 2 === 0;
        if (hb) { A.drawHeart(ctx, 104, 30, false); A.drawHeart(ctx, 122, 30, false); }
      }
    } else if (!carried) {
      A.drawPauline(ctx, geo.pauline.x, geo.pauline.y, state.tick, showHelp);
    }

    // Donkey Kong
    if (finale) {
      if (ct < 70) {
        A.drawKong(ctx, geo.kong.x, geo.kong.y, (Math.floor(ct / 10) % 2 === 0) ? "thumpL" : "thumpR", state.tick, false);
      } else if (state.kongFallY < 236) {
        A.drawKong(ctx, geo.kong.x, state.kongFallY, "tumble", state.tick, false);
      } else {
        A.drawKong(ctx, geo.kong.x, 240, "tumble", state.tick, false);
      }
    } else if (rescue) {
      var ladX = 76;
      var kx, ky, pose;
      var step = (Math.floor(ct / 8) % 2 === 0);
      if (ct < 18) {
        kx = geo.kong.x; ky = geo.kong.y; pose = "idle";
      } else if (ct < 52) {
        var t1 = (ct - 18) / 34;
        kx = geo.kong.x + (ladX - geo.kong.x) * t1; ky = geo.kong.y;
        pose = step ? "walk1" : "walk2";
        if (ladX < geo.kong.x) pose = step ? "walkL1" : "walkL2";
      } else if (ct < 104) {
        var t2 = (ct - 52) / 52;
        kx = ladX; ky = geo.kong.y - (geo.kong.y - 62) * t2;
        pose = step ? "climb1" : "climb2";
      } else if (ct < 122) {
        kx = ladX; ky = 62; pose = step ? "climb1" : "climb2";
      } else {
        var t3 = Math.min(1, (ct - 122) / 52);
        kx = ladX; ky = 62 - t3 * 70;
        pose = step ? "climb1" : "climb2";
      }
      A.drawKong(ctx, kx, ky, pose, state.tick, false);
      if (carried && ky > -10) {
        A.drawPaulineCarried(ctx, kx + 16, ky - 18, state.tick);
      }
    } else {
      A.drawKong(ctx, geo.kong.x, geo.kong.y, geo.kong.pose, state.tick, false);
    }

    // Stage clear heart (breaks when Kong grabs Pauline)
    if (rescue) {
      A.drawHeart(ctx, geo.pauline.x + 14, geo.pauline.y - 12, ct >= 104);
    }

    // Enemies
    for (var bi = 0; bi < state.barrels.length; bi++) {
      var b = state.barrels[bi];
      A.drawBarrel(ctx, b.x, b.y - 5, Math.floor(b.frame / 4), b.blue, b.onLadder || b.wild);
    }
    var vuln = state.mario && state.mario.hammerTimer > 0;
    for (var fi = 0; fi < state.fireballs.length; fi++) {
      var f = state.fireballs[fi];
      if (collapseL >= 0 && goneWithGirder(f.y)) continue;
      A.drawFireball(ctx, f.x, f.y, vuln, state.tick, f.dir);
    }
    for (var pii = 0; pii < state.pies.length; pii++) {
      A.drawPie(ctx, state.pies[pii].x, state.pies[pii].y);
    }
    for (var spi = 0; spi < state.springs.length; spi++) {
      var sp = state.springs[spi];
      A.drawSpring(ctx, sp.x, sp.y, sp.vy > 0);
    }

    // Mario
    if (state.mario && !(state.mode === "STAGE_CLEAR" && state.board === 4 && state.clearTimer >= 145)) A.drawMario(ctx, state.mario, state.tick);

    // Floating score popups
    for (var ui = 0; ui < state.popups.length; ui++) {
      var pop = state.popups[ui];
      A.drawText(ctx, pop.text, pop.x - 8, pop.y, pop.color, 1);
    }
  }

  function renderTeaser(){
    var A = global.ART;
    ctx.save();
    if (state.teaserShake > 0) {
      ctx.translate(0, (state.teaserShake % 2 === 0) ? 2 : -2);
    }
    // Flat girders that tilt one by one as Kong stomps
    var rows = [
      { yL: 248, yR: 248, x1: 0, x2: 224 },
      { yL: 213, yR: 213, x1: 0, x2: 208, tiltL: 207, tiltR: 219 },
      { yL: 180, yR: 180, x1: 16, x2: 224, tiltL: 186, tiltR: 174 },
      { yL: 147, yR: 147, x1: 0, x2: 208, tiltL: 141, tiltR: 153 },
      { yL: 114, yR: 114, x1: 16, x2: 224, tiltL: 120, tiltR: 108 },
      { yL: 84,  yR: 84,  x1: 0, x2: 208, tiltL: 84,  tiltR: 88 }
    ];
    // Center climb ladders (disappear once Kong reaches top)
    if (state.modeTimer < 305) {
      A.drawLadder(ctx, 104, 84, 248, "#40e8ff", false);
      A.drawLadder(ctx, 120, 84, 248, "#40e8ff", false);
    }
    A.drawLadder(ctx, 68, 36, 84, "#40e8ff", false);
    A.drawLadder(ctx, 84, 36, 84, "#40e8ff", false);
    A.drawLadder(ctx, 132, 56, 84, "#40e8ff", false);
    A.drawGirderSegment(ctx, 88, 136, function(){ return 56; }, "red", null);

    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var tilted = (i > 0 && state.teaserTilt >= (6 - i));
      var y1 = tilted ? r.tiltL : r.yL;
      var y2 = tilted ? r.tiltR : r.yR;
      (function(rx1, rx2, ry1, ry2){
        A.drawGirderSegment(ctx, rx1, rx2, function(x){
          return ry1 + (ry2 - ry1) * ((x - rx1) / (rx2 - rx1));
        }, "red", null);
      })(r.x1, r.x2, y1, y2);
    }

    if (state.modeTimer >= 300) {
      A.drawPauline(ctx, 100, 56, state.tick, state.modeTimer > 560);
    }
    var pose = "climb1";
    if (state.modeTimer < 300) {
      pose = (Math.floor(state.modeTimer / 12) % 2 === 0) ? "climb1" : "climb2";
    } else if (state.modeTimer < 560) {
      pose = "roar";
    } else {
      pose = (Math.floor(state.modeTimer / 14) % 2 === 0) ? "thumpL" : "thumpR";
    }
    A.drawKong(ctx, state.teaserKongX, state.teaserKongY, pose, state.tick, false);
    if (state.modeTimer < 300) {
      A.drawPaulineCarried(ctx, state.teaserKongX + 16, state.teaserKongY - 18, state.tick);
    }
    ctx.restore();
  }

  function renderHowHigh(){
    var A = global.ART;
    var meters = getHowHighMeters(state.board, state.stageIdx);
    var stacks = Math.max(1, Math.min(4, Math.round(meters / 25)));
    for (var i = 0; i < stacks; i++) {
      var ky = 224 - i * 36;
      A.drawKong(ctx, 112, ky, "idle", state.tick, true);
      var lbl = String((i + 1) * 25) + " M";
      A.drawText(ctx, lbl, 38, ky - 10, "#ffffff", 1);
    }
    A.drawTextCentered(ctx, "HOW HIGH CAN YOU GET ?", 236, "#ffffff", 1);
  }

  function render(){
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, W, H);
    var A = global.ART;
    if (A.drawBackdrop) {
      var bgBoard = state.board || 1;
      if (state.mode === "ATTRACT_TITLE" || state.mode === "ATTRACT_SCORES" || state.mode === "GAME_OVER") bgBoard = 1;
      if (state.mode === "TEASER") bgBoard = 1;
      A.drawBackdrop(ctx, state.tick, bgBoard);
    }

    if (state.mode === "ATTRACT_TITLE") {
      A.drawHud(ctx, { score: state.score, highScore: state.highScore, level: 0, lives: 1, board: 1, bonus: 0, showBonus: false });
      A.drawTitleLogo(ctx, state.tick);
      if (Math.floor(state.tick / 25) % 2 === 0) {
        A.drawTextCentered(ctx, "PRESS START OR ENTER", 159, "#40e8ff", 1);
      }
      A.drawTextCentered(ctx, "1 PLAYER  -  3 LIVES", 168, "#ffffff", 1);
      A.drawTextCentered(ctx, "EXTRA LIFE AT 7000 PTS", 179, "#ffd820", 1);
      A.drawTextCentered(ctx, "US SET 1  -  ALL 4 STAGES", 190, "#ff58d0", 1);
      A.drawTextCentered(ctx, "CREDIT 01", 246, "#40ff40", 1);
      return;
    }

    if (state.mode === "ATTRACT_SCORES") {
      A.drawHud(ctx, { score: state.score, highScore: state.highScore, level: 0, lives: 1, board: 1, bonus: 0, showBonus: false });
      A.drawTextCentered(ctx, "INSERT COIN", 56, "#40e8ff", 1);
      A.drawTextCentered(ctx, "HIGH SCORES", 82, "#ffd820", 1);
      A.drawText(ctx, "RANK   SCORE    NAME", 26, 108, "#40e8ff", 1);
      var ranks = ["1ST","2ND","3RD","4TH","5TH"];
      var cols = ["#ff3030","#ff3030","#ff3030","#ffd820","#ffd820"];
      for (var i = 0; i < Math.min(5, highScores.length); i++) {
        var rowY = 128 + i * 16;
        var scStr = String(highScores[i].score).padStart(6, "0");
        A.drawText(ctx, ranks[i], 28, rowY, cols[i], 1);
        A.drawText(ctx, scStr, 68, rowY, cols[i], 1);
        A.drawText(ctx, highScores[i].name || "---", 132, rowY, cols[i], 1);
      }
      if (Math.floor(state.tick / 25) % 2 === 0) {
        A.drawTextCentered(ctx, "PRESS START", 218, "#ffffff", 1);
      }
      A.drawTextCentered(ctx, "CREDIT 01", 238, "#40ff40", 1);
      return;
    }

    if (state.mode === "TEASER") {
      A.drawHud(ctx, { score: state.score, highScore: state.highScore, level: state.level, lives: state.lives, board: 1, bonus: 0, showBonus: false });
      renderTeaser();
      return;
    }

    if (state.mode === "HOW_HIGH") {
      A.drawHud(ctx, { score: state.score, highScore: state.highScore, level: state.level, lives: state.lives, board: state.board, bonus: 0, showBonus: false });
      renderHowHigh();
      return;
    }

    if (state.mode === "HIGHSCORE_ENTRY") {
      A.drawHud(ctx, { score: state.score, highScore: state.highScore, level: state.level, lives: 0, board: state.board, bonus: 0, showBonus: false });
      A.drawTextCentered(ctx, "NEW HIGH SCORE!", 72, "#ffd820", 1);
      A.drawTextCentered(ctx, String(state.score).padStart(6, "0"), 92, "#ffffff", 2);
      A.drawTextCentered(ctx, "ENTER YOUR INITIALS", 124, "#40e8ff", 1);
      var letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
      for (var j = 0; j < 3; j++) {
        var lx = 80 + j * 26;
        var active = (j === state.hsPos);
        var col = active ? "#ffd820" : "#ffffff";
        A.drawText(ctx, letters[state.hsLetters[j]], lx, 148, col, 2);
        if (active && Math.floor(state.tick / 12) % 2 === 0) {
          ctx.fillStyle = "#40e8ff";
          ctx.fillRect(lx - 1, 166, 12, 2);
        }
      }
      A.drawTextCentered(ctx, "UP/DOWN OR A-Z TO PICK", 188, "#ff58d0", 1);
      A.drawTextCentered(ctx, "JUMP OR ENTER TO CONFIRM", 204, "#40e8ff", 1);
      return;
    }

    if (state.mode === "GAME_OVER") {
      A.drawHud(ctx, { score: state.score, highScore: state.highScore, level: state.level, lives: 0, board: state.board, bonus: 0, showBonus: false });
      A.drawTextCentered(ctx, "GAME OVER", 118, "#ff3030", 2);
      A.drawTextCentered(ctx, "FINAL SCORE " + String(state.score).padStart(6, "0"), 150, "#ffffff", 1);
      A.drawTextCentered(ctx, "PRESS START TO PLAY AGAIN", 180, "#40e8ff", 1);
      return;
    }

    // Active gameplay / attract demo / dying / stage clear / paused
    var showBonus = (state.mode === "PLAYING" || state.mode === "DYING" || state.mode === "STAGE_CLEAR" || state.mode === "PAUSED" || state.mode === "ATTRACT_DEMO");
    A.drawHud(ctx, {
      score: state.score,
      highScore: state.highScore,
      level: state.mode === "ATTRACT_DEMO" ? 0 : state.level,
      lives: state.mode === "ATTRACT_DEMO" ? 1 : state.lives,
      board: state.board,
      bonus: state.bonus,
      showBonus: showBonus
    });
    if (state.geo) renderBoard(state.geo);

    if (state.mode === "ATTRACT_DEMO") {
      if (Math.floor(state.tick / 25) % 2 === 0) {
        A.drawTextCentered(ctx, "PRESS START", 36, "#40e8ff", 1);
      }
    } else if (state.mode === "PAUSED") {
      ctx.fillStyle = "rgba(0,0,0,0.65)";
      ctx.fillRect(52, 108, 120, 32);
      ctx.strokeStyle = "#40e8ff";
      ctx.strokeRect(52.5, 108.5, 119, 31);
      A.drawTextCentered(ctx, "PAUSED", 118, "#ffd820", 2);
    }
  }

  // Keyboard bindings (Up is climb only, never jump!)
  function setKey(e, down){
    var c = e.code || "";
    var k = e.key || "";

    // Direct letter typing during high-score entry
    if (down && state.mode === "HIGHSCORE_ENTRY") {
      if (/^[a-zA-Z]$/.test(k)) {
        state.hsLetters[state.hsPos] = k.toUpperCase().charCodeAt(0) - 65;
        if (state.hsPos < 2) state.hsPos++;
        e.preventDefault();
        return;
      }
      if (c === "Backspace") {
        state.hsPos = Math.max(0, state.hsPos - 1);
        e.preventDefault();
        return;
      }
      if (c === "Enter") {
        if (state.hsPos < 2) state.hsPos++;
        else commitHighScore();
        e.preventDefault();
        return;
      }
    }

    if (down && (c === "KeyM")) {
      toggleMute();
      e.preventDefault();
      return;
    }
    if (down && (c === "KeyP")) {
      if (state.mode === "PLAYING") { state.mode = "PAUSED"; global.SFX.stopBgm(); }
      else if (state.mode === "PAUSED") {
        state.mode = "PLAYING";
        if (state.mario && state.mario.hammerTimer > 0) global.SFX.startHammerBgm();
        else global.SFX.startStageBgm(state.board);
      }
      e.preventDefault();
      return;
    }
    if (down && (c === "Enter" || c === "Digit1")) {
      if (state.mode === "ATTRACT_TITLE" || state.mode === "ATTRACT_SCORES" || state.mode === "ATTRACT_DEMO" || state.mode === "GAME_OVER") {
        startNewGame();
        e.preventDefault();
        return;
      } else if (state.mode === "TEASER" && state.modeTimer > 30) {
        beginHowHigh();
        e.preventDefault();
        return;
      }
    }

    if (c === "ArrowLeft" || c === "KeyA") { keys.left = down; e.preventDefault(); }
    else if (c === "ArrowRight" || c === "KeyD") { keys.right = down; e.preventDefault(); }
    else if (c === "ArrowUp" || c === "KeyW") { keys.up = down; e.preventDefault(); }
    else if (c === "ArrowDown" || c === "KeyS") { keys.down = down; e.preventDefault(); }
    else if (c === "Space" || c === "KeyZ" || c === "KeyX") {
      keys.jump = down;
      e.preventDefault();
    }
  }

  window.addEventListener("keydown", function(e){ setKey(e, true); });
  window.addEventListener("keyup", function(e){ setKey(e, false); });

  // Gamepad polling (standard/Xbox controller)
  function pollGamepad(){
    var pads = navigator.getGamepads ? navigator.getGamepads() : [];
    var p = null;
    for (var i = 0; i < pads.length; i++) {
      if (pads[i] && pads[i].connected) { p = pads[i]; break; }
    }
    if (!p) {
      gpKeys.left = gpKeys.right = gpKeys.up = gpKeys.down = gpKeys.jump = gpKeys.start = false;
      return;
    }
    var ax = p.axes[0] || 0;
    var ay = p.axes[1] || 0;
    var b = p.buttons || [];
    gpKeys.left  = ax < -0.4 || (b[14] && b[14].pressed);
    gpKeys.right = ax > 0.4  || (b[15] && b[15].pressed);
    gpKeys.up    = ay < -0.4 || (b[12] && b[12].pressed);
    gpKeys.down  = ay > 0.4  || (b[13] && b[13].pressed);
    gpKeys.jump  = (b[0] && b[0].pressed) || (b[1] && b[1].pressed);
    var st = (b[9] && b[9].pressed) || (b[8] && b[8].pressed);
    if (st && !prevGpStart) {
      if (state.mode === "ATTRACT_TITLE" || state.mode === "ATTRACT_SCORES" || state.mode === "ATTRACT_DEMO" || state.mode === "GAME_OVER") {
        startNewGame();
      } else if (state.mode === "TEASER" && state.modeTimer > 30) {
        beginHowHigh();
      }
    }
    prevGpStart = !!st;
  }

  // Sound toggle button
  function toggleMute(){
    global.SFX.setMuted(!global.SFX.isMuted());
    soundBtn.textContent = global.SFX.isMuted() ? "SOUND: OFF" : "SOUND: ON";
    if (!global.SFX.isMuted() && state.mode === "PLAYING") {
      if (state.mario && state.mario.hammerTimer > 0) global.SFX.startHammerBgm();
      else global.SFX.startStageBgm(state.board);
    }
  }
  soundBtn.addEventListener("click", toggleMute);

  startBtn.addEventListener("click", function(){
    if (state.mode === "ATTRACT_TITLE" || state.mode === "ATTRACT_SCORES" || state.mode === "ATTRACT_DEMO" || state.mode === "GAME_OVER") {
      startNewGame();
    } else if (state.mode === "TEASER") {
      beginHowHigh();
    } else if (state.mode === "HIGHSCORE_ENTRY") {
      commitHighScore();
    }
  });

  // Touch detection & multi-touch controls
  function enableTouchIfSupported(){
    var hasTouch = ("ontouchstart" in window) || (navigator.maxTouchPoints > 0) ||
      (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
    if (hasTouch) document.body.classList.add("touch");
  }
  enableTouchIfSupported();
  window.addEventListener("touchstart", function(){
    document.body.classList.add("touch");
    resizeCanvas();
  }, { passive: true, once: true });

  var padButtons = dpadEl.querySelectorAll(".pad-btn");
  for (var pb = 0; pb < padButtons.length; pb++) {
    (function(btn){
      var dir = btn.getAttribute("data-dir");
      function setD(on, e){
        if (e) e.preventDefault();
        touchKeys[dir] = on;
        btn.classList.toggle("active", on);
      }
      btn.addEventListener("pointerdown", function(e){ btn.setPointerCapture(e.pointerId); setD(true, e); });
      btn.addEventListener("pointerup", function(e){ setD(false, e); });
      btn.addEventListener("pointercancel", function(e){ setD(false, e); });
    })(padButtons[pb]);
  }

  function setJumpTouch(on, e){
    if (e) e.preventDefault();
    touchKeys.jump = on;
    jumpBtn.classList.toggle("active", on);
  }
  jumpBtn.addEventListener("pointerdown", function(e){ jumpBtn.setPointerCapture(e.pointerId); setJumpTouch(true, e); });
  jumpBtn.addEventListener("pointerup", function(e){ setJumpTouch(false, e); });
  jumpBtn.addEventListener("pointercancel", function(e){ setJumpTouch(false, e); });

  // Responsive canvas sizing for portrait & landscape + immediate redraw on rotation
  function resizeCanvas(){
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var isTouch = document.body.classList.contains("touch");
    var isLandscape = vw > vh;
    var topbarH = isLandscape ? 32 : 38;
    var helpH = isTouch ? 0 : 22;
    // Reserve space for touch controls in portrait so D-pad/Jump never cover girders
    var bottomReserve = (isTouch && !isLandscape) ? 168 : 8;
    var sideReserve = (isTouch && isLandscape) ? 280 : 8;

    var availW = Math.max(160, vw - sideReserve);
    var availH = Math.max(180, vh - topbarH - helpH - bottomReserve);
    var scale = Math.min(availW / W, availH / H);
    if (scale >= 2 && !isTouch) {
      // Crisp integer-friendly scale on desktop when plenty of room
      var intScale = Math.floor(scale);
      if (intScale * H >= availH * 0.82) scale = intScale;
    }
    var cw = Math.max(140, Math.floor(W * scale));
    var ch = Math.max(160, Math.floor(H * scale));
    canvas.style.width = cw + "px";
    canvas.style.height = ch + "px";
    ctx.imageSmoothingEnabled = false;
    render();
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  // Fixed-timestep 60Hz main loop
  var lastTime = performance.now();
  var acc = 0;
  var STEP = 1000 / 60;

  function loop(now){
    var dt = Math.min(100, now - lastTime);
    lastTime = now;
    acc += dt;
    while (acc >= STEP) {
      step();
      acc -= STEP;
    }
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // Read-only + QA verification hooks (off during normal play)
  global.__DK = {
    getState: function(){
      return {
        mode: state.mode,
        level: state.level,
        stageIdx: state.stageIdx,
        board: state.board,
        score: state.score,
        highScore: state.highScore,
        lives: state.lives,
        bonus: state.bonus,
        mario: state.mario ? {
          x: state.mario.x,
          y: state.mario.y,
          vx: state.mario.vx,
          vy: state.mario.vy,
          onLadder: state.mario.onLadder,
          airborne: state.mario.airborne,
          hammer: state.mario.hammerTimer,
          alive: state.mario.alive
        } : null,
        rivetsLeft: state.geo ? state.geo.rivets.filter(function(r){ return r.present; }).length : 0,
        barrels: state.barrels.length,
        barrelList: state.barrels.map(function(b){ return { x: b.x, y: b.y, vx: b.vx, onLadder: b.onLadder }; }),
        fireballs: state.fireballs.length,
        fireList: state.fireballs.map(function(f){ return { x: f.x, y: f.y, dir: f.dir }; }),
        pies: state.pies.length,
        springs: state.springs.length,
        elevators: state.geo ? state.geo.elevators.length : 0,
        highScores: highScores.slice(),
        canvasRect: canvas.getBoundingClientRect().toJSON()
      };
    },
    getBoardGeo: function(){
      return state.geo;
    },
    jumpToBoard: function(board, level){
      state.level = level || 1;
      state.board = board;
      state.mode = "PLAYING";
      state.modeTimer = 0;
      initBoardPlay(board, false);
      render();
    },
    setScore: function(s){
      state.score = s;
      if (s > state.highScore) state.highScore = s;
    },
    triggerGameOver: function(){
      state.lives = 0;
      enterHighScoreOrGameOver();
      render();
    },
    stepFrames: function(n){
      for (var i = 0; i < n; i++) step();
      render();
    }
  };
})(window);
