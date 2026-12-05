/* ===================== KAKAHA APP LOGIC (STAGE 3) ===================== */

const firebaseConfig = {
  apiKey: "AIzaSyDFk9QoCsbOC2KJRNgOpvR4P78xAib8zOY",
  authDomain: "kakaha-9e3e7.firebaseapp.com",
  databaseURL: "https://kakaha-9e3e7-default-rtdb.firebaseio.com",
  projectId: "kakaha-9e3e7",
  storageBucket: "kakaha-9e3e7.firebasestorage.app",
  messagingSenderId: "269171649804",
  appId: "1:269171649804:web:356bce5ceea9aa9b5cad29"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.database();
const clubRef = db.ref('kakaha_club');

const CLIENT_ID = 'c_' + Math.random().toString(36).slice(2, 10);

function makeDefaultSlotState(slot) {
  return {
    wheel: [],
    wheelSubType: 'mix',
    wheelMode: 'normal',
    activeCard: null,
    pendingWinner: null,
    lastEliminated: null
  };
}

function makeDefaultPlayer() {
  return {
    coins: 0,
    xp: 0,
    wheelSlot: 'movie',
    slotStates: {
      movie: makeDefaultSlotState('movie'),
      game: makeDefaultSlotState('game'),
      series_anime: makeDefaultSlotState('series_anime')
    },
    contracts: { movie: null, game: null, series_anime: null },
    freeRerollWeek: '',
    freeRerollUsed: false,
    rerollStreak: 0,
    banList: [],
    presets: JSON.parse(JSON.stringify(DEFAULT_PRESETS)),
    inbox: [],
    achievements: {},
    profile: { favGames: [], mediaMode: 'recent', favMedia: [] }
  };
}

let activeUser = 'dimas';
let viewingFriendWheel = false;
let currentTheme = localStorage.getItem('kakaha_theme') || 'kakaha';
let currentSound = localStorage.getItem('kakaha_sound') || 'poop';

let state = {
  updatedAt: 0,
  apiKeys: {
    tmdb: localStorage.getItem('kakaha_tmdb') || localStorage.getItem('mr_tmdb_key') || '',
    rawg: localStorage.getItem('kakaha_rawg') || localStorage.getItem('mr_rawg_key') || '',
    steamKey: localStorage.getItem('kakaha_steam_key') || '',
    steamProxy: localStorage.getItem('kakaha_steam_proxy') || ''
  },
  steamIds: { dimas: '', leha: '' },
  steamAvatars: { dimas: '', leha: '' },
  steamLastSync: 0,
  steam: { dimas: [], leha: [] },
  diary: [],
  backlog: [],
  globalTrash: [],
  bets: [],
  feed: [],
  players: {
    dimas: makeDefaultPlayer(),
    leha: makeDefaultPlayer()
  }
};

let excludedMovieGenres = new Set([99, 10402]);
let excludedCountries = new Set(['IN']);
let excludedGameGenres = new Set(['sports']);
let diaryFilter = 'all';
let expandedDiaryId = null;
let backlogFilter = 'incoming';
let feedFilter = 'all';
let selectedAcItem = { wheel: null, diaryModal: null, rec: null, md: null };
let wheelAngle = 0;
let isSpinning = false;
let dbListening = false;
let dbReady = false;
let pendingDiaryRender = false;
let lastSeenFeedId = '';
let armedScreamer = null;
let currentSendMediaKind = 'image';

function me() { return state.players[activeUser]; }
function friendKey() { return activeUser === 'dimas' ? 'leha' : 'dimas'; }
function friendPlayer() { return state.players[friendKey()]; }
function viewedPlayer() { return viewingFriendWheel ? friendPlayer() : me(); }

function getSlotState(p, slot) {
  if (!p.slotStates) p.slotStates = {};
  if (!p.slotStates[slot]) p.slotStates[slot] = makeDefaultSlotState(slot);
  return p.slotStates[slot];
}

function activeSlotState(p = viewedPlayer()) {
  const slot = p.wheelSlot || 'movie';
  return getSlotState(p, slot);
}

/* ===================== AUTHENTICATION ===================== */
async function loginWithGoogle() {
  const errBox = document.getElementById('authErrBox');
  errBox.style.display = 'none';
  try {
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await auth.signInWithPopup(provider);
  } catch (e) {
    errBox.textContent = 'Ошибка входа: ' + (e.message || e.code);
    errBox.style.display = 'block';
  }
}

async function logoutGoogle() {
  stopRealtimeListener();
  await auth.signOut();
}

auth.onAuthStateChanged(async user => {
  const gate = document.getElementById('authGate');
  const errBox = document.getElementById('authErrBox');
  const btnIn = document.getElementById('btnGoogleLogin');
  const btnOut = document.getElementById('btnGoogleLogoutGate');

  if (!user) {
    stopRealtimeListener();
    gate.classList.remove('hidden');
    errBox.style.display = 'none';
    btnIn.style.display = 'inline-flex';
    btnOut.style.display = 'none';
    return;
  }

  try {
    const snap = await db.ref('roles/' + user.uid).once('value');
    const role = snap.val();
    if (role !== 'dimas' && role !== 'leha') throw new Error('no-role');

    activeUser = role;
    gate.classList.add('hidden');
    applyActiveUserUI();
    startRealtimeListener();
  } catch (e) {
    stopRealtimeListener();
    gate.classList.remove('hidden');
    errBox.innerHTML = `🚫 Доступ закрыт. Этот аккаунт ещё не добавлен в клуб.<br><br>Твой UID для Firebase:<br><b style="color:var(--accent);user-select:all;">${esc(user.uid)}</b>`;
    errBox.style.display = 'block';
    btnIn.style.display = 'none';
    btnOut.style.display = 'inline-flex';
  }
});

function applyActiveUserUI() {
  const u = USERS[activeUser];
  const badge = document.getElementById('activeUserBadge');
  badge.className = 'user-badge-name ' + activeUser;
  badge.textContent = `${u.emoji} ${u.name}`;
  document.getElementById('friendNameTarget').textContent = activeUser === 'dimas' ? 'Лёхе' : 'Димасу';
  document.getElementById('btnViewFriendWheel').textContent = `👀 Колесо ${activeUser === 'dimas' ? 'Лёхи' : 'Димаса'}`;
  document.getElementById('btnProfFriend').textContent = `👀 Профиль ${activeUser === 'dimas' ? 'Лёхи' : 'Димаса'}`;
  const devBtn = document.getElementById('devBtn');
  if (devBtn) devBtn.style.display = activeUser === 'dimas' ? 'inline-flex' : 'none';
}

/* ===================== REALTIME SYNC & MIGRATION ===================== */
function sanitize(obj) { return JSON.parse(JSON.stringify(obj)); }

function setSyncDot(cls, title) {
  const dot = document.getElementById('syncDot');
  const btn = document.getElementById('syncBtn');
  if (dot) dot.className = 'sync-dot ' + cls;
  if (btn && title) btn.title = title;
}

function getCurrentWeekId() {
  const now = new Date();
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function ensureStateShape(raw) {
  if (!state.apiKeys) state.apiKeys = { tmdb:'', rawg:'', steamKey:'', steamProxy:'' };
  if (raw && raw.steamProxy && !state.apiKeys.steamProxy) state.apiKeys.steamProxy = raw.steamProxy;
  if (!state.apiKeys.tmdb) state.apiKeys.tmdb = localStorage.getItem('kakaha_tmdb') || '';
  if (!state.apiKeys.rawg) state.apiKeys.rawg = localStorage.getItem('kakaha_rawg') || '';
  if (!state.apiKeys.steamKey) state.apiKeys.steamKey = localStorage.getItem('kakaha_steam_key') || '';
  if (!state.apiKeys.steamProxy) state.apiKeys.steamProxy = localStorage.getItem('kakaha_steam_proxy') || '';

  const toArr = v => Array.isArray(v) ? v.filter(Boolean) : (v && typeof v === 'object' ? Object.values(v).filter(Boolean) : []);

  if (!state.steamIds) state.steamIds = { dimas:'', leha:'' };
  if (!state.steamAvatars) state.steamAvatars = { dimas:'', leha:'' };
  if (!state.steam) state.steam = { dimas:[], leha:[] };
  state.steam.dimas = toArr(state.steam.dimas);
  state.steam.leha = toArr(state.steam.leha);
  state.diary = toArr(state.diary);
  state.diary.forEach(d => { if (!d.users || typeof d.users !== 'object') d.users = {}; });
  state.backlog = toArr(state.backlog);
  state.globalTrash = toArr(state.globalTrash);
  state.bets = toArr(state.bets);
  state.feed = toArr(state.feed);

  if (!state.players || typeof state.players !== 'object') state.players = {};
  ['dimas', 'leha'].forEach(u => {
    const def = makeDefaultPlayer();
    const rawP = (state.players[u] && typeof state.players[u] === 'object') ? state.players[u] : {};
    state.players[u] = { ...def, ...rawP };
    const p = state.players[u];
    const hadSlotStates = Boolean(rawP.slotStates && typeof rawP.slotStates === 'object');
    if (!p.slotStates || typeof p.slotStates !== 'object') p.slotStates = {};

    // Migrate legacy single-wheel fields ONLY if slotStates did not exist yet
    if (!hadSlotStates) {
      const curSlot = p.wheelSlot || 'movie';
      const ss = getSlotState(p, curSlot);
      if (Array.isArray(p.wheel) && p.wheel.length && !ss.wheel.length) ss.wheel = p.wheel.filter(Boolean);
      if (p.activeCard && !ss.activeCard) ss.activeCard = p.activeCard;
      if (p.pendingWinner && !ss.pendingWinner) ss.pendingWinner = p.pendingWinner;
      if (p.lastEliminated && !ss.lastEliminated) ss.lastEliminated = p.lastEliminated;
      if (p.wheelMode) ss.wheelMode = p.wheelMode;
      if (p.wheelSubType) ss.wheelSubType = p.wheelSubType;
    }
    delete p.wheel; delete p.activeCard; delete p.pendingWinner;
    delete p.lastEliminated; delete p.wheelMode; delete p.wheelSubType;

    ['movie', 'game', 'series_anime'].forEach(s => {
      const st = getSlotState(p, s);
      st.wheel = toArr(st.wheel);
    });

    p.banList = toArr(p.banList);
    p.presets = toArr(p.presets);
    if (!p.presets.length) p.presets = JSON.parse(JSON.stringify(DEFAULT_PRESETS));
    p.inbox = toArr(p.inbox);
    if (!p.achievements || typeof p.achievements !== 'object') p.achievements = {};
    if (!p.profile || typeof p.profile !== 'object') p.profile = { favGames: [], mediaMode: 'recent', favMedia: [] };
    p.contracts = { movie: null, game: null, series_anime: null, ...(p.contracts && typeof p.contracts === 'object' ? p.contracts : {}) };
    if (typeof p.coins !== 'number') p.coins = 0;
    if (typeof p.xp !== 'number') p.xp = 0;
    const cw = getCurrentWeekId();
    if (p.freeRerollWeek !== cw) { p.freeRerollWeek = cw; p.freeRerollUsed = false; }
  });
}

function startRealtimeListener() {
  if (dbListening) return;
  dbListening = true;
  setSyncDot('wait', 'Подключение к Firebase...');

  clubRef.on('value', snap => {
    const data = snap.val();
    dbReady = true;
    setSyncDot('ok', 'Онлайн: живая синхронизация активна');
    if (!data) {
      ensureStateShape();
      saveAllState();
      return;
    }
    if (data._client === CLIENT_ID) return;

    const prevFeedId = lastSeenFeedId;
    state = { ...state, ...data };
    delete state._client;
    ensureStateShape(data);

    const ae = document.activeElement;
    const editingDiary = ae && ae.closest && ae.closest('#diaryList');
    if (editingDiary) {
      pendingDiaryRender = true;
      renderHUD(); renderWheelArea(); renderProfile(); renderShopAndBets(); renderBacklog(); renderFeed(); updateBadges();
    } else {
      renderAll();
    }

    checkInbox();
    maybeAutoSyncSteam();

    if (prevFeedId) notifyIfNewFriendEvent();
    else lastSeenFeedId = state.feed[0]?.id || '';
  }, err => {
    setSyncDot('err', 'Ошибка Firebase: ' + (err.message || err.code));
    toast('⚠️ Ошибка базы Firebase');
  });
}

function stopRealtimeListener() {
  if (!dbListening) return;
  clubRef.off();
  dbListening = false;
  dbReady = false;
}

function forceSync() {
  clubRef.once('value').then(() => { setSyncDot('ok', 'Онлайн'); toast('☁️ Связь с Firebase в порядке!'); })
    .catch(() => { setSyncDot('err', 'Ошибка'); toast('Ошибка связи с Firebase'); });
}

function savePaths(pathsObj) {
  state.updatedAt = Date.now();
  lastSeenFeedId = state.feed[0]?.id || lastSeenFeedId;
  renderHUD();
  updateBadges();
  renderFeed();
  if (!auth.currentUser) return;
  const payload = { updatedAt: state.updatedAt, _client: CLIENT_ID };
  Object.keys(pathsObj).forEach(k => { payload[k] = pathsObj[k]; });
  clubRef.update(sanitize(payload)).then(() => setSyncDot('ok', 'Онлайн'))
    .catch(err => {
      console.error('Firebase save error:', err);
      setSyncDot('err', 'Ошибка сохранения: ' + (err?.message || err?.code || ''));
      toast('⚠️ Ошибка сохранения в Firebase! Попробуй обновить страницу.');
    });
}

function saveMyPlayer(extra = {}) {
  savePaths({ ['players/' + activeUser]: me(), ...extra });
}

function saveAllState() {
  state.updatedAt = Date.now();
  if (!auth.currentUser) return;
  clubRef.set(sanitize({ ...state, _client: CLIENT_ID }));
}

function notifyIfNewFriendEvent() {
  const top = state.feed[0];
  if (!top || top.id === lastSeenFeedId) return;
  lastSeenFeedId = top.id;
  if (top.user && top.user !== activeUser) {
    const u = USERS[top.user] || USERS.dimas;
    toast(`${top.icon} ${u.name} ${top.text}`);
    playSound('tick');
  }
}

document.addEventListener('focusout', () => {
  if (pendingDiaryRender) {
    setTimeout(() => {
      const ae = document.activeElement;
      if (!ae || !ae.closest || !ae.closest('#diaryList')) { pendingDiaryRender = false; renderDiary(); }
    }, 120);
  }
});

/* ===================== RANKS & ECONOMY ===================== */
function getRankInfo(xp) {
  let idx = 0;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].xp) idx = i;
  }
  const cur = RANKS[idx];
  const next = RANKS[idx + 1] || null;
  return { idx, name: cur.name, curXp: xp, nextXp: next ? next.xp : null };
}

function addCoins(userKey, deltaCoins, deltaXp = 0) {
  const p = state.players[userKey];
  const oldRank = getRankInfo(p.xp).idx;
  p.coins = Math.max(0, Math.round((p.coins || 0) + deltaCoins));
  if (deltaXp > 0) p.xp = Math.round((p.xp || 0) + deltaXp);
  const newRankInfo = getRankInfo(p.xp);
  if (userKey === activeUser && newRankInfo.idx > oldRank) {
    playSound('win');
    logEvent('🎖️', `повысил ранг до «${newRankInfo.name}»!`);
    toast(`🎖️ НОВЫЙ РАНГ: ${newRankInfo.name}!`);
  }
}

function calcBaseReward(type, hours, episodes) {
  if (type === 'movie') return { base: 25, dropBonus: 5 };
  if (type === 'series') {
    const eps = Math.max(1, Number(episodes) || 1);
    return { base: eps * 10, dropBonus: eps >= 15 ? 10 : 5 };
  }
  if (type === 'anime') {
    const eps = Math.max(1, Number(episodes) || 1);
    return { base: eps * 5, dropBonus: 5 };
  }
  const h = Number(hours) || 0;
  if (h < 3) return { base: 25, dropBonus: 5 };
  if (h < 8) return { base: 55, dropBonus: 5 };
  if (h < 15) return { base: 90, dropBonus: 10 };
  if (h < 30) return { base: 140, dropBonus: 10 };
  if (h < 50) return { base: 200, dropBonus: 15 };
  if (h < 100) return { base: 280, dropBonus: 20 };
  return { base: 350, dropBonus: 20 };
}

function calcDropPenalty(type, card) {
  if (card && card.buff === 'indulgence') return 0;
  let pen = type === 'movie' ? 20 : 35;
  if (card && card.chaos === 'hardcore') pen *= 2;
  return pen;
}

function renderHUD() {
  const p = me();
  const r = getRankInfo(p.xp || 0);
  document.getElementById('walletPill').textContent = `🪙 ${p.coins || 0}`;
  const shopBal = document.getElementById('shopBalanceLbl');
  if (shopBal) shopBal.textContent = `🪙 ${p.coins || 0}`;
  document.getElementById('rankPill').innerHTML = r.nextXp
    ? `💩 <b>${esc(r.name)}</b> <small>${r.curXp}/${r.nextXp} ДО ???</small>`
    : `💩 <b>${esc(r.name)}</b> <small>MAX (${r.curXp})</small>`;
}

