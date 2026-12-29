/* ===================== KAKAHA APP LOGIC (STAGE 3) ===================== */

const firebaseConfig = {
  apiKey: atob("QUl6YVN5REZrOVFvQ3NiT0MyS0pSTmdPcHZSNFA3OHhBaWI4ek9Z"),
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
    lastEliminated: null,
    hasSpun: false
  };
}

function makeDefaultPlayer() {
  return {
    coins: 0,
    xp: 0,
    wheelHistory: [],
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
    dailyChallenge: null,
    dailyEventStats: { claimedCount: 0, positiveClaims: 0, negativeClaims: 0, neutralClaims: 0, streak: 0, lateClaims: 0, lastClaimDate: '' },
    marathons: [],
    profile: { favGames: [], mediaMode: 'recent', favMedia: [], extraGames: 0, extraMovies: 0 }
  };
}

let activeUser = 'dimas';
let viewingFriendWheel = false;
let friendViewedSlot = null;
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
  kpArchive: { dimas: [], leha: [] },
  collections: [],
  steamMeta: {},
  diary: [],
  backlog: [],
  globalTrash: [],
  bets: [],
  feed: [],
  dailyEventHistory: {},
  players: {
    dimas: makeDefaultPlayer(),
    leha: makeDefaultPlayer()
  }
};

let excludedMovieGenres = new Set([99, 10402]);
let excludedCountries = new Set(DEFAULT_EXCL_COUNTRIES);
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
let pendingRemoteSnapshot = null;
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

function getViewedSlot(p = viewedPlayer()) {
  if (viewingFriendWheel && p === friendPlayer()) {
    return friendViewedSlot || p.wheelSlot || 'movie';
  }
  return p.wheelSlot || 'movie';
}

function activeSlotState(p = viewedPlayer()) {
  return getSlotState(p, getViewedSlot(p));
}

function saveMySlot(slot, extra = {}) {
  const p = me();
  savePaths({
    ['players/' + activeUser + '/wheelSlot']: p.wheelSlot || 'movie',
    ['players/' + activeUser + '/slotStates/' + slot]: getSlotState(p, slot),
    ...extra
  });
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
  updateConnectionOverview();
}

function updateConnectionOverview() {
  const setStatus = (id, ready, readyText, missingText) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = ready ? readyText : missingText;
    el.classList.toggle('is-connected', Boolean(ready));
  };
  const hasSteam = Boolean(state.apiKeys?.steamKey && (state.steamIds?.dimas || state.steamIds?.leha));
  const kpDimas = Array.isArray(state.kpArchive?.dimas) ? state.kpArchive.dimas.length : 0;
  const kpLeha = Array.isArray(state.kpArchive?.leha) ? state.kpArchive.leha.length : 0;
  const kpTotal = kpDimas + kpLeha;
  const clubUser = USERS[activeUser]?.name || activeUser;
  setStatus('connectionGoogleStatus', Boolean(auth.currentUser), `Вход выполнен · профиль ${clubUser}`, 'Нет активного Google-входа');
  setStatus('connectionGoogleModalStatus', Boolean(auth.currentUser), `Подключён Google · профиль клуба: ${clubUser}`, 'Google-аккаунт не подключён');
  setStatus('connectionTmdbStatus', Boolean(state.apiKeys?.tmdb), 'API-ключ добавлен', 'Ключ не добавлен');
  setStatus('connectionRawgStatus', Boolean(state.apiKeys?.rawg), 'API-ключ добавлен', 'Ключ не добавлен');
  setStatus('connectionSteamStatus', hasSteam, 'Steam API и ID настроены', 'Нужны Steam API Key и хотя бы один SteamID');
  setStatus('connectionKpStatus', kpTotal > 0, kpTotal > 0 ? `Загружено записей: ${kpTotal}` : 'Архивы не загружены', 'Архивы не загружены');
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
  if (!state.dailyEventHistory || typeof state.dailyEventHistory !== 'object') state.dailyEventHistory = {};
  if (Array.isArray(state.dailyEventHistory)) {
    state.dailyEventHistory = Object.fromEntries(state.dailyEventHistory.filter(Boolean).map((x, i) => [String(x.date || ('legacy_' + i)), x]));
  }
  if (!state.apiKeys) state.apiKeys = { tmdb:'', rawg:'', steamKey:'', steamProxy:'' };
  if (raw && raw.steamProxy && !state.apiKeys.steamProxy) state.apiKeys.steamProxy = raw.steamProxy;
  if (!state.apiKeys.tmdb) state.apiKeys.tmdb = localStorage.getItem('kakaha_tmdb') || '';
  if (!state.apiKeys.rawg) state.apiKeys.rawg = localStorage.getItem('kakaha_rawg') || '';
  if (!state.apiKeys.steamKey) state.apiKeys.steamKey = localStorage.getItem('kakaha_steam_key') || '';
  if (!state.apiKeys.steamProxy) state.apiKeys.steamProxy = localStorage.getItem('kakaha_steam_proxy') || '';

  const toArr = v => Array.isArray(v) ? v.filter(Boolean) : (v && typeof v === 'object' ? Object.values(v).filter(Boolean) : []);

  state.collections = toArr(state.collections).map((c, i) => ({
    id: String(c.id || ('collection_migrated_' + i)),
    name: String(c.name || 'Коллекция'),
    description: String(c.description || ''),
    createdAt: Number(c.createdAt) || Date.now(),
    createdBy: c.createdBy || 'dimas',
    items: toArr(c.items)
  }));

  if (!state.steamIds) state.steamIds = { dimas:'', leha:'' };
  if (!state.steamAvatars) state.steamAvatars = { dimas:'', leha:'' };
  if (!state.steam) state.steam = { dimas:[], leha:[] };
  state.steam.dimas = toArr(state.steam.dimas);
  state.steam.leha = toArr(state.steam.leha);
  if (!state.kpArchive || typeof state.kpArchive !== 'object') state.kpArchive = { dimas: [], leha: [] };
  state.kpArchive.dimas = toArr(state.kpArchive.dimas);
  state.kpArchive.leha = toArr(state.kpArchive.leha);
  if (!state.steamMeta || typeof state.steamMeta !== 'object') state.steamMeta = {};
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
    if (!p.dailyEventStats || typeof p.dailyEventStats !== 'object') p.dailyEventStats = { claimedCount: 0, positiveClaims: 0, negativeClaims: 0, neutralClaims: 0, streak: 0, lateClaims: 0, lastClaimDate: '' };
    p.dailyEventStats = { claimedCount: 0, positiveClaims: 0, negativeClaims: 0, neutralClaims: 0, streak: 0, lateClaims: 0, lastClaimDate: '', ...p.dailyEventStats };
    p.marathons = toArr(p.marathons);
    p.wheelHistory = toArr(p.wheelHistory).slice(0, 100);
    if (!p.profile || typeof p.profile !== 'object') p.profile = { favGames: [], mediaMode: 'recent', favMedia: [], extraGames: 0, extraMovies: 0 };
    p.profile.extraGames = Math.min(3, Math.max(0, Number(p.profile.extraGames) || 0));
    p.profile.extraMovies = Math.min(3, Math.max(0, Number(p.profile.extraMovies) || 0));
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
    if (isSpinning) {
      pendingRemoteSnapshot = data;
      return;
    }
    applyRemoteSnapshot(data);
  }, err => {
    setSyncDot('err', 'Ошибка Firebase: ' + (err.message || err.code));
    toast('⚠️ Ошибка базы Firebase');
  });
}


function applyRemoteSnapshot(data) {
  if (!data) return;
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
}

