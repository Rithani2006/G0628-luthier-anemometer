/* ==========================================================================
   game.js
   Core Phaser 3 scenes, procedural workshop art, player movement,
   machine mechanics, reactive particles, and Web Audio sound effects.
   ========================================================================== */

/* --------------------------------------------------------------------------
   1. SOUND MANAGER (Web Audio API — works offline with zero audio files)
   -------------------------------------------------------------------------- */
var soundFX = {
  enabled: true,
  ctx: null,
  masterGain: null,
  ambientTimer: null,
  ambientStep: 0,

  ensureContext: function () {
    if (!this.enabled) return null;
    if (!this.ctx) {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.4;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(function () {});
    }
    return this.ctx;
  },

  toggleMute: function () {
    this.enabled = !this.enabled;
    if (!this.enabled) {
      this.stopAmbient();
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      }
    } else {
      var ctx = this.ensureContext();
      if (ctx && this.masterGain) {
        this.masterGain.gain.setTargetAtTime(0.4, ctx.currentTime, 0.08);
      }
      this.startAmbient();
    }
    return this.enabled;
  },

  startAmbient: function () {
    if (!this.enabled || this.ambientTimer) return;
    var self = this;
    var notes = [220, 261.63, 329.63, 293.66, 220, 246.94, 329.63, 392.0];
    this.ambientTimer = window.setInterval(function () {
      if (!self.enabled || !self.ctx || self.ctx.state !== 'running') return;
      var now = self.ctx.currentTime;
      self._playTick(now, self.ambientStep % 2 === 0 ? 900 : 720, 0.024);
      if (self.ambientStep % 2 === 0) {
        var freq = notes[(self.ambientStep / 2) % notes.length];
        self._playTone(freq * 0.5, 0.75, 'triangle', 0.032, now);
      }
      self.ambientStep = (self.ambientStep + 1) % 16;
    }, 520);
  },

  setVolume: function (level) {
    var clamped = Math.max(0, Math.min(1, Number(level)));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.enabled ? clamped : 0, this.ctx.currentTime, 0.05);
    }
    return clamped;
  },

  stopAmbient: function () {
    if (this.ambientTimer) {
      clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
  },

  _playTick: function (startTime, freq, vol) {
    if (!this.ctx || !this.masterGain) return;
    var osc = this.ctx.createOscillator();
    var gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, startTime);
    osc.frequency.exponentialRampToValueAtTime(180, startTime + 0.03);
    gain.gain.setValueAtTime(vol, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.035);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + 0.04);
  },

  _playTone: function (freq, duration, type, volume, when) {
    var ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    var start = when !== undefined ? when : ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  },

  playClick: function () {
    var ctx = this.ensureContext();
    if (!ctx) return;
    this._playTone(580, 0.06, 'triangle', 0.12);
    this._playTone(960, 0.04, 'sine', 0.07, ctx.currentTime + 0.01);
  },

  playGear: function () {
    var ctx = this.ensureContext();
    if (!ctx) return;
    this._playTick(ctx.currentTime, 420, 0.09);
    this._playTone(165, 0.08, 'sawtooth', 0.05);
  },

  playRotorSpin: function (isHighFriction) {
    this._playTone(isHighFriction ? 120 : 260, 0.14, 'triangle', 0.06);
  },

  playJump: function () {
    var ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.14);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
  },

  playStringPluck: function (freq) {
    var ctx = this.ensureContext();
    if (!ctx) return;
    var now = ctx.currentTime;
    this._playTone(freq, 0.85, 'triangle', 0.18, now);
    this._playTone(freq * 2, 0.45, 'sine', 0.06, now);
  },

  playSuccess: function () {
    var ctx = this.ensureContext();
    if (!ctx) return;
    var now = ctx.currentTime;
    var notes = [523.25, 659.25, 783.99];
    for (var i = 0; i < notes.length; i++) {
      this._playTone(notes[i], 0.32, 'triangle', 0.14, now + i * 0.08);
    }
  },

  playDoorUnlock: function () {
    var ctx = this.ensureContext();
    if (!ctx) return;
    var now = ctx.currentTime;
    this._playTick(now, 240, 0.15);
    this._playTick(now + 0.09, 320, 0.15);
    var notes = [440, 554.37, 659.25, 880];
    for (var i = 0; i < notes.length; i++) {
      this._playTone(notes[i], 0.45, 'sine', 0.12, now + 0.14 + i * 0.07);
    }
  },

  playBrakeLock: function () {
    var ctx = this.ensureContext();
    if (!ctx) return;
    this._playTick(ctx.currentTime, 310, 0.14);
    this._playTone(220, 0.1, 'square', 0.05, ctx.currentTime + 0.02);
  },

  playError: function () {
    var ctx = this.ensureContext();
    if (!ctx) return;
    this._playTone(150, 0.16, 'sawtooth', 0.08, ctx.currentTime);
  },

  playVictory: function () {
    var ctx = this.ensureContext();
    if (!ctx) return;
    var now = ctx.currentTime;
    var fanfare = [392.0, 523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < fanfare.length; i++) {
      this._playTone(fanfare[i], 0.6, 'triangle', 0.16, now + i * 0.11);
    }
  }
};

/* --------------------------------------------------------------------------
   2. STEAMPUNK BACKGROUND & GEAR HELPERS
   -------------------------------------------------------------------------- */
