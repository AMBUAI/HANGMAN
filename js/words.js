/* HANGMAN — built-in word dictionary. Words contain A–Z only. */
(function (global) {
  'use strict';

  var WORDS = {
    Animals: {
      easy: ['CAT', 'DOG', 'COW', 'GOAT', 'FROG', 'BEAR', 'WOLF', 'LION', 'TIGER', 'DUCK', 'SHEEP', 'HORSE', 'MOUSE', 'SNAKE', 'ZEBRA', 'BIRD', 'FISH'],
      normal: ['PANTHER', 'GIRAFFE', 'CROCODILE', 'OCTOPUS', 'KANGAROO', 'BUFFALO', 'LEOPARD', 'TURTLE', 'RAVEN', 'FALCON', 'WALRUS', 'LEMUR', 'HERON', 'BADGER', 'PIGEON'],
      hard: ['CHIMPANZEE', 'RHINOCEROS', 'PORCUPINE', 'FLAMINGO', 'PENGUIN', 'AXOLOTL', 'NARWHAL', 'MEERKAT', 'ARMADILLO', 'HIPPOPOTAMUS', 'CATERPILLAR', 'SQUIRREL', 'MAGPIE', 'GECKO']
    },
    Nature: {
      easy: ['SUN', 'RAIN', 'TREE', 'WIND', 'STONE', 'CLOUD', 'LEAF', 'BEACH', 'STORM', 'OCEAN', 'RIVER', 'FOREST', 'MOON', 'SAND'],
      normal: ['THUNDER', 'VALLEY', 'DESERT', 'GLACIER', 'CANYON', 'MEADOW', 'BREEZE', 'LAGOON', 'TUNDRA', 'JUNGLE', 'SHORE', 'HILLS'],
      hard: ['AURORA', 'HURRICANE', 'WATERFALL', 'SAVANNAH', 'PENINSULA', 'ICEBERG', 'VOLCANO', 'EARTHQUAKE', 'LIGHTNING', 'DISTRIBUTARY', 'MONSOON', 'TERRAIN']
    },
    Objects: {
      easy: ['BOOK', 'CHAIR', 'TABLE', 'LAMP', 'CLOCK', 'KEYS', 'DOOR', 'BAG', 'HAT', 'CUP', 'PHONE', 'BED', 'PEN', 'BOX'],
      normal: ['LANTERN', 'MIRROR', 'PIANO', 'UMBRELLA', 'CRATE', 'SATCHEL', 'CANDLE', 'COMPASS', 'BRUSH', 'KETTLE', 'SHELF', 'BUCKET'],
      hard: ['TELESCOPE', 'TYPEWRITER', 'CHANDELIER', 'KEYBOARD', 'MECHANISM', 'BOOKCASE', 'HOURGLASS', 'INCUBATOR', 'SAFETYPIN', 'CLOCKWORK', 'PENDULUM']
    },
    Science: {
      easy: ['ATOM', 'CELL', 'STAR', 'MOON', 'ACID', 'GENE', 'IRON', 'WAVE', 'GASES', 'BONE', 'NEON', 'HEAT'],
      normal: ['NEUTRON', 'PARTICLE', 'GALAXY', 'ORBIT', 'MOLECULE', 'GRAVITY', 'CHEMIST', 'PLANET', 'VIRUS', 'CRYSTAL', 'PROTON', 'FUNGUS'],
      hard: ['QUANTUM', 'ELECTRON', 'MICROSCOPE', 'PHOTOSYNTHESIS', 'NEUROLOGY', 'BIOSPHERE', 'CHEMISTRY', 'ABSORPTION', 'RESONANCE', 'EVOLUTION']
    },
    Technology: {
      easy: ['RADIO', 'MODEM', 'CHIP', 'CABLE', 'SCREEN', 'MOUSE', 'CAMERA', 'DRONE', 'DISK', 'WIRE'],
      normal: ['NETWORK', 'SERVER', 'BROWSER', 'CIRCUIT', 'ROBOT', 'SENSOR', 'SATELLITE', 'SOFTWARE', 'STORAGE', 'PROCESS'],
      hard: ['ALGORITHM', 'FIREWALL', 'BLOCKCHAIN', 'MAINFRAME', 'TRANSISTOR', 'TELEMETRY', 'BANDWIDTH', 'ENCRYPTION', 'PROGRAMMER']
    },
    Movies: {
      easy: ['FILM', 'STAR', 'MOVIE', 'ACTOR', 'CINEMA', 'SCREEN', 'DRAMA', 'COMEDY', 'HERO', 'SCENE', 'TRAILER', 'POSTER'],
      normal: ['PREMIERE', 'DIRECTOR', 'STUDIO', 'GENRE', 'SEQUEL', 'REMAKE', 'ACTRESS', 'THEATER', 'FESTIVAL', 'SCRIPT', 'COSTUME', 'BACKSTAGE'],
      hard: ['CINEMATOGRAPHY', 'PRODUCTION', 'ANIMATION', 'BLOCKBUSTER', 'SOUNDTRACK', 'MELODRAMA', 'MONOCHROME', 'STEADYCAM', 'AUTEUR', 'MATINEE', 'DOCUMENTARY']
    },
    'General Knowledge': {
      easy: ['HOUSE', 'ROAD', 'CITY', 'MAP', 'FLAG', 'MUSIC', 'KING', 'GAME', 'LETTER', 'PARTY', 'GARDEN', 'STORY'],
      normal: ['MARKET', 'JOURNEY', 'FESTIVAL', 'LIBRARY', 'MEMORY', 'MYSTERY', 'CASTLE', 'BRIDGE', 'HARBOR', 'VILLAGE', 'PALACE', 'TEMPLE'],
      hard: ['ARCHITECT', 'CELEBRATION', 'LANDSCAPE', 'ADVENTURE', 'TRADITION', 'PHILOSOPHY', 'HERITAGE', 'REVOLUTION', 'CIVILIZATION', 'LEGENDARY']
    }
  };

  var CATEGORIES = Object.keys(WORDS);

  function pickWord(category, difficulty, exclude) {
    var pools = [];
    var names = (category && category !== 'all') ? [category] : CATEGORIES;
    var levels = difficulty === 'hard' ? ['hard', 'normal'] : difficulty === 'easy' ? ['easy', 'normal'] : ['normal', 'easy', 'hard'];

    levels.forEach(function (level) {
      names.forEach(function (name) {
        var list = WORDS[name] && WORDS[name][level];
        if (list && list.length) pools = pools.concat(list.map(function (w) { return { word: w, category: name }; }));
      });
    });

    if (!pools.length) {
      pools = names.reduce(function (acc, name) {
        return acc.concat((WORDS[name].easy || []).map(function (w) { return { word: w, category: name }; }));
      }, []);
    }

    var fresh = pools.filter(function (item) { return !exclude[item.word]; });
    var pool = fresh.length ? fresh : pools;
    var choice = pool[Math.floor(Math.random() * pool.length)];
    return { word: choice.word, category: choice.category };
  }

  global.HangmanWords = { words: WORDS, categories: CATEGORIES, pickWord: pickWord };
})(window);