function flushPendingRemoteSnapshot() {
  if (!pendingRemoteSnapshot || isSpinning) return;
  const snap = pendingRemoteSnapshot;
  pendingRemoteSnapshot = null;
  applyRemoteSnapshot(snap);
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
  let h = Number(hours) || 0;
  if (h <= 0 && (type === 'series' || type === 'anime')) {
    const eps = Math.max(1, Number(episodes) || 1);
    h = (eps * (type === 'anime' ? 24 : 45)) / 60;
  }
  const base = h > 0
    ? Math.min(350, Math.max(25, Math.round(10 + 27 * Math.sqrt(h))))
    : 25;
  const dropBonus = h < 8 ? 5 : (h < 30 ? 10 : (h < 50 ? 15 : 20));
  return { base, dropBonus };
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
  updateShowcaseShopCard();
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
  const renderBetCard = b => {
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
  };
  const openBets = state.bets.filter(b => b.status === 'open');
  const closedBets = state.bets.filter(b => b.status !== 'open');
  listBox.innerHTML = (openBets.length ? openBets.map(renderBetCard).join('') : '<p class="muted" style="font-size:12px;">Активных ставок сейчас нет.</p>')
    + (closedBets.length ? `
      <details class="quiet-spoiler">
        <summary>📜 Завершённые ставки (${closedBets.length})</summary>
        <div class="quiet-spoiler-body">${closedBets.map(renderBetCard).join('')}</div>
      </details>` : '');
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
      if (typeof checkAndAwardAchievements === 'function') checkAndAwardAchievements(b.bettor, b.bettor !== activeUser);
    } else {
      logEvent('📉', `проиграл ставку на оценку «${b.title}»`);
    }
    changed = true;
  });
  return changed;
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
  const m = state.steamMeta?.[String(g.id)];
  const hasMeta = Boolean(m && !m.miss);
  const mcVal = hasMeta && m.mc > 0 ? m.mc : (hasMeta && m.r > 0 ? Math.round(m.r * 19) : '');
  return {
    id: 'steam_' + g.id, appid: g.id, rawgId: hasMeta ? (m.rawgId || 0) : 0, type: 'game', title: g.title,
    year: hasMeta && m.y ? String(m.y) : '',
    poster: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${g.id}/header.jpg`,
    desc: `Из библиотеки Steam (${fmtHours(g.mins)}).`,
    genres: hasMeta && Array.isArray(m.g) && m.g.length ? m.g : ['Steam'],
    extRating: mcVal,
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
  const missingAvatar = (state.steamIds?.dimas && !state.steamAvatars?.dimas) || (state.steamIds?.leha && !state.steamAvatars?.leha);
  if ((age > 86400000 || missingAvatar) && state.apiKeys?.steamKey && (state.steamIds?.dimas || state.steamIds?.leha)) {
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
  const w = document.getElementById('wheelSteamOnly');
  const f = document.getElementById('fSteamOnly');
  if (w) w.checked = checked;
  if (f) f.checked = checked;
  if (typeof renderWheelArea === 'function' && dbReady) renderWheelArea();
}

function findKpArchiveItem(userKey, itemOrTitle) {
  const list = state.kpArchive?.[userKey] || [];
  if (!list.length) return null;
  let nTitles = [], yTarget = 0;
  if (typeof itemOrTitle === 'object' && itemOrTitle) {
    const t1 = normTitle(itemOrTitle.title);
    const t2 = normTitle(itemOrTitle.origTitle);
    if (t1) nTitles.push(t1);
    if (t2 && t2 !== t1) nTitles.push(t2);
    yTarget = Number(itemOrTitle.year) || 0;
  } else if (typeof itemOrTitle === 'string') {
    const t1 = normTitle(itemOrTitle);
    if (t1) nTitles.push(t1);
  }
  if (!nTitles.length) return null;
  return list.find(x => {
    const xRu = normTitle(x.ru);
    const xEn = normTitle(x.en);
    const titleHit = nTitles.some(t => (xRu && xRu === t) || (xEn && xEn === t));
    if (!titleHit) return false;
    const xY = Number(x.y) || 0;
    if (yTarget && xY && Math.abs(yTarget - xY) > 2) return false;
    return true;
  }) || null;
}

function searchKpArchive(userKey, query, limit = 3) {
  const list = state.kpArchive?.[userKey] || [];
  const nq = normTitle(query);
  if (nq.length < 2 || !list.length) return [];
  const exact = [], starts = [], includes = [];
  for (const x of list) {
    const r = normTitle(x.ru), e = normTitle(x.en);
    if (r === nq || e === nq) exact.push(x);
    else if (r.startsWith(nq) || (e && e.startsWith(nq))) starts.push(x);
    else if (r.includes(nq) || (e && e.includes(nq))) includes.push(x);
  }
  return [...exact, ...starts, ...includes].slice(0, limit);
}

function importKpArchive(userKey, inputEl) {
  const file = inputEl?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const text = String(reader.result || '').trim();
      let raw = [];
      if (text.startsWith('[') || text.startsWith('{')) {
        const parsed = JSON.parse(text);
        raw = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.items) ? parsed.items : []);
      } else {
        // Basic CSV fallback: title,origTitle,year,rating
        const lines = text.split(/\r?\n/).filter(Boolean);
        lines.slice(1).forEach(line => {
          const cols = line.split(/[;,]/).map(s => s.replace(/^"|"$/g, '').trim());
          if (cols[0]) raw.push({ ru: cols[0], en: cols[1] || '', y: parseInt(cols[2], 10) || '', r: parseInt(cols[3], 10) || '' });
        });
      }
      const seen = new Set();
      const clean = [];
      raw.forEach(x => {
        const ru = String(x.ru || x.title || x.name || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
        const en = String(x.en || x.origTitle || x.original_title || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
        if (!ru && !en) return;
        const id = String(x.id || '').trim();
        const y = Number(x.y || x.year) || '';
        const r = Number(x.r || x.rating) || '';
        const key = id || `${normTitle(ru || en)}_${y}`;
        if (seen.has(key)) return;
        seen.add(key);
        clean.push({ id, ru, en, y, r });
      });
      if (!clean.length) { toast('⚠️ В файле не нашлось фильмов!'); return; }
      state.kpArchive[userKey] = clean;
      savePaths({ ['kpArchive/' + userKey]: clean });
      updateSteamUI();
      toast(`🎬 Загружено ${clean.length} тайтлов КП для ${USERS[userKey].name}!`);
    } catch (e) {
      toast('⚠️ Ошибка чтения файла: ' + (e.message || 'неверный формат'));
    } finally {
      inputEl.value = '';
    }
  };
  reader.readAsText(file, 'utf-8');
}

function clearKpArchive(userKey) {
  if (!(state.kpArchive?.[userKey] || []).length) { toast('Архив уже пуст'); return; }
  if (!confirm(`Очистить Архив Кинопоиска для ${USERS[userKey].name}?`)) return;
  state.kpArchive[userKey] = [];
  savePaths({ ['kpArchive/' + userKey]: [] });
  updateSteamUI();
  toast('🗑️ Архив КП очищен');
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
  const kpEl = document.getElementById('kpStatusText');
  if (kpEl) {
    const dKp = (state.kpArchive?.dimas || []).length, lKp = (state.kpArchive?.leha || []).length;
    kpEl.innerHTML = (dKp || lKp) ? `Загружено: <b style="color:var(--dimas)">👑 ${dKp}</b> • <b style="color:var(--leha)">🧻 ${lKp}</b>` : 'Архивы КП не загружены';
  }
  updateFriendSteamHint();
}

function updateFriendSteamHint() {
  const box = document.getElementById('recSteamHint'); if (!box) return;
  const type = document.getElementById('recType').value;
  const val = document.getElementById('recInput').value.trim();
  if (val.length < 2) { box.className = 'steam-hint'; box.innerHTML = ''; return; }
  const fk = friendKey(), fName = fk === 'leha' ? 'Лёхи' : 'Димаса';
  const fNom = USERS[fk].name;

  if (type === 'game') {
    if (!(state.steam[fk] || []).length) { box.className = 'steam-hint show miss'; box.textContent = `ℹ️ Steam у ${fName} не привязан`; return; }
    const exact = selectedAcItem.rec ? findSteamGame(fk, selectedAcItem.rec) : findSteamGame(fk, val);
    if (exact) { box.className = 'steam-hint show has'; box.innerHTML = `✅ Есть в Steam у ${fName}: <b>${esc(exact.title)}</b> (${fmtHours(exact.mins)})`; return; }
    const matches = searchSteamGames(fk, val, 3);
    if (matches.length) { box.className = 'steam-hint show has'; box.innerHTML = `✅ Найдено в Steam у ${fName}: ` + matches.map(g => `<b>${esc(g.title)}</b>`).join(', '); }
    else { box.className = 'steam-hint show miss'; box.textContent = `❌ В Steam у ${fName} не найдено`; }
    return;
  }

  // Movie / Series / Anime: check friend's Diary + KP Archive
  const cand = selectedAcItem.rec || val;
  const nVal = normTitle(typeof cand === 'object' ? cand.title : cand);
  const inDiary = state.diary.find(d => d.type !== 'game' && d.users?.[fk] && normTitle(d.title) === nVal);
  if (inDiary) {
    const uRec = inDiary.users[fk];
    box.className = 'steam-hint show has';
    box.innerHTML = `⚠️ ${fNom} уже отметил в Дневнике: <b>${esc(inDiary.title)}</b> (${statusEmoji(uRec.status)}${uRec.rating ? ' ★' + uRec.rating : ''})`;
    return;
  }
  if (!(state.kpArchive?.[fk] || []).length) { box.className = 'steam-hint'; box.innerHTML = ''; return; }
  const exactKp = findKpArchiveItem(fk, cand);
  if (exactKp) {
    box.className = 'steam-hint show has';
    box.innerHTML = `⚠️ ${fNom} уже видел на КП: <b>${esc(exactKp.ru || exactKp.en)}</b>${exactKp.y ? ` (${exactKp.y})` : ''}${exactKp.r ? ` • ★ ${exactKp.r}` : ''}`;
    return;
  }
  const kpMatches = searchKpArchive(fk, val, 3);
  if (kpMatches.length) {
    box.className = 'steam-hint show miss';
    box.innerHTML = `🔎 Похожее на КП у ${fName}: ` + kpMatches.map(x => `<b>${esc(x.ru || x.en)}</b>${x.y ? ` (${x.y})` : ''}${x.r ? ` ★${x.r}` : ''}`).join(', ');
  } else {
    box.className = 'steam-hint show miss';
    box.textContent = `✅ В Архиве КП у ${fName} не найдено`;
  }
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
        id:'tmdb_'+m.id, tmdbId:m.id, type:'movie', title:m.title||m.original_title, origTitle:m.original_title||'', year:(m.release_date||'').slice(0,4),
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
          id:'tmdb_tv_'+m.id, tmdbId:m.id, type, title:m.name||m.original_name, origTitle:m.original_name||'', year:(m.first_air_date||'').slice(0,4),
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
    if (copy.type === 'movie' && state.apiKeys.tmdb) {
      let tid = copy.tmdbId || (String(copy.id).startsWith('tmdb_') ? String(copy.id).replace('tmdb_', '') : '');
      if (!tid && copy.title) {
        const sr = await tmdbFetchJson(`/search/movie?api_key=${encodeURIComponent(state.apiKeys.tmdb)}&language=ru-RU&query=${encodeURIComponent(copy.title)}${copy.year ? `&year=${encodeURIComponent(copy.year)}` : ''}`);
        const hit = sr?.results?.[0];
        if (hit?.id) tid = hit.id;
      }
      if (tid) {
        const d = await tmdbFetchJson(`/movie/${tid}?api_key=${encodeURIComponent(state.apiKeys.tmdb)}&language=ru-RU`);
        if (d && d.id) {
          copy.tmdbId = d.id;
          if (!copy.poster && d.poster_path) copy.poster = 'https://image.tmdb.org/t/p/w342' + d.poster_path;
          if (!copy.url) copy.url = `https://www.themoviedb.org/movie/${d.id}`;
          if (!copy.desc && d.overview) copy.desc = d.overview;
          if (!copy.origTitle && d.original_title) copy.origTitle = d.original_title;
          if (!copy.year && d.release_date) copy.year = d.release_date.slice(0, 4);
          copy.runtime = d.runtime || copy.runtime || 0;
          copy.hours = d.runtime ? +(d.runtime / 60).toFixed(1) : (copy.hours || '');
          copy.genres = (d.genres || []).map(g => g.name);
          copy.countries = (d.production_countries || []).map(c => c.iso_3166_1);
          if (d.vote_average) copy.extRating = +d.vote_average.toFixed(1);
        }
      }
    } else if ((copy.type === 'series' || copy.type === 'anime') && state.apiKeys.tmdb) {
      let tid = copy.tmdbId || (String(copy.id).startsWith('tmdb_tv_') ? String(copy.id).replace('tmdb_tv_', '') : '');
      if (!tid && copy.title) {
        const sr = await tmdbFetchJson(`/search/tv?api_key=${encodeURIComponent(state.apiKeys.tmdb)}&language=ru-RU&query=${encodeURIComponent(copy.title)}`);
        const hit = sr?.results?.[0];
        if (hit?.id) tid = hit.id;
      }
      if (tid) {
        const d = await tmdbFetchJson(`/tv/${tid}?api_key=${encodeURIComponent(state.apiKeys.tmdb)}&language=ru-RU`);
        if (d && d.id) {
          copy.tmdbId = d.id;
          if (!copy.poster && d.poster_path) copy.poster = 'https://image.tmdb.org/t/p/w342' + d.poster_path;
          if (!copy.url) copy.url = `https://www.themoviedb.org/tv/${d.id}`;
          if (!copy.desc && d.overview) copy.desc = d.overview;
          if (!copy.origTitle && d.original_name) copy.origTitle = d.original_name;
          if (!copy.year && d.first_air_date) copy.year = d.first_air_date.slice(0, 4);
          const eps = d.number_of_episodes || copy.episodes || 0;
          const epMin = (Array.isArray(d.episode_run_time) && d.episode_run_time[0]) || d.last_episode_to_air?.runtime || (copy.type === 'anime' ? 24 : 45);
          copy.episodes = eps; copy.epRuntime = epMin; copy.hours = eps ? +((eps * epMin) / 60).toFixed(1) : (copy.hours || '');
          copy.genres = (d.genres || []).map(g => g.name); copy.countries = d.origin_country || [];
          if (d.vote_average) copy.extRating = +d.vote_average.toFixed(1);
        }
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
            <div class="muted" style="font-size:11px;">${it._fromSteam ? `<span style="color:var(--leha);">Steam • ${fmtHours(it.steamMins)}</span>` : `${it.year || '—'} ${it.extRating ? '• ★ ' + it.extRating : ''}`}</div>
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
    const seenBadge = isMediaAlreadySeenByUser(it.owner, it) ? `<span class="tag" style="color:var(--gold);border-color:var(--gold);">👁️ Уже видел</span>` : '';
    return `
      <div class="wheel-item" style="flex-direction:column;align-items:stretch;gap:6px;">
        <div class="row" style="justify-content:space-between;">
          <div class="row" style="flex:1;min-width:0;">
            ${it.poster ? `<img src="${esc(it.poster)}" class="poster-sm">` : `<div class="poster-sm">${typeIcon(it.type)}</div>`}
            <div style="min-width:0;flex:1;">
              <div style="font-weight:700;">${esc(it.title)} <span class="muted">${it.year||''}</span></div>
              <div class="row" style="margin-top:3px;">${recBadge}${steamBadge}${seenBadge}</div>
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
  const draw = (id, list, set) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.innerHTML = list.map(x => `<span class="chip ${set.has(x.id)?'on':''}" onclick="toggleChip('${id}','${x.id}')">${esc(x.name)}</span>`).join('');
  };
  draw('movieExclGenres', MOVIE_GENRES, excludedMovieGenres);
  draw('movieExclCountries', COUNTRIES, excludedCountries);
  draw('gameExclGenres', GAME_GENRES, excludedGameGenres);
  const cEl = document.getElementById('exclCountriesCount');
  if (cEl) cEl.textContent = excludedCountries.size;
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
      _v: 35,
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
    if (Array.isArray(d.exC)) {
      excludedCountries = new Set(d.exC);
      if ((d._v || 0) < 35) {
        DEFAULT_EXCL_COUNTRIES.forEach(c => excludedCountries.add(c));
      }
    }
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
  document.getElementById('fIncludeMovieGenre').value = pr.incMG || '';
  document.getElementById('fIncludeCountry').value = pr.incC || '';
  document.getElementById('fIncludeGameGenre').value = pr.incGG || '';
  excludedMovieGenres = new Set(pr.exG || []); excludedCountries = new Set(pr.exC || []); excludedGameGenres = new Set(pr.exGG || []);
  renderFilterChips(); saveLocalFilters(); toast(`Пресет «${pr.name}» применён!`);
}
function saveCurrentPreset() {
  const name = prompt('Название личного пресета:'); if (!name) return;
  me().presets.push({
    name, slots:+document.getElementById('fSlots').value, yFrom:+document.getElementById('fYearFrom').value, yTo:+document.getElementById('fYearTo').value,
    minR:+document.getElementById('fMinRating').value, minV:+document.getElementById('fMinVotes').value,
    minMeta:+document.getElementById('fMinMeta').value, platform:document.getElementById('fPlatform').value,
    incMG:document.getElementById('fIncludeMovieGenre').value, incC:document.getElementById('fIncludeCountry').value, incGG:document.getElementById('fIncludeGameGenre').value,
    exG:[...excludedMovieGenres], exC:[...excludedCountries], exGG:[...excludedGameGenres]
  });
  savePaths({ ['players/' + activeUser + '/presets']: me().presets }); renderPresets();
}
let banSearchKind = 'trash';
let steamCleanerFilter = 'zero';
let steamCleanerLimit = 60;

function renderBanLists() {
  const bEl = document.getElementById('banListSummary');
  const tEl = document.getElementById('globalTrashSummary');
  const bCnt = (me()?.banList || []).length;
  const tCnt = (state.globalTrash || []).length;
  if (bEl) bEl.textContent = bCnt ? `${bCnt} скрытых тайтлов` : 'Личный бан-лист пуст';
  if (tEl) tEl.textContent = tCnt ? `${tCnt} тайтлов в мусорке` : 'Общий мусор чист 🧻';
  if (document.getElementById('banSearchModal')?.classList.contains('open')) renderBanSearchModal();
  if (document.getElementById('steamCleanerModal')?.classList.contains('open')) renderSteamCleanerModal(false);
}

function openBanSearchModal(kind) {
  banSearchKind = kind === 'ban' ? 'ban' : 'trash';
  document.getElementById('banSearchTitle').textContent = banSearchKind === 'ban' ? '🚫 Мой личный бан-лист' : '🗑️ Общий мусор клуба';
  document.getElementById('banSearchInput').value = '';
  renderBanSearchModal();
  openModal('banSearchModal');
}

function renderBanSearchModal() {
  const q = (document.getElementById('banSearchInput')?.value || '').trim().toLowerCase();
  const src = banSearchKind === 'ban' ? (me().banList || []) : (state.globalTrash || []);
  const filtered = src.map((b, i) => ({ b, i })).filter(({ b }) =>
    !q || String(b.title || '').toLowerCase().includes(q) || String(b.reason || '').toLowerCase().includes(q)
  );
  const cntEl = document.getElementById('banSearchCount');
  if (cntEl) cntEl.textContent = `Показано: ${filtered.length} из ${src.length}`;
  const listEl = document.getElementById('banSearchList');
  if (!filtered.length) {
    listEl.innerHTML = `<p class="muted" style="text-align:center;padding:20px;">${src.length ? 'Ничего не найдено по запросу.' : 'Список пуст 🧻'}</p>`;
    return;
  }
  listEl.innerHTML = filtered.slice(0, 150).map(({ b, i }) => `
    <div class="cleaner-row">
      <div class="cleaner-row-info">
        <div class="cleaner-row-title">${typeIcon(b.type)} ${esc(b.title)}</div>
        ${b.reason || b.ts ? `<div class="cleaner-row-sub">${esc(b.reason || '')}${b.by ? ` · ${USERS[b.by]?.name || ''}` : ''}${b.ts ? ` · ${fmtDate(b.ts)}` : ''}</div>` : ''}
      </div>
      <button type="button" class="small" onclick="restoreBanItem('${banSearchKind}',${i})">↩️ Вернуть</button>
    </div>`).join('');
}

function restoreBanItem(kind, idx) {
  if (kind === 'ban') {
    const rm = me().banList.splice(idx, 1)[0];
    savePaths({ ['players/' + activeUser + '/banList']: me().banList });
    if (rm) toast(`↩️ «${rm.title}» возвращён из бан-листа`);
  } else {
    const rm = state.globalTrash.splice(idx, 1)[0];
    savePaths({ globalTrash: state.globalTrash });
    if (rm) toast(`↩️ «${rm.title}» возвращён из мусорки`);
  }
  renderBanLists();
}

function openSteamCleanerModal() {
  const lib = state.steam?.[activeUser] || [];
  if (!lib.length) { toast('Сначала синхронизируй Steam в «🔌 API & Steam»!'); return; }
  steamCleanerFilter = 'zero';
  steamCleanerLimit = 60;
  document.getElementById('steamCleanerSearch').value = '';
  document.getElementById('scFilterZero')?.classList.add('active');
  document.getElementById('scFilterAll')?.classList.remove('active');
  renderSteamCleanerModal(true);
  openModal('steamCleanerModal');
}

function setSteamCleanerFilter(mode, btn) {
  steamCleanerFilter = mode;
  document.getElementById('scFilterZero')?.classList.toggle('active', mode === 'zero');
  document.getElementById('scFilterAll')?.classList.toggle('active', mode === 'all');
  renderSteamCleanerModal(true);
}

function showMoreSteamCleaner() {
  steamCleanerLimit += 80;
  renderSteamCleanerModal(false);
}

function renderSteamCleanerModal(resetLimit = false) {
  if (resetLimit) steamCleanerLimit = 60;
  const q = (document.getElementById('steamCleanerSearch')?.value || '').trim().toLowerCase();
  const trashIds = new Set([...(state.globalTrash || []).map(x => x.id), ...(me()?.banList || []).map(x => x.id)]);
  const lib = (state.steam?.[activeUser] || [])
    .filter(g => !trashIds.has('steam_' + g.id))
    .sort((a, b) => (a.mins || 0) - (b.mins || 0) || String(a.title || '').localeCompare(String(b.title || '')));

  const zeroCnt = lib.filter(g => (g.mins || 0) === 0).length;
  let filtered = steamCleanerFilter === 'zero' ? lib.filter(g => (g.mins || 0) === 0) : lib;
  if (q) filtered = filtered.filter(g => String(g.title || '').toLowerCase().includes(q));

  const cntEl = document.getElementById('steamCleanerCount');
  if (cntEl) cntEl.textContent = `В пуле: ${lib.length} игр (с 0 ч.: ${zeroCnt}) • Показано: ${Math.min(filtered.length, steamCleanerLimit)} из ${filtered.length}`;

  const listEl = document.getElementById('steamCleanerList');
  const moreBtn = document.getElementById('steamCleanerMoreBtn');
  if (!filtered.length) {
    listEl.innerHTML = '<p class="muted" style="text-align:center;padding:20px;">Ничего не найдено — библиотека чиста! ✨</p>';
    if (moreBtn) moreBtn.style.display = 'none';
    return;
  }

  const slice = filtered.slice(0, steamCleanerLimit);
  listEl.innerHTML = slice.map(g => `
    <div class="cleaner-row">
      <div class="cleaner-row-info">
        <div class="cleaner-row-title">🎮 ${esc(g.title)}</div>
        <div class="cleaner-row-sub">${fmtHours(g.mins)} • <a href="https://store.steampowered.com/app/${g.id}" target="_blank" style="color:var(--accent);">Steam ↗</a></div>
      </div>
      <button type="button" class="small danger" onclick="trashSteamGame(${g.id})">🗑️ В мусор</button>
    </div>`).join('');

  if (moreBtn) {
    moreBtn.style.display = filtered.length > steamCleanerLimit ? 'block' : 'none';
    moreBtn.textContent = `Показать ещё (осталось ${filtered.length - steamCleanerLimit})...`;
  }
}

function trashSteamGame(appid) {
  const g = (state.steam?.[activeUser] || []).find(x => x.id === appid);
  if (!g) return;
  const sid = 'steam_' + g.id;
  if (!state.globalTrash.some(x => x.id === sid)) {
    state.globalTrash.unshift({ id: sid, title: g.title, type: 'game', reason: 'Чистка Steam', by: activeUser, ts: Date.now() });
  }
  savePaths({ globalTrash: state.globalTrash });
  renderBanLists();
  playSound('fart');
  toast(`🗑️ «${g.title}» улетела в Общий мусор`);
}

function renderStats() {
  const box = document.getElementById('statsContent');
  const dList = state.diary.filter(d => d.users.dimas), lList = state.diary.filter(d => d.users.leha);
  const sharedRated = state.diary.filter(d => d.users.dimas?.rating && d.users.leha?.rating);
  const avg = (arr, u) => { const rs = arr.map(x => Number(x.users[u]?.rating)).filter(Boolean); return rs.length ? (rs.reduce((s,v)=>s+v,0)/rs.length).toFixed(2) : '—'; };
  const done = (arr, u) => arr.filter(x => x.users[u]?.status === 'done').length;
  const drops = (arr, u) => arr.filter(x => x.users[u]?.status === 'dropped').length;

  let compatHtml = '<p class="muted">Оцените хотя бы один общий тайтл!</p>', disputeHtml = '—', goldenHtml = '—';
  let shelvesHtml = '';
  if (sharedRated.length) {
    const diffs = sharedRated.map(x => ({
      item: x,
      dR: Number(x.users.dimas.rating),
      lR: Number(x.users.leha.rating),
      diff: Math.abs(Number(x.users.dimas.rating) - Number(x.users.leha.rating)),
      sum: Number(x.users.dimas.rating) + Number(x.users.leha.rating)
    }));
    const avgDiff = diffs.reduce((s,x)=>s+x.diff,0)/diffs.length;
    const pct = Math.max(0, Math.min(100, Math.round(100 - avgDiff * 11.5)));
    const verdict = pct >= 85 ? 'Духовные близнецы 🤝' : (pct >= 68 ? 'Почти на одной волне 🎬' : (pct >= 48 ? 'Спорите, но дружите ⚡' : 'Вечный баттл вкусов 🔥'));
    compatHtml = `<div style="font-size:40px;font-weight:900;color:var(--gold);line-height:1.1;">${pct}%</div><div class="muted" style="margin-top:4px;">${verdict} · По ${sharedRated.length} общим оценкам (ср. разница ${avgDiff.toFixed(1)})</div>`;
    const td = [...diffs].sort((a,b)=>b.diff-a.diff)[0];
    disputeHtml = `<b>${esc(td.item.title)}</b> (Д:${td.dR} vs Л:${td.lR})`;
    const tg = [...diffs].sort((a,b)=>b.sum-a.sum)[0];
    goldenHtml = `<b>${esc(tg.item.title)}</b> (Д:${tg.dR} • Л:${tg.lR})`;

    const masterpieces = diffs.filter(x => x.dR >= 8 && x.lR >= 8).sort((a,b) => b.sum - a.sum || a.diff - b.diff).slice(0, 6);
    const clashes = diffs.filter(x => x.diff >= 3).sort((a,b) => b.diff - a.diff || b.sum - a.sum).slice(0, 6);

    const renderShelfItem = (x, mode) => `
      <div class="compat-shelf-item">
        ${x.item.poster ? `<img src="${esc(x.item.poster)}" alt="" loading="lazy">` : `<div class="compat-shelf-ph">${typeIcon(x.item.type)}</div>`}
        <div class="compat-shelf-copy">
          <b title="${esc(x.item.title)}">${esc(x.item.title)}</b>
          <span>👑 ${x.dR}/10 · 🧻 ${x.lR}/10${mode === 'clash' ? ` · Δ${x.diff}` : ''}</span>
        </div>
      </div>`;

    if (masterpieces.length || clashes.length) {
      shelvesHtml = `
        <div class="compat-shelves-grid">
          <div class="card compat-shelf-card">
            <h3>🏆 Общие шедевры <span class="muted" style="font-size:11px;font-weight:500;">(оба ≥ 8)</span></h3>
            ${masterpieces.length ? `<div class="compat-shelf-list">${masterpieces.map(x => renderShelfItem(x, 'gold')).join('')}</div>` : '<p class="muted" style="font-size:12px;">Пока нет общих тайтлов, которым оба поставили 8+.</p>'}
          </div>
          <div class="card compat-shelf-card">
            <h3>🔥 Главные разногласия <span class="muted" style="font-size:11px;font-weight:500;">(разница ≥ 3)</span></h3>
            ${clashes.length ? `<div class="compat-shelf-list">${clashes.map(x => renderShelfItem(x, 'clash')).join('')}</div>` : '<p class="muted" style="font-size:12px;">Пока без жёстких срачей — оценки близкие!</p>'}
          </div>
        </div>`;
    }
  }
  const rD = getRankInfo(state.players.dimas.xp || 0), rL = getRankInfo(state.players.leha.xp || 0);
  box.innerHTML = `
    <div class="card wrapped-launcher-card">
      <div class="wrapped-launcher-copy">
        <h2>✨ Kakaha Wrapped — Итоги клуба</h2>
        <p class="muted" style="font-size:12.5px;">Интерактивные слайды за любой месяц или весь год: зал славы и позора, титул периода, ночные крутки, графомания, троллинг 😁 и дуэль Димас vs Лёха.</p>
      </div>
      <div class="row" style="gap:8px;flex-wrap:wrap;">
        <button type="button" class="primary" onclick="openKakahaWrapped('month')">📅 Итоги месяца</button>
        <button type="button" onclick="openKakahaWrapped('year')">🏆 Итоги года</button>
        <button type="button" onclick="openKakahaWrapped('year','duel')">⚔️ Битва двоих</button>
      </div>
    </div>
    <div class="card" style="text-align:center;margin-bottom:16px;border-color:var(--gold);">
      <h2 style="justify-content:center;">🤝 Совместимость вкусов</h2>${compatHtml}
    </div>
    ${shelvesHtml}
    <div class="kpi-grid">
      <div class="kpi"><div class="lbl">👑 Димас — Ранг</div><div class="val" style="font-size:17px;color:var(--dimas);">${esc(rD.name)}</div><div class="lbl">Закрыто: ${done(dList,'dimas')} • Ср: ${avg(dList,'dimas')} • Сливов: ${drops(dList,'dimas')}</div></div>
      <div class="kpi"><div class="lbl">🧻 Лёха — Ранг</div><div class="val" style="font-size:17px;color:var(--leha);">${esc(rL.name)}</div><div class="lbl">Закрыто: ${done(lList,'leha')} • Ср: ${avg(lList,'leha')} • Сливов: ${drops(lList,'leha')}</div></div>
      <div class="kpi"><div class="lbl">🔥 Главный срач</div><div style="font-size:14px;margin-top:6px;">${disputeHtml}</div></div>
      <div class="kpi"><div class="lbl">🏆 Золотой стандарт</div><div style="font-size:14px;margin-top:6px;">${goldenHtml}</div></div>
      <div class="kpi"><div class="lbl">🎡 События колеса Димаса</div><div class="val">${(state.players.dimas.wheelHistory || []).length}</div><div class="lbl">победы, выбывания и щиты</div></div>
      <div class="kpi"><div class="lbl">🎡 События колеса Лёхи</div><div class="val">${(state.players.leha.wheelHistory || []).length}</div><div class="lbl">победы, выбывания и щиты</div></div>
      <div class="kpi"><div class="lbl">🗂️ Коллекции клуба</div><div class="val">${(state.collections || []).length}</div><div class="lbl">${(state.collections || []).reduce((n,c)=>n+(c.items || []).length,0)} сохранённых элементов</div></div>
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
    if (f.techDrop) {
      const pen = f.techDrop.penalty || 20;
      if (f.techDrop.fined) fineHtml = `<div style="margin-top:4px;"><span class="tag" style="color:var(--danger);border-color:var(--danger);">⚖️ Оспорено: штраф -${pen} 🪙</span></div>`;
      else if (f.user !== activeUser) fineHtml = `<div style="margin-top:5px;"><button class="small danger" onclick="disputeFriendTechDrop('${esc(f.id)}')">⚖️ Оспорить техдроп (-${pen} 🪙)</button></div>`;
    }
    let grinHtml = '';
    if (f.user && f.user !== activeUser) {
      const isGrinned = f.grinBy === activeUser;
      grinHtml = `<button type="button" class="feed-grin-btn ${isGrinned ? 'active' : ''}" onclick="toggleFeedGrin('${esc(f.id)}')" title="${isGrinned ? 'Убрать ехидную реакцию' : 'Поугорать / потроллить'}">😁</button>`;
    } else if (f.grinBy && USERS[f.grinBy]) {
      const gu = USERS[f.grinBy];
      grinHtml = `<span class="feed-grin-badge" style="color:${gu.color};" title="${esc(gu.name)} поугорал с этого события">😁 ${esc(gu.name)}</span>`;
    }
    return `
      <div class="feed-item ${f.isDev ? 'dev-log' : ''}">
        <div class="feed-icon">${f.icon}</div>
        <div style="min-width:0;flex:1;">
          <div><b style="color:${u.color}">${u.emoji} ${u.name}</b> ${esc(f.text)}</div>
          ${fineHtml}
          <div class="feed-meta-row">
            <div class="feed-time">${relTime(f.ts)}</div>
            ${grinHtml}
          </div>
        </div>
      </div>`;
  }).join('');
}

