/* ===================== KAKAHA DATA & CONSTANTS (STAGE 3) ===================== */

const USERS = {
  dimas: { name: 'Димас', short: 'Д', emoji: '👑', color: '#4ade80' },
  leha:  { name: 'Лёха',  short: 'Л', emoji: '🧻', color: '#38bdf8' }
};

const TYPE_META = {
  movie:  { icon: '🎬', label: 'Кино' },
  game:   { icon: '🎮', label: 'Игра' },
  series: { icon: '📺', label: 'Сериал' },
  anime:  { icon: '⛩️', label: 'Аниме' }
};

const SLOT_META = {
  movie:        { icon: '🎬', label: 'Фильмы' },
  game:         { icon: '🎮', label: 'Игры' },
  series_anime: { icon: '📺', label: 'Сериалы / Аниме' }
};

const RANKS = [
  { xp: 0,     name: 'Стерильный новичок' },
  { xp: 100,   name: 'Заглянувший в толчок' },
  { xp: 250,   name: 'Ценитель запашка' },
  { xp: 500,   name: 'Ловец коричневых нот' },
  { xp: 900,   name: 'Охотник за черкашами' },
  { xp: 1400,  name: 'Разведчик выгребной ямы' },
  { xp: 2100,  name: 'Мастер жёлтой струи' },
  { xp: 3000,  name: 'Бариста из биотуалета' },
  { xp: 4200,  name: 'Сборщик тёплого урожая' },
  { xp: 5700,  name: 'Кандидат каловых наук' },
  { xp: 7500,  name: 'Рыцарь Обоссанного Грааля' },
  { xp: 10000, name: 'Паломник канализации' },
  { xp: 13500, name: 'Гурман с ершиком' },
  { xp: 17500, name: 'Инквизитор жидкого стула' },
  { xp: 22000, name: 'Пожиратель тёплой классики' },
  { xp: 27000, name: 'Дристающий Ангел' },
  { xp: 32500, name: 'Император Выгребной Ямы' },
  { xp: 38000, name: 'Повелитель Обоссанного Грааля' },
  { xp: 44000, name: 'Абсолютный Калоед' },
  { xp: 50000, name: 'Божество Вечного Дриста' }
];

const MOVIE_GENRES = [
  {id:99,name:'Документалка'},{id:10402,name:'Мюзикл'},{id:10751,name:'Семейный'},
  {id:10749,name:'Мелодрама'},{id:16,name:'Мультфильм'},{id:27,name:'Ужасы'},
  {id:35,name:'Комедия'},{id:18,name:'Драма'},{id:28,name:'Боевик'},{id:878,name:'Фантастика'}
];

const COUNTRIES = [
  {id:'IN',name:'Индия'},{id:'TR',name:'Турция'},{id:'BR',name:'Бразилия'},
  {id:'MX',name:'Мексика'},{id:'CO',name:'Колумбия'},{id:'AR',name:'Аргентина'},
  {id:'PH',name:'Филиппины'},{id:'TH',name:'Таиланд'},{id:'TW',name:'Тайвань'},
  {id:'ES',name:'Испания'},{id:'CN',name:'Китай'},{id:'RU',name:'Россия'},
  {id:'KR',name:'Корея'},{id:'JP',name:'Япония'}
];
const DEFAULT_EXCL_COUNTRIES = ['IN','TR','BR','MX','CO','AR','PH','TH'];
const TV_JUNK_GENRES = [10766, 10764, 10767, 10763]; // Soap, Reality, Talk, News

const GAME_GENRES = [
  {id:'sports',name:'Спорт'},{id:'racing',name:'Гонки'},{id:'puzzle',name:'Головоломки'},
  {id:'casual',name:'Казуальные'},{id:'fighting',name:'Файтинги'},{id:'strategy',name:'Стратегии'}
];

const DEFAULT_PRESETS = [
  { name: '🎬 Кино на вечер (6.5+)', slots:8, yFrom:1995, yTo:2026, minR:6.5, minV:1000, exG:[99,10402,10751], exC:[...DEFAULT_EXCL_COUNTRIES] },
  { name: '💩 Трэш-рулетка (5.0+)', slots:10, yFrom:1985, yTo:2026, minR:5.0, minV:200, exG:[99,10402], exC:[...DEFAULT_EXCL_COUNTRIES] },
  { name: '🎮 Классика ПК (70+ MC)', slots:8, yFrom:2004, yTo:2025, minMeta:70, platform:'4', exGG:['sports','racing'] }
];

