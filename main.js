/* ==========================================================================
   main.js
   Initializes Phaser 3, connects all UI screens and buttons, and updates
   the live analog wind-speed gauges and string tension meters.
   ========================================================================== */

var phaserGame = null;
var activeScene = null;
var selectedControl = null;

var phaserConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: WORLD_WIDTH,
  height: WORLD_HEIGHT,
  backgroundColor: '#140d09',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 980 },
      debug: false
    }
  },
  scene: [TitleScene, LevelSelectScene, GameScene, VictoryScene]
};

phaserGame = new Phaser.Game(phaserConfig);

/* --------------------------------------------------------------------------
   SCREEN & MODAL HELPERS
   -------------------------------------------------------------------------- */
function showScreen(screenId) {
  var screens = ['screen-title', 'screen-levels', 'hud-gameplay', 'screen-victory'];
  for (var i = 0; i < screens.length; i++) {
    var el = document.getElementById(screens[i]);
    if (el) el.classList.toggle('active', screens[i] === screenId);
  }
}

function openModal(modalId) {
  var el = document.getElementById(modalId);
  if (el) el.classList.add('active');
}

function closeModal(modalId) {
  var el = document.getElementById(modalId);
  if (el) el.classList.remove('active');
}

function closeAllModals() {
  closeModal('modal-instructions');
  closeModal('modal-pause');
  closeModal('modal-level-complete');
}

function switchPhaserScene(sceneKey, data) {
  if (!phaserGame) return;
  var running = phaserGame.scene.getScenes(true);
  for (var i = 0; i < running.length; i++) {
    if (running[i].scene.key !== sceneKey) {
      phaserGame.scene.stop(running[i].scene.key);
    }
  }
  phaserGame.scene.start(sceneKey, data || {});
}

function startWorkshopLevel(levelNum) {
  soundFX.startAmbient();
  closeAllModals();
  closeMachinePanel();
  showScreen('hud-gameplay');
  switchPhaserScene('GameScene', { levelNumber: levelNum });
}

function refreshSoundLabels() {
  var text = soundFX.enabled ? 'Sound: ON' : 'Sound: OFF';
  var titleLabel = document.querySelector('#btn-title-sound .sound-label');
  if (titleLabel) titleLabel.textContent = text;
  var hudBtn = document.getElementById('btn-hud-sound');
  if (hudBtn) hudBtn.textContent = text;
  var pauseBtn = document.getElementById('btn-pause-sound');
  if (pauseBtn) pauseBtn.textContent = text;
}

function refreshTitleProgressBadge() {
  var save = loadProgress();
  var totalScore = 0;
  for (var k in save.bestScores) {
    totalScore += Number(save.bestScores[k] || 0);
  }
  var clearedEl = document.getElementById('title-cleared');
  var scoreEl = document.getElementById('title-best-score');
  if (clearedEl) clearedEl.textContent = save.completedLevels.length + ' / 4';
  if (scoreEl) scoreEl.textContent = String(totalScore);
}

/* --------------------------------------------------------------------------
   LEVEL SELECTION CARDS
   -------------------------------------------------------------------------- */
function renderLevelCards() {
  var grid = document.getElementById('level-cards-grid');
  if (!grid) return;
  grid.innerHTML = '';

  var save = loadProgress();
  for (var i = 0; i < WORKSHOP_LEVELS.length; i++) {
    (function (lvl) {
      var unlocked = lvl.number <= save.unlockedLevel;
      var completed = save.completedLevels.indexOf(lvl.number) !== -1;
      var bestScore = save.bestScores[lvl.number];
      var bestTime = save.bestTimes[lvl.number];

      var card = document.createElement('div');
      card.className = 'level-card' + (unlocked ? '' : ' locked');

      var earnedStars = '';
      if (completed && bestTime !== undefined) {
        var sCount = calculateStarRating(lvl.number, bestTime);
        for (var st = 0; st < 3; st++) {
          earnedStars += st < sCount ? '★' : '☆';
        }
      }
      var status = completed
        ? earnedStars + ' Best: ' + (bestScore || 0) + ' pts (' + formatTime(bestTime || 0) + ')'
        : unlocked
          ? 'Unlocked & Ready'
          : 'Locked — Clear Level ' + (lvl.number - 1);

      card.innerHTML =
        '<div>' +
        '  <div class="level-card-top">' +
        '    <span class="lvl-num">LEVEL ' + lvl.number + '</span>' +
        '    <span class="diff-badge ' + lvl.difficultyClass + '">' + lvl.difficulty + '</span>' +
        '  </div>' +
        '  <h3>' + lvl.title + '</h3>' +
        '  <p>' + lvl.description + '</p>' +
        '</div>' +
        '<div>' +
        '  <div class="level-card-meta">' + status + '</div>' +
        '  <button class="brass-btn ' + (unlocked ? 'primary-btn ' : '') + 'small-btn full-width"' +
        (unlocked ? '' : ' disabled') + '>' +
        (unlocked ? (completed ? 'Replay Level' : 'Play Level') : 'Locked') +
        '  </button>' +
        '</div>';

      var btn = card.querySelector('button');
      if (btn && unlocked) {
        btn.addEventListener('click', function () {
          soundFX.ensureContext();
          soundFX.playClick();
          startWorkshopLevel(lvl.number);
        });
      }
      grid.appendChild(card);
    })(WORKSHOP_LEVELS[i]);
  }
}

