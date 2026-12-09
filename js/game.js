/* HANGMAN — game state, rules, interface and persistence.
   State is kept separate from the canvas rendering in art.js. */
(function () {
  'use strict';

  var DIFFICULTIES = {
    easy: {
      label: 'EASY', mistakes: 7, hints: 3,
      stages: [['head'], ['torso'], ['leftArm'], ['rightArm'], ['leftLeg'], ['rightLeg'], ['rope']]
    },
    normal: {
      label: 'NORMAL', mistakes: 6, hints: 1,
      stages: [['head'], ['torso'], ['leftArm', 'rightArm'], ['leftLeg'], ['rightLeg'], ['rope']]
    },
    hard: {
      label: 'HARD', mistakes: 5, hints: 0,
      stages: [['head'], ['torso'], ['leftArm', 'rightArm'], ['leftLeg', 'rightLeg'], ['rope']]
    }
  };

  var STORE = { settings: 'hangman.settings.v1', stats: 'hangman.stats.v1' };
  var DEFAULT_SETTINGS = { difficulty: 'normal', category: 'all', volume: 0.7, muted: false };
  var DEFAULT_STATS = { wins: 0, losses: 0, streak: 0, bestStreak: 0, fastest: {} };

  function load(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return Object.assign({}, fallback);
      var parsed = JSON.parse(raw);
      return (parsed && typeof parsed === 'object') ? Object.assign({}, fallback, parsed) : Object.assign({}, fallback);
    } catch (err) { return Object.assign({}, fallback); }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) { /* private mode */ }
  }

  var settings = load(STORE.settings, DEFAULT_SETTINGS);
  var stats = load(STORE.stats, DEFAULT_STATS);
  if (!DIFFICULTIES[settings.difficulty]) settings.difficulty = 'normal';
  if (typeof settings.volume !== 'number') settings.volume = 0.7;
  settings.muted = !!settings.muted;

  var recent = {};
  var timers = [];
  var paused = false;
  var screen = 'menu';
  var round = null;
  var lastFrame = 0;

  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('scene');
  var keyboard = $('keyboard');
  var wordEl = $('word');
  var messageEl = $('message');
  var pipsEl = $('attempt-pips');
  var pauseOverlay = $('pause-overlay');
  var endOverlay = $('end-overlay');

  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

  function showScreen(name) {
    screen = name;
    document.querySelectorAll('.screen').forEach(function (el) {
      el.classList.toggle('active', el.getAttribute('data-screen') === name);
    });
    if (name !== 'game') { paused = false; pauseOverlay.hidden = true; }
  }

  function syncSettingsUI() {
    document.querySelectorAll('.difficulty-card').forEach(function (el) {
      el.classList.toggle('selected', el.getAttribute('data-difficulty') === settings.difficulty);
    });
    document.querySelectorAll('.category-chip').forEach(function (el) {
      el.classList.toggle('selected', el.getAttribute('data-category') === settings.category);
    });
    $('mute-toggle').setAttribute('aria-checked', String(!settings.muted));
    $('volume').value = String(Math.round(settings.volume * 100));
    $('volume-value').textContent = Math.round(settings.volume * 100) + '%';
    HangmanAudio.setVolume(settings.volume);
    HangmanAudio.setMuted(settings.muted);
  }

  function updateMenuStats() {
    $('stat-wins').textContent = stats.wins || 0;
    $('stat-streak').textContent = stats.bestStreak || 0;
    $('stat-rounds').textContent = (stats.wins || 0) + (stats.losses || 0);
  }

  function buildMenus() {
    var grid = $('category-grid');
    var names = ['all'].concat(HangmanWords.categories);
    names.forEach(function (name) {
      var btn = document.createElement('button');
      btn.className = 'category-chip';
      btn.setAttribute('data-category', name);
      btn.textContent = name === 'all' ? 'All Categories' : name;
      btn.addEventListener('click', function () {
        settings.category = name;
        save(STORE.settings, settings);
        syncSettingsUI();
        HangmanAudio.play('click');
      });
      grid.appendChild(btn);
    });

    var rows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
    rows.forEach(function (row) {
      var line = document.createElement('div');
      line.className = 'key-row';
      row.split('').forEach(function (letter) {
        var key = document.createElement('button');
        key.className = 'key';
        key.type = 'button';
        key.dataset.key = letter;
        key.setAttribute('aria-label', 'Guess letter ' + letter);
        key.textContent = letter;
        key.addEventListener('click', function () { guess(letter); });
        line.appendChild(key);
      });
      keyboard.appendChild(line);
    });
  }

  function setMessage(text, kind) {
    messageEl.textContent = text || '\u00a0';
    messageEl.className = 'message' + (kind ? ' ' + kind : '');
  }

  function renderWord(animateIndex) {
    wordEl.innerHTML = '';
    for (var i = 0; i < round.word.length; i++) {
      var slot = document.createElement('span');
      slot.className = 'slot';
      var letter = round.word[i];
      if (round.revealed[i]) {
        slot.textContent = letter;
        slot.classList.add('filled');
        if (i === animateIndex) {
          slot.classList.add('pop');
          later(function (el) { el.classList.remove('pop'); }.bind(null, slot), 520);
        }
      }
      wordEl.appendChild(slot);
    }
    wordEl.style.setProperty('--slots', round.word.length);
  }

  function renderAttempts() {
    var cfg = DIFFICULTIES[round.difficulty];
    var left = cfg.mistakes - round.wrong;
    $('attempt-count').textContent = String(left);
    pipsEl.innerHTML = '';
    for (var i = 0; i < cfg.mistakes; i++) {
      var pip = document.createElement('span');
      pip.className = 'pip' + (i < round.wrong ? ' spent' : '');
      pipsEl.appendChild(pip);
    }
    $('hint-count').textContent = String(round.hints);
    $('btn-hint').disabled = round.hints <= 0 || round.phase !== 'playing';
  }

  function renderKeyboard() {
    keyboard.querySelectorAll('.key').forEach(function (key) {
      var letter = key.dataset.key;
      var used = !!round.guessed[letter];
      key.classList.toggle('correct', used && round.word.indexOf(letter) >= 0);
      key.classList.toggle('wrong', used && round.word.indexOf(letter) < 0);
      key.disabled = used || round.phase !== 'playing' || paused;
    });
    keyboard.classList.toggle('locked', round.phase !== 'playing' || paused);
  }

  function flashKey(letter) {
    var key = keyboard.querySelector('[data-key="' + letter + '"]');
    if (!key) return;
    key.classList.remove('nudge');
    void key.offsetWidth;
    key.classList.add('nudge');
    later(function () { key.classList.remove('nudge'); }, 360);
  }

  function startRound() {
    clearTimers();
    var cfg = DIFFICULTIES[settings.difficulty];
    var pick = HangmanWords.pickWord(settings.category, settings.difficulty, recent);
    recent[pick.word] = true;
    var keys = Object.keys(recent);
    while (keys.length > 6) { delete recent[keys.shift()]; }

    round = {
      word: pick.word,
      category: pick.category,
      difficulty: settings.difficulty,
      guessed: {}, revealed: {},
      wrong: 0,
      hints: cfg.hints,
      phase: 'playing',
      endAt: 0,
      elapsed: 0,
      revealedParts: {},
      partAnims: {}
    };

    paused = false;
    pauseOverlay.hidden = true;
    endOverlay.hidden = true;
    $('meta-category').textContent = pick.category.toUpperCase();
    $('meta-difficulty').textContent = cfg.label;
    $('stage-caption').textContent = 'THE FIGURE IS INCOMPLETE';
    setMessage('Guess a letter to begin.', '');
    renderWord(-1);
    renderAttempts();
    renderKeyboard();
    showScreen('game');
    HangmanAudio.unlock();
    HangmanAudio.play('select');
  }

  function revealParts() {
    var cfg = DIFFICULTIES[round.difficulty];
    var parts = cfg.stages[round.wrong - 1] || [];
    var now = performance.now();
    parts.forEach(function (part) {
      round.revealedParts[part] = true;
      round.partAnims[part] = now;
    });
  }

  function allRevealed() {
    for (var i = 0; i < round.word.length; i++) if (!round.revealed[i]) return false;
    return true;
  }

  function finish(won) {
    if (round.phase !== 'playing') return;
    round.phase = won ? 'win' : 'lose';
    round.endAt = performance.now();
    stats.fastest = stats.fastest || {};

    if (won) {
      stats.wins = (stats.wins || 0) + 1;
      stats.streak = (stats.streak || 0) + 1;
      stats.bestStreak = Math.max(stats.bestStreak || 0, stats.streak);
      var seconds = Math.max(1, Math.round(round.elapsed / 1000));
      var key = round.difficulty;
      if (!stats.fastest[key] || seconds < stats.fastest[key]) stats.fastest[key] = seconds;
      HangmanAudio.play('win');
      setMessage('The word is complete.', 'good');
      $('stage-caption').textContent = 'YOU SURVIVED THE ROUND';
      later(showEnd, 850);
    } else {
      stats.losses = (stats.losses || 0) + 1;
      stats.streak = 0;
      HangmanAudio.play('lose');
      setMessage('The figure is complete.', 'bad');
      $('stage-caption').textContent = 'THE FIGURE IS COMPLETE';
      later(function () { HangmanAudio.play('strain'); }, 380);
      later(function () { HangmanAudio.play('defeat'); }, 520);
      later(function () { HangmanAudio.play('death'); }, 2450);
      later(function () {
        $('stage-caption').textContent = 'THE FIGURE HANGS STILL';
        setMessage('Silence.', 'bad');
      }, 2650);
      later(showEnd, 4600);
    }
    save(STORE.stats, stats);
    updateMenuStats();
    renderKeyboard();
  }

  function guess(letter, asHint) {
    if (!round || screen !== 'game' || paused || round.phase !== 'playing') return;
    if (!/^[A-Z]$/.test(letter)) return;

    if (!asHint && round.guessed[letter]) {
      HangmanAudio.play('duplicate');
      flashKey(letter);
      setMessage(letter + ' was already guessed.', '');
      return;
    }

    round.guessed[letter] = true;
    var occurrences = [];
    for (var i = 0; i < round.word.length; i++) {
      if (round.word[i] === letter && !round.revealed[i]) {
        round.revealed[i] = true;
        occurrences.push(i);
      }
    }

    if (occurrences.length) {
      HangmanAudio.play(asHint ? 'hint' : 'correct');
      renderWord(occurrences[0]);
      setMessage(occurrences.length === 1 ? 'Correct — one letter revealed.' : 'Correct — ' + occurrences.length + ' letters revealed.', 'good');
      if (allRevealed()) finish(true);
    } else {
      round.wrong++;
      revealParts();
      HangmanAudio.play('wrong');
      later(function () { HangmanAudio.play('reveal'); }, 140);
      var cfg = DIFFICULTIES[round.difficulty];
      var left = cfg.mistakes - round.wrong;
      setMessage(left > 0 ? 'No. The figure shifts — ' + left + ' mistakes remain.' : 'No. The figure is complete.', 'bad');
      if (round.wrong >= cfg.mistakes) finish(false);
    }
    renderAttempts();
    renderKeyboard();
  }

  function useHint() {
    if (!round || round.phase !== 'playing' || paused || round.hints <= 0) return;
    var candidates = [];
    for (var i = 0; i < round.word.length; i++) {
      var letter = round.word[i];
      if (!round.revealed[i] && candidates.indexOf(letter) < 0) candidates.push(letter);
    }
    if (!candidates.length) return;
    round.hints--;
    guess(candidates[Math.floor(Math.random() * candidates.length)], true);
  }

  function togglePause(force) {
    if (!round || round.phase !== 'playing' || !endOverlay.hidden) return;
    paused = typeof force === 'boolean' ? force : !paused;
    pauseOverlay.hidden = !paused;
    HangmanAudio.play('click');
    renderKeyboard();
  }

  function showEnd() {
    if (!round) return;
    var won = round.phase === 'win';
    $('end-eyebrow').textContent = won ? 'ROUND COMPLETE' : 'ROUND LOST';
    $('end-title').textContent = won ? 'You Survived' : 'The Figure Hung';
    $('end-text').textContent = won ? 'You found the word before the last piece fell.' : 'The word you missed was';
    $('end-word').textContent = round.word;
    var secs = Math.max(1, Math.round(round.elapsed / 1000));
    if (won) {
      var best = stats.fastest[round.difficulty];
      $('end-detail').textContent = 'Solved in ' + secs + 's · ' + DIFFICULTIES[round.difficulty].label + ' · ' + round.category + (best === secs ? ' · New best time' : '');
    } else {
      $('end-detail').textContent = DIFFICULTIES[round.difficulty].label + ' · ' + round.category + ' · ' + round.wrong + ' mistakes';
    }
    endOverlay.hidden = false;
    $('end-replay').focus();
  }

  function goMenu() {
    clearTimers();
    round = null;
    endOverlay.hidden = true;
    pauseOverlay.hidden = true;
    updateMenuStats();
    showScreen('menu');
    HangmanAudio.play('click');
  }

  function bind() {
    $('menu-play').addEventListener('click', function () { HangmanAudio.unlock(); startRound(); });

    var fsBtn = $('menu-fullscreen');
    if (fsBtn) {
      var getFsEl = function () {
        return document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement || null;
      };
      var syncFsBtn = function () {
        var active = !!getFsEl();
        fsBtn.textContent = active ? 'Exit Full Screen' : 'Full Screen';
        fsBtn.setAttribute('aria-pressed', String(active));
      };
      fsBtn.addEventListener('click', function () {
        HangmanAudio.unlock();
        HangmanAudio.play('click');
        if (!getFsEl()) {
          var el = document.documentElement;
          var req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
          if (req) {
            Promise.resolve(req.call(el)).catch(function () { /* blocked by browser */ });
          }
        } else {
          var exit = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
          if (exit) {
            Promise.resolve(exit.call(document)).catch(function () { /* ignore */ });
          }
        }
      });
      document.addEventListener('fullscreenchange', syncFsBtn);
      document.addEventListener('webkitfullscreenchange', syncFsBtn);
      syncFsBtn();
    }

    $('howto-play').addEventListener('click', startRound);
    $('difficulty-continue').addEventListener('click', startRound);
    $('categories-continue').addEventListener('click', startRound);

    document.querySelectorAll('[data-goto]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        HangmanAudio.unlock();
        HangmanAudio.play('click');
        showScreen(btn.getAttribute('data-goto'));
      });
    });

    document.querySelectorAll('.difficulty-card').forEach(function (card) {
      card.addEventListener('click', function () {
        settings.difficulty = card.getAttribute('data-difficulty');
        save(STORE.settings, settings);
        syncSettingsUI();
        HangmanAudio.play('click');
      });
    });

    $('mute-toggle').addEventListener('click', function () {
      settings.muted = !settings.muted;
      save(STORE.settings, settings);
      syncSettingsUI();
      if (!settings.muted) HangmanAudio.play('click');
    });
    $('volume').addEventListener('input', function (e) {
      settings.volume = Number(e.target.value) / 100;
      $('volume-value').textContent = e.target.value + '%';
      save(STORE.settings, settings);
      HangmanAudio.setVolume(settings.volume);
    });
    $('volume').addEventListener('change', function () { HangmanAudio.play('select'); });
    $('sound-test').addEventListener('click', function () { HangmanAudio.unlock(); HangmanAudio.play('correct'); });

    $('btn-back').addEventListener('click', goMenu);
    $('btn-restart').addEventListener('click', startRound);
    $('btn-pause').addEventListener('click', function () { togglePause(); });
    $('btn-hint').addEventListener('click', useHint);
    $('pause-resume').addEventListener('click', function () { togglePause(false); });
    $('pause-restart').addEventListener('click', startRound);
    $('pause-menu').addEventListener('click', goMenu);
    $('end-replay').addEventListener('click', startRound);
    $('end-menu').addEventListener('click', goMenu);

    document.addEventListener('keydown', function (e) {
      if (screen !== 'game' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (endOverlay.hidden) togglePause();
        return;
      }
      if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        guess(e.key.toUpperCase());
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && screen === 'game' && round && round.phase === 'playing' && endOverlay.hidden) togglePause(true);
    });
  }

  function loop(now) {
    if (lastFrame && screen === 'game' && round && round.phase === 'playing' && !paused) {
      round.elapsed += Math.min(now - lastFrame, 120);
    }
    lastFrame = now;
    if (screen === 'game' && round) {
      HangmanArt.drawScene(canvas, {
        revealedParts: round.revealedParts,
        partAnims: round.partAnims,
        phase: round.phase,
        endAt: round.endAt
      }, now);
    }
    requestAnimationFrame(loop);
  }

  buildMenus();
  bind();
  syncSettingsUI();
  updateMenuStats();
  showScreen('menu');
  requestAnimationFrame(loop);
})();