const LOCAL_DB = [
  {id:'m1',type:'movie',title:'Бойцовский клуб',year:1999,extRating:8.4,runtime:139,genres:['Драма','Триллер'],countries:['US'],desc:'Страховой работник и продавец мыла создают подпольный клуб.'},
  {id:'m2',type:'movie',title:'Славные парни',year:1990,extRating:8.5,runtime:146,genres:['Криминал','Драма'],countries:['US'],desc:'История взлёта и падения гангстера Генри Хилла.'},
  {id:'m3',type:'movie',title:'Большой куш',year:2000,extRating:7.8,runtime:104,genres:['Криминал','Комедия'],countries:['GB'],desc:'Бриллиант, подпольные бои и цыгане в Лондоне.'},
  {id:'m4',type:'movie',title:'Остров проклятых',year:2010,extRating:8.2,runtime:138,genres:['Триллер','Детектив'],countries:['US'],desc:'Расследование исчезновения пациентки в клинике на острове.'},
  {id:'m5',type:'movie',title:'Нечто',year:1982,extRating:8.1,runtime:109,genres:['Ужасы','Фантастика'],countries:['US'],desc:'Инопланетный организм на полярной станции в Антарктиде.'},
  {id:'g1',type:'game',title:'Red Dead Redemption 2',year:2018,extRating:97,hours:50,genres:['Экшен','Приключения'],publisher:'Rockstar Games',desc:'Эпическая история банды Датча на закате Дикого Запада.'},
  {id:'g2',type:'game',title:'Mafia II',year:2010,extRating:77,hours:12,genres:['Экшен','Криминал'],publisher:'2K Games',desc:'Вито Скалетта пытается подняться в криминальном мире.'},
  {id:'g3',type:'game',title:'Disco Elysium',year:2019,extRating:91,hours:25,genres:['RPG'],publisher:'ZA/UM',desc:'Детектив с амнезией и голосами в собственной голове.'},
  {id:'g4',type:'game',title:'Hotline Miami',year:2012,extRating:85,hours:5,genres:['Инди','Экшен'],publisher:'Devolver Digital',desc:'Кислотный ультрадинамичный экшен в Майами 1989 года.'},
  {id:'s1',type:'series',title:'Во все тяжкие',year:2008,extRating:8.9,episodes:62,genres:['Драма','Криминал'],countries:['US'],desc:'Учитель химии начинает варить мет ради семьи.'},
  {id:'s2',type:'series',title:'Настоящий детектив',year:2014,extRating:8.3,episodes:24,genres:['Драма','Детектив'],countries:['US'],desc:'Мрачное расследование в Луизиане.'},
  {id:'a1',type:'anime',title:'Тетрадь смерти',year:2006,extRating:8.6,episodes:37,genres:['Аниме','Триллер'],countries:['JP'],desc:'Школьник находит тетрадь бога смерти.'},
  {id:'a2',type:'anime',title:'Ковбой Бибоп',year:1998,extRating:8.5,episodes:26,genres:['Аниме','Фантастика'],countries:['JP'],desc:'Космические охотники за головами в 2071 году.'}
];

const SLICE_PALETTE = [
  '#a16207','#65a30d','#0f766e','#b45309','#4d7c0f','#0369a1',
  '#9a3412','#3f6212','#7c2d12','#15803d','#0e7490','#854d0e'
];