/* --------------------------------------------------------------------------
   ANALOG WIND GAUGES & STRING TENSION METER
   -------------------------------------------------------------------------- */
function bindGameSceneToHUD(scene) {
  activeScene = scene;
  var cfg = scene.levelConfig;

  document.getElementById('hud-level-num').textContent = 'LVL ' + cfg.number;
  document.getElementById('hud-level-name').textContent = cfg.title;
  document.getElementById('hud-friction-btn').classList.toggle('hidden', !cfg.hasFrictionSwitch);
  document.getElementById('hud-target-badge').textContent =
    cfg.targetWind !== null ? 'Target: ' + cfg.targetWind + ' kt' : 'Target: Exact Angles';
  document.getElementById('string-tension-hud').classList.toggle('hidden', cfg.strings.length === 0);

  buildAnalogGauges(scene);
  updateGameplayHUD(scene);
}

function buildAnalogGauges(scene) {
  var list = document.getElementById('gauges-list');
  list.innerHTML = '';

  for (var i = 0; i < scene.anemometers.length; i++) {
    (function (anem) {
      var card = document.createElement('div');
      card.className = 'analog-card';
      card.dataset.id = anem.id;

      // Calculate target tick angle (-90 deg = left 0, +90 deg = right max)
      var targetRatio = 0.5;
      if (anem.config.targetAngle !== undefined) {
        targetRatio = anem.config.targetAngle / 360;
      } else {
        targetRatio = Math.min(1, Math.max(0, anem.config.targetWind / 90));
      }
      var targetDeg = -90 + targetRatio * 180;
      var tRad = ((targetDeg - 90) * Math.PI) / 180;
      var tx = 50 + Math.cos(tRad) * 34;
      var ty = 50 + Math.sin(tRad) * 34;

      card.innerHTML =
        '<svg class="analog-svg" viewBox="0 0 100 66">' +
        '  <path d="M 14 50 A 36 36 0 0 1 86 50" fill="none" stroke="#4a2e1a" stroke-width="7" stroke-linecap="round" />' +
        '  <path d="M 14 50 A 36 36 0 0 1 86 50" fill="none" stroke="#c88d3b" stroke-width="2" />' +
        '  <circle cx="' + tx.toFixed(1) + '" cy="' + ty.toFixed(1) + '" r="4.5" fill="#38d996" stroke="#ffffff" stroke-width="1" />' +
        '  <line id="needle-' + anem.id + '" x1="50" y1="50" x2="50" y2="18" stroke="#ffb84d" stroke-width="3" stroke-linecap="round" transform="rotate(-90 50 50)" />' +
        '  <circle cx="50" cy="50" r="4.5" fill="#f2c97d" />' +
        '</svg>' +
        '<div class="analog-label">' + anem.label + '</div>' +
        '<div class="analog-readout" id="g-read-' + anem.id + '">0 kt</div>';

      card.addEventListener('click', function () {
        soundFX.playClick();
        openMachinePanel('anemometer', anem);
      });
      list.appendChild(card);
    })(scene.anemometers[i]);
  }

  // String Tension Meters (Level 4)
  var strList = document.getElementById('string-bars-list');
  strList.innerHTML = '';
  for (var j = 0; j < scene.strings.length; j++) {
    (function (strObj) {
      var row = document.createElement('div');
      row.className = 'string-row';
      row.id = 's-row-' + strObj.id;

      var minPct = ((strObj.config.targetMin - 10) / 90) * 100;
      var widthPct = ((strObj.config.targetMax - strObj.config.targetMin) / 90) * 100;

      row.innerHTML =
        '<div class="string-row-head">' +
        '  <span>' + strObj.label + '</span>' +
        '  <span id="s-read-' + strObj.id + '">' + strObj.tension + ' N</span>' +
        '</div>' +
        '<div class="string-meter-track">' +
        '  <div class="string-target-zone" style="left:' + minPct.toFixed(1) + '%; width:' + widthPct.toFixed(1) + '%;"></div>' +
        '  <div class="string-meter-fill" id="s-fill-' + strObj.id + '" style="width:20%;"></div>' +
        '</div>';

      row.addEventListener('click', function () {
        soundFX.playClick();
        openMachinePanel('string', strObj);
      });
      strList.appendChild(row);
    })(scene.strings[j]);
  }
}