function drawGearShape(scene, x, y, radius, teeth) {
  var g = scene.add.graphics();
  g.fillStyle(0x8c5a24, 0.85);
  g.lineStyle(2, 0xd8a24a, 0.7);
  var innerR = radius * 0.82;
  var step = (Math.PI * 2) / (teeth * 2);

  g.beginPath();
  for (var i = 0; i < teeth * 2; i++) {
    var r = i % 2 === 0 ? radius : innerR;
    var angle = i * step;
    var px = Math.cos(angle) * r;
    var py = Math.sin(angle) * r;
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
  g.closePath();
  g.fillPath();
  g.strokePath();

  g.fillStyle(0x21130b, 1);
  g.fillCircle(0, 0, radius * 0.34);
  g.lineStyle(2, 0xf2c97d, 0.7);
  g.strokeCircle(0, 0, radius * 0.56);
  g.setPosition(x, y);
  g.setDepth(2);
  return g;
}

function createWorkshopBackdrop(scene, gearsConfig) {
  var bg = scene.add.graphics().setDepth(0);
  bg.fillGradientStyle(0x2a180e, 0x2a180e, 0x130b07, 0x130b07, 1);
  bg.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  var wall = scene.add.graphics().setDepth(1);
  wall.lineStyle(2, 0x3f2617, 0.55);
  for (var x = 80; x < WORLD_WIDTH; x += 120) {
    wall.lineBetween(x, 0, x, WORLD_HEIGHT);
  }
  wall.fillStyle(0x9a4d2c, 0.75);
  wall.fillRect(0, 82, WORLD_WIDTH, 14);
  wall.lineStyle(1.5, 0xf2c97d, 0.45);
  wall.strokeRect(0, 82, WORLD_WIDTH, 14);

  var lanterns = [];
  var lanternXs = [260, 640, 1020];
  for (var i = 0; i < lanternXs.length; i++) {
    var lx = lanternXs[i];
    scene.add.rectangle(lx, 44, 3, 88, 0x5c3714).setDepth(3);
    var glow = scene.add.circle(lx, 102, 72, 0xffb84d, 0.08).setDepth(3);
    var glass = scene.add.circle(lx, 102, 13, 0xffe099, 0.92).setDepth(4);
    glass.setStrokeStyle(2, 0xc88d3b);
    lanterns.push({ glow: glow, offset: i * 1.4 });
  }

  var gears = [];
  for (var g = 0; g < gearsConfig.length; g++) {
    var cfg = gearsConfig[g];
    gears.push({
      obj: drawGearShape(scene, cfg.x, cfg.y, cfg.radius, 12),
      speed: cfg.speed
    });
  }

  var motes = [];
  for (var m = 0; m < 22; m++) {
    var dot = scene.add
      .circle(
        Phaser.Math.Between(30, WORLD_WIDTH - 30),
        Phaser.Math.Between(50, WORLD_HEIGHT - 120),
        Phaser.Math.FloatBetween(1.5, 3.2),
        0xf2c97d,
        Phaser.Math.FloatBetween(0.12, 0.35)
      )
      .setDepth(5);
    motes.push({
      sprite: dot,
      vx: Phaser.Math.FloatBetween(-8, 12),
      vy: Phaser.Math.FloatBetween(-12, -4)
    });
  }

  return {
    update: function (time, delta, frictionMode) {
      var dt = delta / 1000;
      var mult = frictionMode === 'ZERO' ? 2.2 : 0.7;
      for (var i = 0; i < gears.length; i++) {
        gears[i].obj.rotation += gears[i].speed * mult * dt;
      }
      for (var j = 0; j < lanterns.length; j++) {
        lanterns[j].glow.setAlpha(0.08 + Math.sin(time * 0.003 + lanterns[j].offset) * 0.025);
      }
      for (var k = 0; k < motes.length; k++) {
        motes[k].sprite.x += motes[k].vx * dt;
        motes[k].sprite.y += motes[k].vy * dt;
        if (motes[k].sprite.y < 30) motes[k].sprite.y = WORLD_HEIGHT - 100;
        if (motes[k].sprite.x < 10) motes[k].sprite.x = WORLD_WIDTH - 10;
        if (motes[k].sprite.x > WORLD_WIDTH - 10) motes[k].sprite.x = 10;
      }
    }
  };
}

/* --------------------------------------------------------------------------
   3. SIMPLE ENTITY FACTORIES (Player, Anemometer, Switch, Strings, Door)
   -------------------------------------------------------------------------- */
function createPlayerEntity(scene, x, y) {
  var container = scene.add.container(x, y).setDepth(20);
  var bodyGroup = scene.add.container(0, 0);
  container.add(bodyGroup);

  var scarf = scene.add.triangle(-14, -8, 0, 0, -20, 6, -6, 12, 0xb85d3b);
  var leftLeg = scene.add.rectangle(-6, 20, 8, 20, 0x2b1b12).setOrigin(0.5, 0);
  var rightLeg = scene.add.rectangle(6, 20, 8, 20, 0x3b261a).setOrigin(0.5, 0);
  var torso = scene.add.rectangle(0, 2, 24, 30, 0x4c3020).setStrokeStyle(1.5, 0x2a180e);
  var apron = scene.add.rectangle(0, 6, 18, 22, 0x8e5727).setStrokeStyle(1, 0xd8a24a);
  var leftArm = scene.add.rectangle(-14, 0, 7, 20, 0x5c3a26).setOrigin(0.5, 0);
  var rightArm = scene.add.rectangle(14, 0, 7, 20, 0x5c3a26).setOrigin(0.5, 0);
  var head = scene.add.circle(0, -20, 12, 0xf0c9a0).setStrokeStyle(1.5, 0x543521);
  var hat = scene.add.rectangle(0, -30, 24, 8, 0x3b2316);
  var hatTop = scene.add.rectangle(0, -35, 16, 8, 0x5a3622);
  var goggles = scene.add.rectangle(5, -22, 12, 6, 0x66d9ef).setStrokeStyle(1.5, 0xd8a24a);

  bodyGroup.add([scarf, leftLeg, rightLeg, torso, apron, leftArm, rightArm, head, hat, hatTop, goggles]);

  scene.physics.add.existing(container);
  container.body.setSize(34, 64);
  container.body.setOffset(-17, -32);
  container.body.setCollideWorldBounds(true);
  container.body.setMaxVelocity(320, 680);

  var promptBg = scene.add.rectangle(0, -56, 130, 24, 0x1a0f08, 0.9).setStrokeStyle(1.5, 0xf2c97d);
  var promptText = scene.add
    .text(0, -56, '[E] Interact', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#f2c97d'
    })
    .setOrigin(0.5);
  promptBg.setVisible(false);
  promptText.setVisible(false);
  container.add([promptBg, promptText]);

  return {
    container: container,
    bodyGroup: bodyGroup,
    scarf: scarf,
    leftLeg: leftLeg,
    rightLeg: rightLeg,
    leftArm: leftArm,
    rightArm: rightArm,
    promptBg: promptBg,
    promptText: promptText,
    facing: 1,
    walkPhase: 0,
    wasOnFloor: false
  };
}

function spawnFootDust(scene, x, y, color, count) {
  for (var i = 0; i < count; i++) {
    var puff = scene.add
      .circle(
        x + Phaser.Math.Between(-12, 12),
        y + 30 + Phaser.Math.Between(-3, 2),
        Phaser.Math.FloatBetween(2.5, 5),
        color,
        0.65
      )
      .setDepth(19);
    scene.tweens.add({
      targets: puff,
      x: puff.x + Phaser.Math.Between(-22, 22),
      y: puff.y - Phaser.Math.Between(8, 22),
      scale: 0.2,
      alpha: 0,
      duration: 320,
      ease: 'Quad.easeOut',
      onComplete: (function (p) {
        return function () { p.destroy(); };
      })(puff)
    });
  }
}