/* ===================== CONDITION CARDS & HONEST FILTER TAGS ===================== */
function rollConditionCard(slot) {
  if (!dbReady) { toast('⏳ Подожди секунду, база ещё загружается...'); return; }
  const p = me();
  if (!p.contracts || typeof p.contracts !== 'object') p.contracts = { movie: null, game: null, series_anime: null };
  if (p.contracts[slot]) {
    toast('Этот слот уже занят активным контрактом! Сначала закрой или слей его в Дневнике.');
    return;
  }
  const ss = getSlotState(p, slot);
  if (ss.pendingWinner) {
    toast('Сначала реши судьбу выпавшего тайтла в этом слоте!');
    return;
  }

  const friendDrops = state.backlog.filter(b => b.owner === activeUser && b.recommendedBy).length;
  const r = Math.random();
  let card = null;

  if (r < 0.35) {
    card = { id: 'clean', cat: 'clean', name: '🧻 Чистый ролл', desc: 'Работают все твои личные фильтры и настройки с вкладки «Фильтры».', mult: 1 };
  } else if (r < 0.75) {
    const pool = [];
    if (slot === 'movie') {
      const mGenre = shuffle([{id:27,n:'Ужасы'},{id:35,n:'Комедия'},{id:53,n:'Триллер'},{id:878,n:'Фантастика'},{id:80,n:'Криминал'},{id:16,n:'Мультфильм'}])[0];
      pool.push(
        { id:'naftalin', cat:'filter', name:'📼 Нафталин', desc:'Фильмы строго до 1995 года (+25% 🪙). Личные ползунки годов/рейтинга не действуют.', mult:1.25, fp:{ yFrom:1960, yTo:1995, minR:5.0 } },
        { id:'fresh_m', cat:'filter', name:'✨ Свежак', desc:'Только релизы 2023–2026 годов (+10% 🪙). Личные ползунки годов/рейтинга не действуют.', mult:1.10, fp:{ yFrom:2023, yTo:2026, minR:5.0 } },
        { id:'trash_pit', cat:'filter', name:'🗑️ Трэш-яма', desc:'Рейтинг TMDB строго от 4.0 до 6.0 (+50% 🪙).', mult:1.50, fp:{ yFrom:1975, yTo:2026, minR:4.0, maxR:6.0 } },
        { id:'gold_fund', cat:'filter', name:'👑 Золотой фонд', desc:'Только хиты с рейтингом 7.8+.', mult:1.0, fp:{ yFrom:1970, yTo:2026, minR:7.8 } },
        { id:'non_us', cat:'filter', name:'🌍 Не Голливуд', desc:'Исключаем США — Европа, Азия или СНГ (+25% 🪙).', mult:1.25, fp:{ yFrom:1975, yTo:2026, minR:5.0, noUS:true } },
        { id:'marathon', cat:'filter', name:'⏳ Кино-марафон', desc:'Длинный фильм от 2 ч 20 мин (+30% 🪙).', mult:1.30, fp:{ yFrom:1975, yTo:2026, minR:5.0, minRuntime:140 } },
        { id:'genre_m', cat:'filter', name:`🎭 Жанр: ${mGenre.n}`, desc:`Только жанр «${mGenre.n}» (+20% 🪙).`, mult:1.20, fp:{ yFrom:1975, yTo:2026, minR:5.0, withGenre:mGenre.id, genreLabel:mGenre.n } }
      );
    } else if (slot === 'game') {
      const gGenre = shuffle([{id:'role-playing-games-rpg',n:'RPG'},{id:'shooter',n:'Шутер'},{id:'platformer',n:'Платформер'},{id:'action',n:'Экшен'},{id:'adventure',n:'Приключения'},{id:'strategy',n:'Стратегия'}])[0];
      pool.push(
        { id:'oldschool', cat:'filter', name:'💾 Олдскул', desc:'Игры строго до 2012 года (+25% 🪙).', mult:1.25, fp:{ yFrom:1990, yTo:2012, minMeta:55 } },
        { id:'indie', cat:'filter', name:'🕹️ Инди-подвал', desc:'Только инди-игры (+25% 🪙).', mult:1.25, fp:{ yFrom:2005, yTo:2026, minMeta:55, withGenre:'indie', genreLabel:'Инди' } },
        { id:'mid_game', cat:'filter', name:'😬 Среднячок', desc:'Metacritic строго 55–72 (+40% 🪙).', mult:1.40, fp:{ yFrom:2000, yTo:2026, minMeta:55, maxMeta:72 } },
        { id:'genre_g', cat:'filter', name:`🎯 Жанр: ${gGenre.n}`, desc:`Только игры жанра «${gGenre.n}» (+20% 🪙).`, mult:1.20, fp:{ yFrom:2000, yTo:2026, minMeta:55, withGenre:gGenre.id, genreLabel:gGenre.n } }
      );
    } else {
      pool.push(
        { id:'old_tv', cat:'filter', name:'📺 Ретро-эфир', desc:'Сериалы/аниме до 2012 года (+25% 🪙).', mult:1.25, fp:{ yFrom:1985, yTo:2012, minR:5.5 } },
        { id:'top_tv', cat:'filter', name:'⭐ Высшая лига', desc:'Только топ с рейтингом 7.8+.', mult:1.0, fp:{ yFrom:1990, yTo:2026, minR:7.8 } },
        { id:'mid_tv', cat:'filter', name:'🤨 Сомнительный контент', desc:'Рейтинг TMDB от 5.0 до 6.8 (+40% 🪙).', mult:1.40, fp:{ yFrom:1995, yTo:2026, minR:5.0, maxR:6.8 } },
        { id:'fresh_tv', cat:'filter', name:'🆕 Свежий сезон', desc:'Релизы 2023–2026 годов (+15% 🪙).', mult:1.15, fp:{ yFrom:2023, yTo:2026, minR:5.5 } }
      );
    }
    if (friendDrops >= 2) {
      pool.push({ id:'friend_stash', cat:'filter', name:'📨 Заначка от кореша', desc:'Колесо собирается только из вбросов друга (+25% 🪙).', mult:1.25, fp:{ friendDropsOnly:true } });
    }
    card = pool[Math.floor(Math.random() * pool.length)];
  } else if (r < 0.90) {
    const pool = [
      { id:'blind', cat:'chaos', name:'🙈 Слепое колесо', desc:'Названия на секторах скрыты под ??? до остановки (+30% 🪙). Честные рамки карточки.', mult:1.30, chaos:'blind' },
      { id:'elim_only', cat:'chaos', name:'💀 Только на выбывание', desc:'Режим лочится «На выбывание» до последнего выжившего (+20% 🪙).', mult:1.20, chaos:'elim_only' },
      { id:'crooked', cat:'chaos', name:'🤪 Кривые веса', desc:'Случайный перекос размеров всех секторов (+15% 🪙).', mult:1.15, chaos:'crooked' },
      { id:'giant', cat:'chaos', name:'🎡 Колесо-гигант', desc:'Сразу 16 случайных вариантов (+15% 🪙).', mult:1.15, chaos:'giant', fp:{ slots:16 } },
      { id:'fast3', cat:'chaos', name:'⚡ Быстрая рулетка', desc:'Ровно 3 случайных варианта без добавления своих (+15% 🪙).', mult:1.15, chaos:'fast3', fp:{ slots:3 } },
      { id:'hardcore', cat:'chaos', name:'🔥 Хардкор', desc:'Штраф за дроп ×2, но за прохождение ×1.5 монет!', mult:1.50, chaos:'hardcore' },
      { id:'long_review', cat:'chaos', name:'📝 Развёрнутый разнос', desc:'Напиши отзыв ≥100 символов и получи бонус за отзыв ×3 (+15 🪙).', mult:1.0, chaos:'long_review' }
    ];
    card = pool[Math.floor(Math.random() * pool.length)];
  } else {
    const pool = [
      { id:'gold_toilet', cat:'buff', name:'🚽 Золотой унитаз', desc:'Джекпот! ×1.5 монет за прохождение выпавшего тайтла.', mult:1.50, buff:'gold_toilet' },
      { id:'double_drop', cat:'buff', name:'💎 Двойной выхлоп', desc:'Мега-джекпот! ×2 монет за прохождение выпавшего тайтла.', mult:2.0, buff:'double_drop' },
      { id:'free_shield', cat:'buff', name:'🛡️ Бесплатный щит', desc:'1 бесплатное удаление сектора или щит на этот ролл.', mult:1.0, buff:'free_shield', freeActionLeft:1 },
      { id:'indulgence', cat:'buff', name:'😇 Индульгенция', desc:'Если тайтл окажется невыносимым — дроп без штрафа (0 🪙).', mult:1.0, buff:'indulgence' },
      { id:'free_reroll_card', cat:'buff', name:'🎟️ Халявный реролл', desc:'Первый перекрут на этом ролле бесплатный (не тратит недельный).', mult:1.0, buff:'free_reroll', freeRerollLeft:1 },
      { id:'blat', cat:'buff', name:'😎 Блат на колесе', desc:'Можешь добавить до 2 своих вариантов с весом ×2.', mult:1.0, buff:'blat', blatLeft:2 }
    ];
    card = pool[Math.floor(Math.random() * pool.length)];
  }

  p.wheelSlot = slot;
  ss.activeCard = card;
  ss.wheel = [];
  ss.lastEliminated = null;
  if (card.chaos === 'elim_only') ss.wheelMode = 'elim';

  playSound(card.cat === 'buff' ? 'win' : (card.cat === 'chaos' ? 'fart' : 'tick'));
  logEvent('🃏', `вытянул условие для «${SLOT_META[slot].label}»: ${card.name}`);
  saveMyPlayer({ feed: state.feed });
  renderWheelArea();
}

function getEffectiveFilterSpec(slot, card) {
  const fp = card?.fp || {};
  const antiRepeat = document.getElementById('fAntiRepeat').checked;
  const plat = document.getElementById('fPlatform').value;

  if (!card || card.cat === 'clean') {
    return {
      mode: 'clean',
      slots: fp.slots || +document.getElementById('fSlots').value || 8,
      yFrom: +document.getElementById('fYearFrom').value || 1985,
      yTo: +document.getElementById('fYearTo').value || 2026,
      minR: +document.getElementById('fMinRating').value || 5.5,
      maxR: 10,
      minV: +document.getElementById('fMinVotes').value || 500,
      minMeta: +document.getElementById('fMinMeta').value || 60,
      maxMeta: 100,
      plat,
      antiRepeat,
      incMovieGenre: document.getElementById('fIncludeMovieGenre').value,
      incCountry: document.getElementById('fIncludeCountry').value,
      incGameGenre: document.getElementById('fIncludeGameGenre').value,
      exclMovieGenres: [...excludedMovieGenres],
      exclCountries: [...excludedCountries],
      exclGameGenres: [...excludedGameGenres],
      steamOnly: slot === 'game' && (document.getElementById('wheelSteamOnly').checked || document.getElementById('fSteamOnly').checked),
      friendDropsOnly: false,
      noUS: false,
      minRuntime: 0,
      withGenre: '',
      genreLabel: ''
    };
  }

  // Hard condition card: ignores personal sliders/genres/countries/steam, keeps antiRepeat, platform & base popularity
  return {
    mode: 'card',
    slots: fp.slots || +document.getElementById('fSlots').value || 8,
    yFrom: fp.yFrom ?? (slot === 'game' ? 1995 : 1975),
    yTo: fp.yTo ?? 2026,
    minR: fp.minR ?? 5.0,
    maxR: fp.maxR ?? 10,
    minV: 350,
    minMeta: fp.minMeta ?? 55,
    maxMeta: fp.maxMeta ?? 100,
    plat,
    antiRepeat,
    incMovieGenre: '',
    incCountry: '',
    incGameGenre: '',
    exclMovieGenres: [],
    exclCountries: [],
    exclGameGenres: [],
    steamOnly: false,
    friendDropsOnly: Boolean(fp.friendDropsOnly),
    noUS: Boolean(fp.noUS),
    minRuntime: fp.minRuntime || 0,
    withGenre: fp.withGenre || '',
    genreLabel: fp.genreLabel || ''
  };
}

function buildConditionRuleTags(slot, card) {
  if (!card) return [];
  const spec = getEffectiveFilterSpec(slot, card);
  const tags = [];

  if (spec.friendDropsOnly) {
    tags.push('📨 Только вбросы друга');
  } else {
    tags.push(`📅 ${spec.yFrom}–${spec.yTo}`);
    if (slot === 'game') {
      tags.push(`MC ${spec.minMeta}${spec.maxMeta < 100 ? '–' + spec.maxMeta : '+'}`);
      if (spec.plat) tags.push(`💻 Платформа задана`);
    } else {
      tags.push(`★ ${Number(spec.minR).toFixed(1)}${spec.maxR < 10 ? '–' + Number(spec.maxR).toFixed(1) : '+'}`);
      if (slot === 'movie') tags.push(`👥 ${spec.minV}+ оценок`);
    }
    if (spec.withGenre) tags.push(`🎯 Жанр: ${spec.genreLabel || spec.withGenre}`);
    if (spec.mode === 'clean') {
      if (slot === 'movie' && spec.incMovieGenre) tags.push(`🎭 Только выбранный жанр`);
      if (slot === 'movie' && spec.incCountry) tags.push(`🌍 Страна: ${spec.incCountry}`);
      if (slot === 'game' && spec.incGameGenre) tags.push(`🎮 Жанр: ${spec.incGameGenre}`);
      if (spec.steamOnly) tags.push(`🎮 Только мой Steam`);
      if (slot === 'movie' && spec.exclMovieGenres.length) tags.push(`🚫 Жанров: ${spec.exclMovieGenres.length}`);
      if (slot === 'movie' && spec.exclCountries.length) tags.push(`🚫 Стран: ${spec.exclCountries.join(',')}`);
    }
    if (spec.noUS) tags.push(`🚫 Без США`);
    if (spec.minRuntime) tags.push(`⏱️ от ${spec.minRuntime} мин`);
  }

  if (spec.antiRepeat) tags.push('🛡️ Анти-повтор');
  return tags;
}

/* ===================== WHEEL & CONTRACTS UI ===================== */
function setWheelViewer(isFriend) {
  viewingFriendWheel = isFriend;
  document.getElementById('btnViewMyWheel').classList.toggle('active', !isFriend);
  document.getElementById('btnViewFriendWheel').classList.toggle('active', isFriend);
  renderWheelArea();
}

function selectContractSlot(slot) {
  if (viewingFriendWheel) return;
  const p = me();
  p.wheelSlot = slot;
  saveMyPlayer();
  renderWheelArea();
}

function onWheelModeChange() {
  if (viewingFriendWheel) return;
  const p = me();
  const ss = activeSlotState(p);
  if (ss.activeCard?.chaos === 'elim_only') {
    document.getElementById('wheelMode').value = 'elim';
    toast('Условие «Только на выбывание» не даёт сменить режим!');
    return;
  }
  ss.wheelMode = document.getElementById('wheelMode').value;
  saveMyPlayer();
}

function onSeriesSubChange() {
  if (viewingFriendWheel) return;
  const p = me();
  const ss = getSlotState(p, 'series_anime');
  ss.wheelSubType = document.getElementById('seriesSubType').value;
  saveMyPlayer();
}

function renderMandatoryBanner() {
  const box = document.getElementById('mandatoryBannerWrap');
  const mand = state.backlog.map((b, i) => ({ ...b, _idx: i })).filter(b => b.owner === activeUser && b.mandatory);
  if (!mand.length) { box.innerHTML = ''; return; }
  box.innerHTML = mand.map(m => `
    <div class="mandatory-banner">
      <div>
        <div style="font-weight:800;color:#ff8a80;font-size:14px;">📌 ПРИКАЗНОЙ ВБРОС ОТ ${USERS[m.recommendedBy]?.name?.toUpperCase() || 'ДРУГА'}!</div>
        <div style="font-size:15px;font-weight:700;margin-top:2px;">${typeIcon(m.type)} ${esc(m.title)} ${m.recommendNote ? `<span class="muted">— «${esc(m.recommendNote)}»</span>` : ''}</div>
      </div>
      <button class="primary" onclick="acceptMandatoryDrop(${m._idx})">✅ Принять в Дневник</button>
    </div>
  `).join('');
}

async function acceptMandatoryDrop(idx) {
  const it = state.backlog.splice(idx, 1)[0]; if (!it) return;
  const rich = await enrichMediaDetails(it);
  upsertDiaryUser(rich, activeUser, {
    status: 'playing', rating: '', review: '',
    hours: rich.hours || '', episodes: rich.episodes || '',
    fromEvent: true, fromDrop: true, mandatory: true
  });
  logEvent('📌', `принял приказной вброс «${rich.title}»`);
  savePaths({ backlog: state.backlog, diary: state.diary, feed: state.feed });
  renderAll();
  toast(`📌 «${rich.title}» принят в Дневник!`);
}

function renderWheelArea() {
  const p = viewedPlayer();
  const isMe = !viewingFriendWheel;
  const fName = USERS[friendKey()].name;
  const curSlot = p.wheelSlot || 'movie';
  const ss = getSlotState(p, curSlot);

  const wrEl = document.getElementById('weeklyRerollTag');
  if (isMe) {
    wrEl.style.display = 'inline-block';
    wrEl.textContent = p.freeRerollUsed ? '🔄 Недельный реролл: потрачен' : '🔄 Бесплатный реролл недели: доступен';
    wrEl.style.opacity = p.freeRerollUsed ? '0.6' : '1';
  } else {
    wrEl.style.display = 'none';
  }

  // 3 independent contract slots (switching between them is always free!)
  const cBar = document.getElementById('contractsBar');
  cBar.innerHTML = ['movie', 'game', 'series_anime'].map(slot => {
    const c = p.contracts?.[slot];
    const slotSt = getSlotState(p, slot);
    const sel = curSlot === slot;
    const meta = SLOT_META[slot];
    let subLine = '<span class="muted" style="font-weight:400;">Слот свободен для ролла</span>';
    if (c) subLine = esc(c.title);
    else if (slotSt.pendingWinner) subLine = `<span style="color:var(--gold);">🏆 Выпало: ${esc(slotSt.pendingWinner.item.title)}</span>`;
    else if (slotSt.activeCard) subLine = `<span style="color:var(--accent);">🃏 ${esc(slotSt.activeCard.name)} (${slotSt.wheel.length} сек.)</span>`;

    return `
      <div class="contract-slot ${sel ? 'selected' : ''} ${c ? 'busy' : ''}" onclick="selectContractSlot('${slot}')">
        <div class="cs-head">
          <span>${meta.icon} ${meta.label}</span>
          <span style="color:${c ? 'var(--dimas)' : 'var(--muted)'};">${c ? '⏳ Контракт' : (slotSt.activeCard ? '🃏 В ролле' : '✅ Свободен')}</span>
        </div>
        <div class="cs-title">${subLine}</div>
      </div>`;
  }).join('');

  // Pending winner box for active slot
  const pwBox = document.getElementById('pendingWinnerBox');
  if (isMe && ss.pendingWinner) {
    const pw = ss.pendingWinner;
    const it = pw.item;
    const nextCost = getNextRerollCost(p, ss);
    pwBox.style.display = 'block';
    pwBox.innerHTML = `
      <div class="pending-box">
        <div class="row" style="justify-content:space-between;align-items:flex-start;">
          <div class="row" style="align-items:flex-start;">
            ${it.poster ? `<img src="${esc(it.poster)}" style="width:72px;border-radius:10px;">` : `<div style="width:64px;height:90px;background:var(--bg2);border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:28px;">${typeIcon(it.type)}</div>`}
            <div class="col" style="gap:4px;">
              <div style="font-size:12px;color:var(--gold);font-weight:800;">🏆 ВЫПАЛ КОНТРАКТ (${SLOT_META[pw.slot].label.toUpperCase()})</div>
              <div style="font-size:20px;font-weight:900;">${esc(it.title)} ${it.year ? `<span class="muted">(${it.year})</span>` : ''}</div>
              <div class="muted">${pw.card ? `Условие: <b>${esc(pw.card.name)}</b>` : ''} ${it.extRating ? `• ★ ${it.extRating}` : ''}</div>
              <div class="row" style="margin-top:4px;">
                ${it.url ? `<a href="${esc(it.url)}" target="_blank" class="tag">🔗 Карточка</a>` : ''}
                <a href="https://www.google.com/search?q=${encodeURIComponent(it.title + ' ' + (TYPE_META[it.type]?.label||''))}" target="_blank" class="tag">🔍 Google</a>
              </div>
            </div>
          </div>
          <div class="col" style="gap:6px;min-width:200px;">
            <button class="primary" onclick="acceptPendingWinner()">✅ Принять судьбу</button>
            <button onclick="rerollPendingWinner()">🔄 Перекрутить (${nextCost === 0 ? 'Бесплатно' : nextCost + ' 🪙'})</button>
            <button class="small" onclick="openModal('techRerollModal')">🛠️ Технический реролл (0 🪙)</button>
          </div>
        </div>
      </div>`;
  } else {
    pwBox.style.display = 'none';
    pwBox.innerHTML = '';
  }

  // Condition card box + active filter tags
  const ccBox = document.getElementById('conditionCardBox');
  const slotBusy = Boolean(p.contracts?.[curSlot]);
  if (!ss.activeCard) {
    ccBox.innerHTML = isMe ? `
      <div class="cond-card">
        <div class="row" style="justify-content:space-between;">
          <div>
            <b>🃏 Условие раунда</b>
            <div class="muted" style="font-size:12px;">${slotBusy ? 'Этот слот уже занят активным контрактом — переключись на другой слот сверху.' : `Вытяни условие для направления «${SLOT_META[curSlot].label}», чтобы разблокировать колесо.`}</div>
          </div>
          <button class="primary" ${slotBusy ? 'disabled' : ''} onclick="rollConditionCard('${curSlot}')">🃏 Вытянуть условие</button>
        </div>
      </div>` : `<div class="cond-card muted">У ${fName} в этом слоте сейчас нет активной карточки условия.</div>`;
  } else {
    const c = ss.activeCard;
    const ruleTags = buildConditionRuleTags(curSlot, c);
    ccBox.innerHTML = `
      <div class="cond-card cat-${c.cat}">
        <div class="row" style="justify-content:space-between;">
          <div>
            <div style="font-weight:800;font-size:14.5px;">${esc(c.name)}</div>
            <div class="muted" style="font-size:12.5px;margin-top:2px;">${esc(c.desc)}</div>
          </div>
          ${isMe && !ss.pendingWinner ? `<button class="small" onclick="buyConditionReroll()" title="Заменить условие на новое">🃏 Реролл (30 🪙)</button>` : ''}
        </div>
        <div class="cond-tags">${ruleTags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>
      </div>`;
  }

  document.getElementById('wheelCardTitle').textContent = isMe
    ? `🎡 ${SLOT_META[curSlot].icon} ${SLOT_META[curSlot].label}`
    : `👀 Колесо ${fName} (${SLOT_META[curSlot].label})`;
  document.getElementById('wheelMode').value = ss.wheelMode || 'normal';
  document.getElementById('wheelMode').disabled = !isMe || ss.activeCard?.chaos === 'elim_only';
  document.getElementById('seriesSubType').style.display = (isMe && curSlot === 'series_anime') ? 'inline-block' : 'none';
  document.getElementById('seriesSubType').value = getSlotState(p, 'series_anime').wheelSubType || 'mix';
  document.getElementById('wheelSteamLabel').style.display = (isMe && curSlot === 'game') ? 'inline-flex' : 'none';
  document.getElementById('wheelControlsMy').style.display = isMe ? 'block' : 'none';
  document.getElementById('wheelControlsFriend').style.display = isMe ? 'none' : 'block';
  document.getElementById('wheelManualAddRow').style.display = (isMe && ss.activeCard && ss.activeCard.chaos !== 'fast3') ? 'flex' : 'none';

  const canSpin = isMe && ss.activeCard && !ss.pendingWinner && !slotBusy && ss.wheel.length >= 2;
  document.getElementById('spinBtn').disabled = !canSpin;
  document.getElementById('btnLoadWheel').disabled = !isMe || !ss.activeCard || Boolean(ss.pendingWinner) || slotBusy;

  const restBtn = document.getElementById('btnRestoreSector');
  restBtn.style.display = (isMe && ss.lastEliminated && !ss.pendingWinner) ? 'inline-flex' : 'none';

  drawWheel();
  renderWheelList();
}

