// Original hand-drawn pixel art renderer for Donkey Kong remake (224x256 native)
(function(global){
  "use strict";

  // 5x7 crisp arcade bitmap font
  var FONT = {
    "A":["01110","10001","10001","11111","10001","10001","10001"],
    "B":["11110","10001","10001","11110","10001","10001","11110"],
    "C":["01110","10001","10000","10000","10000","10001","01110"],
    "D":["11100","10010","10001","10001","10001","10010","11100"],
    "E":["11111","10000","10000","11110","10000","10000","11111"],
    "F":["11111","10000","10000","11110","10000","10000","10000"],
    "G":["01110","10001","10000","10111","10001","10001","01110"],
    "H":["10001","10001","10001","11111","10001","10001","10001"],
    "I":["01110","00100","00100","00100","00100","00100","01110"],
    "J":["00111","00010","00010","00010","10010","10010","01100"],
    "K":["10001","10010","10100","11000","10100","10010","10001"],
    "L":["10000","10000","10000","10000","10000","10000","11111"],
    "M":["10001","11011","10101","10101","10001","10001","10001"],
    "N":["10001","11001","10101","10011","10001","10001","10001"],
    "O":["01110","10001","10001","10001","10001","10001","01110"],
    "P":["11110","10001","10001","11110","10000","10000","10000"],
    "Q":["01110","10001","10001","10001","10101","10010","01101"],
    "R":["11110","10001","10001","11110","10100","10010","10001"],
    "S":["01111","10000","10000","01110","00001","00001","11110"],
    "T":["11111","00100","00100","00100","00100","00100","00100"],
    "U":["10001","10001","10001","10001","10001","10001","01110"],
    "V":["10001","10001","10001","10001","10001","01010","00100"],
    "W":["10001","10001","10001","10101","10101","11011","10001"],
    "X":["10001","10001","01010","00100","01010","10001","10001"],
    "Y":["10001","10001","01010","00100","00100","00100","00100"],
    "Z":["11111","00001","00010","00100","01000","10000","11111"],
    "0":["01110","10011","10101","10101","11001","10001","01110"],
    "1":["00100","01100","00100","00100","00100","00100","01110"],
    "2":["01110","10001","00001","00110","01000","10000","11111"],
    "3":["11110","00001","00001","01110","00001","00001","11110"],
    "4":["00010","00110","01010","10010","11111","00010","00010"],
    "5":["11111","10000","11110","00001","00001","10001","01110"],
    "6":["01110","10000","11110","10001","10001","10001","01110"],
    "7":["11111","00001","00010","00100","01000","01000","01000"],
    "8":["01110","10001","10001","01110","10001","10001","01110"],
    "9":["01110","10001","10001","01111","00001","00010","01100"],
    "!":["00100","00100","00100","00100","00100","00000","00100"],
    "?":["01110","10001","00001","00110","00100","00000","00100"],
    "=":["00000","00000","11111","00000","11111","00000","00000"],
    "-":["00000","00000","00000","11111","00000","00000","00000"],
    ":":["00000","00100","00100","00000","00100","00100","00000"],
    ".":["00000","00000","00000","00000","00000","00100","00100"],
    "/":["00001","00010","00010","00100","01000","01000","10000"],
    " ":["00000","00000","00000","00000","00000","00000","00000"]
  };

  function drawText(ctx, text, x, y, color, scale){
    var s = scale || 1;
    ctx.fillStyle = color || "#ffffff";
    var str = String(text).toUpperCase();
    var cx = Math.round(x);
    var cy = Math.round(y);
    for (var i = 0; i < str.length; i++) {
      var g = FONT[str[i]] || FONT[" "];
      for (var r = 0; r < 7; r++) {
        var row = g[r];
        for (var c = 0; c < 5; c++) {
          if (row[c] === "1") ctx.fillRect(cx + c * s, cy + r * s, s, s);
        }
      }
      cx += 6 * s;
    }
  }

  function drawTextCentered(ctx, text, y, color, scale){
    var s = scale || 1;
    var w = String(text).length * 6 * s - s;
    drawText(ctx, text, Math.round((224 - w) / 2), y, color, s);
  }

  function drawGrid(ctx, grid, pal, x, y, flip){
    var h = grid.length;
    var w = grid[0].length;
    var ox = Math.round(x);
    var oy = Math.round(y);
    for (var r = 0; r < h; r++) {
      var row = grid[r];
      for (var c = 0; c < w; c++) {
        var ch = row[c];
        if (ch === "." || !pal[ch]) continue;
        ctx.fillStyle = pal[ch];
        var px = flip ? (ox + (w - 1 - c)) : (ox + c);
        ctx.fillRect(px, oy + r, 1, 1);
      }
    }
  }

  // Palettes
  var P_MARIO = {
    R:"#ff2838", // cap & shirt
    B:"#2850ff", // overalls
    S:"#fcbcb0", // skin
    H:"#883000", // hair/mustache/boots
    Y:"#ffd840"  // buttons
  };

  var MARIO_IDLE = [
    "...RRRRR....",
    "..RRRRRRRR..",
    "..HHHSSHS...",
    ".HSHSSSHSS..",
    ".HSHHSSSHSS.",
    ".HHSSSSHHHH.",
    "...SSSSSS...",
    "..RBRRRBR...",
    ".RRRBRBBRR..",
    ".SSBBBBBBSS.",
    ".SSBYBBYBSS.",
    "...BBBBBB...",
    "..BBB..BBB..",
    "..HHH..HHH..",
    ".HHHH..HHHH."
  ];
  var MARIO_WALK1 = [
    "...RRRRR....",
    "..RRRRRRRR..",
    "..HHHSSHS...",
    ".HSHSSSHSS..",
    ".HSHHSSSHSS.",
    ".HHSSSSHHHH.",
    "...SSSSSS...",
    "..RBRRRBR...",
    ".RRBBBBBRR..",
    ".SSBYBBYBSS.",
    "...BBBBBB...",
    "..BBB..BBB..",
    ".HHH....HHH.",
    ".HHH....HHH.",
    "............"
  ];
  var MARIO_WALK2 = [
    "...RRRRR....",
    "..RRRRRRRR..",
    "..HHHSSHS...",
    ".HSHSSSHSS..",
    ".HSHHSSSHSS.",
    ".HHSSSSHHHH.",
    "...SSSSSS...",
    "...RBRBBR...",
    "..RRBBBBRR..",
    "..SBYBBYBS..",
    "...BBBBBB...",
    "...BB..BB...",
    "...HH..HH...",
    "..HHH..HHH..",
    "............"
  ];
  var MARIO_JUMP = [
    "...RRRRR.SS.",
    "..RRRRRRRRS.",
    "..HHHSSHS...",
    ".HSHSSSHSS..",
    ".HSHHSSSHSS.",
    ".HHSSSSHHHH.",
    "...SSSSSS...",
    ".RRBRRRBRR..",
    "SSBBBBBBB...",
    "...BYBBYB...",
    "..BBBBBBBB..",
    ".HHH....HHH.",
    ".HH......HH.",
    "............",
    "............"
  ];
  var MARIO_CLIMB1 = [
    "...RRRRRR...",
    "..RRRRRRRR..",
    "..HHHHHHHH..",
    ".SHHHHHHHHS.",
    ".SSRRRRRRSS.",
    "..RBBBBBB...",
    "..RBBBBBB...",
    "...BBBBBB...",
    "..BBB..BBB..",
    "..HHH...BB..",
    "..HHH...HH..",
    "........HH..",
    "............",
    "............",
    "............"
  ];
  var MARIO_CLIMB2 = [
    "...RRRRRR...",
    "..RRRRRRRR..",
    "..HHHHHHHH..",
    ".SHHHHHHHHS.",
    ".SSRRRRRRSS.",
    "...BBBBBBR..",
    "...BBBBBBR..",
    "...BBBBBB...",
    "..BBB..BBB..",
    "..BB...HHH..",
    "..HH...HHH..",
    "..HH........",
    "............",
    "............",
    "............"
  ];
  var MARIO_DEAD = [
    "....YYYY....",
    "...Y....Y...",
    "....YYYY....",
    "............",
    "..RRRRRRRR..",
    "..HHSSSSHH..",
    "..RRRRRRRR..",
    ".BBBBBBBBBB.",
    ".HH..BB..HH.",
    "............"
  ];

  var P_PAULINE = {
    P:"#ff58d0", // pink dress
    W:"#ffffff", // highlight/skin
    O:"#ff9820", // hair
    B:"#3838ff"  // shoes
  };
  var PAULINE_1 = [
    "..OOOOO.....",
    ".OOOWWWO....",
    ".OOWWWWW....",
    "..OOWWW.....",
    "...PPPP.....",
    "..PPPPPP....",
    ".WPPPPPPW...",
    "..PPPPPP....",
    ".PPPPPPPP...",
    ".PPPPPPPP...",
    ".PPWWWWPP...",
    "...BBBB.....",
    "..BB..BB...."
  ];
  var PAULINE_2 = [
    "..OOOOO.....",
    ".OOOWWWO..W.",
    ".OOWWWWW.P..",
    "..OOWWWPP...",
    "...PPPP.....",
    "..PPPPPP....",
    ".WPPPPPP....",
    "..PPPPPP....",
    ".PPPPPPPP...",
    ".PPPPPPPP...",
    ".PPWWWWPP...",
    "...BBBB.....",
    "..BB..BB...."
  ];

  // Draw Donkey Kong (procedural crisp pixel art ~36x30 centered at x, bottom at y)
  function drawKong(ctx, x, y, pose, tick, orangeMini){
    var cx = Math.round(x);
    var by = Math.round(y);
    var fur = orangeMini ? "#ff7818" : "#b82808";
    var dark = orangeMini ? "#c84800" : "#781400";
    var skin = orangeMini ? "#ffd088" : "#f8b890";
    var white = "#ffffff";
    var black = "#000000";

    if (orangeMini) {
      // Compact "HOW HIGH CAN YOU GET?" Kong (24x20)
      var mx = cx - 12, my = by - 20;
      ctx.fillStyle = fur;
      ctx.fillRect(mx + 6, my + 0, 12, 6);
      ctx.fillRect(mx + 2, my + 5, 20, 11);
      ctx.fillRect(mx + 0, my + 7, 4, 8);
      ctx.fillRect(mx + 20, my + 7, 4, 8);
      ctx.fillRect(mx + 3, my + 16, 6, 4);
      ctx.fillRect(mx + 15, my + 16, 6, 4);
      ctx.fillStyle = skin;
      ctx.fillRect(mx + 7, my + 2, 10, 6);
      ctx.fillRect(mx + 6, my + 9, 12, 6);
      ctx.fillRect(mx + 2, my + 18, 6, 2);
      ctx.fillRect(mx + 16, my + 18, 6, 2);
      ctx.fillStyle = white;
      ctx.fillRect(mx + 8, my + 5, 8, 3);
      ctx.fillStyle = black;
      ctx.fillRect(mx + 9, my + 3, 2, 1);
      ctx.fillRect(mx + 13, my + 3, 2, 1);
      ctx.fillRect(mx + 10, my + 6, 1, 1);
      ctx.fillRect(mx + 13, my + 6, 1, 1);
      return;
    }

    ctx.save();
    if (pose === "tumble") {
      // Upside-down tumbling Kong for 100m victory
      ctx.translate(cx, by - 16);
      ctx.scale(1, -1);
      cx = 0; by = 16;
    }

    var lx = cx - 18;
    var ty = by - 30;

    if (pose === "climb1" || pose === "climb2") {
      // Back view climbing ladder carrying Pauline
      var upL = pose === "climb1" ? -3 : 2;
      var upR = pose === "climb1" ? 2 : -3;
      ctx.fillStyle = fur;
      ctx.fillRect(lx + 11, ty + 2, 14, 10); // head
      ctx.fillRect(lx + 6, ty + 10, 24, 14); // back
      // arms
      ctx.fillRect(lx + 1, ty + 6 + upL, 7, 10);
      ctx.fillRect(lx + 28, ty + 6 + upR, 7, 10);
      // legs
      ctx.fillRect(lx + 6, ty + 22 + upR, 8, 7);
      ctx.fillRect(lx + 22, ty + 22 + upL, 8, 7);
      ctx.fillStyle = skin;
      ctx.fillRect(lx + 6, ty + 27 + upR, 8, 3);
      ctx.fillRect(lx + 22, ty + 27 + upL, 8, 3);
      // Pauline tucked under right arm
      ctx.fillStyle = "#ff58d0";
      ctx.fillRect(lx + 24, ty + 12, 10, 7);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(lx + 31, ty + 13, 4, 4);
      ctx.fillStyle = "#3838ff";
      ctx.fillRect(lx + 23, ty + 16, 4, 4);
      ctx.restore();
      return;
    }

    // Standard front-facing / roaring / barrel-throwing Kong
    // Legs
    ctx.fillStyle = fur;
    ctx.fillRect(lx + 4, ty + 20, 10, 8);
    ctx.fillRect(lx + 22, ty + 20, 10, 8);
    ctx.fillStyle = skin;
    ctx.fillRect(lx + 2, ty + 27, 11, 3);
    ctx.fillRect(lx + 23, ty + 27, 11, 3);

    // Torso
    ctx.fillStyle = fur;
    ctx.fillRect(lx + 6, ty + 9, 24, 15);
    ctx.fillStyle = dark;
    ctx.fillRect(lx + 8, ty + 22, 20, 2);
    // Chest
    ctx.fillStyle = skin;
    ctx.fillRect(lx + 11, ty + 13, 14, 9);
    ctx.fillStyle = fur;
    ctx.fillRect(lx + 17, ty + 13, 2, 4);

    // Head
    ctx.fillStyle = fur;
    ctx.fillRect(lx + 10, ty + 0, 16, 11);
    ctx.fillRect(lx + 8, ty + 3, 20, 7);
    // Face
    ctx.fillStyle = skin;
    ctx.fillRect(lx + 11, ty + 2, 14, 9);
    // Eyes
    ctx.fillStyle = white;
    ctx.fillRect(lx + 13, ty + 3, 4, 3);
    ctx.fillRect(lx + 19, ty + 3, 4, 3);
    ctx.fillStyle = black;
    ctx.fillRect(lx + 14, ty + 4, 2, 2);
    ctx.fillRect(lx + 20, ty + 4, 2, 2);
    // Mouth / grin
    if (pose === "roar" || pose === "thumpL" || pose === "thumpR" || pose === "grin") {
      ctx.fillStyle = white;
      ctx.fillRect(lx + 12, ty + 7, 12, 3);
      ctx.fillStyle = black;
      ctx.fillRect(lx + 14, ty + 8, 2, 1);
      ctx.fillRect(lx + 17, ty + 8, 2, 1);
      ctx.fillRect(lx + 20, ty + 8, 2, 1);
    } else {
      ctx.fillStyle = dark;
      ctx.fillRect(lx + 13, ty + 8, 10, 2);
    }

    // Arms based on pose
    ctx.fillStyle = fur;
    if (pose === "thumpL") {
      ctx.fillRect(lx + 0, ty + 4, 7, 10); // left arm raised
      ctx.fillRect(lx + 28, ty + 10, 7, 11); // right arm on chest
      ctx.fillStyle = skin;
      ctx.fillRect(lx + 1, ty + 2, 5, 3);
      ctx.fillRect(lx + 21, ty + 15, 6, 4);
    } else if (pose === "thumpR") {
      ctx.fillRect(lx + 1, ty + 10, 7, 11); // left arm on chest
      ctx.fillRect(lx + 29, ty + 4, 7, 10); // right arm raised
      ctx.fillStyle = skin;
      ctx.fillRect(lx + 9, ty + 15, 6, 4);
      ctx.fillRect(lx + 30, ty + 2, 5, 3);
    } else if (pose === "grab") {
      ctx.fillRect(lx + 0, ty + 11, 8, 11);
      ctx.fillRect(lx + 26, ty + 11, 8, 10);
      drawBarrel(ctx, lx + 3, ty + 18, 0, false, false);
    } else if (pose === "roll") {
      ctx.fillRect(lx + 2, ty + 11, 7, 10);
      ctx.fillRect(lx + 28, ty + 12, 8, 10);
      drawBarrel(ctx, lx + 32, ty + 22, 1, false, false);
    } else if (pose === "dropBlue") {
      ctx.fillRect(lx + 1, ty + 11, 7, 11);
      ctx.fillRect(lx + 28, ty + 11, 7, 11);
      drawBarrel(ctx, cx, ty + 22, 0, true, true);
    } else {
      // Idle arms resting
      ctx.fillRect(lx + 1, ty + 10, 7, 13);
      ctx.fillRect(lx + 28, ty + 10, 7, 13);
      ctx.fillStyle = skin;
      ctx.fillRect(lx + 1, ty + 21, 5, 3);
      ctx.fillRect(lx + 30, ty + 21, 5, 3);
    }

    ctx.restore();
  }

  function drawMario(ctx, m, tick){
    var x = Math.round(m.x) - 6;
    var y = Math.round(m.y) - 15;
    if (!m.alive) {
      if (m.deathTimer < 160) {
        var rot = Math.floor(m.deathTimer / 8) % 4;
        ctx.save();
        ctx.translate(Math.round(m.x), Math.round(m.y) - 7);
        ctx.rotate(rot * Math.PI / 2);
        drawGrid(ctx, MARIO_IDLE, P_MARIO, -6, -8, false);
        ctx.restore();
      } else {
        drawGrid(ctx, MARIO_DEAD, P_MARIO, x, Math.round(m.y) - 10, false);
      }
      return;
    }

    var flip = m.facing < 0;
    var spr = MARIO_IDLE;
    if (m.onLadder) {
      spr = (Math.floor(m.anim / 6) % 2 === 0) ? MARIO_CLIMB1 : MARIO_CLIMB2;
      flip = false;
    } else if (m.airborne) {
      spr = MARIO_JUMP;
    } else if (m.moving) {
      spr = (Math.floor(m.anim / 4) % 2 === 0) ? MARIO_WALK1 : MARIO_WALK2;
    }
    drawGrid(ctx, spr, P_MARIO, x, y, flip);

    // Hammer overlay when active
    if (m.hammerTimer > 0) {
      var swingDown = (Math.floor(m.hammerTimer / 8) % 2 === 0);
      var flash = (m.hammerTimer < 120 && Math.floor(m.hammerTimer / 6) % 2 === 0);
      var headCol = flash ? "#ffd840" : "#b82018";
      var handleCol = "#f8c890";
      if (swingDown) {
        var hx = flip ? (Math.round(m.x) - 16) : (Math.round(m.x) + 6);
        var hy = Math.round(m.y) - 11;
        ctx.fillStyle = handleCol;
        ctx.fillRect(flip ? hx + 6 : hx - 2, hy + 3, 6, 2);
        ctx.fillStyle = headCol;
        ctx.fillRect(hx, hy, 8, 8);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(hx + 2, hy + 1, 2, 2);
      } else {
        var ux = Math.round(m.x) - 4;
        var uy = Math.round(m.y) - 24;
        ctx.fillStyle = handleCol;
        ctx.fillRect(ux + 3, uy + 7, 2, 5);
        ctx.fillStyle = headCol;
        ctx.fillRect(ux, uy, 9, 7);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(ux + 2, uy + 1, 2, 2);
      }
    }
  }

  function drawPauline(ctx, x, y, tick, showHelp){
    var spr = (Math.floor(tick / 20) % 2 === 0) ? PAULINE_1 : PAULINE_2;
    drawGrid(ctx, spr, P_PAULINE, Math.round(x) - 6, Math.round(y) - 13, false);
    if (showHelp) {
      drawText(ctx, "HELP!", Math.round(x) + 10, Math.round(y) - 18, "#40e8ff", 1);
    }
  }

  function drawHeart(ctx, x, y, broken){
    var cx = Math.round(x) - 6;
    var cy = Math.round(y) - 5;
    ctx.fillStyle = "#ff48a8";
    ctx.fillRect(cx + 1, cy, 4, 2);
    ctx.fillRect(cx + 7, cy, 4, 2);
    ctx.fillRect(cx, cy + 2, 12, 3);
    ctx.fillRect(cx + 2, cy + 5, 8, 2);
    ctx.fillRect(cx + 4, cy + 7, 4, 2);
    ctx.fillRect(cx + 5, cy + 9, 2, 1);
    if (broken) {
      ctx.fillStyle = "#000000";
      ctx.fillRect(cx + 5, cy + 1, 2, 3);
      ctx.fillRect(cx + 6, cy + 4, 2, 3);
      ctx.fillRect(cx + 5, cy + 7, 2, 3);
    }
  }

  function drawBarrel(ctx, x, y, frame, blue, tumbling){
    var cx = Math.round(x);
    var cy = Math.round(y);
    var body = blue ? "#2858ff" : "#e88820";
    var rim = blue ? "#80d8ff" : "#ffd080";
    var band = blue ? "#ffffff" : "#883000";
    if (tumbling) {
      ctx.fillStyle = body;
      ctx.fillRect(cx - 7, cy - 5, 14, 10);
      ctx.fillStyle = rim;
      ctx.fillRect(cx - 7, cy - 4, 14, 1);
      ctx.fillRect(cx - 7, cy + 3, 14, 1);
      ctx.fillStyle = band;
      ctx.fillRect(cx - 3, cy - 5, 2, 10);
      ctx.fillRect(cx + 1, cy - 5, 2, 10);
      return;
    }
    ctx.fillStyle = body;
    ctx.fillRect(cx - 5, cy - 6, 10, 12);
    ctx.fillRect(cx - 6, cy - 4, 12, 8);
    ctx.fillStyle = rim;
    ctx.fillRect(cx - 4, cy - 5, 8, 1);
    ctx.fillRect(cx - 4, cy + 4, 8, 1);
    // Rotating stave dots
    ctx.fillStyle = band;
    var f = frame % 4;
    if (f === 0) {
      ctx.fillRect(cx - 3, cy - 2, 2, 2);
      ctx.fillRect(cx + 1, cy + 1, 2, 2);
    } else if (f === 1) {
      ctx.fillRect(cx - 1, cy - 3, 2, 2);
      ctx.fillRect(cx - 1, cy + 1, 2, 2);
    } else if (f === 2) {
      ctx.fillRect(cx + 1, cy - 2, 2, 2);
      ctx.fillRect(cx - 3, cy + 1, 2, 2);
    } else {
      ctx.fillRect(cx - 3, cy - 1, 2, 2);
      ctx.fillRect(cx + 1, cy - 1, 2, 2);
    }
  }

  function drawStackedBarrels(ctx, x, y){
    for (var row = 0; row < 2; row++) {
      for (var col = 0; col < 2; col++) {
        var bx = x + col * 11;
        var by = y - row * 16;
        ctx.fillStyle = "#e88820";
        ctx.fillRect(bx, by - 15, 9, 15);
        ctx.fillStyle = "#ffd080";
        ctx.fillRect(bx + 1, by - 15, 2, 15);
        ctx.fillStyle = "#883000";
        ctx.fillRect(bx, by - 12, 9, 2);
        ctx.fillRect(bx, by - 4, 9, 2);
      }
    }
  }

  function drawOilDrum(ctx, x, y, lit, tick){
    var lx = Math.round(x) - 8;
    var by = Math.round(y);
    ctx.fillStyle = "#1840d8";
    ctx.fillRect(lx, by - 16, 16, 16);
    ctx.fillStyle = "#60c0ff";
    ctx.fillRect(lx, by - 15, 16, 1);
    ctx.fillRect(lx, by - 2, 16, 1);
    drawText(ctx, "OIL", lx + 1, by - 11, "#ffffff", 1);
    if (lit) {
      var f = Math.floor(tick / 6) % 2;
      ctx.fillStyle = "#ff3010";
      ctx.fillRect(lx + 2, by - 23 - f, 12, 7 + f);
      ctx.fillRect(lx + 4, by - 26 + f, 8, 4);
      ctx.fillStyle = "#ffd820";
      ctx.fillRect(lx + 4, by - 21 - f, 8, 5 + f);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(lx + 6, by - 19, 4, 3);
    }
  }

  function drawFireball(ctx, x, y, vulnerable, tick, dir){
    var cx = Math.round(x);
    var cy = Math.round(y);
    var f = Math.floor(tick / 6) % 2;
    var outer = vulnerable ? "#2860ff" : "#ff3810";
    var inner = vulnerable ? "#80e8ff" : "#ffd820";
    ctx.fillStyle = outer;
    ctx.fillRect(cx - 5, cy - 11, 10, 10);
    ctx.fillRect(cx - 6, cy - 9, 12, 6);
    // Flame tips
    ctx.fillRect(cx - 4 + f, cy - 14, 3, 3);
    ctx.fillRect(cx + 1 - f, cy - 13, 3, 2);
    ctx.fillStyle = inner;
    ctx.fillRect(cx - 4, cy - 9, 8, 6);
    // Eyes
    ctx.fillStyle = "#ffffff";
    var ex = dir >= 0 ? 1 : -1;
    ctx.fillRect(cx - 3 + ex, cy - 8, 2, 3);
    ctx.fillRect(cx + 1 + ex, cy - 8, 2, 3);
    ctx.fillStyle = "#000000";
    ctx.fillRect(cx - 2 + ex, cy - 7, 1, 2);
    ctx.fillRect(cx + 2 + ex, cy - 7, 1, 2);
  }

  function drawPie(ctx, x, y){
    var cx = Math.round(x);
    var by = Math.round(y);
    ctx.fillStyle = "#c8d0d8";
    ctx.fillRect(cx - 6, by - 6, 12, 6);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(cx - 4, by - 8, 8, 3);
    ctx.fillStyle = "#687888";
    ctx.fillRect(cx - 6, by - 2, 12, 2);
  }

  function drawSpring(ctx, x, y, coiled){
    var cx = Math.round(x);
    var cy = Math.round(y);
    ctx.fillStyle = "#40e8ff";
    if (coiled) {
      ctx.fillRect(cx - 5, cy - 9, 10, 2);
      ctx.fillRect(cx - 4, cy - 6, 8, 2);
      ctx.fillRect(cx - 5, cy - 3, 10, 2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx - 3, cy - 8, 6, 1);
      ctx.fillRect(cx - 3, cy - 5, 6, 1);
    } else {
      ctx.fillRect(cx - 5, cy - 13, 10, 2);
      ctx.fillRect(cx - 3, cy - 10, 6, 2);
      ctx.fillRect(cx - 5, cy - 7, 10, 2);
      ctx.fillRect(cx - 3, cy - 4, 6, 2);
      ctx.fillRect(cx - 5, cy - 1, 10, 2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx - 2, cy - 12, 4, 1);
    }
  }

  function drawHammerPickup(ctx, x, y){
    var cx = Math.round(x);
    var cy = Math.round(y);
    ctx.fillStyle = "#b82018";
    ctx.fillRect(cx - 5, cy - 8, 10, 6);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(cx - 3, cy - 7, 2, 2);
    ctx.fillStyle = "#f8c890";
    ctx.fillRect(cx - 1, cy - 2, 2, 6);
  }

  function drawPrize(ctx, x, y, kind){
    var cx = Math.round(x);
    var by = Math.round(y);
    if (kind === "umbrella") {
      ctx.fillStyle = "#ff58d0";
      ctx.fillRect(cx - 6, by - 11, 12, 4);
      ctx.fillRect(cx - 4, by - 13, 8, 2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx - 2, by - 11, 4, 3);
      ctx.fillRect(cx, by - 7, 1, 6);
      ctx.fillRect(cx - 2, by - 1, 3, 1);
    } else if (kind === "purse") {
      ctx.fillStyle = "#ff58d0";
      ctx.fillRect(cx - 5, by - 8, 10, 8);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx - 3, by - 10, 6, 2);
      ctx.fillRect(cx - 1, by - 6, 2, 2);
    } else {
      // hat
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx - 6, by - 4, 12, 3);
      ctx.fillRect(cx - 4, by - 8, 8, 4);
      ctx.fillStyle = "#ff58d0";
      ctx.fillRect(cx - 4, by - 5, 8, 1);
    }
  }

  function drawRivet(ctx, x, y){
    var cx = Math.round(x);
    var ty = Math.round(y);
    ctx.fillStyle = "#ffd820";
    ctx.fillRect(cx - 3, ty, 6, 8);
    ctx.fillStyle = "#40e8ff";
    ctx.fillRect(cx - 4, ty - 1, 8, 2);
  }

  // Draw a truss girder segment (sloped or flat)
  function drawGirderSegment(ctx, x1, x2, yFn, style, rivets){
    var topCol, botCol, diagCol;
    if (style === "blue") {
      topCol = "#2060ff"; botCol = "#1030b8"; diagCol = "#40a8ff";
    } else if (style === "conveyor") {
      topCol = "#e88020"; botCol = "#984008"; diagCol = "#ffd080";
    } else {
      topCol = "#e82860"; botCol = "#981038"; diagCol = "#ff7898";
    }
    var startX = Math.max(0, Math.floor(x1));
    var endX = Math.min(224, Math.ceil(x2));
    for (var px = startX; px < endX; px++) {
      // Skip removed rivet gaps on 100m
      if (rivets) {
        var skip = false;
        for (var i = 0; i < rivets.length; i++) {
          var rv = rivets[i];
          if (!rv.present && Math.abs(px - rv.x) <= 4 && Math.abs(yFn(px) - rv.y) <= 2) {
            skip = true;
            break;
          }
        }
        if (skip) continue;
      }
      var gy = Math.round(yFn(px));
      ctx.fillStyle = topCol;
      ctx.fillRect(px, gy, 1, 2);
      ctx.fillStyle = botCol;
      ctx.fillRect(px, gy + 6, 1, 2);
      // Truss / rivet pattern
      if (style === "blue") {
        ctx.fillStyle = topCol;
        ctx.fillRect(px, gy + 2, 1, 4);
        if (px % 8 === 3 || px % 8 === 4) {
          ctx.fillStyle = "#000000";
          ctx.fillRect(px, gy + 3, 1, 2);
        }
      } else if (style === "conveyor") {
        ctx.fillStyle = topCol;
        ctx.fillRect(px, gy + 2, 1, 4);
        if (px % 8 >= 2 && px % 8 <= 5) {
          ctx.fillStyle = "#000000";
          ctx.fillRect(px, gy + 3, 1, 2);
        }
      } else {
        var m = px % 8;
        var diagY = (m < 4) ? (gy + 2 + m) : (gy + 5 - (m - 4));
        ctx.fillStyle = diagCol;
        ctx.fillRect(px, diagY, 1, 1);
      }
    }
  }

  function drawPulley(ctx, x, y, dir, tick){
    var cx = Math.round(x);
    var cy = Math.round(y) + 4;
    ctx.fillStyle = "#b0a0e0";
    ctx.fillRect(cx - 5, cy - 5, 10, 10);
    ctx.fillStyle = "#403070";
    ctx.fillRect(cx - 3, cy - 3, 6, 6);
    var ang = ((tick * (dir >= 0 ? 1 : -1)) >> 2) & 3;
    ctx.fillStyle = "#ff4060";
    if (ang === 0) ctx.fillRect(cx - 3, cy, 6, 1);
    else if (ang === 1) { ctx.fillRect(cx - 2, cy - 2, 2, 2); ctx.fillRect(cx + 1, cy + 1, 2, 2); }
    else if (ang === 2) ctx.fillRect(cx, cy - 3, 1, 6);
    else { ctx.fillRect(cx + 1, cy - 2, 2, 2); ctx.fillRect(cx - 2, cy + 1, 2, 2); }
  }

  function drawLadder(ctx, x, yTop, yBot, color, broken){
    var lx = Math.round(x) - 4;
    var yt = Math.round(yTop);
    var yb = Math.round(yBot);
    ctx.fillStyle = color || "#40e8ff";
    if (broken) {
      // Top stub + bottom stub with clear gap in middle
      var stubT = yt + 7;
      var stubB = yb - 9;
      ctx.fillRect(lx, yt, 1, stubT - yt);
      ctx.fillRect(lx + 7, yt, 1, stubT - yt);
      ctx.fillRect(lx, yt + 3, 8, 1);
      ctx.fillRect(lx, stubB, 1, yb - stubB);
      ctx.fillRect(lx + 7, stubB, 1, yb - stubB);
      for (var ry = stubB + 2; ry < yb; ry += 4) ctx.fillRect(lx, ry, 8, 1);
      return;
    }
    ctx.fillRect(lx, yt, 1, yb - yt);
    ctx.fillRect(lx + 7, yt, 1, yb - yt);
    for (var y = yt + 2; y < yb; y += 4) {
      ctx.fillRect(lx, y, 8, 1);
    }
  }

  function drawHud(ctx, state){
    drawText(ctx, "1UP", 22, 2, "#ff3030", 1);
    drawText(ctx, "HIGH SCORE", 76, 2, "#ff3030", 1);
    var sc = String(Math.floor(state.score)).padStart(6, "0");
    var hi = String(Math.floor(state.highScore)).padStart(6, "0");
    drawText(ctx, sc, 10, 11, "#ffffff", 1);
    drawText(ctx, hi, 88, 11, "#ffffff", 1);

    // Level indicator
    var lv = "L=" + String(state.level).padStart(2, "0");
    drawText(ctx, lv, 174, 22, "#3868ff", 1);

    // Life icons (remaining extra lives)
    var livesShow = Math.max(0, Math.min(5, state.lives - 1));
    for (var i = 0; i < livesShow; i++) {
      var lx = 10 + i * 9;
      ctx.fillStyle = "#ff2838";
      ctx.fillRect(lx + 1, 22, 5, 2);
      ctx.fillStyle = "#fcbcb0";
      ctx.fillRect(lx + 1, 24, 5, 2);
      ctx.fillStyle = "#2850ff";
      ctx.fillRect(lx, 26, 7, 3);
    }

    // Bonus box during play
    if (state.showBonus) {
      var bx = 170, by = 34;
      var boxCol = state.board === 4 ? "#ffd820" : (state.board === 2 ? "#e88020" : "#40e8ff");
      var lblCol = state.board === 4 ? "#3868ff" : (state.board === 2 ? "#e88020" : "#ff4080");
      ctx.strokeStyle = boxCol;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, 44, 18);
      ctx.fillStyle = "#000000";
      ctx.fillRect(bx + 4, by - 3, 36, 7);
      drawText(ctx, "BONUS", bx + 7, by - 3, lblCol, 1);
      var bStr = String(Math.max(0, state.bonus)).padStart(4, "0");
      drawText(ctx, bStr, bx + 10, by + 8, boxCol, 1);
    }
  }

  function drawTitleLogo(ctx, tick){
    // Hand-drawn retro arcade title banner (no trademarks)
    ctx.fillStyle = "#182880";
    ctx.fillRect(14, 42, 196, 48);
    ctx.strokeStyle = "#40e8ff";
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 42, 196, 48);
    ctx.strokeStyle = "#ff4060";
    ctx.lineWidth = 1;
    ctx.strokeRect(17, 45, 190, 42);

    drawTextCentered(ctx, "DONKEY", 50, "#ff4060", 2);
    drawTextCentered(ctx, "DONKEY", 49, "#ffd820", 2);
    drawTextCentered(ctx, "KONG", 70, "#40e8ff", 2);
    drawTextCentered(ctx, "KONG", 69, "#ffffff", 2);

    // Classic Kong pose beneath logo
    var pose = (Math.floor(tick / 20) % 2 === 0) ? "thumpL" : "thumpR";
    drawKong(ctx, 112, 134, pose, tick, false);
  }

  global.ART = {
    drawText: drawText,
    drawTextCentered: drawTextCentered,
    drawMario: drawMario,
    drawKong: drawKong,
    drawPauline: drawPauline,
    drawHeart: drawHeart,
    drawBarrel: drawBarrel,
    drawStackedBarrels: drawStackedBarrels,
    drawOilDrum: drawOilDrum,
    drawFireball: drawFireball,
    drawPie: drawPie,
    drawSpring: drawSpring,
    drawHammerPickup: drawHammerPickup,
    drawPrize: drawPrize,
    drawRivet: drawRivet,
    drawGirderSegment: drawGirderSegment,
    drawPulley: drawPulley,
    drawLadder: drawLadder,
    drawHud: drawHud,
    drawTitleLogo: drawTitleLogo
  };
})(window);