function updatePlayerEntity(scene, player, cursors, wasd, jumpKey, time, delta, virtualInput) {
  var moveLeft = cursors.left.isDown || wasd.left.isDown || Boolean(virtualInput && virtualInput.left);
  var moveRight = cursors.right.isDown || wasd.right.isDown || Boolean(virtualInput && virtualInput.right);
  var wantJump =
    Phaser.Input.Keyboard.JustDown(jumpKey) ||
    Phaser.Input.Keyboard.JustDown(cursors.up) ||
    Phaser.Input.Keyboard.JustDown(wasd.up) ||
    Boolean(virtualInput && virtualInput.jumpJustPressed);

  if (moveLeft && !moveRight) {
    player.container.body.setVelocityX(-255);
    player.facing = -1;
  } else if (moveRight && !moveLeft) {
    player.container.body.setVelocityX(255);
    player.facing = 1;
  } else {
    player.container.body.setVelocityX(player.container.body.velocity.x * 0.72);
    if (Math.abs(player.container.body.velocity.x) < 8) {
      player.container.body.setVelocityX(0);
    }
  }

  var onFloor = player.container.body.blocked.down || player.container.body.touching.down;
  if (onFloor && !player.wasOnFloor && player.container.body.velocity.y >= 0) {
    spawnFootDust(scene, player.container.x, player.container.y, 0xccb38d, 5);
  }
  player.wasOnFloor = onFloor;

  if (wantJump && onFloor) {
    player.container.body.setVelocityY(-495);
    spawnFootDust(scene, player.container.x, player.container.y, 0xf2c97d, 6);
    soundFX.playJump();
  }

  player.bodyGroup.scaleX = player.facing;
  var dt = delta / 1000;
  var moving = Math.abs(player.container.body.velocity.x) > 25;

  if (!onFloor) {
    player.leftLeg.rotation = -0.35;
    player.rightLeg.rotation = 0.35;
    player.leftArm.rotation = -0.7;
    player.rightArm.rotation = 0.5;
    player.bodyGroup.y = -2;
  } else if (moving) {
    player.walkPhase += dt * 14;
    var swing = Math.sin(player.walkPhase) * 0.55;
    player.leftLeg.rotation = swing;
    player.rightLeg.rotation = -swing;
    player.leftArm.rotation = -swing * 0.8;
    player.rightArm.rotation = swing * 0.8;
    player.bodyGroup.y = Math.abs(Math.cos(player.walkPhase)) * -3;
    player.scarf.rotation = Math.sin(time * 0.015) * 0.22;
  } else {
    player.leftLeg.rotation = 0;
    player.rightLeg.rotation = 0;
    player.leftArm.rotation = Math.sin(time * 0.003) * 0.06;
    player.rightArm.rotation = -Math.sin(time * 0.003) * 0.06;
    player.bodyGroup.y = Math.sin(time * 0.004) * 1.5;
    player.scarf.rotation = Math.sin(time * 0.004) * 0.08;
  }
}

function createAnemometerEntity(scene, config, onSelect) {
  var container = scene.add.container(config.x, config.y).setDepth(12);
  var base = scene.add.rectangle(0, 44, 90, 26, 0x5c3319).setStrokeStyle(2, 0xd8a24a);
  var hole = scene.add.circle(0, 44, 7, 0x1b0e07).setStrokeStyle(1.5, 0xb87d35);
  var fret1 = scene.add.rectangle(-26, 44, 2, 20, 0xf2c97d, 0.7);
  var fret2 = scene.add.rectangle(26, 44, 2, 20, 0xf2c97d, 0.7);
  var mast = scene.add.rectangle(0, 8, 12, 54, 0xc88d3b).setStrokeStyle(1.5, 0x593712);
  var dialRing = scene.add.circle(0, 6, 23, 0x1a1009).setStrokeStyle(2.5, 0xf2c97d);
  var needle = scene.add.rectangle(0, 6, 3, 18, 0xffb84d).setOrigin(0.5, 0.9);

  var cupsGroup = scene.add.container(0, -28);
  var hub = scene.add.circle(0, 0, 6, 0xf2c97d);
  var armLeft = scene.add.rectangle(-16, 0, 28, 3, 0xb87d35);
  var armRight = scene.add.rectangle(16, 0, 28, 3, 0xb87d35);
  var cupLeft = scene.add.arc(-30, 0, 8, 90, 270, false, 0xd96b43).setStrokeStyle(1.5, 0xf2c97d);
  var cupRight = scene.add.arc(30, 0, 8, 270, 90, false, 0xd96b43).setStrokeStyle(1.5, 0xf2c97d);
  var cupCenter = scene.add.circle(0, 0, 7, 0xd96b43).setStrokeStyle(1.5, 0xf2c97d);
  cupsGroup.add([armLeft, armRight, cupLeft, cupRight, cupCenter, hub]);

  var lamp = scene.add.circle(32, -14, 7, 0xe05a47).setStrokeStyle(1.5, 0x1a0f08);
  var tagBg = scene.add.rectangle(0, -54, 112, 22, 0x1a0f08, 0.88).setStrokeStyle(1, 0xc88d3b);
  var tagText = scene.add
    .text(0, -54, '0 kt', {
      fontFamily: 'Courier New, monospace',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#f2c97d'
    })
    .setOrigin(0.5);

  container.add([base, hole, fret1, fret2, mast, dialRing, needle, cupsGroup, lamp, tagBg, tagText]);

  if (config.targetAngle !== undefined) {
    var rad = Phaser.Math.DegToRad(config.targetAngle - 90);
    var marker = scene.add
      .circle(Math.cos(rad) * 18, 6 + Math.sin(rad) * 18, 5, 0x38d996)
      .setStrokeStyle(1.5, 0xffffff);
    container.add(marker);
  }

  var machine = {
    id: config.id,
    label: config.label,
    x: config.x,
    y: config.y,
    config: config,
    angle: config.initialAngle,
    windSpeed: calculateWindSpeed(config.initialAngle, config),
    braked: false,
    matched: false,
    cupPhase: 0,
    container: container,
    dialRing: dialRing,
    needle: needle,
    armLeft: armLeft,
    armRight: armRight,
    cupLeft: cupLeft,
    cupRight: cupRight,
    cupCenter: cupCenter,
    lamp: lamp,
    tagBg: tagBg,
    tagText: tagText
  };

  if (onSelect) {
    var hit = scene.add.zone(0, 0, 100, 118).setInteractive({ useHandCursor: true });
    hit.on('pointerover', function () {
      container.setScale(1.04);
    });
    hit.on('pointerout', function () {
      container.setScale(1);
    });
    hit.on('pointerdown', function () {
      onSelect(machine);
    });
    container.add(hit);
  }

  evaluateAnemometer(machine);
  return machine;
}

function evaluateAnemometer(machine) {
  var cfg = machine.config;
  var inRange = false;
  if (cfg.targetAngle !== undefined) {
    inRange = angleDistance(machine.angle, cfg.targetAngle) <= (cfg.angleTolerance || 10);
  } else {
    inRange = Math.abs(machine.windSpeed - cfg.targetWind) <= (cfg.tolerance || 3);
  }
  machine.matched = cfg.requiresBrake ? inRange && machine.braked : inRange;
  return machine.matched;
}