function toggleFeedGrin(feedId) {
  const item = (state.feed || []).find(f => f && f.id === feedId);
  if (!item || !item.user || item.user === activeUser) return;
  const active = item.grinBy === activeUser;
  item.grinBy = active ? '' : activeUser;
  savePaths({ feed: state.feed });
  renderFeed();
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

  const cBox = document.getElementById('devContractsList');
  if (cBox) {
    const slots = ['movie', 'game', 'series_anime'];
    const rows = slots.map(slot => {
      const c = p.contracts?.[slot];
      if (!c) return '';
      return `
        <div class="cleaner-row">
          <div class="cleaner-row-info">
            <div class="cleaner-row-title">${SLOT_META[slot].icon} ${esc(c.title)}</div>
            <div class="cleaner-row-sub">${SLOT_META[slot].label}${c.card?.name ? ' · ' + esc(c.card.name) : ''}</div>
          </div>
          <button type="button" class="small primary" onclick="devCancelSingleContract('${slot}')">↩️ Отменить для перекрута</button>
        </div>`;
    }).filter(Boolean);
    cBox.innerHTML = rows.length
      ? rows.join('')
      : `<div class="muted" style="font-size:12px;">У ${USERS[u].name} нет активных контрактов.</div>`;
  }
}

function devCancelSingleContract(slot) {
  if (activeUser !== 'dimas') return;
  const u = document.getElementById('devTargetUser').value;
  const p = state.players[u];
  const c = p?.contracts?.[slot];
  if (!c) { toast('В этом слоте нет активного контракта'); return; }
  if (!confirm(`Чисто отменить контракт «${c.title}» у ${USERS[u].name}?

Слот освободится для перекрута, незавершённая запись уберётся из Дневника без дропа, бана и штрафа — тайтл сможет выпасть снова.`)) return;

  const title = c.title;
  const diaryId = c.diaryId;
  p.contracts[slot] = null;

  // Remove user's uncompleted ('playing') diary record cleanly without ban/trash/drop
  const dIdx = state.diary.findIndex(d => d.id === diaryId || (normTitle(d.title) === normTitle(title) && d.users?.[u]?.status === 'playing'));
  if (dIdx !== -1) {
    const d = state.diary[dIdx];
    if (d.users?.[u] && d.users[u].status === 'playing' && !d.users[u].rewarded) {
      delete d.users[u];
      if (!d.users.dimas && !d.users.leha) {
        state.diary.splice(dIdx, 1);
        if (expandedDiaryId === d.id) expandedDiaryId = null;
      }
    }
  }

  // Refund any open bets tied to this cancelled contract
  let betsChanged = false;
  const refundedUsers = new Set();
  state.bets = (state.bets || []).filter(b => {
    if (b.status === 'open' && b.diaryId === diaryId && b.target === u) {
      const bp = state.players[b.bettor];
      if (bp) {
        bp.coins = Math.max(0, Math.round((bp.coins || 0) + (Number(b.stake) || 25)));
        refundedUsers.add(b.bettor);
      }
      betsChanged = true;
      return false;
    }
    return true;
  });

  // Reset slot wheel state so player can cleanly roll again
  const ss = getSlotState(p, slot);
  ss.pendingWinner = null;
  ss.lastEliminated = null;
  ss.hasSpun = false;

  devLog(`чисто отменил контракт «${title}» у ${USERS[u].name} (без дропа/бана — можно перекрутить)`);
  const patch = { ['players/' + u]: p, diary: state.diary, feed: state.feed };
  if (betsChanged) {
    patch.bets = state.bets;
    refundedUsers.forEach(ru => { patch['players/' + ru] = state.players[ru]; });
  }
  savePaths(patch);
  renderAll();
  updateDevPlayerPreview();
  toast(`↩️ Контракт «${title}» отменён! Слот свободен, тайтл не в бане.`);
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


async function devBackfillDiaryMeta() {
  if (activeUser !== 'dimas') return;
  const targets = state.diary.filter(d =>
    (!d.genres || !d.genres.length) ||
    (d.type === 'movie' && (!d.runtime || !d.countries || !d.countries.length)) ||
    (d.type === 'game' && !d.publisher)
  );
  if (!targets.length) { toast('✅ У всех записей в Дневнике метаданные уже заполнены!'); return; }
  toast(`⏳ Докачиваю метаданные для ${targets.length} записей...`);
  let updated = 0;
  for (let i = 0; i < targets.length; i++) {
    const d = targets[i];
    try {
      let base = { ...d };
      if (!base.tmdbId && !base.rawgId && !String(base.id).startsWith('tmdb_') && !String(base.id).startsWith('rawg_')) {
        const found = await searchMedia(d.title, d.type);
        if (found[0]) base = { ...found[0], ...d, id: d.id, tmdbId: found[0].tmdbId || d.tmdbId, rawgId: found[0].rawgId || d.rawgId, poster: d.poster || found[0].poster, year: d.year || found[0].year, extRating: d.extRating || found[0].extRating, url: d.url || found[0].url };
      }
      const rich = await enrichMediaDetails(base);
      const origUsers = d.users;
      Object.assign(d, rich, { id: d.id, users: origUsers });
      updated++;
    } catch (e) {}
  }
  const aD = checkAndAwardAchievements('dimas', false);
  const aL = checkAndAwardAchievements('leha', true);
  devLog(`докачал метаданные для ${updated} записей дневника (новых ачивок: Д:${aD}, Л:${aL})`);
  savePaths({ diary: state.diary, 'players/dimas': state.players.dimas, 'players/leha': state.players.leha, feed: state.feed });
  renderAll();
  toast(`✅ Метаданные обновлены (${updated} шт.)!`);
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
  const pageTitles = {
    wheel: 'МОЁ КОЛЕСО', profile: 'ПРОФИЛЬ', shop: 'МАГАЗИН ПАКОСТЕЙ И БАФФОВ',
    filters: 'ПОДКЛЮЧЕНИЯ И АККАУНТЫ', backlog: 'ВБРОСЫ И БЭКЛОГ',
    diary: 'ДНЕВНИК И ИСТОРИЯ', collections: 'КОЛЛЕКЦИИ КЛУБА', stats: 'ОБЩАЯ СТАТИСТИКА'
  };
  const pageTitle = document.getElementById('pageTitle');
  const wheelViewerSwitch = document.getElementById('wheelViewerSwitch');
  if (pageTitle) {
    pageTitle.textContent = pageTitles[id] || 'КЛУБ KAKAHA';
    pageTitle.hidden = id === 'wheel';
  }
  if (wheelViewerSwitch) wheelViewerSwitch.hidden = id !== 'wheel';
  if (id === 'wheel') renderWheelArea();
  if (id === 'profile') renderProfile();
  if (id === 'shop') renderShopAndBets();
  if (id === 'stats') renderStats();
  if (id === 'diary') renderDiary();
  if (id === 'collections') renderCollections();
  if (id === 'backlog') { renderBacklog(); updateFriendSteamHint(); }
  if (id === 'filters') updateConnectionOverview();
}
document.querySelectorAll('.tab-btn').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));