function updateGameplayHUD(scene) {
  if (!scene || !scene.levelConfig) return;

  document.getElementById('hud-score').textContent = String(scene.score);
  document.getElementById('hud-timer').textContent = formatTime(scene.elapsedSec);

  var doorEl = document.getElementById('hud-door-status');
  var unlocked = scene.door && scene.door.unlocked;
  doorEl.textContent = unlocked ? 'OPEN' : 'LOCKED';
  doorEl.className = 'stat-value ' + (unlocked ? 'unlocked' : 'locked');

  if (scene.levelConfig.hasFrictionSwitch) {
    var fBtn = document.getElementById('hud-friction-btn');
    var fTxt = document.getElementById('hud-friction-text');
    var isZero = scene.frictionMode === 'ZERO';
    fBtn.classList.toggle('zero-mode', isZero);
    fTxt.textContent = isZero ? 'ZERO FRICTION' : 'HIGH FRICTION';
  }

  for (var i = 0; i < scene.anemometers.length; i++) {
    var anem = scene.anemometers[i];
    var card = document.querySelector('.analog-card[data-id="' + anem.id + '"]');
    var readEl = document.getElementById('g-read-' + anem.id);
    var needleEl = document.getElementById('needle-' + anem.id);
    if (!card || !readEl || !needleEl) continue;

    card.classList.toggle('matched', anem.matched);
    card.classList.toggle('selected', Boolean(selectedControl && selectedControl.entity === anem));

    var nearTarget =
      anem.config.targetAngle !== undefined
        ? angleDistance(anem.angle, anem.config.targetAngle) <= 22
        : Math.abs(anem.windSpeed - anem.config.targetWind) <= 8;
    card.classList.toggle('near-target', nearTarget && !anem.matched);

    var ang = Math.round(anem.angle) % 360;
    var ratio =
      anem.config.targetAngle !== undefined ? ang / 360 : Math.min(1, Math.max(0, anem.windSpeed / 90));
    var needleDeg = -90 + ratio * 180;
    needleEl.setAttribute('transform', 'rotate(' + needleDeg.toFixed(1) + ' 50 50)');
    needleEl.setAttribute('stroke', anem.matched ? '#38d996' : '#ffb84d');

    var brakeText = anem.config.requiresBrake ? (anem.braked ? ' [LOCK]' : ' [Brake]') : '';
    readEl.textContent =
      anem.config.targetAngle !== undefined
        ? ang + '° / ' + anem.config.targetAngle + '°' + brakeText
        : anem.windSpeed + ' kt (' + ang + '°)' + brakeText;
  }

  if (scene.strings.length > 0) {
    var tunedCount = 0;
    for (var j = 0; j < scene.strings.length; j++) {
      var str = scene.strings[j];
      if (str.tuned) tunedCount++;
      var sRow = document.getElementById('s-row-' + str.id);
      var sRead = document.getElementById('s-read-' + str.id);
      var sFill = document.getElementById('s-fill-' + str.id);
      if (sRow) sRow.classList.toggle('tuned', str.tuned);
      if (sRead) sRead.textContent = str.tension + ' N (' + str.config.targetMin + '-' + str.config.targetMax + ' N)';
      if (sFill) sFill.style.width = (((str.tension - 10) / 90) * 100).toFixed(1) + '%';
    }
    document.getElementById('hud-string-status').textContent = tunedCount + ' / ' + scene.strings.length + ' Tuned';
  }

  if (selectedControl) {
    updateMachinePanelReadout();
  }
}

/* --------------------------------------------------------------------------
   MACHINE CALIBRATION DRAWER
   -------------------------------------------------------------------------- */