function updateAnemometerEntity(machine, deltaMs, frictionMode) {
  var dt = deltaMs / 1000;
  if (machine.config.autoSpin && !machine.braked && dt > 0) {
    var driftSpeed = frictionMode === 'ZERO' ? 52 : 5;
    machine.angle = (machine.angle + driftSpeed * dt) % 360;
    machine.windSpeed = calculateWindSpeed(machine.angle, machine.config);
  }

  evaluateAnemometer(machine);

  var roundedAngle = Math.round(machine.angle) % 360;
  var spinRate = machine.braked
    ? 0.5
    : (machine.windSpeed / 18 + (frictionMode === 'ZERO' ? 3.2 : 0.8)) * dt;
  machine.cupPhase += spinRate;
  var stretch = Math.cos(machine.cupPhase);

  machine.armLeft.scaleX = Math.max(0.15, Math.abs(stretch));
  machine.armRight.scaleX = Math.max(0.15, Math.abs(stretch));
  machine.cupLeft.x = -30 * stretch;
  machine.cupRight.x = 30 * stretch;
  machine.cupCenter.x = Math.sin(machine.cupPhase) * 14;
  machine.needle.rotation = Phaser.Math.DegToRad(roundedAngle);

  if (machine.matched) {
    machine.lamp.setFillStyle(0x38d996);
    machine.tagBg.setStrokeStyle(1.5, 0x38d996);
    machine.tagText.setColor('#38d996');
  } else if (machine.braked) {
    machine.lamp.setFillStyle(0xffb84d);
    machine.tagBg.setStrokeStyle(1.5, 0xffb84d);
    machine.tagText.setColor('#ffb84d');
  } else {
    machine.lamp.setFillStyle(0xe05a47);
    machine.tagBg.setStrokeStyle(1, 0xc88d3b);
    machine.tagText.setColor('#f2c97d');
  }

  var lockSuffix = machine.braked ? ' [LOCK]' : '';
  if (machine.config.targetAngle !== undefined) {
    machine.tagText.setText(roundedAngle + '° / ' + machine.config.targetAngle + '°' + lockSuffix);
  } else {
    machine.tagText.setText(machine.windSpeed + ' kt | ' + roundedAngle + '°' + lockSuffix);
  }
}

function createFrictionSwitchEntity(scene, x, y, initialMode, onToggle) {
  var container = scene.add.container(x, y).setDepth(12);
  var pedestal = scene.add.rectangle(0, 12, 62, 46, 0x4b2b18).setStrokeStyle(2, 0xd8a24a);
  var plate = scene.add.rectangle(0, -12, 72, 12, 0xc88d3b).setStrokeStyle(1.5, 0x5c3714);
  var lever = scene.add.rectangle(0, -22, 6, 26, 0xf2c97d).setOrigin(0.5, 1);
  var dome = scene.add.circle(0, -24, 15, 0xffb84d).setStrokeStyle(2.5, 0xf2c97d);
  var plaque = scene.add.rectangle(0, -56, 124, 24, 0x1a0f08, 0.92).setStrokeStyle(1.5, 0xffb84d);
  var plaqueText = scene.add
    .text(0, -56, 'HIGH FRICTION', {
      fontFamily: 'Courier New, monospace',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#ffb84d'
    })
    .setOrigin(0.5);

  container.add([pedestal, plate, lever, dome, plaque, plaqueText]);
  var hit = scene.add.zone(0, -10, 90, 96).setInteractive({ useHandCursor: true });
  hit.on('pointerover', function () {
    container.setScale(1.05);
  });
  hit.on('pointerout', function () {
    container.setScale(1);
  });
  hit.on('pointerdown', onToggle);
  container.add(hit);

  var sw = {
    x: x,
    y: y,
    dome: dome,
    lever: lever,
    plaque: plaque,
    plaqueText: plaqueText,
    setMode: function (mode) {
      if (mode === 'HIGH') {
        dome.setFillStyle(0xffb84d);
        plaque.setStrokeStyle(1.5, 0xffb84d);
        plaqueText.setText('HIGH FRICTION').setColor('#ffb84d');
        lever.rotation = -0.45;
      } else {
        dome.setFillStyle(0x66d9ef);
        plaque.setStrokeStyle(1.5, 0x66d9ef);
        plaqueText.setText('ZERO FRICTION').setColor('#66d9ef');
        lever.rotation = 0.45;
      }
    }
  };
  sw.setMode(initialMode);
  return sw;
}

function createStringEntity(scene, config, onSelect) {
  var container = scene.add.container(config.x, config.y).setDepth(11);
  var post = scene.add.rectangle(0, 0, 44, 128, 0x4b2a16).setStrokeStyle(2, 0xc88d3b);
  var hole = scene.add.circle(0, 22, 12, 0x1a0d07).setStrokeStyle(1.5, 0xf2c97d);
  var stringLine = scene.add.rectangle(0, 0, 3, 98, 0xf2c97d);
  var peg = scene.add.circle(0, -52, 8, 0xf2c97d).setStrokeStyle(1.5, 0x5c3712);
  var lamp = scene.add.circle(0, -68, 6, 0xe05a47).setStrokeStyle(1.5, 0x1a0f08);
  var tag = scene.add
    .text(0, -84, config.initialTension + ' N', {
      fontFamily: 'Courier New, monospace',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#f2c97d',
      backgroundColor: '#1a0f08',
      padding: { x: 4, y: 2 }
    })
    .setOrigin(0.5);

  container.add([post, hole, stringLine, peg, lamp, tag]);

  var strObj = {
    id: config.id,
    label: config.label,
    x: config.x,
    y: config.y,
    config: config,
    tension: config.initialTension,
    tuned: false,
    vibrateAmp: 0,
    peg: peg,
    stringLine: stringLine,
    lamp: lamp,
    tag: tag,
    getPitchHz: function () {
      return Math.round(config.basePitch * (0.55 + (this.tension / 100) * 0.9));
    }
  };

  var hit = scene.add.zone(0, 0, 56, 140).setInteractive({ useHandCursor: true });
  hit.on('pointerover', function () {
    container.setScale(1.05);
  });
  hit.on('pointerout', function () {
    container.setScale(1);
  });
  hit.on('pointerdown', function () {
    onSelect(strObj);
  });
  container.add(hit);

  evaluateStringEntity(strObj);
  return strObj;
}