function openModal(id) {
  if (id === 'settingsModal') {
    updateConnectionOverview();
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
  updateConnectionOverview();
  toast('Настройки сохранены в облаке!');
}
function updateBadges() {
  const achCnt = Object.keys(me()?.achievements || {}).length;
  document.getElementById('badgeAch').textContent = `${achCnt}/${ACHIEVEMENTS.length}`;
  document.getElementById('badgeDrops').textContent = state.backlog.filter(b => b.owner === activeUser && b.recommendedBy).length;
  document.getElementById('badgeDiary').textContent = state.diary.length;
  const mEl = document.getElementById('badgeMarathons');
  if (mEl) mEl.textContent = (me()?.marathons || []).filter(m => m.status === 'active').length;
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
  if (document.getElementById('wrappedModal')?.classList.contains('open')) {
    if (e.code === 'ArrowRight') { e.preventDefault(); if (typeof stepWrappedSlide === 'function') stepWrappedSlide(1); return; }
    if (e.code === 'ArrowLeft') { e.preventDefault(); if (typeof stepWrappedSlide === 'function') stepWrappedSlide(-1); return; }
  }
  if (e.code === 'Escape') { toggleFeedPopover(false); ['diaryAddModal','infoModal','settingsModal','wheelSettingsModal','techRerollModal','sendMediaModal','mandatoryDropModal','incomingImgModal','devModal','achievementsModal','profileEditModal','banSearchModal','steamCleanerModal','techDropModal','showcaseUpgradeModal','marathonsModal','profileCosmeticsModal','dailyEventArchiveModal','roosterCongratsModal','wrappedModal'].forEach(closeModal); }
});

function renderAll() {
  renderHUD(); renderMandatoryBanner(); updateSteamUI(); renderWheelArea();
  renderProfile(); renderShopAndBets(); renderFilterChips(); renderPresets(); renderBanLists();
  renderBacklog(); renderDiary(); renderStats(); renderCollections(); renderFeed(); updateBadges(); updateConnectionOverview();
}

document.getElementById('themeSelect').value = currentTheme;
document.getElementById('soundSelect').value = currentSound;
document.body.setAttribute('data-theme', currentTheme);
setupAutocomplete('wheelAddInput', 'wheelAcList', 'wheelAddType', 'wheel');
setupAutocomplete('daTitle', 'daAcList', 'daType', 'diaryModal');
setupAutocomplete('recInput', 'recAcList', 'recType', 'rec');
setupAutocomplete('mdInput', 'mdAcList', 'mdType', 'md');
  setupCustomMarathonAutocomplete();
loadLocalFilters();
bindFilterPersistence();
renderAll();

/* ===================== v3.6: TECH DROP OF ACTIVE CONTRACT ===================== */
let currentTechDropDiaryId = null;

function openTechDropModal(diaryId) {
  const entry = state.diary.find(d => d.id === diaryId);
  if (!entry || !entry.users?.[activeUser]) return;
  currentTechDropDiaryId = diaryId;
  document.getElementById('tdTargetTitle').textContent = `${typeIcon(entry.type)} ${entry.title}`;
  document.getElementById('tdReasonNote').value = '';
  document.getElementById('tdSendToTrash').checked = true;
  openModal('techDropModal');
}

function confirmTechDrop() {
  const entry = state.diary.find(d => d.id === currentTechDropDiaryId);
  if (!entry || !entry.users?.[activeUser]) return;
  const uRec = entry.users[activeUser];
  const baseReason = document.getElementById('tdReasonType').value;
  const note = document.getElementById('tdReasonNote').value.trim();
  const fullReason = note ? `${baseReason} (${note})` : baseReason;
  const sendTrash = document.getElementById('tdSendToTrash').checked;

  uRec.status = 'techdrop';
  uRec.techDropReason = fullReason;
  uRec.updatedAt = Date.now();

  const p = me();
  if (p.contracts) {
    ['movie', 'game', 'series_anime'].forEach(s => {
      if (p.contracts[s]?.diaryId === entry.id) p.contracts[s] = null;
    });
  }

  if (sendTrash && !state.globalTrash.some(x => x.id === entry.id || normTitle(x.title) === normTitle(entry.title))) {
    state.globalTrash.unshift({ id: entry.id, title: entry.title, type: entry.type, reason: `Техдроп: ${fullReason}`, by: activeUser, ts: Date.now() });
  }

  const basePen = uRec.conditionCard?.chaos === 'hardcore' ? 40 : 20;
  state.feed.unshift({
    id: Date.now() + '_' + Math.random().toString(36).slice(2,6),
    user: activeUser,
    icon: '🛠️',
    text: `оформил техдроп контракта «${entry.title}» (0 🪙) — ${fullReason}`,
    ts: Date.now(),
    techDrop: { diaryId: entry.id, title: entry.title, reason: fullReason, penalty: basePen, fined: false }
  });
  if (state.feed.length > 60) state.feed.length = 60;

  saveMyPlayer({ diary: state.diary, globalTrash: state.globalTrash, feed: state.feed });
  closeModal('techDropModal');
  renderAll();
  toast(`🛠️ Техдроп оформлен (0 🪙). Контракт закрыт без штрафа.`);
}

function disputeFriendTechDrop(feedId) {
  const item = state.feed.find(f => f.id === feedId);
  if (!item || !item.techDrop || item.techDrop.fined || item.user === activeUser) return;
  const pen = item.techDrop.penalty || 20;
  if (!confirm(`Оспорить техдроп ${USERS[item.user].name} по «${item.techDrop.title}» и выписать стандартный штраф за слив (-${pen} 🪙)?`)) return;
  item.techDrop.fined = true;
  addCoins(item.user, -pen, 0);
  logEvent('⚖️', `оспорил техдроп ${USERS[item.user].name} по «${item.techDrop.title}» (-${pen} 🪙)`);
  savePaths({
    ['players/' + item.user + '/coins']: state.players[item.user].coins,
    feed: state.feed
  });
  renderAll();
  toast(`⚖️ Штраф -${pen} 🪙 выписан!`);
}

/* ===================== v3.6: SHOWCASE EXPANSION (+4 SLOTS, UP TO 3x PER BLOCK) ===================== */
function getShowcaseUpgradeCost(tier) {
  if (tier >= 3) return null;
  return 750 + tier * 250; // 750 -> 1000 -> 1250
}

function updateShowcaseShopCard() {
  const prof = me()?.profile || {};
  const mTier = Math.min(3, Number(prof.extraMovies) || 0);
  const gTier = Math.min(3, Number(prof.extraGames) || 0);
  const mCost = getShowcaseUpgradeCost(mTier);
  const gCost = getShowcaseUpgradeCost(gTier);

  const infoEl = document.getElementById('showcaseUpgradeInfo');
  if (infoEl) {
    infoEl.textContent = `🎬 Кино: ${mTier}/3 (${mCost ? mCost + ' 🪙' : 'МАКС'}) • 🎮 Игры: ${gTier}/3 (${gCost ? gCost + ' 🪙' : 'МАКС'})`;
  }
  const priceEl = document.getElementById('showcaseUpgradePriceLbl');
  const btnEl = document.getElementById('btnBuyShowcaseUpgrade');
  const minCost = [mCost, gCost].filter(Boolean).sort((a,b) => a - b)[0];
  if (priceEl) priceEl.textContent = minCost ? `от ${minCost} 🪙` : 'МАКС (3/3)';
  if (btnEl) {
    btnEl.disabled = !minCost;
    btnEl.textContent = minCost ? 'Выбрать' : 'Максимум';
  }
}

function openShowcaseUpgradeModal() {
  const p = me();
  const prof = p.profile || {};
  const mTier = Math.min(3, Number(prof.extraMovies) || 0);
  const gTier = Math.min(3, Number(prof.extraGames) || 0);
  const mCost = getShowcaseUpgradeCost(mTier);
  const gCost = getShowcaseUpgradeCost(gTier);

  document.getElementById('showcaseUpgradeChoices').innerHTML = `
    <div class="compact-list-bar">
      <div>
        <div style="font-weight:800;font-size:14px;">🎬 Любимые фильмы / сериалы</div>
        <div class="muted" style="font-size:12px;">Сейчас: ${4 + mTier * 4} слотов (уровень ${mTier}/3)</div>
      </div>
      ${mCost
        ? `<button type="button" class="small primary" ${p.coins < mCost ? 'disabled' : ''} onclick="buyShowcaseUpgrade('movies')">+4 слота (${mCost} 🪙)</button>`
        : `<span class="tag" style="color:var(--dimas);">✅ Максимум (16)</span>`}
    </div>
    <div class="compact-list-bar">
      <div>
        <div style="font-weight:800;font-size:14px;">🎮 Любимые игры</div>
        <div class="muted" style="font-size:12px;">Сейчас: ${4 + gTier * 4} слотов (уровень ${gTier}/3)</div>
      </div>
      ${gCost
        ? `<button type="button" class="small primary" ${p.coins < gCost ? 'disabled' : ''} onclick="buyShowcaseUpgrade('games')">+4 слота (${gCost} 🪙)</button>`
        : `<span class="tag" style="color:var(--dimas);">✅ Максимум (16)</span>`}
    </div>`;
  openModal('showcaseUpgradeModal');
}

function buyShowcaseUpgrade(target) {
  const p = me();
  if (!p.profile) p.profile = { favGames: [], mediaMode: 'recent', favMedia: [], extraGames: 0, extraMovies: 0 };
  const key = target === 'movies' ? 'extraMovies' : 'extraGames';
  const tier = Math.min(3, Number(p.profile[key]) || 0);
  const cost = getShowcaseUpgradeCost(tier);
  if (!cost) { toast('Уже достигнут максимум (3/3)!'); return; }
  if (p.coins < cost) { toast(`Не хватает монет! Нужно ${cost} 🪙.`); return; }

  addCoins(activeUser, -cost, 0);
  p.profile[key] = tier + 1;
  if (target === 'movies') p.profile.mediaMode = 'fav';
  const totalSlots = 4 + (tier + 1) * 4;
  const label = target === 'movies' ? 'любимых фильмов' : 'любимых игр';
  logEvent('🖼️', `расширил витрину ${label} до ${totalSlots} слотов (-${cost} 🪙)`);
  if (typeof checkAndAwardAchievements === 'function') checkAndAwardAchievements(activeUser);
  saveMyPlayer({ feed: state.feed });
  closeModal('showcaseUpgradeModal');
  renderAll();
  playSound('win');
  toast(`🖼️ Витрина ${label} расширена до ${totalSlots} слотов!`);
}

/* ===================== v3.6: FRANCHISES, DIRECTORS & MARATHONS ===================== */
let activeMarathonTab = 'active';
let customMarathonDraft = [];
const tmdbCollectionCache = {};

function isMediaAlreadySeenByUser(userKey, item) {
  if (!item) return false;
  const nt = normTitle(item.title);
  const no = normTitle(item.origTitle);
  const inDiary = (state.diary || []).some(d => {
    const uRec = d.users?.[userKey];
    if (!uRec || uRec.status === 'techdrop') return false;
    if (d.id === item.id) return true;
    const dt = normTitle(d.title);
    const do_ = normTitle(d.origTitle);
    return (nt && (dt === nt || do_ === nt)) || (no && (dt === no || do_ === no));
  });
  if (inDiary) return true;
  if (item.type !== 'game' && findKpArchiveItem(userKey, item)) return true;
  return false;
}

function isMediaCompletedByUser(userKey, item) {
  if (!item) return false;
  const nt = normTitle(item.title);
  const no = normTitle(item.origTitle);
  const doneInDiary = (state.diary || []).some(d => {
    const uRec = d.users?.[userKey];
    if (!uRec || uRec.status !== 'done') return false;
    if (d.id === item.id) return true;
    const dt = normTitle(d.title);
    const do_ = normTitle(d.origTitle);
    return (nt && (dt === nt || do_ === nt)) || (no && (dt === no || do_ === no));
  });
  if (doneInDiary) return true;
  if (item.type !== 'game' && findKpArchiveItem(userKey, item)) return true;
  return false;
}

function isMediaClosedInDiaryForMarathon(userKey, item, startedAt = 0) {
  const nt = normTitle(item.title);
  const no = normTitle(item.origTitle);
  return (state.diary || []).some(d => {
    const uRec = d.users?.[userKey];
    if (!uRec || uRec.status !== 'done') return false;
    const doneTs = uRec.completedAt || uRec.updatedAt || d.createdAt || 0;
    if (startedAt && doneTs < startedAt) return false;
    if (d.id === item.id) return true;
    const dt = normTitle(d.title);
    const do_ = normTitle(d.origTitle);
    return (nt && (dt === nt || do_ === nt)) || (no && (dt === no || do_ === no));
  });
}

async function inspectMovieFranchiseForUser(item, userKey) {
  if (!item || item.type !== 'movie' || !state.apiKeys?.tmdb) return null;
  const tid = item.tmdbId || (String(item.id).startsWith('tmdb_') ? String(item.id).replace('tmdb_', '') : '');
  if (!tid) return null;
  try {
    const det = await tmdbFetchJson(`/movie/${tid}?api_key=${encodeURIComponent(state.apiKeys.tmdb)}&language=ru-RU`);
    const col = det?.belongs_to_collection;
    if (!col || !col.id) return null;

    let colData = tmdbCollectionCache[col.id];
    if (!colData) {
      colData = await tmdbFetchJson(`/collection/${col.id}?api_key=${encodeURIComponent(state.apiKeys.tmdb)}&language=ru-RU`);
      if (colData) tmdbCollectionCache[col.id] = colData;
    }
    const rawParts = (colData?.parts || []).filter(x => x.release_date);
    if (rawParts.length < 2) return null;

    rawParts.sort((a, b) => String(a.release_date).localeCompare(String(b.release_date)));
    const parts = rawParts.map(x => ({
      id: 'tmdb_' + x.id,
      tmdbId: x.id,
      type: 'movie',
      title: x.title || x.original_title,
      origTitle: x.original_title || '',
      year: (x.release_date || '').slice(0, 4),
      poster: x.poster_path ? 'https://image.tmdb.org/t/p/w342' + x.poster_path : '',
      desc: x.overview || '',
      extRating: x.vote_average ? +x.vote_average.toFixed(1) : ''
    }));

    const seenFlags = parts.map(pt => isMediaCompletedByUser(userKey, pt));
    const doneCount = seenFlags.filter(Boolean).length;
    const firstIdx = seenFlags.findIndex(v => !v);
    return {
      colId: col.id,
      name: col.name || colData.name || 'Серия фильмов',
      parts,
      doneCount,
      allDone: firstIdx === -1,
      firstUnseen: firstIdx === -1 ? null : parts[firstIdx]
    };
  } catch (e) {
    return null;
  }
}

