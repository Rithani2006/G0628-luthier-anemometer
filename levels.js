/* ==========================================================================
   levels.js
   Contains all 4 workshop level layouts, puzzle math, and level progression.
   Written with simple JavaScript functions and objects for beginners.
   ========================================================================== */

var WORLD_WIDTH = 1280;
var WORLD_HEIGHT = 720;
var SAVE_KEY = 'luthier_anemometer_progress_v1';

/**
 * Converts a rotor angle (0 to 359 degrees) into a wind-speed reading (knots).
 * Uses a smooth cosine formula so every anemometer always has solvable angles.
 */
function calculateWindSpeed(angleDeg, machineConfig) {
  var cleanAngle = ((angleDeg % 360) + 360) % 360;
  var radians = ((cleanAngle - machineConfig.optimalAngle) * Math.PI) / 180;
  var ratio = (1 + Math.cos(radians)) / 2; // Ranges from 0.0 to 1.0
  var speed = machineConfig.minWind + (machineConfig.maxWind - machineConfig.minWind) * ratio;
  return Math.round(speed);
}

/**
 * Finds the shortest distance in degrees between two angles on a circle.
 */
function angleDistance(angleA, angleB) {
  var diff = Math.abs((((angleA - angleB) % 360) + 540) % 360 - 180);
  return diff;
}

/**
 * Formats seconds into MM:SS text (for timer and completion screens).
 */
function formatTime(totalSeconds) {
  var sec = Math.max(0, Math.floor(totalSeconds));
  var minutes = String(Math.floor(sec / 60)).padStart(2, '0');
  var seconds = String(sec % 60).padStart(2, '0');
  return minutes + ':' + seconds;
}

/**
 * Awards 1 to 3 brass stars based on completion time for each level.
 */
function calculateStarRating(levelNum, timeSec) {
  var thresholds = {
    1: { three: 35, two: 75 },
    2: { three: 70, two: 130 },
    3: { three: 95, two: 170 },
    4: { three: 130, two: 240 }
  };
  var target = thresholds[levelNum] || { three: 60, two: 120 };
  if (timeSec <= target.three) return 3;
  if (timeSec <= target.two) return 2;
  return 1;
}

/* ==========================================================================
   PLAYER PROGRESS STORAGE (LEVEL 1 -> 2 -> 3 -> 4)
   ========================================================================== */

function loadProgress() {
  var fallback = {
    unlockedLevel: 1,
    completedLevels: [],
    bestScores: {},
    bestTimes: {}
  };
  try {
    var savedText = localStorage.getItem(SAVE_KEY);
    if (!savedText) return fallback;
    var parsed = JSON.parse(savedText);
    return {
      unlockedLevel: Math.max(1, Math.min(4, Number(parsed.unlockedLevel) || 1)),
      completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
      bestScores: parsed.bestScores || {},
      bestTimes: parsed.bestTimes || {}
    };
  } catch (err) {
    return fallback;
  }
}

function saveProgress(progressData) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(progressData));
  } catch (err) {
    // Ignore storage errors in private/restricted browser modes
  }
}

function recordLevelCompletion(levelNum, score, timeSec) {
  var data = loadProgress();
  if (data.completedLevels.indexOf(levelNum) === -1) {
    data.completedLevels.push(levelNum);
  }
  if (levelNum >= data.unlockedLevel && levelNum < 4) {
    data.unlockedLevel = levelNum + 1;
  }
  if (!data.bestScores[levelNum] || score > data.bestScores[levelNum]) {
    data.bestScores[levelNum] = score;
  }
  if (data.bestTimes[levelNum] === undefined || timeSec < data.bestTimes[levelNum]) {
    data.bestTimes[levelNum] = timeSec;
  }
  saveProgress(data);
  return data;
}

function resetAllProgress() {
  var fresh = {
    unlockedLevel: 1,
    completedLevels: [],
    bestScores: {},
    bestTimes: {}
  };
  saveProgress(fresh);
  return fresh;
}

/* ==========================================================================
   FOUR WORKSHOP LEVELS
   ========================================================================== */