function getNextRerollCost(p, ss) {
  if (ss?.activeCard?.buff === 'free_reroll' && ss.activeCard.freeRerollLeft > 0) return 0;
  if (!p.freeRerollUsed) return 0;
  const costs = [25, 50, 100];
  return costs[Math.min(p.rerollStreak || 0, costs.length - 1)];
}

async function acceptPendingWinner() {
  const p = me();
  const ss = activeSlotState(p);
  if (!ss.pendingWinner) return;
  const { item, slot, card } = ss.pendingWinner;
  const rich = await enrichMediaDetails(item);
  const entry = upsertDiaryUser(rich, activeUser, {
    status: 'playing', rating: '', review: '',
    hours: rich.hours || '', episodes: rich.episodes || '',
    fromEvent: true,
    fromDrop: Boolean(item.recommendedBy),
    conditionCard: card || null
  });
  if (!p.contracts || typeof p.contracts !== 'object') p.contracts = { movie: null, game: null, series_anime: null };
  p.contracts[slot] = { diaryId: entry.id, title: entry.title, card: card || null, startedAt: Date.now() };
  ss.pendingWinner = null;
  ss.activeCard = null;
  ss.lastEliminated = null;
  ss.wheel = [];
  p.rerollStreak = 0;

  logEvent('✅', `принял контракт по колесу: «${entry.title}»`);
  saveMyPlayer({ diary: state.diary, feed: state.feed });
  renderAll();
  toast(`✅ «${entry.title}» добавлен в Дневник! Удачи!`);
}

function rerollPendingWinner() {
  const p = me();
  const ss = activeSlotState(p);
  if (!ss.pendingWinner) return;
  const cost = getNextRerollCost(p, ss);
  if (cost > 0 && p.coins < cost) { toast(`Не хватает монет! Нужно ${cost} 🪙.`); return; }

  if (ss.activeCard?.buff === 'free_reroll' && ss.activeCard.freeRerollLeft > 0) {
    ss.activeCard.freeRerollLeft--;
  } else if (!p.freeRerollUsed && cost === 0) {
    p.freeRerollUsed = true;
  } else {
    addCoins(activeUser, -cost, 0);
    p.rerollStreak = (p.rerollStreak || 0) + 1;
  }

  const droppedTitle = ss.pendingWinner.item.title;
  ss.pendingWinner = null;
  playSound('fart');
  logEvent('🔄', `перекрутил «${droppedTitle}» (${cost === 0 ? 'бесплатно' : `-${cost} 🪙`})`);
  saveMyPlayer({ feed: state.feed });
  renderWheelArea();
  toast('🔄 Можно крутить заново!');
}

function confirmTechReroll() {
  const p = me();
  const ss = activeSlotState(p);
  if (!ss.pendingWinner) return;
  const rawType = document.getElementById('techReasonType').value;
  const [scope, baseReason] = rawType.split(':');
  const note = document.getElementById('techReasonNote').value.trim();
  const fullReason = note ? `${baseReason} (${note})` : baseReason;
  const it = ss.pendingWinner.item;

  ss.wheel = ss.wheel.filter(x => x.id !== it.id && normTitle(x.title) !== normTitle(it.title));
  if (scope === 'global') {
    if (!state.globalTrash.some(x => x.id === it.id)) {
      state.globalTrash.unshift({ id: it.id, title: it.title, type: it.type, reason: fullReason, by: activeUser, ts: Date.now() });
    }
  } else {
    if (!p.banList.some(x => x.id === it.id)) {
      p.banList.unshift({ id: it.id, title: it.title, type: it.type });
    }
  }

  ss.pendingWinner = null;
  document.getElementById('techReasonNote').value = '';
  closeModal('techRerollModal');

  state.feed.unshift({
    id: Date.now() + '_' + Math.random().toString(36).slice(2,6),
    user: activeUser,
    icon: '🛠️',
    text: `сделал техреролл «${it.title}» — причина: ${fullReason}`,
    ts: Date.now(),
    techReroll: { title: it.title, reason: fullReason, fined: false }
  });
  if (state.feed.length > 60) state.feed.length = 60;

  saveMyPlayer({ globalTrash: state.globalTrash, feed: state.feed });
  renderAll();
  toast('🛠️ Техреролл выполнен! Условие сохранено.');
}

function fineFriendTechReroll(feedId) {
  const item = state.feed.find(f => f.id === feedId);
  if (!item || !item.techReroll || item.techReroll.fined) return;
  if (item.user === activeUser) { toast('Себя штрафовать нельзя 😄'); return; }
  if (!confirm(`Оштрафовать ${USERS[item.user].name} на 25 🪙 за левый техреролл «${item.techReroll.title}»?`)) return;

  item.techReroll.fined = true;
  item.techReroll.finedBy = activeUser;
  addCoins(item.user, -25, 0);
  logEvent('⚖️', `оштрафовал ${USERS[item.user].name} на 25 🪙 за техреролл «${item.techReroll.title}»`);
  playSound('fart');
  savePaths({ ['players/' + item.user]: state.players[item.user], feed: state.feed });
  renderFeed();
  toast(`⚖️ Штраф -25 🪙 выписан!`);
}

/* ===================== WHEEL DRAWING & SPINNING ===================== */
function drawWheel() {
  const p = viewedPlayer();
  const ss = activeSlotState(p);
  const cv = document.getElementById('wheelCanvas'), ctx = cv.getContext('2d');
  const cx = cv.width / 2, cy = cv.height / 2, r = cx - 8;
  ctx.clearRect(0, 0, cv.width, cv.height);

  if (!ss.wheel.length) {
    ctx.fillStyle = '#281e18'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#b39c8d'; ctx.font = 'bold 17px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(ss.activeCard ? 'Нажми «Загрузить варианты»' : 'Сначала вытяни условие 🃏', cx, cy);
    return;
  }

  const blind = ss.activeCard?.chaos === 'blind' && !ss.pendingWinner;
  const totalW = ss.wheel.reduce((s, it) => s + (it.weight || 1), 0);
  let cur = wheelAngle - Math.PI / 2;

  ss.wheel.forEach((it, idx) => {
    const slice = ((it.weight || 1) / totalW) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, cur, cur + slice); ctx.closePath();
    ctx.fillStyle = it.shield ? '#0284c7' : (it.addedBy === 'dimas' ? '#166534' : (it.addedBy === 'leha' ? '#075985' : SLICE_PALETTE[idx % SLICE_PALETTE.length]));
    ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(cur + slice / 2);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'right';
    const txt = blind ? `??? #${idx+1}` : ((it.shield ? '🛡️ ' : '') + (it.title.length > 20 ? it.title.slice(0,18) + '…' : it.title));
    ctx.fillText(txt, r - 14, 5);
    ctx.restore();
    cur += slice;
  });

  ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI*2);
  ctx.fillStyle = '#140f0c'; ctx.fill(); ctx.strokeStyle = '#e5a93c'; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('💩', cx, cy + 1);
}

function renderWheelList() {
  const p = viewedPlayer();
  const ss = activeSlotState(p);
  const targetUser = viewingFriendWheel ? friendKey() : activeUser;
  const blind = ss.activeCard?.chaos === 'blind' && !ss.pendingWinner;
  document.getElementById('wheelCount').textContent = ss.wheel.length;
  const box = document.getElementById('wheelList');

  if (!ss.wheel.length) {
    box.innerHTML = '<p class="muted" style="text-align:center;padding:20px;">Пусто.</p>';
    return;
  }

  const totalW = ss.wheel.reduce((s, x) => s + (x.weight || 1), 0);
  const hasFreeAction = !viewingFriendWheel && ss.activeCard?.buff === 'free_shield' && ss.activeCard.freeActionLeft > 0;

  box.innerHTML = ss.wheel.map((it, i) => {
    const pct = Math.round(((it.weight || 1) / totalW) * 100);
    const dotCls = it.addedBy === 'dimas' ? 'dot-dimas' : (it.addedBy === 'leha' ? 'dot-leha' : 'dot-auto');
    const titleStr = blind ? `??? Скрытый сектор #${i+1}` : it.title;
    return `
      <div class="wheel-item ${it.shield ? 'shielded' : ''}">
        <div class="left">
          <span class="dot-user ${dotCls}"></span>
          <span>${it.shield ? '🛡️' : typeIcon(it.type)}</span>
          <span class="title" title="${esc(titleStr)}">${esc(titleStr)}</span>
          <span class="tag">${pct}%</span>
        </div>
        <div class="row" style="gap:4px;flex-wrap:nowrap;">
          ${!blind ? `<button class="small" onclick="openItemInfo(${i})" title="Описание">ℹ️</button>` : ''}
          ${ss.wheelMode === 'elim' && !it.shield ? `<button class="small" onclick="buySectorShield('${targetUser}',${i})" title="Щит (${hasFreeAction?'Бесплатно':'50 🪙'})">🛡️</button>` : ''}
          <button class="small" onclick="buyDoubleSector('${targetUser}',${i})" title="Увеличить шанс ×2 (70 🪙)">×2</button>
          <button class="small danger" onclick="buyDeleteSector('${targetUser}',${i})" title="Удалить сектор (${hasFreeAction?'Бесплатно':'100 🪙'})">✂️</button>
        </div>
      </div>`;
  }).join('');
}