function getMarathonRewardSpec(totalCount) {
  const coins = Math.min(300, Math.max(60, totalCount * 25));
  const xp = Math.min(180, Math.max(30, totalCount * 15));
  return { coins, xp };
}

function evaluateMarathonProgress(userKey, m) {
  const items = Array.isArray(m.items) ? m.items : [];
  const startedAt = Number(m.startedAt) || 0;
  let liveDone = 0;
  let archiveDone = 0;
  let nextItem = null;

  const states = items.map(it => {
    const live = isMediaClosedInDiaryForMarathon(userKey, it, startedAt);
    const seen = live || isMediaCompletedByUser(userKey, it);
    if (live) liveDone++;
    else if (seen) archiveDone++;
    else if (!nextItem) nextItem = it;
    return { item: it, live, seen };
  });

  const totalDone = liveDone + archiveDone;
  const allClosed = items.length > 0 && totalDone >= items.length;
  return { states, liveDone, archiveDone, totalDone, total: items.length, allClosed, nextItem };
}

function createOrActivateMarathon(userKey, payload) {
  const p = state.players[userKey];
  if (!p) return null;
  if (!Array.isArray(p.marathons)) p.marathons = [];

  if (payload.colId && p.marathons.some(m => m.colId === payload.colId)) {
    toast('Эта франшиза уже есть в твоих марафонах!');
    return null;
  }
  if (payload.presetId && p.marathons.some(m => m.presetId === payload.presetId)) {
    toast('Этот марафон уже добавлен!');
    return null;
  }

  const probe = { items: payload.items, startedAt: Date.now() };
  const ev = evaluateMarathonProgress(userKey, probe);
  const rew = getMarathonRewardSpec(payload.items.length);

  if (ev.allClosed) {
    const archM = {
      id: 'mar_' + Date.now() + '_' + Math.random().toString(36).slice(2,5),
      kind: payload.kind || 'custom',
      colId: payload.colId || null,
      presetId: payload.presetId || null,
      title: payload.title,
      items: payload.items,
      status: 'archive',
      startedAt: Date.now(),
      rewardCoins: 0,
      rewardXp: 0,
      rewarded: true
    };
    p.marathons.unshift(archM);
    savePaths({ ['players/' + userKey + '/marathons']: p.marathons });
    renderMarathonsModal();
    updateBadges();
    toast('📜 Все части уже закрыты ранее — добавлено в архив без награды (0 🪙).');
    return archM;
  }

  const m = {
    id: 'mar_' + Date.now() + '_' + Math.random().toString(36).slice(2,5),
    kind: payload.kind || 'custom',
    colId: payload.colId || null,
    presetId: payload.presetId || null,
    title: payload.title,
    items: payload.items,
    status: 'active',
    startedAt: Date.now(),
    rewardCoins: rew.coins,
    rewardXp: rew.xp,
    rewarded: false
  };
  p.marathons.unshift(m);
  logEvent('🎬', `начал марафон «${m.title}» (${ev.totalDone}/${ev.total}, награда: +${rew.coins} 🪙)`);
  savePaths({ ['players/' + userKey + '/marathons']: p.marathons, feed: state.feed });
  renderMarathonsModal();
  updateBadges();
  toast(`🎬 Марафон «${m.title}» запущен! Награда за закрытие: +${rew.coins} 🪙`);
  return m;
}

function checkMarathonsOnDiaryDone(userKey, diaryEntry) {
  const p = state.players[userKey];
  if (!p || !Array.isArray(p.marathons)) return false;
  let changed = false;

  p.marathons.forEach(m => {
    if (m.status !== 'active' || m.rewarded) return;
    const ev = evaluateMarathonProgress(userKey, m);
    if (ev.allClosed && ev.liveDone >= 1) {
      m.status = 'done';
      m.rewarded = true;
      m.completedAt = Date.now();
      const c = Number(m.rewardCoins) || 80;
      const x = Number(m.rewardXp) || 40;
      addCoins(userKey, c, x);
      logEvent('🏆', `закрыл марафон «${m.title}» (+${c} 🪙, +${x} XP)!`);
      if (userKey === activeUser) toast(`🏆 Марафон «${m.title}» завершён! +${c} 🪙`);
      changed = true;
    }
  });
  return changed;
}

function getMarathonBadgeHtmlForItem(userKey, item) {
  const p = state.players[userKey];
  if (!p || !Array.isArray(p.marathons) || !item) return '';
  const nt = normTitle(item.title);
  const no = normTitle(item.origTitle);
  for (const m of p.marathons) {
    if (m.status !== 'active') continue;
    const idx = (m.items || []).findIndex(x => x.id === item.id || (nt && normTitle(x.title) === nt) || (no && normTitle(x.origTitle) === no));
    if (idx !== -1) {
      const ev = evaluateMarathonProgress(userKey, m);
      return `<div style="margin-top:4px;"><span class="tag" style="color:var(--accent);border-color:var(--accent);">🎬 Марафон «${esc(m.title)}» • ${ev.totalDone}/${ev.total}</span></div>`;
    }
  }
  return '';
}

function openMarathonsModal() {
  renderMarathonsModal();
  renderPresetMarathons();
  renderCustomMarathonDraft();
  openModal('marathonsModal');
}

function setMarathonTab(tab, btn) {
  activeMarathonTab = tab;
  document.querySelectorAll('#marathonsModal .pill-filter').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  document.getElementById('marathonTabActive').style.display = tab === 'active' ? 'block' : 'none';
  document.getElementById('marathonTabDirector').style.display = tab === 'director' ? 'block' : 'none';
  document.getElementById('marathonTabCustom').style.display = tab === 'custom' ? 'block' : 'none';
}

function renderMarathonsModal() {
  const box = document.getElementById('marathonsListBox');
  if (!box) return;
  const list = me()?.marathons || [];
  if (!list.length) {
    box.innerHTML = `<p class="muted" style="text-align:center;padding:24px;">У тебя пока нет марафонов. Они появляются при выпадении франшизы на колесе, через поиск режиссёра или в конструкторе паков!</p>`;
    return;
  }

  const renderMCard = (m, idx) => {
    const ev = evaluateMarathonProgress(activeUser, m);
    const pct = ev.total ? Math.round((ev.totalDone / ev.total) * 100) : 0;
    const statusTag = m.status === 'done'
      ? `<span class="tag" style="color:var(--dimas);border-color:var(--dimas);">✅ Завершён (+${m.rewardCoins} 🪙)</span>`
      : (m.status === 'archive'
        ? `<span class="tag">📜 Архив КП (0 🪙)</span>`
        : `<span class="tag" style="color:var(--gold);border-color:var(--gold);">🔥 ${ev.totalDone}/${ev.total} • Бонус +${m.rewardCoins} 🪙</span>`);

    const chips = ev.states.map(st => {
      const cls = st.live ? 'done' : (st.seen ? 'arch' : (ev.nextItem?.id === st.item.id ? 'next' : ''));
      const ico = st.live ? '✅' : (st.seen ? '📜' : '⬜');
      return `<span class="marathon-chip ${cls}">${ico} ${esc(st.item.title)}${st.item.year ? ` (${st.item.year})` : ''}</span>`;
    }).join('');

    return `
      <div class="marathon-card ${m.status}">
        <div class="row" style="justify-content:space-between;">
          <b style="font-size:14.5px;">${esc(m.title)}</b>
          <div class="row" style="gap:6px;">
            ${statusTag}
            <button type="button" class="small danger" onclick="deleteMarathon(${idx})" title="Удалить марафон">✕</button>
          </div>
        </div>
        <div class="marathon-prog-bar"><div class="marathon-prog-fill" style="width:${pct}%;"></div></div>
        <div class="row" style="gap:5px;flex-wrap:wrap;">${chips}</div>
        ${m.status === 'active' && ev.nextItem ? `
          <div class="row" style="justify-content:space-between;margin-top:2px;">
            <span class="muted" style="font-size:12px;">Следующий по очереди: <b>${esc(ev.nextItem.title)}</b></span>
            <button type="button" class="small primary" onclick="takeNextMarathonItemToDiary(${idx})">📖 Взять в Дневник</button>
          </div>` : ''}
      </div>`;
  };
  const indexed = list.map((m, idx) => ({ m, idx }));
  const activeM = indexed.filter(x => x.m.status === 'active');
  const finishedM = indexed.filter(x => x.m.status !== 'active');
  box.innerHTML = (activeM.length ? activeM.map(x => renderMCard(x.m, x.idx)).join('') : '<p class="muted" style="text-align:center;padding:12px 0;font-size:12.5px;">Активных марафонов сейчас нет.</p>')
    + (finishedM.length ? `
      <details class="quiet-spoiler">
        <summary>✅ Завершённые и архивные марафоны (${finishedM.length})</summary>
        <div class="quiet-spoiler-body">${finishedM.map(x => renderMCard(x.m, x.idx)).join('')}</div>
      </details>` : '');
}

function deleteMarathon(idx) {
  if (!confirm('Удалить этот марафон из списка?')) return;
  me().marathons.splice(idx, 1);
  savePaths({ ['players/' + activeUser + '/marathons']: me().marathons });
  renderMarathonsModal();
  updateBadges();
}

async function takeNextMarathonItemToDiary(idx) {
  const m = me()?.marathons?.[idx];
  if (!m) return;
  const ev = evaluateMarathonProgress(activeUser, m);
  if (!ev.nextItem) return;
  const rich = await enrichMediaDetails(ev.nextItem);
  upsertDiaryUser(rich, activeUser, {
    status: 'playing', rating: '', review: '',
    hours: rich.hours || '', episodes: rich.episodes || '',
    fromEvent: true
  });
  logEvent('🎬', `взял следующий тайтл марафона «${m.title}»: «${rich.title}»`);
  savePaths({ diary: state.diary, feed: state.feed });
  renderAll();
  renderMarathonsModal();
  toast(`📖 «${rich.title}» добавлен в Дневник!`);
}

async function searchDirectorTMDB() {
  const q = (document.getElementById('dirSearchInput')?.value || '').trim();
  const box = document.getElementById('dirSearchResults');
  if (q.length < 2) return;
  if (!state.apiKeys?.tmdb) { box.innerHTML = '<p class="muted">Нужен TMDB API ключ в настройках.</p>'; return; }
  box.innerHTML = '<p class="muted">⏳ Ищу режиссёра в TMDB...</p>';
  try {
    const pData = await tmdbFetchJson(`/search/person?api_key=${encodeURIComponent(state.apiKeys.tmdb)}&language=ru-RU&query=${encodeURIComponent(q)}`);
    const person = (pData?.results || []).find(x => x.known_for_department === 'Directing') || pData?.results?.[0];
    if (!person) { box.innerHTML = '<p class="muted">Режиссёр не найден.</p>'; return; }

    const cr = await tmdbFetchJson(`/person/${person.id}/movie_credits?api_key=${encodeURIComponent(state.apiKeys.tmdb)}&language=ru-RU`);
    const seenIds = new Set();
    const directed = (cr?.crew || [])
      .filter(x => x.job === 'Director' && x.release_date && (x.vote_count || 0) >= 80)
      .filter(x => { if (seenIds.has(x.id)) return false; seenIds.add(x.id); return true; })
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
      .slice(0, 12)
      .sort((a, b) => String(a.release_date).localeCompare(String(b.release_date)));

    if (!directed.length) { box.innerHTML = '<p class="muted">Не нашлось полнометражных фильмов этого режиссёра.</p>'; return; }

    const items = directed.map(m => ({
      id: 'tmdb_' + m.id,
      tmdbId: m.id,
      type: 'movie',
      title: m.title || m.original_title,
      origTitle: m.original_title || '',
      year: (m.release_date || '').slice(0, 4),
      poster: m.poster_path ? 'https://image.tmdb.org/t/p/w342' + m.poster_path : '',
      desc: m.overview || '',
      extRating: m.vote_average ? +m.vote_average.toFixed(1) : ''
    }));

    window._lastDirectorSearch = { name: person.name, items };
    const seenCnt = items.filter(it => isMediaCompletedByUser(activeUser, it)).length;
    const rew = getMarathonRewardSpec(items.length);

    box.innerHTML = `
      <div class="marathon-card">
        <div class="row" style="justify-content:space-between;">
          <div>
            <b style="font-size:15px;">🎥 ${esc(person.name)}</b>
            <div class="muted" style="font-size:12px;">Фильмов: ${items.length} • Уже закрыто: ${seenCnt}/${items.length} • Награда: ${seenCnt >= items.length ? '0 🪙 (архив)' : `+${rew.coins} 🪙`}</div>
          </div>
          <button type="button" class="small primary" onclick="startLastDirectorMarathon()">🚀 Запустить</button>
        </div>
        <div class="row" style="gap:5px;flex-wrap:wrap;">
          ${items.map(it => {
            const s = isMediaCompletedByUser(activeUser, it);
            return `<span class="marathon-chip ${s ? 'arch' : ''}">${s ? '📜' : '⬜'} ${esc(it.title)} (${it.year})</span>`;
          }).join('')}
        </div>
      </div>`;
  } catch (e) {
    box.innerHTML = '<p class="muted">Ошибка запроса TMDB.</p>';
  }
}

function startLastDirectorMarathon() {
  const d = window._lastDirectorSearch;
  if (!d || !d.items?.length) return;
  createOrActivateMarathon(activeUser, {
    kind: 'director',
    title: `🎥 Режиссёр: ${d.name}`,
    items: d.items
  });
  setMarathonTab('active', document.getElementById('mTabActive'));
}

function renderPresetMarathons() {
  const box = document.getElementById('presetMarathonsBox');
  if (!box) return;
  box.innerHTML = PRESET_MARATHONS.map(pm => {
    const added = (me()?.marathons || []).some(m => m.presetId === pm.id);
    const seenCnt = pm.items.filter(it => isMediaCompletedByUser(activeUser, it)).length;
    const rew = getMarathonRewardSpec(pm.items.length);
    return `
      <div class="compact-list-bar">
        <div>
          <div style="font-weight:700;font-size:13.5px;">${esc(pm.title)}</div>
          <div class="muted" style="font-size:12px;">Частей: ${pm.items.length} • Уже закрыто: ${seenCnt}/${pm.items.length} • Бонус: +${rew.coins} 🪙</div>
        </div>
        <button type="button" class="small primary" ${added ? 'disabled' : ''} onclick="startPresetMarathon('${pm.id}')">${added ? 'Уже добавлен' : '+ Взять'}</button>
      </div>`;
  }).join('');
}

function startPresetMarathon(presetId) {
  const pm = PRESET_MARATHONS.find(x => x.id === presetId);
  if (!pm) return;
  createOrActivateMarathon(activeUser, {
    kind: 'preset',
    presetId: pm.id,
    title: pm.title,
    items: pm.items
  });
  renderPresetMarathons();
  setMarathonTab('active', document.getElementById('mTabActive'));
}

function renderCustomMarathonDraft() {
  const box = document.getElementById('cmDraftItems');
  if (!box) return;
  if (!customMarathonDraft.length) {
    box.innerHTML = '<div class="muted" style="font-size:12px;">Список пока пуст — найди и добавь от 3 до 10 тайтлов выше.</div>';
    return;
  }
  box.innerHTML = customMarathonDraft.map((it, i) => `
    <div class="cleaner-row">
      <div class="cleaner-row-title">${i + 1}. ${typeIcon(it.type)} ${esc(it.title)} ${it.year ? `(${it.year})` : ''}</div>
      <button type="button" class="small danger" onclick="customMarathonDraft.splice(${i},1);renderCustomMarathonDraft();">✕</button>
    </div>`).join('');
}