function openMachinePanel(type, entity) {
  if (activeScene) {
    for (var i = 0; i < activeScene.anemometers.length; i++) {
      activeScene.anemometers[i].dialRing.setStrokeStyle(2.5, 0xf2c97d);
    }
    for (var j = 0; j < activeScene.strings.length; j++) {
      activeScene.strings[j].peg.setStrokeStyle(1.5, 0x5c3712);
    }
  }

  selectedControl = { type: type, entity: entity };
  document.getElementById('machine-controls').classList.remove('hidden');
  document.getElementById('mc-rotor-section').classList.toggle('hidden', type !== 'anemometer');
  document.getElementById('mc-friction-section').classList.toggle('hidden', type !== 'friction');
  document.getElementById('mc-string-section').classList.toggle('hidden', type !== 'string');

  if (type === 'anemometer') {
    entity.dialRing.setStrokeStyle(3.5, 0x66d9ef);
    document.getElementById('mc-title').textContent = entity.label;
    document.getElementById('mc-lock-row').classList.toggle('hidden', !entity.config.requiresBrake);
  } else if (type === 'friction') {
    document.getElementById('mc-title').textContent = 'FRICTION MODE SWITCH';
  } else if (type === 'string') {
    entity.peg.setStrokeStyle(2.5, 0x66d9ef);
    document.getElementById('mc-title').textContent = entity.label;
  }
  updateMachinePanelReadout();
}

function updateMachinePanelReadout() {
  if (!selectedControl || !activeScene) return;
  var type = selectedControl.type;
  var entity = selectedControl.entity;

  if (type === 'anemometer') {
    var ang = Math.round(entity.angle) % 360;
    document.getElementById('mc-angle-val').textContent = ang + '°';
    document.getElementById('mc-wind-val').textContent = entity.windSpeed + ' kt';
    document.getElementById('mc-target-val').textContent =
      entity.config.targetAngle !== undefined ? entity.config.targetAngle + '°' : entity.config.targetWind + ' kt';

    var slider = document.getElementById('mc-angle-slider');
    if (slider && document.activeElement !== slider) slider.value = ang;
    var brakeBtn = document.getElementById('mc-brake-btn');
    if (brakeBtn) brakeBtn.textContent = entity.braked ? 'Release Brake Pin' : 'Engage Brake Pin';
  } else if (type === 'friction') {
    var fBtn = document.getElementById('mc-toggle-friction');
    if (fBtn) {
      fBtn.textContent =
        activeScene.frictionMode === 'HIGH' ? 'Switch to ZERO FRICTION' : 'Switch to HIGH FRICTION';
    }
  } else if (type === 'string') {
    document.getElementById('mc-tension-val').textContent = entity.tension + ' N';
    document.getElementById('mc-pitch-val').textContent = entity.getPitchHz() + ' Hz';
    document.getElementById('mc-tension-target').textContent =
      entity.config.targetMin + '-' + entity.config.targetMax + ' N';
    var tSlider = document.getElementById('mc-tension-slider');
    if (tSlider && document.activeElement !== tSlider) tSlider.value = entity.tension;
  }
}

function closeMachinePanel() {
  selectedControl = null;
  if (activeScene) {
    for (var i = 0; i < activeScene.anemometers.length; i++) {
      activeScene.anemometers[i].dialRing.setStrokeStyle(2.5, 0xf2c97d);
    }
    for (var j = 0; j < activeScene.strings.length; j++) {
      activeScene.strings[j].peg.setStrokeStyle(1.5, 0x5c3712);
    }
  }
  var panel = document.getElementById('machine-controls');
  if (panel) panel.classList.add('hidden');
}

function showLevelCompleteModal(levelNum, score, timeSec) {
  closeMachinePanel();
  var stars = calculateStarRating(levelNum, timeSec);
  var starText = '';
  for (var s = 0; s < 3; s++) {
    starText += s < stars ? '★' : '☆';
  }
  document.getElementById('lc-title').textContent = 'Level ' + levelNum + ' Completed!';
  document.getElementById('lc-stars').textContent = starText;
  document.getElementById('lc-time').textContent = formatTime(timeSec);
  document.getElementById('lc-score').textContent = String(score);
  document.getElementById('btn-lc-next').textContent =
    levelNum < 4 ? 'Next: Level ' + (levelNum + 1) : 'View Final Victory';
  openModal('modal-level-complete');
}