const MEDIA_PRESETS = {
  screamer: [
    { label: '💀 Череп', url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/53/Skull_and_crossbones.svg/512px-Skull_and_crossbones.svg.png' },
    { label: '🤡 Клоун', url: 'https://em-content.zobj.net/source/apple/391/clown-face_1f921.png' }
  ],
  image: [
    { label: '💩 Какаха', url: 'https://em-content.zobj.net/source/apple/391/pile-of-poo_1f4a9.png' },
    { label: '🧻 Рулон', url: 'https://em-content.zobj.net/source/apple/391/roll-of-paper_1f9fb.png' }
  ]
};

/* ===================== 100 ACHIEVEMENTS ===================== */
function hasGenreMatch(d, words) {
  const gs = (d.genres || []).map(x => String(x).toLowerCase());
  const ts = (d.tags || []).map(x => String(x).toLowerCase());
  const all = [...gs, ...ts];
  return words.some(w => all.some(g => g.includes(w)));
}

function hasCountryMatch(d, codes) {
  const cs = (d.countries || []).map(x => String(x).toUpperCase());
  return codes.some(c => cs.includes(c));
}

function sameCalendarDay(ts1, ts2) {
  if (!ts1 || !ts2) return false;
  const a = new Date(ts1), b = new Date(ts2);
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

const ACHIEVEMENTS = [
  // 1-4: Movies count
  { id:'mov_1', icon:'🎬', name:'Первый билетик', desc:'Посмотреть 1 фильм', reward:25, target:1,
    calc: c => c.movies.length },
  { id:'mov_10', icon:'🍿', name:'Попкорновый наркоман', desc:'Посмотреть 10 фильмов', reward:25, target:10,
    calc: c => c.movies.length },
  { id:'mov_30', icon:'📽️', name:'Киномеханик со стажем', desc:'Посмотреть 30 фильмов', reward:25, target:30,
    calc: c => c.movies.length },
  { id:'mov_100', icon:'🏛️', name:'Бог Кинопоиска', desc:'Посмотреть 100 фильмов', reward:50, target:100,
    calc: c => c.movies.length },

  // 5-8: Games count
  { id:'gam_1', icon:'🎮', name:'Нажал Start', desc:'Пройти 1 игру', reward:25, target:1,
    calc: c => c.games.length },
  { id:'gam_5', icon:'🕹️', name:'Потные ладошки', desc:'Пройти 5 игр', reward:25, target:5,
    calc: c => c.games.length },
  { id:'gam_15', icon:'⚔️', name:'Геймер без личной жизни', desc:'Пройти 15 игр', reward:25, target:15,
    calc: c => c.games.length },
  { id:'gam_40', icon:'👑', name:'Повелитель титров', desc:'Пройти 40 игр', reward:50, target:40,
    calc: c => c.games.length },

  // 9-11: Series count
  { id:'ser_1', icon:'📺', name:'Только одну серию', desc:'Посмотреть 1 сериал', reward:25, target:1,
    calc: c => c.series.length },
  { id:'ser_5', icon:'🛋️', name:'Диванный марафонец', desc:'Посмотреть 5 сериалов', reward:25, target:5,
    calc: c => c.series.length },
  { id:'ser_15', icon:'📡', name:'Заложник клиффхэнгера', desc:'Посмотреть 15 сериалов', reward:50, target:15,
    calc: c => c.series.length },

  // 12-14: Anime count
  { id:'ani_1', icon:'⛩️', name:'Семпай заметил', desc:'Посмотреть 1 аниме', reward:25, target:1,
    calc: c => c.anime.length },
  { id:'ani_5', icon:'🍜', name:'Нарутотерапия', desc:'Посмотреть 5 аниме', reward:25, target:5,
    calc: c => c.anime.length },
  { id:'ani_15', icon:'🌸', name:'Хранитель дакимакуры', desc:'Посмотреть 15 аниме', reward:50, target:15,
    calc: c => c.anime.length },

  // 15-17: Platinums
  { id:'plat_1', icon:'🏆', name:'Пылесос ачивок', desc:'Выбить 1 Платину в игре', reward:25, target:1,
    calc: c => c.platinums },
  { id:'plat_3', icon:'🥇', name:'Тройной пот', desc:'Выбить 3 Платины в играх', reward:25, target:3,
    calc: c => c.platinums },
  { id:'plat_10', icon:'💎', name:'Платиновый маньяк', desc:'Выбить 10 Платин в играх', reward:50, target:10,
    calc: c => c.platinums },

  // 18-20: Total hours
  { id:'hrs_50', icon:'⏱️', name:'Двое суток в мониторе', desc:'Набрать 50 часов в завершённых тайтлах', reward:25, target:50,
    calc: c => Math.floor(c.totalHours) },
  { id:'hrs_200', icon:'⌛', name:'Прожжённый стул', desc:'Набрать 200 часов в завершённых тайтлах', reward:25, target:200,
    calc: c => Math.floor(c.totalHours) },
  { id:'hrs_500', icon:'🕰️', name:'Властелин потраченного времени', desc:'Набрать 500 часов в завершённых тайтлах', reward:50, target:500,
    calc: c => Math.floor(c.totalHours) },

  // 21-23: Endurance singles
  { id:'long_game', icon:'🐉', name:'Вторая работа', desc:'Пройти игру длительностью 50+ часов', reward:25, target:1,
    calc: c => c.games.filter(x => x.hrs >= 50).length },
  { id:'long_mov', icon:'🪑', name:'Затекшая жопа', desc:'Посмотреть фильм длиннее 3 часов (180+ мин)', reward:25, target:1,
    calc: c => c.movies.filter(x => (x.d.runtime >= 180) || x.hrs >= 3).length },
  { id:'long_ser', icon:'📼', name:'Санта-Барбара', desc:'Досмотреть сериал или аниме на 50+ серий', reward:25, target:1,
    calc: c => [...c.series, ...c.anime].filter(x => (Number(x.u.episodes || x.d.episodes) || 0) >= 50).length },

  // 24-28: Countries & Eras
  { id:'country_in', icon:'🐘', name:'Джимми, ача-ача!', desc:'Посмотреть индийский фильм', reward:25, target:1,
    calc: c => c.movies.filter(x => hasCountryMatch(x.d, ['IN'])).length },
  { id:'country_ru', icon:'🐻', name:'Скрепоносный сеанс', desc:'Посмотреть российский или советский фильм', reward:25, target:1,
    calc: c => c.movies.filter(x => hasCountryMatch(x.d, ['RU', 'SU'])).length },
  { id:'country_asia', icon:'🥢', name:'Восточный экспресс', desc:'Посмотреть 3 азиатских фильма (Япония, Корея, Китай)', reward:25, target:3,
    calc: c => c.movies.filter(x => hasCountryMatch(x.d, ['JP', 'KR', 'CN', 'HK', 'TW'])).length },
  { id:'old_mov', icon:'🎞️', name:'Археолог плёнки', desc:'Посмотреть фильм, вышедший до 1980 года', reward:25, target:1,
    calc: c => c.movies.filter(x => Number(x.d.year) > 0 && Number(x.d.year) < 1980).length },
  { id:'old_game', icon:'💾', name:'Диск с рынка', desc:'Пройти игру, вышедшую до 2010 года', reward:25, target:1,
    calc: c => c.games.filter(x => Number(x.d.year) > 0 && Number(x.d.year) < 2010).length },

  // 29: All decades
  { id:'decades_6', icon:'🗓️', name:'Путешественник во времени', desc:'Посмотреть фильмы всех 6 десятилетий (1970-е — 2020-е)', reward:50, target:6,
    calc: c => {
      const decs = new Set();
      c.movies.forEach(x => {
        const y = Number(x.d.year);
        if (y >= 1970 && y <= 2029) decs.add(Math.floor(y / 10) * 10);
      });
      return decs.size;
    }},

  // 30-35: Genres & Publishers
  { id:'gen_comedy', icon:'😂', name:'Ржака-обоссака', desc:'Посмотреть 10 комедий', reward:25, target:10,
    calc: c => c.watchables.filter(x => hasGenreMatch(x.d, ['комеди', 'comedy'])).length },
  { id:'gen_horror', icon:'👻', name:'Коричневый код', desc:'Посмотреть 10 ужастиков', reward:25, target:10,
    calc: c => c.watchables.filter(x => hasGenreMatch(x.d, ['ужас', 'horror'])).length },
  { id:'gen_drama', icon:'😢', name:'Платочек в студию', desc:'Посмотреть 10 драм', reward:25, target:10,
    calc: c => c.watchables.filter(x => hasGenreMatch(x.d, ['драм', 'drama'])).length },
  { id:'gen_rogue', icon:'🎲', name:'День сурка', desc:'Пройти 3 рогалика (roguelike)', reward:25, target:3,
    calc: c => c.games.filter(x => x.u.roguelike || hasGenreMatch(x.d, ['roguelike', 'roguelite', 'рогалик'])).length },
  { id:'gen_inter', icon:'🎭', name:'Пресс Икс ту Вин', desc:'Пройти 3 игры в жанре интерактивного кино', reward:25, target:3,
    calc: c => c.games.filter(x => x.u.interactive || hasGenreMatch(x.d, ['interactive', 'choices-matter', 'choose-your-own', 'интерактив'])).length },
  { id:'same_pub', icon:'🏢', name:'Верный фанат корпорации', desc:'Пройти 3 игры от одного издателя', reward:25, target:3,
    calc: c => {
      const map = {};
      c.games.forEach(x => {
        const pub = (x.d.publisher || '').trim().toLowerCase();
        if (pub) map[pub] = (map[pub] || 0) + 1;
      });
      return Math.max(0, ...Object.values(map));
    }},

  // 36-41: Ratings & Reviews
  { id:'rate_10', icon:'🌟', name:'Абсолютный шедевр', desc:'Поставить первую оценку 10/10', reward:25, target:1,
    calc: c => c.allDone.filter(x => Number(x.u.rating) === 10).length },
  { id:'rate_1', icon:'💩', name:'Эталонное говнище', desc:'Поставить оценку 1/10', reward:25, target:1,
    calc: c => c.allEntries.filter(x => Number(x.u.rating) === 1).length },
  { id:'high_ext', icon:'🎩', name:'Эстет с моноклем', desc:'Закрыть 5 тайтлов с рейтингом базы 8.0+ (или 80+ MC)', reward:25, target:5,
    calc: c => c.allDone.filter(x => {
      const r = Number(x.d.extRating);
      if (!r) return false;
      return x.d.type === 'game' ? r >= 80 : r >= 8.0;
    }).length },
  { id:'contrarian', icon:'🤡', name:'Не такой как все', desc:'Оценка отличается от среднего рейтинга базы на 5+ баллов', reward:25, target:1,
    calc: c => c.allEntries.filter(x => {
      const myR = Number(x.u.rating);
      const ext = Number(x.d.extRating);
      if (!myR || !ext) return false;
      const normExt = x.d.type === 'game' && ext > 10 ? ext / 10 : ext;
      return Math.abs(myR - normExt) >= 5;
    }).length },
  { id:'rev_5', icon:'✍️', name:'Начинающий душнила', desc:'Написать 5 отзывов в дневнике', reward:25, target:5,
    calc: c => c.allEntries.filter(x => (x.u.review || '').trim().length >= 5).length },
  { id:'rev_20', icon:'📚', name:'Лев Толстой на минималках', desc:'Написать 20 отзывов в дневнике', reward:50, target:20,
    calc: c => c.allEntries.filter(x => (x.u.review || '').trim().length >= 5).length },

  // 42-44: Social, Wheel & Night Owl
  { id:'wheel_5', icon:'🎡', name:'Раб колеса', desc:'Завершить 5 контрактов, выпавших с колеса', reward:25, target:5,
    calc: c => c.allDone.filter(x => x.u.fromEvent).length },
  { id:'coop_day', icon:'🤝', name:'Брат за брата', desc:'Пройти кооп-игру в один день с другом', reward:25, target:1,
    calc: c => c.coopSameDay },
  { id:'night_5', icon:'🦉', name:'Сова на энергетиках', desc:'Отметить 5 завершений ночью (с 02:00 до 05:00)', reward:25, target:5,
    calc: c => c.allDone.filter(x => {
      const ts = x.u.completedAt || x.u.updatedAt;
      if (!ts) return false;
      const h = new Date(ts).getHours();
      return h >= 2 && h < 5;
    }).length },

  // 45-47: Movies extended
  { id:'mov_50', icon:'🎥', name:'Киноман в законе', desc:'Посмотреть 50 фильмов', reward:40, target:50,
    calc: c => c.movies.length },
  { id:'mov_200', icon:'🎞️', name:'Киноархив на ножках', desc:'Посмотреть 200 фильмов', reward:75, target:200,
    calc: c => c.movies.length },
  { id:'mov_300', icon:'🏛️', name:'Бессмертный кинокритик', desc:'Посмотреть 300 фильмов', reward:100, target:300,
    calc: c => c.movies.length },

  // 48-50: Games extended
  { id:'gam_25', icon:'🗡️', name:'Убийца бэклога', desc:'Пройти 25 игр', reward:40, target:25,
    calc: c => c.games.length },
  { id:'gam_75', icon:'🛡️', name:'Ветеран клавиатуры', desc:'Пройти 75 игр', reward:75, target:75,
    calc: c => c.games.length },
  { id:'gam_100', icon:'🐲', name:'Легенда Steam', desc:'Пройти 100 игр', reward:100, target:100,
    calc: c => c.games.length },

  // 51-54: Series, Anime & Episodes
  { id:'ser_30', icon:'📺', name:'Мастер сезонов', desc:'Посмотреть 30 сериалов', reward:75, target:30,
    calc: c => c.series.length },
  { id:'ani_30', icon:'🍙', name:'Верховный отаку', desc:'Посмотреть 30 аниме', reward:75, target:30,
    calc: c => c.anime.length },
  { id:'eps_500', icon:'🎞️', name:'Полтысячи серий', desc:'Посмотреть 500 серий в сериалах и аниме', reward:40, target:500,
    calc: c => c.totalEpisodes },
  { id:'eps_2000', icon:'🌀', name:'Бесконечный филлер', desc:'Посмотреть 2000 серий в сериалах и аниме', reward:75, target:2000,
    calc: c => c.totalEpisodes },

  // 55-59: Platinums & Hours extended
  { id:'plat_5', icon:'🥈', name:'Коллекционер трофеев', desc:'Выбить 5 Платин в играх', reward:40, target:5,
    calc: c => c.platinums },
  { id:'plat_25', icon:'💠', name:'Абсолютный перфекционист', desc:'Выбить 25 Платин в играх', reward:100, target:25,
    calc: c => c.platinums },
  { id:'hrs_1000', icon:'⏳', name:'Тысяча часов впустую', desc:'Набрать 1000 часов в завершённых тайтлах', reward:75, target:1000,
    calc: c => Math.floor(c.totalHours) },
  { id:'hrs_2500', icon:'🌌', name:'Хронофаг', desc:'Набрать 2500 часов в завершённых тайтлах', reward:100, target:2500,
    calc: c => Math.floor(c.totalHours) },
  { id:'mega_game_100', icon:'🏔️', name:'Безвылазный рейд', desc:'Пройти игру длительностью 100+ часов', reward:50, target:1,
    calc: c => c.games.filter(x => x.hrs >= 100).length },

  // 60-63: Speed & Endurance
  { id:'short_mov', icon:'⚡', name:'На один присест', desc:'Посмотреть фильм короче 90 минут', reward:25, target:1,
    calc: c => c.movies.filter(x => (x.d.runtime > 0 && x.d.runtime < 90) || (x.hrs > 0 && x.hrs < 1.5)).length },
  { id:'long_ser_100', icon:'📜', name:'Сотня серий позади', desc:'Досмотреть сериал или аниме на 100+ серий', reward:50, target:1,
    calc: c => [...c.series, ...c.anime].filter(x => (Number(x.u.episodes || x.d.episodes) || 0) >= 100).length },
  { id:'day_3', icon:'🔥', name:'Ударный выходной', desc:'Закрыть 3 тайтла за один календарный день', reward:35, target:3,
    calc: c => c.maxDayDone },
  { id:'day_5', icon:'🚀', name:'Марафонец-берсерк', desc:'Закрыть 5 тайтлов за один календарный день', reward:60, target:5,
    calc: c => c.maxDayDone },

  // 64-70: Countries & Eras extended
  { id:'country_fr', icon:'🥐', name:'Бонжур, ёпта', desc:'Посмотреть 3 французских фильма', reward:25, target:3,
    calc: c => c.movies.filter(x => hasCountryMatch(x.d, ['FR'])).length },
  { id:'country_uk', icon:'🎩', name:'Чай с бергамотом', desc:'Посмотреть 5 британских фильмов', reward:25, target:5,
    calc: c => c.movies.filter(x => hasCountryMatch(x.d, ['GB'])).length },
  { id:'country_eu', icon:'🇪🇺', name:'Евротур', desc:'Посмотреть 5 фильмов из Германии, Италии или Испании', reward:30, target:5,
    calc: c => c.movies.filter(x => hasCountryMatch(x.d, ['DE', 'IT', 'ES'])).length },
  { id:'countries_10', icon:'🌍', name:'Гражданин мира', desc:'Посмотреть тайтлы из 10 разных стран', reward:50, target:10,
    calc: c => c.uniqueCountries },
  { id:'old_mov_60', icon:'📽️', name:'Чёрно-белая классика', desc:'Посмотреть фильм, вышедший до 1965 года', reward:35, target:1,
    calc: c => c.movies.filter(x => Number(x.d.year) > 0 && Number(x.d.year) < 1965).length },
  { id:'old_game_00', icon:'🕹️', name:'Пиксельный динозавр', desc:'Пройти игру, вышедшую до 2000 года', reward:35, target:1,
    calc: c => c.games.filter(x => Number(x.d.year) > 0 && Number(x.d.year) < 2000).length },
  { id:'fresh_hit', icon:'🆕', name:'С пылу с жару', desc:'Закрыть 5 тайтлов, вышедших в 2024–2026 годах', reward:30, target:5,
    calc: c => c.allDone.filter(x => Number(x.d.year) >= 2024 && Number(x.d.year) <= 2026).length },

  // 71-80: Genres extended
  { id:'gen_action', icon:'💥', name:'Взрыв за спиной', desc:'Посмотреть 10 боевиков', reward:25, target:10,
    calc: c => c.watchables.filter(x => hasGenreMatch(x.d, ['боевик', 'action'])).length },
  { id:'gen_scifi', icon:'🛸', name:'Космический бродяга', desc:'Посмотреть 10 тайтлов в жанре фантастики', reward:25, target:10,
    calc: c => c.watchables.filter(x => hasGenreMatch(x.d, ['фантастик', 'sci-fi', 'science fiction'])).length },
  { id:'gen_thriller', icon:'🔪', name:'На иголках', desc:'Посмотреть 10 триллеров', reward:25, target:10,
    calc: c => c.watchables.filter(x => hasGenreMatch(x.d, ['триллер', 'thriller'])).length },
  { id:'gen_crime', icon:'🔫', name:'Крёстный отец', desc:'Посмотреть 10 криминальных тайтлов', reward:25, target:10,
    calc: c => c.watchables.filter(x => hasGenreMatch(x.d, ['криминал', 'crime'])).length },
  { id:'gen_fantasy', icon:'🧙', name:'Волшебный пендель', desc:'Посмотреть 10 фэнтези-тайтлов', reward:25, target:10,
    calc: c => c.watchables.filter(x => hasGenreMatch(x.d, ['фэнтези', 'fantasy'])).length },
  { id:'gen_anim', icon:'🎨', name:'В душе ребёнок', desc:'Посмотреть 10 мультфильмов', reward:25, target:10,
    calc: c => c.watchables.filter(x => hasGenreMatch(x.d, ['мультфильм', 'animation'])).length },
  { id:'gen_rpg', icon:'🛡️', name:'Прокачка на максимум', desc:'Пройти 5 RPG-игр', reward:30, target:5,
    calc: c => c.games.filter(x => hasGenreMatch(x.d, ['rpg', 'role-playing', 'ролев'])).length },
  { id:'gen_shooter', icon:'🎯', name:'Хедшот вслепую', desc:'Пройти 5 шутеров', reward:30, target:5,
    calc: c => c.games.filter(x => hasGenreMatch(x.d, ['shooter', 'шутер'])).length },
  { id:'gen_indie', icon:'💡', name:'Хипстер от гейминга', desc:'Пройти 5 инди-игр', reward:30, target:5,
    calc: c => c.games.filter(x => hasGenreMatch(x.d, ['indie', 'инди'])).length },
  { id:'genres_12', icon:'🌈', name:'Всеядный гурман', desc:'Закрыть тайтлы из 12 разных жанров', reward:40, target:12,
    calc: c => c.uniqueGenres },

  // 81-87: Ratings, Critics & Reviews extended
  { id:'rate_10_5', icon:'🌠', name:'Щедрая душа', desc:'Поставить оценку 10/10 пяти разным тайтлам', reward:35, target:5,
    calc: c => c.allDone.filter(x => Number(x.u.rating) === 10).length },
  { id:'rate_low_5', icon:'🤮', name:'Критик-мизантроп', desc:'Поставить оценку 3/10 или ниже пяти тайтлам', reward:35, target:5,
    calc: c => c.allEntries.filter(x => Number(x.u.rating) > 0 && Number(x.u.rating) <= 3).length },
  { id:'trash_lover', icon:'🗑️', name:'Ценитель трэша', desc:'Закрыть 3 тайтла с рейтингом базы ниже 5.5 (или ниже 55 MC)', reward:40, target:3,
    calc: c => c.allDone.filter(x => {
      const r = Number(x.d.extRating);
      if (!r) return false;
      return x.d.type === 'game' ? r < 55 : r < 5.5;
    }).length },
  { id:'rev_50', icon:'🖋️', name:'Главный рецензент', desc:'Написать 50 отзывов в дневнике', reward:75, target:50,
    calc: c => c.allEntries.filter(x => (x.u.review || '').trim().length >= 5).length },
  { id:'rev_essay', icon:'📝', name:'Стена текста', desc:'Написать отзыв длиннее 300 символов', reward:30, target:1,
    calc: c => c.allEntries.filter(x => (x.u.review || '').trim().length >= 300).length },
  { id:'rev_chars_5k', icon:'📖', name:'Собрание сочинений', desc:'Написать суммарно 5 000 символов в отзывах', reward:60, target:5000,
    calc: c => c.totalReviewChars },
  { id:'drop_5', icon:'🚽', name:'Мастер слива', desc:'Слить 5 тайтлов в унитаз', reward:20, target:5,
    calc: c => c.dropped.length },

  // 88-100: Wheel, Contracts, Marathons, Bets & Social
  { id:'wheel_20', icon:'🎡', name:'Постоянный клиент колеса', desc:'Завершить 20 контрактов с колеса', reward:50, target:20,
    calc: c => c.allDone.filter(x => x.u.fromEvent).length },
  { id:'wheel_50', icon:'🎰', name:'Узник рулетки', desc:'Завершить 50 контрактов с колеса', reward:100, target:50,
    calc: c => c.allDone.filter(x => x.u.fromEvent).length },
  { id:'drop_from_friend_5', icon:'📨', name:'По совету кореша', desc:'Закрыть 5 вбросов от друга', reward:35, target:5,
    calc: c => c.allDone.filter(x => x.u.fromDrop).length },
  { id:'mandatory_1', icon:'📌', name:'Есть, товарищ командир!', desc:'Закрыть приказной вброс от друга', reward:40, target:1,
    calc: c => c.allDone.filter(x => x.u.mandatory).length },
  { id:'hardcore_1', icon:'💀', name:'Выжил в хардкоре', desc:'Закрыть контракт с карточкой «Хардкор»', reward:40, target:1,
    calc: c => c.allDone.filter(x => x.u.conditionCard?.chaos === 'hardcore').length },
  { id:'marathon_1', icon:'🏃', name:'Первый забег', desc:'Полностью закрыть 1 марафон', reward:40, target:1,
    calc: c => c.marathonsDone },
  { id:'marathon_5', icon:'🏅', name:'Железный марафонец', desc:'Полностью закрыть 5 марафонов', reward:80, target:5,
    calc: c => c.marathonsDone },
  { id:'shared_10', icon:'👯', name:'На одной волне', desc:'Закрыть 10 общих тайтлов с другом', reward:40, target:10,
    calc: c => c.sharedDone },
  { id:'shared_30', icon:'🤜', name:'Неразлучная пара', desc:'Закрыть 30 общих тайтлов с другом', reward:75, target:30,
    calc: c => c.sharedDone },
  { id:'dispute_5', icon:'🔥', name:'Король срачей', desc:'Поспорить с другом на 3+ балла в 5 тайтлах', reward:35, target:5,
    calc: c => c.sharedDisputes },
  { id:'twins_5', icon:'🧠', name:'Один мозг на двоих', desc:'Поставить с другом одинаковую оценку 5 раз', reward:35, target:5,
    calc: c => c.sharedTwins },
  { id:'bets_won_5', icon:'🎲', name:'Инсайдер клуба', desc:'Выиграть 5 ставок на оценки друга', reward:50, target:5,
    calc: c => c.betsWon },
  { id:'showcase_up_1', icon:'🖼️', name:'Коллекционер витрин', desc:'Купить расширение витрины в Магазине', reward:50, target:1,
    calc: c => c.showcaseUpgrades }
];

const PRESET_MARATHONS = [
  {
    id: 'preset_pirates',
    title: '🏴‍☠️ Пираты Карибского моря (Пенталогия)',
    items: [
      { id: 'tmdb_22', tmdbId: 22, type: 'movie', title: 'Пираты Карибского моря: Проклятие Чёрной жемчужины', origTitle: 'Pirates of the Caribbean: The Curse of the Black Pearl', year: '2003' },
      { id: 'tmdb_58', tmdbId: 58, type: 'movie', title: 'Пираты Карибского моря: Сундук мертвеца', origTitle: "Pirates of the Caribbean: Dead Man's Chest", year: '2006' },
      { id: 'tmdb_285', tmdbId: 285, type: 'movie', title: 'Пираты Карибского моря: На краю Света', origTitle: "Pirates of the Caribbean: At World's End", year: '2007' },
      { id: 'tmdb_1865', tmdbId: 1865, type: 'movie', title: 'Пираты Карибского моря: На странных берегах', origTitle: 'Pirates of the Caribbean: On Stranger Tides', year: '2011' },
      { id: 'tmdb_166426', tmdbId: 166426, type: 'movie', title: 'Пираты Карибского моря: Мертвецы не рассказывают сказки', origTitle: 'Pirates of the Caribbean: Dead Men Tell No Tales', year: '2017' }
    ]
  },
  {
    id: 'preset_cornetto',
    title: '🍦 Трилогия «Кровь и мороженое» (Эдгар Райт)',
    items: [
      { id: 'tmdb_747', tmdbId: 747, type: 'movie', title: 'Зомби по имени Шон', origTitle: 'Shaun of the Dead', year: '2004' },
      { id: 'tmdb_4638', tmdbId: 4638, type: 'movie', title: 'Типа крутые легавые', origTitle: 'Hot Fuzz', year: '2007' },
      { id: 'tmdb_107985', tmdbId: 107985, type: 'movie', title: 'Армагеддец', origTitle: "The World's End", year: '2013' }
    ]
  },
  {
    id: 'preset_lotr',
    title: '💍 Властелин колец (Трилогия)',
    items: [
      { id: 'tmdb_120', tmdbId: 120, type: 'movie', title: 'Властелин колец: Братство Кольца', origTitle: 'The Lord of the Rings: The Fellowship of the Ring', year: '2001' },
      { id: 'tmdb_121', tmdbId: 121, type: 'movie', title: 'Властелин колец: Две крепости', origTitle: 'The Lord of the Rings: The Two Towers', year: '2002' },
      { id: 'tmdb_122', tmdbId: 122, type: 'movie', title: 'Властелин колец: Возвращение короля', origTitle: 'The Lord of the Rings: The Return of the King', year: '2003' }
    ]
  },
  {
    id: 'preset_taxi',
    title: '🚕 Такси (Классическая тетралогия)',
    items: [
      { id: 'tmdb_2330', tmdbId: 2330, type: 'movie', title: 'Такси', origTitle: 'Taxi', year: '1998' },
      { id: 'tmdb_2332', tmdbId: 2332, type: 'movie', title: 'Такси 2', origTitle: 'Taxi 2', year: '2000' },
      { id: 'tmdb_2334', tmdbId: 2334, type: 'movie', title: 'Такси 3', origTitle: 'Taxi 3', year: '2003' },
      { id: 'tmdb_2335', tmdbId: 2335, type: 'movie', title: 'Такси 4', origTitle: 'Taxi 4', year: '2007' }
    ]
  }
];
