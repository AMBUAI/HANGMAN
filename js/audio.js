/* HANGMAN — synthesized atmospheric sound effects. No audio files required. */
(function (global) {
  'use strict';

  var ctx = null;
  var master = null;
  var muted = false;
  var volume = 0.7;

  function ensure() {
    if (muted) return false;
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return false;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = volume * 0.65;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
    return true;
  }

  function tone(freq, duration, type, gain, delay, endFreq) {
    if (!ensure()) return;
    var t0 = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + Math.min(0.025, duration * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + duration + 0.02);
  }

  function noise(duration, gain, filterFreq, delay) {
    if (!ensure()) return;
    var t0 = ctx.currentTime + (delay || 0);
    var length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    var buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 900;
    var g = ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter); filter.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + duration);
  }

  var sounds = {
    click: function () { tone(420, 0.06, 'triangle', 0.035); },
    select: function () { tone(590, 0.11, 'sine', 0.055, 0, 760); },
    correct: function () { tone(660, 0.18, 'sine', 0.07); tone(990, 0.24, 'sine', 0.035, 0.06); },
    wrong: function () { tone(150, 0.28, 'triangle', 0.09, 0, 90); noise(0.16, 0.035, 420); },
    reveal: function () { noise(0.42, 0.055, 700); tone(96, 0.5, 'sine', 0.055, 0, 70); },
    win: function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.5, 'sine', 0.05, i * 0.11); }); },
    lose: function () { tone(196, 1.1, 'sawtooth', 0.035, 0, 62); noise(0.9, 0.05, 300, 0.1); },
    defeat: function () { tone(72, 1.8, 'sine', 0.06, 0, 48); noise(1.4, 0.03, 240, 0.25); },
    strain: function () {
      noise(1.9, 0.06, 1100);
      tone(108, 1.7, 'triangle', 0.022, 0, 150);
      [0.05, 0.46, 0.92, 1.46].forEach(function (d, i) {
        var gain = 0.058 - i * 0.008;
        tone(54, 0.11, 'sine', gain, d, 36);
        tone(46, 0.13, 'sine', gain * 0.72, d + 0.13, 32);
      });
    },
    death: function () { tone(84, 0.9, 'sine', 0.075, 0, 42); noise(0.5, 0.045, 360); },
    hint: function () { tone(880, 0.16, 'triangle', 0.045); tone(1170, 0.22, 'sine', 0.03, 0.08); },
    duplicate: function () { tone(210, 0.09, 'square', 0.02); }
  };

  global.HangmanAudio = {
    play: function (name) { if (sounds[name]) sounds[name](); },
    setVolume: function (v) { volume = Math.max(0, Math.min(1, v)); if (master) master.gain.value = volume * 0.65; },
    setMuted: function (m) { muted = !!m; if (muted && ctx && ctx.state === 'suspended') return; if (!muted) ensure(); },
    unlock: function () { ensure(); }
  };
})(window);