function showVictoryScreen() {
  closeAllModals();
  closeMachinePanel();
  activeScene = null;
  showScreen('screen-victory');

  var save = loadProgress();
  var totalScore = 0;
  var totalTime = 0;
  for (var k in save.bestScores) totalScore += Number(save.bestScores[k] || 0);
  for (var t in save.bestTimes) totalTime += Number(save.bestTimes[t] || 0);

  document.getElementById('vic-levels').textContent = save.completedLevels.length + ' / 4';
  document.getElementById('vic-score').textContent = String(totalScore);
  document.getElementById('vic-time').textContent = formatTime(totalTime);
  var starsEl = document.getElementById('vic-stars');
  if (starsEl) starsEl.textContent = getTotalStars() + ' / 12';
  switchPhaserScene('VictoryScene');
  soundFX.playVictory();
}

/* --------------------------------------------------------------------------
   WIRE ALL BUTTONS & CONTROLS ON LOAD
   -------------------------------------------------------------------------- */
function onButtonClick(id, handler) {
  var el = document.getElementById(id);
  if (!el) return;
  el.addEventListener('click', function () {
    soundFX.ensureContext();
    soundFX.playClick();
    handler();
  });
}

onButtonClick('btn-play', function () {
  var save = loadProgress();
  startWorkshopLevel(save.unlockedLevel || 1);
});

onButtonClick('btn-level-select', function () {
  soundFX.startAmbient();
  showScreen('screen-levels');
  renderLevelCards();
  switchPhaserScene('LevelSelectScene');
});

onButtonClick('btn-instructions', function () { openModal('modal-instructions'); });
onButtonClick('btn-close-instructions', function () { closeModal('modal-instructions'); });

onButtonClick('btn-title-sound', function () { soundFX.toggleMute(); // Global keyboard shortcuts: R to restart level, M to mute/unmute sound
document.addEventListener('keydown', function (e) {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (e.key === 'r' || e.key === 'R') {
    if (activeScene && !activeScene.levelFinished && !activeScene.isPaused) {
      soundFX.ensureContext();
      soundFX.playClick();
      activeScene.restartLevel();
    }
  } else if (e.key === 'm' || e.key === 'M') {
    soundFX.toggleMute();
    refreshSoundLabels();
  }
});

refreshSoundLabels();
refreshTitleProgressBadge(); });
onButtonClick('btn-hud-sound', function () { soundFX.toggleMute(); refreshSoundLabels();
refreshTitleProgressBadge(); });
onButtonClick('btn-pause-sound', function () { soundFX.toggleMute(); refreshSoundLabels();
refreshTitleProgressBadge(); });

onButtonClick('btn-levels-back', function () {
  showScreen('screen-title');
  refreshTitleProgressBadge();
  switchPhaserScene('TitleScene');
});

onButtonClick('btn-reset-progress', function () {
  if (window.confirm('Reset all saved level progress, best scores, and times?')) {
    resetAllProgress();
    refreshTitleProgressBadge();
    renderLevelCards();
  }
});

onButtonClick('hud-friction-btn', function () {
  if (activeScene) activeScene.toggleFrictionMode();
});

onButtonClick('btn-hud-pause', function () {
  if (activeScene) activeScene.setPaused(true);
});

onButtonClick('btn-hud-restart', function () {
  if (activeScene) activeScene.restartLevel();
});

onButtonClick('btn-pause-resume', function () {
  if (activeScene) activeScene.setPaused(false);
});

onButtonClick('btn-pause-restart', function () {
  closeModal('modal-pause');
  if (activeScene) activeScene.restartLevel();
});

onButtonClick('btn-pause-levels', function () {
  closeModal('modal-pause');
  activeScene = null;
  showScreen('screen-levels');
  renderLevelCards();
  switchPhaserScene('LevelSelectScene');
});

onButtonClick('btn-pause-title', function () {
  closeModal('modal-pause');
  activeScene = null;
  showScreen('screen-title');
  switchPhaserScene('TitleScene');
});

onButtonClick('btn-lc-next', function () {
  closeModal('modal-level-complete');
  var num = activeScene ? activeScene.levelNumber : 1;
  if (num < 4) startWorkshopLevel(num + 1);
  else showVictoryScreen();
});

onButtonClick('btn-lc-replay', function () {
  closeModal('modal-level-complete');
  if (activeScene) activeScene.restartLevel();
});

onButtonClick('btn-lc-levels', function () {
  closeModal('modal-level-complete');
  activeScene = null;
  showScreen('screen-levels');
  renderLevelCards();
  switchPhaserScene('LevelSelectScene');
});