function evaluateStringEntity(strObj) {
  strObj.tuned = strObj.tension >= strObj.config.targetMin && strObj.tension <= strObj.config.targetMax;
  if (strObj.tuned) {
    strObj.lamp.setFillStyle(0x38d996);
    strObj.stringLine.setFillStyle(0x38d996);
    strObj.tag.setColor('#38d996');
  } else {
    strObj.lamp.setFillStyle(0xe05a47);
    strObj.stringLine.setFillStyle(0xf2c97d);
    strObj.tag.setColor('#f2c97d');
  }
  strObj.tag.setText(strObj.tension + ' N');
  return strObj.tuned;
}

function createDoorEntity(scene, x, y, onEnter) {
  var container = scene.add.container(x, y).setDepth(10);
  var frame = scene.add.rectangle(0, -10, 86, 130, 0x3b2214).setStrokeStyle(4, 0xc88d3b);
  var portalGlow = scene.add.rectangle(0, -8, 66, 114, 0x38d996, 0.15);
  var doorPanel = scene.add.rectangle(0, -8, 66, 114, 0x5c3319).setStrokeStyle(2, 0xf2c97d);
  var lockBar = scene.add.rectangle(0, -8, 56, 10, 0xc88d3b).setStrokeStyle(1, 0x1a0f08);
  var lockLamp = scene.add.circle(0, -84, 9, 0xe05a47).setStrokeStyle(2, 0xf2c97d);
  var statusLabel = scene.add
    .text(0, -104, 'EXIT LOCKED', {
      fontFamily: 'Courier New, monospace',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#ff8e7e',
      backgroundColor: '#1a0f08',
      padding: { x: 6, y: 3 }
    })
    .setOrigin(0.5);

  container.add([frame, portalGlow, doorPanel, lockBar, lockLamp, statusLabel]);

  var door = {
    x: x,
    y: y,
    unlocked: false,
    setUnlocked: function (open) {
      if (this.unlocked === open) return;
      this.unlocked = open;
      if (open) {
        lockLamp.setFillStyle(0x38d996);
        statusLabel.setText('EXIT OPEN [E]').setColor('#38d996');
        scene.tweens.add({ targets: doorPanel, y: -96, alpha: 0.25, duration: 550, ease: 'Back.easeOut' });
        scene.tweens.add({ targets: lockBar, scaleX: 0.1, alpha: 0, duration: 300 });
        scene.tweens.add({ targets: portalGlow, alpha: 0.65, duration: 500, yoyo: true, repeat: -1 });
      } else {
        lockLamp.setFillStyle(0xe05a47);
        statusLabel.setText('EXIT LOCKED').setColor('#ff8e7e');
        scene.tweens.killTweensOf(portalGlow);
        portalGlow.setAlpha(0.15);
        scene.tweens.add({ targets: doorPanel, y: -8, alpha: 1, duration: 300 });
        lockBar.setScale(1).setAlpha(1);
      }
    }
  };

  var hit = scene.add.zone(0, -10, 86, 130).setInteractive({ useHandCursor: true });
  hit.on('pointerover', function () {
    if (door.unlocked) container.setScale(1.03);
  });
  hit.on('pointerout', function () {
    container.setScale(1);
  });
  hit.on('pointerdown', function () {
    if (door.unlocked && onEnter) onEnter();
  });
  container.add(hit);

  return door;
}

/* --------------------------------------------------------------------------
   4. PHASER SCENES (TitleScene, LevelSelectScene, GameScene, VictoryScene)
   -------------------------------------------------------------------------- */
function TitleScene() {
  Phaser.Scene.call(this, { key: 'TitleScene' });
}
TitleScene.prototype = Object.create(Phaser.Scene.prototype);
TitleScene.prototype.constructor = TitleScene;
TitleScene.prototype.create = function () {
  this.backdrop = createWorkshopBackdrop(this, [
    { x: 160, y: 180, radius: 95, speed: 0.38 },
    { x: 300, y: 245, radius: 60, speed: -0.6 },
    { x: 1080, y: 195, radius: 90, speed: -0.35 },
    { x: 940, y: 265, radius: 55, speed: 0.56 }
  ]);
  this.add.rectangle(640, 650, 1280, 140, 0x3b2214).setStrokeStyle(3, 0xc88d3b).setDepth(6);
  this.demos = [
    createAnemometerEntity(this, { id: 'D1', label: 'Demo', x: 150, y: 515, initialAngle: 45, optimalAngle: 45, minWind: 40, maxWind: 65, targetWind: 65, tolerance: 5 }),
    createAnemometerEntity(this, { id: 'D2', label: 'Demo', x: 1130, y: 515, initialAngle: 120, optimalAngle: 120, minWind: 40, maxWind: 65, targetWind: 65, tolerance: 5 })
  ];
};
TitleScene.prototype.update = function (time, delta) {
  if (this.backdrop) this.backdrop.update(time, delta, 'ZERO');
  for (var i = 0; i < this.demos.length; i++) {
    updateAnemometerEntity(this.demos[i], delta, 'ZERO');
  }
};

function LevelSelectScene() {
  Phaser.Scene.call(this, { key: 'LevelSelectScene' });
}
LevelSelectScene.prototype = Object.create(Phaser.Scene.prototype);
LevelSelectScene.prototype.constructor = LevelSelectScene;
LevelSelectScene.prototype.create = function () {
  this.backdrop = createWorkshopBackdrop(this, [
    { x: 140, y: 170, radius: 85, speed: 0.3 },
    { x: 1140, y: 190, radius: 80, speed: -0.35 },
    { x: 640, y: 140, radius: 65, speed: 0.25 }
  ]);
};
LevelSelectScene.prototype.update = function (time, delta) {
  if (this.backdrop) this.backdrop.update(time, delta, 'HIGH');
};

function VictoryScene() {
  Phaser.Scene.call(this, { key: 'VictoryScene' });
}
VictoryScene.prototype = Object.create(Phaser.Scene.prototype);
VictoryScene.prototype.constructor = VictoryScene;
VictoryScene.prototype.create = function () {
  this.backdrop = createWorkshopBackdrop(this, [
    { x: 180, y: 190, radius: 90, speed: 0.5 },
    { x: 1100, y: 190, radius: 90, speed: -0.5 },
    { x: 640, y: 130, radius: 75, speed: 0.4 }
  ]);
  this.sparks = [];
  var colors = [0xf2c97d, 0x38d996, 0xffb84d, 0x66d9ef];
  for (var i = 0; i < 40; i++) {
    var s = this.add
      .circle(
        Phaser.Math.Between(40, 1240),
        Phaser.Math.Between(40, 680),
        Phaser.Math.FloatBetween(2, 4.5),
        Phaser.Math.RND.pick(colors),
        0.8
      )
      .setDepth(8);
    this.sparks.push({ obj: s, vy: Phaser.Math.FloatBetween(-45, -18), vx: Phaser.Math.FloatBetween(-15, 15) });
  }
};
VictoryScene.prototype.update = function (time, delta) {
  if (this.backdrop) this.backdrop.update(time, delta, 'ZERO');
  var dt = delta / 1000;
  for (var i = 0; i < this.sparks.length; i++) {
    this.sparks[i].obj.y += this.sparks[i].vy * dt;
    this.sparks[i].obj.x += this.sparks[i].vx * dt;
    if (this.sparks[i].obj.y < -10) {
      this.sparks[i].obj.y = 730;
      this.sparks[i].obj.x = Phaser.Math.Between(40, 1240);
    }
  }
};

