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
  function drawRope(ctx, tension, stretchPx, gripPullX, bloodAmt) {
    tension = tension || 0;
    stretchPx = stretchPx || 0;
    gripPullX = gripPullX || 0;
    bloodAmt = bloodAmt || 0;
    var bottomY = 199 + stretchPx;
    var curveX = 2 * (1 - clamp(tension, 0, 1));
    var midPull = gripPullX;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#4c4335'; ctx.lineWidth = 10 - tension * 0.6;
    ctx.beginPath(); ctx.moveTo(240, 103); ctx.bezierCurveTo(240 - curveX + midPull, 124, 240 + curveX, 166, 240, bottomY); ctx.stroke();
    ctx.strokeStyle = '#9d8f72'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(238, 103); ctx.bezierCurveTo(238 - curveX + midPull, 124, 238 + curveX, 166, 238, bottomY); ctx.stroke();
    ctx.strokeStyle = 'rgba(28,23,18,0.7)'; ctx.lineWidth = 1.5;
    for (var y = 112; y < bottomY - 3; y += 9) {
      var pullBias = y < 145 ? midPull * (1 - Math.abs(y - 122) / 30) : 0;
      var x = 239 + pullBias + Math.sin(y * 0.08) * (1.5 - tension * 0.9);
      ctx.beginPath(); ctx.moveTo(x - 4, y - 3); ctx.lineTo(x + 4, y + 3); ctx.stroke();
    }
    // Blood smeared onto the upper rope where his hand claws and slips.
    if (bloodAmt > 0.02) {
      ctx.strokeStyle = 'rgba(116,18,18,' + (0.72 * bloodAmt) + ')';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(239 + midPull * 0.6, 114); ctx.lineTo(239 + midPull * 0.3, 131); ctx.stroke();
    }
    // Back loop of the noose behind the neck.
    var knotY = bottomY + 4;
    ctx.strokeStyle = '#6f624c'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(240, knotY, 17, 7, 0, Math.PI, Math.PI * 2); ctx.stroke();
  }

  function drawFrontNoose(ctx, stretchPx, bloodAmt) {
    stretchPx = stretchPx || 0;
    bloodAmt = bloodAmt || 0;
    var knotY = 203 + stretchPx;
    ctx.save();
    ctx.lineCap = 'round';
    // Front loop tightly cinching the neck.
    ctx.strokeStyle = '#8a7b60'; ctx.lineWidth = 6.2;
    ctx.beginPath(); ctx.ellipse(240, knotY, 17, 7, 0, 0, Math.PI); ctx.stroke();
    ctx.strokeStyle = '#5c513e'; ctx.lineWidth = 5.2;
    ctx.beginPath(); ctx.moveTo(247, knotY + 2); ctx.quadraticCurveTo(259, knotY + 13, 252, knotY + 29); ctx.stroke();
    ctx.strokeStyle = '#a19478'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(240, knotY - 1, 16, 6, 0, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke();
    // Soaked crimson stain on the noose knot from the lacerated neck.
    if (bloodAmt > 0.02) {
      ctx.strokeStyle = 'rgba(112,18,18,' + (0.78 * bloodAmt) + ')'; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.ellipse(240, knotY + 1, 16, 6.2, 0, 0.15, Math.PI - 0.15); ctx.stroke();
      ctx.strokeStyle = 'rgba(96,14,14,' + (0.65 * bloodAmt) + ')'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(248, knotY + 4); ctx.quadraticCurveTo(257, knotY + 13, 252, knotY + 24); ctx.stroke();
    }
    ctx.restore();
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

  function drawLegLeft(ctx, hipAngle, kneeAngle, bootAngle) {
    hipAngle = hipAngle || 0;
    kneeAngle = kneeAngle || 0;
    bootAngle = bootAngle || 0;

    if (Math.abs(hipAngle) < 0.001 && Math.abs(kneeAngle) < 0.001 && Math.abs(bootAngle) < 0.001) {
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
      return;
    }

    ctx.save();
    ctx.translate(216, 366);
    ctx.rotate(hipAngle);
    ctx.translate(-216, -366);

    // Thigh down to rounded knee cap.
    ctx.fillStyle = clothFill(ctx, '#444348', '#222226');
    ctx.beginPath();
    ctx.moveTo(202, 364);
    ctx.bezierCurveTo(196, 400, 195, 436, 194, 468);
    ctx.quadraticCurveTo(208, 477, 222, 468);
    ctx.bezierCurveTo(227, 435, 231, 398, 233, 366);
    ctx.closePath(); ctx.fill(); outline(ctx, 2.2);

    ctx.strokeStyle = 'rgba(0,0,0,0.26)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(222, 372); ctx.bezierCurveTo(218, 405, 214, 436, 211, 463); ctx.stroke();
    ctx.strokeStyle = 'rgba(205,199,186,0.07)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(203, 380); ctx.bezierCurveTo(200, 412, 198, 440, 196, 463); ctx.stroke();

    // Articulated calf + boot from the knee joint.
    ctx.save();
    ctx.translate(208, 466);
    ctx.rotate(kneeAngle);
    ctx.translate(-208, -466);

    ctx.fillStyle = clothFill(ctx, '#444348', '#222226');
    ctx.beginPath();
    ctx.moveTo(194, 465);
    ctx.quadraticCurveTo(208, 457, 222, 465);
    ctx.bezierCurveTo(219, 495, 217, 528, 215, 559);
    ctx.lineTo(187, 557);
    ctx.bezierCurveTo(190, 530, 192, 498, 194, 465);
    ctx.closePath(); ctx.fill(); outline(ctx, 2.2);

    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(211, 472); ctx.bezierCurveTo(209, 500, 207, 526, 205, 548); ctx.stroke();
    ctx.strokeStyle = 'rgba(205,199,186,0.07)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(197, 472); ctx.bezierCurveTo(196, 502, 195, 528, 193, 548); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.32)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(195, 466); ctx.quadraticCurveTo(208, 472, 221, 466); ctx.stroke();

    ctx.save();
    ctx.translate(202, 553);
    ctx.rotate(bootAngle);
    ctx.translate(-202, -553);
    drawBootLeft(ctx);
    ctx.restore();

    ctx.restore();
    ctx.restore();
  }

  /* ── Arms and hands ─────────────────────────────────────────── */
  function drawHandLeft(ctx, clench, bloodAmt, handTremor) {
    clench = clamp(clench || 0, 0, 1);
    bloodAmt = clamp(bloodAmt || 0, 0, 1);
    handTremor = handTremor || 0;
    ctx.save();
    ctx.translate(149, 392); ctx.rotate(0.06 - clench * 0.16 + handTremor);
    ctx.fillStyle = skinFill(ctx);
    // Palm.
    ctx.beginPath();
    ctx.moveTo(-11, -8);
    ctx.bezierCurveTo(-15, 0, -13, 12, -7, 17);
    ctx.bezierCurveTo(-2, 21, 7, 20, 10, 15);
    ctx.bezierCurveTo(14, 9, 13, -1, 10, -8);
    ctx.closePath(); ctx.fill(); outline(ctx, 2);

    // Blood smear on palm/knuckles from clawing the neck and hemp rope.
    if (bloodAmt > 0.02) {
      ctx.fillStyle = 'rgba(116,18,18,' + (0.65 * bloodAmt) + ')';
      ctx.beginPath(); ctx.ellipse(0, 9, 8.5, 6.5, 0.15, 0, Math.PI * 2); ctx.fill();
    }

    // Fingers, curling hard inward when clawing or spasming.
    var flex = 1 - clench * 0.42;
    var fingers = [[-10, 14, 5, 21 * flex], [-4, 16, 5, 25 * flex], [2, 16, 5, 23 * flex], [8, 14, 5, 18 * flex]];
    fingers.forEach(function (f) {
      capsule(ctx, f[0], f[1], f[2], f[3], 2.4); ctx.fill(); outline(ctx, 1.7);
      if (bloodAmt > 0.02) {
        ctx.fillStyle = 'rgba(124,18,18,' + (0.82 * bloodAmt) + ')';
        capsule(ctx, f[0] + 0.5, f[1] + f[3] * 0.45, f[2] - 1, f[3] * 0.52, 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(226,209,183,0.35)';
      capsule(ctx, f[0] + 1, f[1] + 2, f[2] - 2, Math.max(2, 4 * flex), 1.5); ctx.fill();
      ctx.fillStyle = skinFill(ctx);
    });
    // Thumb.
    ctx.beginPath();
    ctx.moveTo(-10, -3); ctx.bezierCurveTo(-19, 3, -21, 12, -16, 16);
    ctx.bezierCurveTo(-13, 17, -11, 11, -8, 6); ctx.closePath();
    ctx.fill(); outline(ctx, 1.8);
    if (bloodAmt > 0.02) {
      ctx.fillStyle = 'rgba(122,18,18,' + (0.75 * bloodAmt) + ')';
      ctx.beginPath(); ctx.arc(-15, 12, 3.2, 0, Math.PI * 2); ctx.fill();
    }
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

  function drawForearmHandLeft(ctx, clench, bloodAmt, handTremor) {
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
    drawHandLeft(ctx, clench, bloodAmt, handTremor);
  }

  function drawArmLeft(ctx, reach, elbowBias, shoulderSway, shoulderY, targetShoulder, targetElbow, clenchAmt, bloodAmt, handTremor) {
    reach = clamp(reach || 0, 0, 1.15);
    elbowBias = elbowBias || 0;
    shoulderSway = shoulderSway || 0;
    shoulderY = shoulderY || 0;
    targetShoulder = targetShoulder != null ? targetShoulder : -0.78;
    targetElbow = targetElbow != null ? targetElbow : -2.23;
    clenchAmt = clenchAmt != null ? clenchAmt : clamp(reach, 0, 1) * 0.9;

    if (reach < 0.001 && Math.abs(shoulderSway) < 0.001 && Math.abs(shoulderY) < 0.01 && (bloodAmt || 0) < 0.01) {
      drawSleeveLeft(ctx);
      drawForearmHandLeft(ctx, 0, 0, 0);
      return;
    }
    var shoulder = [184, 226];
    var elbow = [153, 315];
    ctx.save();
    ctx.translate(0, shoulderY);
    ctx.translate(shoulder[0], shoulder[1]);
    ctx.rotate(targetShoulder * reach + shoulderSway);
    ctx.translate(-shoulder[0], -shoulder[1]);
    drawSleeveLeft(ctx);
    ctx.save();
    ctx.translate(elbow[0], elbow[1]);
    ctx.rotate(targetElbow * reach + elbowBias);
    ctx.translate(-elbow[0], -elbow[1]);
    drawForearmHandLeft(ctx, clenchAmt, bloodAmt, handTremor);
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
  function drawTorso(ctx, chestHeave, pulse, shoulderY, bloodAmt) {
    chestHeave = chestHeave || 0;
    pulse = pulse || 0;
    shoulderY = shoulderY || 0;
    bloodAmt = clamp(bloodAmt || 0, 0, 1);

    ctx.save();
    // Subtle chest expansion & shoulder shrug during gasping/palpitation,
    // anchored at the waist so the belt stays aligned with the hips.
    if (Math.abs(chestHeave) > 0.001 || Math.abs(pulse) > 0.001 || Math.abs(shoulderY) > 0.01) {
      var sx = 1 + chestHeave * 0.035 + pulse * 0.016;
      var sy = 1 + chestHeave * 0.022 - shoulderY * 0.004;
      ctx.translate(240, 358);
      ctx.scale(sx, sy);
      ctx.translate(-240, -358);
    }

    // Undershirt at the collar.
    ctx.fillStyle = '#b6a78e';
    ctx.beginPath(); ctx.moveTo(221, 207); ctx.lineTo(240, 253); ctx.lineTo(259, 207); ctx.closePath(); ctx.fill();

    // Heavy blood soaking down into the pale undershirt from the neck & mouth.
    if (bloodAmt > 0.02) {
      ctx.fillStyle = 'rgba(110,16,18,' + (0.86 * bloodAmt) + ')';
      ctx.beginPath();
      ctx.moveTo(222, 207);
      ctx.bezierCurveTo(225, 226, 231, 240, 240, 253);
      ctx.bezierCurveTo(249, 239, 254, 224, 258, 207);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(84,12,14,' + (0.7 * bloodAmt) + ')';
      ctx.beginPath();
      ctx.ellipse(239, 226, 11 * bloodAmt, 16 * bloodAmt, 0.08, 0, Math.PI * 2); ctx.fill();
    }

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

    // Dark blood streaks running down the front of the waistcoat & shirt.
    if (bloodAmt > 0.15) {
      var chestBlood = clamp((bloodAmt - 0.15) / 0.85, 0, 1);
      ctx.strokeStyle = 'rgba(98,14,16,' + (0.78 * chestBlood) + ')';
      ctx.lineCap = 'round';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(239, 252); ctx.bezierCurveTo(237, 278, 241, 306, 237, 252 + 88 * chestBlood); ctx.stroke();
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(246, 246); ctx.bezierCurveTo(249, 270, 244, 294, 247, 246 + 68 * chestBlood); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(231, 242); ctx.bezierCurveTo(228, 265, 232, 286, 229, 242 + 60 * chestBlood); ctx.stroke();
    }

    // Subtle localized heartbeat/palpitation impulse under the left waistcoat.
    if (pulse > 0.02) {
      var hg = ctx.createRadialGradient(223, 276, 1, 223, 276, 22);
      hg.addColorStop(0, 'rgba(220,208,185,' + (0.14 * pulse) + ')');
      hg.addColorStop(1, 'rgba(220,208,185,0)');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.ellipse(223, 276, 22, 18, -0.15, 0, Math.PI * 2); ctx.fill();
    }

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
      ctx.beginPath(); ctx.arc(240, y + (pulse > 0.2 && y < 300 ? -pulse * 0.8 : 0), 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.beginPath(); ctx.arc(240.8, y + 0.6, 1, 0, Math.PI * 2); ctx.fill();
    });

    // Fabric folds (sharpening slightly as the chest strains).
    ctx.strokeStyle = 'rgba(212,204,188,' + (0.055 + chestHeave * 0.045) + ')'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(210, 262); ctx.quadraticCurveTo(214 - chestHeave * 3, 304, 208, 344); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(270, 262); ctx.quadraticCurveTo(266 + chestHeave * 3, 304, 272, 344); ctx.stroke();

    // Belt and buckle.
    ctx.fillStyle = '#171516'; ctx.fillRect(194, 350, 92, 16);
    ctx.strokeStyle = '#0b0a0b'; ctx.lineWidth = 1.5; ctx.strokeRect(194, 350, 92, 16);
    ctx.fillStyle = '#8d7b5b'; ctx.fillRect(227, 349, 26, 18);
    ctx.fillStyle = '#1a1919'; ctx.fillRect(231, 353, 18, 10);
    ctx.strokeStyle = 'rgba(222,206,169,0.35)'; ctx.lineWidth = 1;
    ctx.strokeRect(227, 349, 26, 18);
    ctx.restore();
  }

  /* ── Head and face ──────────────────────────────────────────── */
  function drawHead(ctx, dead, win, blink, struggle, headTilt, jawStrain, asphyxia, bloodAmt, eyeJitterX, eyeJitterY) {
    struggle = struggle || 0;
    headTilt = headTilt || 0;
    jawStrain = jawStrain || 0;
    asphyxia = clamp(asphyxia || 0, 0, 1);
    bloodAmt = clamp(bloodAmt || 0, 0, 1);
    eyeJitterX = eyeJitterX || 0;
    eyeJitterY = eyeJitterY || 0;
    ctx.save();
    ctx.translate(240, 208);
    ctx.rotate(-0.045 + dead * 0.13 - win * 0.02 + headTilt);
    ctx.translate(-240, -208);

    // Neck (with tensed sternocleidomastoid cords & bruised ligature laceration).
    ctx.fillStyle = skinFill(ctx);
    ctx.beginPath();
    ctx.moveTo(224, 188); ctx.lineTo(256, 188); ctx.lineTo(254, 216); ctx.lineTo(226, 216);
    ctx.closePath(); ctx.fill(); outline(ctx, 2.2);
    if (asphyxia > 0.02) {
      ctx.fillStyle = 'rgba(92,26,34,' + (0.34 * asphyxia) + ')';
      ctx.fillRect(225, 190, 30, 25);
    }
    if (struggle > 0.05) {
      ctx.strokeStyle = 'rgba(72,38,34,' + (0.52 * struggle) + ')'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(230, 193); ctx.quadraticCurveTo(235, 204, 232, 214); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(250, 193); ctx.quadraticCurveTo(245, 204, 248, 214); ctx.stroke();
    }
    // Raw ligature burn & bleeding around the noose groove.
    if (bloodAmt > 0.02 || asphyxia > 0.15) {
      var wound = Math.max(asphyxia * 0.7, bloodAmt);
      ctx.strokeStyle = 'rgba(92,16,18,' + (0.85 * wound) + ')'; ctx.lineWidth = 4.2;
      ctx.beginPath(); ctx.moveTo(225, 205); ctx.quadraticCurveTo(240, 212, 255, 205); ctx.stroke();
      if (bloodAmt > 0.05) {
        ctx.strokeStyle = 'rgba(130,20,20,' + (0.85 * bloodAmt) + ')'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(231, 208); ctx.lineTo(230, 216); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(244, 209); ctx.lineTo(245, 216); ctx.stroke();
      }
    }
    ctx.strokeStyle = 'rgba(72,52,38,0.3)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(228, 207); ctx.quadraticCurveTo(240, 214, 252, 207); ctx.stroke();

    // Ears.
    ctx.fillStyle = '#a88e70';
    ctx.beginPath(); ctx.ellipse(207, 166, 8, 13, -0.12, 0, Math.PI * 2); ctx.fill(); outline(ctx, 1.8);
    ctx.beginPath(); ctx.ellipse(273, 166, 8, 13, 0.12, 0, Math.PI * 2); ctx.fill(); outline(ctx, 1.8);
    if (asphyxia > 0.05) {
      ctx.fillStyle = 'rgba(104,26,34,' + (0.38 * asphyxia) + ')';
      ctx.beginPath(); ctx.ellipse(207, 166, 7, 12, -0.12, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(273, 166, 7, 12, 0.12, 0, Math.PI * 2); ctx.fill();
    }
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
    ctx.closePath(); ctx.fill();

    // Congested dark purple-red asphyxiation flush & sunken shadows.
    if (asphyxia > 0.02) {
      var flush = ctx.createRadialGradient(240, 168, 6, 240, 166, 44);
      flush.addColorStop(0, 'rgba(98,26,34,' + (0.36 * asphyxia) + ')');
      flush.addColorStop(0.7, 'rgba(76,20,30,' + (0.44 * asphyxia) + ')');
      flush.addColorStop(1, 'rgba(56,16,24,' + (0.28 * asphyxia) + ')');
      ctx.fillStyle = flush;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(240, 124);
    ctx.bezierCurveTo(258, 124, 271, 136, 272, 155);
    ctx.bezierCurveTo(274, 174, 267, 190, 253, 199);
    ctx.bezierCurveTo(247, 203, 233, 203, 227, 199);
    ctx.bezierCurveTo(213, 190, 206, 174, 208, 155);
    ctx.bezierCurveTo(209, 136, 222, 124, 240, 124);
    ctx.closePath(); outline(ctx, 2.4);

    // Cheek and jaw shading (deepening as blood drains/pools).
    ctx.fillStyle = 'rgba(80,58,42,' + (0.12 + asphyxia * 0.14) + ')';
    ctx.beginPath(); ctx.ellipse(224, 179, 13, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(256, 179, 13, 12, 0, 0, Math.PI * 2); ctx.fill();

    // Bulging temple/forehead veins under extreme blood pressure.
    if (asphyxia > 0.1) {
      ctx.strokeStyle = 'rgba(86,28,36,' + (0.48 * asphyxia) + ')'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(216, 146); ctx.quadraticCurveTo(220, 151, 218, 157); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(264, 146); ctx.quadraticCurveTo(260, 151, 262, 157); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(234, 141); ctx.quadraticCurveTo(238, 147, 236, 151); ctx.stroke();
    }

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

    // Brows — pulled up tightly in terror while choking.
    var lift = struggle * 5.2;
    ctx.strokeStyle = '#2b2421'; ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.moveTo(221, 154 + dead * 2 - lift); ctx.quadraticCurveTo(229, 150 + dead * 2 - lift, 238, 153 + dead * 2 - lift); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(242, 153 + dead * 2 - lift); ctx.quadraticCurveTo(251, 150 + dead * 2 - lift, 259, 154 + dead * 2 - lift); ctx.stroke();

    // Eyes — bulging, bloodshot and darting during struggle, then sunken/half-shut or closed.
    var closed = dead > 0.65 || blink;
    var eyeOpen = 1 + struggle * 0.65;
    if (closed) {
      // Dark bruised eyelids when dead.
      ctx.fillStyle = 'rgba(72,26,30,' + (0.45 * dead) + ')';
      ctx.beginPath(); ctx.ellipse(229, 164, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(251, 164, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#322020'; ctx.lineWidth = 2.3;
      ctx.beginPath(); ctx.moveTo(221, 164); ctx.quadraticCurveTo(229, 168, 238, 164); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(242, 164); ctx.quadraticCurveTo(251, 168, 259, 164); ctx.stroke();
    } else {
      [229, 251].forEach(function (ex) {
        ctx.fillStyle = asphyxia > 0.2 ? '#dfcbbd' : '#ded4c3';
        ctx.beginPath();
        ctx.moveTo(ex - 8, 163);
        ctx.quadraticCurveTo(ex, 163 - 7 * eyeOpen, ex + 8, 163);
        ctx.quadraticCurveTo(ex, 163 + 6 * eyeOpen, ex - 8, 163);
        ctx.closePath(); ctx.fill();
        // Bloodshot capillaries across the sclera.
        if (asphyxia > 0.08) {
          ctx.strokeStyle = 'rgba(154,24,26,' + (0.72 * asphyxia) + ')'; ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(ex - 7, 163); ctx.lineTo(ex - 3, 162); ctx.lineTo(ex - 5, 165); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(ex + 7, 163); ctx.lineTo(ex + 3, 164); ctx.lineTo(ex + 4, 161); ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(ex - 8, 163);
        ctx.quadraticCurveTo(ex, 163 - 7 * eyeOpen, ex + 8, 163);
        ctx.quadraticCurveTo(ex, 163 + 6 * eyeOpen, ex - 8, 163);
        ctx.closePath(); outline(ctx, 1.3);

        var px = ex + eyeJitterX;
        var py = 163 + eyeJitterY;
        ctx.fillStyle = '#5d5042';
        ctx.beginPath(); ctx.arc(px, py, 3.5 - struggle * 1.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#100e0e';
        ctx.beginPath(); ctx.arc(px, py, 1.8 - struggle * 0.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath(); ctx.arc(px - 1.1, py - 1.1, 0.7, 0, Math.PI * 2); ctx.fill();
      });
      ctx.strokeStyle = '#2a221e'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(221, 162); ctx.quadraticCurveTo(229, 157 - struggle * 2, 237, 162); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(243, 162); ctx.quadraticCurveTo(251, 157 - struggle * 2, 259, 162); ctx.stroke();
    }

    // Nose.
    ctx.strokeStyle = 'rgba(76,55,40,0.55)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(240, 161); ctx.quadraticCurveTo(236, 178, 234, 180);
    ctx.quadraticCurveTo(240, 184, 246, 180); ctx.stroke();
    ctx.fillStyle = 'rgba(60,42,31,0.45)';
    ctx.beginPath(); ctx.ellipse(236, 180, 1.5, 1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(244, 180, 1.5, 1, 0, 0, Math.PI * 2); ctx.fill();

    // Mouth: gaping in silent asphyxiation, dark blood pooling inside, then slack.
    var opened = Math.max(dead * 0.95, struggle * 0.8 + jawStrain * 0.3);
    if (opened > 0.05) {
      ctx.fillStyle = '#230d0f';
      ctx.beginPath(); ctx.ellipse(240, 191 + opened * 1.6, 8 + opened * 2.5, 3.4 + opened * 3.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = asphyxia > 0.2 ? '#4d1f24' : '#4b2a24'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = 'rgba(178,160,140,0.5)';
      ctx.beginPath(); ctx.rect(234 - opened, 188 + opened * 1.5, 12 + opened * 2, 1.6); ctx.fill();
      if (bloodAmt > 0.08) {
        ctx.fillStyle = 'rgba(118,16,18,' + (0.85 * bloodAmt) + ')';
        ctx.beginPath(); ctx.ellipse(240, 194 + opened * 1.8, 6, 2.2, 0, 0, Math.PI * 2); ctx.fill();
      }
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
    // Begins seeping from mouth/neck during late struggle (0.9s), ruptures heavily by 2.2s.
    if (t < 0.9) return;
    var early = clamp((t - 0.9) / 1.1, 0, 1);
    var rupture = clamp((t - 2.15) / 0.55, 0, 1);
    var a = Math.max(early * 0.55, rupture) * (1 - clamp((t - 15) / 7, 0, 1) * 0.45);
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    // Thick crimson tracks from the mouth corners & chin down onto the neck/collar.
    ctx.strokeStyle = 'rgba(112,16,18,' + (0.92 * a) + ')'; ctx.lineWidth = 3.8;
    ctx.beginPath(); ctx.moveTo(240, 195); ctx.bezierCurveTo(239, 203, 242, 211, 238, 224); ctx.stroke();
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(232, 193); ctx.bezierCurveTo(230, 201, 233, 209, 231, 218); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(248, 193); ctx.bezierCurveTo(250, 201, 247, 210, 249, 220); ctx.stroke();
    ctx.strokeStyle = 'rgba(164,34,32,' + (0.4 * a) + ')'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(239, 196); ctx.quadraticCurveTo(238, 208, 237, 219); ctx.stroke();
    ctx.fillStyle = 'rgba(104,16,18,' + (0.85 * a) + ')';
    ctx.beginPath(); ctx.ellipse(231.5, 192, 4.8, 2.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(248.5, 192, 4.8, 2.8, 0, 0, Math.PI * 2); ctx.fill();

    // Nosebleed tracks from both nostrils into the mouth/chin.
    if (rupture > 0.05) {
      ctx.strokeStyle = 'rgba(116,18,20,' + (0.88 * rupture) + ')'; ctx.lineWidth = 2.3;
      ctx.beginPath(); ctx.moveTo(236, 181); ctx.quadraticCurveTo(235, 186, 237, 191); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(244, 181); ctx.quadraticCurveTo(245, 187, 243, 192); ctx.stroke();
    }

    // Heavy drops falling from chin, torn neck, and slack fingertips down to the floor.
    ctx.fillStyle = 'rgba(118,18,20,' + (0.94 * a) + ')';
    for (var i = 0; i < 8; i++) {
      var cycle = (t - 1.3 - i * 0.27) % 1.45;
      if (cycle < 0) continue;
      var fall = cycle / 1.45;
      var y = 198 + fall * fall * 412;
      var x = 233 + (i % 5) * 3.4 + Math.sin(cycle * 2.5 + i) * 1.4;
      droplet(ctx, x, y, 0.9 + (i % 3) * 0.22);
    }
    if (t > 2.55) {
      // Dripping from the bloodied hanging fingertips once the arms drop limp.
      for (var k = 0; k < 4; k++) {
        var fCycle = (t - 2.55 - k * 0.42) % 1.3;
        if (fCycle < 0) continue;
        var fFall = fCycle / 1.3;
        var fx = k % 2 === 0 ? 150 + (k * 2) : 330 - (k * 2);
        droplet(ctx, fx, 412 + fFall * fFall * 198, 0.85);
      }
    }

    // Thick blood tracks from both eyes down over the cheeks and jaw.
    if (t > 1.65) {
      var eyeAge = clamp((t - 1.65) / 0.7, 0, 1);
      [[229, -1], [251, 1]].forEach(function (eye, idx) {
        var ex = eye[0], side = eye[1];
        ctx.strokeStyle = 'rgba(116,18,20,' + (0.9 * eyeAge * a) + ')'; ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(ex, 165);
        ctx.bezierCurveTo(ex + side * 2, 176, ex + side * 5, 187, ex + side * 2, 201);
        ctx.stroke();
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(ex + side * 4, 166);
        ctx.bezierCurveTo(ex + side * 6, 178, ex + side * 8, 189, ex + side * 5, 198);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(170,40,36,' + (0.38 * eyeAge * a) + ')'; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(ex - 0.8, 167); ctx.quadraticCurveTo(ex + side * 2, 183, ex + side * 1, 196); ctx.stroke();
        ctx.fillStyle = 'rgba(105,16,18,' + (0.85 * eyeAge * a) + ')';
        ctx.beginPath(); ctx.ellipse(ex + side * 2, 200, 4.8, 3, 0, 0, Math.PI * 2); ctx.fill();
      });
    }
    ctx.restore();
  }

  function drawFloorBlood(ctx, since) {
    if (since < 1.9) return;
    var grow = clamp((since - 1.9) / 2.6, 0, 1);
    var poolAlpha = clamp((since - 1.9) / 0.8, 0, 1) * 0.88;
    var rx = 14 + grow * 62;
    var ry = 3 + grow * 11;
    ctx.save();
    var g = ctx.createRadialGradient(240, 616, 2, 240, 616, rx);
    g.addColorStop(0, 'rgba(72,7,9,' + poolAlpha + ')');
    g.addColorStop(0.65, 'rgba(98,12,14,' + (poolAlpha * 0.92) + ')');
    g.addColorStop(1, 'rgba(48,6,8,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(240, 616, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    // Glossy wet rim & splatter droplets on the floor.
    ctx.fillStyle = 'rgba(132,22,24,' + (poolAlpha * 0.55) + ')';
    ctx.beginPath(); ctx.ellipse(235, 614, rx * 0.45, ry * 0.35, -0.05, 0, Math.PI * 2); ctx.fill();
    if (grow > 0.15) {
      ctx.fillStyle = 'rgba(92,12,14,' + (poolAlpha * 0.8) + ')';
      [[-42, 4, 3.2], [38, 3, 2.8], [-22, -5, 2.4], [52, -2, 2.2], [-58, 1, 2.0]].forEach(function (s) {
        if (Math.abs(s[0]) < rx * 1.15) {
          ctx.beginPath(); ctx.ellipse(240 + s[0], 616 + s[1], s[2] * 1.6, s[2] * 0.7, 0, 0, Math.PI * 2); ctx.fill();
        }
      });
    }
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

  function pulseBurst(t, center, width) {
    var d = (t - center) / width;
    return Math.exp(-d * d);
  }

  function heartbeatWave(t, rateHz) {
    // Realistic lub-dub double cardiac peak per cycle.
    var phase = (t * rateHz) % 1;
    var lub = Math.exp(-Math.pow((phase - 0.12) / 0.055, 2));
    var dub = 0.68 * Math.exp(-Math.pow((phase - 0.28) / 0.05, 2));
    return clamp(lub + dub, 0, 1);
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
    var since = lost && view.endAt ? Math.max(0, (now - view.endAt) / 1000) : 0;

    // Physical timeline on defeat:
    // 0.00–0.22s: drop slack & rope snap taut
    // 0.22–2.20s: irregular agonistic struggle bursts + chest/cardiac palpitations
    // 2.20–2.70s: strength fails, limbs fall limp, fading final twitches
    // 2.70s+:     deadweight damped pendulum sway & blood
    var spasmEnv = 0, palpBeat = 0;
    var dropY = 0;
    var ropeAngle = 0, bodyTilt = 0, ropeGripPullX = 0;
    var reachL = 0, reachR = 0, armSwayL = 0, armSwayR = 0, elbowL = 0, elbowR = 0;
    var handTremorL = 0, handTremorR = 0, clenchL = 0, clenchR = 0;
    var hipL = 0, kneeL = 0, bootL = 0, hipR = 0, kneeR = 0, bootR = 0;
    var chestHeave = 0, shoulderY = 0, headTilt = 0, jawStrain = 0;
    var asphyxia = 0, bloodAmt = 0, eyeJitterX = 0, eyeJitterY = 0;

    var dead = lost ? clamp((since - 2.25) / 0.52, 0, 1) : 0;
    var winAmt = won && view.endAt ? clamp((now - view.endAt) / 900, 0, 1) : 0;
    var darkness = lost ? clamp(since / 3.4, 0, 1) * 0.42 : 0;

    if (lost) {
      // 1. Sudden initial drop onto the rope with damped spring rebound.
      if (since < 0.22) {
        var dp = since / 0.22;
        dropY = 10 * dp * dp;
      } else {
        var postDrop = since - 0.22;
        dropY = 10 + Math.exp(-7.5 * postDrop) * Math.sin(20 * postDrop) * 4.5;
      }

      // 2. Organic multi-burst struggle / convulsion curve (irregular, decaying).
      var gateIn = clamp((since - 0.18) / 0.10, 0, 1);
      var gateOut = clamp((2.82 - since) / 0.25, 0, 1);
      spasmEnv = gateIn * gateOut * clamp(
        1.00 * pulseBurst(since, 0.55, 0.27) +
        0.95 * pulseBurst(since, 1.24, 0.29) +
        0.62 * pulseBurst(since, 1.90, 0.24) +
        0.24 * pulseBurst(since, 2.40, 0.14),
        0, 1
      );

      // 3. Chest heaving (panicked gasps) & cardiac palpitation (lub-dub throb).
      var gaspCycle = Math.pow(Math.max(0, Math.sin(since * 5.4 - 0.4)), 2) * 0.65 +
                      Math.pow(Math.max(0, Math.sin(since * 8.6 + 1.1)), 3) * 0.35;
      chestHeave = spasmEnv * clamp(gaspCycle, 0, 1);
      var heartRate = 2.45 - clamp(since / 2.6, 0, 1) * 0.9;
      var heartLife = gateIn * clamp((2.65 - since) / 0.35, 0, 1);
      palpBeat = heartbeatWave(since, heartRate) * heartLife * (0.55 + 0.45 * spasmEnv);

      // Asphyxiation flush builds fast; bleeding ramps from neck/mouth/eyes.
      asphyxia = clamp((since - 0.25) / 1.4, 0, 1);
      bloodAmt = clamp((since - 0.75) / 1.65, 0, 1);

      // Subtle shoulder hunch during strain, then heavy slump when dead.
      shoulderY = -2.8 * chestHeave + dead * 3.5;

      // Rope elongation synced to body weight + pulling up on the rope.
      var tugY = -chestHeave * 2.6 * spasmEnv + dead * 4.0;
      dropY = dropY + tugY;

      // 4. Heavy pendulum swing of the rope from the beam ring + kick impulses.
      var decayAfterDeath = Math.exp(-0.09 * Math.max(0, since - 2.5));
      var pendulum = Math.sin(since * 1.92 - 0.35) * 0.036 * clamp(since / 0.75, 0, 1) * decayAfterDeath;
      var kickImpulse = (Math.sin(since * 4.1) * 0.03 + Math.sin(since * 6.7 + 0.8) * 0.014) * spasmEnv;
      ropeAngle = pendulum + kickImpulse;

      // 5. Secondary body tilt around the noose (double-pendulum lag).
      bodyTilt = -kickImpulse * 0.42 +
                 Math.sin(since * 5.4 + 1.4) * 0.024 * spasmEnv +
                 Math.sin(since * 1.92 - 1.05) * 0.018 * dead * decayAfterDeath;

      // 6. Hands & arms: left arm reaches high onto the vertical rope above the head,
      //    right arm claws directly at the noose knot on the throat, with severe tremors.
      var reachUp = clamp((since - 0.16) / 0.20, 0, 1);
      var armDropP = clamp((since - 2.05) / 0.50, 0, 1);
      var armHold = 1 - Math.pow(armDropP, 1.75);
      var seriousShakeL = Math.sin(since * 33) * 0.052 + Math.sin(since * 47 + 0.9) * 0.028;
      var seriousShakeR = Math.sin(since * 31 + 1.4) * 0.055 + Math.cos(since * 43) * 0.03;

      reachL = reachUp * armHold * clamp(0.95 + 0.06 * Math.sin(since * 8.2), 0, 1.04);
      reachR = reachUp * armHold * clamp(0.98 + 0.07 * Math.sin(since * 7.6 + 1.3), 0, 1.07);
      elbowL = (seriousShakeL + Math.sin(since * 9.5) * 0.11) * spasmEnv * armHold;
      elbowR = (seriousShakeR + Math.sin(since * 8.8 + 1.9) * 0.12) * spasmEnv * armHold;
      handTremorL = (Math.sin(since * 41) * 0.16 + Math.sin(since * 23) * 0.09) * spasmEnv * armHold;
      handTremorR = (Math.sin(since * 39 + 1.1) * 0.18 + Math.cos(since * 27) * 0.10) * spasmEnv * armHold;
      clenchL = clamp((0.68 + 0.32 * Math.sin(since * 11)) * reachUp * armHold, 0, 1);
      clenchR = clamp((0.72 + 0.28 * Math.cos(since * 12.5)) * reachUp * armHold, 0, 1);

      // Upper hand physically yanks the vertical rope slightly left/right while gripping.
      ropeGripPullX = -Math.sin(since * 8.5) * 3.2 * spasmEnv * armHold;

      if (since > 2.45) {
        var limpT = since - 2.45;
        var dropBounce = Math.exp(-2.4 * limpT) * Math.sin(limpT * 5.8) * 0.085;
        armSwayL = dropBounce + ropeAngle * 0.35;
        armSwayR = -dropBounce * 0.85 - ropeAngle * 0.35;
      }

      // 7. Articulated kicking legs (asymmetric hip, knee bend, and downward toe tension).
      var legDecay = since > 2.1 ? Math.exp(-3.4 * (since - 2.1)) : 1;
      var kickWaveL = Math.sin(since * 6.4) * 0.72 + Math.sin(since * 10.3 + 0.6) * 0.28;
      var kickWaveR = Math.sin(since * 6.4 + 2.55) * 0.72 + Math.sin(since * 9.7 + 2.1) * 0.28;
      hipL = clamp(kickWaveL * 0.19, -0.07, 0.21) * spasmEnv * legDecay +
             (since > 2.3 ? Math.exp(-1.9 * (since - 2.3)) * Math.sin((since - 2.3) * 4.8) * 0.03 * legDecay : 0) + dead * 0.025;
      hipR = clamp(kickWaveR * 0.19, -0.07, 0.21) * spasmEnv * legDecay +
             (since > 2.3 ? Math.exp(-1.9 * (since - 2.3)) * Math.sin((since - 2.3) * 4.8 + 0.7) * 0.03 * legDecay : 0) + dead * 0.02;
      kneeL = Math.max(0, (0.36 + 0.28 * Math.sin(since * 7.2 + 0.5)) * spasmEnv * legDecay) + dead * 0.04;
      kneeR = Math.max(0, (0.36 + 0.28 * Math.sin(since * 7.2 + 3.1)) * spasmEnv * legDecay) + dead * 0.04;
      bootL = -(0.24 * spasmEnv + dead * 0.16);
      bootR = -(0.24 * spasmEnv + dead * 0.16);

      // 8. Head strain, choking tilt & frantic pupil jitter.
      headTilt = Math.sin(since * 7.8) * 0.055 * spasmEnv + Math.sin(since * 26) * 0.012 * spasmEnv;
      jawStrain = clamp(chestHeave * 0.85 + palpBeat * 0.35, 0, 1);
      eyeJitterX = Math.sin(since * 23) * 1.1 * spasmEnv;
      eyeJitterY = Math.cos(since * 19) * 0.7 * spasmEnv;
    } else {
      ropeAngle = Math.sin(now / 2700) * 0.0035;
    }

    drawBackground(ctx, now / 1000, 0);
    if (lost) drawFloorBlood(ctx, since);
    drawGallows(ctx);

    ctx.save();
    ctx.translate(240, 99); ctx.rotate(ropeAngle); ctx.translate(-240, -99);

    if (winAmt > 0) drawWinGlow(ctx, winAmt, now / 1000);

    // Back/vertical rope shaft stays attached to the iron ring and stretches with body weight.
    withPart(ctx, view, 'rope', now, function () {
      drawRope(ctx, lost ? clamp((since - 0.12) / 0.12, 0, 1) : 0, dropY, ropeGripPullX, bloodAmt);
    });

    // Body pivots from the noose knot at the neck so rope and neck stay locked.
    var nooseY = 203 + dropY;
    ctx.save();
    ctx.translate(240, nooseY);
    ctx.rotate(bodyTilt);
    ctx.translate(-240, -203);

    withPart(ctx, view, 'leftLeg', now, function () {
      mirroredPart(ctx, 1, function (c) { drawLegLeft(c, hipL, kneeL, bootL); });
    });
    withPart(ctx, view, 'rightLeg', now, function () {
      mirroredPart(ctx, -1, function (c) { drawLegLeft(c, hipR, kneeR, bootR); });
    });
    withPart(ctx, view, 'torso', now, function () {
      drawTorso(ctx, chestHeave, palpBeat, shoulderY, bloodAmt);
    });
    withPart(ctx, view, 'head', now, function () {
      drawHead(ctx, dead, winAmt, false, spasmEnv, headTilt, jawStrain, asphyxia, bloodAmt, eyeJitterX, eyeJitterY);
    });
    // Front noose wraps visibly around the neck in front of the throat.
    withPart(ctx, view, 'rope', now, function () {
      drawFrontNoose(ctx, dropY, bloodAmt);
    });
    // Arms drawn after head & front noose so clawing hands visibly grip the rope & knot.
    withPart(ctx, view, 'leftArm', now, function () {
      mirroredPart(ctx, 1, function (c) {
        drawArmLeft(c, reachL, elbowL, armSwayL, shoulderY, 2.38, 2.02, clenchL, bloodAmt, handTremorL);
      });
    });
    withPart(ctx, view, 'rightArm', now, function () {
      mirroredPart(ctx, -1, function (c) {
        drawArmLeft(c, reachR, elbowR, armSwayR, shoulderY, -0.84, -2.20, clenchR, bloodAmt, handTremorR);
      });
    });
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
