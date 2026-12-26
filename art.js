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

  // ==================== MARIO (16x16 crisp arcade Jumpman) ====================
  var P_MARIO = {
    R:"#ff2030", // cap & overalls (1981 Jumpman red)
    B:"#2048ff", // shirt (1981 Jumpman blue)
    S:"#ffd0a8", // skin
    H:"#782800", // hair, mustache, boots
    Y:"#ffe040", // buttons / halo
    W:"#ffffff"  // eyes/highlight
  };

  var MARIO_IDLE = [
    "....RRRRRR......",
    "...RRRRRRRRRR...",
    "...HHHSSWS......",
    "..HSHSSSWSS.....",
    "..HSHHSSSWSSS...",
    "..HHSSSSHHHH....",
    "....SSSSSSS.....",
    "...BBRRRBB......",
    "..BBBRRRBBB.....",
    ".BBBBRRRBBBB....",
    ".SSBRYRYRBSS....",
    ".SSRRRRRRRSS....",
    "...RRRRRRR......",
    "..RRR...RRR.....",
    "..HHH...HHH.....",
    ".HHHH...HHHH...."
  ];

  var MARIO_WALK1 = [
    "....RRRRRR......",
    "...RRRRRRRRRR...",
    "...HHHSSWS......",
    "..HSHSSSWSS.....",
    "..HSHHSSSWSSS...",
    "..HHSSSSHHHH....",
    "....SSSSSSS.....",
    "...BBBRRBBB.....",
    "..SSBRRRRBBSS...",
    "..SSRYRRYRBSS...",
    "....RRRRRRR.....",
    "...RRRRRRRRR....",
    "..RRR.....RRR...",
    ".HHH.......HHH..",
    ".HHH.......HHH..",
    "................"
  ];

  var MARIO_WALK2 = [
    "................",
    "....RRRRRR......",
    "...RRRRRRRRRR...",
    "...HHHSSWS......",
    "..HSHSSSWSS.....",
    "..HSHHSSSWSSS...",
    "..HHSSSSHHHH....",
    "....SSSSSSS.....",
    "....BBRRBB......",
    "...BBRRRRBB.....",
    "...SRYRYRBS.....",
    "....RRRRRR......",
    "....RR..RR......",
    "...HHH..HHH.....",
    "...HHH..HHH.....",
    "................"
  ];

  var MARIO_JUMP = [
    "....RRRRRR..SS..",
    "...RRRRRRRRRSS..",
    "...HHHSSWS..BB..",
    "..HSHSSSWSSBB...",
    "..HSHHSSSWSSB...",
    "..HHSSSSHHHH....",
    "....SSSSSSS.....",
    "..BBBRRRBBB.....",
    ".SSBRRRRRB......",
    ".SSRYRRYRR......",
    "...RRRRRRRRR....",
    "..RRRR...RRRR...",
    ".HHH.......HHH..",
    ".HH........HHH..",
    "................",
    "................"
  ];

  var MARIO_CLIMB1 = [
    "....RRRRRRRR....",
    "...RRRRRRRRRR...",
    "...HHHHHHHHHH...",
    "..SHHHHHHHHHHS..",
    "..SSBBBBBBBBSS..",
    "...BRRRRRRR.....",
    "...BRRRRRRR.....",
    "....RRRRRRR.....",
    "...RRR...RRR....",
    "...HHH....RR....",
    "...HHH....HHH...",
    "..........HHH...",
    "................",
    "................",
    "................",
    "................"
  ];

  var MARIO_CLIMB2 = [
    "....RRRRRRRR....",
    "...RRRRRRRRRR...",
    "...HHHHHHHHHH...",
    "..SHHHHHHHHHHS..",
    "..SSBBBBBBBBSS..",
    ".....RRRRRRRB...",
    ".....RRRRRRRB...",
    "....RRRRRRR.....",
    "...RRR...RRR....",
    "...RR....HHH....",
    "..HHH....HHH....",
    "..HHH...........",
    "................",
    "................",
    "................",
    "................"
  ];

  var MARIO_DEAD = [
    ".....YYYYYY.....",
    "....Y......Y....",
    ".....YYYYYY.....",
    "................",
    "...RRRRRRRRRR...",
    "..HHSSSSSSSSHH..",
    "..BBBBBBBBBBBB..",
    ".RRRRRRRRRRRRRR.",
    ".HHH...RR...HHH.",
    "................"
  ];

  var LIFE_ICON = [
    "..RRRR..",
    ".RRRRRR.",
    ".HHSSWS.",
    ".HSSSWSS",
    "..SSSSS.",
    ".BBRRBB.",
    ".BBRRBB."
  ];

  // ==================== PAULINE (16x20 crisp arcade sprite) ====================
  var P_PAULINE = {
    P:"#ff50d0", // dress
    L:"#ffa8f0", // dress highlight
    W:"#ffffff", // skin / hem
    O:"#ff9018", // hair
    B:"#2838ff", // shoes
    K:"#000000"  // eye
  };

  var PAULINE_1 = [
    "....OOOOOO......",
    "...OOOOOOOO.....",
    "..OOWWWWWOO.....",
    ".OO.WWWWKW......",
    "O...WWWWW.......",
    ".....PPP........",
    "....PPLPP.......",
    "...PPPLPPP......",
    "..WPPPLPPPW.....",
    "....PPLPP.......",
    "...PPPLPPP......",
    "..PPPPLPPPP.....",
    "..PPPPLPPPP.....",
    ".PPPPPLPPPPP....",
    ".PPWWWWWWWPP....",
    "....BB..BB......",
    "...BBB..BBB....."
  ];

  var PAULINE_2 = [
    "....OOOOOO...W..",
    "...OOOOOOOO.W...",
    "..OOWWWWWOO.P...",
    ".OO.WWWWKW.PP...",
    "O...WWWWWPP.....",
    ".....PPPP.......",
    "....PPLPP.......",
    "...PPPLPP.......",
    "..WPPPLPP.......",
    "....PPLPP.......",
    "...PPPLPPP......",
    "..PPPPLPPPP.....",
    "..PPPPLPPPP.....",
    ".PPPPPLPPPPP....",
    ".PPWWWWWWWPP....",
    "....BB..BB......",
    "...BBB..BBB....."
  ];

  // ==================== DONKEY KONG (38x30 sculpted gorilla matrices) ====================
  var P_KONG = {
    F:"#b82808", // main fur
    D:"#701000", // shadow fur
    L:"#e04818", // fur highlight
    S:"#f8b890", // skin/snout/chest/feet
    T:"#d88860", // skin shadow
    W:"#ffffff", // eyes & teeth
    K:"#000000"  // pupils/outlines
  };

  var KONG_IDLE = [
    "..............LLLLLL..................",
    "............LLFFFFFFLL................",
    "...........LFFSSSSSSFFL...............",
    "..........LFFSWSKKWSWFFL..............",
    "..........FFSSWKKKKWSSFF..............",
    "..........FFSSSSSSSSSSFF..............",
    "..........FFSSKKKKKKSSFF..............",
    "........LLFFSSTTTTTTSSFFLL............",
    "......LLFFFFFSSSSSSSSFFFFFLL..........",
    ".....LFFFFFFFSSSSSSSSFFFFFFFL.........",
    "....LFFFFFFFFSSSTTTSSFFFFFFFFL........",
    "...LFFFFFFFFFFSSTTSSFFFFFFFFFFL.......",
    "..LFFFFFFDFFFFSSSSSSFFFFDFFFFFFL......",
    "..FFFFFFDDFFFFSSSSSSFFFFDDFFFFFF......",
    ".LFFFFFDD.FFFFSSSSSSFFFF.DDFFFFFL.....",
    ".FFFFFFD..FFFFSSTTSSFFFF..DFFFFFF.....",
    ".FFFFFFD..FFFFSSSSSSFFFF..DFFFFFF.....",
    ".FFFFFF...FFFFTTTTTTFFFF...FFFFFF.....",
    ".FFFFFF...DFFFFFFFFFFFFD...FFFFFF.....",
    ".LFFFFF....DFFFFFFFFFFD....FFFFFL.....",
    "..FFFFF....FFFFFFFFFFFF....FFFFF......",
    "..SSFF.....FFFFFFDFFFFF.....FFSS......",
    "..SSSS....FFFFFFF.FFFFFF....SSSS......",
    "...SS....FFFFFFF...FFFFFF....SS.......",
    "........FFFFFFF.....FFFFFF............",
    ".......FFFFFFF.......FFFFFF...........",
    "......FFFFFFF.........FFFFFF..........",
    ".....SSSSSSSD.........DSSSSSSS........",
    "....SSKSSKSS...........SSKSSKSS.......",
    "....TTTTTTTT...........TTTTTTTT......."
  ];

  var KONG_THUMPL = [
    "..SSSS........LLLLLL..................",
    ".SSFFSS.....LLFFFFFFLL................",
    ".FFFFFF....LFFSSSSSSFFL...............",
    ".FFFFFF...LFFSSKKKKSSFFL..............",
    ".FFFFFF...FFSWKSSSSKWSFF..............",
    "..FFFFF...FFSSSSSSSSSSFF..............",
    "..FFFFFF..FFSWWKKKKWWSFF..............",
    "...FFFFFFLFFSWWWWWWWWSFFLL............",
    "....FFFFFFFFFSSSSSSSSFFFFFLL..........",
    ".....FFFFFFFFSSSSSSSSFFFFFFFL.........",
    "......FFFFFFFSSSTTTSSFFFFFFFFL........",
    ".......FFFFFFFSSTTSSFFFFFFFFFFL.......",
    "........FDFFFFSSSSSSFFFFDFFFFFFL......",
    "........DDFFFFSSSSSSFFFFDDFFFFFF......",
    ".........DFFFFSSSSSSFFFF.DDFFFFFL.....",
    "..........FFFFSSSTTTSSFF..DFFFFFF.....",
    "..........FFFFSSSTTTSSFF..DFFFFFF.....",
    "..........FFFFTTTTTTFFFF...FFFFFF.....",
    "..........DFFFFFFFFFFFFD..SSFFFFF.....",
    "...........DFFFFFFFFFFD..SSSSFFFF.....",
    "...........FFFFFFFFFFFF...SSFFFF......",
    "...........FFFFFFDFFFFF...............",
    "..........FFFFFFF.FFFFFF..............",
    ".........FFFFFFF...FFFFFF.............",
    "........FFFFFFF.....FFFFFF............",
    ".......FFFFFFF.......FFFFFF...........",
    "......FFFFFFF.........FFFFFF..........",
    ".....SSSSSSSD.........DSSSSSSS........",
    "....SSKSSKSS...........SSKSSKSS.......",
    "....TTTTTTTT...........TTTTTTTT......."
  ];

  var KONG_ROAR = [
    "..............LLLLLL..................",
    "............LLFFFFFFLL................",
    "...........LFFSSSSSSFFL...............",
    "..........LFFSWSKKWSWFFL..............",
    "..........FFSSWKKKKWSSFF..............",
    "..........FFSSSSSSSSSSFF..............",
    "..........FFSWKWKWKWWSFF..............",
    "........LLFFSWKWKWKWWSFFLL............",
    "......LLFFFFFSSSSSSSSFFFFFLL..........",
    ".....LFFFFFFFSSSSSSSSFFFFFFFL.........",
    "....LFFFFFFFFSSSTTTSSFFFFFFFFL........",
    "...LFFFFFFFFFFSSTTSSFFFFFFFFFFL.......",
    "..LFFFFFFDFFFFSSSSSSFFFFDFFFFFFL......",
    "..FFFFFFDDFFFFSSSSSSFFFFDDFFFFFF......",
    ".LFFFFFDD.FFFFSSSSSSFFFF.DDFFFFFL.....",
    ".FFFFFFD..FFFFSSTTSSFFFF..DFFFFFF.....",
    ".FFFFFF...FFFFSSSSSSFFFF...FFFFFF.....",
    ".FFFFFF...FFFFTTTTTTFFFF...FFFFFF.....",
    ".LFFFFF...DFFFFFFFFFFFFD...FFFFFL.....",
    "..FFFFF....DFFFFFFFFFFD....FFFFF......",
    "..SSFF.....FFFFFFFFFFFF.....FFSS......",
    "..SSSS....FFFFFFFDFFFFFF....SSSS......",
    "...SS....FFFFFFF...FFFFFF....SS.......",
    "........FFFFFFF.....FFFFFF............",
    ".......FFFFFFF.......FFFFFF...........",
    "......FFFFFFF.........FFFFFF..........",
    ".....DFFFFFF...........FFFFFFD........",
    ".....SSSSSSSD.........DSSSSSSS........",
    "....SSKSSKSS...........SSKSSKSS.......",
    "....TTTTTTTT...........TTTTTTTT......."
  ];

  // Kong climbing the ladder, seen from behind: rounded head with ears, broad shoulders,
  // long arms gripping the rails, alternating legs. 38x30.
  var KONG_CLIMB1 = [
    "................LLLLLLLL..............",
    "..............LLFFFFFFFFLL............",
    ".....FFFF....LFFFFFFFFFFFFL....FFFF...",
    "....FFFFFF..LFFFFFFFFFFFFFFL..FFFFFF..",
    "....FFFFFF..FFFFFFFFFFFFFFFF..FFFFFF..",
    "....FFFFFF.FFFFFFFFFFFFFFFFFF.FFFFFF..",
    "....LFFFFF.FFFFFDDDDDDFFFFFFF.FFFFFL..",
    ".....LFFFFFFFFFDDDDDDFFFFFFFFFFFFFL...",
    "......LFFFFFFFFDDDDDDFFFFFFFFFFFFL....",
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
    "..........SSSSSS..........SSSS........",
    "..........SSSSSS..........SSSS........",
    "..........TTTTTT..........TTTT........"
  ];
  var KONG_CLIMB2 = [
    "................LLLLLLLL..............",
    "..............LLFFFFFFFFLL............",
    "...FFFF......LFFFFFFFFFFFFL......FFFF.",
    "..FFFFFF....LFFFFFFFFFFFFFFL....FFFFFF",
    "..FFFFFF....FFFFFFFFFFFFFFFF....FFFFFF",
    "..FFFFFF...FFFFFFFFFFFFFFFFFF...FFFFFF",
    "..LFFFFF...FFFFFDDDDDDFFFFFFF...FFFFFL",
    "...LFFFFFFFFFFFDDDDDDFFFFFFFFFFFFFL...",
    "....LFFFFFFFFFFDDDDDDFFFFFFFFFFFFL....",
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
    ".........SSSS..........SSSSSS.........",
    ".........SSSS..........SSSSSS.........",
    ".........TTTT..........TTTTTT........."
  ];
  // Pauline held sideways under Kong's right arm while he carries her up (head at right). 20x12.
  var PAULINE_CARRIED = [
    "..........PPPPPP....OOOO....",
    ".PPPPPPPPPPPPPPPPP.OOOOOO...",
    "PPPPPPPPPPPPPPPPPPPOOWWWWO..",
    "PLPPPPPPPPPPPPPPPPPWWWKWWW..",
    "PLPPPPPPPPPPPPPPPPWWWWWWWW..",
    "PLPPPPPPPPPPPPPPPPPWWWWWW...",
    "PPPPPPPPPPPPPPPPPPPOOWWWOO..",
    ".PPPPPPPPPPPPPPPPP..OOOOOO..",
    "..PPPPPPPPPPPPPPP....OOOOO..",
    "....BBBB....BBBB......OOO...",
    "....BBBB....BBBB............",
    "............................"
  ];


  // Kong walking on all fours toward the ladder (side view, facing right), 2 frames. 38x30.
  var KONG_WALK1 = [
    "..........................LLLLLL......",
    "........................LLFFFFFFLL....",
    ".......................LFFSSSSSSFFL...",
    "......................LFFSWSKKWSWFFL..",
    "......................FFSSWKKKKWSSFF..",
    "......................FFSSSSSSSSSSFF..",
    "......................FFSSKKKKKKSSFF..",
    "....................LLFFSSTTTTTTSSFFL.",
    "..........LLLLLL...LLFFFFFSSSSSSFFFFFL",
    ".......LLLFFFFFFLLLLFFFFFFSSSSSSFFFFFF",
    ".....LLFFFFFFFFFFFFFFFFFFFSSSTTSSFFFFF",
    "....LFFFFFFFFFFFFFFFFFFFFFFSSTTSSFFFFF",
    "...LFFFFFFDFFFFFFFFFFFFFFFFSSSSSSFFFFF",
    "..LFFFFFFDDFFFFFFFFFFFFFFFFSSSSSSFFFF.",
    "..FFFFFFDDDFFFFFFFFFFFFFFFFSSSSSSFFF..",
    ".LFFFFFFDDFFFFFFFFFFFFFFFFFFSSSSSFF...",
    ".FFFFFFFDFFFFFFFFFFFFFFFFFFFSSSSSFF...",
    ".FFFFFF.FFFFFFFFFFFFFFFFFFFF.SSSFF....",
    ".FFFFFF..DFFFFFFFFFFFFFFFFD...FFF.....",
    "..FFFFF...DFFFFFFFFFFFFFFD............",
    "..FFFFF....FFFFFFFFFFFFFF.....FFFF....",
    "..SSFFF....FFFFFFFDFFFFFF....FFFFFF...",
    "..SSSS.....FFFFFFF.FFFFFF...FFFFFF....",
    "...SS.....FFFFFFF...FFFFFF..FFFFF.....",
    "..........FFFFFFF....FFFFFF.FFFFF.....",
    ".........FFFFFFF......FFFFFF.SSSS.....",
    "........FFFFFFF........FFFFFF.SSSS....",
    ".......SSSSSSSD.........DSSSSSSSS.....",
    "......SSKSSKSS...........SSKSSKSS.....",
    "......TTTTTTTT...........TTTTTTTT....."
  ];
  var KONG_WALK2 = [
    "..........................LLLLLL......",
    "........................LLFFFFFFLL....",
    ".......................LFFSSSSSSFFL...",
    "......................LFFSWSKKWSWFFL..",
    "......................FFSSWKKKKWSSFF..",
    "......................FFSSSSSSSSSSFF..",
    "......................FFSSKKKKKKSSFF..",
    "....................LLFFSSTTTTTTSSFFL.",
    "..........LLLLLL...LLFFFFFSSSSSSFFFFFL",
    ".......LLLFFFFFFLLLLFFFFFFSSSSSSFFFFFF",
    ".....LLFFFFFFFFFFFFFFFFFFFSSSTTSSFFFFF",
    "....LFFFFFFFFFFFFFFFFFFFFFFSSTTSSFFFFF",
    "...LFFFFFFDFFFFFFFFFFFFFFFFSSSSSSFFFFF",
    "..LFFFFFFDDFFFFFFFFFFFFFFFFSSSSSSFFFF.",
    "..FFFFFFDDDFFFFFFFFFFFFFFFFSSSSSSFFF..",
    ".LFFFFFFDDFFFFFFFFFFFFFFFFFFSSSSSFF...",
    ".FFFFFFFDFFFFFFFFFFFFFFFFFFFSSSSSFF...",
    ".FFFFFF.FFFFFFFFFFFFFFFFFFFF.SSSFF....",
    ".FFFFFF..DFFFFFFFFFFFFFFFFD...FFF.....",
    "..FFFFF...DFFFFFFFFFFFFFFD............",
    "..FFFF.....FFFFFFFFFFFFFF....FFFFF....",
    "...FFF.....FFFFFFFDFFFFFF...FFFFFF....",
    "....FF.....FFFFFFF.FFFFFF..FFFFFF.....",
    "..........FFFFFFF...FFFFFF.FFFFF......",
    "..........FFFFFFF....FFFFFF.SSSS......",
    ".........FFFFFFF......FFFFFFSSSS......",
    ".........FFFFFFF.......FFFFFF.........",
    "........SSSSSSSD........DSSSSSSS......",
    ".......SSKSSKSS..........SSKSSKSS.....",
    ".......TTTTTTTT..........TTTTTTTT....."
  ];

  var P_KONG_MINI = {
    F:"#ff7818", D:"#c04000", S:"#ffd088", W:"#ffffff", K:"#000000"
  };
  var KONG_MINI = [
    ".......FFFFFF.......",
    ".....FFSSSSSSFF.....",
    "....FFSWKWWKWSFF....",
    "....FFSSSSSSSSFF....",
    "..FFFFSWKWKWWSFFFF..",
    ".FFFFFFSSSSSSFFFFFF.",
    "FFFFFFFSSSSSSFFFFFFF",
    "FFF.FFFFSSSSFFFF.FFF",
    "FFF.FFFFSSSSFFFF.FFF",
    "FFF..FFFFFFFFFF..FFF",
    "SSS...FFFFFFFF...SSS",
    ".S...FFFF..FFFF...S.",
    "....FFFF....FFFF....",
    "...SSSS......SSSS..."
  ];

  // ==================== BARRELS (12x12 crisp pixel matrices) ====================
  var P_BARREL = {
    B:"#e88820", L:"#ffd880", D:"#883000", K:"#301000"
  };
  var P_BARREL_BLUE = {
    B:"#2050ff", L:"#88e0ff", D:"#102090", K:"#ffffff"
  };

  var BARREL_F0 = [
    "...LLLLLL...",
    ".LLBBBBBBLL.",
    ".LBBDDDDDBB.",
    "LBBDBBBBDBBL",
    "LBBLBBBBBBBL",
    "LBBBBKBBBBBL",
    "LBBBBBKBBBBL",
    "LBBBBBBBDBBL",
    "LBBDBBBBDBBL",
    ".BBDDDDDBBB.",
    ".DDBBBBBDDD.",
    "...DDDDDD..."
  ];
  var BARREL_F1 = [
    "...LLLLLL...",
    ".LLBBBBBBLL.",
    ".LBBDDDDDBB.",
    "LBBDBBBBDBBL",
    "LBBBBKBBBBBL",
    "LBBBLBBBBKBL",
    "LBBBBBBBBDBL",
    "LBBBBKBBBBBL",
    "LBBDBBBBDBBL",
    ".BBDDDDDBBB.",
    ".DDBBBBBDDD.",
    "...DDDDDD..."
  ];
  var BARREL_TUMBLE = [
    ".LLBBBBBBBBLL.",
    "LBBDBBBBBBDDBL",
    "LBBDBLLLLBDDBL",
    "LBBDBBBBBBDDBL",
    "LBBDBKBBKBDDBL",
    "LBBDBBBBBBDDBL",
    "LBBDBBBBBBDDBL",
    "DBBDBBBBBBDDBD",
    ".DDBBBBBBBBDD."
  ];

  // ==================== FIREBALL (14x14 crisp animated flame) ====================
  var P_FIRE = {
    R:"#ff2808", O:"#ff8010", Y:"#ffe820", W:"#ffffff", K:"#000000"
  };
  var P_FIRE_BLUE = {
    R:"#1848ff", O:"#3890ff", Y:"#90f0ff", W:"#ffffff", K:"#000000"
  };

  var FIRE_1 = [
    "......R.......",
    ".....RR...R...",
    "....ROR..RR...",
    "...ROOORROR...",
    "..ROOYYOOOR...",
    ".ROOYYYYOOOR..",
    ".ROYWKYYWKYOR.",
    "ROOYWKYYWKYOR.",
    "ROOYYYYYYYYOR.",
    "ROOOYYYYYYOOR.",
    ".ROOOOOOOOOOR.",
    "..RRRRRRRRRR..",
    "...RRR..RRR..."
  ];
  var FIRE_2 = [
    "....R.........",
    "...RR...R.....",
    "...ROR..RR....",
    "..ROOORRORR...",
    ".ROOYYOOOR....",
    ".ROOYYYYOOOR..",
    "ROOYWKYYWKYOR.",
    "ROOYWKYYWKYOR.",
    "ROOYYYYYYYYOR.",
    ".ROOYYYYYYOOR.",
    ".ROOOOOOOOOOR.",
    "..RRRRRRRRRR..",
    "....RR..RR...."
  ];

  // ==================== HAMMER, PRIZES, PIE, SPRING ====================
  var P_HAM = { R:"#c02018", L:"#ff6850", W:"#ffffff", H:"#f8c888", D:"#986830" };
  var HAMMER_PICKUP = [
    "..RRRRRR..",
    ".RLWWWRRR.",
    "RRLLRRRRRR",
    "RRRRRRRRRR",
    ".RRRRRRRR.",
    "..RRHHRR..",
    "....HD....",
    "....HD....",
    "....HD....",
    "....HD....",
    "....HD...."
  ];

  var P_PRIZE = { P:"#ff50d0", L:"#ffb8f8", W:"#ffffff", B:"#3058ff" };
  var PRIZE_UMBRELLA = [
    "....PPPP....",
    "..PPLWWLPP..",
    ".PPPLWWLPPP.",
    "PPPPLWWLPPPP",
    "P..P.WW.P..P",
    ".....W......",
    ".....W......",
    ".....W......",
    ".....W......",
    "...W.W......",
    "....WW......"
  ];
  var PRIZE_PURSE = [
    "...WWWWWW...",
    "..W......W..",
    ".PPPPPPPPPP.",
    "PPPLLLLLLPPP",
    "PPPPWWWWPPPP",
    "PPPPWWWWPPPP",
    "PPPPPPPPPPPP",
    ".PPPPPPPPPP."
  ];
  var PRIZE_HAT = [
    "....WWWW....",
    "...WWWWWW...",
    "..WWWWWWWW..",
    "..PPPPPPPP..",
    ".WWWWWWWWWW.",
    "WWWWWWWWWWWW",
    ".BBBBBBBBBB."
  ];

  var P_PIE = { W:"#ffffff", G:"#c8d4e0", D:"#687888", K:"#303840" };
  var PIE_SPR = [
    "....WWWW....",
    "..WWWWWWWW..",
    ".WGGGGGGGGW.",
    "GGGGGGGGGGGG",
    "GGGGGGGGGGGG",
    "DDDDDDDDDDDD",
    ".KKKKKKKKKK."
  ];

  var P_SPRING = { C:"#40e8ff", W:"#ffffff", B:"#1880b8" };
  var SPRING_COILED = [
    ".CCWWWWWWCC.",
    "CCBBBBBBBBCC",
    "..CCWWWWCC..",
    ".CCBBBBBBCC.",
    ".CCWWWWWWCC.",
    "CCBBBBBBBBCC"
  ];
  var SPRING_OPEN = [
    ".CCWWWWWWCC.",
    "..BBBBBBBB..",
    "....CCCC....",
    "..CCWWWWCC..",
    "....BBBB....",
    "..CCWWWWCC..",
    "....BBBB....",
    ".CCWWWWWWCC.",
    "CCBBBBBBBBCC"
  ];

  function drawKong(ctx, x, y, pose, tick, orangeMini){
    var cx = Math.round(x);
    var by = Math.round(y);
    if (orangeMini) {
      drawGrid(ctx, KONG_MINI, P_KONG_MINI, cx - 10, by - 14, false);
      return;
    }
    ctx.save();
    if (pose === "tumble") {
      ctx.translate(cx, by - 15);
      ctx.scale(1, -1);
      drawGrid(ctx, KONG_ROAR, P_KONG, -19, -15, false);
      ctx.restore();
      return;
    }
    if (pose === "climb1") {
      drawGrid(ctx, KONG_CLIMB1, P_KONG, cx - 19, by - 26, false);
      ctx.restore();
      return;
    }
    if (pose === "climb2") {
      drawGrid(ctx, KONG_CLIMB2, P_KONG, cx - 19, by - 26, false);
      ctx.restore();
      return;
    }
    if (pose === "walk1" || pose === "walk2") {
      drawGrid(ctx, pose === "walk1" ? KONG_WALK1 : KONG_WALK2, P_KONG, cx - 19, by - 30, false);
    } else if (pose === "walkL1" || pose === "walkL2") {
      drawGrid(ctx, pose === "walkL1" ? KONG_WALK1 : KONG_WALK2, P_KONG, cx - 19, by - 30, true);
    } else if (pose === "thumpL") {
      drawGrid(ctx, KONG_THUMPL, P_KONG, cx - 19, by - 30, false);
    } else if (pose === "thumpR") {
      drawGrid(ctx, KONG_THUMPL, P_KONG, cx - 19, by - 30, true);
    } else if (pose === "roar" || pose === "grin") {
      drawGrid(ctx, KONG_ROAR, P_KONG, cx - 19, by - 30, false);
    } else if (pose === "grab") {
      drawGrid(ctx, KONG_IDLE, P_KONG, cx - 19, by - 30, false);
      drawBarrel(ctx, cx - 17, by - 11, 0, false, false);
    } else if (pose === "roll") {
      drawGrid(ctx, KONG_IDLE, P_KONG, cx - 19, by - 30, false);
      drawBarrel(ctx, cx + 17, by - 8, 1, false, false);
    } else if (pose === "dropBlue") {
      drawGrid(ctx, KONG_ROAR, P_KONG, cx - 19, by - 30, false);
      drawBarrel(ctx, cx, by - 8, 0, true, true);
    } else {
      drawGrid(ctx, KONG_IDLE, P_KONG, cx - 19, by - 30, false);
    }
    ctx.restore();
  }

  function drawMario(ctx, m, tick){
    var x = Math.round(m.x) - 8;
    var y = Math.round(m.y) - 16;
    if (!m.alive) {
      if (m.deathTimer < 150) {
        var rot = Math.floor(m.deathTimer / 8) % 4;
        ctx.save();
        ctx.translate(Math.round(m.x), Math.round(m.y) - 8);
        ctx.rotate(rot * Math.PI / 2);
        drawGrid(ctx, MARIO_IDLE, P_MARIO, -8, -8, false);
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
      var step = Math.floor(m.anim / 4) % 3;
      spr = step === 0 ? MARIO_WALK1 : (step === 1 ? MARIO_IDLE : MARIO_WALK2);
    }
    drawGrid(ctx, spr, P_MARIO, x, y, flip);

    if (m.hammerTimer > 0) {
      var swingDown = (Math.floor(m.hammerTimer / 8) % 2 === 0);
      var flash = (m.hammerTimer < 120 && Math.floor(m.hammerTimer / 6) % 2 === 0);
      var hPal = flash ? { R:"#ffe040", L:"#ffffff", W:"#ffffff", H:"#f8c888", D:"#986830" } : P_HAM;
      if (swingDown) {
        var hx = flip ? (Math.round(m.x) - 18) : (Math.round(m.x) + 8);
        var hy = Math.round(m.y) - 12;
        ctx.fillStyle = hPal.H;
        ctx.fillRect(flip ? hx + 8 : hx - 4, hy + 4, 5, 2);
        ctx.fillStyle = hPal.R;
        ctx.fillRect(hx + 1, hy, 8, 8);
        ctx.fillRect(hx, hy + 1, 10, 6);
        ctx.fillStyle = hPal.W;
        ctx.fillRect(hx + 2, hy + 1, 3, 2);
      } else {
        drawGrid(ctx, HAMMER_PICKUP, hPal, Math.round(m.x) - 5, Math.round(m.y) - 27, false);
      }
    }
  }

  function drawPauline(ctx, x, y, tick, showHelp){
    var spr = (Math.floor(tick / 20) % 2 === 0) ? PAULINE_1 : PAULINE_2;
    drawGrid(ctx, spr, P_PAULINE, Math.round(x) - 8, Math.round(y) - 17, false);
    if (showHelp) {
      drawText(ctx, "HELP!", Math.round(x) + 10, Math.round(y) - 20, "#40e8ff", 1);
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
    ctx.fillStyle = "#ffb8f0";
    ctx.fillRect(cx + 2, cy + 1, 2, 2);
    if (broken) {
      ctx.fillStyle = "#000000";
      ctx.fillRect(cx + 5, cy + 1, 2, 3);
      ctx.fillRect(cx + 6, cy + 4, 2, 3);
      ctx.fillRect(cx + 5, cy + 7, 2, 3);
    }
  }

  function drawBarrel(ctx, x, y, frame, blue, tumbling){
    var pal = blue ? P_BARREL_BLUE : P_BARREL;
    if (tumbling) {
      drawGrid(ctx, BARREL_TUMBLE, pal, Math.round(x) - 7, Math.round(y) - 5, (frame % 2) === 1);
      return;
    }
    var spr = (frame % 2 === 0) ? BARREL_F0 : BARREL_F1;
    drawGrid(ctx, spr, pal, Math.round(x) - 6, Math.round(y) - 6, (frame % 4) >= 2);
  }

  function drawStackedBarrels(ctx, x, y){
    for (var row = 0; row < 2; row++) {
      for (var col = 0; col < 2; col++) {
        var bx = x + col * 11;
        var by = y - row * 16;
        ctx.fillStyle = "#e88820";
        ctx.fillRect(bx + 1, by - 15, 8, 15);
        ctx.fillRect(bx, by - 13, 10, 11);
        ctx.fillStyle = "#ffd880";
        ctx.fillRect(bx + 2, by - 15, 2, 15);
        ctx.fillStyle = "#883000";
        ctx.fillRect(bx, by - 12, 10, 2);
        ctx.fillRect(bx, by - 4, 10, 2);
      }
    }
  }

  function drawOilDrum(ctx, x, y, lit, tick){
    var lx = Math.round(x) - 8;
    var by = Math.round(y);
    ctx.fillStyle = "#1438d0";
    ctx.fillRect(lx, by - 16, 16, 16);
    ctx.fillStyle = "#3878ff";
    ctx.fillRect(lx + 1, by - 15, 3, 14);
    ctx.fillStyle = "#78d0ff";
    ctx.fillRect(lx, by - 16, 16, 2);
    ctx.fillRect(lx, by - 2, 16, 2);
    ctx.fillStyle = "#081868";
    ctx.fillRect(lx + 13, by - 14, 3, 12);
    drawText(ctx, "OIL", lx + 1, by - 11, "#ffffff", 1);
    if (lit) {
      var spr = (Math.floor(tick / 6) % 2 === 0) ? FIRE_1 : FIRE_2;
      drawGrid(ctx, spr, P_FIRE, lx + 1, by - 28, false);
    }
  }

  function drawFireball(ctx, x, y, vulnerable, tick, dir){
    var spr = (Math.floor(tick / 6) % 2 === 0) ? FIRE_1 : FIRE_2;
    var pal = vulnerable ? P_FIRE_BLUE : P_FIRE;
    drawGrid(ctx, spr, pal, Math.round(x) - 7, Math.round(y) - 13, dir < 0);
  }

  function drawPie(ctx, x, y){
    drawGrid(ctx, PIE_SPR, P_PIE, Math.round(x) - 6, Math.round(y) - 7, false);
  }

  function drawSpring(ctx, x, y, coiled){
    if (coiled) {
      drawGrid(ctx, SPRING_COILED, P_SPRING, Math.round(x) - 6, Math.round(y) - 6, false);
    } else {
      drawGrid(ctx, SPRING_OPEN, P_SPRING, Math.round(x) - 6, Math.round(y) - 9, false);
    }
  }

  function drawHammerPickup(ctx, x, y){
    drawGrid(ctx, HAMMER_PICKUP, P_HAM, Math.round(x) - 5, Math.round(y) - 8, false);
  }

  function drawPrize(ctx, x, y, kind){
    if (kind === "umbrella") drawGrid(ctx, PRIZE_UMBRELLA, P_PRIZE, Math.round(x) - 6, Math.round(y) - 11, false);
    else if (kind === "purse") drawGrid(ctx, PRIZE_PURSE, P_PRIZE, Math.round(x) - 6, Math.round(y) - 8, false);
    else drawGrid(ctx, PRIZE_HAT, P_PRIZE, Math.round(x) - 6, Math.round(y) - 7, false);
  }

  function drawRivet(ctx, x, y){
    var cx = Math.round(x);
    var ty = Math.round(y);
    ctx.fillStyle = "#ffe020";
    ctx.fillRect(cx - 3, ty, 6, 8);
    ctx.fillStyle = "#ff9810";
    ctx.fillRect(cx + 1, ty + 1, 2, 7);
    ctx.fillStyle = "#50f0ff";
    ctx.fillRect(cx - 4, ty - 1, 8, 2);
  }

  function drawGirderSegment(ctx, x1, x2, yFn, style, rivets){
    var topCol, botCol, diagCol;
    if (style === "blue") {
      topCol = "#2060ff"; botCol = "#1030b8"; diagCol = "#40a8ff";
    } else if (style === "conveyor") {
      topCol = "#e88020"; botCol = "#984008"; diagCol = "#ffd080";
    } else {
      topCol = "#e82060"; botCol = "#900c38"; diagCol = "#ff7098";
    }
    var startX = Math.max(0, Math.floor(x1));
    var endX = Math.min(224, Math.ceil(x2));
    for (var px = startX; px < endX; px++) {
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
    ctx.fillRect(cx - 4, cy - 5, 8, 10);
    ctx.fillRect(cx - 5, cy - 4, 10, 8);
    ctx.fillStyle = "#382868";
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

    var lv = "L=" + String(state.level).padStart(2, "0");
    drawText(ctx, lv, 174, 22, "#3868ff", 1);

    var livesShow = Math.max(0, Math.min(5, state.lives - 1));
    for (var i = 0; i < livesShow; i++) {
      drawGrid(ctx, LIFE_ICON, P_MARIO, 10 + i * 10, 21, false);
    }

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
    ctx.fillStyle = "#102070";
    ctx.fillRect(14, 40, 196, 50);
    ctx.strokeStyle = "#40e8ff";
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 40, 196, 50);
    ctx.strokeStyle = "#ff4060";
    ctx.lineWidth = 1;
    ctx.strokeRect(17, 43, 190, 44);

    drawTextCentered(ctx, "DONKEY", 49, "#ff3040", 2);
    drawTextCentered(ctx, "DONKEY", 48, "#ffd820", 2);
    drawTextCentered(ctx, "KONG", 69, "#40e8ff", 2);
    drawTextCentered(ctx, "KONG", 68, "#ffffff", 2);

    var pose = (Math.floor(tick / 20) % 2 === 0) ? "thumpL" : "thumpR";
    drawKong(ctx, 112, 136, pose, tick, false);
  }

  global.ART = {
    drawText: drawText,
    drawTextCentered: drawTextCentered,
    drawMario: drawMario,
    drawKong: drawKong,
    drawPauline: drawPauline,
    drawPaulineCarried: function(ctx, x, y, tick){
      var bob = (Math.floor(tick / 8) % 2);
      drawGrid(ctx, PAULINE_CARRIED, P_PAULINE, Math.round(x) - 14, Math.round(y) - 6 + bob, false);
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