var WORKSHOP_LEVELS = [
  {
    number: 1,
    title: 'The First Wind Machine',
    difficulty: 'Easy',
    difficultyClass: 'diff-easy',
    description: 'Calibrate your first Soundboard-Fret Anemometer to 55 kt to open the door.',
    hint: 'Move with Left/Right (or A/D), jump with Space, press E or click the machine to match 55 kt!',
    playerSpawn: { x: 140, y: 540 },
    door: { x: 1140, y: 540 },
    targetWind: 55,
    hasFrictionSwitch: false,
    initialFriction: 'HIGH',
    platforms: [
      { x: 640, y: 650, w: 1280, h: 140, type: 'floor' },
      { x: 580, y: 515, w: 280, h: 24, type: 'bench' },
      { x: 930, y: 430, w: 210, h: 22, type: 'shelf' }
    ],
    anemometers: [
      {
        id: 'A1',
        label: 'Bench Wind Machine',
        x: 580,
        y: 445,
        initialAngle: 210,
        optimalAngle: 90,
        minWind: 10,
        maxWind: 70,
        targetWind: 55,
        tolerance: 3,
        requiresBrake: false
      }
    ],
    strings: [],
    gears: [
      { x: 220, y: 200, radius: 75, speed: 0.3 },
      { x: 335, y: 245, radius: 48, speed: -0.47 },
      { x: 960, y: 180, radius: 68, speed: 0.25 }
    ]
  },

  {
    number: 2,
    title: 'The Tower of Equal Winds',
    difficulty: 'Medium',
    difficultyClass: 'diff-medium',
    description: 'Climb the wooden workshop tiers and match all three anemometers to 50 kt.',
    hint: 'Jump onto the tiered benches with Space! Tune all 3 Anemometers until every analog dial reads 50 kt.',
    playerSpawn: { x: 120, y: 540 },
    door: { x: 1150, y: 540 },
    targetWind: 50,
    hasFrictionSwitch: false,
    initialFriction: 'HIGH',
    platforms: [
      { x: 640, y: 650, w: 1280, h: 140, type: 'floor' },
      { x: 320, y: 485, w: 240, h: 22, type: 'bench' },
      { x: 640, y: 375, w: 260, h: 22, type: 'bench' },
      { x: 960, y: 270, w: 250, h: 22, type: 'bench' },
      { x: 980, y: 485, w: 180, h: 20, type: 'shelf' }
    ],
    anemometers: [
      {
        id: 'A1',
        label: 'Lower Bench #1',
        x: 320,
        y: 415,
        initialAngle: 240,
        optimalAngle: 60,
        minWind: 10,
        maxWind: 90,
        targetWind: 50,
        tolerance: 3,
        requiresBrake: false
      },
      {
        id: 'A2',
        label: 'Middle Tier #2',
        x: 640,
        y: 305,
        initialAngle: 300,
        optimalAngle: 120,
        minWind: 20,
        maxWind: 80,
        targetWind: 50,
        tolerance: 3,
        requiresBrake: false
      },
      {
        id: 'A3',
        label: 'Upper Spire #3',
        x: 960,
        y: 200,
        initialAngle: 20,
        optimalAngle: 200,
        minWind: 10,
        maxWind: 70,
        targetWind: 50,
        tolerance: 3,
        requiresBrake: false
      }
    ],
    strings: [],
    gears: [
      { x: 170, y: 170, radius: 64, speed: 0.35 },
      { x: 520, y: 150, radius: 80, speed: -0.25 },
      { x: 1120, y: 160, radius: 55, speed: 0.45 }
    ]
  },

  {
    number: 3,
    title: 'The Friction Chamber',
    difficulty: 'Hard',
    difficultyClass: 'diff-hard',
    description: 'Switch between HIGH FRICTION and ZERO FRICTION modes to stop rotors at target angles.',
    hint: 'Use ZERO FRICTION to spin rotors near target angles, then HIGH FRICTION to slow & Engage Brake Pin!',
    playerSpawn: { x: 120, y: 540 },
    door: { x: 1150, y: 540 },
    targetWind: null,
    hasFrictionSwitch: true,
    initialFriction: 'HIGH',
    frictionSwitchPos: { x: 240, y: 550 },
    platforms: [
      { x: 640, y: 650, w: 1280, h: 140, type: 'floor' },
      { x: 470, y: 475, w: 220, h: 22, type: 'bench' },
      { x: 760, y: 365, w: 220, h: 22, type: 'bench' },
      { x: 960, y: 485, w: 200, h: 22, type: 'shelf' }
    ],
    anemometers: [
      {
        id: 'A1',
        label: 'Chamber Rotor I',
        x: 470,
        y: 405,
        initialAngle: 225,
        optimalAngle: 90,
        minWind: 15,
        maxWind: 85,
        targetAngle: 90,
        angleTolerance: 10,
        autoSpin: true,
        requiresBrake: true
      },
      {
        id: 'A2',
        label: 'Chamber Rotor II',
        x: 760,
        y: 295,
        initialAngle: 35,
        optimalAngle: 180,
        minWind: 15,
        maxWind: 85,
        targetAngle: 180,
        angleTolerance: 10,
        autoSpin: true,
        requiresBrake: true
      },
      {
        id: 'A3',
        label: 'Chamber Rotor III',
        x: 960,
        y: 415,
        initialAngle: 120,
        optimalAngle: 270,
        minWind: 15,
        maxWind: 85,
        targetAngle: 270,
        angleTolerance: 10,
        autoSpin: true,
        requiresBrake: true
      }
    ],
    strings: [],
    gears: [
      { x: 350, y: 200, radius: 85, speed: 0.5 },
      { x: 490, y: 200, radius: 55, speed: -0.77 },
      { x: 890, y: 170, radius: 74, speed: 0.4 }
    ]
  },

  {
    number: 4,
    title: 'The Final Symphony',
    difficulty: 'Very Hard',
    difficultyClass: 'diff-very-hard',
    description: 'Equalize 3 anemometers to 60 kt, master friction braking, and tune all 3 musical strings!',
    hint: 'Brake all 3 Anemometers at 60 kt (use Friction Mode) AND tune all 3 Harp Strings into green range!',
    playerSpawn: { x: 100, y: 540 },
    door: { x: 1175, y: 540 },
    targetWind: 60,
    hasFrictionSwitch: true,
    initialFriction: 'ZERO',
    frictionSwitchPos: { x: 215, y: 550 },
    platforms: [
      { x: 640, y: 650, w: 1280, h: 140, type: 'floor' },
      { x: 400, y: 480, w: 200, h: 22, type: 'bench' },
      { x: 640, y: 355, w: 210, h: 22, type: 'bench' },
      { x: 400, y: 245, w: 190, h: 22, type: 'shelf' },
      { x: 920, y: 465, w: 280, h: 24, type: 'bench' }
    ],
    anemometers: [
      {
        id: 'A1',
        label: 'Wind Rotor Alpha',
        x: 400,
        y: 410,
        initialAngle: 250,
        optimalAngle: 60,
        minWind: 20,
        maxWind: 80,
        targetWind: 60,
        tolerance: 3,
        autoSpin: true,
        requiresBrake: true
      },
      {
        id: 'A2',
        label: 'Wind Rotor Beta',
        x: 640,
        y: 285,
        initialAngle: 10,
        optimalAngle: 150,
        minWind: 20,
        maxWind: 80,
        targetWind: 60,
        tolerance: 3,
        autoSpin: true,
        requiresBrake: true
      },
      {
        id: 'A3',
        label: 'Wind Rotor Gamma',
        x: 400,
        y: 175,
        initialAngle: 125,
        optimalAngle: 300,
        minWind: 10,
        maxWind: 70,
        targetWind: 60,
        tolerance: 3,
        autoSpin: true,
        requiresBrake: true
      }
    ],
    strings: [
      {
        id: 'S1',
        label: 'Bass String (C3)',
        x: 845,
        y: 385,
        initialTension: 22,
        targetMin: 42,
        targetMax: 52,
        basePitch: 130.81
      },
      {
        id: 'S2',
        label: 'Tenor String (G3)',
        x: 920,
        y: 385,
        initialTension: 92,
        targetMin: 60,
        targetMax: 70,
        basePitch: 196.0
      },
      {
        id: 'S3',
        label: 'Treble String (C4)',
        x: 995,
        y: 385,
        initialTension: 28,
        targetMin: 78,
        targetMax: 88,
        basePitch: 261.63
      }
    ],
    gears: [
      { x: 180, y: 160, radius: 66, speed: 0.45 },
      { x: 640, y: 135, radius: 75, speed: -0.35 },
      { x: 1090, y: 170, radius: 80, speed: 0.3 }
    ]
  }
];