function saveCustomMarathon() {
  const title = (document.getElementById('cmTitleInput')?.value || '').trim();
  if (!title) { toast('Введи название марафона!'); return; }
  if (customMarathonDraft.length < 3) { toast('Добавь хотя бы 3 тайтла в марафон!'); return; }
  createOrActivateMarathon(activeUser, {
    kind: 'custom',
    title: `✍️ ${title}`,
    items: [...customMarathonDraft]
  });
  customMarathonDraft = [];
  document.getElementById('cmTitleInput').value = '';
  renderCustomMarathonDraft();
  setMarathonTab('active', document.getElementById('mTabActive'));
}

function setupCustomMarathonAutocomplete() {
  const inp = document.getElementById('cmItemSearch');
  const box = document.getElementById('cmAcList');
  if (!inp || !box) return;
  let timer = null;
  inp.addEventListener('input', () => {
    clearTimeout(timer);
    const val = inp.value.trim();
    if (val.length < 2) { box.classList.remove('open'); return; }
    timer = setTimeout(async () => {
      const items = await searchMedia(val, document.getElementById('cmItemType').value);
      if (!items.length) { box.classList.remove('open'); return; }
      box.innerHTML = items.map((it, idx) => `
        <div class="ac-item" data-idx="${idx}">
          ${it.poster ? `<img src="${esc(it.poster)}">` : `<div class="poster-sm">${typeIcon(it.type)}</div>`}
          <div style="min-width:0;flex:1;">
            <div style="font-weight:700;font-size:13px;">${esc(it.title)}</div>
            <div class="muted" style="font-size:11px;">${it.year || '—'} ${it.extRating ? '• ★ ' + it.extRating : ''}</div>
          </div>
        </div>`).join('');
      box.querySelectorAll('.ac-item').forEach(el => {
        el.onclick = () => {
          const picked = items[+el.dataset.idx];
          if (customMarathonDraft.length >= 10) { toast('Максимум 10 тайтлов в одном марафоне!'); return; }
          if (!customMarathonDraft.some(x => x.id === picked.id || normTitle(x.title) === normTitle(picked.title))) {
            customMarathonDraft.push(picked);
            renderCustomMarathonDraft();
          }
          inp.value = '';
          box.classList.remove('open');
        };
      });
      box.classList.add('open');
    }, 300);
  });
  document.addEventListener('click', e => { if (!inp.contains(e.target) && !box.contains(e.target)) box.classList.remove('open'); });
}

/* ===================== v3.7: KINOPOISK DIRECT / SEARCH LINK ===================== */
function getKinopoiskUrl(item) {
  if (!item || item.type === 'game') return '';
  if (typeof findKpArchiveItem === 'function') {
    const kpMe = findKpArchiveItem(activeUser, item);
    const kpFr = !kpMe ? findKpArchiveItem(friendKey(), item) : null;
    const hit = kpMe || kpFr;
    if (hit && hit.id && /^\d+$/.test(String(hit.id).trim())) {
      return `https://www.kinopoisk.ru/film/${String(hit.id).trim()}/`;
    }
  }
  const q = [item.title || item.origTitle || '', item.year || ''].filter(Boolean).join(' ').trim();
  return q ? `https://www.kinopoisk.ru/index.php?kp_query=${encodeURIComponent(q)}` : 'https://www.kinopoisk.ru/';
}

function kinopoiskLinkTag(item) {
  if (!item || item.type === 'game') return '';
  const url = getKinopoiskUrl(item);
  return url ? `<a href="${esc(url)}" target="_blank" class="tag" title="Открыть или найти на Кинопоиске">🎬 Кинопоиск</a>` : '';
}

function getHltbUrl(item) {
  if (!item || item.type !== 'game') return '';
  const q = String(item.title || item.origTitle || '').trim();
  return q ? `https://howlongtobeat.com/?q=${encodeURIComponent(q)}` : 'https://howlongtobeat.com/';
}

function hltbLinkTag(item) {
  if (!item || item.type !== 'game') return '';
  const url = getHltbUrl(item);
  return url ? `<a href="${esc(url)}" target="_blank" class="tag" title="Среднее время прохождения на HowLongToBeat">⏱️ HLTB</a>` : '';
}

/* ===================== KAKAHA V6: WHEEL HISTORY, SMART PICKS & COLLECTIONS ===================== */
let smartRecItems = [];

const TMDB_GENRE_IDS_V6 = {
  'боевик': 28, 'экшен': 28, 'action': 28,
  'приключения': 12, 'adventure': 12,
  'мультфильм': 16, 'анимация': 16, 'animation': 16,
  'комедия': 35, 'comedy': 35,
  'криминал': 80, 'crime': 80,
  'документальный': 99, 'документалка': 99, 'documentary': 99,
  'драма': 18, 'drama': 18,
  'семейный': 10751, 'семейное': 10751, 'family': 10751,
  'фэнтези': 14, 'fantasy': 14, 'фантастика': 878, 'научная фантастика': 878, 'science fiction': 878, 'sci-fi': 878,
  'история': 36, 'history': 36,
  'ужасы': 27, 'хоррор': 27, 'horror': 27,
  'музыка': 10402, 'мюзикл': 10402, 'music': 10402,
  'детектив': 9648, 'мистика': 9648, 'mystery': 9648,
  'мелодрама': 10749, 'романтика': 10749, 'романтический': 10749, 'romance': 10749,
  'триллер': 53, 'thriller': 53,
  'военный': 10752, 'военное': 10752, 'war': 10752,
  'вестерн': 37, 'western': 37,
  'короткометражка': 0
};
const TMDB_TV_GENRE_IDS_V6 = {
  'боевик': 10759, 'экшен': 10759, 'action': 10759,
  'приключения': 10759, 'adventure': 10759, 'боевик и приключения': 10759,
  'мультфильм': 16, 'анимация': 16, 'animation': 16, 'аниме': 16, 'anime': 16,
  'комедия': 35, 'comedy': 35,
  'криминал': 80, 'crime': 80,
  'документальный': 99, 'документалка': 99, 'documentary': 99,
  'драма': 18, 'drama': 18,
  'семейный': 10751, 'семейное': 10751, 'family': 10751,
  'детектив': 9648, 'мистика': 9648, 'mystery': 9648, 'триллер': 9648, 'thriller': 9648,
  'фэнтези': 10765, 'fantasy': 10765, 'фантастика': 10765, 'научная фантастика': 10765, 'science fiction': 10765, 'sci-fi': 10765, 'нф и фэнтези': 10765,
  'военный': 10768, 'военное': 10768, 'war': 10768, 'политика': 10768, 'politics': 10768,
  'вестерн': 37, 'western': 37
};
const TMDB_GENRE_NAMES_V6 = {
  28:'Боевик',12:'Приключения',16:'Анимация',35:'Комедия',80:'Криминал',99:'Документальный',
  18:'Драма',10751:'Семейный',14:'Фэнтези',36:'История',27:'Ужасы',10402:'Музыка',
  9648:'Детектив',10749:'Мелодрама',878:'Фантастика',53:'Триллер',10752:'Военный',37:'Вестерн',
  10759:'Боевик и приключения',10765:'Фантастика и фэнтези',10768:'Война и политика'
};
const RAWG_GENRE_SLUGS_V6 = {
  'экшен':'action','боевик':'action','action':'action',
  'приключения':'adventure','приключенческая':'adventure','adventure':'adventure',
  'инди':'indie','indie':'indie','ролевые':'role-playing-games-rpg','rpg':'role-playing-games-rpg','ролевая':'role-playing-games-rpg',
  'стратегии':'strategy','стратегия':'strategy','strategy':'strategy',
  'шутер':'shooter','стрелялки':'shooter','shooter':'shooter',
  'казуальные':'casual','казуальная':'casual','casual':'casual',
  'симулятор':'simulation','симуляция':'simulation','симуляторы':'simulation','simulation':'simulation',
  'головоломки':'puzzle','головоломка':'puzzle','puzzle':'puzzle',
  'платформер':'platformer','platformer':'platformer',
  'гонки':'racing','racing':'racing',
  'спорт':'sports','спортивные':'sports','sports':'sports',
  'файтинг':'fighting','файтинги':'fighting','fighting':'fighting',
  'аркада':'arcade','аркадные':'arcade','arcade':'arcade'
};

function makeFeatureId(prefix) {
  return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
}

function recordWheelHistory(outcome, item, slotState, slot, wheelSnapshot) {
  if (!item || !me()) return;
  const p = me();
  if (!Array.isArray(p.wheelHistory)) p.wheelHistory = [];
  p.wheelHistory.unshift({
    id: makeFeatureId('wh'), ts: Date.now(), user: activeUser, slot,
    outcome, mode: slotState?.wheelMode || 'normal',
    condition: slotState?.activeCard?.name || '',
    item: { ...item }, wheelSize: (wheelSnapshot || []).length,
    wheelSnapshot: (wheelSnapshot || []).slice(0, 24)
  });
  p.wheelHistory = p.wheelHistory.slice(0, 100);
}

function renderCollectionSelectors() {
  const collections = Array.isArray(state.collections) ? state.collections : [];
  const buildOptions = () => collections.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
  ['wheelHistoryCollection', 'smartRecommendationCollection'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    const old = el.value;
    el.innerHTML = collections.length
      ? buildOptions()
      : '<option value="">Сначала создай коллекцию</option>';
    if (old && collections.some(c => c.id === old)) el.value = old;
    el.disabled = !collections.length;
  });
}

function renderWheelHistory() {
  const box = document.getElementById('wheelHistoryList');
  if (!box) return;
  renderCollectionSelectors();
  const owner = viewingFriendWheel ? friendPlayer() : me();
  const history = Array.isArray(owner?.wheelHistory) ? owner.wheelHistory : [];
  if (!history.length) {
    box.innerHTML = '<div class="feature-empty">Пока нет результатов. Первая завершённая прокрутка появится здесь автоматически.</div>';
    return;
  }
  const ownerName = viewingFriendWheel ? USERS[friendKey()].name : USERS[activeUser].name;
  box.innerHTML = history.slice(0, 10).map(h => {
    const isWinner = h.outcome === 'winner';
    const isShield = h.outcome === 'shield';
    const slotLabel = SLOT_META[h.slot]?.label || h.slot || 'Колесо';
    const item = h.item || {};
    const outcomeIcon = isWinner ? '🏆' : (isShield ? '🛡️' : '🚽');
    const outcomeLabel = isWinner ? 'Выпало' : (isShield ? 'Щит спас' : 'Выбыло');
    const outcomeClass = isWinner ? 'is-winner' : (isShield ? 'is-shield' : 'is-eliminated');
    const meta = [h.condition ? `Условие: ${h.condition}` : '', h.mode === 'elim' ? 'На выбывание' : 'Обычное', `${h.wheelSize || 0} сект.`].filter(Boolean).join(' · ');
    const quickLinks = [
      item.url ? `<a href="${esc(item.url)}" target="_blank" class="history-link-chip" title="Карточка TMDB / RAWG">🔗</a>` : '',
      item.type !== 'game' ? `<a href="https://www.kinopoisk.ru/index.php?kp_query=${encodeURIComponent(item.title || '')}" target="_blank" class="history-link-chip" title="Найти на Кинопоиске">КП</a>` : `<a href="https://howlongtobeat.com/?q=${encodeURIComponent(item.title || '')}" target="_blank" class="history-link-chip" title="HowLongToBeat">HLTB</a>`
    ].filter(Boolean).join('');
    return `<div class="wheel-history-row">
      <div class="history-outcome ${outcomeClass}">${outcomeIcon}</div>
      <div class="history-main">
        <div class="history-title">${typeIcon(item.type)} ${esc(item.title || 'Без названия')}${item.year ? ` <span class="muted" style="font-weight:500;">(${esc(item.year)})</span>` : ''}</div>
        <div class="history-meta">${esc(slotLabel)} · ${esc(ownerName)} · ${fmtDate(h.ts)}${meta ? ' · ' + esc(meta) : ''}</div>
      </div>
      <div class="history-actions">
        <span class="history-status ${outcomeClass}">${outcomeLabel}</span>
        ${quickLinks}
        <button class="small" type="button" onclick="openWheelHistoryItemInfo('${esc(h.id)}')" title="Подробная карточка">ℹ️</button>
        <button class="small history-save-btn" type="button" ${!state.collections?.length ? 'disabled title="Сначала создай коллекцию"' : ''} onclick="addWheelHistoryToCollection('${esc(h.id)}')" title="В коллекцию">＋</button>
      </div>
    </div>`;
  }).join('');
}

function openMediaInfoCard(it, badgeLabel = 'Карточка') {
  if (!it || !it.title) return;
  const gLink = `https://www.google.com/search?q=${encodeURIComponent(it.title + ' ' + (TYPE_META[it.type]?.label || ''))}`;
  document.getElementById('infoModalContent').innerHTML = `
    <h3><span>ℹ️ ${esc(badgeLabel)}</span><button class="small" onclick="closeModal('infoModal')">✕</button></h3>
    <div class="row" style="align-items:flex-start;flex-wrap:nowrap;">
      ${it.poster ? `<img src="${esc(it.poster)}" style="width:100px;border-radius:10px;flex-shrink:0;">` : `<div style="width:80px;height:110px;background:var(--bg2);border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:32px;flex-shrink:0;">${typeIcon(it.type)}</div>`}
      <div class="col" style="gap:6px;flex:1;min-width:0;">
        <div style="font-size:17px;font-weight:800;">${esc(it.title)}</div>
        <div class="muted">${typeIcon(it.type)} ${it.year || ''} ${it.extRating ? '• ★ ' + it.extRating : ''}</div>
        ${Array.isArray(it.genres) && it.genres.length ? `<div class="muted" style="font-size:11.5px;">${it.genres.slice(0, 4).map(esc).join(' · ')}</div>` : ''}
        <p style="font-size:13px;">${esc(it.desc || 'Описание не подгрузилось.')}</p>
        <div class="row">
          ${it.url ? `<a href="${esc(it.url)}" target="_blank" class="tag">🔗 Карточка</a>` : ''}
          ${kinopoiskLinkTag(it)}${hltbLinkTag(it)}
          <a href="${gLink}" target="_blank" class="tag">🔍 Google</a>
        </div>
      </div>
    </div>`;
  openModal('infoModal');
}

function openWheelHistoryItemInfo(historyId) {
  const allHistory = [
    ...(me()?.wheelHistory || []),
    ...(friendPlayer()?.wheelHistory || [])
  ];
  const record = allHistory.find(h => h.id === historyId);
  if (!record?.item) { toast('Нет данных по этой записи'); return; }
  openMediaInfoCard(record.item, 'Из истории колеса');
}

function addWheelHistoryToCollection(historyId) {
  const colId = document.getElementById('wheelHistoryCollection')?.value;
  if (!colId) { toast('Сначала создай коллекцию!'); return; }
  const allHistory = [
    ...(me()?.wheelHistory || []),
    ...(friendPlayer()?.wheelHistory || [])
  ];
  const record = allHistory.find(h => h.id === historyId);
  if (!record?.item) return;
  const added = addMediaToCollection(colId, record.item, 'история колеса');
  if (added) toast(`🗂️ «${record.item.title}» сохранено в коллекцию!`);
}