function getSliceAtPointer(ss) {
  const totalW = ss.wheel.reduce((s, it) => s + (it.weight || 1), 0);
  let norm = ((-wheelAngle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
  let acc = 0;
  for (let i = 0; i < ss.wheel.length; i++) {
    acc += ((ss.wheel[i].weight || 1) / totalW) * Math.PI * 2;
    if (norm <= acc) return i;
  }
  return ss.wheel.length - 1;
}

function spinWheel() {
  if (viewingFriendWheel) return;
  const p = me();
  const curSlot = p.wheelSlot || 'movie';
  const ss = getSlotState(p, curSlot);
  if (isSpinning || !ss.activeCard || ss.pendingWinner || p.contracts?.[curSlot] || ss.wheel.length < 2) return;

  isSpinning = true;
  ss.lastEliminated = null;
  const dur = (+document.getElementById('spinSec').value || 6) * 1000;
  const startA = wheelAngle;
  const targetA = startA + (5 + Math.random() * 5) * Math.PI * 2 + Math.random() * Math.PI * 2;
  const startT = performance.now();
  let lastIdx = -1;

  function frame(now) {
    const prog = Math.min(1, (now - startT) / dur);
    wheelAngle = startA + (targetA - startA) * (1 - Math.pow(1 - prog, 4));
    drawWheel();
    const curIdx = getSliceAtPointer(ss);
    if (curIdx !== lastIdx) { playSound('tick'); lastIdx = curIdx; }
    if (prog < 1) requestAnimationFrame(frame);
    else {
      isSpinning = false;
      const winIdx = getSliceAtPointer(ss);
      if (ss.wheelMode === 'elim' && ss.wheel.length > 2) {
        const hit = ss.wheel[winIdx];
        if (hit.shield) {
          hit.shield = false;
          playSound('win');
          toast(`🛡️ Щит спас «${hit.title}» от вылета!`);
          logEvent('🛡️', `щит спас «${hit.title}» на колесе!`);
          saveMyPlayer({ feed: state.feed });
          renderWheelArea();
          return;
        }
        const dropped = ss.wheel.splice(winIdx, 1)[0];
        ss.lastEliminated = { item: dropped, index: winIdx };
        playSound('fart');
        toast(`🚽 Выбывает: ${dropped.title}! Осталось: ${ss.wheel.length}`);
        saveMyPlayer();
        renderWheelArea();
      } else {
        let winner;
        if (ss.wheelMode === 'elim') {
          const hit = ss.wheel[winIdx];
          if (hit.shield) {
            hit.shield = false;
            playSound('win');
            toast(`🛡️ Щит спас «${hit.title}» в финале! Крути ещё раз!`);
            saveMyPlayer();
            renderWheelArea();
            return;
          }
          winner = ss.wheel[1 - winIdx];
        } else {
          winner = ss.wheel[winIdx];
        }
        ss.pendingWinner = { item: winner, slot: curSlot, card: ss.activeCard };
        playSound('win');
        logEvent('🎡', `выкрутил на колесе «${winner.title}»`);
        saveMyPlayer({ feed: state.feed });
        renderWheelArea();
      }
    }
  }
  requestAnimationFrame(frame);
}

/* ===================== SHOP ACTIONS & WHEEL MODS ===================== */
function buySectorShield(targetUser, idx) {
  const targetP = state.players[targetUser];
  const ss = activeSlotState(targetP);
  const it = ss.wheel[idx]; if (!it || it.shield) return;
  const free = (targetUser === activeUser && activeSlotState(me()).activeCard?.buff === 'free_shield' && activeSlotState(me()).activeCard.freeActionLeft > 0);
  if (!free && me().coins < 50) { toast('Нужно 50 🪙 для щита!'); return; }
  if (free) activeSlotState(me()).activeCard.freeActionLeft--;
  else addCoins(activeUser, -50, 0);
  it.shield = true;
  logEvent('🛡️', `повесил щит на «${it.title}»${targetUser !== activeUser ? ' (у друга)' : ''}`);
  savePaths({ ['players/' + activeUser]: me(), ['players/' + targetUser]: targetP, feed: state.feed });
  renderWheelArea();
  toast('🛡️ Щит установлен!');
}

function buyDoubleSector(targetUser, idx) {
  const targetP = state.players[targetUser];
  const ss = activeSlotState(targetP);
  const it = ss.wheel[idx]; if (!it) return;
  if (me().coins < 70) { toast('Нужно 70 🪙 для ×2!'); return; }
  addCoins(activeUser, -70, 0);
  it.weight = +((it.weight || 1) * 2).toFixed(1);
  logEvent('⚖️', `увеличил сектор «${it.title}» в 2 раза${targetUser !== activeUser ? ' на колесе друга' : ''} (-70 🪙)`);
  savePaths({ ['players/' + activeUser]: me(), ['players/' + targetUser]: targetP, feed: state.feed });
  renderWheelArea();
  toast(`⚖️ Шанс «${it.title}» увеличен ×2!`);
}

function buyDeleteSector(targetUser, idx) {
  const targetP = state.players[targetUser];
  const ss = activeSlotState(targetP);
  if (ss.wheel.length <= 2) { toast('На колесе должно остаться минимум 2 варианта!'); return; }
  const it = ss.wheel[idx]; if (!it) return;
  const free = (targetUser === activeUser && activeSlotState(me()).activeCard?.buff === 'free_shield' && activeSlotState(me()).activeCard.freeActionLeft > 0);
  if (!free && me().coins < 100) { toast('Нужно 100 🪙 для удаления сектора!'); return; }
  if (free) activeSlotState(me()).activeCard.freeActionLeft--;
  else addCoins(activeUser, -100, 0);
  ss.wheel.splice(idx, 1);
  playSound('fart');
  logEvent('✂️', `удалил сектор «${it.title}»${targetUser !== activeUser ? ' с колеса друга' : ''}`);
  savePaths({ ['players/' + activeUser]: me(), ['players/' + targetUser]: targetP, feed: state.feed });
  renderWheelArea();
  toast(`✂️ Сектор «${it.title}» удалён!`);
}

function buyRestoreSector() {
  const p = me();
  const ss = activeSlotState(p);
  if (!ss.lastEliminated) return;
  if (p.coins < 60) { toast('Нужно 60 🪙 для восстановления сектора!'); return; }
  addCoins(activeUser, -60, 0);
  ss.wheel.splice(Math.min(ss.lastEliminated.index, ss.wheel.length), 0, ss.lastEliminated.item);
  const title = ss.lastEliminated.item.title;
  ss.lastEliminated = null;
  logEvent('♻️', `восстановил вылетевший сектор «${title}» (-60 🪙)`);
  saveMyPlayer({ feed: state.feed });
  renderWheelArea();
  toast(`♻️ «${title}» вернулся на колесо!`);
}

function buyConditionReroll() {
  const p = me();
  const curSlot = p.wheelSlot || 'movie';
  const ss = getSlotState(p, curSlot);
  if (!ss.activeCard || ss.pendingWinner) { toast('Сейчас нет активной карточки для реролла!'); return; }
  if (p.coins < 30) { toast('Нужно 30 🪙 для реролла условия!'); return; }
  addCoins(activeUser, -30, 0);
  ss.activeCard = null;
  rollConditionCard(curSlot);
  toast('🃏 Условие заменено (-30 🪙)!');
}

/* ===================== SCREAMER & IMAGE SHOP ===================== */
function openSendMediaModal(kind) {
  currentSendMediaKind = kind;
  const cost = kind === 'screamer' ? 150 : 15;
  document.getElementById('smTitle').textContent = kind === 'screamer' ? `👻 Скример другу (${cost} 🪙)` : `🖼️ Картинка другу (${cost} 🪙)`;
  document.getElementById('smSubmitBtn').textContent = `Отправить (${cost} 🪙)`;
  document.getElementById('smUrl').value = MEDIA_PRESETS[kind][0].url;
  document.getElementById('smCaption').value = kind === 'screamer' ? 'БУ!! ИДИ ПРОХОДИ ИГРУ!' : '';
  document.getElementById('smPresets').innerHTML = MEDIA_PRESETS[kind].map(p =>
    `<button type="button" class="small" onclick="document.getElementById('smUrl').value='${p.url}'">${p.label}</button>`
  ).join('');
  openModal('sendMediaModal');
}

function submitSendMedia() {
  const kind = currentSendMediaKind;
  const cost = kind === 'screamer' ? 150 : 15;
  const url = document.getElementById('smUrl').value.trim();
  const caption = document.getElementById('smCaption').value.trim();
  if (!url) { toast('Вставь ссылку на картинку!'); return; }
  if (me().coins < cost) { toast(`Не хватает монет! Нужно ${cost} 🪙.`); return; }

  addCoins(activeUser, -cost, 0);
  const fk = friendKey();
  state.players[fk].inbox.push({
    id: 'msg_' + Date.now(), kind, from: activeUser, url, caption, createdAt: Date.now()
  });
  logEvent(kind === 'screamer' ? '👻' : '🖼️', kind === 'screamer' ? `зарядил скример для ${USERS[fk].name}!` : `отправил картинку ${USERS[fk].name}`);
  savePaths({ ['players/' + activeUser]: me(), ['players/' + fk]: state.players[fk], feed: state.feed });
  closeModal('sendMediaModal');
  toast(kind === 'screamer' ? '👻 Скример заряжен в засаду!' : '🖼️ Картинка улетела другу!');
}

function openMandatoryDropModal() {
  document.getElementById('mdInput').value = '';
  document.getElementById('mdNote').value = '';
  selectedAcItem.md = null;
  openModal('mandatoryDropModal');
}

function submitMandatoryDrop() {
  const title = document.getElementById('mdInput').value.trim();
  if (!title) return;
  if (me().coins < 150) { toast('Не хватает монет! Нужно 150 🪙.'); return; }
  const type = document.getElementById('mdType').value;
  const note = document.getElementById('mdNote').value.trim();
  const fk = friendKey();
  const base = selectedAcItem.md ? { ...selectedAcItem.md } : {
    id: 'md_' + Date.now(), type, title, year: '', poster: '', desc: '', genres: [], extRating: '', url: ''
  };
  addCoins(activeUser, -150, 0);
  state.backlog.unshift({
    ...base, owner: fk, recommendedBy: activeUser, recommendNote: note, mandatory: true, addedAt: Date.now()
  });
  logEvent('📌', `выдал ПРИКАЗНОЙ вброс ${USERS[fk].name}: «${base.title}» (-150 🪙)`);
  saveMyPlayer({ backlog: state.backlog, feed: state.feed });
  closeModal('mandatoryDropModal');
  renderBacklog();
  toast(`📌 Приказной вброс улетел к ${USERS[fk].name}!`);
}

function checkInbox() {
  const p = me();
  if (!p.inbox || !p.inbox.length) return;
  const scrIdx = p.inbox.findIndex(x => x.kind === 'screamer');
  if (scrIdx !== -1 && !armedScreamer) {
    armedScreamer = p.inbox[scrIdx];
  }
  const imgIdx = p.inbox.findIndex(x => x.kind === 'image');
  if (imgIdx !== -1 && !document.getElementById('incomingImgModal').classList.contains('open')) {
    const msg = p.inbox.splice(imgIdx, 1)[0];
    document.getElementById('incImgFrom').textContent = `🖼️ Посылка от ${USERS[msg.from]?.name || 'друга'}`;
    document.getElementById('incImgEl').src = msg.url;
    document.getElementById('incImgCap').textContent = msg.caption || '';
    openModal('incomingImgModal');
    saveMyPlayer();
  }
}

document.addEventListener('click', () => {
  if (!armedScreamer) return;
  const msg = armedScreamer;
  armedScreamer = null;
  me().inbox = me().inbox.filter(x => x.id !== msg.id);
  saveMyPlayer();
  document.getElementById('screamerImg').src = msg.url;
  document.getElementById('screamerText').textContent = msg.caption || 'БУ!! 👻';
  document.getElementById('screamerOverlay').classList.add('show');
  playSound('scream');
}, true);

function closeScreamer() { document.getElementById('screamerOverlay').classList.remove('show'); }
function closeIncomingImg() { closeModal('incomingImgModal'); checkInbox(); }

/* ===================== BETS ===================== */
function renderShopAndBets() {
  renderHUD();
  const fk = friendKey();
  const fName = USERS[fk].name;
  const openTitles = state.diary.filter(d => d.users[fk] && !d.users[fk].rating && d.users[fk].status !== 'dropped');

  const formBox = document.getElementById('betFormBox');
  if (!openTitles.length) {
    formBox.innerHTML = `<p class="muted">У ${fName} сейчас нет тайтлов без оценки в Дневнике — ставить пока не на что.</p>`;
  } else {
    formBox.innerHTML = `
      <select id="betDiaryId">${openTitles.map(d => `<option value="${esc(d.id)}">${typeIcon(d.type)} ${esc(d.title)}</option>`).join('')}</select>
      <div class="grid-even" style="gap:8px;">
        <select id="betKind" onchange="updateBetValueSelect()">
          <option value="range">Диапазон (25 → 40 🪙)</option>
          <option value="exact">Точная оценка (25 → 125 🪙)</option>
        </select>
        <select id="betVal"></select>
      </div>
      <button class="primary" onclick="placeBet()">🎰 Поставить 25 🪙</button>`;
    updateBetValueSelect();
  }

  const listBox = document.getElementById('betsListBox');
  if (!state.bets.length) {
    listBox.innerHTML = '<p class="muted">Ставок пока не было.</p>';
    return;
  }
  listBox.innerHTML = state.bets.map(b => {
    const stTag = b.status === 'won' ? `<span class="tag" style="color:var(--dimas);border-color:var(--dimas);">✅ +${b.payout} 🪙</span>`
      : (b.status === 'lost' ? `<span class="tag" style="color:var(--danger);border-color:var(--danger);">❌ Мимо</span>`
      : `<span class="tag" style="color:var(--gold);border-color:var(--gold);">⏳ Ждём оценку</span>`);
    const guessTxt = (b.bettor === activeUser || b.status !== 'open')
      ? (b.kind === 'range' ? `диапазон ${b.value}` : `точно ${b.value}/10`)
      : 'секрет до оценки 🤫';
    return `
      <div class="wheel-item" style="flex-direction:column;align-items:stretch;gap:4px;">
        <div class="row" style="justify-content:space-between;">
          <b>${USERS[b.bettor].emoji} ${esc(b.title)}</b>
          ${stTag}
        </div>
        <div class="muted" style="font-size:12px;">На оценку ${USERS[b.target].name}: <b>${guessTxt}</b> • Ставка ${b.stake} 🪙</div>
      </div>`;
  }).join('');
}

function updateBetValueSelect() {
  const kind = document.getElementById('betKind')?.value;
  const sel = document.getElementById('betVal'); if (!sel) return;
  if (kind === 'range') {
    sel.innerHTML = ['1-4','5-6','7-8','9-10'].map(v => `<option value="${v}">${v}</option>`).join('');
  } else {
    sel.innerHTML = [10,9,8,7,6,5,4,3,2,1].map(v => `<option value="${v}">★ ${v}/10</option>`).join('');
  }
}

function placeBet() {
  const diaryId = document.getElementById('betDiaryId').value;
  const kind = document.getElementById('betKind').value;
  const value = document.getElementById('betVal').value;
  const d = state.diary.find(x => x.id === diaryId); if (!d) return;
  if (me().coins < 25) { toast('Нужно 25 🪙 для ставки!'); return; }
  if (state.bets.some(b => b.bettor === activeUser && b.diaryId === diaryId && b.status === 'open')) {
    toast('Ты уже поставил на этот тайтл!'); return;
  }
  addCoins(activeUser, -25, 0);
  state.bets.unshift({
    id: 'bet_' + Date.now(), bettor: activeUser, target: friendKey(), diaryId, title: d.title,
    kind, value, stake: 25, payout: kind === 'range' ? 40 : 125, status: 'open', createdAt: Date.now()
  });
  logEvent('🎰', `поставил 25 🪙 на оценку ${USERS[friendKey()].name} за «${d.title}»`);
  saveMyPlayer({ bets: state.bets, feed: state.feed });
  renderShopAndBets();
  toast('🎰 Ставка принята!');
}

function resolveBetsForDiary(diaryId, targetUser, ratingNum) {
  let changed = false;
  const r = Number(ratingNum);
  if (!r) return false;
  state.bets.forEach(b => {
    if (b.status !== 'open' || b.diaryId !== diaryId || b.target !== targetUser) return;
    let won = false;
    if (b.kind === 'exact') won = Number(b.value) === r;
    else {
      const [lo, hi] = b.value.split('-').map(Number);
      won = r >= lo && r <= hi;
    }
    b.status = won ? 'won' : 'lost';
    b.resolvedAt = Date.now();
    if (won) {
      addCoins(b.bettor, b.payout, b.payout);
      logEvent('💰', `выиграл ставку на «${b.title}» (+${b.payout} 🪙)!`);
    } else {
      logEvent('📉', `проиграл ставку на оценку «${b.title}»`);
    }
    changed = true;
  });
  return changed;
}

/* ===================== POOL FETCHING FOR ACTIVE ROUND ===================== */
async function tmdbFetchJson(pathWithQuery) {
  const directUrl = `https://api.themoviedb.org/3${pathWithQuery}`;
  try {
    const r = await fetch(directUrl);
    if (r.ok) return await r.json();
  } catch (e) {}
  // Fallback through Cloudflare Worker proxy if direct TMDB is blocked/unreachable
  return await fetchViaCorsProxy(directUrl);
}

async function loadPoolForActiveRound() {
  const p = me();
  const curSlot = p.wheelSlot || 'movie';
  const ss = getSlotState(p, curSlot);
  if (!ss.activeCard) { toast('Сначала вытяни карточку условия!'); return; }

  const spec = getEffectiveFilterSpec(curSlot, ss.activeCard);

  if (spec.friendDropsOnly) {
    const recs = state.backlog.filter(b => b.owner === activeUser && b.recommendedBy);
    if (recs.length >= 2) {
      ss.wheel = recs.map(x => ({ ...x, weight: 1, addedBy: x.recommendedBy }));
      applyChaosToWheel(ss);
      saveMyPlayer(); renderWheelArea();
      toast(`📨 Загружено ${ss.wheel.length} вбросов от друга!`);
      return;
    }
  }

  toast('🎲 Собираем пул...');
  const bannedIds = new Set([...p.banList.map(b => b.id), ...state.globalTrash.map(b => b.id)]);
  const diaryTitles = new Set(state.diary.filter(d => d.users && d.users[activeUser]).map(d => normTitle(d.title)));
  const allow = it => !bannedIds.has(it.id) && (!spec.antiRepeat || !diaryTitles.has(normTitle(it.title)));

  let pool = [];

  if (curSlot === 'movie') {
    if (state.apiKeys.tmdb) {
      try {
        let q = `/discover/movie?api_key=${encodeURIComponent(state.apiKeys.tmdb)}&language=ru-RU&vote_average.gte=${spec.minR}&vote_average.lte=${spec.maxR}&vote_count.gte=${spec.minV}&primary_release_date.gte=${spec.yFrom}-01-01&primary_release_date.lte=${spec.yTo}-12-31`;
        if (spec.withGenre) {
          q += `&with_genres=${spec.withGenre}`;
        } else if (spec.mode === 'clean') {
          if (spec.incMovieGenre) q += `&with_genres=${spec.incMovieGenre}`;
          else if (spec.exclMovieGenres.length) q += `&without_genres=${spec.exclMovieGenres.join(',')}`;
        }
        if (spec.mode === 'clean' && spec.incCountry) {
          q += `&with_origin_country=${encodeURIComponent(spec.incCountry)}`;
        } else {
          const exC = new Set(spec.mode === 'clean' ? spec.exclCountries : []);
          if (spec.noUS) exC.add('US');
          if (exC.size) q += `&without_origin_country=${[...exC].join(',')}`;
        }
        if (spec.minRuntime) q += `&with_runtime.gte=${spec.minRuntime}`;

        const d1 = await tmdbFetchJson(q + '&page=1');
        if (d1) {
          const rp = Math.floor(Math.random() * Math.min(d1.total_pages || 1, 120)) + 1;
          const d2 = await tmdbFetchJson(q + '&page=' + rp) || d1;
          pool = shuffle((d2.results || []).map(m => ({
            id:'tmdb_'+m.id, tmdbId:m.id, type:'movie', title:m.title||m.original_title,
            year:(m.release_date||'').slice(0,4), poster:m.poster_path?'https://image.tmdb.org/t/p/w342'+m.poster_path:'',
            desc:m.overview||'', extRating:m.vote_average?+m.vote_average.toFixed(1):'', genres:[], countries:[], url:`https://www.themoviedb.org/movie/${m.id}`
          })).filter(allow)).slice(0, spec.slots);
        }
      } catch(e) {}
    }
    if (!pool.length) pool = shuffle(LOCAL_DB.filter(x => x.type==='movie' && allow(x))).slice(0, spec.slots);
  } else if (curSlot === 'series_anime') {
    const sub = getSlotState(p, 'series_anime').wheelSubType || 'mix';
    if (state.apiKeys.tmdb) {
      try {
        let q = `/discover/tv?api_key=${encodeURIComponent(state.apiKeys.tmdb)}&language=ru-RU&vote_average.gte=${spec.minR}&vote_average.lte=${spec.maxR}&vote_count.gte=60&first_air_date.gte=${spec.yFrom}-01-01&first_air_date.lte=${spec.yTo}-12-31`;
        if (sub === 'anime') q += `&with_genres=16&with_original_language=ja`;
        else if (sub === 'series') q += `&without_genres=16`;
        if (spec.mode === 'clean' && spec.incCountry) q += `&with_origin_country=${encodeURIComponent(spec.incCountry)}`;

        const d1 = await tmdbFetchJson(q + '&page=1');
        if (d1) {
          const rp = Math.floor(Math.random() * Math.min(d1.total_pages || 1, 90)) + 1;
          const d2 = await tmdbFetchJson(q + '&page=' + rp) || d1;
          pool = shuffle((d2.results || []).map(m => {
            const isAn = sub === 'anime' || ((m.genre_ids||[]).includes(16) && m.original_language === 'ja');
            return {
              id:'tmdb_tv_'+m.id, tmdbId:m.id, type: isAn ? 'anime' : 'series', title:m.name||m.original_name,
              year:(m.first_air_date||'').slice(0,4), poster:m.poster_path?'https://image.tmdb.org/t/p/w342'+m.poster_path:'',
              desc:m.overview||'', extRating:m.vote_average?+m.vote_average.toFixed(1):'', genres:[], countries:m.origin_country||[], url:`https://www.themoviedb.org/tv/${m.id}`
            };
          }).filter(allow)).slice(0, spec.slots);
        }
      } catch(e) {}
    }
    if (!pool.length) {
      pool = shuffle(LOCAL_DB.filter(x => (x.type==='series' || x.type==='anime') && (sub==='mix' || x.type===sub) && allow(x))).slice(0, spec.slots);
    }
  } else {
    if (spec.steamOnly) {
      const lib = state.steam[activeUser] || [];
      if (!lib.length) { toast('Сначала загрузи Steam в настройках!'); return; }
      pool = shuffle(lib.map(steamGameToMedia).filter(allow)).slice(0, spec.slots);
    } else if (state.apiKeys.rawg) {
      try {
        const rp = Math.floor(Math.random() * 20) + 1;
        let url = `https://api.rawg.io/api/games?key=${encodeURIComponent(state.apiKeys.rawg)}&dates=${spec.yFrom}-01-01,${spec.yTo}-12-31&metacritic=${spec.minMeta},${spec.maxMeta}&page_size=25&page=${rp}`;
        if (spec.plat) url += `&platforms=${spec.plat}`;
        if (spec.withGenre) url += `&genres=${spec.withGenre}`;
        else if (spec.mode === 'clean' && spec.incGameGenre) url += `&genres=${spec.incGameGenre}`;

        const r = await fetch(url);
        if (r.ok) {
          const d = await r.json();
          const exSet = new Set(spec.mode === 'clean' ? spec.exclGameGenres : []);
          pool = shuffle((d.results || []).filter(g => (spec.withGenre || (spec.mode==='clean' && spec.incGameGenre)) || !(g.genres||[]).some(gg => exSet.has(gg.slug))).map(g => ({
            id:'rawg_'+g.id, rawgId:g.id, type:'game', title:g.name, year:(g.released||'').slice(0,4),
            poster:g.background_image||'', desc:'', extRating:g.metacritic||'', hours:g.playtime||'',
            genres:(g.genres||[]).map(x=>x.name), url:`https://rawg.io/games/${g.slug}`
          })).filter(allow)).slice(0, spec.slots);
        }
      } catch(e) {}
    }
    if (!pool.length) pool = shuffle(LOCAL_DB.filter(x => x.type==='game' && allow(x))).slice(0, spec.slots);
  }

  if (!pool.length) { toast('Ничего не нашлось — попробуй чуть ослабить фильтры!'); return; }
  ss.wheel = pool.map(x => ({ ...x, weight: 1, addedBy: 'auto' }));
  applyChaosToWheel(ss);
  saveMyPlayer();
  renderWheelArea();
  toast(`🎲 Загружено ${ss.wheel.length} вариантов!`);
}

function applyChaosToWheel(ss) {
  if (ss.activeCard?.chaos === 'crooked') {
    ss.wheel.forEach(it => it.weight = +(0.4 + Math.random() * 4.5).toFixed(1));
  }
}

function loadWheelFromRecommendations() {
  const p = me(), ss = activeSlotState(p);
  if (!ss.activeCard) { toast('Сначала вытяни карточку условия!'); return; }
  const recs = state.backlog.filter(b => b.owner === activeUser && b.recommendedBy);
  if (!recs.length) { toast('От друга пока нет вбросов!'); return; }
  ss.wheel = recs.map(x => ({ ...x, weight: 1, addedBy: x.recommendedBy }));
  saveMyPlayer(); renderWheelArea();
}
function loadWheelFromBacklog() {
  const p = me(), ss = activeSlotState(p);
  if (!ss.activeCard) { toast('Сначала вытяни карточку условия!'); return; }
  const mine = state.backlog.filter(b => b.owner === activeUser);
  if (!mine.length) { toast('Твой бэклог пуст!'); return; }
  ss.wheel = mine.map(x => ({ ...x, weight: 1, addedBy: activeUser }));
  saveMyPlayer(); renderWheelArea();
}
function clearWheel() {
  const p = me(), ss = activeSlotState(p);
  if (ss.pendingWinner) return;
  ss.wheel = []; playSound('fart'); saveMyPlayer(); renderWheelArea();
}

function addManualToWheel() {
  const p = me(), ss = activeSlotState(p);
  if (!ss.activeCard || ss.activeCard.chaos === 'fast3') return;
  const inp = document.getElementById('wheelAddInput');
  const title = inp.value.trim(); if (!title) return;
  const type = document.getElementById('wheelAddType').value;
  let w = 1;
  if (ss.activeCard.buff === 'blat' && ss.activeCard.blatLeft > 0) {
    w = 2; ss.activeCard.blatLeft--;
    toast('😎 Блат: добавлено с весом ×2!');
  }
  const item = selectedAcItem.wheel ? { ...selectedAcItem.wheel, weight: w, addedBy: activeUser } : {
    id: 'cust_' + Date.now(), type, title, year: '', poster: '', desc: '', genres: [], extRating: '', url: '', weight: w, addedBy: activeUser
  };
  ss.wheel.push(item);
  inp.value = ''; selectedAcItem.wheel = null;
  saveMyPlayer(); renderWheelArea();
}

function openItemInfo(i) {
  const it = activeSlotState(viewedPlayer()).wheel[i]; if (!it) return;
  const gLink = `https://www.google.com/search?q=${encodeURIComponent(it.title + ' ' + (TYPE_META[it.type]?.label||''))}`;
  document.getElementById('infoModalContent').innerHTML = `
    <h3><span>ℹ️ Карточка</span><button class="small" onclick="closeModal('infoModal')">✕</button></h3>
    <div class="row" style="align-items:flex-start;flex-wrap:nowrap;">
      ${it.poster ? `<img src="${esc(it.poster)}" style="width:100px;border-radius:10px;flex-shrink:0;">` : `<div style="width:80px;height:110px;background:var(--bg2);border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:32px;flex-shrink:0;">${typeIcon(it.type)}</div>`}
      <div class="col" style="gap:6px;">
        <div style="font-size:17px;font-weight:800;">${esc(it.title)}</div>
        <div class="muted">${typeIcon(it.type)} ${it.year || ''} ${it.extRating ? '• ★ ' + it.extRating : ''}</div>
        <p style="font-size:13px;">${esc(it.desc || 'Описание не подгрузилось.')}</p>
        <div class="row">
          ${it.url ? `<a href="${esc(it.url)}" target="_blank" class="tag">🔗 Карточка</a>` : ''}
          <a href="${gLink}" target="_blank" class="tag">🔍 Google</a>
        </div>
      </div>
    </div>`;
  openModal('infoModal');
}

/* ===================== STEAM, AVATARS & AUTO-SYNC 24H ===================== */
function normTitle(s) { return String(s || '').toLowerCase().replace(/[™®©:–—\-_'’".,!?()]/g, ' ').replace(/\s+/g, ' ').trim(); }
function fmtHours(mins) { const h = (Number(mins) || 0) / 60; return h === 0 ? '0 ч.' : (h < 10 ? h.toFixed(1) : Math.round(h)) + ' ч.'; }
function fmtHoursNum(h) { const n = Number(h); return (!n || isNaN(n)) ? '' : (n < 10 ? +n.toFixed(1) : Math.round(n)) + ' ч.'; }

function findSteamGame(userKey, itemOrTitle) {
  const lib = state.steam?.[userKey] || [];
  if (!lib.length) return null;
  if (typeof itemOrTitle === 'object' && itemOrTitle) {
    const appid = itemOrTitle.appid || (String(itemOrTitle.id || '').startsWith('steam_') ? +String(itemOrTitle.id).slice(6) : 0);
    if (appid) { const byId = lib.find(g => g.id === appid); if (byId) return byId; }
    const nt = normTitle(itemOrTitle.title);
    if (nt) return lib.find(g => normTitle(g.title) === nt) || null;
  } else if (typeof itemOrTitle === 'string') {
    const nt = normTitle(itemOrTitle);
    if (nt) return lib.find(g => normTitle(g.title) === nt) || null;
  }
  return null;
}

function searchSteamGames(userKey, query, limit = 5) {
  const lib = state.steam?.[userKey] || [];
  const nq = normTitle(query);
  if (nq.length < 2 || !lib.length) return [];
  const exact = [], starts = [], includes = [];
  for (const g of lib) {
    const ng = normTitle(g.title);
    if (ng === nq) exact.push(g); else if (ng.startsWith(nq)) starts.push(g); else if (ng.includes(nq)) includes.push(g);
  }
  return [...exact, ...starts, ...includes].slice(0, limit);
}

function steamGameToMedia(g) {
  return {
    id: 'steam_' + g.id, appid: g.id, type: 'game', title: g.title, year: '',
    poster: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${g.id}/header.jpg`,
    desc: `Из библиотеки Steam (${fmtHours(g.mins)}).`, genres: ['Steam'], extRating: '',
    url: `https://store.steampowered.com/app/${g.id}/`, steamMins: g.mins || 0,
    hours: g.mins ? +(g.mins / 60).toFixed(1) : ''
  };
}

async function fetchViaCorsProxy(targetUrl) {
  const custom = (state.apiKeys?.steamProxy || '').trim().replace(/\/+$/, '');
  const proxies = [];
  if (custom) proxies.push(u => `${custom}/?url=${encodeURIComponent(u)}`);
  proxies.push(u => `https://corsproxy.io/?url=${encodeURIComponent(u)}`);
  let lastErr = null;
  for (const make of proxies) {
    try { const r = await fetch(make(targetUrl)); if (r.ok) return JSON.parse(await r.text()); lastErr = new Error('HTTP ' + r.status); }
    catch (e) { lastErr = e; }
  }
  throw lastErr || new Error('Прокси не ответил');
}

async function resolveSteamId64(rawInput, key) {
  const s = String(rawInput || '').trim().replace(/\/+$/, '');
  if (!s) return '';
  if (/^\d{17}$/.test(s)) return s;
  const m = s.match(/profiles\/(\d{17})/i);
  if (m) return m[1];
  const van = s.match(/\/id\/([^/?#]+)/i)?.[1] || s;
  const d = await fetchViaCorsProxy(`https://api.steampowered.com/ISteamUser/ResolveVanityURL/v0001/?key=${encodeURIComponent(key)}&vanityurl=${encodeURIComponent(van)}`);
  return d?.response?.steamid || '';
}

async function fetchUserSteamData(rawInput, key) {
  const id64 = await resolveSteamId64(rawInput, key);
  if (!id64) throw new Error('Не найден SteamID');

  let avatar = '';
  try {
    const sum = await fetchViaCorsProxy(`https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v0002/?key=${encodeURIComponent(key)}&steamids=${encodeURIComponent(id64)}`);
    avatar = sum?.response?.players?.[0]?.avatarfull || sum?.response?.players?.[0]?.avatarmedium || '';
  } catch (e) {}

  const data = await fetchViaCorsProxy(`https://api.steampowered.com/IPlayerService/GetOwnedGames/v0001/?key=${encodeURIComponent(key)}&steamid=${encodeURIComponent(id64)}&include_appinfo=1&include_played_free_games=1&format=json`);
  const games = data?.response?.games;
  if (!Array.isArray(games)) throw new Error('Список игр скрыт');

  const sorted = games.filter(g => g.appid && g.name)
    .map(g => ({ id: g.appid, title: g.name, mins: g.playtime_forever || 0 }))
    .sort((a, b) => b.mins - a.mins);

  return { games: sorted, avatar };
}

let steamAutoTried = false;
function maybeAutoSyncSteam() {
  if (steamAutoTried) return;
  steamAutoTried = true;
  const age = Date.now() - (state.steamLastSync || 0);
  if (age > 86400000 && state.apiKeys?.steamKey && (state.steamIds?.dimas || state.steamIds?.leha)) {
    syncSteamLibraries(true);
  }
}

async function syncSteamLibraries(silent = false) {
  const key = silent ? state.apiKeys.steamKey : document.getElementById('setSteamKey').value.trim();
  const dIn = silent ? state.steamIds.dimas : document.getElementById('setSteamDimas').value.trim();
  const lIn = silent ? state.steamIds.leha : document.getElementById('setSteamLeha').value.trim();
  if (!silent) {
    state.apiKeys.steamProxy = document.getElementById('setSteamProxy').value.trim().replace(/\/+$/, '');
    state.apiKeys.steamKey = key;
    state.steamIds = { dimas: dIn, leha: lIn };
  }
  if (!key || (!dIn && !lIn)) { if (!silent) toast('Укажи Steam API Key и SteamID!'); return; }

  const btn = document.getElementById('btnSyncSteam');
  if (!silent && btn) { btn.disabled = true; btn.textContent = '⏳ Загружаю...'; }
  const loaded = [];
  try {
    if (dIn) {
      try {
        const res = await fetchUserSteamData(dIn, key);
        state.steam.dimas = res.games;
        if (res.avatar) state.steamAvatars.dimas = res.avatar;
        loaded.push(`Димас: ${res.games.length}`);
      } catch(e){}
    }
    if (lIn) {
      try {
        const res = await fetchUserSteamData(lIn, key);
        state.steam.leha = res.games;
        if (res.avatar) state.steamAvatars.leha = res.avatar;
        loaded.push(`Лёха: ${res.games.length}`);
      } catch(e){}
    }
    if (loaded.length) {
      state.steamLastSync = Date.now();
      savePaths({ steam: state.steam, steamAvatars: state.steamAvatars, steamIds: state.steamIds, steamLastSync: state.steamLastSync, apiKeys: state.apiKeys });
      updateSteamUI();
      renderProfile();
      if (!silent) toast('✅ Steam и аватарки обновлены: ' + loaded.join(' • '));
    }
  } finally {
    if (!silent && btn) { btn.disabled = false; btn.textContent = '🔄 Обновить сейчас'; }
  }
}

function syncSteamOnlyCheckbox(checked) {
  document.getElementById('wheelSteamOnly').checked = checked;
  document.getElementById('fSteamOnly').checked = checked;
}

function updateSteamUI() {
  const myCnt = (state.steam[activeUser] || []).length;
  const wEl = document.getElementById('wheelSteamCnt');
  const fEl = document.getElementById('filterSteamCnt');
  if (wEl) wEl.textContent = myCnt ? `(${myCnt})` : '(не привязан)';
  if (fEl) fEl.textContent = myCnt ? `(${myCnt} игр)` : '';
  const stEl = document.getElementById('steamStatusText');
  if (stEl) {
    const dCnt = state.steam.dimas.length, lCnt = state.steam.leha.length;
    stEl.innerHTML = (dCnt || lCnt) ? `Загружено: <b style="color:var(--dimas)">👑 ${dCnt}</b> • <b style="color:var(--leha)">🧻 ${lCnt}</b>` : 'Не загружены';
  }
  updateFriendSteamHint();
}

function updateFriendSteamHint() {
  const box = document.getElementById('recSteamHint'); if (!box) return;
  const type = document.getElementById('recType').value;
  const val = document.getElementById('recInput').value.trim();
  if (type !== 'game' || val.length < 2) { box.className = 'steam-hint'; box.innerHTML = ''; return; }
  const fk = friendKey(), fName = fk === 'leha' ? 'Лёхи' : 'Димаса';
  if (!(state.steam[fk] || []).length) { box.className = 'steam-hint show miss'; box.textContent = `ℹ️ Steam у ${fName} не привязан`; return; }
  const exact = selectedAcItem.rec ? findSteamGame(fk, selectedAcItem.rec) : findSteamGame(fk, val);
  if (exact) { box.className = 'steam-hint show has'; box.innerHTML = `✅ Есть в Steam у ${fName}: <b>${esc(exact.title)}</b> (${fmtHours(exact.mins)})`; return; }
  const matches = searchSteamGames(fk, val, 3);
  if (matches.length) { box.className = 'steam-hint show has'; box.innerHTML = `✅ Найдено в Steam у ${fName}: ` + matches.map(g => `<b>${esc(g.title)}</b>`).join(', '); }
  else { box.className = 'steam-hint show miss'; box.textContent = `❌ В Steam у ${fName} не найдено`; }
}

/* ===================== AUDIO ENGINE ===================== */
let audioCtx = null;
function getCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}
function playSound(kind) {
  if (currentSound === 'off' && kind !== 'scream') return;
  try {
    const ctx = getCtx(), now = ctx.currentTime;
    if (kind === 'scream') {
      [180, 420, 890, 1250].forEach(f => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(f, now); o.frequency.exponentialRampToValueAtTime(f * 0.4, now + 0.9);
        g.gain.setValueAtTime(0.22, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
        o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + 1);
      });
    } else if (kind === 'tick') {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = currentSound === '8bit' ? 'square' : 'sine';
      o.frequency.setValueAtTime(currentSound === 'poop' ? 240 : 540, now);
      if (currentSound === 'poop') o.frequency.exponentialRampToValueAtTime(420, now + 0.04);
      g.gain.setValueAtTime(0.09, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + 0.06);
    } else if (kind === 'fart') {
      const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(115, now); o.frequency.exponentialRampToValueAtTime(50, now + 0.38);
      lfo.frequency.setValueAtTime(28, now); lg.gain.setValueAtTime(22, now);
      lfo.connect(lg); lg.connect(o.frequency);
      g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      o.connect(g); g.connect(ctx.destination); o.start(now); lfo.start(now); o.stop(now + 0.43); lfo.stop(now + 0.43);
    } else if (kind === 'win') {
      [261, 329, 392, 523].forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = currentSound === '8bit' ? 'square' : 'triangle';
        o.frequency.setValueAtTime(f, now + i * 0.09);
        g.gain.setValueAtTime(0.11, now + i * 0.09); g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.22);
        o.connect(g); g.connect(ctx.destination); o.start(now + i * 0.09); o.stop(now + i * 0.09 + 0.24);
      });
    }
  } catch(e) {}
}
function playPoopEasterEgg() { playSound('fart'); toast('💩 Пррр! Заседание клуба Kakaha продолжается!'); }

/* ===================== MEDIA SEARCH & ENRICH ===================== */
async function searchMedia(query, type) {
  query = query.trim(); if (query.length < 2) return [];
  const results = [], seen = new Set();
  if (type === 'game') {
    searchSteamGames(activeUser, query, 4).forEach(g => { const m = steamGameToMedia(g); m._fromSteam = true; results.push(m); seen.add(normTitle(m.title)); });
  }
  if (type === 'movie' && state.apiKeys.tmdb) {
    try {
      const d = await tmdbFetchJson(`/search/movie?api_key=${encodeURIComponent(state.apiKeys.tmdb)}&language=ru-RU&query=${encodeURIComponent(query)}`);
      d?.results?.slice(0,6).forEach(m => results.push({
        id:'tmdb_'+m.id, tmdbId:m.id, type:'movie', title:m.title||m.original_title, year:(m.release_date||'').slice(0,4),
        poster:m.poster_path?'https://image.tmdb.org/t/p/w185'+m.poster_path:'', desc:m.overview||'', extRating:m.vote_average?+m.vote_average.toFixed(1):'',
        genres:[], countries:[], url:`https://www.themoviedb.org/movie/${m.id}`
      }));
    } catch(e){}
  }
  if ((type === 'series' || type === 'anime') && state.apiKeys.tmdb) {
    try {
      const d = await tmdbFetchJson(`/search/tv?api_key=${encodeURIComponent(state.apiKeys.tmdb)}&language=ru-RU&query=${encodeURIComponent(query)}`);
      if (d?.results) {
        let list = d.results;
        if (type === 'anime') { const a = list.filter(x => (x.genre_ids||[]).includes(16)); if (a.length) list = a; }
        list.slice(0,6).forEach(m => results.push({
          id:'tmdb_tv_'+m.id, tmdbId:m.id, type, title:m.name||m.original_name, year:(m.first_air_date||'').slice(0,4),
          poster:m.poster_path?'https://image.tmdb.org/t/p/w185'+m.poster_path:'', desc:m.overview||'', extRating:m.vote_average?+m.vote_average.toFixed(1):'',
          genres:[], countries:m.origin_country||[], url:`https://www.themoviedb.org/tv/${m.id}`
        }));
      }
    } catch(e){}
  }
  if (type === 'game' && state.apiKeys.rawg) {
    try {
      const r = await fetch(`https://api.rawg.io/api/games?key=${encodeURIComponent(state.apiKeys.rawg)}&search=${encodeURIComponent(query)}&page_size=6`);
      if (r.ok) (await r.json()).results?.forEach(g => {
        if (seen.has(normTitle(g.name))) return;
        results.push({
          id:'rawg_'+g.id, rawgId:g.id, type:'game', title:g.name, year:(g.released||'').slice(0,4),
          poster:g.background_image||'', desc:'', extRating:g.metacritic||'', hours:g.playtime||'',
          genres:(g.genres||[]).map(x=>x.name), tags:(g.tags||[]).slice(0,10).map(x=>x.slug), url:`https://rawg.io/games/${g.slug}`
        });
      });
    } catch(e){}
  }
  if (!results.length) LOCAL_DB.filter(x => x.type===type && x.title.toLowerCase().includes(query.toLowerCase())).slice(0,6).forEach(x => results.push({...x}));
  return results.slice(0, 8);
}

async function enrichMediaDetails(item) {
  if (!item) return item;
  const copy = { ...item };
  try {
    if (copy.type === 'movie' && state.apiKeys.tmdb && (copy.tmdbId || String(copy.id).startsWith('tmdb_'))) {
      const tid = copy.tmdbId || String(copy.id).replace('tmdb_', '');
      const d = await tmdbFetchJson(`/movie/${tid}?api_key=${encodeURIComponent(state.apiKeys.tmdb)}&language=ru-RU`);
      if (d) {
        copy.runtime = d.runtime || 0; copy.hours = d.runtime ? +(d.runtime / 60).toFixed(1) : '';
        copy.genres = (d.genres || []).map(g => g.name); copy.countries = (d.production_countries || []).map(c => c.iso_3166_1);
        if (d.vote_average) copy.extRating = +d.vote_average.toFixed(1);
      }
    } else if ((copy.type === 'series' || copy.type === 'anime') && state.apiKeys.tmdb && (copy.tmdbId || String(copy.id).startsWith('tmdb_tv_'))) {
      const tid = copy.tmdbId || String(copy.id).replace('tmdb_tv_', '');
      const d = await tmdbFetchJson(`/tv/${tid}?api_key=${encodeURIComponent(state.apiKeys.tmdb)}&language=ru-RU`);
      if (d) {
        const eps = d.number_of_episodes || 0;
        const epMin = (Array.isArray(d.episode_run_time) && d.episode_run_time[0]) || d.last_episode_to_air?.runtime || (copy.type === 'anime' ? 24 : 45);
        copy.episodes = eps; copy.epRuntime = epMin; copy.hours = eps ? +((eps * epMin) / 60).toFixed(1) : '';
        copy.genres = (d.genres || []).map(g => g.name); copy.countries = d.origin_country || [];
        if (d.vote_average) copy.extRating = +d.vote_average.toFixed(1);
      }
    } else if (copy.type === 'game') {
      const st = findSteamGame(activeUser, copy);
      if (st && st.mins) copy.hours = +(st.mins / 60).toFixed(1);
      if (state.apiKeys.rawg) {
        let rid = copy.rawgId || (String(copy.id).startsWith('rawg_') ? String(copy.id).replace('rawg_', '') : '');
        if (!rid) {
          const sr = await fetch(`https://api.rawg.io/api/games?key=${encodeURIComponent(state.apiKeys.rawg)}&search=${encodeURIComponent(copy.title)}&page_size=1`);
          if (sr.ok) { const sd = await sr.json(); if (sd.results?.[0]) { rid = sd.results[0].id; if (!copy.hours && sd.results[0].playtime) copy.hours = sd.results[0].playtime; } }
        }
        if (rid) {
          const gr = await fetch(`https://api.rawg.io/api/games/${rid}?key=${encodeURIComponent(state.apiKeys.rawg)}`);
          if (gr.ok) {
            const gd = await gr.json();
            copy.genres = (gd.genres || []).map(x => x.name); copy.tags = (gd.tags || []).slice(0, 12).map(x => x.slug);
            copy.publisher = (gd.publishers || [])[0]?.name || '';
            if (!copy.year && gd.released) copy.year = gd.released.slice(0,4);
            if (!copy.hours && gd.playtime) copy.hours = gd.playtime;
          }
        }
      }
    }
  } catch (e) {}
  return copy;
}

function setupAutocomplete(inputId, listId, typeSelectId, slotKey) {
  const inp = document.getElementById(inputId), box = document.getElementById(listId);
  let timer = null;
  inp.addEventListener('input', () => {
    selectedAcItem[slotKey] = null; clearTimeout(timer);
    const val = inp.value.trim(); if (val.length < 2) { box.classList.remove('open'); return; }
    timer = setTimeout(async () => {
      const items = await searchMedia(val, document.getElementById(typeSelectId).value);
      if (!items.length) { box.classList.remove('open'); return; }
      box.innerHTML = items.map((it, idx) => `
        <div class="ac-item" data-idx="${idx}">
          ${it.poster ? `<img src="${esc(it.poster)}">` : `<div class="poster-sm">${typeIcon(it.type)}</div>`}
          <div style="min-width:0;flex:1;">
            <div style="font-weight:700;font-size:13px;">${esc(it.title)}</div>
            <div class="muted" style="font-size:11px;">${it._fromSteam ? `<span style="color:#7dd3fc;">Steam • ${fmtHours(it.steamMins)}</span>` : `${it.year || '—'} ${it.extRating ? '• ★ ' + it.extRating : ''}`}</div>
          </div>
        </div>`).join('');
      box.querySelectorAll('.ac-item').forEach(el => {
        el.onclick = async () => {
          const picked = items[+el.dataset.idx];
          selectedAcItem[slotKey] = picked; inp.value = picked.title; box.classList.remove('open');
          if (slotKey === 'rec') updateFriendSteamHint();
          if (slotKey === 'diaryModal') {
            const stEl = document.getElementById('daMetaStatus');
            stEl.style.display = 'block'; stEl.textContent = '⏳ Подтягиваю данные...';
            const rich = await enrichMediaDetails(picked);
            selectedAcItem.diaryModal = rich;
            if (rich.hours) document.getElementById('daHours').value = rich.hours;
            if (rich.episodes) document.getElementById('daEpisodes').value = rich.episodes;
            stEl.textContent = rich.hours ? `✅ Подтянуто: ⏱️ ${rich.hours} ч.` + (rich.episodes ? ` • 🎞️ ${rich.episodes} сер.` : '') : '';
            if (!rich.hours) stEl.style.display = 'none';
          }
        };
      });
      box.classList.add('open');
    }, 300);
  });
  document.addEventListener('click', e => { if (!inp.contains(e.target) && !box.contains(e.target)) box.classList.remove('open'); });
}

/* ===================== DIARY & REWARD SETTLEMENT ===================== */
function settleDiaryEconomy(d, uKey) {
  const u = d.users[uKey]; if (!u) return;
  const p = state.players[uKey];
  const slot = d.type === 'game' ? 'game' : (d.type === 'movie' ? 'movie' : 'series_anime');
  const hrs = getEffectiveHours(d, uKey, u);
  const eps = Number(u.episodes || d.episodes) || 1;
  const card = u.conditionCard || null;

  if ((u.status === 'done' || u.status === 'dropped') && p.contracts?.[slot]?.diaryId === d.id) {
    p.contracts[slot] = null;
  }

  if (u.status === 'done' && !u.rewarded) {
    const { base, dropBonus } = calcBaseReward(d.type, hrs, eps);
    let total = u.fromEvent ? base : Math.round(base * 0.5);
    if (u.fromEvent && card?.mult && card.mult > 1) total = Math.round(total * card.mult);
    if (d.type === 'game' && u.platinum) total += base;
    if (u.fromDrop) total += dropBonus;
    u.rewarded = true;
    u.rewardAmount = total;
    addCoins(uKey, total, total);
    toast(`🪙 +${total} какашек за «${d.title}»!`);
  }

  if (u.status === 'done' && d.type === 'game' && u.platinum && u.rewarded && !u.platinumRewarded) {
    const { base } = calcBaseReward(d.type, hrs, eps);
    u.platinumRewarded = true;
    if (!u._hadPlatAtFirstReward) {
      addCoins(uKey, base, base);
      toast(`🏆 +${base} 🪙 за Платину!`);
    }
  }

  if (u.review && u.review.trim().length >= 5 && !u.reviewRewarded) {
    const isLongCard = card?.chaos === 'long_review';
    if (!isLongCard || u.review.trim().length >= 100) {
      const revBonus = isLongCard ? 15 : 5;
      u.reviewRewarded = true;
      addCoins(uKey, revBonus, revBonus);
      toast(`📝 +${revBonus} 🪙 за отзыв!`);
    }
  }

  if (u.status === 'dropped' && u.fromEvent && !u.dropPenalized && !u.rewarded) {
    const pen = calcDropPenalty(d.type, card);
    u.dropPenalized = true;
    if (pen > 0) {
      addCoins(uKey, -pen, 0);
      toast(`🚽 Штраф за слив контракта: -${pen} 🪙`);
    } else {
      toast('😇 Индульгенция: слито без штрафа!');
    }
  }
}

function updateDiaryModalFields() {
  const t = document.getElementById('daType').value;
  document.getElementById('daEpisodesRow').style.display = (t === 'series' || t === 'anime') ? 'block' : 'none';
  document.getElementById('daGameFlagsRow').style.display = (t === 'game') ? 'flex' : 'none';
}
function recalcHoursFromEpisodes() {
  const eps = +document.getElementById('daEpisodes').value || 0; if (!eps) return;
  const t = document.getElementById('daType').value;
  document.getElementById('daHours').value = +((eps * (t === 'anime' ? 24 : 45)) / 60).toFixed(1);
}
function openDiaryAddModal() {
  document.getElementById('daTitle').value = ''; document.getElementById('daRating').value = '';
  document.getElementById('daHours').value = ''; document.getElementById('daEpisodes').value = '';
  document.getElementById('daPlatinum').checked = false; document.getElementById('daCoop').checked = false;
  document.getElementById('daRoguelike').checked = false; document.getElementById('daInteractive').checked = false;
  document.getElementById('daReview').value = ''; document.getElementById('daMetaStatus').style.display = 'none';
  selectedAcItem.diaryModal = null; updateDiaryModalFields(); openModal('diaryAddModal');
  setTimeout(() => document.getElementById('daTitle').focus(), 50);
}

async function submitDiaryAddModal(e) {
  e.preventDefault();
  const title = document.getElementById('daTitle').value.trim(); if (!title) return;
  const type = document.getElementById('daType').value;
  const status = document.getElementById('daStatus').value;
  const rating = document.getElementById('daRating').value;
  const hoursVal = document.getElementById('daHours').value;
  const epsVal = document.getElementById('daEpisodes').value;
  const platinum = type === 'game' && document.getElementById('daPlatinum').checked;
  const coop = type === 'game' && document.getElementById('daCoop').checked;
  const roguelike = type === 'game' && document.getElementById('daRoguelike').checked;
  const interactive = type === 'game' && document.getElementById('daInteractive').checked;
  const review = document.getElementById('daReview').value.trim();

  let media = selectedAcItem.diaryModal ? { ...selectedAcItem.diaryModal, type } : {
    id: 'd_' + Date.now(), type, title, year: '', poster: '', desc: '', genres: [], countries: [], extRating: '', url: ''
  };
  let hours = hoursVal !== '' ? +hoursVal : (media.hours || '');
  if (!hours && type === 'game') { const st = findSteamGame(activeUser, media); if (st && st.mins) hours = +(st.mins / 60).toFixed(1); }

  const d = upsertDiaryUser(media, activeUser, {
    status, rating: rating ? +rating : '', review, hours, episodes: epsVal !== '' ? +epsVal : (media.episodes || ''),
    platinum, coop, roguelike, interactive, fromEvent: false, _hadPlatAtFirstReward: status === 'done' && platinum,
    completedAt: status === 'done' ? Date.now() : null
  });
  settleDiaryEconomy(d, activeUser);
  const betsChanged = rating ? resolveBetsForDiary(d.id, activeUser, +rating) : false;
  checkAndAwardAchievements(activeUser);

  logEvent(status === 'dropped' ? '🚽' : (platinum ? '🏆' : '⭐'), `${status === 'dropped' ? 'слил' : 'добавил'} «${media.title}»${rating ? ` (${rating}/10)` : ''}`);
  closeModal('diaryAddModal');
  const patch = { diary: state.diary, feed: state.feed, ['players/' + activeUser]: me() };
  if (betsChanged) { patch.bets = state.bets; patch['players/' + friendKey()] = friendPlayer(); }
  savePaths(patch);
  renderAll();
}

function upsertDiaryUser(media, userKey, entryData) {
  let existing = state.diary.find(d => d.id === media.id || (normTitle(d.title) === normTitle(media.title) && d.type === media.type));
  if (!existing) {
    existing = {
      id: media.id || ('d_' + Date.now()), appid: media.appid || 0, type: media.type || 'movie',
      title: media.title, year: media.year || '', poster: media.poster || '', desc: media.desc || '',
      genres: media.genres || [], tags: media.tags || [], countries: media.countries || [],
      publisher: media.publisher || '', runtime: media.runtime || 0, episodes: media.episodes || 0,
      extRating: media.extRating || '', url: media.url || '', users: {}
    };
    state.diary.unshift(existing);
  }
  const prev = existing.users[userKey] || {};
  existing.users[userKey] = { ...prev, ...entryData, updatedAt: Date.now() };
  return existing;
}

function setDiaryFilter(f, btn) {
  diaryFilter = f;
  document.querySelectorAll('#tab-diary .pill-filter').forEach(b => b.classList.remove('active'));
  btn.classList.add('active'); renderDiary();
}
function statusEmoji(st) { return st === 'done' ? '✅' : (st === 'dropped' ? '🚽' : '⏳'); }
function toggleDiaryExpand(id) { expandedDiaryId = expandedDiaryId === id ? null : id; renderDiary(); }

function getEffectiveHours(d, uKey, data) {
  if (data && data.hours !== '' && data.hours !== undefined && Number(data.hours) > 0) return Number(data.hours);
  if (d.type === 'game') { const st = findSteamGame(uKey, d); if (st && st.mins) return +(st.mins / 60).toFixed(1); }
  if (d.type === 'movie' && d.runtime) return +(d.runtime / 60).toFixed(1);
  return 0;
}

function renderDiary() {
  const q = (document.getElementById('diarySearch').value || '').toLowerCase();
  const typeF = document.getElementById('diaryTypeFilter').value;
  const sort = document.getElementById('diarySort').value;
  let items = state.diary.map((d, idx) => ({ ...d, _idx: idx }));

  if (typeF !== 'all') items = items.filter(d => d.type === typeF);
  if (q) items = items.filter(d => d.title.toLowerCase().includes(q) || (d.users.dimas?.review||'').toLowerCase().includes(q) || (d.users.leha?.review||'').toLowerCase().includes(q));
  if (diaryFilter === 'dimas') items = items.filter(d => d.users.dimas);
  else if (diaryFilter === 'leha') items = items.filter(d => d.users.leha);
  else if (diaryFilter === 'shared') items = items.filter(d => d.users.dimas && d.users.leha);
  else if (diaryFilter === 'playing') items = items.filter(d => d.users.dimas?.status==='playing' || d.users.leha?.status==='playing');
  else if (diaryFilter === 'done') items = items.filter(d => d.users.dimas?.status==='done' || d.users.leha?.status==='done');
  else if (diaryFilter === 'dropped') items = items.filter(d => d.users.dimas?.status==='dropped' || d.users.leha?.status==='dropped');

  items.sort((a, b) => {
    if (sort === 'rating') {
      const avg = x => { const rs = [x.users.dimas?.rating, x.users.leha?.rating].filter(v=>v!==''&&v!==undefined&&!isNaN(v)).map(Number); return rs.length?rs.reduce((s,v)=>s+v,0)/rs.length:-1; };
      return avg(b) - avg(a);
    }
    if (sort === 'dispute') {
      const diff = x => (x.users.dimas?.rating && x.users.leha?.rating) ? Math.abs(x.users.dimas.rating - x.users.leha.rating) : -1;
      return diff(b) - diff(a);
    }
    return Math.max(b.users.dimas?.updatedAt||0, b.users.leha?.updatedAt||0) - Math.max(a.users.dimas?.updatedAt||0, a.users.leha?.updatedAt||0);
  });

  const box = document.getElementById('diaryList');
  if (!items.length) { box.innerHTML = '<p class="muted" style="text-align:center;padding:28px;">Записей пока нет.</p>'; return; }

  box.innerHTML = items.map(d => {
    const ud = d.users.dimas, ul = d.users.leha;
    const isOpen = expandedDiaryId === d.id;
    const lastTs = Math.max(ud?.updatedAt || 0, ul?.updatedAt || 0);
    const notePreview = d.users[activeUser]?.review || ud?.review || ul?.review || '';
    const diffBadge = (ud?.rating && ul?.rating && Math.abs(ud.rating - ul.rating) >= 3)
      ? `<span class="tag" style="color:#ff8a80;border-color:var(--danger);font-size:10px;">🔥Δ${Math.abs(ud.rating-ul.rating)}</span>` : '';

    const pill = (uKey, data) => {
      if (!data) return `<span class="u-pill empty">${USERS[uKey].short}: —</span>`;
      const hrs = getEffectiveHours(d, uKey, data);
      return `<span class="u-pill ${uKey} ${data.status==='dropped'?'dropped':''}">${USERS[uKey].short}: ${statusEmoji(data.status)} ${data.rating ? '★'+data.rating : ''}${data.platinum?' 🏆':''}${hrs?' · '+fmtHoursNum(hrs):''}</span>`;
    };

    const renderRevBox = (uKey, data) => {
      const isMe = uKey === activeUser;
      const hrs = getEffectiveHours(d, uKey, data);
      const evTag = data?.fromEvent ? `<span class="event-tag">🎡 Ивент</span>` : '';
      const platTag = data?.platinum ? `<span class="plat-tag">🏆 Платина</span>` : '';
      const hrsTag = hrs ? `<span class="steam-hrs-tag">⏱️ ${fmtHoursNum(hrs)}</span>` : '';

      if (!isMe) {
        return `
          <div class="rev-box ${uKey}">
            <div style="font-weight:700;color:${USERS[uKey].color};margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
              <span>${USERS[uKey].emoji} ${USERS[uKey].name}</span>
              <div class="row" style="gap:5px;">${evTag}${platTag}${hrsTag}</div>
            </div>
            ${data ? `<div class="muted" style="margin-bottom:6px;font-size:12.5px;">Статус: <b>${statusEmoji(data.status)}</b> • Оценка: <b>${data.rating || '—'}/10</b></div><div style="font-size:13px;white-space:pre-wrap;">${esc(data.review || 'Без заметки.')}</div>` : `<div class="muted">Ещё не трогал.</div>`}
          </div>`;
      }
      const st = data?.status || 'done', rt = data?.rating || '', rv = data?.review || '';
      const hVal = data?.hours !== undefined && data?.hours !== '' ? data.hours : (hrs || '');
      const eVal = data?.episodes !== undefined && data?.episodes !== '' ? data.episodes : (d.episodes || '');
      return `
        <div class="rev-box ${uKey}">
          <div style="font-weight:700;color:${USERS[uKey].color};margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
            <span>${USERS[uKey].emoji} ${USERS[uKey].name} (твоя запись)</span>
            <div class="row" style="gap:5px;">${evTag}${data?.conditionCard ? `<span class="tag">${esc(data.conditionCard.name)}</span>` : ''}</div>
          </div>
          <div class="row" style="margin-bottom:6px;">
            <select id="st_${d._idx}" style="padding:5px 8px;font-size:12px;">
              <option value="done" ${st==='done'?'selected':''}>✅ Пройдено</option>
              <option value="playing" ${st==='playing'?'selected':''}>⏳ В процессе</option>
              <option value="dropped" ${st==='dropped'?'selected':''}>🚽 Слито</option>
            </select>
            <select id="rt_${d._idx}" style="padding:5px 8px;font-size:12px;">
              <option value="">Без оценки</option>
              ${[10,9,8,7,6,5,4,3,2,1].map(n => `<option value="${n}" ${Number(rt)===n?'selected':''}>★ ${n}/10</option>`).join('')}
            </select>
            <input type="number" id="hr_${d._idx}" step="0.5" min="0" value="${esc(hVal)}" placeholder="Часы" style="width:74px;padding:5px 7px;font-size:12px;">
            ${(d.type==='series'||d.type==='anime') ? `<input type="number" id="ep_${d._idx}" min="1" step="1" value="${esc(eVal)}" placeholder="Серий" style="width:74px;padding:5px 7px;font-size:12px;">` : ''}
            <button class="small primary" onclick="saveDiaryUserEdit(${d._idx})">💾</button>
          </div>
          ${d.type==='game' ? `<div class="row" style="margin-bottom:6px;flex-wrap:wrap;">
            <label class="chk-pill" style="padding:3px 8px;font-size:11.5px;"><input type="checkbox" id="pl_${d._idx}" ${data?.platinum?'checked':''}> 🏆 Платина</label>
            <label class="chk-pill" style="padding:3px 8px;font-size:11.5px;"><input type="checkbox" id="cp_${d._idx}" ${data?.coop?'checked':''}> 🤝 Кооп</label>
            <label class="chk-pill" style="padding:3px 8px;font-size:11.5px;"><input type="checkbox" id="rl_${d._idx}" ${data?.roguelike?'checked':''}> 🎲 Рогалик</label>
            <label class="chk-pill" style="padding:3px 8px;font-size:11.5px;"><input type="checkbox" id="in_${d._idx}" ${data?.interactive?'checked':''}> 🎭 Интерактив</label>
          </div>` : ''}
          <textarea id="rv_${d._idx}" rows="2" style="width:100%;font-size:13px;" placeholder="Твои мысли...">${esc(rv)}</textarea>
        </div>`;
    };

    return `
      <div class="diary-row-wrap ${isOpen ? 'open' : ''}">
        <div class="diary-row" onclick="toggleDiaryExpand('${esc(d.id)}')">
          <div class="d-title-cell"><span>${typeIcon(d.type)}</span><span class="d-title-text">${esc(d.title)}</span>${diffBadge}</div>
          <div class="dual-pills">${pill('dimas', ud)}${pill('leha', ul)}</div>
          <div class="d-date-cell">${fmtDate(lastTs)}</div>
          <div class="d-note-cell">${notePreview ? esc(notePreview) : '<span style="opacity:.4">Нет заметки</span>'}</div>
        </div>
        ${isOpen ? `
          <div class="diary-body">
            <div class="row" style="justify-content:space-between;">
              <div class="row">
                ${d.year ? `<span class="tag">${d.year}</span>` : ''}
                ${d.extRating ? `<span class="tag">База: ★ ${d.extRating}</span>` : ''}
                ${d.url ? `<a href="${esc(d.url)}" target="_blank" class="tag">🔗 Карточка</a>` : ''}
                <button class="small" onclick="dumpDiaryToFriend(${d._idx})">📨 Вбросить другу</button>
              </div>
              ${d.users[activeUser] ? `<button class="small danger" onclick="deleteMyDiaryEntry(${d._idx})">🗑️ Удалить мою запись</button>` : ''}
            </div>
            <div class="dual-reviews">${renderRevBox('dimas', ud)}${renderRevBox('leha', ul)}</div>
          </div>` : ''}
      </div>`;
  }).join('');
}

function saveDiaryUserEdit(idx) {
  const d = state.diary[idx]; if (!d) return;
  const st = document.getElementById('st_' + idx).value;
  const rtVal = document.getElementById('rt_' + idx).value;
  const rv = document.getElementById('rv_' + idx).value.trim();
  const hrEl = document.getElementById('hr_' + idx), epEl = document.getElementById('ep_' + idx);
  const plEl = document.getElementById('pl_' + idx), cpEl = document.getElementById('cp_' + idx);
  const rlEl = document.getElementById('rl_' + idx), inEl = document.getElementById('in_' + idx);

  const prev = d.users[activeUser] || {};
  const plat = plEl ? plEl.checked : false;
  d.users[activeUser] = {
    ...prev, status: st, rating: rtVal ? +rtVal : '', review: rv,
    hours: hrEl && hrEl.value !== '' ? +hrEl.value : '',
    episodes: epEl && epEl.value !== '' ? +epEl.value : '',
    platinum: plat, coop: cpEl ? cpEl.checked : false,
    roguelike: rlEl ? rlEl.checked : false, interactive: inEl ? inEl.checked : false,
    _hadPlatAtFirstReward: prev.rewarded ? prev._hadPlatAtFirstReward : (st === 'done' && plat),
    completedAt: st === 'done' ? (prev.completedAt || Date.now()) : null,
    updatedAt: Date.now()
  };

  settleDiaryEconomy(d, activeUser);
  const betsChanged = rtVal ? resolveBetsForDiary(d.id, activeUser, +rtVal) : false;
  checkAndAwardAchievements(activeUser);

  if (st === 'dropped' && prev.status !== 'dropped') { playSound('fart'); logEvent('🚽', `слил в унитаз «${d.title}»`); }
  else logEvent(plat && !prev.platinum ? '🏆' : '✍️', `обновил «${d.title}»${rtVal ? ` — ${rtVal}/10`:''}`);

  const patch = { diary: state.diary, feed: state.feed, ['players/' + activeUser]: me() };
  if (betsChanged) { patch.bets = state.bets; patch['players/' + friendKey()] = friendPlayer(); }
  savePaths(patch);
  renderAll();
}

function deleteMyDiaryEntry(idx) {
  const d = state.diary[idx]; if (!d || !d.users[activeUser]) return;
  if (!confirm('Удалить твою запись из дневника? (Запись друга, если она есть, останется нетронутой)')) return;
  delete d.users[activeUser];
  const slot = d.type === 'game' ? 'game' : (d.type === 'movie' ? 'movie' : 'series_anime');
  if (me().contracts?.[slot]?.diaryId === d.id) me().contracts[slot] = null;
  if (!d.users.dimas && !d.users.leha) { state.diary.splice(idx, 1); expandedDiaryId = null; }
  saveMyPlayer({ diary: state.diary });
  renderAll();
}

function dumpDiaryToFriend(idx) {
  const d = state.diary[idx]; if (!d) return;
  const fk = friendKey();
  const note = prompt(`Комментарий для ${USERS[fk].name}:`, d.users[activeUser]?.review?.slice(0,80) || 'Зацени!') || '';
  state.backlog.unshift({ ...d, owner: fk, recommendedBy: activeUser, recommendNote: note, addedAt: Date.now() });
  logEvent('📨', `вбросил «${d.title}» из дневника`);
  savePaths({ backlog: state.backlog, feed: state.feed }); toast('💩 Вброс отправлен!');
}

/* ===================== BACKLOG, FILTERS, STATS, FEED ===================== */
function setBacklogFilter(f, btn) {
  backlogFilter = f; document.querySelectorAll('[data-bl]').forEach(b => b.classList.remove('active')); btn.classList.add('active'); renderBacklog();
}
function submitRecommendation(toFriend) {
  const inp = document.getElementById('recInput'), title = inp.value.trim(); if (!title) return;
  const type = document.getElementById('recType').value, note = document.getElementById('recNote').value.trim();
  const fk = friendKey();
  const base = selectedAcItem.rec ? { ...selectedAcItem.rec } : { id:'bl_'+Date.now(), type, title, year:'', poster:'', desc:'', genres:[], extRating:'', url:'' };
  state.backlog.unshift({ ...base, owner: toFriend ? fk : activeUser, recommendedBy: toFriend ? activeUser : null, recommendNote: note, addedAt: Date.now() });
  if (toFriend) { playSound('fart'); logEvent('📨', `вбросил ${USERS[fk].name} «${base.title}»`); toast(`💩 Вброс отправлен!`); }
  else toast('Добавлено в твой бэклог!');
  inp.value = ''; document.getElementById('recNote').value = ''; selectedAcItem.rec = null; updateFriendSteamHint();
  savePaths(toFriend ? { backlog: state.backlog, feed: state.feed } : { backlog: state.backlog }); renderBacklog();
}
function renderBacklog() {
  const fk = friendKey();
  let list = state.backlog.map((item, idx) => ({ ...item, _idx: idx }));
  if (backlogFilter === 'incoming') list = list.filter(x => x.owner === activeUser && x.recommendedBy);
  else if (backlogFilter === 'mine') list = list.filter(x => x.owner === activeUser);
  else list = list.filter(x => x.owner === fk);

  const box = document.getElementById('backlogList');
  if (!list.length) { box.innerHTML = `<p class="muted" style="padding:18px;text-align:center;">Пока пусто 🧻</p>`; return; }
  box.innerHTML = list.map(it => {
    const canEdit = it.owner === activeUser;
    const recBadge = it.recommendedBy ? `<span class="u-pill ${it.recommendedBy}">${it.mandatory ? '📌 ПРИКАЗ' : '📨 От ' + USERS[it.recommendedBy].name}</span>` : '';
    const stOwner = it.type === 'game' ? findSteamGame(it.owner, it) : null;
    const steamBadge = stOwner ? `<span class="steam-hrs-tag">🎮 ${fmtHours(stOwner.mins)}</span>` : '';
    return `
      <div class="wheel-item" style="flex-direction:column;align-items:stretch;gap:6px;">
        <div class="row" style="justify-content:space-between;">
          <div class="row" style="flex:1;min-width:0;">
            ${it.poster ? `<img src="${esc(it.poster)}" class="poster-sm">` : `<div class="poster-sm">${typeIcon(it.type)}</div>`}
            <div style="min-width:0;flex:1;">
              <div style="font-weight:700;">${esc(it.title)} <span class="muted">${it.year||''}</span></div>
              <div class="row" style="margin-top:3px;">${recBadge}${steamBadge}</div>
            </div>
          </div>
          ${canEdit ? `<div class="row">
            <button class="small primary" onclick="moveBacklogToDiary(${it._idx})" title="В дневник">📖</button>
            ${!it.mandatory ? `<button class="small danger" onclick="removeBacklog(${it._idx})" title="Удалить">🚽</button>` : ''}
          </div>` : ''}
        </div>
        ${it.recommendNote ? `<div style="font-size:12.5px;background:var(--card);padding:6px 10px;border-radius:8px;border-left:3px solid var(--accent);">💬 «${esc(it.recommendNote)}»</div>` : ''}
      </div>`;
  }).join('');
}
async function moveBacklogToDiary(idx) {
  const it = state.backlog.splice(idx, 1)[0]; if (!it) return;
  const rich = await enrichMediaDetails(it);
  upsertDiaryUser(rich, activeUser, {
    status: 'playing', rating: '', review: '', hours: rich.hours || '', episodes: rich.episodes || '',
    fromEvent: Boolean(it.mandatory), fromDrop: Boolean(it.recommendedBy), mandatory: Boolean(it.mandatory)
  });
  logEvent('📖', `взял «${rich.title}» из бэклога`);
  savePaths({ backlog: state.backlog, diary: state.diary, feed: state.feed }); renderAll();
}
function removeBacklog(idx) { state.backlog.splice(idx, 1); playSound('fart'); savePaths({ backlog: state.backlog }); renderBacklog(); }

function renderFilterChips() {
  const draw = (id, list, set) => { document.getElementById(id).innerHTML = list.map(x => `<span class="chip ${set.has(x.id)?'on':''}" onclick="toggleChip('${id}','${x.id}')">${x.name}</span>`).join(''); };
  draw('movieExclGenres', MOVIE_GENRES, excludedMovieGenres);
  draw('movieExclCountries', COUNTRIES, excludedCountries);
  draw('gameExclGenres', GAME_GENRES, excludedGameGenres);
}

/* ===================== LOCAL FILTER PERSISTENCE ===================== */
function saveLocalFilters() {
  try {
    const data = {
      fSlots: document.getElementById('fSlots')?.value,
      fYearFrom: document.getElementById('fYearFrom')?.value,
      fYearTo: document.getElementById('fYearTo')?.value,
      fAntiRepeat: document.getElementById('fAntiRepeat')?.checked,
      fMinRating: document.getElementById('fMinRating')?.value,
      fMinVotes: document.getElementById('fMinVotes')?.value,
      fIncludeMovieGenre: document.getElementById('fIncludeMovieGenre')?.value,
      fIncludeCountry: document.getElementById('fIncludeCountry')?.value,
      fSteamOnly: document.getElementById('fSteamOnly')?.checked,
      fMinMeta: document.getElementById('fMinMeta')?.value,
      fPlatform: document.getElementById('fPlatform')?.value,
      fIncludeGameGenre: document.getElementById('fIncludeGameGenre')?.value,
      spinSec: document.getElementById('spinSec')?.value,
      exG: [...excludedMovieGenres],
      exC: [...excludedCountries],
      exGG: [...excludedGameGenres]
    };
    localStorage.setItem('kakaha_local_filters', JSON.stringify(data));
  } catch (e) {}
}

function loadLocalFilters() {
  try {
    const raw = localStorage.getItem('kakaha_local_filters');
    if (!raw) return;
    const d = JSON.parse(raw);
    const setVal = (id, v) => { const el = document.getElementById(id); if (el && v !== undefined && v !== null) el.value = v; };
    setVal('fSlots', d.fSlots);
    if (d.fSlots) document.getElementById('fSlotsVal').textContent = d.fSlots + ' шт.';
    setVal('fYearFrom', d.fYearFrom);
    setVal('fYearTo', d.fYearTo);
    if (typeof d.fAntiRepeat === 'boolean') document.getElementById('fAntiRepeat').checked = d.fAntiRepeat;
    setVal('fMinRating', d.fMinRating);
    if (d.fMinRating !== undefined) document.getElementById('fMinRatingVal').textContent = Number(d.fMinRating).toFixed(1) + '+';
    setVal('fMinVotes', d.fMinVotes);
    setVal('fIncludeMovieGenre', d.fIncludeMovieGenre);
    setVal('fIncludeCountry', d.fIncludeCountry);
    if (typeof d.fSteamOnly === 'boolean') syncSteamOnlyCheckbox(d.fSteamOnly);
    setVal('fMinMeta', d.fMinMeta);
    if (d.fMinMeta !== undefined) document.getElementById('fMinMetaVal').textContent = d.fMinMeta + '+';
    setVal('fPlatform', d.fPlatform);
    setVal('fIncludeGameGenre', d.fIncludeGameGenre);
    setVal('spinSec', d.spinSec);
    if (d.spinSec) document.getElementById('spinSecVal').textContent = d.spinSec + 'с';
    if (Array.isArray(d.exG)) excludedMovieGenres = new Set(d.exG);
    if (Array.isArray(d.exC)) excludedCountries = new Set(d.exC);
    if (Array.isArray(d.exGG)) excludedGameGenres = new Set(d.exGG);
  } catch (e) {}
}

function bindFilterPersistence() {
  ['fSlots','fYearFrom','fYearTo','fAntiRepeat','fMinRating','fMinVotes','fIncludeMovieGenre','fIncludeCountry','fSteamOnly','wheelSteamOnly','fMinMeta','fPlatform','fIncludeGameGenre','spinSec'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('change', saveLocalFilters);
      el.addEventListener('input', saveLocalFilters);
    }
  });
}

function toggleChip(boxId, val) {
  const set = boxId==='movieExclGenres' ? excludedMovieGenres : (boxId==='movieExclCountries' ? excludedCountries : excludedGameGenres);
  const key = boxId==='movieExclGenres' ? +val : val;
  if (set.has(key)) set.delete(key); else set.add(key); renderFilterChips(); saveLocalFilters();
}
function renderPresets() {
  const p = me();
  document.getElementById('presetsList').innerHTML = p.presets.map((pr, i) => `
    <div class="wheel-item"><b>${esc(pr.name)}</b>
      <div class="row">
        <button class="small primary" onclick="applyPreset(${i})">Применить</button>
        <button class="small danger" onclick="me().presets.splice(${i},1);saveMyPlayer();renderPresets();">✕</button>
      </div>
    </div>`).join('') || '<p class="muted">Нет пресетов</p>';
}
function applyPreset(i) {
  const pr = me().presets[i]; if (!pr) return;
  document.getElementById('fSlots').value = pr.slots || 8; document.getElementById('fSlotsVal').textContent = (pr.slots || 8) + ' шт.';
  document.getElementById('fYearFrom').value = pr.yFrom || 1990; document.getElementById('fYearTo').value = pr.yTo || 2026;
  if (pr.minR !== undefined) { document.getElementById('fMinRating').value = pr.minR; document.getElementById('fMinRatingVal').textContent = Number(pr.minR).toFixed(1)+'+'; }
  if (pr.minV !== undefined) document.getElementById('fMinVotes').value = pr.minV;
  if (pr.minMeta !== undefined) { document.getElementById('fMinMeta').value = pr.minMeta; document.getElementById('fMinMetaVal').textContent = pr.minMeta+'+'; }
  if (pr.platform !== undefined) document.getElementById('fPlatform').value = pr.platform;
  excludedMovieGenres = new Set(pr.exG || []); excludedCountries = new Set(pr.exC || []); excludedGameGenres = new Set(pr.exGG || []);
  renderFilterChips(); saveLocalFilters(); toast(`Пресет «${pr.name}» применён!`);
}
function saveCurrentPreset() {
  const name = prompt('Название личного пресета:'); if (!name) return;
  me().presets.push({
    name, slots:+document.getElementById('fSlots').value, yFrom:+document.getElementById('fYearFrom').value, yTo:+document.getElementById('fYearTo').value,
    minR:+document.getElementById('fMinRating').value, minV:+document.getElementById('fMinVotes').value,
    minMeta:+document.getElementById('fMinMeta').value, platform:document.getElementById('fPlatform').value,
    exG:[...excludedMovieGenres], exC:[...excludedCountries], exGG:[...excludedGameGenres]
  });
  saveMyPlayer(); renderPresets();
}
function renderBanLists() {
  document.getElementById('banListBox').innerHTML = me().banList.map((b, i) => `
    <div class="wheel-item"><span>${typeIcon(b.type)} ${esc(b.title)}</span>
      <button class="small" onclick="me().banList.splice(${i},1);saveMyPlayer();renderBanLists();">Вернуть</button>
    </div>`).join('') || '<p class="muted">Личный бан-лист пуст</p>';
  document.getElementById('globalTrashBox').innerHTML = state.globalTrash.map((b, i) => `
    <div class="wheel-item"><span>${typeIcon(b.type)} ${esc(b.title)} <span class="muted">(${esc(b.reason||'')})</span></span>
      <button class="small" onclick="state.globalTrash.splice(${i},1);savePaths({globalTrash:state.globalTrash});renderBanLists();">Вернуть</button>
    </div>`).join('') || '<p class="muted">Общий мусор чист 🧻</p>';
}

function renderStats() {
  const box = document.getElementById('statsContent');
  const dList = state.diary.filter(d => d.users.dimas), lList = state.diary.filter(d => d.users.leha);
  const sharedRated = state.diary.filter(d => d.users.dimas?.rating && d.users.leha?.rating);
  const avg = (arr, u) => { const rs = arr.map(x => Number(x.users[u]?.rating)).filter(Boolean); return rs.length ? (rs.reduce((s,v)=>s+v,0)/rs.length).toFixed(2) : '—'; };
  const done = (arr, u) => arr.filter(x => x.users[u]?.status === 'done').length;
  const drops = (arr, u) => arr.filter(x => x.users[u]?.status === 'dropped').length;

  let compatHtml = '<p class="muted">Оцените хотя бы один общий тайтл!</p>', disputeHtml = '—', goldenHtml = '—';
  if (sharedRated.length) {
    const diffs = sharedRated.map(x => ({ item:x, diff:Math.abs(x.users.dimas.rating-x.users.leha.rating), sum:+x.users.dimas.rating + +x.users.leha.rating }));
    const avgDiff = diffs.reduce((s,x)=>s+x.diff,0)/diffs.length;
    const pct = Math.max(0, Math.min(100, Math.round(100 - avgDiff * 11.5)));
    compatHtml = `<div style="font-size:38px;font-weight:900;color:var(--gold);">${pct}%</div><div class="muted">По ${sharedRated.length} общим оценкам</div>`;
    const td = [...diffs].sort((a,b)=>b.diff-a.diff)[0];
    disputeHtml = `<b>${esc(td.item.title)}</b> (Д:${td.item.users.dimas.rating} vs Л:${td.item.users.leha.rating})`;
    const tg = [...diffs].sort((a,b)=>b.sum-a.sum)[0];
    goldenHtml = `<b>${esc(tg.item.title)}</b> (Д:${tg.item.users.dimas.rating} • Л:${tg.item.users.leha.rating})`;
  }
  const rD = getRankInfo(state.players.dimas.xp || 0), rL = getRankInfo(state.players.leha.xp || 0);
  box.innerHTML = `
    <div class="card" style="text-align:center;margin-bottom:16px;border-color:var(--gold);">
      <h2 style="justify-content:center;">🤝 Совместимость вкусов</h2>${compatHtml}
    </div>
    <div class="kpi-grid">
      <div class="kpi"><div class="lbl">👑 Димас — Ранг</div><div class="val" style="font-size:17px;color:var(--dimas);">${esc(rD.name)}</div><div class="lbl">Закрыто: ${done(dList,'dimas')} • Ср: ${avg(dList,'dimas')} • Сливов: ${drops(dList,'dimas')}</div></div>
      <div class="kpi"><div class="lbl">🧻 Лёха — Ранг</div><div class="val" style="font-size:17px;color:var(--leha);">${esc(rL.name)}</div><div class="lbl">Закрыто: ${done(lList,'leha')} • Ср: ${avg(lList,'leha')} • Сливов: ${drops(lList,'leha')}</div></div>
      <div class="kpi"><div class="lbl">🔥 Главный срач</div><div style="font-size:14px;margin-top:6px;">${disputeHtml}</div></div>
      <div class="kpi"><div class="lbl">🏆 Золотой стандарт</div><div style="font-size:14px;margin-top:6px;">${goldenHtml}</div></div>
    </div>`;
}

function toggleFeedPopover(force) {
  const pop = document.getElementById('feedPopover');
  const open = typeof force === 'boolean' ? force : !pop.classList.contains('open');
  pop.classList.toggle('open', open); if (open) renderFeed();
}
function setFeedFilter(f, btn) { feedFilter = f; document.querySelectorAll('[data-ff]').forEach(b=>b.classList.remove('active')); btn.classList.add('active'); renderFeed(); }
function renderFeed() {
  const list = feedFilter === 'all' ? state.feed : state.feed.filter(f => f.user === feedFilter);
  const box = document.getElementById('feedList');
  if (!list.length) { box.innerHTML = '<p class="muted" style="text-align:center;padding:20px;">Событий пока нет</p>'; return; }
  box.innerHTML = list.map(f => {
    const u = USERS[f.user] || USERS.dimas;
    let fineHtml = '';
    if (f.techReroll) {
      if (f.techReroll.fined) fineHtml = `<div style="margin-top:4px;"><span class="tag" style="color:var(--danger);border-color:var(--danger);">⚖️ Оштрафован (-25 🪙)</span></div>`;
      else if (f.user !== activeUser) fineHtml = `<div style="margin-top:5px;"><button class="small danger" onclick="fineFriendTechReroll('${esc(f.id)}')">⚖️ Оштрафовать (-25 🪙)</button></div>`;
    }
    return `
      <div class="feed-item ${f.isDev ? 'dev-log' : ''}">
        <div class="feed-icon">${f.icon}</div>
        <div style="min-width:0;flex:1;">
          <div><b style="color:${u.color}">${u.emoji} ${u.name}</b> ${esc(f.text)}</div>
          ${fineHtml}
          <div class="feed-time">${relTime(f.ts)}</div>
        </div>
      </div>`;
  }).join('');
}

/* ===================== DEV PANEL (TRANSPARENT LOGGING) ===================== */
function devLog(text) {
  state.feed.unshift({
    id: Date.now() + '_' + Math.random().toString(36).slice(2,6),
    user: activeUser,
    icon: '🚨',
    text: '[DEV] ' + text,
    ts: Date.now(),
    isDev: true
  });
  if (state.feed.length > 60) state.feed.length = 60;
}

function updateDevPlayerPreview() {
  const u = document.getElementById('devTargetUser').value;
  const p = state.players[u];
  const ss = activeSlotState(p);
  const el = document.getElementById('devPlayerPreview');
  if (!el || !p) return;
  const achCnt = Object.keys(p.achievements || {}).length;
  el.textContent = `${USERS[u].name}: 🪙 ${p.coins || 0} • XP ${p.xp || 0} • 🏆 ${achCnt}/${ACHIEVEMENTS.length} • Карточка: ${ss.activeCard ? ss.activeCard.name : 'нет'}`;
}

function openDevModal() {
  if (activeUser !== 'dimas') return;
  const raw = localStorage.getItem('kakaha_dev_snapshot');
  const info = document.getElementById('devSnapInfo');
  if (raw) {
    try { info.textContent = 'Сохранён: ' + new Date(JSON.parse(raw).ts).toLocaleString('ru-RU'); }
    catch(e) { info.textContent = 'Бэкап повреждён'; }
  } else {
    info.textContent = 'Бэкап пока не создан — нажми «Сохранить» перед тестом';
  }
  updateDevPlayerPreview();
  openModal('devModal');
}

function devSaveSnapshot() {
  if (activeUser !== 'dimas') return;
  localStorage.setItem('kakaha_dev_snapshot', JSON.stringify({ ts: Date.now(), state }));
  openDevModal();
  toast('💾 Точка отката сохранена локально!');
}

function devRestoreSnapshot() {
  if (activeUser !== 'dimas') return;
  const raw = localStorage.getItem('kakaha_dev_snapshot');
  if (!raw) { toast('Нет сохранённой точки отката!'); return; }
  if (!confirm('Откатить всю базу Firebase к сохранённой точке?')) return;
  try {
    const snap = JSON.parse(raw);
    state = snap.state;
    ensureStateShape();
    devLog('откатил базу к сохранённой точке бэкапа');
    saveAllState();
    renderAll();
    closeModal('devModal');
    toast('⏪ Всё откатилось к точке перед тестом!');
  } catch(e) { toast('Ошибка восстановления бэкапа'); }
}

function devApplyCustomCoins() {
  if (activeUser !== 'dimas') return;
  const inp = document.getElementById('devCustomCoins');
  const val = parseInt(inp.value, 10);
  if (!val || isNaN(val)) { toast('Введи число, например 50 или -25'); return; }
  inp.value = '';
  devModStats(val, 0);
}

function devModStats(dCoins, dXp, zeroCoins = false, zeroXp = false) {
  if (activeUser !== 'dimas') return;
  const u = document.getElementById('devTargetUser').value;
  const p = state.players[u];
  const parts = [];
  if (zeroCoins) { p.coins = 0; parts.push('обнулил 🪙'); }
  else if (dCoins !== 0) { p.coins = Math.max(0, Math.round((p.coins || 0) + dCoins)); parts.push(`${dCoins > 0 ? '+' : ''}${dCoins} 🪙`); }
  if (zeroXp) { p.xp = 0; parts.push('обнулил XP'); }
  else if (dXp !== 0) { p.xp = Math.max(0, Math.round((p.xp || 0) + dXp)); parts.push(`${dXp > 0 ? '+' : ''}${dXp} XP`); }
  if (!parts.length) return;

  devLog(`изменил баланс ${USERS[u].name}: ${parts.join(', ')}`);
  savePaths({ ['players/' + u]: p, feed: state.feed });
  renderAll();
  updateDevPlayerPreview();
  toast(`🛠️ ${USERS[u].name}: ${parts.join(', ')}`);
}

function devRemoveCondition() {
  if (activeUser !== 'dimas') return;
  const u = document.getElementById('devTargetUser').value;
  const p = state.players[u];
  const ss = activeSlotState(p);
  if (!ss.activeCard) { toast('В активном слоте нет карточки условия'); return; }
  const oldName = ss.activeCard.name;
  ss.activeCard = null;
  devLog(`снял условие «${oldName}» у ${USERS[u].name}`);
  savePaths({ ['players/' + u]: p, feed: state.feed });
  renderAll();
  updateDevPlayerPreview();
  toast('🃏 Карточка условия снята!');
}

function devRollbackSpin() {
  if (activeUser !== 'dimas') return;
  const u = document.getElementById('devTargetUser').value;
  const p = state.players[u];
  const ss = activeSlotState(p);
  const did = [];
  if (ss.pendingWinner) {
    did.push(`отменил выпавший «${ss.pendingWinner.item.title}»`);
    ss.pendingWinner = null;
  }
  if (ss.lastEliminated) {
    ss.wheel.splice(Math.min(ss.lastEliminated.index, ss.wheel.length), 0, ss.lastEliminated.item);
    did.push(`вернул вылетевший «${ss.lastEliminated.item.title}»`);
    ss.lastEliminated = null;
  }
  if (!did.length) { toast('На колесе нечего откатывать'); return; }
  devLog(`откат колеса ${USERS[u].name}: ${did.join(', ')}`);
  savePaths({ ['players/' + u]: p, feed: state.feed });
  renderAll();
  updateDevPlayerPreview();
  toast('↩️ Откат колеса выполнен!');
}

function devResetRerolls() {
  if (activeUser !== 'dimas') return;
  const u = document.getElementById('devTargetUser').value;
  const p = state.players[u];
  p.freeRerollUsed = false;
  p.rerollStreak = 0;
  devLog(`вернул бесплатный недельный реролл для ${USERS[u].name}`);
  savePaths({ ['players/' + u]: p, feed: state.feed });
  renderAll();
  updateDevPlayerPreview();
  toast('🔄 Реролл восстановлен!');
}

function devClearContracts() {
  if (activeUser !== 'dimas') return;
  const u = document.getElementById('devTargetUser').value;
  const p = state.players[u];
  p.contracts = { movie: null, game: null, series_anime: null };
  devLog(`освободил все слоты контрактов у ${USERS[u].name}`);
  savePaths({ ['players/' + u]: p, feed: state.feed });
  renderAll();
  updateDevPlayerPreview();
  toast('🔓 Слоты контрактов освобождены!');
}

function devRecalcAchievements() {
  if (activeUser !== 'dimas') return;
  const u = document.getElementById('devTargetUser').value;
  const added = checkAndAwardAchievements(u, false);
  devLog(`пересчитал ачивки для ${USERS[u].name} (новых: ${added})`);
  savePaths({ ['players/' + u]: state.players[u], feed: state.feed });
  renderAll();
  updateDevPlayerPreview();
  toast(`🏆 Пересчёт готов! Новых ачивок: ${added}`);
}

function devTestScreamer() {
  closeModal('devModal');
  document.getElementById('screamerImg').src = MEDIA_PRESETS.screamer[0].url;
  document.getElementById('screamerText').textContent = 'ТЕСТ СКРИМЕРА! 👻';
  document.getElementById('screamerOverlay').classList.add('show');
  playSound('scream');
}

function devTestImage() {
  closeModal('devModal');
  document.getElementById('incImgFrom').textContent = '🖼️ Тест картинки';
  document.getElementById('incImgEl').src = MEDIA_PRESETS.image[0].url;
  document.getElementById('incImgCap').textContent = 'Вот так картинка вылетит у друга!';
  openModal('incomingImgModal');
}

function devWipeEconomy() {
  if (activeUser !== 'dimas') return;
  if (!confirm('Обнулить монеты, опыт, ачивки, ставки, ленту, колёса и контракты у обоих игроков?')) return;
  ['dimas', 'leha'].forEach(u => {
    const p = state.players[u];
    p.coins = 0; p.xp = 0; p.achievements = {};
    p.wheelSlot = 'movie';
    p.slotStates = {
      movie: makeDefaultSlotState('movie'),
      game: makeDefaultSlotState('game'),
      series_anime: makeDefaultSlotState('series_anime')
    };
    delete p.wheel; delete p.activeCard; delete p.pendingWinner;
    delete p.lastEliminated; delete p.wheelMode; delete p.wheelSubType;
    p.rerollStreak = 0; p.freeRerollUsed = false; p.inbox = [];
    p.contracts = { movie: null, game: null, series_anime: null };
  });
  state.bets = [];
  state.feed = [];
  devLog('обнулил экономику — чистый старт сезона!');
  saveAllState();
  renderAll();
  closeModal('devModal');
  toast('🧹 Экономика обнулена — можно стартовать начисто!');
}

/* ===================== HELPERS, SETTINGS & INIT ===================== */
function toast(msg) { const el = document.getElementById('toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(window._toastT); window._toastT = setTimeout(() => el.classList.remove('show'), 3200); }
function logEvent(icon, text) { state.feed.unshift({ id: Date.now() + '_' + Math.random().toString(36).slice(2,6), user: activeUser, icon, text, ts: Date.now() }); if (state.feed.length > 60) state.feed.length = 60; }
function setTheme(t) { currentTheme = t; document.body.setAttribute('data-theme', t); localStorage.setItem('kakaha_theme', t); drawWheel(); }
function setSound(s) { currentSound = s; localStorage.setItem('kakaha_sound', s); if (s === 'poop') playSound('fart'); else playSound('tick'); }
function switchTab(id) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === id));
  document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + id));
  if (id === 'wheel') renderWheelArea();
  if (id === 'profile') renderProfile();
  if (id === 'shop') renderShopAndBets();
  if (id === 'stats') renderStats();
  if (id === 'diary') renderDiary();
  if (id === 'backlog') { renderBacklog(); updateFriendSteamHint(); }
}
document.querySelectorAll('.tab-btn').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));

