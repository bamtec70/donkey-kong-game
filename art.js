// Tight hand-drawn pixel-matrix art renderer for Donkey Kong remake (224x256 native)
// 100% original pixel matrices, zero ripped ROM data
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


  // =====================================================================
  // v4 artwork: detailed, shaded, outlined pixel art drawn from scratch.
  // Same anchor points and sprite footprints as before, so layout, hitboxes,
  // speed and timing are unchanged.
  // =====================================================================

  function R(ctx, x, y, w, h, c){ if (w <= 0 || h <= 0) return; ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function P(ctx, x, y, c){ ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); }

  // Draw a sprite from rows with an automatic dark outline around the silhouette.
  function sprite(ctx, rows, pal, x, y, flip, outline){
    var h = rows.length, w = 0, r, c;
    for (r = 0; r < h; r++) w = Math.max(w, rows[r].length);
    var ox = Math.round(x), oy = Math.round(y);
    function at(rr, cc){ if (rr < 0 || rr >= h || cc < 0) return "."; var row = rows[rr]; if (cc >= row.length) return "."; var ch = row[cc]; return (ch === "." || !pal[ch]) ? "." : ch; }
    if (outline) {
      ctx.fillStyle = outline;
      for (r = -1; r <= h; r++) for (c = -1; c <= w; c++) {
        if (at(r, c) !== ".") continue;
        if (at(r-1, c) !== "." || at(r+1, c) !== "." || at(r, c-1) !== "." || at(r, c+1) !== ".") {
          var px = flip ? (ox + (w - 1 - c)) : (ox + c);
          ctx.fillRect(px, oy + r, 1, 1);
        }
      }
    }
    for (r = 0; r < h; r++) for (c = 0; c < rows[r].length; c++) {
      var ch = rows[r][c];
      if (ch === "." || !pal[ch]) continue;
      ctx.fillStyle = pal[ch];
      ctx.fillRect(flip ? (ox + (w - 1 - c)) : (ox + c), oy + r, 1, 1);
    }
  }

  // ---------------- HERO (carpenter) ----------------
  var P_MARIO = {
    K:"#1a0a06",
    R:"#e8282c", r:"#a0141c", h:"#ff6a5a",          // cap
    S:"#ffc89a", s:"#d98a5e",                         // skin
    H:"#6a3414", m:"#4a220c",                         // hair / mustache
    B:"#2f5cf0", b:"#1b349c", l:"#6f96ff",            // shirt
    O:"#e0282c", o:"#9c1420", q:"#ff5a4a",            // overalls
    Y:"#ffd23a", y:"#c8901a",                         // buttons
    W:"#ffffff",
    N:"#7a3c18", n:"#4a220c",                         // boots
    G:"#f2f2f2"
  };
  var MARIO_IDLE = [
    ".....RRRRRR.....",
    "...RRHRRRRRRR...",
    "...RRRRRRRRRRRr.",
    "...HHHHSSWSS....",
    "..HHSHSSSWSSS...",
    "..HHSHHSSSWSSSs.",
    "..HHSSmmmmmmmms.",
    "...sSSSSSSSSss..",
    "....sSSSSSss....",
    "...BBBOOOOBBB...",
    "..BlBBOYYOOBBl..",
    ".SBlBBOOOOOBBlS.",
    ".SsBOOYOYYOOBSs.",
    "..sOOOOOOOOOOs..",
    "...OOOo..oOOO...",
    "..NNNNo..oNNNN..",
    ".NNNNNn..nNNNNN."
  ];
  var MARIO_WALK1 = [
    "................",
    ".....RRRRRR.....",
    "...RRHRRRRRRR...",
    "...RRRRRRRRRRRr.",
    "...HHHHSSWSS....",
    "..HHSHSSSWSSS...",
    "..HHSHHSSSWSSSs.",
    "..HHSSmmmmmmmms.",
    "...sSSSSSSSSss..",
    "....sSSSSSss....",
    "..BBBOOOOOOBBB..",
    ".SBlBOYYOOOBlBS.",
    ".SsBOOYOYYOOBs..",
    "..OOOOOOOOOOO...",
    ".OOOOo....oOOOO.",
    ".NNNNn.....nNNN.",
    "NNNNNn.....nNNNN"
  ];
  var MARIO_WALK2 = [
    "................",
    "................",
    ".....RRRRRR.....",
    "...RRHRRRRRRR...",
    "...RRRRRRRRRRRr.",
    "...HHHHSSWSS....",
    "..HHSHSSSWSSS...",
    "..HHSHHSSSWSSSs.",
    "..HHSSmmmmmmmms.",
    "...sSSSSSSSSss..",
    "....BBBOOOBBB...",
    "...BlBOYYOBlB...",
    "...SBOOYYOOBS...",
    "....OOOOOOOO....",
    "....OOO..OOO....",
    "...NNN....NNN...",
    "...NNNn..nNNN..."
  ];
  var MARIO_JUMP = [
    ".....RRRRRR..SS.",
    "...RRHRRRRRRRSS.",
    "...RRRRRRRRRRBl.",
    "...HHHHSSWSSBB..",
    "..HHSHSSSWSSB...",
    "..HHSHHSSSWSS...",
    "..HHSSmmmmmmmms.",
    "...sSSSSSSSSss..",
    "..BBBOOOOOOBB...",
    ".SBlBOYYOOOBB...",
    ".SsBOOYOYYOO....",
    "..OOOOOOOOOOO...",
    ".OOOOo...oOOOO..",
    "NNNNn.....nNNNN.",
    "NNNNn......nNNN.",
    "................",
    "................"
  ];
  var MARIO_CLIMB1 = [
    "....RRRRRRRR....",
    "...RRRRRRRRRR...",
    "..rRRRRRRRRRRr..",
    "..HHHHHHHHHHHH..",
    ".SHHHHHHHHHHHHS.",
    ".SSHHHHHHHHHHSS.",
    "..SBlBBBBBBlBS..",
    "...BlOOOOOOBl...",
    "...BBOOOOOOBB...",
    "...OOOOOOOOOO...",
    "..OOOoOOOOoOOO..",
    "..OOO......OOO..",
    "..NNN......OO...",
    "..NNNn.....NNN..",
    "...........NNN..",
    "................",
    "................"
  ];
  var MARIO_CLIMB2 = [
    "....RRRRRRRR....",
    "...RRRRRRRRRR...",
    "..rRRRRRRRRRRr..",
    "..HHHHHHHHHHHH..",
    ".SHHHHHHHHHHHHS.",
    ".SSHHHHHHHHHHSS.",
    "..SBlBBBBBBlBS..",
    "...lBOOOOOOlB...",
    "...BBOOOOOOBB...",
    "...OOOOOOOOOO...",
    "..OOOoOOOOoOOO..",
    "..OOO......OOO..",
    "...OO......NNN..",
    "..NNN.....nNNN..",
    "..NNN...........",
    "................",
    "................"
  ];
  var MARIO_DEAD = [
    ".....YYYYYY.....",
    "....YyyyyyyY....",
    ".....YYYYYY.....",
    "................",
    "...RRRRRRRRRR...",
    "..HHhSSSSShHH...",
    "..BlBBBBBBBBl...",
    ".OOOOOOOOOOOOOO.",
    ".NNN...OO...NNN.",
    "................"
  ];
  var LIFE_ICON = [
    "..RRRR..",
    ".RHRRRRR.",
    ".HHSSWSS",
    ".HSSWmSS",
    "..SSSSS.",
    ".BBOOBB.",
    ".BOYYOB.",
    ".OO..OO."
  ];

  // ---------------- LADY ----------------
  var P_PAULINE = {
    K:"#1a0a14",
    O:"#ff9a22", o:"#c8640c", h:"#ffd070",   // hair
    W:"#ffe2cc", w:"#e8b090",                 // skin
    P:"#ff4fc8", p:"#c0248e", l:"#ff9ae6",   // dress
    F:"#fff4fb",                              // frill
    B:"#3a4cff", b:"#1c269c",                 // shoes
    E:"#201018",
    R:"#ff3050"                               // lips
  };
  var PAULINE_1 = [
    ".....OOOOOO.....",
    "...OOhOOOOOOO...",
    "..OhOOOOOOOOOo..",
    ".OhOOWWWWWWOOo..",
    ".OOOOWEWWEWOOo..",
    "oOOOWWWWWWWWOo..",
    "oOO.WWwRWwWW.Oo.",
    ".oO..WWWWWW..Oo.",
    ".....wWWWWw.....",
    "....PPPPPPP.....",
    "...PlPPPPPlP....",
    "..WPlPPPPPPlPW..",
    "...PlPPPPPPlP...",
    "....PPPPPPPP....",
    "...PlPPPPPPlP...",
    "..PlPPPPPPPPlP..",
    ".PlPPPPPPPPPPlP.",
    ".pPPPPPPPPPPPPp.",
    ".FFFFFFFFFFFFFF.",
    "...BB......BB...",
    "..BBB.....BBB..."
  ];
  var PAULINE_2 = [
    ".....OOOOOO....W",
    "...OOhOOOOOOO.W.",
    "..OhOOOOOOOOOoP.",
    ".OhOOWWWWWWOOPP.",
    ".OOOOWEWWEWOPP..",
    "oOOOWWWWWWWPP...",
    "oOO.WWwRWwWP....",
    ".oO..WWWWWW.....",
    ".....wWWWWw.....",
    "....PPPPPPP.....",
    "...PlPPPPPlP....",
    "..WPlPPPPPPlP...",
    "...PlPPPPPPlP...",
    "....PPPPPPPP....",
    "...PlPPPPPPlP...",
    "..PlPPPPPPPPlP..",
    ".PlPPPPPPPPPPlP.",
    ".pPPPPPPPPPPPPp.",
    ".FFFFFFFFFFFFFF.",
    "...BB......BB...",
    "..BBB.....BBB..."
  ];
  // Carried sideways, head to the right, hair flowing, arms dangling. 30x13.
  // Carried sideways over the ape shoulder: hair, face, arms, flared dress, legs.
  // Carried sideways: hair, face, arms, flared dress, two legs.
  // Carried sideways: hair, face, arm, flared dress, two legs.
  var PAULINE_CARRIED = [
    "..................................OOOOOO....",
    "................................OOhOOOOOO...",
    "...............................OhOOOOOOOOo..",
    "..............................OhOOWWWWWWOo..",
    ".............................OOOOWEWWEWWOo..",
    "................PPPPPPPPPPPOOOOWWWWWWWWWOo..",
    "...............PlPPPPPPPPPPPoOO.WWwRWwWWOo..",
    "..............PlPPPPPPPPPPPP.oO..WWWWWWWOo..",
    "..BB.........PlPPPPPPPPPPPPPP.wWWWWWWWWw....",
    "..bBB.WWWWWWPlPPPPPPPPPPPPPPP..WWWWWWWW.....",
    "..BB..WWWWWWFFFFFFFFFFFFFFFFF...WWWW........",
    "...BB.wWWWWW.pPPPPPPPPPPPPPPp....WWW........",
    "...bBB.WWWW...PPPPPPPPPPPPPP......WW........",
    "....BB..WW.....PPPPPPPPPPP.........W........",
    ".................PPPPPPPP...................",
    "..................PPPPPP....................",
    "...................WW.......................",
    "...................WW.......................",
    "..................wWW.......................",
    "..................WW........................"
  ];

  // ---------------- APE ----------------
  var P_KONG = {
    K:"#140604",
    F:"#a83a14", D:"#6a2008", L:"#d8622a", H:"#f08a44", // fur
    S:"#f6c49a", T:"#cf9068", t:"#a86848",              // face / chest / muzzle
    W:"#ffffff", E:"#100604",
    M:"#7a2a14",                                         // mouth
    G:"#fff4d8"                                          // teeth
  };
  var KONG_IDLE = [
    "..........FF...HHHHHHH...FF...........",
    ".........FTTF.HHLLLLLLLLH.FTTF........",
    ".........FTTFLLFFFFFFFFFLFTTF.........",
    "..........FFLLFFSSSSSSSSFFLFF.........",
    "..........LLFFSSWWESSEWWSSFF..........",
    "..........LFFFSSEEESSEEEESSFF.........",
    "..........LFFFSSSSSSSSSSSSFFF.........",
    "..........LFFFSSSttttttSSSFFF.........",
    "..........LFFFFSSTtMMMMtTSSFFF........",
    ".........LLFFFFFSStttttTSSFFFFL.......",
    ".......LLLFFFFFFSSSSSSSSFFFFFFLLL.....",
    ".....LLFFFFFFFFFFSSSSSSFFFFFFFFFFLL...",
    "....LLFFFFFFFFFFFFSSSSFFFFFFFFFFFFLL..",
    "...LLFFFFFDFFFFFFFFFFFFFFFFDFFFFFFFLL.",
    "..LLFFFFFDDFFFFFFFFFFFFFFFFDDFFFFFFFLL",
    ".LLFFFFFFDDFFFFFFFFFFFFFFFFDDFFFFFFFFL",
    ".LFFFFFFFDD.FFFFSSSSSSSSFFFF.DDFFFFFFF",
    ".LFFFFFFFD..FFFSSSSSSSSSSFFF..DFFFFFFF",
    ".LFFFFFFFD..FFFSSSSSSSSSSFFF..DFFFFFFF",
    ".FFFFFFFFD..FFFFSSSSSSSSFFFF..DFFFFFFF",
    ".FFFFFFFF...FFFFFSSSSSSFFFFF...FFFFFFF",
    ".DFFFFFF....FFFFFFSSSSFFFFFF....FFFFFF",
    ".DFFFFFF....FFFFFFFFFFFFFFFF....FFFFFF",
    "..DFFFFF....FFFFFFFDFFFFFFFF....FFFFFD",
    "..DFFFF.....FFFFFFFFFFFFFFFF.....FFFFD",
    "..SSFFF....FFFFFFFFF.FFFFFFFF....FFFSS",
    "..SSSSF...FFFFFFFFF...FFFFFFFFF..FSSSS",
    "...SSSS..FFFFFFFFF.....FFFFFFFFF..SSS.",
    "........FFFFFFFFF.......FFFFFFFFF.....",
    ".......SSSSSSSSSD.......DSSSSSSSSS....",
    "......SSSESSSESSSD.....DSSSESSSESSS...",
    "......TTTTTTTTTTTT.....TTTTTTTTTTTT..."
  ];
  var KONG_THUMPL = [
    "...SSSS......FF.HHHHHHH...FF..........",
    "..SSFFSS....FTTFHHLLLLLLLLHFTTF.......",
    ".SSFFFFSS...FTTFHLLFFFFFFFFFLFTT......",
    ".FFFFFFFF....FFLLFFSSSSSSSSFFLFF......",
    ".FFFFFFFF...LLFFSSEESSEESSFF..........",
    ".FFFFFFFF...LFFFSSSSSSSSSSFFF.........",
    "..FFFFFF....LFFFSSWWESSEWWSSFF........",
    "..FFFFFFFL..LFFFFSSSSSSSSSSFFF........",
    "...FFFFFFFFLLFFFFSSttttttSSFFF........",
    "....FFFFFFFFFFFFFSTtMMMMtTSFFF........",
    ".....FFFFFFFFFFFFSStttttTSSFFFFL......",
    "......FFFFFFFFFFFSSSSSSSSFFFFFFLL.....",
    ".......FFFFFFFFFFFSSSSFFFFFFFFFFLL....",
    "........FDFFFFFFFFFFFFFFFFDFFFFFFLL...",
    "........DDFFFFFFFFFFFFFFFFDDFFFFFFFL..",
    ".........DDFFFFFFFFFFFFFFFFDDFFFFFFFLL",
    "..........DFFFFFSSSSSSSSFFFF.DDFFFFFFF",
    "..........FFFFFSSSSSSSSSSFFF..DFFFFFFF",
    "..........FFFFFSSSSSSSSSSFFF..DFFFFFFF",
    "..........FFFFFFSSSSSSSSFFFF..DFFFFFFF",
    "..........FFFFFFSSSSSSFFFFFF...FFFFFFF",
    "...........FFFFFFSSSSFFFFFF....FFFFFFF",
    "...........FFFFFFFFFFFFFFFF...SSFFFFFF",
    "...........FFFFFFFDFFFFFFFF..SSSSSFFFF",
    "...........FFFFFFFFFFFFFFFF...SSSSFFFF",
    "..........FFFFFFFFF.FFFFFFFF....FFFFFF",
    ".........FFFFFFFFF...FFFFFFFFF........",
    "........FFFFFFFFF.....FFFFFFFFF.......",
    ".......FFFFFFFFF.......FFFFFFFFF......",
    ".......SSSSSSSSSD.......DSSSSSSSSS....",
    "......SSSESSSESSSD.....DSSSESSSESSS...",
    "......TTTTTTTTTTTT.....TTTTTTTTTTTT..."
  ];
  var KONG_ROAR = [
    "..........FF...HHHHHHH...FF...........",
    ".........FTTF.HHLLLLLLLLH.FTTF........",
    ".........FTTFLLFFFFFFFFFLFTTF.........",
    "..........FFLLFFSSSSSSSSFFLFF.........",
    "..........LLFFSSWWESSEWWSSFF..........",
    "..........LFFFSSEEESSEEEESSFF.........",
    "..........LFFFSSSSSSSSSSSSFFF.........",
    "..........LFFFSSMMMMMMMMSSFFF.........",
    "..........LFFFFSMGGMMGGMSSFFFF........",
    ".........LLFFFFSMMMMMMMMSFFFFFL.......",
    ".......LLLFFFFFFSMMMMMMMSFFFFFFFLLL...",
    ".....LLFFFFFFFFFFSSSSSSFFFFFFFFFFLL...",
    "....LLFFFFFFFFFFFFSSSSFFFFFFFFFFFFLL..",
    "...LLFFFFFDFFFFFFFFFFFFFFFFDFFFFFFFLL.",
    "..LLFFFFFDDFFFFFFFFFFFFFFFFDDFFFFFFFLL",
    ".LLFFFFFFDDFFFFFFFFFFFFFFFFDDFFFFFFFFL",
    ".LFFFFFFFDD.FFFFSSSSSSSSFFFF.DDFFFFFFF",
    ".LFFFFFFFD..FFFSSSSSSSSSSFFF..DFFFFFFF",
    ".LFFFFFFFD..FFFSSSSSSSSSSFFF..DFFFFFFF",
    ".FFFFFFFFD..FFFFSSSSSSSSFFFF..DFFFFFFF",
    ".FFFFFFFF...FFFFFSSSSSSFFFFF...FFFFFFF",
    ".DFFFFFF....FFFFFFSSSSFFFFFF....FFFFFF",
    ".DFFFFFF....FFFFFFFFFFFFFFFF....FFFFFF",
    "..DFFFFF....FFFFFFFDFFFFFFFF....FFFFFD",
    "..DFFFF.....FFFFFFFFFFFFFFFF.....FFFFD",
    "..SSFFF....FFFFFFFFF.FFFFFFFF....FFFSS",
    "..SSSSF...FFFFFFFFF...FFFFFFFFF..FSSSS",
    "...SSSS..FFFFFFFFF.....FFFFFFFFF..SSS.",
    "........FFFFFFFFF.......FFFFFFFFF.....",
    ".......SSSSSSSSSD.......DSSSSSSSSS....",
    "......SSSESSSESSSD.....DSSSESSSESSS...",
    "......TTTTTTTTTTTT.....TTTTTTTTTTTT..."
  ];
  // Back view climbing, arms on the rails, legs alternating. 38x32.
  var KONG_CLIMB1 = [
    "..........FF....HHHHHHHH....FF........",
    ".........FDDFFHHLLLLLLLLHHFFDDF.......",
    ".....FFFF....HLLFFFFFFFFLLH....FFFF...",
    "....FFFFFF..HLLFFFFFFFFFFLLH..FFFFFF..",
    "....FLFFFF..LLFFFFFFFFFFFFLL..FFFFLF..",
    "....FLFFFF..LFFFFFFFFFFFFFFL..FFFFLF..",
    "....FLFFFF.LFFFFFDDDDDDFFFFFL.FFFFLF..",
    ".....FLFFFFFFFFFDDDDDDFFFFFFFFFFLF....",
    "......FLFFFFFFFDDDDDDDDFFFFFFFFLF.....",
    ".......FFFFFFFFFFFFFFFFFFFFFFFFFF.....",
    ".......FFDFFFFFFFFFFFFFFFFFFFFDFF.....",
    "......FFFDDFFFFFFFFFFFFFFFFFFDDFFF....",
    "......FFF.DDFFFFFFFFFFFFFFFFDD.FFF....",
    "......FFF..DFFFFFFFFFFFFFFFFD..FFF....",
    "......FFF...FFFFFFFFFFFFFFFF...FFF....",
    "......FFF...FFDDFFFFFFFFDDFF...FFF....",
    "......SSF...FFDDFFFFFFFFDDFF...FSS....",
    "......SSS...FFFFFFFFFFFFFFFF...SSS....",
    "......SSS...FFFFFFFFFFFFFFFF...SSS....",
    ".......S....FFFFDDDDDDDDFFFF....S.....",
    "............FFFDDDDDDDDDDFFF..........",
    "............FFFDDDDDDDDDDFFF..........",
    "...........FFFFFDDDDDDDDFFFFF.........",
    "...........FFFFFF......FFFFFF.........",
    "...........FFFFFF.......FFFFF.........",
    "...........FFFFF.........FFFF.........",
    "..........FFFFFF..........FFFF........",
    "..........FFFFFF..........FFFF........",
    "..........SSSSSS..........SSSS........",
    "..........SSESSS..........SSES........",
    "..........TTTTTT..........TTTT........",
    "......................................"
  ];
  var KONG_CLIMB2 = [
    "..........FF....HHHHHHHH....FF........",
    ".........FDDFFHHLLLLLLLLHHFFDDF.......",
    "...FFFF......HLLFFFFFFFFLLH......FFFF.",
    "..FFFFFF....HLLFFFFFFFFFFLLH....FFFFFF",
    "..FLFFFF....LLFFFFFFFFFFFFLL....FFFFLF",
    "..FLFFFF....LFFFFFFFFFFFFFFL....FFFFLF",
    "..FLFFFF...LFFFFFDDDDDDFFFFFL...FFFFLF",
    "...FLFFFFFFFFFFFDDDDDDFFFFFFFFFFLF....",
    "....FLFFFFFFFFFDDDDDDDDFFFFFFFFLF.....",
    ".....FFFFFFFFFFFFFFFFFFFFFFFFFFFF.....",
    ".....FFDFFFFFFFFFFFFFFFFFFFFFFDFF.....",
    "....FFFDDFFFFFFFFFFFFFFFFFFFFDDFFF....",
    "....FFF.DDFFFFFFFFFFFFFFFFFFDD.FFF....",
    "....FFF..DFFFFFFFFFFFFFFFFFFD..FFF....",
    "....FFF...FFFFFFFFFFFFFFFFFF...FFF....",
    "....FFF...FFDDFFFFFFFFDDFFFF...FFF....",
    "....FSS...FFDDFFFFFFFFDDFFFF...FSS....",
    "....SSS...FFFFFFFFFFFFFFFFFF...SSS....",
    "....SSS...FFFFFFFFFFFFFFFFFF...SSS....",
    ".....S....FFFFDDDDDDDDDDFFFF....S.....",
    "..........FFFDDDDDDDDDDDDFFF..........",
    "..........FFFDDDDDDDDDDDDFFF..........",
    ".........FFFFFDDDDDDDDDDFFFFF.........",
    ".........FFFFFF......FFFFFF...........",
    ".........FFFFF.......FFFFFF...........",
    ".........FFFF.........FFFFF...........",
    ".........FFFF..........FFFFFF.........",
    ".........FFFF..........FFFFFF.........",
    ".........SSSS..........SSSSSS.........",
    ".........SSES..........SSSESS.........",
    ".........TTTT..........TTTTTT.........",
    "......................................"
  ];
  // Side view knuckle-walk to the right, two frames. 38x32.
  var KONG_WALK1 = [
    ".......................FF.HHHHHHH.FF..",
    "......................FTTFHLLLLLLHFTTF",
    "......................FTTFHFFFFFFFFFLF",

    "......................LLFFSSSSSSSSFFL.",
    "......................LLFFSSWWESSEWWSS",
    "......................LFFFSSEEESSEEEES",
    "......................LFFFSSSSSSSSSSFF",
    ".....................LLFFFSSSttttttSSF",
    "..........LLLLLL....LLFFFFFSStttttTSSF",
    ".......LLLFFFFFFLLLLFFFFFFSSSSSSSSFFFF",
    ".....LLFFFFFFFFFFFFFFFFFFFSSSSSSFFFFFF",
    "....LLFFFFFFFFFFFFFFFFFFFFFFSSFFFFFFFF",
    "...LLFFFFFDFFFFFFFFFFFFFFFFFFFFFFFFFF.",
    "..LLFFFFFDDFFFFFFFFFFFFFFFFFFFFFFFFF..",
    "..LFFFFFFDDDFFFFFFFFFFFFFFFFFFFFFFF...",
    ".LLFFFFFFDDFFFFFFFFFFFFFFFFFFFFFF.....",
    ".LFFFFFFFDFFFFFFFFFFFFFFFFFFFFFFF.....",
    ".LFFFFFF.FFFFFFFFFFFFFFFFFFFF.FFFF....",
    ".FFFFFF..DFFFFFFFFFFFFFFFFDD...FFF....",
    "..FFFFF...DFFFFFFFFFFFFFFDD...........",
    "..FFFFF....FFFFFFFFFFFFFF.....FFFFF...",
    "..SSFFFF...FFFFFFFDFFFFFF....FFFFFF...",
    "..SSSSF....FFFFFFFFFFFFFF...FFFFFF....",
    "...SSSS...FFFFFFFFF.FFFFFFFF.FFFFF....",
    "..........FFFFFFFFF..FFFFFFFF.SSSS....",
    ".........FFFFFFFFF....FFFFFFFFSSSS....",
    "........FFFFFFFFF......FFFFFFFF.SS....",
    ".......SSSSSSSSSD.......DSSSSSSSSS....",
    "......SSSESSSESSSD.....DSSSESSSESSS...",
    "......TTTTTTTTTTTT.....TTTTTTTTTTTT...",
    "......................................",
    "......................................"
  ];
  var KONG_WALK2 = [
    ".......................FF.HHHHHHH.FF..",
    "......................FTTFHLLLLLLHFTTF",
    "......................FTTFHFFFFFFFFFLF",

    "......................LLFFSSSSSSSSFFL.",
    "......................LLFFSSWWESSEWWSS",
    "......................LFFFSSEEESSEEEES",
    "......................LFFFSSSSSSSSSSFF",
    ".....................LLFFFSSSttttttSSF",
    "..........LLLLLL....LLFFFFFSStttttTSSF",
    ".......LLLFFFFFFLLLLFFFFFFSSSSSSSSFFFF",
    ".....LLFFFFFFFFFFFFFFFFFFFSSSSSSFFFFFF",
    "....LLFFFFFFFFFFFFFFFFFFFFFFSSFFFFFFFF",
    "...LLFFFFFDFFFFFFFFFFFFFFFFFFFFFFFFFF.",
    "..LLFFFFFDDFFFFFFFFFFFFFFFFFFFFFFFFF..",
    "..LFFFFFFDDDFFFFFFFFFFFFFFFFFFFFFFF...",
    ".LLFFFFFFDDFFFFFFFFFFFFFFFFFFFFFF.....",
    ".LFFFFFFFDFFFFFFFFFFFFFFFFFFFFFFF.....",
    ".LFFFFFF.FFFFFFFFFFFFFFFFFFFF.FFFF....",
    ".FFFFFF..DFFFFFFFFFFFFFFFFDD...FFF....",
    "..FFFFF...DFFFFFFFFFFFFFFDD...........",
    "..FFFFF....FFFFFFFFFFFFFF....FFFFFF...",
    "...FFFFF...FFFFFFFDFFFFFF...FFFFFF....",
    "....FFFF...FFFFFFFFFFFFFF..FFFFFF.....",
    "..........FFFFFFFFF.FFFFFFFF.FFFF.....",
    "..........FFFFFFFFF..FFFFFFFF.SSS.....",
    ".........FFFFFFFFF....FFFFFFFFSSS.....",
    ".........FFFFFFFFF.....FFFFFFFF.......",
    "........SSSSSSSSSD......DSSSSSSSSS....",
    ".......SSSESSSESSSD....DSSSESSSESSS...",
    ".......TTTTTTTTTTTT....TTTTTTTTTTTT...",
    "......................................",
    "......................................"
  ];
  var P_KONG_MINI = {
    K:"#140604", F:"#c8501c", D:"#7a2a0c", L:"#ee7a38", H:"#ff9e58",
    S:"#f6c49a", T:"#cf9068", W:"#ffffff", E:"#100604"
  };
  var KONG_MINI = [
    ".......HHHHHH.......",
    ".....HHLLLLLLHH.....",
    "....HLLSSSSSSLLH....",
    "....LLSWEWWEWSLL....",
    "..LLLLSSSSSSSSLLLL..",
    ".LLFFFFSSSSSSFFFFLL.",
    "LLFFFFFFSSSSFFFFFFLL",
    "LFF.FFFFFSSFFFFF.FFL",
    "LFF.FFFFSSSSFFFF.FFL",
    "LFF..FFFFFFFFFF..FFL",
    "SSS...FFFFFFFF...SSS",
    ".S...FFFF..FFFF...S.",
    "....FFFF....FFFF....",
    "...SSSS......SSSS..."
  ];

  // ---------------- BARRELS ----------------
  var P_BARREL = { K:"#1c0a02", B:"#d8781c", L:"#ffc060", H:"#ffe6a8", D:"#8a3c08", S:"#5a2404", M:"#3a3a44", m:"#8a8a98" };
  var P_BARREL_BLUE = { K:"#04081c", B:"#2850e0", L:"#78b0ff", H:"#d0ecff", D:"#142c90", S:"#0a1858", M:"#d0d8ff", m:"#ffffff" };
  var BARREL_F0 = [
    "...LLLLLLLL...",
    ".LLBBBBBBBBLL.",
    "LBmBBBBBBBBmBL",
    "LBDBBBBBBBBDBL",
    "LBDBBBBBBBBDBL",
    "LBDBBBBBBBBDBL",
    "LBDSSBBBBSSDBL",
    "LBDBBBBBBBBDBL",
    "LBDBBBBBBBBDBL",
    "LBmBBBBBBBBmBL",
    ".DDBBBBBBBBDD.",
    "..SSDDDDDDSS..",
    "....SSSSSS...."
  ];
  var BARREL_F1 = [
    "...LLLLLLLL...",
    ".LLBBBBBBBBLL.",
    "LBBmBBBBBBmBBL",
    "LBBDBBBBBBDBBL",
    "LBBDBBBBBBDBBL",
    "LBBDBBBBBBDBBL",
    "LBBDSSBBSSDBBL",
    "LBBDBBBBBBDBBL",
    "LBBDBBBBBBDBBL",
    "LBBmBBBBBBmBBL",
    ".DDBBBBBBBBDD.",
    "..SSDDDDDDSS..",
    "....SSSSSS...."
  ];
  var BARREL_TUMBLE = [
    "..LLLLLLLLLLLL..",
    ".LBmBBBBBBBBmBL.",
    "LBmBBBBBBBBBBDBL",
    "LBDBLLLLLLLBBDBL",
    "LBDBBBBBBBBBBDBL",
    "LBDBBKBBBKBBSDBL",
    "LBDBBBBBBBBBBDBL",
    "LBmBBBBBBBBBmDBL",
    ".DDBBBBBBBBBDD..",
    "..SSDDDDDDSS...."
  ];

  // ---------------- FIRE ----------------
  var P_FIRE = { K:"#2a0602", R:"#f03010", O:"#ff8a14", Y:"#ffe040", W:"#fffbe0", E:"#201008" };
  var P_FIRE_BLUE = { K:"#020a2a", R:"#1848e0", O:"#38a0ff", Y:"#a0f0ff", W:"#ffffff", E:"#081030" };
  var FIRE_1 = [
    "......R.......",
    ".....ROR..R...",
    "....ROOR.ROR..",
    "...ROOOOROOOR.",
    "..ROOYYOOOOOR.",
    ".ROOYYYYYYOOOR",
    ".ROYYWWWWYYOOR",
    "ROOYWEWWYEWYOR",
    "ROOYWWWWWWYYOR",
    "ROOYYWWWWYYOOR",
    ".ROOYYYYYYYOOR",
    ".ROOOYYYYOOOR.",
    "..RROOOOOORR..",
    "...RRR..RRR..."
  ];
  var FIRE_2 = [
    "....R.........",
    "...ROR....R...",
    "...ROOR..ROR..",
    "..ROOOORROOOR.",
    ".ROOYYOOOOOR..",
    ".ROYYYYYYOOOR.",
    "ROYYWWWWYYOOOR",
    "ROYWWEWWYEWYOR",
    "ROYYWWWWWWYYOR",
    ".ROYYWWWWYYOR.",
    ".ROOYYYYYYOOR.",
    "..ROOOYYOOOR..",
    "...RROOOORR...",
    "....RR..RR...."
  ];

  // ---------------- PROPS ----------------
  var P_HAM = { K:"#1a0a06", R:"#d02820", L:"#ff7060", H:"#ffd0a0", D:"#9a5a28", S:"#6a3a14", W:"#ffffff", M:"#b0b0c0" };
  var HAMMER_PICKUP = [
    "..KKKKKKKK..",
    ".KLRRRRRRDK.",
    ".KLRRRRRRDK.",
    ".KRRRRRRRDK.",
    "..KKKHHKKK..",
    ".....HH.....",
    ".....HD.....",
    ".....HH.....",
    ".....HD.....",
    ".....HH.....",
    ".....HD.....",
    ".....SS....."
  ];
  var P_PRIZE = { K:"#1a0a14", P:"#ff4fc8", L:"#ff9ae6", W:"#ffffff", B:"#3a4cff", Y:"#ffd23a", R:"#e8282c", O:"#ff9a22" };
  var PRIZE_UMBRELLA = [
    ".....YY.....",
    "...RRRRRR...",
    "..RWRRRRWR..",
    ".RWWRRRRWWR.",
    "RWWRRWWRRWWR",
    "RRRRRRRRRRRR",
    ".....WW.....",
    ".....WW.....",
    ".....WW.....",
    ".....WW.....",
    "....WW......",
    "...WW.......",
    "............"
  ];
  var PRIZE_PURSE = [
    "....YYYY....",
    "...Y....Y...",
    "...Y....Y...",
    "..PPPPPPPP..",
    ".PLPPPPPPPP.",
    ".PLPPYYPPPP.",
    ".PLPPPPPPPP.",
    ".PPPPPPPPPP.",
    "..PPPPPPPP..",
    "............"
  ];
  var PRIZE_HAT = [
    "....PPPP....",
    "...PLPPPP...",
    "...PLPPPP...",
    "...PPRRPP...",
    "...PPRRPP...",
    ".PPPPPPPPPP.",
    "PPPPPPPPPPPP",
    ".BBBBBBBBBB.",
    "............"
  ];
  var P_PIE = { K:"#181820", W:"#ffffff", G:"#d8e0ea", D:"#8090a4", S:"#4a5668", Y:"#ffd23a" };
  var PIE_SPR = [
    "....KKKK....",
    "..KKWWWWKK..",
    ".KWWHHWWWWK.",
    "KWWWWWWWWWDK",
    "KGGWWWWWWDDK",
    ".KGGGGGGDDK.",
    "..KKDDDDKK..",
    "....KKKK...."
  ];
  var P_SPRING = { K:"#04141c", C:"#48e8ff", W:"#ffffff", B:"#1878b0", D:"#0c4068" };
  var SPRING_COILED = [
    ".KKKKKKKKKK.",
    "KCWWCCCCCCBK",
    ".KKKKKKKKKK.",
    "..KCCCCCBK..",
    ".KKKKKKKKKK.",
    "KCWWCCCCCCBK",
    ".KKKKKKKKKK.",
    "..KCCCCCBK..",
    ".KKKKKKKKKK.",
    "KCCCCCCCCBBK",
    ".KKKKKKKKKK."
  ];
  var SPRING_OPEN = [
    ".KKKKKKKKKK.",
    "KCWWCCCCCCBK",
    ".KKKKKKKKKK.",
    ".....KK.....",
    "....KCCK....",
    ".....KK.....",
    "..KCCCCCCK..",
    "...KKKKKK...",
    ".....KK.....",
    "....KCCK....",
    ".....KK.....",
    ".KKKKKKKKKK.",
    "KCCCCCCCCBBK",
    ".KKKKKKKKKK."
  ];

  function drawKong(ctx, x, y, pose, tick, orangeMini){
    var cx = Math.round(x);
    var by = Math.round(y);
    var O = "#140604";
    if (orangeMini) {
      sprite(ctx, KONG_MINI, P_KONG_MINI, cx - 10, by - 14, false, O);
      return;
    }
    ctx.save();
    if (pose === "tumble") {
      ctx.translate(cx, by - 15);
      ctx.scale(1, -1);
      sprite(ctx, KONG_ROAR, P_KONG, -19, -16, false, O);
      ctx.restore();
      return;
    }
    if (pose === "climb1" || pose === "climb2") {
      sprite(ctx, pose === "climb1" ? KONG_CLIMB1 : KONG_CLIMB2, P_KONG, cx - 19, by - 27, false, O);
      ctx.restore();
      return;
    }
    if (pose === "walk1" || pose === "walk2") {
      sprite(ctx, pose === "walk1" ? KONG_WALK1 : KONG_WALK2, P_KONG, cx - 19, by - 31, false, O);
    } else if (pose === "walkL1" || pose === "walkL2") {
      sprite(ctx, pose === "walkL1" ? KONG_WALK1 : KONG_WALK2, P_KONG, cx - 19, by - 31, true, O);
    } else if (pose === "thumpL") {
      sprite(ctx, KONG_THUMPL, P_KONG, cx - 19, by - 31, false, O);
    } else if (pose === "thumpR") {
      sprite(ctx, KONG_THUMPL, P_KONG, cx - 19, by - 31, true, O);
    } else if (pose === "roar" || pose === "grin") {
      sprite(ctx, KONG_ROAR, P_KONG, cx - 19, by - 31, false, O);
    } else if (pose === "grab") {
      sprite(ctx, KONG_IDLE, P_KONG, cx - 19, by - 31, false, O);
      drawBarrel(ctx, cx - 17, by - 11, 0, false, false);
    } else if (pose === "roll") {
      sprite(ctx, KONG_IDLE, P_KONG, cx - 19, by - 31, false, O);
      drawBarrel(ctx, cx + 17, by - 8, 1, false, false);
    } else if (pose === "dropBlue") {
      sprite(ctx, KONG_ROAR, P_KONG, cx - 19, by - 31, false, O);
      drawBarrel(ctx, cx, by - 8, 0, true, true);
    } else {
      var breathe = (Math.floor((tick || 0) / 30) % 2 === 0) ? 0 : 1;
      sprite(ctx, breathe ? KONG_IDLE : KONG_IDLE, P_KONG, cx - 19, by - 31, false, O);
    }
    ctx.restore();
  }

  function drawMario(ctx, m, tick){
    var x = Math.round(m.x) - 8;
    var y = Math.round(m.y) - 16;
    var O = "#140806";
    if (!m.alive) {
      if (m.deathTimer < 150) {
        var rot = Math.floor(m.deathTimer / 8) % 4;
        ctx.save();
        ctx.translate(Math.round(m.x), Math.round(m.y) - 8);
        ctx.rotate(rot * Math.PI / 2);
        sprite(ctx, MARIO_IDLE, P_MARIO, -8, -8, false, O);
        ctx.restore();
      } else {
        sprite(ctx, MARIO_DEAD, P_MARIO, x, Math.round(m.y) - 10, false, O);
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
      var step = Math.floor(m.anim / 4) % 4;
      spr = step === 0 ? MARIO_WALK1 : (step === 2 ? MARIO_WALK2 : MARIO_IDLE);
    }
    sprite(ctx, spr, P_MARIO, x, y, flip, O);

    if (m.hammerTimer > 0) {
      var swingDown = (Math.floor(m.hammerTimer / 8) % 2 === 0);
      var flash = (m.hammerTimer < 120 && Math.floor(m.hammerTimer / 6) % 2 === 0);
      var hPal = flash ? { K:"#1a0a06", R:"#ffe040", L:"#ffffff", H:"#fff4c0", D:"#c8901a", S:"#9a6a14" } : P_HAM;
      if (swingDown) {
        var hx = flip ? (Math.round(m.x) - 18) : (Math.round(m.x) + 8);
        var hy = Math.round(m.y) - 12;
        R(ctx, flip ? hx + 8 : hx - 5, hy + 4, 6, 2, hPal.D);
        R(ctx, hx - 1, hy - 1, 12, 10, hPal.K);
        R(ctx, hx, hy, 10, 8, hPal.R);
        R(ctx, hx + 1, hy + 1, 3, 2, hPal.L);
        R(ctx, hx + 7, hy + 5, 2, 2, hPal.D);
      } else {
        sprite(ctx, HAMMER_PICKUP, hPal, Math.round(m.x) - 6, Math.round(m.y) - 28, false, null);
      }
    }
  }

  function drawPauline(ctx, x, y, tick, showHelp){
    var spr = (Math.floor(tick / 20) % 2 === 0) ? PAULINE_1 : PAULINE_2;
    sprite(ctx, spr, P_PAULINE, Math.round(x) - 8, Math.round(y) - 20, false, "#1a0a14");
    if (showHelp) {
      var bob = (Math.floor(tick / 10) % 2);
      var tx = Math.round(x) + 10, ty = Math.round(y) - 24 + bob;
      R(ctx, tx - 2, ty - 2, 32, 11, "#081028");
      ctx.strokeStyle = "#40e8ff"; ctx.lineWidth = 1;
      ctx.strokeRect(tx - 1.5, ty - 1.5, 31, 10);
      drawText(ctx, "HELP!", tx, ty, "#7ff4ff", 1);
    }
  }

  function drawHeart(ctx, x, y, broken){
    var cx = Math.round(x) - 6;
    var cy = Math.round(y) - 5;
    var rows = [
      ".KKKK..KKKK.",
      "KLRRK.KKRRK.",
      "KLWRRKKRRRRK",
      "KRRRRRRRRRRK",
      ".KRRRRRRRRK.",
      "..KRRRRRRK..",
      "...KRRRRK...",
      "....KRRK....",
      ".....KK....."
    ];
    var pal = { K:"#3a0018", R:"#ff3c98", L:"#ff8cc8", W:"#ffd8f0" };
    sprite(ctx, rows, pal, cx, cy, false, null);
    if (broken) {
      ctx.fillStyle = "#000000";
      ctx.fillRect(cx + 5, cy + 1, 2, 2);
      ctx.fillRect(cx + 6, cy + 3, 2, 2);
      ctx.fillRect(cx + 5, cy + 5, 2, 2);
      ctx.fillRect(cx + 6, cy + 7, 1, 2);
      ctx.fillStyle = "#ffd8f0";
      ctx.fillRect(cx + 3, cy + 3, 1, 1);
      ctx.fillRect(cx + 8, cy + 5, 1, 1);
    }
  }

  function drawBarrel(ctx, x, y, frame, blue, tumbling){
    var pal = blue ? P_BARREL_BLUE : P_BARREL;
    if (tumbling) {
      sprite(ctx, BARREL_TUMBLE, pal, Math.round(x) - 8, Math.round(y) - 5, (frame % 2) === 1, null);
      return;
    }
    var spr = (frame % 2 === 0) ? BARREL_F0 : BARREL_F1;
    sprite(ctx, spr, pal, Math.round(x) - 7, Math.round(y) - 7, (frame % 4) >= 2, null);
  }

  function drawStackedBarrels(ctx, x, y){
    for (var row = 0; row < 2; row++) {
      for (var col = 0; col < 2; col++) {
        var bx = Math.round(x + col * 11);
        var by = Math.round(y - row * 16);
        R(ctx, bx, by - 16, 10, 16, "#1c0a02");
        R(ctx, bx + 1, by - 15, 8, 14, "#d8781c");
        R(ctx, bx + 2, by - 15, 2, 14, "#ffc060");
        R(ctx, bx + 7, by - 15, 2, 14, "#8a3c08");
        R(ctx, bx + 1, by - 12, 8, 1, "#5a2404");
        R(ctx, bx + 1, by - 5, 8, 1, "#5a2404");
        R(ctx, bx + 1, by - 12, 8, 1, "#8a8a98");
        R(ctx, bx + 1, by - 5, 8, 1, "#8a8a98");
        R(ctx, bx + 1, by - 2, 8, 1, "#5a2404");
      }
    }
  }

  function drawOilDrum(ctx, x, y, lit, tick){
    var lx = Math.round(x) - 8;
    var by = Math.round(y);
    R(ctx, lx - 1, by - 17, 18, 17, "#04081c");
    R(ctx, lx, by - 16, 16, 16, "#1c3cc8");
    R(ctx, lx + 1, by - 15, 3, 14, "#4a78ff");
    R(ctx, lx + 2, by - 15, 1, 14, "#9cc0ff");
    R(ctx, lx + 13, by - 14, 3, 12, "#0c1c70");
    R(ctx, lx, by - 16, 16, 2, "#78b0ff");
    R(ctx, lx, by - 2, 16, 2, "#0c1c70");
    R(ctx, lx, by - 9, 16, 1, "#0c1c70");
    drawText(ctx, "OIL", lx + 1, by - 12, "#0c1c70", 1);
    drawText(ctx, "OIL", lx, by - 13, "#ffffff", 1);
    if (lit) {
      var spr = (Math.floor(tick / 5) % 2 === 0) ? FIRE_1 : FIRE_2;
      sprite(ctx, spr, P_FIRE, lx + 1, by - 29, false, null);
    }
  }

  function drawFireball(ctx, x, y, vulnerable, tick, dir){
    var spr = (Math.floor(tick / 5) % 2 === 0) ? FIRE_1 : FIRE_2;
    var pal = vulnerable ? P_FIRE_BLUE : P_FIRE;
    sprite(ctx, spr, pal, Math.round(x) - 7, Math.round(y) - 13, dir < 0, null);
  }

  function drawPie(ctx, x, y){ sprite(ctx, PIE_SPR, P_PIE, Math.round(x) - 6, Math.round(y) - 7, false, null); }
  function drawSpring(ctx, x, y, coiled){
    if (coiled) sprite(ctx, SPRING_COILED, P_SPRING, Math.round(x) - 6, Math.round(y) - 6, false, null);
    else sprite(ctx, SPRING_OPEN, P_SPRING, Math.round(x) - 6, Math.round(y) - 9, false, null);
  }
  function drawHammerPickup(ctx, x, y){ sprite(ctx, HAMMER_PICKUP, P_HAM, Math.round(x) - 6, Math.round(y) - 8, false, null); }
  function drawPrize(ctx, x, y, kind){
    if (kind === "umbrella") sprite(ctx, PRIZE_UMBRELLA, P_PRIZE, Math.round(x) - 6, Math.round(y) - 11, false, null);
    else if (kind === "purse") sprite(ctx, PRIZE_PURSE, P_PRIZE, Math.round(x) - 6, Math.round(y) - 8, false, null);
    else sprite(ctx, PRIZE_HAT, P_PRIZE, Math.round(x) - 6, Math.round(y) - 7, false, null);
  }

  function drawRivet(ctx, x, y){
    var cx = Math.round(x);
    var ty = Math.round(y);
    R(ctx, cx - 4, ty - 2, 8, 10, "#1a1200");
    R(ctx, cx - 3, ty, 6, 7, "#ffd020");
    R(ctx, cx - 3, ty, 2, 6, "#fff4a0");
    R(ctx, cx + 1, ty + 1, 2, 6, "#e08810");
    R(ctx, cx - 4, ty - 1, 8, 2, "#7ff4ff");
    R(ctx, cx - 3, ty - 1, 3, 1, "#ffffff");
  }

  function drawGirderSegment(ctx, x1, x2, yFn, style, rivets){
    var top, hi, mid, lo, dark, line;
    if (style === "blue") {
      top = "#4a86ff"; hi = "#a8ccff"; mid = "#2456e0"; lo = "#14308f"; dark = "#08164a"; line = "#7fb0ff";
    } else if (style === "conveyor") {
      top = "#ffb050"; hi = "#ffe0a0"; mid = "#e07c18"; lo = "#9a4a08"; dark = "#4a2004"; line = "#ffd890";
    } else {
      top = "#ff4a78"; hi = "#ff9ab4"; mid = "#e02058"; lo = "#94103a"; dark = "#4a061c"; line = "#ff7a9c";
    }
    var startX = Math.max(0, Math.floor(x1));
    var endX = Math.min(224, Math.ceil(x2));
    for (var px = startX; px < endX; px++) {
      if (rivets) {
        var skip = false;
        for (var i = 0; i < rivets.length; i++) {
          var rv = rivets[i];
          if (!rv.present && Math.abs(px - rv.x) <= 4 && Math.abs(yFn(px) - rv.y) <= 2) { skip = true; break; }
        }
        if (skip) continue;
      }
      var gy = Math.round(yFn(px));
      R(ctx, px, gy, 1, 1, hi);
      R(ctx, px, gy + 1, 1, 1, top);
      R(ctx, px, gy + 2, 1, 3, mid);
      R(ctx, px, gy + 5, 1, 1, lo);
      R(ctx, px, gy + 6, 1, 1, dark);
      R(ctx, px, gy + 7, 1, 1, "#000000");
      if (style === "blue") {
        var mb = px % 8;
        if (mb === 3 || mb === 4) R(ctx, px, gy + 3, 1, 2, dark);
        if (mb === 2) P(ctx, px, gy + 3, line);
      } else if (style === "conveyor") {
        var mc = px % 6;
        if (mc === 0) R(ctx, px, gy + 2, 1, 3, lo);
        if (mc === 1) R(ctx, px, gy + 2, 1, 3, line);
      } else {
        var m = px % 8;
        var diagY = (m < 4) ? (gy + 2 + m) : (gy + 5 - (m - 4));
        P(ctx, px, diagY, line);
        if (m === 0) { P(ctx, px, gy + 2, hi); P(ctx, px, gy + 5, lo); }
      }
    }
    // end caps
    var yl = Math.round(yFn(startX)), yr = Math.round(yFn(endX - 1));
    if (startX <= 1 || style === "blue") { R(ctx, startX, yl, 1, 7, dark); }
    if (endX >= 223 || style === "blue") { R(ctx, endX - 1, yr, 1, 7, dark); }
  }

  function drawPulley(ctx, x, y, dir, tick){
    var cx = Math.round(x);
    var cy = Math.round(y) + 4;
    R(ctx, cx - 5, cy - 6, 10, 12, "#140c28");
    R(ctx, cx - 6, cy - 5, 12, 10, "#140c28");
    R(ctx, cx - 4, cy - 5, 8, 10, "#c8b8f0");
    R(ctx, cx - 5, cy - 4, 10, 8, "#c8b8f0");
    R(ctx, cx - 4, cy - 5, 3, 2, "#f0e8ff");
    R(ctx, cx - 3, cy - 3, 6, 6, "#3a2868");
    R(ctx, cx - 2, cy - 2, 4, 4, "#5840a0");
    var ang = ((tick * (dir >= 0 ? 1 : -1)) >> 2) & 3;
    ctx.fillStyle = "#ff5070";
    if (ang === 0) ctx.fillRect(cx - 3, cy, 6, 1);
    else if (ang === 1) { ctx.fillRect(cx - 2, cy - 2, 2, 2); ctx.fillRect(cx + 1, cy + 1, 2, 2); }
    else if (ang === 2) ctx.fillRect(cx, cy - 3, 1, 6);
    else { ctx.fillRect(cx + 1, cy - 2, 2, 2); ctx.fillRect(cx - 2, cy + 1, 2, 2); }
    P(ctx, cx, cy, "#ffffff");
  }

  function drawLadder(ctx, x, yTop, yBot, color, broken){
    var lx = Math.round(x) - 4;
    var yt = Math.round(yTop);
    var yb = Math.round(yBot);
    var base = color || "#40e8ff";
    var hi, lo, dk;
    if (base === "#ffffff") { hi = "#ffffff"; lo = "#b8c4d8"; dk = "#5a6478"; }
    else if (base === "#ffd820") { hi = "#fff4a0"; lo = "#e0b010"; dk = "#7a5c00"; }
    else { hi = "#b8f8ff"; lo = "#20b8e0"; dk = "#0c5878"; }
    function rails(y0, y1){
      R(ctx, lx - 1, y0, 3, y1 - y0, dk);
      R(ctx, lx + 6, y0, 3, y1 - y0, dk);
      R(ctx, lx, y0, 1, y1 - y0, hi);
      R(ctx, lx + 7, y0, 1, y1 - y0, lo);
    }
    function rungs(y0, y1, step){
      for (var y = y0 + 2; y < y1 - 1; y += step) {
        R(ctx, lx, y, 8, 2, dk);
        R(ctx, lx, y, 8, 1, hi);
      }
    }
    if (broken) {
      var stubT = yt + 7;
      var stubB = yb - 9;
      rails(yt, stubT);
      R(ctx, lx, yt + 3, 8, 2, dk); R(ctx, lx, yt + 3, 8, 1, hi);
      rails(stubB, yb);
      rungs(stubB, yb, 4);
      return;
    }
    rails(yt, yb);
    rungs(yt, yb, 4);
  }

  function shadowText(ctx, text, x, y, color, shadow, scale){
    drawText(ctx, text, x + (scale || 1), y + (scale || 1), shadow, scale);
    drawText(ctx, text, x, y, color, scale);
  }
  function shadowCentered(ctx, text, y, color, shadow, scale){
    var s = scale || 1;
    var w = String(text).length * 6 * s - s;
    shadowText(ctx, text, Math.round((224 - w) / 2), y, color, shadow, s);
  }

  function drawHud(ctx, state){
    shadowText(ctx, "1UP", 22, 2, "#ff4050", "#600818", 1);
    shadowText(ctx, "HIGH SCORE", 76, 2, "#ff4050", "#600818", 1);
    var sc = String(Math.floor(state.score)).padStart(6, "0");
    var hi = String(Math.floor(state.highScore)).padStart(6, "0");
    drawText(ctx, sc, 10, 11, "#ffffff", 1);
    drawText(ctx, hi, 88, 11, "#ffffff", 1);

    var lv = "L=" + String(state.level).padStart(2, "0");
    shadowText(ctx, lv, 174, 22, "#5a86ff", "#101c60", 1);

    var livesShow = Math.max(0, Math.min(5, state.lives - 1));
    for (var i = 0; i < livesShow; i++) {
      sprite(ctx, LIFE_ICON, P_MARIO, 10 + i * 10, 20, false, "#140806");
    }

    if (state.showBonus) {
      var bx = 170, by = 34;
      var boxCol = state.board === 4 ? "#ffd820" : (state.board === 2 ? "#ffb050" : "#40e8ff");
      var lblCol = state.board === 4 ? "#5a86ff" : (state.board === 2 ? "#ffb050" : "#ff5090");
      R(ctx, bx - 1, by - 1, 47, 21, "#000000");
      ctx.strokeStyle = boxCol;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, 44, 18);
      ctx.strokeStyle = "#ffffff";
      P(ctx, bx + 1, by + 1, "#ffffff");
      ctx.fillStyle = "#000000";
      ctx.fillRect(bx + 4, by - 3, 36, 7);
      drawText(ctx, "BONUS", bx + 7, by - 3, lblCol, 1);
      var bStr = String(Math.max(0, state.bonus)).padStart(4, "0");
      drawText(ctx, bStr, bx + 10, by + 8, boxCol, 1);
    }
  }

  function drawBackdrop(ctx, tick, board){
    board = board || 1;
    // subdued construction-site scenery, different for each stage
    if (board === 1) {
      // night sky over a steel frame under construction
      for (var y = 32; y < 256; y++) {
        var k = (y - 32) / 224;
        var rr = Math.round(6 + k * 10), gg = Math.round(8 + k * 6), bb = Math.round(22 + k * 8);
        R(ctx, 0, y, 224, 1, "rgb(" + rr + "," + gg + "," + bb + ")");
      }
      var stars = [[12,40],[48,36],[90,44],[150,38],[200,46],[30,70],[180,66],[70,58],[120,74],[210,90]];
      for (var i = 0; i < stars.length; i++) P(ctx, stars[i][0], stars[i][1], (Math.floor(tick / 20) + i) % 5 ? "#3a4468" : "#8a94c0");
      // distant skyline
      var blds = [[0,150,28],[30,132,22],[54,160,18],[150,140,26],[178,124,20],[200,152,24]];
      for (var b = 0; b < blds.length; b++) {
        var bx = blds[b][0], by = blds[b][1], bw = blds[b][2];
        R(ctx, bx, by, bw, 256 - by, "#0c1024");
        for (var wy = by + 4; wy < 250; wy += 8) for (var wx = bx + 3; wx < bx + bw - 3; wx += 6) P(ctx, wx, wy, ((wx + wy) % 3) ? "#1c2444" : "#3a3420");
      }
      // scaffold uprights and cross braces
      for (var sx = 8; sx < 224; sx += 52) {
        R(ctx, sx, 36, 2, 220, "#141a30");
        R(ctx, sx + 1, 36, 1, 220, "#1c2440");
      }
      for (var sy = 60; sy < 256; sy += 48) {
        for (var x = 8; x < 216; x += 52) {
          for (var t = 0; t < 48; t += 2) {
            P(ctx, x + t, sy + Math.round(t * 0.6), "#161c34");
            P(ctx, x + t, sy + 30 - Math.round(t * 0.6), "#12182c");
          }
        }
      }
    } else if (board === 2) {
      // factory interior: brick wall, pipes, windows
      R(ctx, 0, 32, 224, 224, "#120c0c");
      for (var by2 = 36; by2 < 256; by2 += 7) {
        R(ctx, 0, by2, 224, 1, "#1c1210");
        var off = ((by2 / 7) % 2) ? 0 : 6;
        for (var bx2 = off; bx2 < 224; bx2 += 12) R(ctx, bx2, by2, 1, 6, "#1a100e");
      }
      // pipes
      R(ctx, 0, 44, 224, 3, "#1a2230");
      R(ctx, 0, 44, 224, 1, "#263244");
      R(ctx, 18, 44, 3, 200, "#1a2230");
      R(ctx, 204, 44, 3, 200, "#1a2230");
      // round windows
      var wins = [[60,70],[164,70],[112,150]];
      for (var w = 0; w < wins.length; w++) {
        var cx = wins[w][0], cy = wins[w][1];
        R(ctx, cx - 8, cy - 6, 16, 12, "#1a2030");
        R(ctx, cx - 6, cy - 8, 12, 16, "#1a2030");
        R(ctx, cx - 6, cy - 5, 12, 10, "#101828");
        R(ctx, cx - 1, cy - 6, 1, 12, "#222c40");
        R(ctx, cx - 6, cy - 1, 12, 1, "#222c40");
      }
    } else if (board === 3) {
      // elevator tower: concrete panels and cable runs
      R(ctx, 0, 32, 224, 224, "#0e0c12");
      for (var py = 36; py < 256; py += 24) {
        R(ctx, 0, py, 224, 1, "#18141e");
        for (var px = 0; px < 224; px += 32) R(ctx, px, py, 1, 24, "#16121c");
      }
      for (var cx2 = 44; cx2 <= 108; cx2 += 64) {
        R(ctx, cx2 - 12, 34, 1, 220, "#1a1622");
        R(ctx, cx2 + 12, 34, 1, 220, "#1a1622");
      }
      // warning lamps
      for (var lx = 16; lx < 224; lx += 64) {
        var on = (Math.floor(tick / 18) + lx) % 2 === 0;
        R(ctx, lx, 40, 3, 3, on ? "#5a3010" : "#2a1c10");
      }
    } else {
      // rivet stage: blue steel plates
      R(ctx, 0, 32, 224, 224, "#080c18");
      for (var ry = 40; ry < 256; ry += 32) {
        R(ctx, 0, ry, 224, 1, "#10182c");
        for (var rx = 8; rx < 224; rx += 16) {
          P(ctx, rx, ry + 3, "#182444");
          P(ctx, rx, ry + 28, "#182444");
        }
      }
      for (var rx2 = 16; rx2 < 224; rx2 += 48) R(ctx, rx2, 32, 1, 224, "#0e1426");
    }
  }

  function drawTitleLogo(ctx, tick){
    drawBackdrop(ctx, tick, 1);
    // construction girders framing the scene
    drawGirderSegment(ctx, 0, 224, function(){ return 150; }, "red", null);
    drawGirderSegment(ctx, 0, 224, function(){ return 236; }, "red", null);
    drawLadder(ctx, 28, 150, 236, "#40e8ff", false);
    drawLadder(ctx, 196, 150, 236, "#40e8ff", false);
    drawLadder(ctx, 76, 96, 150, "#40e8ff", false);
    drawLadder(ctx, 148, 96, 150, "#40e8ff", false);

    // marquee
    R(ctx, 10, 34, 204, 58, "#05081c");
    R(ctx, 12, 36, 200, 54, "#14206a");
    R(ctx, 14, 38, 196, 50, "#0c1448");
    ctx.strokeStyle = "#48e8ff"; ctx.lineWidth = 2;
    ctx.strokeRect(12, 36, 200, 54);
    ctx.strokeStyle = "#ff4a78"; ctx.lineWidth = 1;
    ctx.strokeRect(16.5, 40.5, 191, 45);
    for (var i = 0; i < 16; i++) {
      var on = ((Math.floor(tick / 8) + i) % 3) !== 0;
      var bx = 16 + i * 12;
      P(ctx, bx, 37, on ? "#ffe680" : "#6a5a20");
      P(ctx, bx, 88, on ? "#ffe680" : "#6a5a20");
    }
    shadowCentered(ctx, "DONKEY", 46, "#ffd23a", "#8a2a08", 2);
    shadowCentered(ctx, "KONG", 66, "#ffffff", "#1850a0", 2);

    drawStackedBarrels(ctx, 6, 150);
    drawOilDrum(ctx, 206, 150, true, tick);
    drawPauline(ctx, 112, 146, tick, true);

    var pose = (Math.floor(tick / 20) % 2 === 0) ? "thumpL" : "thumpR";
    drawKong(ctx, 112, 236, pose, tick, false);
    drawMario(ctx, { x: 48, y: 236, alive: true, facing: 1, anim: tick, moving: false }, tick);
  }

  global.ART = {
    drawText: drawText,
    drawTextCentered: drawTextCentered,
    drawBackdrop: drawBackdrop,
    drawMario: drawMario,
    drawKong: drawKong,
    drawPauline: drawPauline,
    drawPaulineCarried: function(ctx, x, y, tick){
      var bob = (Math.floor(tick / 8) % 2);
      sprite(ctx, PAULINE_CARRIED, P_PAULINE, Math.round(x) - 17, Math.round(y) - 6 + bob, false, "#1a0a14");
    },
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