onButtonClick('btn-vic-replay', function () { startWorkshopLevel(1); });
onButtonClick('btn-vic-levels', function () {
  showScreen('screen-levels');
  renderLevelCards();
  switchPhaserScene('LevelSelectScene');
});
onButtonClick('btn-vic-title', function () {
  showScreen('screen-title');
  refreshTitleProgressBadge();
  switchPhaserScene('TitleScene');
});

onButtonClick('mc-close', closeMachinePanel);

var angleSlider = document.getElementById('mc-angle-slider');
if (angleSlider) {
  angleSlider.addEventListener('input', function (e) {
    if (selectedControl && selectedControl.type === 'anemometer' && activeScene) {
      activeScene.adjustAnemometer(selectedControl.entity, Number(e.target.value), false);
      updateMachinePanelReadout();
    }
  });
  angleSlider.addEventListener('change', function () { angleSlider.blur(); });
  angleSlider.addEventListener('pointerup', function () { angleSlider.blur(); });
}

var nudgeButtons = document.querySelectorAll('.nudge-btn');
for (var nb = 0; nb < nudgeButtons.length; nb++) {
  (function (btn) {
    btn.addEventListener('click', function () {
      soundFX.ensureContext();
      if (selectedControl && selectedControl.type === 'anemometer' && activeScene) {
        activeScene.nudgeAnemometer(selectedControl.entity, Number(btn.dataset.delta));
        updateMachinePanelReadout();
      }
    });
  })(nudgeButtons[nb]);
}

onButtonClick('mc-brake-btn', function () {
  if (selectedControl && selectedControl.type === 'anemometer' && activeScene) {
    var result = activeScene.toggleBrake(selectedControl.entity);
    var note = document.getElementById('mc-friction-note');
    if (note && result && result.msg) note.textContent = result.msg;
    updateMachinePanelReadout();
  }
});

onButtonClick('mc-toggle-friction', function () {
  if (activeScene) {
    activeScene.toggleFrictionMode();
    updateMachinePanelReadout();
  }
});

var tensionSlider = document.getElementById('mc-tension-slider');
if (tensionSlider) {
  tensionSlider.addEventListener('input', function (e) {
    if (selectedControl && selectedControl.type === 'string' && activeScene) {
      activeScene.setStringTension(selectedControl.entity, Number(e.target.value));
      updateMachinePanelReadout();
    }
  });
  tensionSlider.addEventListener('change', function () { tensionSlider.blur(); });
  tensionSlider.addEventListener('pointerup', function () { tensionSlider.blur(); });
}

var tensionBtns = document.querySelectorAll('.tension-btn');
for (var tb = 0; tb < tensionBtns.length; tb++) {
  (function (btn) {
    btn.addEventListener('click', function () {
      soundFX.ensureContext();
      if (selectedControl && selectedControl.type === 'string' && activeScene) {
        activeScene.setStringTension(
          selectedControl.entity,
          selectedControl.entity.tension + Number(btn.dataset.delta)
        );
        updateMachinePanelReadout();
      }
    });
  })(tensionBtns[tb]);
}

onButtonClick('mc-pluck-btn', function () {
  if (selectedControl && selectedControl.type === 'string' && activeScene) {
    selectedControl.entity.vibrateAmp = 6;
    soundFX.playStringPluck(selectedControl.entity.getPitchHz());
  }
});

// On-screen touch buttons
function bindTouchHold(btnId, keyName) {
  var btn = document.getElementById(btnId);
  if (!btn) return;
  btn.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    soundFX.ensureContext();
    if (activeScene && activeScene.virtualInput) activeScene.virtualInput[keyName] = true;
  });
  var release = function () {
    if (activeScene && activeScene.virtualInput) activeScene.virtualInput[keyName] = false;
  };
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointerleave', release);
  btn.addEventListener('pointercancel', release);
}
bindTouchHold('touch-left', 'left');
bindTouchHold('touch-right', 'right');

var touchJump = document.getElementById('touch-jump');
if (touchJump) {
  touchJump.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    soundFX.ensureContext();
    if (activeScene && activeScene.virtualInput) activeScene.virtualInput.jumpJustPressed = true;
  });
}

var touchInteract = document.getElementById('touch-interact');
if (touchInteract) {
  touchInteract.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    soundFX.ensureContext();
    if (activeScene && activeScene.virtualInput) activeScene.virtualInput.interactJustPressed = true;
  });
}

refreshSoundLabels();
refreshTitleProgressBadge();


// End of Luthier Anemometer UI controller