function GameScene() {
  Phaser.Scene.call(this, { key: 'GameScene' });
}
GameScene.prototype = Object.create(Phaser.Scene.prototype);
GameScene.prototype.constructor = GameScene;

GameScene.prototype.init = function (data) {
  var num = (data && data.levelNumber) || 1;
  this.levelNumber = num;
  this.levelConfig = WORKSHOP_LEVELS[num - 1] || WORKSHOP_LEVELS[0];
  this.frictionMode = this.levelConfig.initialFriction || 'HIGH';
  this.elapsedMs = 0;
  this.elapsedSec = 0;
  this.score = 0;
  this.isPaused = false;
  this.levelFinished = false;
  this.wasAllSolved = false;
  this.toastTimer = null;
  this.prevMatched = {};
  this.prevTuned = {};
  this.virtualInput = { left: false, right: false, jumpJustPressed: false, interactJustPressed: false };
};

GameScene.prototype.create = function () {
  var self = this;
  this.backdrop = createWorkshopBackdrop(this, this.levelConfig.gears);

  // Build wooden floor & one-way workbenches
  this.platforms = this.physics.add.staticGroup();
  for (var i = 0; i < this.levelConfig.platforms.length; i++) {
    var p = this.levelConfig.platforms[i];
    var isFloor = p.type === 'floor';
    var rect = this.add
      .rectangle(p.x, p.y, p.w, p.h, isFloor ? 0x351e12 : 0x5c341b)
      .setStrokeStyle(2.5, isFloor ? 0xc88d3b : 0xf2c97d)
      .setDepth(6);
    if (!isFloor) {
      this.add.rectangle(p.x - p.w * 0.4, p.y + 42, 8, 66, 0x3f2414).setStrokeStyle(1, 0x8c5a24).setDepth(5);
      this.add.rectangle(p.x + p.w * 0.4, p.y + 42, 8, 66, 0x3f2414).setStrokeStyle(1, 0x8c5a24).setDepth(5);
    }
    this.physics.add.existing(rect, true);
    if (!isFloor) {
      rect.body.checkCollision.down = false;
      rect.body.checkCollision.left = false;
      rect.body.checkCollision.right = false;
    }
    this.platforms.add(rect);
  }

  // Wall plaque & Level 4 harp soundboard frame
  this.add.rectangle(160, 315, 110, 74, 0x21130b, 0.8).setStrokeStyle(1.5, 0x8c5a24).setDepth(4);
  this.add
    .text(160, 315, 'ACOUSTIC\nWORKSHOP\nLEVEL ' + this.levelNumber, {
      fontFamily: 'Courier New, monospace',
      fontSize: '11px',
      align: 'center',
      color: '#c88d3b'
    })
    .setOrigin(0.5)
    .setDepth(5);

  if (this.levelConfig.strings.length > 0) {
    this.add.rectangle(920, 385, 220, 145, 0x341c0f, 0.92).setStrokeStyle(3, 0xd8a24a).setDepth(8);
    this.add
      .text(920, 294, 'GRAND SOUNDBOARD HARP', {
        fontFamily: 'Courier New, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#f2c97d'
      })
      .setOrigin(0.5)
      .setDepth(9);
  }

  // Reactive wind streams
  this.windStreams = [];
  for (var w = 0; w < 14; w++) {
    this.windStreams.push({
      sprite: this.add
        .rectangle(Phaser.Math.Between(0, 1280), Phaser.Math.Between(110, 560), Phaser.Math.Between(42, 95), 2, 0xf2c97d, 0.16)
        .setDepth(7),
      baseSpeed: Phaser.Math.FloatBetween(80, 170)
    });
  }

  // Door, Switch, Anemometers, Strings & Player
  this.door = createDoorEntity(this, this.levelConfig.door.x, this.levelConfig.door.y, function () {
    self.tryEnterDoor();
  });

  this.frictionSwitch = null;
  if (this.levelConfig.hasFrictionSwitch && this.levelConfig.frictionSwitchPos) {
    this.frictionSwitch = createFrictionSwitchEntity(
      this,
      this.levelConfig.frictionSwitchPos.x,
      this.levelConfig.frictionSwitchPos.y,
      this.frictionMode,
      function () { self.toggleFrictionMode(); }
    );
  }

  this.anemometers = [];
  for (var a = 0; a < this.levelConfig.anemometers.length; a++) {
    var anem = createAnemometerEntity(this, this.levelConfig.anemometers[a], function (chosen) {
      soundFX.ensureContext();
      soundFX.playClick();
      openMachinePanel('anemometer', chosen);
    });
    this.prevMatched[anem.id] = anem.matched;
    this.anemometers.push(anem);
  }

  this.strings = [];
  for (var s = 0; s < this.levelConfig.strings.length; s++) {
    var strObj = createStringEntity(this, this.levelConfig.strings[s], function (chosenStr) {
      soundFX.ensureContext();
      chosenStr.vibrateAmp = 6;
      soundFX.playStringPluck(chosenStr.getPitchHz());
      openMachinePanel('string', chosenStr);
    });
    this.prevTuned[strObj.id] = strObj.tuned;
    this.strings.push(strObj);
  }

  this.player = createPlayerEntity(this, this.levelConfig.playerSpawn.x, this.levelConfig.playerSpawn.y);
  this.physics.add.collider(this.player.container, this.platforms);

  // Top tutorial banner & toast popup
  this.add.rectangle(640, 74, 860, 34, 0x1a0f08, 0.84).setStrokeStyle(1.5, 0xc88d3b).setDepth(25);
  this.add
    .text(640, 74, this.levelConfig.hint, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#f4e6cc'
    })
    .setOrigin(0.5)
    .setDepth(26);

  this.toastBox = this.add.rectangle(640, 118, 480, 30, 0x1a0f08, 0.94).setStrokeStyle(1.5, 0x38d996).setDepth(28).setVisible(false);
  this.toastText = this.add
    .text(640, 118, '', { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '13px', fontStyle: 'bold', color: '#38d996' })
    .setOrigin(0.5)
    .setDepth(29)
    .setVisible(false);

  // Keyboard controls
  this.cursors = this.input.keyboard.createCursorKeys();
  this.wasd = this.input.keyboard.addKeys({
    left: Phaser.Input.Keyboard.KeyCodes.A,
    right: Phaser.Input.Keyboard.KeyCodes.D,
    up: Phaser.Input.Keyboard.KeyCodes.W
  });
  this.jumpKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  this.interactKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
  this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

  bindGameSceneToHUD(this);
};