/**
 * Calculates total earned stars across all completed levels (max 12).
 */
function getTotalStars() {
  var data = loadProgress();
  var total = 0;
  for (var i = 0; i < data.completedLevels.length; i++) {
    var lvl = data.completedLevels[i];
    if (data.bestTimes[lvl] !== undefined) {
      total += calculateStarRating(lvl, data.bestTimes[lvl]);
    }
  }
  return total;
}

/**
 * Returns overall game completion percentage (0 to 100).
 */
function getCompletionPercent() {
  var data = loadProgress();
  return Math.round((data.completedLevels.length / WORKSHOP_LEVELS.length) * 100);
}

/**
 * Returns the saved best score for a specific level number.
 */
function getBestLevelScore(levelNum) {
  var data = loadProgress();
  return Number(data.bestScores[levelNum] || 0);
}

/**
 * Returns the saved best time (in seconds) for a level, or null if unfinished.
 */
function getBestLevelTime(levelNum) {
  var data = loadProgress();
  return data.bestTimes[levelNum] !== undefined ? data.bestTimes[levelNum] : null;
}

/**
 * Returns true if the given level number is currently unlocked.
 */
function isLevelUnlocked(levelNum) {
  var data = loadProgress();
  return levelNum >= 1 && levelNum <= data.unlockedLevel;
}