function createClubCollection() {
  const nameEl = document.getElementById('newCollectionName');
  const descEl = document.getElementById('newCollectionDescription');
  const name = (nameEl?.value || '').trim();
  if (!name) { toast('Придумай название коллекции'); nameEl?.focus(); return; }
  if (!Array.isArray(state.collections)) state.collections = [];
  if (state.collections.some(c => normTitle(c.name) === normTitle(name))) {
    toast('Коллекция с таким названием уже есть'); return;
  }
  state.collections.unshift({
    id: makeFeatureId('col'), name, description: (descEl?.value || '').trim(),
    createdAt: Date.now(), createdBy: activeUser, items: []
  });
  nameEl.value = '';
  if (descEl) descEl.value = '';
  savePaths({ collections: state.collections });
  renderCollections();
  toast(`🗂️ Коллекция «${name}» создана`);
}

function addMediaToCollection(collectionId, media, source = '') {
  const collection = (state.collections || []).find(c => c.id === collectionId);
  if (!collection || !media?.title) return false;
  if (!Array.isArray(collection.items)) collection.items = [];
  const key = normTitle(media.title);
  if (collection.items.some(x => normTitle(x.title) === key)) {
    toast('Этот тайтл уже есть в коллекции');
    return false;
  }
  const safeMedia = {
    id: makeFeatureId('ci'), sourceId: media.id || '',
    tmdbId: media.tmdbId || '', rawgId: media.rawgId || '',
    type: media.type || 'movie',
    title: String(media.title), year: media.year || '', poster: media.poster || '',
    desc: media.desc || '', genres: Array.isArray(media.genres) ? media.genres.slice(0, 12) : [],
    extRating: media.extRating || '', url: media.url || '',
    notes: source ? `Добавлено из: ${source}` : '', status: 'planned',
    addedBy: activeUser, addedAt: Date.now()
  };
  collection.items.unshift(safeMedia);
  savePaths({ collections: state.collections });
  renderCollections();
  return true;
}

const selectedCollectionAc = {};
const collectionAcTimers = {};

function onCollectionSearchInput(collectionId) {
  selectedCollectionAc[collectionId] = null;
  clearTimeout(collectionAcTimers[collectionId]);
  const inp = document.getElementById('collectionItemTitle_' + collectionId);
  const box = document.getElementById('collectionAc_' + collectionId);
  const typeEl = document.getElementById('collectionItemType_' + collectionId);
  if (!inp || !box) return;
  const val = inp.value.trim();
  if (val.length < 2) { box.classList.remove('open'); box.innerHTML = ''; return; }
  collectionAcTimers[collectionId] = setTimeout(async () => {
    const items = await searchMedia(val, typeEl?.value || 'movie');
    if (!items.length) { box.classList.remove('open'); box.innerHTML = ''; return; }
    box.innerHTML = items.map((it, idx) => `
      <div class="ac-item" data-idx="${idx}">
        ${it.poster ? `<img src="${esc(it.poster)}" alt="">` : `<div class="poster-sm">${typeIcon(it.type)}</div>`}
        <div style="min-width:0;flex:1;">
          <div style="font-weight:700;font-size:13px;">${esc(it.title)}</div>
          <div class="muted" style="font-size:11px;">${it._fromSteam ? `<span style="color:var(--leha);">Steam • ${fmtHours(it.steamMins)}</span>` : `${it.year || '—'} ${it.extRating ? '• ★ ' + it.extRating : ''}`}</div>
        </div>
      </div>`).join('');
    box.querySelectorAll('.ac-item').forEach(el => {
      el.onclick = () => {
        const picked = items[+el.dataset.idx];
        selectedCollectionAc[collectionId] = picked;
        inp.value = picked.title;
        box.classList.remove('open');
        addCollectionItem(collectionId);
      };
    });
    box.classList.add('open');
  }, 300);
}

async function addCollectionItem(collectionId) {
  const titleEl = document.getElementById('collectionItemTitle_' + collectionId);
  const typeEl = document.getElementById('collectionItemType_' + collectionId);
  const box = document.getElementById('collectionAc_' + collectionId);
  if (box) box.classList.remove('open');
  const title = (titleEl?.value || '').trim();
  if (!title) { toast('Введи название тайтла'); titleEl?.focus(); return; }
  const type = typeEl?.value || 'movie';
  let media = selectedCollectionAc[collectionId];
  selectedCollectionAc[collectionId] = null;
  if (!media || normTitle(media.title) !== normTitle(title)) {
    media = { id: makeFeatureId('manual'), title, type };
    if ((type === 'game' && state.apiKeys?.rawg) || (type !== 'game' && state.apiKeys?.tmdb)) {
      toast('🔍 Ищу постер и данные...');
      media = await enrichMediaDetails(media);
    }
  }
  const added = addMediaToCollection(collectionId, media, media.tmdbId || media.rawgId ? 'база' : 'вручную');
  if (added && titleEl) titleEl.value = '';
}

function openCollectionItemInfo(collectionId, itemId) {
  const col = (state.collections || []).find(c => c.id === collectionId);
  const item = col?.items?.find(x => x.id === itemId);
  if (!item) return;
  openMediaInfoCard(item, col.name);
}

async function enrichCollectionMetadata(collectionId) {
  const col = (state.collections || []).find(c => c.id === collectionId);
  if (!col || !Array.isArray(col.items) || !col.items.length) return;
  const targets = col.items.filter(it => !it.poster || !it.url || !it.desc);
  if (!targets.length) { toast('У всех элементов коллекции уже есть постеры и ссылки!'); return; }
  toast(`🔄 Подтягиваю данные для ${targets.length} тайтлов...`);
  let updated = 0;
  for (const it of targets) {
    try {
      const rich = await enrichMediaDetails(it);
      if (rich) {
        let changed = false;
        ['poster', 'url', 'desc', 'year', 'extRating', 'tmdbId', 'rawgId'].forEach(k => {
          if (!it[k] && rich[k]) { it[k] = rich[k]; changed = true; }
        });
        if ((!it.genres || !it.genres.length) && Array.isArray(rich.genres) && rich.genres.length) {
          it.genres = rich.genres.slice(0, 12);
          changed = true;
        }
        if (changed) updated++;
      }
    } catch (e) {}
  }
  if (updated > 0) {
    savePaths({ collections: state.collections });
    renderCollections();
    toast(`✅ Обновлено тайтлов в коллекции: ${updated}`);
  } else {
    toast('Новых данных не нашлось — проверь API-ключи TMDB/RAWG.');
  }
}

function loadCollectionToWheel(collectionId) {
  const col = (state.collections || []).find(c => c.id === collectionId);
  if (!col || !Array.isArray(col.items) || !col.items.length) {
    toast('В коллекции пока пусто!'); return;
  }
  const planned = col.items.filter(x => x.status !== 'done');
  const sourceItems = planned.length >= 2 ? planned : col.items;
  if (sourceItems.length < 2) {
    toast('Для колеса нужно минимум 2 элемента в коллекции!'); return;
  }
  const p = me();
  const counts = { movie: 0, game: 0, series_anime: 0 };
  sourceItems.forEach(it => {
    const sl = it.type === 'game' ? 'game' : ((it.type === 'series' || it.type === 'anime') ? 'series_anime' : 'movie');
    counts[sl]++;
  });
  const targetSlot = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  const ss = getSlotState(p, targetSlot);
  if (p.contracts?.[targetSlot]) {
    toast(`Слот «${SLOT_META[targetSlot].label}» занят активным контрактом!`); return;
  }
  if (ss.pendingWinner || (ss.hasSpun && ss.wheel.length >= 2)) {
    toast(`Колесо в слоте «${SLOT_META[targetSlot].label}» уже крутили в этом раунде!`); return;
  }
  if (!ss.activeCard) {
    ss.activeCard = { id: 'clean', cat: 'clean', name: `🗂️ Коллекция «${col.name}»`, desc: 'Собственный пул из клубной коллекции.', mult: 1.0, fp: {} };
  }
  p.wheelSlot = targetSlot;
  ss.wheel = sourceItems.slice(0, 24).map(x => ({
    id: x.sourceId || x.id,
    tmdbId: x.tmdbId || '',
    rawgId: x.rawgId || '',
    type: x.type || 'movie',
    title: x.title,
    year: x.year || '',
    poster: x.poster || '',
    desc: x.desc || '',
    genres: x.genres || [],
    extRating: x.extRating || '',
    url: x.url || '',
    weight: 1,
    addedBy: activeUser
  }));
  if (typeof applyChaosToWheel === 'function') applyChaosToWheel(ss);
  saveMySlot(targetSlot);
  renderWheelArea();
  const wheelBtn = document.querySelector('[data-tab="wheel"]');
  if (wheelBtn) switchTab('wheel', wheelBtn);
  toast(`🎡 Загружено ${ss.wheel.length} вариантов из «${col.name}» на колесо!`);
}

function removeCollectionItem(collectionId, itemId) {
  const collection = (state.collections || []).find(c => c.id === collectionId);
  if (!collection) return;
  collection.items = (collection.items || []).filter(x => x.id !== itemId);
  savePaths({ collections: state.collections });
  renderCollections();
}

function toggleCollectionItemDone(collectionId, itemId) {
  const collection = (state.collections || []).find(c => c.id === collectionId);
  const item = collection?.items?.find(x => x.id === itemId);
  if (!item) return;
  item.status = item.status === 'done' ? 'planned' : 'done';
  item.statusChangedAt = Date.now();
  savePaths({ collections: state.collections });
  renderCollections();
}

function deleteClubCollection(collectionId) {
  const collection = (state.collections || []).find(c => c.id === collectionId);
  if (!collection) return;
  if (!confirm(`Удалить коллекцию «${collection.name}» и все элементы внутри?`)) return;
  state.collections = state.collections.filter(c => c.id !== collectionId);
  savePaths({ collections: state.collections });
  renderCollections();
  toast('Коллекция удалена');
}

function renderCollections() {
  const box = document.getElementById('collectionsList');
  if (!box) return;
  renderCollectionSelectors();
  const collections = Array.isArray(state.collections) ? state.collections : [];
  const summary = document.getElementById('collectionsSummary');
  if (summary) {
    const totalItems = collections.reduce((n, c) => n + (c.items || []).length, 0);
    summary.textContent = `${collections.length} ${collections.length === 1 ? 'коллекция' : 'коллекций'} · ${totalItems} элементов в подборках`;
  }
  if (!collections.length) {
    box.innerHTML = '<div class="feature-empty collections-empty">Пока пусто. Создай первую подборку — например, «На вечер», «Игры на потом» или «Любимые тайтлы».</div>';
    return;
  }
  box.innerHTML = collections.map(c => {
    const items = Array.isArray(c.items) ? c.items : [];
    const doneCount = items.filter(x => x.status === 'done').length;
    const needsMetaCount = items.filter(x => !x.poster || !x.url).length;
    return `<article class="club-collection-card">
      <div class="collection-card-head">
        <div class="collection-heading-copy">
          <h3>🗂️ ${esc(c.name)}</h3>
          <p>${esc(c.description || 'Подборка клуба Kakaha')}</p>
          <span class="collection-meta">${items.length} элементов · ${doneCount} готово · создал ${esc(USERS[c.createdBy]?.name || 'участник')}</span>
        </div>
        <div class="row" style="gap:5px;flex-wrap:wrap;justify-content:flex-end;">
          ${items.length >= 2 ? `<button class="small primary" type="button" onclick="loadCollectionToWheel('${esc(c.id)}')" title="Загрузить коллекцию на колесо">🎡 На колесо</button>` : ''}
          ${needsMetaCount > 0 ? `<button class="small" type="button" onclick="enrichCollectionMetadata('${esc(c.id)}')" title="Докачать постеры и ссылки из TMDB/RAWG">🔄 Постеры (${needsMetaCount})</button>` : ''}
          <button class="small danger" type="button" onclick="deleteClubCollection('${esc(c.id)}')" title="Удалить коллекцию">🗑️</button>
        </div>
      </div>
      <div class="collection-add-row">
        <div class="ac-wrap collection-ac-wrap">
          <input id="collectionItemTitle_${esc(c.id)}" autocomplete="off" placeholder="Поиск в TMDB/RAWG или вручную…" maxlength="100" oninput="onCollectionSearchInput('${esc(c.id)}')" onkeydown="if(event.key==='Enter'){event.preventDefault();addCollectionItem('${esc(c.id)}')}">
          <div id="collectionAc_${esc(c.id)}" class="ac-list"></div>
        </div>
        <select id="collectionItemType_${esc(c.id)}" aria-label="Тип элемента" onchange="onCollectionSearchInput('${esc(c.id)}')">
          <option value="movie">🎬 Кино</option><option value="game">🎮 Игра</option><option value="series">📺 Сериал</option><option value="anime">⛩️ Аниме</option>
        </select>
        <button class="primary" type="button" onclick="addCollectionItem('${esc(c.id)}')">＋ Добавить</button>
      </div>
      <div class="collection-items-list">${items.length ? items.map(item => `
        <div class="collection-item ${item.status === 'done' ? 'is-done' : ''}">
          ${item.poster ? `<img src="${esc(item.poster)}" alt="" loading="lazy" onclick="openCollectionItemInfo('${esc(c.id)}','${esc(item.id)}')" style="cursor:pointer;">` : `<div class="collection-item-poster" onclick="openCollectionItemInfo('${esc(c.id)}','${esc(item.id)}')" style="cursor:pointer;">${typeIcon(item.type)}</div>`}
          <div class="collection-item-copy">
            <b>${esc(item.title)}</b>
            <span>${typeIcon(item.type)} ${esc(TYPE_META[item.type]?.label || 'Тайтл')}${item.year ? ' · ' + esc(item.year) : ''}${item.extRating ? ' · ★ ' + esc(item.extRating) : ''}</span>
            <div class="collection-item-links">
              ${item.url ? `<a href="${esc(item.url)}" target="_blank" class="history-link-chip" title="Карточка TMDB / RAWG">🔗</a>` : ''}
              ${item.type !== 'game'
                ? `<a href="https://www.kinopoisk.ru/index.php?kp_query=${encodeURIComponent(item.title)}" target="_blank" class="history-link-chip">КП</a>`
                : `<a href="https://howlongtobeat.com/?q=${encodeURIComponent(item.title)}" target="_blank" class="history-link-chip">HLTB</a>`}
              ${item.notes ? `<small style="margin-left:4px;">${esc(item.notes)}</small>` : ''}
            </div>
          </div>
          <button class="small collection-done-btn" type="button" onclick="openCollectionItemInfo('${esc(c.id)}','${esc(item.id)}')" title="Подробнее">ℹ️</button>
          <button class="small collection-done-btn" type="button" onclick="toggleCollectionItemDone('${esc(c.id)}','${esc(item.id)}')">${item.status === 'done' ? '↶' : '✓'}</button>
          <button class="small danger collection-remove-btn" type="button" onclick="removeCollectionItem('${esc(c.id)}','${esc(item.id)}')" title="Убрать из коллекции">✕</button>
        </div>`).join('') : '<div class="collection-no-items">Добавьте сюда то, что хотите посмотреть или пройти — поиск подхватит постер и рейтинг из TMDB/RAWG.</div>'}</div>
    </article>`;
  }).join('');
}

function buildTasteProfile(userKey = activeUser) {
  const genreScores = {};
  const genreCounts = {};
  const typeScores = {};
  let ratedCount = 0;
  (state.diary || []).forEach(entry => {
    const record = entry.users?.[userKey];
    if (!record) return;
    const rating = Number(record.rating) || 0;
    let weight = 0;
    if (record.status === 'dropped') weight = -1.2;
    else if (rating > 0) { weight = (rating - 5) / 2; ratedCount++; }
    else if (record.status === 'done') weight = 0.65;
    else if (record.status === 'playing') weight = 0.12;
    if (!weight) return;
    const genres = Array.isArray(entry.genres) ? entry.genres : [];
    genres.forEach(rawGenre => {
      const genre = String(rawGenre || '').trim();
      if (!genre) return;
      const key = genre.toLowerCase();
      genreScores[key] = (genreScores[key] || 0) + weight;
      genreCounts[key] = (genreCounts[key] || 0) + 1;
    });
    typeScores[entry.type] = (typeScores[entry.type] || 0) + weight;
  });
  const topGenres = Object.keys(genreScores)
    .map(key => ({ name: key, score: genreScores[key] / Math.max(1, genreCounts[key]), count: genreCounts[key] }))
    .filter(x => x.score > 0.05)
    .sort((a, b) => (b.score * Math.log2(b.count + 1)) - (a.score * Math.log2(a.count + 1)))
    .slice(0, 5);
  return { topGenres, genreScores, ratedCount, typeScores, diaryCount: (state.diary || []).filter(d => d.users?.[userKey]).length };
}