GameScene.prototype.emitSparkBurst = function (x, y, color, count) {
  for (var i = 0; i < count; i++) {
    var ang = (Math.PI * 2 * i) / count + Phaser.Math.FloatBetween(-0.2, 0.2);
    var dist = Phaser.Math.FloatBetween(24, 64);
    var spark = this.add.circle(x, y, Phaser.Math.FloatBetween(2.5, 4.8), color, 0.95).setDepth(30);
    this.tweens.add({
      targets: spark,
      x: x + Math.cos(ang) * dist,
      y: y + Math.sin(ang) * dist,
      scale: 0.1,
      alpha: 0,
      duration: Phaser.Math.Between(360, 580),
      ease: 'Cubic.easeOut',
      onComplete: (function (sp) {
        return function () { sp.destroy(); };
      })(spark)
    });
  }
};

GameScene.prototype.showToast = function (msg, textColor, borderColor) {
  var self = this;
  this.toastBox.setStrokeStyle(1.5, borderColor || 0x38d996).setVisible(true);
  this.toastText.setText(msg).setColor(textColor || '#38d996').setVisible(true);
  if (this.toastTimer) this.toastTimer.remove(false);
  this.toastTimer = this.time.delayedCall(2600, function () {
    self.toastBox.setVisible(false);
    self.toastText.setVisible(false);
  });
};

GameScene.prototype.setPaused = function (paused) {
  if (this.levelFinished) return;
  this.isPaused = paused;
  if (paused) {
    this.physics.world.pause();
    openModal('modal-pause');
  } else {
    this.physics.world.resume();
    closeModal('modal-pause');
  }
};

GameScene.prototype.restartLevel = function () {
  closeAllModals();
  closeMachinePanel();
  this.scene.restart({ levelNumber: this.levelNumber });
};

GameScene.prototype.toggleFrictionMode = function () {
  if (!this.levelConfig.hasFrictionSwitch) return;
  this.frictionMode = this.frictionMode === 'HIGH' ? 'ZERO' : 'HIGH';
  if (this.frictionSwitch) {
    this.frictionSwitch.setMode(this.frictionMode);
    this.emitSparkBurst(this.frictionSwitch.x, this.frictionSwitch.y - 20, this.frictionMode === 'ZERO' ? 0x66d9ef : 0xffb84d, 12);
  }
  soundFX.playRotorSpin(this.frictionMode === 'HIGH');
  this.showToast(
    this.frictionMode === 'ZERO' ? 'ZERO FRICTION: Rotors spin fast!' : 'HIGH FRICTION: Rotors slowed for braking!',
    this.frictionMode === 'ZERO' ? '#66d9ef' : '#ffb84d',
    this.frictionMode === 'ZERO' ? 0x66d9ef : 0xffb84d
  );
  updateGameplayHUD(this);
};

GameScene.prototype.adjustAnemometer = function (machine, newAngle, isFine) {
  if (machine.braked && machine.config.requiresBrake) machine.braked = false;
  var next = ((newAngle % 360) + 360) % 360;
  if (machine.config.requiresBrake && this.frictionMode === 'HIGH' && !isFine) {
    var diff = (((next - machine.angle) % 360) + 540) % 360 - 180;
    var step = Math.sign(diff) * Math.min(Math.abs(diff), 6);
    next = ((machine.angle + step) % 360 + 360) % 360;
  }
  machine.angle = Math.round(next);
  machine.windSpeed = calculateWindSpeed(machine.angle, machine.config);
  evaluateAnemometer(machine);
  soundFX.playGear();
  this.checkPuzzleSolved();
};

GameScene.prototype.nudgeAnemometer = function (machine, deltaDeg) {
  var step = deltaDeg;
  if (machine.config.requiresBrake && this.frictionMode === 'HIGH') {
    step = Math.sign(deltaDeg) * Math.min(Math.abs(deltaDeg), 2);
  }
  machine.braked = false;
  machine.angle = (((machine.angle + step) % 360) + 360) % 360;
  machine.windSpeed = calculateWindSpeed(machine.angle, machine.config);
  evaluateAnemometer(machine);
  soundFX.playGear();
  this.checkPuzzleSolved();
};

GameScene.prototype.toggleBrake = function (machine) {
  if (!machine.config.requiresBrake) return { ok: true, msg: '' };
  if (machine.braked) {
    machine.braked = false;
    evaluateAnemometer(machine);
    this.checkPuzzleSolved();
    return { ok: true, msg: 'Brake pin released.' };
  }
  if (this.frictionMode === 'ZERO') {
    this.showToast('Spinning too fast! Switch to HIGH FRICTION before braking.', '#ff8e7e', 0xe05a47);
    return { ok: false, msg: 'Switch to HIGH FRICTION to brake!' };
  }
  machine.braked = true;
  evaluateAnemometer(machine);
  soundFX.playClick();
  this.showToast(
    machine.matched ? machine.label + ': Locked at target!' : machine.label + ': Braked outside target!',
    machine.matched ? '#38d996' : '#ffb84d',
    machine.matched ? 0x38d996 : 0xffb84d
  );
  this.checkPuzzleSolved();
  return { ok: true, msg: machine.matched ? 'Locked cleanly!' : 'Outside target range.' };
};

GameScene.prototype.setStringTension = function (strObj, value) {
  strObj.tension = Phaser.Math.Clamp(Math.round(value), 10, 100);
  strObj.peg.rotation = (strObj.tension / 100) * Math.PI * 2;
  strObj.vibrateAmp = 5;
  evaluateStringEntity(strObj);
  soundFX.playStringPluck(strObj.getPitchHz());
  this.checkPuzzleSolved();
};

GameScene.prototype.checkPuzzleSolved = function () {
  var allAnemOk = true;
  for (var i = 0; i < this.anemometers.length; i++) {
    var a = this.anemometers[i];
    if (a.matched && !this.prevMatched[a.id]) {
      this.emitSparkBurst(a.x, a.y - 12, 0x38d996, 15);
      soundFX.playSuccess();
    }
    this.prevMatched[a.id] = a.matched;
    if (!a.matched) allAnemOk = false;
  }

  var allStringsOk = true;
  for (var j = 0; j < this.strings.length; j++) {
    var s = this.strings[j];
    if (s.tuned && !this.prevTuned[s.id]) {
      this.emitSparkBurst(s.x, s.y - 30, 0x38d996, 14);
      soundFX.playSuccess();
    }
    this.prevTuned[s.id] = s.tuned;
    if (!s.tuned) allStringsOk = false;
  }

  var solved = allAnemOk && allStringsOk;
  if (solved && !this.wasAllSolved) {
    this.wasAllSolved = true;
    this.door.setUnlocked(true);
    this.emitSparkBurst(this.door.x, this.door.y - 24, 0x38d996, 22);
    this.cameras.main.flash(180, 56, 217, 150, false);
    soundFX.playDoorUnlock();
    this.showToast('HARMONY RESTORED! Walk to Exit Door and press E!', '#38d996', 0x38d996);
  } else if (!solved && this.wasAllSolved) {
    this.wasAllSolved = false;
    this.door.setUnlocked(false);
  }
};