function openModal(id) {
  if (id === 'settingsModal') {
    document.getElementById('setTmdb').value = state.apiKeys.tmdb || '';
    document.getElementById('setRawg').value = state.apiKeys.rawg || '';
    document.getElementById('setSteamProxy').value = state.apiKeys.steamProxy || '';
    document.getElementById('setSteamKey').value = state.apiKeys.steamKey || '';
    document.getElementById('setSteamDimas').value = state.steamIds?.dimas || '';
    document.getElementById('setSteamLeha').value = state.steamIds?.leha || '';
    updateSteamUI();
  }
  document.getElementById(id).classList.add('open');
}
function closeModal(id) { document.getElementById(id).classList.remove('open'); }
function saveSettings() {
  state.apiKeys = {
    tmdb: document.getElementById('setTmdb').value.trim(),
    rawg: document.getElementById('setRawg').value.trim(),
    steamProxy: document.getElementById('setSteamProxy').value.trim().replace(/\/+$/, ''),
    steamKey: document.getElementById('setSteamKey').value.trim()
  };
  state.steamIds = { dimas: document.getElementById('setSteamDimas').value.trim(), leha: document.getElementById('setSteamLeha').value.trim() };
  localStorage.setItem('kakaha_tmdb', state.apiKeys.tmdb);
  localStorage.setItem('kakaha_rawg', state.apiKeys.rawg);
  localStorage.setItem('kakaha_steam_proxy', state.apiKeys.steamProxy);
  localStorage.setItem('kakaha_steam_key', state.apiKeys.steamKey);
  closeModal('settingsModal');
  savePaths({ apiKeys: state.apiKeys, steamIds: state.steamIds });
  toast('Настройки сохранены в облаке!');
}
function updateBadges() {
  const achCnt = Object.keys(me()?.achievements || {}).length;
  document.getElementById('badgeAch').textContent = `${achCnt}/${ACHIEVEMENTS.length}`;
  document.getElementById('badgeDrops').textContent = state.backlog.filter(b => b.owner === activeUser && b.recommendedBy).length;
  document.getElementById('badgeDiary').textContent = state.diary.length;
  document.getElementById('badgeBets').textContent = state.bets.filter(b => b.status === 'open').length;
  document.getElementById('feedBadge').textContent = state.feed.length;
}
function esc(s) { return String(s || '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
function relTime(ts) { const d = Math.floor((Date.now()-ts)/1000); return d<60?'только что':d<3600?Math.floor(d/60)+' мин назад':d<86400?Math.floor(d/3600)+' ч назад':new Date(ts).toLocaleDateString('ru-RU'); }
function fmtDate(ts) { return ts ? new Date(ts).toLocaleDateString('ru-RU') : '—'; }
function typeIcon(t) { return (TYPE_META[t] || TYPE_META.movie).icon; }
function shuffle(a) { const r = [...a]; for (let i=r.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [r[i],r[j]]=[r[j],r[i]]; } return r; }
function exportJSON() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'})); a.download = `kakaha-${new Date().toISOString().slice(0,10)}.json`; a.click(); }

document.addEventListener('keydown', e => {
  if (['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)) return;
  if (e.code === 'Space' && document.getElementById('tab-wheel').classList.contains('active')) { e.preventDefault(); spinWheel(); }
  if (e.code === 'Escape') { toggleFeedPopover(false); ['diaryAddModal','infoModal','settingsModal','techRerollModal','sendMediaModal','mandatoryDropModal','incomingImgModal','devModal','achievementsModal','profileEditModal'].forEach(closeModal); }
});

function renderAll() {
  renderHUD(); renderMandatoryBanner(); updateSteamUI(); renderWheelArea();
  renderProfile(); renderShopAndBets(); renderFilterChips(); renderPresets(); renderBanLists();
  renderBacklog(); renderDiary(); renderStats(); renderFeed(); updateBadges();
}

document.getElementById('themeSelect').value = currentTheme;
document.getElementById('soundSelect').value = currentSound;
document.body.setAttribute('data-theme', currentTheme);
setupAutocomplete('wheelAddInput', 'wheelAcList', 'wheelAddType', 'wheel');
setupAutocomplete('daTitle', 'daAcList', 'daType', 'diaryModal');
setupAutocomplete('recInput', 'recAcList', 'recType', 'rec');
setupAutocomplete('mdInput', 'mdAcList', 'mdType', 'md');
loadLocalFilters();
bindFilterPersistence();
renderAll();