/**
 * Returns true if the player has completed the given level number.
 */
function isLevelCompleted(levelNum) {
  var data = loadProgress();
  return data.completedLevels.indexOf(levelNum) !== -1;
}

/**
 * Finds and returns the level configuration object for a given level number.
 */
function getLevelByNumber(levelNum) {
  for (var i = 0; i < WORKSHOP_LEVELS.length; i++) {
    if (WORKSHOP_LEVELS[i].number === levelNum) return WORKSHOP_LEVELS[i];
  }
  return WORKSHOP_LEVELS[0];
}

/**
 * Sums the player's best saved scores across all completed levels.
 */
function getTotalBestScore() {
  var data = loadProgress();
  var total = 0;
  for (var key in data.bestScores) {
    total += Number(data.bestScores[key] || 0);
  }
  return total;
}

/**
 * Sums the player's best saved completion times across all completed levels.
 */
function getTotalBestTime() {
  var data = loadProgress();
  var total = 0;
  for (var key in data.bestTimes) {
    total += Number(data.bestTimes[key] || 0);
  }
  return total;
}

/**
 * Returns how many levels remain uncompleted out of the 4 workshop chambers.
 */
function getRemainingLevelsCount() {
  var data = loadProgress();
  return Math.max(0, WORKSHOP_LEVELS.length - data.completedLevels.length);
}

/**
 * Returns the readable difficulty label for a specific level.
 */
function getLevelDifficultyLabel(levelNum) {
  return getLevelByNumber(levelNum).difficulty;
}

/**
 * Returns true when all 4 workshop levels have been cleared.
 */
function isAllLevelsComplete() {
  return getRemainingLevelsCount() === 0;
}

/**
 * Returns the next level number, or null if already on the final level.
 */
function getNextLevelNumber(currentLevel) {
  return currentLevel < WORKSHOP_LEVELS.length ? currentLevel + 1 : null;
}

// End of Luthier Anemometer level data & helpers
