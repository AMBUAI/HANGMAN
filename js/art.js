/* HANGMAN — original 2D illustrated character and atmospheric scene.
   All artwork is procedural canvas drawing; no external image assets. */
(function (global) {
  'use strict';

  var W = 480, H = 640;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var ease = function (p) { return 1 - Math.pow(1 - clamp(p, 0, 1), 3); };
  var has = function (obj, key) { return !!(obj && obj[key]); };

  var CENTERS = {
    head: [240, 166], torso: [240, 286], leftArm: [166, 296], rightArm: [314, 296],
    leftLeg: [210, 466], rightLeg: [270, 466], rope: [240, 140]
  };

  function capsule(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function skinFill(ctx) {
    var g = ctx.createLinearGradient(205, 130, 275, 420);
    g.addColorStop(0, '#d6c0a1'); g.addColorStop(0.5, '#b9a082'); g.addColorStop(1, '#8b7459');
    return g;
  }
  function clothFill(ctx, light, dark) {
    var g = ctx.createLinearGradient(170, 200, 310, 400);
    g.addColorStop(0, light); g.addColorStop(1, dark);
    return g;
  }
  function outline(ctx, width) {
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = '#141215'; ctx.lineWidth = width || 2.2; ctx.stroke();
  }

  /* ── Background ─────────────────────────────────────────────── */
  function drawBackground(ctx, t, darkness) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1b1c1f'); g.addColorStop(0.52, '#101113'); g.addColorStop(1, '#07080a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // Old stone wall blocks, kept very low contrast.
    ctx.strokeStyle = 'rgba(214,205,186,0.022)'; ctx.lineWidth = 1;
    for (var row = 0, y = 96; y < 620; y += 44, row++) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      var shift = (row % 2) * 48;
      for (var x = shift; x < W; x += 96) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 44); ctx.stroke();
      }
    }

    // Shaft of cold light from the upper left.
    var shaft = ctx.createLinearGradient(0, 0, 360, 640);
    shaft.addColorStop(0, 'rgba(218,207,177,0.085)');
    shaft.addColorStop(0.6, 'rgba(218,207,177,0.022)');
    shaft.addColorStop(1, 'rgba(218,207,177,0)');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(48, 40); ctx.lineTo(252, 40); ctx.lineTo(404, 640); ctx.lineTo(104, 640);
    ctx.closePath(); ctx.fill();

    // Slow drifting dust motes.
    for (var i = 0; i < 34; i++) {
      var seed = (i * 9301 + 49297) % 233280;
      var rx = (seed / 233280) * W;
      var ry = ((seed * 7) % 233280) / 233280 * H;
      var speed = 5 + (i % 5) * 3;
      var yy = (ry - t * speed + H * 4) % H;
      var xx = rx + Math.sin(t * 0.4 + i) * 7;
      var a = 0.035 + (i % 4) * 0.022;
      ctx.fillStyle = 'rgba(226,216,190,' + a + ')';
      ctx.beginPath(); ctx.arc(xx, yy, 0.7 + (i % 3) * 0.5, 0, Math.PI * 2); ctx.fill();
    }

    // Floor shadow under the figure.
    var sh = ctx.createRadialGradient(240, 604, 8, 240, 604, 170);
    sh.addColorStop(0, 'rgba(0,0,0,0.55)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh;
    ctx.beginPath(); ctx.ellipse(240, 604, 170, 30, 0, 0, Math.PI * 2); ctx.fill();
  }

  function drawGallows(ctx) {
    // Two heavy posts fading into the dark.
    [30, 428].forEach(function (x) {
      var g = ctx.createLinearGradient(x, 0, x + 22, 0);
      g.addColorStop(0, '#332d27'); g.addColorStop(0.45, '#201c19'); g.addColorStop(1, '#100e0d');
      ctx.fillStyle = g; ctx.fillRect(x, 62, 22, 578);
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1;
      for (var y = 100; y < 640; y += 58) { ctx.beginPath(); ctx.moveTo(x + 3, y); ctx.lineTo(x + 19, y + 5); ctx.stroke(); }
    });

    // Crossbeam.
    var beam = ctx.createLinearGradient(0, 48, 0, 84);
    beam.addColorStop(0, '#453b31'); beam.addColorStop(0.35, '#2e2722'); beam.addColorStop(1, '#161211');
    ctx.fillStyle = beam; ctx.fillRect(14, 48, 452, 36);
    ctx.strokeStyle = '#0b0a0a'; ctx.lineWidth = 2; ctx.strokeRect(14, 48, 452, 36);
    ctx.strokeStyle = 'rgba(184,163,130,0.09)'; ctx.lineWidth = 1;
    for (var x = 26; x < 460; x += 34) {
      ctx.beginPath(); ctx.moveTo(x, 52); ctx.bezierCurveTo(x + 8, 60, x - 6, 70, x + 3, 80); ctx.stroke();
    }
    // Iron bracket and ring.
    ctx.fillStyle = '#3d4041'; ctx.fillRect(222, 82, 36, 12);
    ctx.fillStyle = '#1b1c1d'; ctx.fillRect(226, 86, 28, 5);
    ctx.strokeStyle = '#77746c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(240, 99, 7, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(220,210,188,0.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(240, 99, 7, Math.PI * 1.05, Math.PI * 1.7); ctx.stroke();
  }

  /* ── Rope (final stage) ─────────────────────────────────────── */
  function drawRope(ctx) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#4c4335'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(240, 103); ctx.bezierCurveTo(238, 132, 242, 166, 240, 199); ctx.stroke();
    ctx.strokeStyle = '#9d8f72'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(238, 103); ctx.bezierCurveTo(236, 132, 240, 166, 238, 199); ctx.stroke();
    ctx.strokeStyle = 'rgba(28,23,18,0.7)'; ctx.lineWidth = 1.5;
    for (var y = 112; y < 196; y += 9) {
      var x = 239 + Math.sin(y * 0.08) * 1.5;
      ctx.beginPath(); ctx.moveTo(x - 4, y - 3); ctx.lineTo(x + 4, y + 3); ctx.stroke();
    }
    // Knot around the neck.
    ctx.strokeStyle = '#8a7b60'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(240, 203, 17, 7, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#5c513e'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(247, 205); ctx.quadraticCurveTo(259, 216, 252, 232); ctx.stroke();
    ctx.strokeStyle = '#a19478'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(240, 202, 16, 6, 0, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke();
  }

  /* ── Legs and boots ─────────────────────────────────────────── */
  function drawBootLeft(ctx) {
    ctx.fillStyle = clothFill(ctx, '#33302d', '#191716');
    ctx.beginPath();
    ctx.moveTo(187, 548); ctx.lineTo(216, 550);
    ctx.bezierCurveTo(216, 566, 215, 578, 213, 586);
    ctx.bezierCurveTo(203, 592, 184, 594, 170, 595);
    ctx.bezierCurveTo(165, 596, 164, 601, 169, 604);
    ctx.lineTo(216, 604); ctx.lineTo(219, 550);
    ctx.closePath(); ctx.fill(); outline(ctx, 2.3);

    ctx.fillStyle = '#121010';
    ctx.beginPath(); ctx.moveTo(167, 598); ctx.lineTo(217, 598); ctx.lineTo(217, 605);
    ctx.quadraticCurveTo(194, 608, 168, 604); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(196,176,143,0.16)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(191, 553); ctx.lineTo(189, 579); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(176, 590); ctx.quadraticCurveTo(188, 588, 201, 588); ctx.stroke();
    // Laces.
    ctx.strokeStyle = 'rgba(186,168,135,0.28)'; ctx.lineWidth = 1.2;
    for (var i = 0; i < 3; i++) {
      var y = 556 + i * 7;
      ctx.beginPath(); ctx.moveTo(192, y); ctx.lineTo(211, y + 3); ctx.stroke();
    }
  }

  function drawLegLeft(ctx) {
    ctx.fillStyle = clothFill(ctx, '#444348', '#222226');
    ctx.beginPath();
    ctx.moveTo(202, 364);
    ctx.bezierCurveTo(196, 400, 195, 436, 194, 466);
    ctx.bezierCurveTo(192, 498, 190, 530, 187, 557);
    ctx.lineTo(215, 559);
    ctx.bezierCurveTo(217, 528, 219, 494, 223, 466);
    ctx.bezierCurveTo(227, 434, 231, 398, 233, 366);
    ctx.closePath(); ctx.fill(); outline(ctx, 2.2);

    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(222, 372); ctx.bezierCurveTo(216, 424, 210, 486, 205, 548); ctx.stroke();
    ctx.strokeStyle = 'rgba(205,199,186,0.07)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(203, 380); ctx.bezierCurveTo(199, 430, 197, 500, 193, 548); ctx.stroke();
    // Knee seam.
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(194, 466); ctx.quadraticCurveTo(208, 472, 222, 466); ctx.stroke();
    drawBootLeft(ctx);
  }

  /* ── Arms and hands ─────────────────────────────────────────── */
  function drawHandLeft(ctx) {
    ctx.save();
    ctx.translate(149, 392); ctx.rotate(0.06);
    ctx.fillStyle = skinFill(ctx);
    // Palm.
    ctx.beginPath();
    ctx.moveTo(-11, -8);
    ctx.bezierCurveTo(-15, 0, -13, 12, -7, 17);
    ctx.bezierCurveTo(-2, 21, 7, 20, 10, 15);
    ctx.bezierCurveTo(14, 9, 13, -1, 10, -8);
    ctx.closePath(); ctx.fill(); outline(ctx, 2);
    // Fingers, each a full anatomical capsule with a subtle nail.
    var fingers = [[-10, 14, 5, 21], [-4, 16, 5, 25], [2, 16, 5, 23], [8, 14, 5, 18]];
    fingers.forEach(function (f, i) {
      capsule(ctx, f[0], f[1], f[2], f[3], 2.4); ctx.fill(); outline(ctx, 1.7);
      ctx.fillStyle = 'rgba(226,209,183,0.35)';
      capsule(ctx, f[0] + 1, f[1] + 2, f[2] - 2, 4, 1.5); ctx.fill();
      ctx.fillStyle = skinFill(ctx);
    });
    // Thumb.
    ctx.beginPath();
    ctx.moveTo(-10, -3); ctx.bezierCurveTo(-19, 3, -21, 12, -16, 16);
    ctx.bezierCurveTo(-13, 17, -11, 11, -8, 6); ctx.closePath();
    ctx.fill(); outline(ctx, 1.8);
    ctx.strokeStyle = 'rgba(70,53,39,0.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-4, 18); ctx.quadraticCurveTo(1, 20, 7, 17); ctx.stroke();
    ctx.restore();
  }

  function drawSleeveLeft(ctx) {
    // Rolled shirt sleeve over the upper arm.
    ctx.fillStyle = clothFill(ctx, '#3b3a40', '#1d1d21');
    ctx.beginPath();
    ctx.moveTo(181, 213);
    ctx.bezierCurveTo(165, 216, 153, 234, 148, 258);
    ctx.bezierCurveTo(143, 281, 146, 301, 153, 318);
    ctx.lineTo(177, 312);
    ctx.bezierCurveTo(171, 289, 170, 263, 178, 240);
    ctx.bezierCurveTo(182, 228, 188, 220, 194, 216);
    ctx.closePath(); ctx.fill(); outline(ctx, 2.2);
    // Sleeve fold.
    ctx.strokeStyle = 'rgba(0,0,0,0.32)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(153, 309); ctx.quadraticCurveTo(165, 317, 176, 310); ctx.stroke();
    ctx.strokeStyle = 'rgba(206,198,182,0.08)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(160, 232); ctx.quadraticCurveTo(151, 268, 154, 296); ctx.stroke();
  }

  function drawForearmHandLeft(ctx) {
    // Exposed forearm with elbow taper.
    ctx.fillStyle = skinFill(ctx);
    ctx.beginPath();
    ctx.moveTo(153, 315);
    ctx.bezierCurveTo(146, 334, 141, 354, 139, 377);
    ctx.lineTo(161, 381);
    ctx.bezierCurveTo(163, 356, 169, 335, 177, 314);
    ctx.closePath(); ctx.fill(); outline(ctx, 2.1);
    ctx.strokeStyle = 'rgba(74,54,39,0.22)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(160, 322); ctx.quadraticCurveTo(151, 347, 149, 373); ctx.stroke();
    // Elbow crease.
    ctx.beginPath(); ctx.moveTo(153, 322); ctx.quadraticCurveTo(160, 326, 169, 321); ctx.stroke();
    drawHandLeft(ctx);
  }

  function drawArmLeft(ctx, reach) {
    reach = clamp(reach || 0, 0, 1);
    if (reach < 0.001) {
      drawSleeveLeft(ctx);
      drawForearmHandLeft(ctx);
      return;
    }
    // During the struggle the upper arm swings inward and the forearm folds
    // up so both hands claw at the rope around the neck.
    var shoulder = [184, 226], elbow = [153, 315];
    ctx.save();
    ctx.translate(shoulder[0], shoulder[1]);
    ctx.rotate(-0.78 * reach);
    ctx.translate(-shoulder[0], -shoulder[1]);
    drawSleeveLeft(ctx);
    ctx.save();
    ctx.translate(elbow[0], elbow[1]);
    ctx.rotate(-2.23 * reach);
    ctx.translate(-elbow[0], -elbow[1]);
    drawForearmHandLeft(ctx);
    ctx.restore();
    ctx.restore();
  }

  function mirroredPart(ctx, side, fn) {
    ctx.save();
    if (side === -1) { ctx.translate(W, 0); ctx.scale(-1, 1); }
    fn(ctx);
    ctx.restore();
  }

  /* ── Torso ──────────────────────────────────────────────────── */
  function drawTorso(ctx) {
    // Undershirt at the collar.
    ctx.fillStyle = '#b6a78e';
    ctx.beginPath(); ctx.moveTo(221, 207); ctx.lineTo(240, 253); ctx.lineTo(259, 207); ctx.closePath(); ctx.fill();

    // Main shirt.
    ctx.fillStyle = clothFill(ctx, '#3b3a3e', '#1b1b1e');
    ctx.beginPath();
    ctx.moveTo(197, 360);
    ctx.bezierCurveTo(184, 322, 176, 258, 182, 225);
    ctx.bezierCurveTo(188, 211, 210, 205, 240, 205);
    ctx.bezierCurveTo(270, 205, 292, 211, 298, 225);
    ctx.bezierCurveTo(304, 258, 296, 322, 283, 360);
    ctx.bezierCurveTo(274, 377, 206, 377, 197, 360);
    ctx.closePath(); ctx.fill(); outline(ctx, 2.6);

    // Waistcoat panels.
    [1, -1].forEach(function (side) {
      mirroredPart(ctx, side, function () {
        ctx.fillStyle = 'rgba(12,12,14,0.44)';
        ctx.beginPath();
        ctx.moveTo(196, 220); ctx.lineTo(235, 250);
        ctx.bezierCurveTo(231, 288, 230, 330, 232, 356);
        ctx.lineTo(200, 356);
        ctx.bezierCurveTo(192, 320, 187, 262, 196, 220);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(190,181,164,0.1)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(199, 224); ctx.bezierCurveTo(191, 270, 194, 320, 202, 352); ctx.stroke();
      });
    });

    // Collar points.
    [1, -1].forEach(function (side) {
      mirroredPart(ctx, side, function () {
        ctx.fillStyle = '#262529';
        ctx.beginPath(); ctx.moveTo(221, 207); ctx.lineTo(240, 209); ctx.lineTo(232, 232); ctx.closePath();
        ctx.fill(); outline(ctx, 1.4);
      });
    });

    // Buttons and front seam.
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(240, 252); ctx.lineTo(240, 350); ctx.stroke();
    [266, 290, 314, 338].forEach(function (y) {
      ctx.fillStyle = '#8d836e';
      ctx.beginPath(); ctx.arc(240, y, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.beginPath(); ctx.arc(240.8, y + 0.6, 1, 0, Math.PI * 2); ctx.fill();
    });

    // Fabric folds.
    ctx.strokeStyle = 'rgba(212,204,188,0.055)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(210, 262); ctx.quadraticCurveTo(214, 304, 208, 344); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(270, 262); ctx.quadraticCurveTo(266, 304, 272, 344); ctx.stroke();

    // Belt and buckle.
    ctx.fillStyle = '#171516'; ctx.fillRect(194, 350, 92, 16);
    ctx.strokeStyle = '#0b0a0b'; ctx.lineWidth = 1.5; ctx.strokeRect(194, 350, 92, 16);
    ctx.fillStyle = '#8d7b5b'; ctx.fillRect(227, 349, 26, 18);
    ctx.fillStyle = '#1a1919'; ctx.fillRect(231, 353, 18, 10);
    ctx.strokeStyle = 'rgba(222,206,169,0.35)'; ctx.lineWidth = 1;
    ctx.strokeRect(227, 349, 26, 18);
  }

  /* ── Head and face ──────────────────────────────────────────── */
  function drawHead(ctx, dead, win, blink, struggle) {
    struggle = struggle || 0;
    ctx.save();
    ctx.translate(240, 208);
    ctx.rotate(-0.045 + dead * 0.085 - win * 0.02 + struggle * 0.02);
    ctx.translate(-240, -208);

    // Neck.
    ctx.fillStyle = skinFill(ctx);
    ctx.beginPath();
    ctx.moveTo(224, 188); ctx.lineTo(256, 188); ctx.lineTo(254, 216); ctx.lineTo(226, 216);
    ctx.closePath(); ctx.fill(); outline(ctx, 2.2);
    ctx.strokeStyle = 'rgba(72,52,38,0.3)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(228, 207); ctx.quadraticCurveTo(240, 214, 252, 207); ctx.stroke();

    // Ears.
    ctx.fillStyle = '#a88e70';
    ctx.beginPath(); ctx.ellipse(207, 166, 8, 13, -0.12, 0, Math.PI * 2); ctx.fill(); outline(ctx, 1.8);
    ctx.beginPath(); ctx.ellipse(273, 166, 8, 13, 0.12, 0, Math.PI * 2); ctx.fill(); outline(ctx, 1.8);
    ctx.strokeStyle = 'rgba(70,50,36,0.4)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(206, 166, 4, 0.6, 5.5); ctx.stroke();
    ctx.beginPath(); ctx.arc(274, 166, 4, 3.7, 8.5); ctx.stroke();

    // Face silhouette.
    ctx.fillStyle = skinFill(ctx);
    ctx.beginPath();
    ctx.moveTo(240, 124);
    ctx.bezierCurveTo(258, 124, 271, 136, 272, 155);
    ctx.bezierCurveTo(274, 174, 267, 190, 253, 199);
    ctx.bezierCurveTo(247, 203, 233, 203, 227, 199);
    ctx.bezierCurveTo(213, 190, 206, 174, 208, 155);
    ctx.bezierCurveTo(209, 136, 222, 124, 240, 124);
    ctx.closePath(); ctx.fill(); outline(ctx, 2.4);

    // Cheek and jaw shading.
    ctx.fillStyle = 'rgba(80,58,42,0.12)';
    ctx.beginPath(); ctx.ellipse(224, 179, 13, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(256, 179, 13, 12, 0, 0, Math.PI * 2); ctx.fill();

    // Hair, short and uneven.
    ctx.fillStyle = '#1d1b1c';
    ctx.beginPath();
    ctx.moveTo(207, 158);
    ctx.bezierCurveTo(205, 133, 220, 120, 240, 120);
    ctx.bezierCurveTo(261, 120, 275, 134, 273, 158);
    ctx.bezierCurveTo(268, 148, 265, 144, 260, 141);
    ctx.lineTo(255, 150); ctx.lineTo(250, 138); ctx.lineTo(244, 147);
    ctx.lineTo(238, 137); ctx.lineTo(232, 148); ctx.lineTo(226, 139);
    ctx.lineTo(220, 149); ctx.lineTo(214, 143);
    ctx.closePath(); ctx.fill(); outline(ctx, 1.8);
    ctx.strokeStyle = 'rgba(158,145,128,0.16)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(219, 137); ctx.quadraticCurveTo(238, 126, 259, 137); ctx.stroke();

    // Brows — pulled up while he fights for air.
    var lift = struggle * 4.5;
    ctx.strokeStyle = '#2b2421'; ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.moveTo(221, 154 + dead * 2 - lift); ctx.quadraticCurveTo(229, 150 + dead * 2 - lift, 238, 153 + dead * 2 - lift); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(242, 153 + dead * 2 - lift); ctx.quadraticCurveTo(251, 150 + dead * 2 - lift, 259, 154 + dead * 2 - lift); ctx.stroke();

    // Eyes — wide during the struggle, then closed for good.
    var closed = dead > 0.55 || blink;
    var eyeOpen = 1 + struggle * 0.45;
    if (closed) {
      ctx.strokeStyle = '#3a2c25'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(221, 164); ctx.quadraticCurveTo(229, 168, 238, 164); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(242, 164); ctx.quadraticCurveTo(251, 168, 259, 164); ctx.stroke();
    } else {
      [229, 251].forEach(function (ex) {
        ctx.fillStyle = '#ded4c3';
        ctx.beginPath();
        ctx.moveTo(ex - 8, 163);
        ctx.quadraticCurveTo(ex, 163 - 7 * eyeOpen, ex + 8, 163);
        ctx.quadraticCurveTo(ex, 163 + 6 * eyeOpen, ex - 8, 163);
        ctx.closePath(); ctx.fill(); outline(ctx, 1.3);
        ctx.fillStyle = '#5d5042';
        ctx.beginPath(); ctx.arc(ex, 163, 3.5 - struggle * 0.9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#100e0e';
        ctx.beginPath(); ctx.arc(ex, 163, 1.9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath(); ctx.arc(ex - 1.2, 161.8, 0.8, 0, Math.PI * 2); ctx.fill();
      });
      ctx.strokeStyle = '#2a221e'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(221, 162); ctx.quadraticCurveTo(229, 157, 237, 162); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(243, 162); ctx.quadraticCurveTo(251, 157, 259, 162); ctx.stroke();
    }

    // Nose.
    ctx.strokeStyle = 'rgba(76,55,40,0.55)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(240, 161); ctx.quadraticCurveTo(236, 178, 234, 180);
    ctx.quadraticCurveTo(240, 184, 246, 180); ctx.stroke();
    ctx.fillStyle = 'rgba(60,42,31,0.45)';
    ctx.beginPath(); ctx.ellipse(236, 180, 1.5, 1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(244, 180, 1.5, 1, 0, 0, Math.PI * 2); ctx.fill();

    // Mouth: neutral, relieved, open wide while struggling, then slack.
    var opened = Math.max(dead, struggle * 0.85);
    if (opened > 0.05) {
      ctx.fillStyle = '#2b1414';
      ctx.beginPath(); ctx.ellipse(240, 191 + opened * 1.5, 8 + opened * 2, 3.5 + opened * 3.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4b2a24'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = 'rgba(178,160,140,0.55)';
      ctx.beginPath(); ctx.rect(234 - opened, 188 + opened * 1.5, 12 + opened * 2, 1.6); ctx.fill();
    } else if (win > 0.05) {
      ctx.strokeStyle = '#5e3b31'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(231, 188); ctx.quadraticCurveTo(240, 194 + win * 2, 249, 188); ctx.stroke();
    } else {
      ctx.strokeStyle = '#69473b'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(232, 190); ctx.quadraticCurveTo(240, 192, 248, 190); ctx.stroke();
    }

    // Stubble along the jaw.
    ctx.fillStyle = 'rgba(40,32,29,0.2)';
    for (var i = 0; i < 22; i++) {
      var a = (i / 22) * Math.PI;
      var x = 240 + Math.cos(a) * 26;
      var y = 188 + Math.sin(a) * 11;
      ctx.fillRect(x, y, 1.2, 1.2);
    }
    ctx.restore();
  }

  function droplet(ctx, x, y, scale) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + 3 * scale, y + 4 * scale, x + 2.6 * scale, y + 7 * scale, x, y + 7 * scale);
    ctx.bezierCurveTo(x - 2.6 * scale, y + 7 * scale, x - 3 * scale, y + 4 * scale, x, y);
    ctx.fill();
  }

  function drawBlood(ctx, t) {
    // The flow begins only after the struggling stops.
    if (t < 2.45) return;
    var age = t - 2.45;
    var a = clamp(age / 0.5, 0, 1) * (1 - clamp((age - 12) / 6, 0, 1) * 0.6);
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    // A thin stream from the mouth and a stain at each corner.
    ctx.strokeStyle = 'rgba(108,23,23,' + (0.85 * a) + ')'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(240, 195); ctx.bezierCurveTo(239, 203, 242, 210, 238, 220); ctx.stroke();
    ctx.strokeStyle = 'rgba(158,43,40,' + (0.35 * a) + ')'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(239, 196); ctx.quadraticCurveTo(238, 207, 237, 216); ctx.stroke();
    ctx.fillStyle = 'rgba(104,22,22,' + (0.75 * a) + ')';
    ctx.beginPath(); ctx.ellipse(232, 192, 4.2, 2.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(248, 192, 4.2, 2.4, 0, 0, Math.PI * 2); ctx.fill();

    // Heavier drops falling from the chin onto the collar.
    ctx.fillStyle = 'rgba(116,26,26,' + (0.9 * a) + ')';
    for (var i = 0; i < 6; i++) {
      var cycle = (age - 0.12 - i * 0.24) % 1.75;
      if (cycle < 0) continue;
      var y = 198 + cycle * 64;
      var x = 236 + i * 1.5 + Math.sin(cycle * 3.5 + i) * 2;
      droplet(ctx, x, y, 0.85 + (i % 3) * 0.18);
    }
    ctx.fillStyle = 'rgba(94,20,20,' + (0.6 * a) + ')';
    ctx.beginPath(); ctx.ellipse(233, 220, 8, 4, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(248, 220, 7, 3.5, 0.2, 0, Math.PI * 2); ctx.fill();

    // Two dark-red tracks from the eyes down over the cheeks.
    [[229, -1], [251, 1]].forEach(function (eye, idx) {
      var ex = eye[0], side = eye[1];
      ctx.strokeStyle = 'rgba(116,26,26,' + (0.82 * a) + ')'; ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(ex, 165);
      ctx.bezierCurveTo(ex + side * 2, 175, ex + side * 5, 186, ex + side * 2, 199);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(166,47,43,' + (0.35 * a) + ')'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(ex - 0.8, 167); ctx.quadraticCurveTo(ex + side * 2, 183, ex + side * 1, 194); ctx.stroke();
      ctx.fillStyle = 'rgba(105,22,22,' + (0.8 * a) + ')';
      ctx.beginPath(); ctx.ellipse(ex + side * 2, 199, 4.2, 2.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(116,26,26,' + (0.85 * a) + ')';
      for (var j = 0; j < 3; j++) {
        var cyc = (age - 0.2 - j * 0.32 - idx * 0.15) % 1.9;
        if (cyc < 0) continue;
        droplet(ctx, ex + side * 2 + Math.sin(cyc * 3) * 1.5, 200 + cyc * 55, 0.8);
      }
    });
    ctx.restore();
  }

  function drawWinGlow(ctx, amount, t) {
    var pulse = 0.8 + Math.sin(t * 2) * 0.12;
    var g = ctx.createRadialGradient(240, 280, 20, 240, 280, 240);
    g.addColorStop(0, 'rgba(206,178,116,' + (0.13 * amount * pulse) + ')');
    g.addColorStop(1, 'rgba(206,178,116,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 90, W, 470);
    ctx.fillStyle = 'rgba(222,208,174,' + (0.2 * amount) + ')';
    for (var i = 0; i < 18; i++) {
      var seed = (i * 7919) % 997;
      var x = 90 + (seed / 997) * 300 + Math.sin(t + i) * 8;
      var y = 640 - ((t * (12 + i % 4 * 5) + seed) % 540);
      ctx.beginPath(); ctx.arc(x, y, 1 + i % 2, 0, Math.PI * 2); ctx.fill();
    }
  }

  function partAlpha(view, key, now) {
    if (!has(view.revealedParts, key)) return 0;
    var start = view.partAnims[key];
    if (start == null) return 1;
    return ease((now - start) / 520);
  }

  function withPart(ctx, view, key, now, fn) {
    var p = partAlpha(view, key, now);
    if (p <= 0) return;
    var raw = view.partAnims[key] == null ? 1 : clamp((now - view.partAnims[key]) / 520, 0, 1);
    var c = CENTERS[key];
    ctx.save();
    ctx.globalAlpha = p;
    ctx.translate(c[0], c[1] + (1 - p) * 15);
    ctx.scale(0.97 + 0.03 * p, 0.97 + 0.03 * p);
    ctx.translate(-c[0], -c[1]);
    fn();
    ctx.restore();
    if (raw < 1) {
      var g = ctx.createRadialGradient(c[0], c[1], 2, c[0], c[1], 70);
      g.addColorStop(0, 'rgba(222,204,166,' + (0.22 * (1 - raw)) + ')');
      g.addColorStop(1, 'rgba(222,204,166,0)');
      ctx.fillStyle = g; ctx.fillRect(c[0] - 70, c[1] - 70, 140, 140);
    }
  }

  function drawScene(canvas, view, now) {
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    var lost = view.phase === 'lose';
    var won = view.phase === 'win';
    var since = lost && view.endAt ? (now - view.endAt) / 1000 : 0;
    // 0.35–2.7s: frantic struggle. After that: limp, slow sway, blood.
    var struggle = lost ? clamp((since - 0.35) / 0.45, 0, 1) * clamp((2.7 - since) / 0.45, 0, 1) : 0;
    var dead = lost ? clamp((since - 2.45) / 0.55, 0, 1) : 0;
    var winAmt = won && view.endAt ? clamp((now - view.endAt) / 900, 0, 1) : 0;
    var darkness = lost ? clamp(since / 3.2, 0, 1) * 0.5 : 0;

    drawBackground(ctx, now / 1000, 0);
    drawGallows(ctx);

    var sway = 0, bobX = 0, bobY = 0;
    if (lost) {
      var ramp = clamp(since / 1.4, 0, 1);
      var slow = Math.sin(since * 1.85) * 0.03 * ramp * (1 - struggle * 0.7);
      var flap = (Math.sin(since * 8.5) * 0.055 + Math.sin(since * 13.7) * 0.018) * struggle;
      var palp = (Math.sin(since * 37) * 0.006 + Math.sin(since * 23) * 0.004) * struggle;
      sway = slow + flap + palp;
      bobX = Math.sin(since * 17) * 3 * struggle;
      bobY = (Math.sin(since * 9.5) * 5 + Math.sin(since * 21) * 2) * struggle + dead * 6;
    } else {
      sway = Math.sin(now / 2700) * 0.0035;
    }

    ctx.save();
    ctx.translate(240, 99); ctx.rotate(sway); ctx.translate(-240, -99);

    if (winAmt > 0) drawWinGlow(ctx, winAmt, now / 1000);

    // The rope stays attached to the beam and stretches as he pulls against it.
    withPart(ctx, view, 'rope', now, function () {
      ctx.save();
      ctx.translate(240, 99); ctx.scale(1, 1 + 0.05 * struggle); ctx.translate(-240, -99);
      drawRope(ctx);
      ctx.restore();
    });

    // Only the body jerks and bobs; the rope keeps its anchor.
    ctx.save();
    ctx.translate(bobX, bobY);
    var reach = struggle * (0.88 + 0.12 * Math.sin(since * 18)) * (1 - dead);

    withPart(ctx, view, 'leftLeg', now, function () { mirroredPart(ctx, 1, drawLegLeft); });
    withPart(ctx, view, 'rightLeg', now, function () { mirroredPart(ctx, -1, drawLegLeft); });
    withPart(ctx, view, 'torso', now, function () { drawTorso(ctx); });
    withPart(ctx, view, 'leftArm', now, function () { mirroredPart(ctx, 1, function (c) { drawArmLeft(c, reach); }); });
    withPart(ctx, view, 'rightArm', now, function () { mirroredPart(ctx, -1, function (c) { drawArmLeft(c, reach); }); });
    withPart(ctx, view, 'head', now, function () { drawHead(ctx, dead, winAmt, false, struggle); });
    drawBlood(ctx, since);
    ctx.restore();
    ctx.restore();

    // Vignette and the final fade to near-black.
    var vg = ctx.createRadialGradient(240, 300, 130, 240, 300, 400);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.72)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    if (darkness > 0) { ctx.fillStyle = 'rgba(3,3,4,' + darkness + ')'; ctx.fillRect(0, 0, W, H); }
  }

  global.HangmanArt = { drawScene: drawScene, WIDTH: W, HEIGHT: H };
})(window);