function getKnownRecommendationKeys() {
  const titles = [];
  (state.diary || []).forEach(x => { if (x.title) titles.push(x.title); if (x.origTitle) titles.push(x.origTitle); });
  (state.kpArchive?.[activeUser] || []).forEach(x => { if (x.ru) titles.push(x.ru); if (x.en) titles.push(x.en); });
  (state.backlog || []).forEach(x => { if (x.title) titles.push(x.title); if (x.origTitle) titles.push(x.origTitle); });
  (state.globalTrash || []).forEach(x => titles.push(x.title));
  (me()?.banList || []).forEach(x => titles.push(x.title));
  Object.values(me()?.slotStates || {}).forEach(slot => (slot.wheel || []).forEach(x => titles.push(x.title)));
  (state.collections || []).forEach(c => (c.items || []).forEach(x => titles.push(x.title)));
  return new Set(titles.map(normTitle).filter(Boolean));
}

async function fetchSmartTmdbItems(kind, taste) {
  if (!state.apiKeys?.tmdb || typeof tmdbFetchJson !== 'function') return [];
  const isMovie = kind === 'movie';
  const type = kind === 'anime' ? 'anime' : kind;
  const genreMap = isMovie ? TMDB_GENRE_IDS_V6 : TMDB_TV_GENRE_IDS_V6;

  const genreIds = [];
  (taste.topGenres || []).forEach(g => {
    const id = genreMap[g.name];
    if (id && id !== 16 && !genreIds.includes(id)) genreIds.push(id);
  });

  const endpoint = isMovie ? '/discover/movie' : '/discover/tv';
  const minVotes = isMovie ? 400 : (kind === 'anime' ? 120 : 180);
  const sortBy = Math.random() < 0.55 ? 'popularity.desc' : 'vote_average.desc';

  const buildBaseQuery = useTasteGenres => {
    const params = [
      `api_key=${encodeURIComponent(state.apiKeys.tmdb)}`,
      'language=ru-RU',
      `sort_by=${sortBy}`,
      `vote_count.gte=${minVotes}`,
      'vote_average.gte=6.8'
    ];
    if (kind === 'anime') {
      params.push('with_genres=16');
      params.push('with_original_language=ja');
    } else if (useTasteGenres && genreIds.length) {
      // Pipe '|' means OR in TMDB discover (comma ',' was AND and returned 0 results!)
      params.push(`with_genres=${encodeURIComponent(genreIds.slice(0, 3).join('|'))}`);
    }
    if (!isMovie) {
      const exG = kind === 'series' ? [...TV_JUNK_GENRES, 16] : [...TV_JUNK_GENRES];
      params.push(`without_genres=${exG.join(',')}`);
    }
    if (kind !== 'anime' && DEFAULT_EXCL_COUNTRIES.length) {
      params.push(`without_origin_country=${DEFAULT_EXCL_COUNTRIES.join(',')}`);
    }
    return `${endpoint}?${params.join('&')}`;
  };

  let baseQ = buildBaseQuery(true);
  let d1 = await tmdbFetchJson(baseQ + '&page=1');
  if (!d1 || !(d1.results || []).length) {
    baseQ = buildBaseQuery(false);
    d1 = await tmdbFetchJson(baseQ + '&page=1');
  }
  if (!d1 || !(d1.results || []).length) return [];

  const maxP = Math.min(d1.total_pages || 1, 18);
  const pages = new Set();
  const picks = Math.min(2, maxP);
  while (pages.size < picks) {
    pages.add(1 + Math.floor(Math.random() * maxP));
  }

  let rawResults = [];
  for (const pNum of pages) {
    const dPage = pNum === 1 ? d1 : await tmdbFetchJson(`${baseQ}&page=${pNum}`);
    if (dPage?.results?.length) rawResults.push(...dPage.results);
  }
  if (!rawResults.length) rawResults = d1.results || [];

  const withRu = rawResults.filter(m => typeof hasRussianOverview === 'function' ? hasRussianOverview(m.overview) : true);
  const finalRaw = withRu.length >= 4 ? withRu : rawResults;

  return finalRaw.map(m => {
    const ids = m.genre_ids || [];
    return {
      id: isMovie ? `tmdb_${m.id}` : `tmdb_tv_${m.id}`,
      tmdbId: m.id, type,
      title: m.title || m.name || m.original_title || m.original_name || 'Без названия',
      origTitle: m.original_title || m.original_name || '',
      year: (m.release_date || m.first_air_date || '').slice(0, 4),
      poster: m.poster_path ? `https://image.tmdb.org/t/p/w342${m.poster_path}` : '',
      desc: m.overview || '', extRating: m.vote_average ? +m.vote_average.toFixed(1) : '',
      genres: ids.map(id => TMDB_GENRE_NAMES_V6[id]).filter(Boolean), genreIds: ids,
      url: isMovie ? `https://www.themoviedb.org/movie/${m.id}` : `https://www.themoviedb.org/tv/${m.id}`
    };
  });
}

async function fetchSmartRawgItems(taste) {
  if (!state.apiKeys?.rawg) return [];
  const slugs = [];
  (taste.topGenres || []).forEach(g => {
    const slug = RAWG_GENRE_SLUGS_V6[g.name];
    if (slug && !slugs.includes(slug)) slugs.push(slug);
  });
  const randPage = String(1 + Math.floor(Math.random() * 5));
  const params = new URLSearchParams({ key: state.apiKeys.rawg, ordering: '-rating', page_size: '30', page: randPage, metacritic: '68,100' });
  if (slugs.length) params.set('genres', slugs.slice(0, 2).join(','));
  let response = await fetch(`https://api.rawg.io/api/games?${params.toString()}`);
  let data = response.ok ? await response.json() : null;
  if (!data?.results?.length) {
    params.set('page', '1');
    params.delete('genres');
    response = await fetch(`https://api.rawg.io/api/games?${params.toString()}`);
    if (!response.ok) throw new Error(`RAWG ${response.status}`);
    data = await response.json();
  }
  return (data?.results || []).map(g => ({
    id: `rawg_${g.id}`, rawgId: g.id, type: 'game', title: g.name,
    year: (g.released || '').slice(0, 4), poster: g.background_image || '',
    desc: '', extRating: g.metacritic || (g.rating ? +(g.rating * 2).toFixed(1) : ''),
    genres: (g.genres || []).map(x => x.name), tags: (g.tags || []).slice(0, 8).map(x => x.slug),
    url: `https://rawg.io/games/${g.slug}`
  }));
}

function scoreSmartCandidate(item, taste) {
  const candidateGenres = (item.genres || []).map(x => String(x).toLowerCase());
  (item.genreIds || []).forEach(id => { if (TMDB_GENRE_NAMES_V6[id]) candidateGenres.push(TMDB_GENRE_NAMES_V6[id].toLowerCase()); });
  const matches = (taste.topGenres || []).filter(g => candidateGenres.some(c => c === g.name || c.includes(g.name) || g.name.includes(c)));
  const rawRating = Number(item.extRating) || 0;
  const rating10 = rawRating > 10 ? rawRating / 10 : rawRating <= 5 && item.type === 'game' ? rawRating * 2 : rawRating;
  const genreBonus = matches.reduce((sum, g) => sum + 1.4 + Math.max(0, g.score), 0);
  const typeBonus = (taste.typeScores[item.type] || 0) > 0 ? 0.5 : 0;
  const jitter = Math.random() * 1.1;
  return { score: rating10 + genreBonus + typeBonus + jitter, matches: matches.map(x => x.name), rating10 };
}

async function generateSmartRecommendations() {
  const button = document.getElementById('btnGenerateRecommendations');
  const box = document.getElementById('smartRecommendationResults');
  const summary = document.getElementById('smartTasteSummary');
  if (!button || !box) return;
  const selected = document.getElementById('smartRecommendationType')?.value || 'all';
  const taste = buildTasteProfile(activeUser);
  button.disabled = true;
  button.textContent = '⏳ Подбираю…';
  box.innerHTML = '<div class="feature-empty">Собираю предпочтения из Дневника и ищу то, чего вы ещё не смотрели…</div>';
  try {
    if (summary) summary.innerHTML = taste.topGenres.length
      ? `<span class="taste-label">Учитываю любимые жанры:</span> ${taste.topGenres.map(g => `<span class="tag">${esc(g.name)}</span>`).join('')}`
      : `<span class="muted">Пока мало оценок с жанрами — начну с высокорейтинговых вариантов. Чем больше оценок в Дневнике, тем точнее подбор.</span>`;

    const tasks = [];
    if (selected === 'all' || selected === 'movie') tasks.push(fetchSmartTmdbItems('movie', taste));
    if (selected === 'all' || selected === 'series') tasks.push(fetchSmartTmdbItems('series', taste));
    if (selected === 'all' || selected === 'anime') tasks.push(fetchSmartTmdbItems('anime', taste));
    if (selected === 'all' || selected === 'game') tasks.push(fetchSmartRawgItems(taste));
    const settled = await Promise.allSettled(tasks);
    let candidates = settled.filter(x => x.status === 'fulfilled').flatMap(x => x.value || []);
    const failedCount = settled.filter(x => x.status === 'rejected').length;

    // When API keys are not configured, use the local catalog and the connected Steam library as a limited fallback.
    if (!candidates.length) {
      candidates = LOCAL_DB.filter(x => selected === 'all' || x.type === selected).map(x => ({ ...x }));
      if ((selected === 'all' || selected === 'game') && Array.isArray(state.steam?.[activeUser])) {
        state.steam[activeUser].forEach(g => {
          try { candidates.push(steamGameToMedia(g)); } catch (e) {}
        });
      }
    }

    const known = getKnownRecommendationKeys();
    const unique = new Map();
    const addCandidates = list => list.forEach(item => {
      const key = normTitle(item.title);
      const origKey = normTitle(item.origTitle);
      if (!key || known.has(key) || (origKey && known.has(origKey)) || unique.has(key)) return;
      if (selected !== 'all' && item.type !== selected) return;
      if (item.type === 'game' && typeof item.id === 'undefined') item.id = makeFeatureId('game');
      const scored = scoreSmartCandidate(item, taste);
      unique.set(key, { ...item, _smartScore: scored.score, _smartMatches: scored.matches, _smartRating: scored.rating10 });
    });
    addCandidates(candidates);

    // Supplement sparse API results with the local catalog and connected Steam library.
    // This keeps recommendations useful when the APIs return only titles already known to the club.
    if (unique.size < 6) {
      const fallback = LOCAL_DB.filter(x => selected === 'all' || x.type === selected).map(x => ({ ...x }));
      if ((selected === 'all' || selected === 'game') && Array.isArray(state.steam?.[activeUser])) {
        state.steam[activeUser].forEach(g => {
          try { fallback.push(steamGameToMedia(g)); } catch (e) {}
        });
      }
      addCandidates(fallback);
    }
    smartRecItems = [...unique.values()].sort((a, b) => b._smartScore - a._smartScore).slice(0, 12);
    renderSmartRecommendations(failedCount);
    if (!smartRecItems.length) {
      const noKey = !state.apiKeys?.tmdb && !state.apiKeys?.rawg;
      box.innerHTML = `<div class="feature-empty">${noKey ? 'В каталоге пока не нашлось новых вариантов. Подключи TMDB и RAWG в Настройках, чтобы рекомендации искали по большим каталогам.' : 'Не нашёл новых вариантов по этим фильтрам. Попробуй другой тип или добавь больше оценок в Дневник.'}</div>`;
    }
  } catch (error) {
    console.error('Smart recommendations error:', error);
    box.innerHTML = '<div class="feature-empty">Не получилось загрузить рекомендации. Проверь подключение к интернету и API-ключи в Настройках.</div>';
  } finally {
    button.disabled = false;
    button.textContent = '✨ Подобрать ещё';
  }
}

function renderSmartRecommendations(failedCount = 0) {
  const box = document.getElementById('smartRecommendationResults');
  if (!box) return;
  renderCollectionSelectors();
  if (!smartRecItems.length) { box.innerHTML = '<div class="feature-empty">Пока нет рекомендаций.</div>'; return; }
  box.innerHTML = smartRecItems.map((item, index) => {
    const matches = item._smartMatches?.length ? `Похоже на ваши жанры: ${item._smartMatches.slice(0, 2).join(', ')}` : 'Высокая оценка и хороший общий рейтинг';
    const rating = item._smartRating ? `★ ${item._smartRating.toFixed(1)}/10` : 'Без рейтинга';
    return `<article class="smart-rec-item">
      ${item.poster ? `<img class="smart-rec-poster" src="${esc(item.poster)}" alt="" loading="lazy">` : `<div class="smart-rec-poster smart-rec-no-poster">${typeIcon(item.type)}</div>`}
      <div class="smart-rec-copy">
        <div class="smart-rec-type">${typeIcon(item.type)} ${esc(TYPE_META[item.type]?.label || 'Тайтл')} ${item.year ? '· ' + esc(item.year) : ''}</div>
        <b>${esc(item.title)}</b>
        <span class="smart-rec-rating">${esc(rating)}</span>
        <p>${esc(matches)}</p>
        ${item.desc ? `<small>${esc(item.desc.slice(0, 150))}${item.desc.length > 150 ? '…' : ''}</small>` : ''}
        <div class="smart-rec-actions">
          <button class="small primary" type="button" onclick="saveSmartRecommendationToBacklog(${index})">＋ В бэклог</button>
          <button class="small" type="button" ${!state.collections?.length ? 'disabled title="Сначала создай коллекцию"' : ''} onclick="saveSmartRecommendationToCollection(${index})">🗂️ В коллекцию</button>
          ${kinopoiskLinkTag(item)}${hltbLinkTag(item)}
          ${item.url ? `<a class="small smart-rec-link" href="${esc(item.url)}" target="_blank" rel="noopener">Подробнее ↗</a>` : ''}
        </div>
      </div>
    </article>`;
  }).join('') + (failedCount ? '<div class="muted smart-rec-footnote">Часть каталогов не ответила; показаны результаты доступных источников.</div>' : '');
}

function saveSmartRecommendationToBacklog(index) {
  const item = smartRecItems[index];
  if (!item) return;
  const key = normTitle(item.title);
  if ((state.backlog || []).some(x => normTitle(x.title) === key)) { toast('Уже находится в бэклоге'); return; }
  const copy = { ...item };
  delete copy._smartScore; delete copy._smartMatches; delete copy._smartRating;
  state.backlog.unshift({ ...copy, owner: activeUser, recommendedBy: null, recommendNote: 'Умная рекомендация Kakaha', addedAt: Date.now() });
  savePaths({ backlog: state.backlog });
  renderBacklog();
  toast(`📨 «${item.title}» добавлен в бэклог`);
}

function saveSmartRecommendationToCollection(index) {
  const item = smartRecItems[index];
  const collectionId = document.getElementById('smartRecommendationCollection')?.value;
  if (!item || !collectionId) { toast('Сначала создай коллекцию'); return; }
  if (addMediaToCollection(collectionId, item, 'умные рекомендации')) toast(`🗂️ «${item.title}» сохранено в коллекцию`);
}