GameScene.prototype.findNearestInteractable = function () {
  var px = this.player.container.x;
  var py = this.player.container.y;
  var best = null;
  var bestDist = 94;

  var doorDist = Phaser.Math.Distance.Between(px, py, this.door.x, this.door.y);
  if (doorDist < 98) {
    best = { type: 'door', entity: this.door, prompt: this.door.unlocked ? '[E] Enter Exit' : 'Door Locked' };
    bestDist = doorDist;
  }
  if (this.frictionSwitch) {
    var fDist = Phaser.Math.Distance.Between(px, py, this.frictionSwitch.x, this.frictionSwitch.y);
    if (fDist < bestDist) {
      bestDist = fDist;
      best = { type: 'friction', entity: this.frictionSwitch, prompt: '[E] Switch Friction' };
    }
  }
  for (var i = 0; i < this.anemometers.length; i++) {
    var aDist = Phaser.Math.Distance.Between(px, py, this.anemometers[i].x, this.anemometers[i].y);
    if (aDist < bestDist) {
      bestDist = aDist;
      best = { type: 'anemometer', entity: this.anemometers[i], prompt: '[E] Tune ' + this.anemometers[i].id };
    }
  }
  for (var j = 0; j < this.strings.length; j++) {
    var sDist = Phaser.Math.Distance.Between(px, py, this.strings[j].x, this.strings[j].y);
    if (sDist < bestDist) {
      bestDist = sDist;
      best = { type: 'string', entity: this.strings[j], prompt: '[E] Tune ' + this.strings[j].id };
    }
  }
  return best;
};

GameScene.prototype.tryEnterDoor = function () {
  if (!this.door.unlocked || this.levelFinished) return;
  this.levelFinished = true;
  this.physics.world.pause();

  var finalScore = this.levelNumber * 500 + Math.max(100, 600 - this.elapsedSec * 4);
  this.score = finalScore;
  recordLevelCompletion(this.levelNumber, finalScore, this.elapsedSec);
  updateGameplayHUD(this);

  if (this.levelNumber === 4) {
    showVictoryScreen();
  } else {
    soundFX.playSuccess();
    showLevelCompleteModal(this.levelNumber, finalScore, this.elapsedSec);
  }
};

GameScene.prototype.update = function (time, delta) {
  if (Phaser.Input.Keyboard.JustDown(this.escKey)) {
    this.setPaused(!this.isPaused);
    return;
  }
  if (this.isPaused || this.levelFinished) return;

  this.elapsedMs += delta;
  this.elapsedSec = Math.floor(this.elapsedMs / 1000);

  var solvedItems = 0;
  var totalWind = 0;
  for (var i = 0; i < this.anemometers.length; i++) {
    updateAnemometerEntity(this.anemometers[i], delta, this.frictionMode);
    if (this.anemometers[i].matched) solvedItems++;
    totalWind += this.anemometers[i].windSpeed;
  }
  for (var j = 0; j < this.strings.length; j++) {
    var strObj = this.strings[j];
    if (strObj.vibrateAmp > 0.1) {
      strObj.stringLine.x = Math.sin(time * 0.08) * strObj.vibrateAmp;
      strObj.vibrateAmp *= Math.pow(0.06, delta / 1000);
    } else {
      strObj.stringLine.x = 0;
      strObj.vibrateAmp = 0;
    }
    if (strObj.tuned) solvedItems++;
  }
  this.score = solvedItems * 150;

  if (this.backdrop) this.backdrop.update(time, delta, this.frictionMode);

  // Update reactive wind stream lines
  var avgWind = this.anemometers.length > 0 ? totalWind / this.anemometers.length : 35;
  var streamFactor = (avgWind / 40) * (this.frictionMode === 'ZERO' ? 1.55 : 0.75);
  var streamColor = this.frictionMode === 'ZERO' ? 0x66d9ef : 0xf2c97d;
  var dt = delta / 1000;
  for (var w = 0; w < this.windStreams.length; w++) {
    this.windStreams[w].sprite.setFillStyle(streamColor, Math.min(0.32, 0.1 + avgWind / 260));
    this.windStreams[w].sprite.x += this.windStreams[w].baseSpeed * streamFactor * dt;
    if (this.windStreams[w].sprite.x > 1340) {
      this.windStreams[w].sprite.x = -80;
      this.windStreams[w].sprite.y = Phaser.Math.Between(110, 560);
    }
  }

  updatePlayerEntity(this, this.player, this.cursors, this.wasd, this.jumpKey, time, delta, this.virtualInput);
  this.virtualInput.jumpJustPressed = false;

  this.checkPuzzleSolved();

  var near = this.findNearestInteractable();
  if (near) {
    this.player.promptText.setText(near.prompt);
    this.player.promptBg.width = Math.max(115, this.player.promptText.width + 18);
    this.player.promptBg.setVisible(true);
    this.player.promptText.setVisible(true);
  } else {
    this.player.promptBg.setVisible(false);
    this.player.promptText.setVisible(false);
  }

  var triggerE = Phaser.Input.Keyboard.JustDown(this.interactKey) || this.virtualInput.interactJustPressed;
  this.virtualInput.interactJustPressed = false;

  if (triggerE && near) {
    soundFX.ensureContext();
    if (near.type === 'door') {
      if (this.door.unlocked) {
        this.tryEnterDoor();
      } else {
        soundFX.playError();
        this.cameras.main.shake(140, 0.004);
        this.showToast('Exit is locked! Complete all workshop puzzles first.', '#ff8e7e', 0xe05a47);
      }
    } else if (near.type === 'friction') {
      this.toggleFrictionMode();
      openMachinePanel('friction', near.entity);
    } else if (near.type === 'anemometer') {
      soundFX.playClick();
      if (selectedControl && selectedControl.entity === near.entity) closeMachinePanel();
      else openMachinePanel('anemometer', near.entity);
    } else if (near.type === 'string') {
      near.entity.vibrateAmp = 6;
      soundFX.playStringPluck(near.entity.getPitchHz());
      if (selectedControl && selectedControl.entity === near.entity) closeMachinePanel();
      else openMachinePanel('string', near.entity);
    }
  }

  updateGameplayHUD(this);
};

// End of Luthier Anemometer game engine (Phaser 3.80.1)
