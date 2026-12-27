/**
 * 24x24 Pixel-Art Cat Sprite Engine.
 * Semantic anatomy templates + breed coat pattern renderer for all 7 breeds.
 * Works in both Node.js and Browser (window.NekoSprites).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./breeds'));
  } else {
    root.NekoSprites = factory(root.NekoBreeds);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (NekoBreeds) {
  'use strict';

  const SIZE = 24;

  // Helper to ensure every row is strictly 24 chars wide
  function makeTemplate(rows) {
    if (rows.length !== SIZE) {
      throw new Error(`Expected ${SIZE} rows, got ${rows.length}`);
    }
    return rows.map((row, idx) => {
      if (row.length !== SIZE) {
        throw new Error(`Row ${idx} expected length ${SIZE}, got ${row.length}: "${row}"`);
      }
      return row;
    });
  }

  // =========================================================================
  // 24x24 Semantic Cat Poses (default orientation: facing RIGHT or FRONT)
  // Legend:
  //   . transparent | o outline | e left ear | r right ear | i inner ear
  //   f forehead    | h cheek   | m muzzle   | E eye       | G eye shine
  //   k closed eye  | n nose    | a yawn     | b body      | s back/saddle
  //   w belly/chest | p paws    | t tail     | u tail tip  | c collar | l bell
  // =========================================================================
  const TEMPLATES = {
    // --- Sitting (front-ish 3/4 view, tail gently swaying) ---
    sit_0: makeTemplate([
      '........................',
      '........................',
      '......oo......oo........',
      '.....oeio....oiro.......',
      '.....oeiooooooiro.......',
      '....oeeffffffffrro......',
      '....ohfffffffffhho......',
      '...ohhhGohhhGohhho......',
      '...ohhhEEmnmEEhhho......',
      '...ohhhmmmmmmmhhho......',
      '....oohmmmmmmmhoo.......',
      '.....oocccclccoo........',
      '.....oowwwwwwbboo...oo..',
      '....oobwwwwwwssbo..ouuo.',
      '....oobwwwwwwssbo..otto.',
      '....oobwwwwwwssbo..otto.',
      '....oobwwwwwwbbbo.otto..',
      '....oobwwwwwbbbbo.otto..',
      '.....oobpwwpbbboootto...',
      '.....ooppwwppbbbotto....',
      '......oopooppooooo......',
      '.......oo..oo...........',
      '........................',
      '........................'
    ]),

    sit_1: makeTemplate([
      '........................',
      '........................',
      '......oo......oo........',
      '.....oeio....oiro.......',
      '.....oeiooooooiro.......',
      '....oeeffffffffrro......',
      '....ohfffffffffhho......',
      '...ohhhGohhhGohhho......',
      '...ohhhEEmnmEEhhho......',
      '...ohhhmmmmmmmhhho......',
      '....oohmmmmmmmhoo.......',
      '.....oocccclccoo........',
      '.....oowwwwwwbboo....oo.',
      '....oobwwwwwwssbo...ouuo',
      '....oobwwwwwwssbo...otto',
      '....oobwwwwwwssbo..otto.',
      '....oobwwwwwwbbbo..otto.',
      '....oobwwwwwbbbbo.otto..',
      '.....oobpwwpbbboootto...',
      '.....ooppwwppbbbotto....',
      '......oopooppooooo......',
      '.......oo..oo...........',
      '........................',
      '........................'
    ]),

    sit_blink: makeTemplate([
      '........................',
      '........................',
      '......oo......oo........',
      '.....oeio....oiro.......',
      '.....oeiooooooiro.......',
      '....oeeffffffffrro......',
      '....ohfffffffffhho......',
      '...ohhhhhhhhhhhhho......',
      '...ohhhkkmkmkkhhho......',
      '...ohhhmmmmmmmhhho......',
      '....oohmmmmmmmhoo.......',
      '.....oocccclccoo........',
      '.....oowwwwwwbboo...oo..',
      '....oobwwwwwwssbo..ouuo.',
      '....oobwwwwwwssbo..otto.',
      '....oobwwwwwwssbo..otto.',
      '....oobwwwwwwbbbo.otto..',
      '....oobwwwwwbbbbo.otto..',
      '.....oobpwwpbbboootto...',
      '.....ooppwwppbbbotto....',
      '......oopooppooooo......',
      '.......oo..oo...........',
      '........................',
      '........................'
    ]),

    // --- Walk Cycle (facing RIGHT, 4 frames, bouncy cute trot) ---
    walk_0: makeTemplate([
      '........................',
      '........................',
      '.............oo...oo....',
      '............oeio.oiro...',
      '....oo......oeioooiro...',
      '...ouuo....oeefffffrro..',
      '...otto....ohffffffhhho.',
      '....otto...ohhGohhGohho.',
      '....otto...ohhEEmmEEhho.',
      '.....otto..ohhmmmmnmhho.',
      '.....otto...oohmmmmmho..',
      '....ootto..oocccclcco...',
      '...oobbttoosssbbwwwwo...',
      '..oobbbbsssssbbbwwwwo...',
      '..oobbbbsssssbbbwwwwo...',
      '..oobbbbbbbbbbbbwwbbo...',
      '...oobbbwwwwwbbbbboo....',
      '...oopbo.....oobppoo....',
      '...ooppo......ooppo.....',
      '....ooo........ooo......',
      '........................',
      '........................',
      '........................',
      '........................'
    ]),

    walk_1: makeTemplate([
      '........................',
      '.............oo...oo....',
      '............oeio.oiro...',
      '...oo.......oeioooiro...',
      '..ouuo.....oeefffffrro..',
      '..otto.....ohffffffhhho.',
      '...otto....ohhGohhGohho.',
      '...otto....ohhEEmmEEhho.',
      '....otto...ohhmmmmnmhho.',
      '....otto....oohmmmmmho..',
      '....ootto..oocccclcco...',
      '...oobbttoosssbbwwwwo...',
      '..oobbbbsssssbbbwwwwo...',
      '..oobbbbsssssbbbwwwwo...',
      '..oobbbbbbbbbbbbwwbbo...',
      '...oobbbwwwwwbbbbboo....',
      '....ooppo...ooppo.......',
      '.....oopo....oopo.......',
      '......oo......oo........',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................'
    ]),

    walk_2: makeTemplate([
      '........................',
      '........................',
      '.............oo...oo....',
      '............oeio.oiro...',
      '.....oo.....oeioooiro...',
      '....ouuo...oeefffffrro..',
      '....otto...ohffffffhhho.',
      '....otto...ohhGohhGohho.',
      '....otto...ohhEEmmEEhho.',
      '....otto...ohhmmmmnmhho.',
      '.....otto...oohmmmmmho..',
      '....ootto..oocccclcco...',
      '...oobbttoosssbbwwwwo...',
      '..oobbbbsssssbbbwwwwo...',
      '..oobbbbsssssbbbwwwwo...',
      '..oobbbbbbbbbbbbwwbbo...',
      '...oobbbwwwwwbbbbboo....',
      '....oobppoo...oobpo.....',
      '.....ooppo.....ooppo....',
      '......ooo.......ooo.....',
      '........................',
      '........................',
      '........................',
      '........................'
    ]),

    walk_3: makeTemplate([
      '........................',
      '.............oo...oo....',
      '............oeio.oiro...',
      '....oo......oeioooiro...',
      '...ouuo....oeefffffrro..',
      '...otto....ohffffffhhho.',
      '....otto...ohhGohhGohho.',
      '....otto...ohhEEmmEEhho.',
      '....otto...ohhmmmmnmhho.',
      '.....otto...oohmmmmmho..',
      '....ootto..oocccclcco...',
      '...oobbttoosssbbwwwwo...',
      '..oobbbbsssssbbbwwwwo...',
      '..oobbbbsssssbbbwwwwo...',
      '..oobbbbbbbbbbbbwwbbo...',
      '...oobbbwwwwwbbbbboo....',
      '...ooppo.....ooppo......',
      '....oopo......oopo......',
      '.....oo........oo.......',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................'
    ]),

    // --- Sprint / Run Cycle (facing RIGHT, stretched energetic gallop!) ---
    run_0: makeTemplate([
      '........................',
      '........................',
      '..............oo...oo...',
      '.............oeio.oiro..',
      '.............oeioooiro..',
      '............oeefffffrro.',
      '............ohffffffhhho',
      '............ohhGohhGohho',
      '............ohhEEmmEEhho',
      '.ooo........ohhmmmmnmhho',
      'ouuttoo......oohmmmmmho.',
      'ootttttooo..oocccclcco..',
      '..ooobbbttossssbbwwwwo..',
      '...oobbbbssssssbbwwwwo..',
      '..oobbbbbbbbbbbbbwwbo...',
      '.ooppobbbwwwwwbbbbppoo..',
      '.oopoo...ooooo...ooppo..',
      '..oo...............ooo..',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................'
    ]),

    run_1: makeTemplate([
      '........................',
      '..............oo...oo...',
      '.............oeio.oiro..',
      '.............oeioooiro..',
      '............oeefffffrro.',
      '............ohffffffhhho',
      '............ohhGohhGohho',
      '............ohhEEmmEEhho',
      '..oo........ohhmmmmnmhho',
      '.ouuto.......oohmmmmmho.',
      '.ottttooo...oocccclcco..',
      '..ooobbttoossssbbwwwwo..',
      '...oobbbbssssssbbwwwwo..',
      '...oobbbbbbbbbbbbwwbo...',
      '....oobbbwwwwwbbbboo....',
      '.....ooppo...ooppo......',
      '......ooo.....ooo.......',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................'
    ]),

    run_2: makeTemplate([
      '........................',
      '........................',
      '..............oo...oo...',
      '.............oeio.oiro..',
      '.............oeioooiro..',
      '............oeefffffrro.',
      '............ohffffffhhho',
      '............ohhGohhGohho',
      '............ohhEEmmEEhho',
      'oo..........ohhmmmmnmhho',
      'outtooo......oohmmmmmho.',
      '.ootttttoo..oocccclcco..',
      '..ooobbbttossssbbwwwwo..',
      '...oobbbbssssssbbwwwwo..',
      '...oobbbbbbbbbbbbwwbpo..',
      '....oopbbwwwwwbbbooppo..',
      '.....ooppo....oooo.oo...',
      '......ooo...............',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................'
    ]),

    run_3: makeTemplate([
      '........................',
      '..............oo...oo...',
      '.............oeio.oiro..',
      '.............oeioooiro..',
      '............oeefffffrro.',
      '............ohffffffhhho',
      '............ohhGohhGohho',
      '............ohhEEmmEEhho',
      '.ooo........ohhmmmmnmhho',
      'ouutoo.......oohmmmmmho.',
      '.otttttoo...oocccclcco..',
      '..ooobbttoossssbbwwwwo..',
      '...oobbbbssssssbbwwwwo..',
      '...oobbbbbbbbbbbbwwbo...',
      '....oobbbwwwwwbbbboo....',
      '....ooppo.....ooppo.....',
      '.....ooo.......ooo......',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................'
    ]),

    // --- Butt-Wiggle Pounce Prep (crouched low, hips raised!) ---
    wiggle_0: makeTemplate([
      '........................',
      '........................',
      '........................',
      '....oo..................',
      '...ouuo.................',
      '...otto.................',
      '....otto......oo...oo...',
      '....otto.....oeio.oiro..',
      '...ootto.....oeioooiro..',
      '..oobbtto...oeefffffrro.',
      '..oobbbssso.ohffffffhhho',
      '.oobbbbssssoohhGohhGohho',
      '.oobbbbssssbohhEEmmEEhho',
      '.oobbbbbbbbbhhhmmmmnmhho',
      '..oobbbwwwwwboohmmmmmho.',
      '..ooppoowwwwoocccclcco..',
      '...ooppoooooooppppooo...',
      '....ooo.......oooo......',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................'
    ]),

    wiggle_1: makeTemplate([
      '........................',
      '........................',
      '........................',
      '......oo................',
      '.....ouuo...............',
      '.....otto...............',
      '....otto......oo...oo...',
      '....otto.....oeio.oiro..',
      '...ootto.....oeioooiro..',
      '..oobbtto...oeefffffrro.',
      '..oobbbssso.ohffffffhhho',
      '.oobbbbssssoohhGohhGohho',
      '.oobbbbssssbohhEEmmEEhho',
      '.oobbbbbbbbbhhhmmmmnmhho',
      '..oobbbwwwwwboohmmmmmho.',
      '...ooppowwwwoocccclcco..',
      '....ooppoooooooppppoo...',
      '.....ooo.......oooo.....',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................'
    ]),

    // --- Pounce Leap & Land ---
    pounce_0: makeTemplate([
      '........................',
      '..............oo...oo...',
      '.............oeio.oiro..',
      '.............oeioooiro..',
      '............oeefffffrro.',
      '............ohffffffhhho',
      '............ohhGohhGohho',
      '............ohhEEmmEEhho',
      '............ohhmmmmnmhho',
      '.oo..........oohmmmmmho.',
      'ouutoo......oocccclcco..',
      '.otttttoo..oosssbbwwwppo',
      '..ooobbbtoosssssbbwwwppo',
      '...oobbbbsssssbbbwwbooo.',
      '..oopbbbbbbbbbbbbboo....',
      '.ooppo..ooooooooo.......',
      '..ooo...................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................'
    ]),

    pounce_1: makeTemplate([
      '........................',
      '........................',
      '........................',
      '........................',
      '.............oo...oo....',
      '............oeio.oiro...',
      '....oo......oeioooiro...',
      '...ouuo....oeefffffrro..',
      '...otto....ohffffffhhho.',
      '....otto...ohhGohhGohho.',
      '....otto...ohhEEmmEEhho.',
      '....otto...ohhmmmmnmhho.',
      '...ootto....oohmmmmmho..',
      '..oobbtto..oocccclcco...',
      '.oobbbbsssoosssbbwwwwpo.',
      '.oobbbbsssssbbbwwwwwppo.',
      '..oobbbbbbbwwwwwbbbbooo.',
      '..ooppooooooooooopppo...',
      '...ooo............oo....',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................'
    ]),

    // --- Left-Click Paw Swat / Wave ---
    paw_0: makeTemplate([
      '........................',
      '........................',
      '......oo......oo........',
      '.....oeio....oiro.......',
      '.....oeiooooooiro.......',
      '....oeeffffffffrro......',
      '....ohfffffffffhho......',
      '...ohhhGohhhGohhho......',
      '...ohhhEEmnmEEhhho..oo..',
      '...ohhhmmmmmmmhhho.oppo.',
      '....oohmmmmmmmhoo..oppo.',
      '.....oocccclccoo..oobpo.',
      '.....oowwwwwwbboo.obbo..',
      '....oobwwwwwwssboobbo...',
      '....oobwwwwwwssbbbbo....',
      '....oobwwwwwwssbboo..oo.',
      '....oobwwwwwwbbbo...ouuo',
      '....oobwwwwwbbbbo..otto.',
      '.....oobpwwbbbboootto...',
      '.....ooppwwbbbbbotto....',
      '......oopooooooo........',
      '.......oo...............',
      '........................',
      '........................'
    ]),

    paw_1: makeTemplate([
      '........................',
      '........................',
      '......oo......oo........',
      '.....oeio....oiro.......',
      '.....oeiooooooiro.......',
      '....oeeffffffffrro......',
      '....ohfffffffffhho......',
      '...ohhhGohhhGohhho..oo..',
      '...ohhhEEmnmEEhhho.oppo.',
      '...ohhhmmmmmmmhhho.oppo.',
      '....oohmmmmmmmhoo.oobpo.',
      '.....oocccclccoo..obbo..',
      '.....oowwwwwwbbooobbo...',
      '....oobwwwwwwssbbbbo....',
      '....oobwwwwwwssbboo.....',
      '....oobwwwwwwssbo...oo..',
      '....oobwwwwwwbbbo..ouuo.',
      '....oobwwwwwbbbbo..otto.',
      '.....oobpwwbbbboootto...',
      '.....ooppwwbbbbbotto....',
      '......oopooooooo........',
      '.......oo...............',
      '........................',
      '........................'
    ]),

    // --- Right-Click Curious / Head Tilt ---
    curious_0: makeTemplate([
      '........................',
      '.......oo......oo.......',
      '......oeio....oiro......',
      '......oeio....oiro......',
      '......oeiooooooiro......',
      '.....oeeffffffffrro.....',
      '.....ohfffffffffhho.....',
      '....ohhhGohhhGohhho.....',
      '....ohhhEEmnmEEhhho.....',
      '....ohhhmmmmmmmhhho.....',
      '.....oohmmmmmmmhoo......',
      '......oocccclccoo.......',
      '.....oowwwwwwbboo...oo..',
      '....oobwwwwwwssbo..ouuo.',
      '....oobwwwwwwssbo..otto.',
      '....oobwwwwwwssbo..otto.',
      '....oobwwwwwwbbbo.otto..',
      '....oobwwwwwbbbbo.otto..',
      '.....oobpwwpbbboootto...',
      '.....ooppwwppbbbotto....',
      '......oopooppooooo......',
      '.......oo..oo...........',
      '........................',
      '........................'
    ]),

    curious_1: makeTemplate([
      '........................',
      '........oo......oo......',
      '.......oeio....oiro.....',
      '.......oeio....oiro.....',
      '......ooeiooooooiro.....',
      '.....oeeffffffffrro.....',
      '.....ohfffffffffhho.....',
      '....ohhhGohhhGohhho.....',
      '....ohhhEEmnmEEhhho.....',
      '....ohhhmmmmmmmhhho.....',
      '.....oohmmmmmmmhoo......',
      '......oocccclccoo.......',
      '.....oowwwwwwbboo....oo.',
      '....oobwwwwwwssbo...ouuo',
      '....oobwwwwwwssbo...otto',
      '....oobwwwwwwssbo..otto.',
      '....oobwwwwwwbbbo..otto.',
      '....oobwwwwwbbbbo.otto..',
      '.....oobpwwpbbboootto...',
      '.....ooppwwppbbbotto....',
      '......oopooppooooo......',
      '.......oo..oo...........',
      '........................',
      '........................'
    ]),

    // --- Idle Grooming (licking paw & washing face!) ---
    groom_0: makeTemplate([
      '........................',
      '........................',
      '......oo......oo........',
      '.....oeio....oiro.......',
      '.....oeiooooooiro.......',
      '....oeeffffffffrro......',
      '....ohfffffffffhho......',
      '...ohhhkkoohkkhhhho.....',
      '...ohhhmmmnmmmhhhho.....',
      '...ohhhmmmooppmhhho.....',
      '....oohmmopppomhoo......',
      '.....ooccoppoccoo.......',
      '.....oowwwwwwbboo...oo..',
      '....oobwwwwwwssbo..ouuo.',
      '....oobwwwwwwssbo..otto.',
      '....oobwwwwwwssbo..otto.',
      '....oobwwwwwwbbbo.otto..',
      '....oobwwwwwbbbbo.otto..',
      '.....oobpwwbbbboootto...',
      '.....ooppwwbbbbbotto....',
      '......oopooooooo........',
      '.......oo...............',
      '........................',
      '........................'
    ]),

    groom_1: makeTemplate([
      '........................',
      '........................',
      '......oo......oo........',
      '.....oeio....oiro.......',
      '.....oeiooooooiro.......',
      '....oeeffffffffrro......',
      '....ohfffffffffhho......',
      '...ohhhkkhhhoopphho.....',
      '...ohhhmmmnmopppoho.....',
      '...ohhhmmmmmooppoho.....',
      '....oohmmmmmmmoooo......',
      '.....oocccclccoo........',
      '.....oowwwwwwbboo...oo..',
      '....oobwwwwwwssbo..ouuo.',
      '....oobwwwwwwssbo..otto.',
      '....oobwwwwwwssbo..otto.',
      '....oobwwwwwwbbbo.otto..',
      '....oobwwwwwbbbbo.otto..',
      '.....oobpwwbbbboootto...',
      '.....ooppwwbbbbbotto....',
      '......oopooooooo........',
      '.......oo...............',
      '........................',
      '........................'
    ]),

    // --- Idle Scratch Ear ---
    scratch_0: makeTemplate([
      '........................',
      '........................',
      '......oo......oo........',
      '.....oeio....oiro.......',
      '.....oeiooooooiro.......',
      '....oeeffffffffrro......',
      '....ohfffffffffhho......',
      '...ohhhkkmkmkkhhho......',
      '...ohhhmmmmmmmhhho......',
      '....oohmmmmmmmhoo.......',
      '....ooocccclccoo........',
      '...oopowwwwwwbboo.......',
      '...oopbwwwwwwssbo...oo..',
      '....oobwwwwwwssbo..ouuo.',
      '....oobwwwwwwssbo..otto.',
      '....oobwwwwwwbbbo..otto.',
      '....oobwwwwwbbbbo.otto..',
      '.....oobpwwpbbboootto...',
      '.....ooppwwppbbbotto....',
      '......oopooppooooo......',
      '.......oo..oo...........',
      '........................',
      '........................',
      '........................'
    ]),

    scratch_1: makeTemplate([
      '........................',
      '........................',
      '......oo......oo........',
      '.....oeio....oiro.......',
      '.....oeiooooooiro.......',
      '....oeeffffffffrro......',
      '...ooohffffffffhho......',
      '..oopohkkmkmkkhhho......',
      '..oopohmmmmmmmhhho......',
      '...ooohmmmmmmmhoo.......',
      '.....oocccclccoo........',
      '.....oowwwwwwbboo.......',
      '....oobwwwwwwssbo...oo..',
      '....oobwwwwwwssbo..ouuo.',
      '....oobwwwwwwssbo..otto.',
      '....oobwwwwwwbbbo..otto.',
      '....oobwwwwwbbbbo.otto..',
      '.....oobpwwpbbboootto...',
      '.....ooppwwppbbbotto....',
      '......oopooppooooo......',
      '.......oo..oo...........',
      '........................',
      '........................',
      '........................'
    ]),

    // --- Big Cute Yawn ---
    yawn_0: makeTemplate([
      '........................',
      '........................',
      '......oo......oo........',
      '.....oeio....oiro.......',
      '.....oeiooooooiro.......',
      '....oeeffffffffrro......',
      '....ohfffffffffhho......',
      '...ohhhkkhhhkkhhho......',
      '...ohhhmmmnmmmhhho......',
      '...ohhhmmoaammhhho......',
      '....oohmmaaamhoo........',
      '.....oocccclccoo........',
      '.....oowwwwwwbboo...oo..',
      '....oobwwwwwwssbo..ouuo.',
      '....oobwwwwwwssbo..otto.',
      '....oobwwwwwwssbo..otto.',
      '....oobwwwwwwbbbo.otto..',
      '....oobwwwwwbbbbo.otto..',
      '.....oobpwwpbbboootto...',
      '.....ooppwwppbbbotto....',
      '......oopooppooooo......',
      '.......oo..oo...........',
      '........................',
      '........................'
    ]),

    // --- Sleeping Curled Loaf (2-frame gentle breathing!) ---
    sleep_0: makeTemplate([
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '....oo.....oo...........',
      '...oeio...oiro..........',
      '...oeioooooiro..ooooo...',
      '..oeeffffffrrooossssboo.',
      '..ohfffffffhhosssssbbboo',
      '.ohhkkhmmhkkhosssssbbbbo',
      '.ohhmmmmnmmmhobbbbbbbbbo',
      '.oohmmmmmmmmhobbbbbbbbbo',
      '..oocccclccooobbbbwwwbbo',
      '..oobppwwppbbobbbttttuoo',
      '...ooooooooooootttttuuo.',
      '..............oooooooo..',
      '........................',
      '........................',
      '........................'
    ]),

    sleep_1: makeTemplate([
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '....oo.....oo...........',
      '...oeio...oiro..ooooo...',
      '...oeioooooirooossssboo.',
      '..oeeffffffrroossssbbboo',
      '..ohfffffffhhosssssbbbbo',
      '.ohhkkhmmhkkhobbbbbbbbbo',
      '.ohhmmmmnmmmhobbbbbbbbbo',
      '.oohmmmmmmmmhobbbbwwwbbo',
      '..oocccclccooobbbttttuoo',
      '..oobppwwppbbottttttuuo.',
      '...ooooooooooooooooooo..',
      '........................',
      '........................',
      '........................'
    ]),

    // --- Wake Up Startled & Big Stretch ---
    wake_0: makeTemplate([
      '........................',
      '......oo......oo........',
      '.....oeio....oiro.......',
      '.....oeio....oiro.......',
      '.....oeiooooooiro.......',
      '....oeeffffffffrro......',
      '....ohfffffffffhho......',
      '...ohhhGohhhGohhho......',
      '...ohhhEEmnmEEhhho......',
      '...ohhhmmmmmmmhhho......',
      '....oohmmmmmmmhoo.......',
      '.....oocccclccoo........',
      '.....oowwwwwwbboo....oo.',
      '....oobwwwwwwssbo...ouuo',
      '....oobwwwwwwssbo..otto.',
      '....oobwwwwwwssbo..otto.',
      '....oobwwwwwwbbbo.otto..',
      '....oobpwwwwpbbbo.otto..',
      '.....ooppwwppbbboootto..',
      '......oopooppoooooooo...',
      '.......oo..oo...........',
      '........................',
      '........................',
      '........................'
    ]),

    stretch_0: makeTemplate([
      '........................',
      '........................',
      '....oo..................',
      '...ouuo.................',
      '...otto.................',
      '....otto................',
      '....otto................',
      '...ootto................',
      '..oobbtto.....oo...oo...',
      '.oobbbssso...oeio.oiro..',
      '.oobbbsssso..oeioooiro..',
      '.oobbbbssssoeefffffrro..',
      '..oobbbbsssohffffffhhho.',
      '..oobbbbbbbohhkkhkkhhho.',
      '...oobbbwwbohhmmmmnmhho.',
      '...ooppoowboohmmmmmhpo..',
      '....ooppoooocccclccppo..',
      '.....ooo....ooooooooo...',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................'
    ]),

    // --- Taskbar / Bottom Edge Peek & Loaf (paws dangling over edge!) ---
    peek_0: makeTemplate([
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '......oo......oo........',
      '.....oeio....oiro.......',
      '.....oeiooooooiro.......',
      '....oeeffffffffrro......',
      '....ohfffffffffhho......',
      '...ohhhGohhhGohhho......',
      '...ohhhEEmnmEEhhho......',
      '...ohhhmmmmmmmhhho......',
      '....oohmmmmmmmhoo.......',
      '....ooocccclccooo...oo..',
      '...oobwwwwwwwwbboo.ouuo.',
      '...ooppwwwwwwppboo.otto.',
      '....ooppooooppoooooooto.',
      '.....oo.....oo.....ooo..',
      '........................',
      '........................'
    ]),

    peek_1: makeTemplate([
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '......oo......oo........',
      '.....oeio....oiro.......',
      '.....oeiooooooiro.......',
      '....oeeffffffffrro......',
      '....ohfffffffffhho......',
      '...ohhhGohhhGohhho......',
      '...ohhhEEmnmEEhhho......',
      '...ohhhmmmmmmmhhho......',
      '....oohmmmmmmmhoo.......',
      '....ooocccclccooo....oo.',
      '...oobwwwwwwwwbboo..ouuo',
      '...ooppwwwwwwppboo..otto',
      '....ooppooooppoooooooto.',
      '.....oo.....oo......ooo.',
      '........................',
      '........................'
    ])
  };

  function hexToRgba(hex) {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return [r, g, b, 255];
  }

  /**
   * Resolves a semantic template character at (x, y) into a hex color for the given breed.
   * Carefully matched to all 7 user cat photos!
   */
  function resolvePixelColor(ch, x, y, breed, options) {
    if (ch === '.') return null;
    const p = breed.palette;
    const pattern = breed.pattern;
    const showCollar = options && options.collar;

    if (ch === 'o') return p.outline;
    if (ch === 'i') return p.earInner;
    if (ch === 'E') return p.eye;
    if (ch === 'G') return p.eyeShine;
    if (ch === 'k') return p.outline;
    if (ch === 'n') return p.nose;
    if (ch === 'a') return '#ee7b96';
    if (ch === 'c') return showCollar ? p.collar : (pattern === 'brown_tabby' ? p.chinWhite : p.belly);
    if (ch === 'l') return showCollar ? p.bell : (pattern === 'brown_tabby' ? p.chinWhite : p.belly);

    // 1. 純橘貓 (Pure Orange Tabby — Photo 4)
    if (pattern === 'orange_tabby') {
      if (ch === 'e' || ch === 'r') return p.patchB;
      if (ch === 'f') {
        if ((x % 3 === 1) || (y === 5 && x % 2 === 0)) return p.patchA;
        return p.base;
      }
      if (ch === 'h') return (y === 8 && (x <= 5 || x >= 15)) ? p.patchA : p.base;
      if (ch === 's') return (x % 2 === 0) ? p.patchA : p.base;
      if (ch === 'b') return ((x + y) % 3 === 0) ? p.patchB : p.base;
      if (ch === 'm') return p.muzzle;
      if (ch === 'w') return p.belly;
      if (ch === 'p') return (y % 2 === 0) ? p.paw : p.patchB;
      if (ch === 't') return ((x + y) % 2 === 0) ? p.patchA : p.tailBase;
      if (ch === 'u') return p.tailTip;
      return p.base;
    }

    // 2. 白橘貓 (White & Orange Bicolor — Photo 1: white body/muzzle/paws + ginger cap, ears & back saddle)
    if (pattern === 'white_orange') {
      if (ch === 'e' || ch === 'r') return p.patchA;
      if (ch === 'f') {
        // Ginger cap with subtle darker ginger tabby stripes on forehead
        if (x % 4 === 1 && y <= 6) return p.patchB;
        return p.patchA;
      }
      if (ch === 'h') {
        // Upper/outer cheeks ginger, lower inner cheeks white!
        if (y <= 7 && (x <= 6 || x >= 15)) return p.patchA;
        return p.base;
      }
      if (ch === 's') return (x % 3 === 0) ? p.patchB : p.patchA; // ginger saddle patch on back
      if (ch === 'm' || ch === 'w' || ch === 'p' || ch === 'b') return p.base; // pure snow white!
      if (ch === 't') return (x + y) % 3 === 0 ? p.patchB : p.tailBase;
      if (ch === 'u') return p.tailTip; // cute white tail tip
      return p.base;
    }

    // 3. 黑貓 (Sleek Jet-Black Cat with luminous yellow-green eyes — Photo 2)
    if (pattern === 'solid_black') {
      if (ch === 'f') return (y % 4 === 1 && x % 3 === 0) ? p.highlight : p.base;
      if (ch === 's') return p.shadow;
      if (ch === 'w') return p.belly;
      if (ch === 'p') return p.paw;
      if (ch === 't') return p.tailBase;
      if (ch === 'u') return p.tailTip;
      return p.base;
    }

    // 4. 虎斑貓 (Classic Brown-Black Mackerel Tabby with crisp white chin/throat locket — Photo 3)
    if (pattern === 'brown_tabby') {
      if (ch === 'e' || ch === 'r') return p.patchB;
      if (ch === 'f') {
        if ((x % 3 === 1) || (y === 5 && x % 2 === 0)) return p.patchA;
        return p.base;
      }
      if (ch === 'h') return (y === 8 && (x <= 5 || x >= 15)) ? p.patchA : p.base;
      if (ch === 's') return (x % 2 === 0) ? p.patchA : p.base;
      if (ch === 'b') return ((x + y) % 3 === 0) ? p.patchA : p.base;
      if (ch === 'm') return (y >= 10) ? p.chinWhite : p.muzzle;
      if (ch === 'w') return (y <= 14) ? p.chinWhite : p.belly; // cute white throat locket!
      if (ch === 'p') return (x % 2 === 0) ? p.patchB : p.paw;
      if (ch === 't') return ((x + y) % 2 === 0) ? p.patchA : p.tailBase;
      if (ch === 'u') return p.tailTip;
      return p.base;
    }

    // 5. 黑面賓士貓 (Classic Black-Mask Tuxedo — Photo 5: black mask + white inverted-V blaze, muzzle, bib & white socks)
    if (pattern === 'tuxedo_classic') {
      if (ch === 'e' || ch === 'r') return p.base;
      if (ch === 'f') {
        // Subtle white inverted-V blaze creeping up between eyes!
        if (y >= 6 && (x === 10 || x === 11 || x === 16)) return p.muzzle;
        return p.base;
      }
      if (ch === 'h') {
        if (y >= 8 && x >= 7 && x <= 14) return p.muzzle;
        return p.base;
      }
      if (ch === 'm') return p.muzzle;
      if (ch === 'w') return p.belly;
      if (ch === 'p') return p.paw;
      if (ch === 's') return p.shadow;
      if (ch === 't') return p.tailBase;
      if (ch === 'u') return p.tailTip;
      return p.base;
    }

    // 6. 白臉賓士貓 (White-Face Bicolor Tuxedo — Photo 6: pure white face/chest/paws, dark ear backs & dark back saddle)
    if (pattern === 'tuxedo_white') {
      if (ch === 'e' || ch === 'r') return p.patchA; // dark charcoal-brown outer ears
      if (ch === 'f') {
        // Pure white face with tiny dark crown edge right next to ears
        if (y <= 5 && (x <= 7 || x >= 15)) return p.patchA;
        return p.base;
      }
      if (ch === 'h' || ch === 'm' || ch === 'w' || ch === 'p') return p.base; // pure snow-white face, chest & front paws
      if (ch === 's') return (x + y) % 4 === 0 ? p.patchB : p.patchA; // dark brownish-black saddle patch on back
      if (ch === 'b') {
        // White front/sides, dark rear flank patch
        if (x <= 7 && y >= 12 && y <= 16) return p.patchA;
        return p.base;
      }
      if (ch === 't') return p.tailBase;
      if (ch === 'u') return p.tailTip;
      return p.base;
    }

    // 7. 玳瑁貓 (Rich Tortoiseshell — Photo 7: black-gold-caramel mottled coat, dark nose bridge, creamy whisker pads, speckled paws)
    if (pattern === 'tortie') {
      const hash = ((x * 73 + y * 139) ^ (x * 17)) & 15;
      if (ch === 'e') return hash < 6 ? p.patchA : p.base;
      if (ch === 'r') return hash < 6 ? p.patchB : p.base;
      if (ch === 'm') {
        // Creamy-gold spotted whisker pads with dark center bridge
        if (x === 10 || x === 11) return p.base;
        return hash < 11 ? p.muzzle : p.patchA;
      }
      if (ch === 'p') return (x + y) % 2 === 0 ? p.paw : p.base; // speckled black & orange paws!
      if (ch === 'w') return hash < 8 ? p.patchA : (hash < 11 ? p.patchB : p.base);
      if (ch === 't') return hash < 6 ? p.patchA : (hash === 7 ? p.patchB : p.tailBase);
      if (ch === 'u') return p.tailTip;
      if (hash < 5) return p.patchA;
      if (hash === 5 || hash === 6) return p.patchB;
      if (hash === 7) return p.shadow;
      return p.base;
    }

    // 8. 暹羅貓 (Blue-Point Round-Face Siamese — Photo 2: smoky blue-taupe coat + dark slate ears/mask/paws + sapphire eyes)
    if (pattern === 'blue_siamese') {
      if (ch === 'e' || ch === 'r') return p.patchA; // deep slate-charcoal ears
      if (ch === 'm') return p.muzzle;               // smoky charcoal point mask around nose/muzzle
      if (ch === 'f') return y <= 6 ? p.patchB : p.base;
      if (ch === 'h') return (x >= 7 && x <= 14 && y >= 7) ? p.patchB : p.base;
      if (ch === 'w') return p.belly;                // lighter misty cream-silver chest
      if (ch === 'p') return p.paw;                  // smoky slate paws
      if (ch === 's') return p.shadow;
      if (ch === 't') return p.tailBase;
      if (ch === 'u') return p.tailTip;
      return p.base;
    }

    // 9. 銀漸層 (Silver Shaded British Shorthair — Photo 1: pearl-white plush + soft silver-grey shading + dark eyeliner emerald eyes)
    if (pattern === 'silver_shaded') {
      if (ch === 'e' || ch === 'r') return p.patchA; // soft silver ear backs
      if (ch === 'f') {
        if (y <= 5) return p.patchA;
        if ((x % 3 === 1) && y <= 7) return p.patchA; // delicate silver forehead ticking
        return p.patchB;
      }
      if (ch === 'h') return y <= 7 ? p.patchB : p.base;
      if (ch === 's') return (x + y) % 2 === 0 ? p.patchA : p.patchB; // soft silver shaded back
      if (ch === 'b') return y <= 14 ? p.patchB : p.base;
      if (ch === 'm' || ch === 'w') return p.belly;  // luminous pearl-white muzzle & fluffy belly
      if (ch === 'p') return y % 2 === 0 ? p.paw : p.patchB;
      if (ch === 't') return (x + y) % 2 === 0 ? p.patchA : p.tailBase;
      if (ch === 'u') return p.tailTip;
      return p.base;
    }

    // 10. 黑波斯貓 (Black Smoke Persian — Photo 3: fluffy smoky charcoal head/mane/paws + silver-white smoke undercoat belly & cloud tail)
    if (pattern === 'black_persian') {
      if (ch === 'e' || ch === 'r') return p.shadow;
      if (ch === 'f' || ch === 'h') {
        return ((x + y) % 4 === 0) ? p.highlight : p.base; // fluffy smoky texture
      }
      if (ch === 'm') return p.muzzle;
      if (ch === 'w') return ((x + y) % 5 === 0) ? p.patchB : p.belly; // signature silver-white smoky belly undercoat!
      if (ch === 'b') return y >= 15 ? p.patchB : p.patchA;
      if (ch === 's') return p.shadow;
      if (ch === 'p') return ((x + y) % 3 === 0) ? p.highlight : p.paw; // fluffy smoky dark boots
      if (ch === 't') return ((x + y) % 4 === 0) ? p.patchB : p.tailBase; // cloud-fluffy silver-white plume tail!
      if (ch === 'u') return p.tailTip;
      return p.base;
    }

    return p.base;
  }

  /**
   * Renders a named pose for a breed into a 24x24 RGBA Uint8ClampedArray.
   * Supports optional horizontal flip, fluffy Persian/longhair cheek & tail enhancement, and collar toggle.
   */
  const spriteCache = new Map();

  function renderPoseRGBA(breedId, poseName, options) {
    const opts = options || {};
    const flipX = Boolean(opts.flipX);
    const collar = Boolean(opts.collar);
    const cacheKey = `${breedId}|${poseName}|${flipX ? 1 : 0}|${collar ? 1 : 0}`;
    if (spriteCache.has(cacheKey)) {
      return spriteCache.get(cacheKey);
    }

    const breed = NekoBreeds.getBreed(breedId);
    const template = TEMPLATES[poseName] || TEMPLATES.sit_0;
    const rgba = new Uint8ClampedArray(SIZE * SIZE * 4);

    // Optional fluff pass for longhair/Persian cats: thicken tail plume & plush cheeks!
    const grid = template.map((row) => row.split(''));
    if (breed.fluffy) {
      for (let y = 1; y < SIZE - 1; y++) {
        for (let x = 1; x < SIZE - 1; x++) {
          if (template[y][x] === 't' || template[y][x] === 'u') {
            if (grid[y][x - 1] === '.') grid[y][x - 1] = 't';
            if (grid[y - 1][x] === '.') grid[y - 1][x] = 'u';
          }
          // Extra Persian fluffy cheek ruff pixels
          if (breed.persian && template[y][x] === 'h' && (y === 8 || y === 9)) {
            if (x > 1 && template[y][x - 1] === 'o' && grid[y][x - 2] === '.') {
              grid[y][x - 1] = 'h';
              grid[y][x - 2] = 'o';
            }
            if (x < SIZE - 2 && template[y][x + 1] === 'o' && grid[y][x + 2] === '.') {
              grid[y][x + 1] = 'h';
              grid[y][x + 2] = 'o';
            }
          }
        }
      }
      // Add subtle outline around newly fluffed tail pixels
      const copy = grid.map((r) => r.slice());
      for (let y = 1; y < SIZE - 1; y++) {
        for (let x = 1; x < SIZE - 1; x++) {
          if (copy[y][x] === '.') {
            if (
              copy[y][x + 1] === 't' || copy[y][x - 1] === 't' ||
              copy[y + 1][x] === 't' || copy[y - 1][x] === 't' ||
              copy[y][x + 1] === 'u' || copy[y][x - 1] === 'u' ||
              copy[y + 1][x] === 'u' || copy[y - 1][x] === 'u'
            ) {
              if (template[y][x] === '.') {
                grid[y][x] = 'o';
              }
            }
          }
        }
      }
    }

    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const ch = grid[y][x];
        const hex = resolvePixelColor(ch, x, y, breed, { collar });
        if (!hex) continue;
        const [r, g, b, a] = hexToRgba(hex);
        const dx = flipX ? SIZE - 1 - x : x;
        const idx = (y * SIZE + dx) * 4;
        rgba[idx] = r;
        rgba[idx + 1] = g;
        rgba[idx + 2] = b;
        rgba[idx + 3] = a;
      }
    }

    // Special cute touch: Black cat occasionally peeks glowing golden eyes in sleep_1!
    if (breed.personality && breed.personality.glowEyesWhenSleep && poseName === 'sleep_1') {
      // Keep gentle sleeping closed eyes normally; glow is rendered subtly in overlay
    }

    spriteCache.set(cacheKey, rgba);
    return rgba;
  }

  /**
   * Helper to paint a 24x24 RGBA sprite onto a 2D Canvas context at (x, y) with integer pixel scale.
   */
  function drawSpriteToCanvas(ctx, rgba, x, y, scale) {
    const s = Math.max(1, Math.round(scale || 2));
    for (let py = 0; py < SIZE; py++) {
      for (let px = 0; px < SIZE; px++) {
        const idx = (py * SIZE + px) * 4;
        const a = rgba[idx + 3];
        if (a === 0) continue;
        ctx.fillStyle = `rgb(${rgba[idx]},${rgba[idx + 1]},${rgba[idx + 2]})`;
        ctx.fillRect(Math.round(x + px * s), Math.round(y + py * s), s, s);
      }
    }
  }

  /**
   * Renders a breed's avatar onto a data URL (useful in browser settings UI / cursor preview).
   */
  function renderPoseDataURL(breedId, poseName, scale, options) {
    if (typeof document === 'undefined') return '';
    const s = scale || 3;
    const canvas = document.createElement('canvas');
    canvas.width = SIZE * s;
    canvas.height = SIZE * s;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const rgba = renderPoseRGBA(breedId, poseName, options);
    drawSpriteToCanvas(ctx, rgba, 0, 0, s);
    return canvas.toDataURL('image/png');
  }

  return {
    SIZE,
    TEMPLATES,
    POSE_NAMES: Object.keys(TEMPLATES),
    renderPoseRGBA,
    drawSpriteToCanvas,
    renderPoseDataURL
  };
});
