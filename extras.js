/* ===================== KAKAHA V8.1: PROFILE COSMETICS, BALANCED DAILY EVENTS, SECRET ACHIEVEMENTS & BACKUPS ===================== */

const KAKAHA_COSMETICS = [
  // Avatars
  { id: 'avatar_steam', type: 'avatar', name: 'Steam-аватар', preview: '🖼️', price: 0, description: 'Текущая аватарка Steam, если она подключена.' },
  { id: 'avatar_poop', type: 'avatar', name: 'Классическая какаха', preview: '💩', price: 0, description: 'Фирменный символ клуба.' },
  { id: 'avatar_crown', type: 'avatar', name: 'Королевская особа', preview: '👑', price: 75 },
  { id: 'avatar_tissue', type: 'avatar', name: 'Легенда туалета', preview: '🧻', price: 75 },
  { id: 'avatar_frog', type: 'avatar', name: 'Болотный житель', preview: '🐸', price: 90 },
  { id: 'avatar_raccoon', type: 'avatar', name: 'Ночной мусорщик', preview: '🦝', price: 90 },
  { id: 'avatar_mushroom', type: 'avatar', name: 'Грибной мудрец', preview: '🍄', price: 110 },
  { id: 'avatar_alien', type: 'avatar', name: 'Пришелец', preview: '👽', price: 110 },
  { id: 'avatar_skull', type: 'avatar', name: 'Черепушка', preview: '💀', price: 130 },
  // Frames
  { id: 'frame_cocoa', type: 'frame', name: 'Какао', preview: '🟤', color: '#bd8b62', price: 0, description: 'Тёплая фирменная рамка.' },
  { id: 'frame_caramel', type: 'frame', name: 'Карамель', preview: '🟠', color: '#d49a62', price: 70 },
  { id: 'frame_sage', type: 'frame', name: 'Шалфей', preview: '🟢', color: '#91a883', price: 90 },
  { id: 'frame_lavender', type: 'frame', name: 'Лаванда', preview: '🟣', color: '#aa98ce', price: 90 },
  { id: 'frame_ice', type: 'frame', name: 'Лёд', preview: '🔹', color: '#8eb8ca', price: 100 },
  { id: 'frame_gold', type: 'frame', name: 'Старое золото', preview: '✨', color: '#d2b36f', price: 140 },
  { id: 'frame_rainbow', type: 'frame', name: 'Радуга', preview: '🌈', color: '#bd91bd', price: 190 },
  // Titles
  { id: 'title_none', type: 'title', name: 'Без титула', preview: '—', label: '', price: 0 },
  { id: 'title_wheel', type: 'title', name: 'Повелитель колеса', preview: '🎡', label: 'Повелитель колеса', price: 90 },
  { id: 'title_curator', type: 'title', name: 'Главный куратор', preview: '🗂️', label: 'Главный куратор', price: 90 },
  { id: 'title_critic', type: 'title', name: 'Критик без тормозов', preview: '🍿', label: 'Критик без тормозов', price: 110 },
  { id: 'title_legend', type: 'title', name: 'Легенда клуба', preview: '🏆', label: 'Легенда клуба', price: 160 },
  { id: 'title_chaos', type: 'title', name: 'Агент хаоса', preview: '🌀', label: 'Агент хаоса', price: 140 },
  // Profile banners
  { id: 'banner_cocoa', type: 'banner', name: 'Какао', preview: '☕', background: 'linear-gradient(125deg, #2a1e18 0%, #201812 58%, #3b291e 100%)', price: 0 },
  { id: 'banner_ember', type: 'banner', name: 'Угли', preview: '🔥', background: 'linear-gradient(125deg, #271714 0%, #382019 55%, #4b2d1d 100%)', price: 100 },
  { id: 'banner_forest', type: 'banner', name: 'Тихий лес', preview: '🌲', background: 'linear-gradient(125deg, #17231d 0%, #1c2d24 55%, #2d3a2e 100%)', price: 110 },
  { id: 'banner_twilight', type: 'banner', name: 'Сумерки', preview: '🌌', background: 'linear-gradient(125deg, #211b2a 0%, #292337 55%, #3a3044 100%)', price: 120 },
  { id: 'banner_ocean', type: 'banner', name: 'Глубина', preview: '🌊', background: 'linear-gradient(125deg, #17232b 0%, #1d2d38 55%, #2d3d48 100%)', price: 120 }
];

/* Balanced Daily Events — fixed modest rewards, ZERO global economy distortion! */
const KAKAHA_DAILY_EVENTS = [
  // POSITIVE (лёгкие приятные задания дня)
  { id: 'bro_respect', category: 'positive', action: 'diary_react', target: 1, icon: '🤝', title: 'День респекта', description: 'Поставь лайк или напиши комментарий на любую запись друга в Дневнике.', effectText: 'Основная экономика не меняется — просто приятный бонус за активность.', rewardCoins: 25, rewardXp: 15 },
  { id: 'generous_drop', category: 'positive', action: 'friend_drop', target: 1, icon: '📨', title: 'Щедрый подгон', description: 'Сделай вброс любого фильма, сериала, аниме или игры другу.', effectText: 'Подкинь корешу годноту и забери ежедневную награду.', rewardCoins: 25, rewardXp: 15 },
  { id: 'lucky_spin', category: 'positive', action: 'spin', target: 1, icon: '🎡', title: 'Счастливый оборот', description: 'Сделай хотя бы одну прокрутку своего колеса.', effectText: 'Колесо крутится — монетки капают.', rewardCoins: 25, rewardXp: 20 },
  { id: 'cozy_finish', category: 'positive', action: 'diary_done', target: 1, icon: '✅', title: 'Зачётный вечер', description: 'Закрой любой тайтл в Дневнике (контракт с колеса или вне ивента).', effectText: 'Награды за сам контракт идут полностью, а сверху — дневной бонус.', rewardCoins: 30, rewardXp: 20 },
  { id: 'critic_spark', category: 'positive', action: 'diary_review', target: 1, icon: '✍️', title: 'Муза критика', description: 'Напиши или обнови отзыв в Дневнике (от 30 символов).', effectText: 'Отличный повод зафиксировать свежие впечатления.', rewardCoins: 25, rewardXp: 15 },
  { id: 'club_curator', category: 'positive', action: 'collection_add', target: 1, icon: '🗂️', title: 'Порядок на полке', description: 'Добавь новый тайтл в любую общую коллекцию клуба.', effectText: 'Пополни копилку идей на будущее.', rewardCoins: 20, rewardXp: 15 },

  // CHALLENGES (повышенная сложность, без штрафов и списаний — награда чуть выше)
  { id: 'double_spin', category: 'negative', action: 'spin', target: 2, icon: '🎯', title: 'Двойной заход', description: 'Сделай 2 прокрутки колеса (в режиме «На выбывание» или в разных слотах).', effectText: 'Испытание дня: без штрафов, просто чуть больше азарта.', rewardCoins: 30, rewardXp: 20 },
  { id: 'long_review_day', category: 'negative', action: 'diary_long_review', target: 1, icon: '📝', title: 'Стена текста', description: 'Напиши развёрнутый отзыв в Дневнике (от 80 символов).', effectText: 'Испытание критика: разложи тайтл по полочкам.', rewardCoins: 35, rewardXp: 25 },
  { id: 'club_insider', category: 'negative', action: 'bet_place', target: 1, icon: '🎰', title: 'Инсайдер клуба', description: 'Сделай ставку на оценку друга в Магазине.', effectText: 'Испытание интуиции: проверь, насколько хорошо знаешь вкус кореша.', rewardCoins: 35, rewardXp: 20 },
  { id: 'double_shelf', category: 'negative', action: 'collection_add', target: 2, icon: '📦', title: 'Ревизия коллекций', description: 'Добавь 2 новых тайтла в общие коллекции клуба.', effectText: 'Испытание куратора: собери пару идей на ближайшие вечера.', rewardCoins: 30, rewardXp: 20 },
  { id: 'double_react', category: 'negative', action: 'diary_react', target: 2, icon: '🔥', title: 'Активный комментатор', description: 'Оставь реакции или комментарии к двум записям друга в Дневнике.', effectText: 'Испытание социалки: похвали или разнеси оценки друга.', rewardCoins: 30, rewardXp: 20 },
  { id: 'double_finish', category: 'negative', action: 'diary_done', target: 2, icon: '🏆', title: 'Ударная смена', description: 'Закрой два любых тайтла в Дневнике за сегодня.', effectText: 'Испытание марафонца: идеальный день для коротких фильмов или серий.', rewardCoins: 40, rewardXp: 30 },

  // NEUTRAL (спокойные повседневные задания)
  { id: 'radar_check', category: 'neutral', action: 'recommendations', target: 1, icon: '🧠', title: 'Проверка радара', description: 'Запусти «Умные рекомендации» и посмотри, что подберёт алгоритм.', effectText: 'Спокойное задание без модификаторов.', rewardCoins: 15, rewardXp: 10 },
  { id: 'archive_day', category: 'neutral', action: 'diary_done', target: 1, icon: '📚', title: 'День летописца', description: 'Закрой любой тайтл в Дневнике.', effectText: 'Обычный день клуба — все награды работают штатно.', rewardCoins: 25, rewardXp: 15 },
  { id: 'wheel_routine', category: 'neutral', action: 'spin', target: 1, icon: '🎲', title: 'Штатная крутка', description: 'Сделай одну прокрутку своего колеса.', effectText: 'Никаких сюрпризов — просто крути и забирай бонус.', rewardCoins: 20, rewardXp: 15 },
  { id: 'drop_idea', category: 'neutral', action: 'friend_drop', target: 1, icon: '💡', title: 'Идея для кореша', description: 'Отправь другу один вброс.', effectText: 'Поделись чем-нибудь интересным из своего списка.', rewardCoins: 20, rewardXp: 15 },
  { id: 'note_keeper', category: 'neutral', action: 'diary_review', target: 1, icon: '💬', title: 'Заметка на полях', description: 'Оставь короткий отзыв в Дневнике (от 30 символов).', effectText: 'Пара предложений — и задание закрыто.', rewardCoins: 20, rewardXp: 15 },
  { id: 'calm_curator', category: 'neutral', action: 'collection_add', target: 1, icon: '☕', title: 'Тихий куратор', description: 'Добавь один тайтл в любую коллекцию клуба.', effectText: 'Спокойный день в архивах клуба.', rewardCoins: 15, rewardXp: 15 }
];

/* 12 Varied Secret Achievements (Daily Events + Social + Club Easter Eggs) */
const KAKAHA_SECRET_ACHIEVEMENTS = [
  { id: 'secret_daily_first', secret: true, icon: '🎲', name: 'Первый бросок судьбы', desc: 'Впервые забрать награду за событие дня.', reward: 35, target: 1, calc: c => Number(c.dailyEventStats?.claimedCount) || 0 },
  { id: 'secret_daily_streak', secret: true, icon: '🔥', name: 'Три дня без пропуска', desc: 'Выполнить события дня 3 дня подряд.', reward: 60, target: 3, calc: c => Number(c.dailyEventStats?.streak) || 0 },
  { id: 'secret_daily_ten', secret: true, icon: '🏛️', name: 'Архивариус клуба', desc: 'Выполнить 10 ежедневных событий.', reward: 90, target: 10, calc: c => Number(c.dailyEventStats?.claimedCount) || 0 },
  { id: 'secret_daily_spectrum', secret: true, icon: '🌈', name: 'На все руки', desc: 'Выполнить хотя бы одно положительное событие и одно испытание дня.', reward: 60, target: 1, calc: c => (Number(c.dailyEventStats?.positiveClaims) > 0 && Number(c.dailyEventStats?.negativeClaims) > 0) ? 1 : 0 },
  { id: 'secret_daily_night', secret: true, icon: '🦉', name: 'Ночной дежурный', desc: 'Забрать награду за событие дня между 23:00 и 05:00.', reward: 45, target: 1, calc: c => Number(c.dailyEventStats?.lateClaims) || 0 },
  { id: 'secret_bro_respect', secret: true, icon: '🤝', name: 'Братский респект', desc: 'Поставить лайк и написать комментарий на запись друга в Дневнике.', reward: 35, target: 1, calc: c => Number(c.secretStats?.broRespectCount) || 0 },
  { id: 'secret_hater', secret: true, icon: '👎', name: 'Хейтер по расписанию', desc: 'Поставить дизлайк на запись друга в Дневнике.', reward: 30, target: 1, calc: c => Number(c.secretStats?.dislikeGivenCount) || 0 },
  { id: 'secret_fashionista', secret: true, icon: '🎨', name: 'Модник клуба', desc: 'Купить любой предмет оформления профиля за монеты.', reward: 40, target: 1, calc: c => Number(c.secretStats?.boughtCosmeticsCount) || 0 },
  { id: 'secret_curator', secret: true, icon: '🗂️', name: 'Хранитель списков', desc: 'Добавить 10 тайтлов в общие коллекции клуба.', reward: 45, target: 10, calc: c => Number(c.secretStats?.collectionItemsAdded) || 0 },
  { id: 'secret_midnight_spin', secret: true, icon: '🌙', name: 'Полночная рулетка', desc: 'Крутануть колесо глубокой ночью (с 00:00 до 05:00).', reward: 40, target: 1, calc: c => Number(c.secretStats?.midnightSpins) || 0 },
  { id: 'secret_poop_egg', secret: true, icon: '💩', name: 'Тайный стук в толчок', desc: 'Нажать на логотип 💩 в углу 5 раз.', reward: 25, target: 5, calc: c => Number(c.secretStats?.poopClicks) || 0 },
  { id: 'secret_double_ten', secret: true, icon: '💎', name: 'Идеальное совпадение', desc: 'Поставить с другом обоим 10/10 одному и тому же тайтлу.', reward: 50, target: 1, calc: c => Number(c.secretStats?.doubleTens) || 0 }
];

const KAKAHA_BACKUP_DB = 'kakaha_local_backups_v1';
let kakahaBackupDbPromise = null;

function ensureProfileCosmetics(player) {
  if (!player) return;
  if (!player.profile || typeof player.profile !== 'object') player.profile = {};
  const c = player.profile.cosmetics && typeof player.profile.cosmetics === 'object' ? player.profile.cosmetics : {};
  player.profile.cosmetics = {
    avatar: c.avatar || 'avatar_steam',
    frame: c.frame || 'frame_cocoa',
    title: c.title || 'title_none',
    banner: c.banner || 'banner_cocoa',
    owned: Array.from(new Set(['avatar_steam', 'avatar_poop', 'frame_cocoa', 'title_none', 'banner_cocoa', ...(Array.isArray(c.owned) ? c.owned : [])]))
  };
}

function getCosmetic(id) {
  return KAKAHA_COSMETICS.find(x => x.id === id) || null;
}

function getDailyDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function getPreviousDailyDateKey(dateKey) {
  const [y, m, d] = String(dateKey).split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, (d || 1), 12, 0, 0);
  date.setDate(date.getDate() - 1);
  return getDailyDateKey(date);
}

function dailyEventSeed(dateKey) {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) hash = Math.imul(hash ^ dateKey.charCodeAt(i), 16777619);
  return hash >>> 0;
}

function getDailyEventForDate(dateKey = getDailyDateKey()) {
  const index = dailyEventSeed(dateKey) % KAKAHA_DAILY_EVENTS.length;
  return KAKAHA_DAILY_EVENTS[index];
}

function ensureDailyEventArchive(event, date = getDailyDateKey()) {
  if (!state.dailyEventHistory || typeof state.dailyEventHistory !== 'object' || Array.isArray(state.dailyEventHistory)) state.dailyEventHistory = {};
  let record = state.dailyEventHistory[date];
  if (!record || record.eventId !== event.id) {
    record = {
      date, eventId: event.id, category: event.category, icon: event.icon, title: event.title,
      description: event.description, effectText: event.effectText || '', createdAt: Date.now(),
      participants: { dimas: null, leha: null }
    };
    state.dailyEventHistory[date] = record;
    if (typeof auth !== 'undefined' && auth.currentUser && typeof dbReady !== 'undefined' && dbReady && !isSpinning && typeof savePaths === 'function') {
      savePaths({ ['dailyEventHistory/' + date]: record });
    }
  }
  return record;
}

function syncDailyEventParticipant(date = getDailyDateKey(), userKey = activeUser) {
  const event = getDailyEventForDate(date);
  const player = state.players?.[userKey];
  const progress = player?.dailyChallenge;
  if (!event || !player || !progress || progress.date !== date) return;
  const record = ensureDailyEventArchive(event, date);
  if (!record.participants || typeof record.participants !== 'object') record.participants = { dimas: null, leha: null };
  record.participants[userKey] = {
    progress: Number(progress.progress) || 0,
    target: Number(progress.target) || Number(event.target) || 1,
    claimed: Boolean(progress.claimed),
    updatedAt: Date.now()
  };
  if (typeof auth !== 'undefined' && auth.currentUser && typeof dbReady !== 'undefined' && dbReady && !isSpinning && typeof savePaths === 'function') {
    savePaths({ ['dailyEventHistory/' + date]: record });
  }
}

function ensureDailyChallenge(player = me(), userKey = activeUser) {
  if (!player) return null;
  const date = getDailyDateKey();
  const event = getDailyEventForDate(date);
  if (!player.dailyEventStats || typeof player.dailyEventStats !== 'object') {
    player.dailyEventStats = { claimedCount: 0, positiveClaims: 0, negativeClaims: 0, neutralClaims: 0, streak: 0, lateClaims: 0, lastClaimDate: '' };
  }
  const target = Math.max(1, Number(event.target) || 1);
  if (!player.dailyChallenge || player.dailyChallenge.date !== date || player.dailyChallenge.eventId !== event.id) {
    player.dailyChallenge = { date, eventId: event.id, progress: 0, target, claimed: false };
    if (typeof auth !== 'undefined' && auth.currentUser && typeof dbReady !== 'undefined' && dbReady && !isSpinning && typeof savePaths === 'function') {
      savePaths({ ['players/' + userKey + '/dailyChallenge']: player.dailyChallenge });
    }
  } else {
    player.dailyChallenge.target = target;
  }
  const record = ensureDailyEventArchive(event, date);
  const participant = record.participants?.[userKey];
  if (!participant || Number(participant.progress) !== (Number(player.dailyChallenge.progress) || 0) || Boolean(participant.claimed) !== Boolean(player.dailyChallenge.claimed)) {
    syncDailyEventParticipant(date, userKey);
  }
  return player.dailyChallenge;
}

function getDailyEventReward(event) {
  const coins = Math.max(0, Math.round(Number(event?.rewardCoins) || 0));
  const xp = Math.max(0, Math.round(Number(event?.rewardXp) || 0));
  return { coins, xp };
}

function renderDailyEvent() {
  const card = document.getElementById('dailyEventCard');
  if (!card) return;
  const date = getDailyDateKey();
  const event = getDailyEventForDate(date);
  const progress = ensureDailyChallenge(me(), activeUser);
  const target = Math.max(1, Number(event.target) || 1);
  const current = Math.min(target, Math.max(0, Number(progress?.progress) || 0));
  const done = current >= target;
  const claimed = Boolean(progress?.claimed);
  const rewardInfo = getDailyEventReward(event);
  const icon = document.getElementById('dailyEventIcon');
  const title = document.getElementById('dailyEventTitle');
  const desc = document.getElementById('dailyEventDescription');
  const effect = document.getElementById('dailyEventEffect');
  const type = document.getElementById('dailyEventType');
  const fill = document.getElementById('dailyEventProgressFill');
  const progressText = document.getElementById('dailyEventProgressText');
  const reward = document.getElementById('dailyEventReward');
  const status = document.getElementById('dailyEventStatus');
  const button = document.getElementById('dailyEventClaimBtn');
  if (!event || !progress || !title || !button) return;

  card.classList.remove('is-positive', 'is-negative', 'is-neutral');
  card.classList.add(`is-${event.category || 'neutral'}`);
  icon.textContent = event.icon;
  title.textContent = event.title;
  desc.textContent = event.description;
  if (effect) effect.textContent = event.effectText || '';
  if (type) type.textContent = event.category === 'positive' ? 'БОНУС ДНЯ' : (event.category === 'negative' ? 'ИСПЫТАНИЕ' : 'СОБЫТИЕ ДНЯ');
  fill.style.width = `${Math.min(100, (current / target) * 100)}%`;
  progressText.textContent = claimed ? 'Выполнено сегодня' : `${current} / ${target}`;
  reward.textContent = `Награда: +${rewardInfo.coins} 🪙 · +${rewardInfo.xp} XP`;
  status.textContent = claimed ? 'НАГРАДА ПОЛУЧЕНА' : (done ? 'ГОТОВО' : 'ЕЖЕДНЕВНО');
  status.classList.toggle('is-done', claimed);
  button.disabled = claimed || !done;
  button.textContent = claimed ? 'Уже забрано' : (done ? `Забрать +${rewardInfo.coins} 🪙` : 'Выполни задание');
}

function recordDailyAction(action) {
  const date = getDailyDateKey();
  const event = getDailyEventForDate(date);
  if (!event || event.action !== action) return false;
  const progress = ensureDailyChallenge(me(), activeUser);
  const target = Math.max(1, Number(event.target) || 1);
  if (!progress || progress.claimed || Number(progress.progress) >= target) return false;
  progress.progress = Math.min(target, (Number(progress.progress) || 0) + 1);
  savePaths({ ['players/' + activeUser + '/dailyChallenge']: progress });
  syncDailyEventParticipant(date, activeUser);
  renderDailyEvent();
  if (progress.progress >= target) {
    playSound('win');
    toast('🎲 Событие дня выполнено! Забери награду на вкладке Колеса.');
  } else {
    toast(`🎲 Прогресс события дня: ${progress.progress} / ${target}`);
  }
  return true;
}

function claimDailyEventReward() {
  const date = getDailyDateKey();
  const event = getDailyEventForDate(date);
  const progress = ensureDailyChallenge(me(), activeUser);
  const target = Math.max(1, Number(event?.target) || 1);
  if (!event || !progress || progress.claimed || Number(progress.progress) < target) return;

  const reward = getDailyEventReward(event);
  progress.claimed = true;
  const stats = me().dailyEventStats || (me().dailyEventStats = {});
  stats.claimedCount = (Number(stats.claimedCount) || 0) + 1;
  const categoryKey = event.category === 'positive' ? 'positiveClaims' : (event.category === 'negative' ? 'negativeClaims' : 'neutralClaims');
  stats[categoryKey] = (Number(stats[categoryKey]) || 0) + 1;
  const previousDate = stats.lastClaimDate || '';
  if (previousDate !== date) {
    stats.streak = previousDate === getPreviousDailyDateKey(date) ? (Number(stats.streak) || 0) + 1 : 1;
    stats.lastClaimDate = date;
  }
  const hour = new Date().getHours();
  if (hour >= 23 || hour < 5) stats.lateClaims = (Number(stats.lateClaims) || 0) + 1;

  addCoins(activeUser, reward.coins, reward.xp);
  logEvent('🎲', `выполнил событие дня «${event.title}» (+${reward.coins} 🪙, +${reward.xp} XP)`);
  syncDailyEventParticipant(date, activeUser);
  if (typeof checkAndAwardAchievements === 'function') checkAndAwardAchievements(activeUser);
  saveMyPlayer({ feed: state.feed, ['dailyEventHistory/' + date]: state.dailyEventHistory[date] });
  renderDailyEvent();
  toast(`🎉 Получено: +${reward.coins} 🪙 и +${reward.xp} XP!`);
}

function getDailyEventArchiveStatus(userKey, date, event) {
  const player = state.players?.[userKey];
  const saved = state.dailyEventHistory?.[date]?.participants?.[userKey];
  const challenge = player?.dailyChallenge?.date === date ? player.dailyChallenge : null;
  const participant = saved || (challenge ? { progress: challenge.progress, target: challenge.target, claimed: challenge.claimed } : null);
  if (!participant) return '—';
  if (participant.claimed) return '✓ Награда получена';
  const progress = Number(participant.progress) || 0;
  const target = Number(participant.target) || Number(event?.target) || 1;
  return `${progress}/${target} выполнено`;
}

function renderDailyEventArchive() {
  const list = document.getElementById('dailyEventArchiveList');
  if (!list) return;
  const records = Object.values(state.dailyEventHistory || {}).filter(x => x && x.date).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  if (!records.length) {
    list.innerHTML = '<div class="muted backup-empty">Архив пока пуст. Первое событие дня появится здесь автоматически.</div>';
    return;
  }
  list.innerHTML = records.map(record => {
    const event = KAKAHA_DAILY_EVENTS.find(x => x.id === record.eventId) || record;
    const category = event.category || record.category || 'neutral';
    const categoryLabel = category === 'positive' ? 'Бонус дня' : (category === 'negative' ? 'Испытание' : 'Событие дня');
    const dateLabel = new Date(`${record.date}T12:00:00`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
    return `<article class="daily-event-archive-item is-${category}">
      <div class="daily-event-archive-icon">${esc(event.icon || record.icon || '🎲')}</div>
      <div class="daily-event-archive-copy"><b>${esc(event.title || record.title || 'Событие')}</b><span>${dateLabel} · ${categoryLabel} · ${esc(event.description || record.description || '')}</span></div>
      <div class="daily-event-archive-participants"><span class="${record.participants?.dimas?.claimed ? 'done' : ''}">Димас: ${esc(getDailyEventArchiveStatus('dimas', record.date, event))}</span><span class="${record.participants?.leha?.claimed ? 'done' : ''}">Лёха: ${esc(getDailyEventArchiveStatus('leha', record.date, event))}</span></div>
    </article>`;
  }).join('');
}

function openDailyEventArchiveModal() {
  renderDailyEventArchive();
  openModal('dailyEventArchiveModal');
}

function openProfileCosmeticsModal() {
  ensureProfileCosmetics(me());
  renderProfileCosmetics();
  openModal('profileCosmeticsModal');
}

function buyOrEquipCosmetic(id) {
  const item = getCosmetic(id);
  ensureProfileCosmetics(me());
  const profile = me().profile;
  const cosmetics = profile.cosmetics;
  if (!item) return;
  const owned = cosmetics.owned.includes(item.id);
  const isActive = cosmetics[item.type] === item.id;
  if (owned) {
    if (isActive) return;
    cosmetics[item.type] = item.id;
    savePaths({ ['players/' + activeUser + '/profile']: profile });
    renderProfileCosmetics();
    renderProfile();
    toast(`✨ Применено: ${item.name}`);
    return;
  }
  if (me().coins < item.price) {
    toast(`Не хватает монет: нужно ${item.price} 🪙.`);
    return;
  }
  addCoins(activeUser, -item.price, 0);
  cosmetics.owned.push(item.id);
  cosmetics[item.type] = item.id;
  logEvent('🎨', `купил оформление профиля «${item.name}» (-${item.price} 🪙)`);
  if (typeof checkAndAwardAchievements === 'function') checkAndAwardAchievements(activeUser);
  saveMyPlayer({ feed: state.feed });
  renderProfileCosmetics();
  renderProfile();
  toast(`🛍️ Куплено и применено: ${item.name}`);
}

function renderProfileCosmetics() {
  const box = document.getElementById('profileCosmeticsGrid');
  const balance = document.getElementById('cosmeticsBalance');
  if (!box) return;
  ensureProfileCosmetics(me());
  const cosmetics = me().profile.cosmetics;
  if (balance) balance.textContent = `🪙 ${me().coins || 0}`;
  const groups = [
    { type: 'avatar', title: 'Аватары', items: KAKAHA_COSMETICS.filter(x => x.type === 'avatar') },
    { type: 'frame', title: 'Рамки', items: KAKAHA_COSMETICS.filter(x => x.type === 'frame') },
    { type: 'title', title: 'Титулы', items: KAKAHA_COSMETICS.filter(x => x.type === 'title') },
    { type: 'banner', title: 'Фоны профиля', items: KAKAHA_COSMETICS.filter(x => x.type === 'banner') }
  ];
  box.innerHTML = groups.map(group => `
    <section class="cosmetic-group">
      <h4>${group.title}</h4>
      <div class="cosmetic-items">${group.items.map(item => {
        const owned = cosmetics.owned.includes(item.id);
        const active = cosmetics[item.type] === item.id;
        const previewStyle = item.type === 'frame' ? `style="border-color:${item.color};"` : (item.type === 'banner' ? `style="background:${item.background};"` : '');
        return `<article class="cosmetic-item ${active ? 'is-active' : ''}">
          <div class="cosmetic-preview cosmetic-${item.type}" ${previewStyle}>${esc(item.preview)}</div>
          <div class="cosmetic-item-copy"><b>${esc(item.name)}</b><span>${owned ? (active ? 'Сейчас используется' : 'Уже куплено') : `${item.price} 🪙`}</span></div>
          <button type="button" class="small ${active ? '' : 'primary'}" ${active ? 'disabled' : ''} onclick="buyOrEquipCosmetic('${item.id}')">${active ? 'Активно' : (owned ? 'Надеть' : 'Купить')}</button>
        </article>`;
      }).join('')}</div>
    </section>`).join('');
}

function applyProfileCosmetics(userKey, isMe) {
  const p = state.players?.[userKey];
  if (!p) return;
  ensureProfileCosmetics(p);
  const cosmetics = p.profile.cosmetics;
  const hero = document.querySelector('#profileContent .profile-hero');
  const avatar = hero?.querySelector('.profile-avatar');
  if (!hero || !avatar) return;
  const avatarItem = getCosmetic(cosmetics.avatar);
  const frame = getCosmetic(cosmetics.frame) || getCosmetic('frame_cocoa');
  const banner = getCosmetic(cosmetics.banner) || getCosmetic('banner_cocoa');
  const title = getCosmetic(cosmetics.title);
  const steamAvatar = state.steamAvatars?.[userKey] || '';

  hero.style.background = banner?.background || '';
  hero.style.borderColor = frame?.color || '';
  avatar.style.borderColor = frame?.color || '';
  avatar.style.boxShadow = `0 0 0 3px color-mix(in srgb, ${frame?.color || '#bd8b62'} 26%, transparent), 0 8px 24px rgba(0,0,0,.35)`;
  if (avatarItem?.id === 'avatar_steam') {
    if (steamAvatar) avatar.innerHTML = `<img src="${esc(steamAvatar)}" alt="Аватар ${esc(USERS[userKey].name)}">`;
    else avatar.textContent = USERS[userKey].emoji;
  } else {
    avatar.textContent = avatarItem?.preview || USERS[userKey].emoji;
  }
  const identity = hero.querySelector('.profile-identity');
  if (identity) {
    const oldTitle = identity.querySelector('.profile-cosmetic-title');
    if (oldTitle) oldTitle.remove();
    if (title?.label) {
      const titleEl = document.createElement('div');
      titleEl.className = 'profile-cosmetic-title';
      titleEl.textContent = `${title.preview} ${title.label}`;
      identity.querySelector('.profile-rank-title')?.after(titleEl);
    }
  }
  if (isMe) {
    const actions = document.getElementById('profileTopActions');
    if (actions) actions.innerHTML = `
      <button class="small primary" type="button" onclick="openProfileCosmeticsModal()">🎨 Оформление</button>
      <button class="small" type="button" onclick="openProfileEditModal()">✏️ Настроить витрины</button>`;
  }
}

function openKakahaBackupDb() {
  if (kakahaBackupDbPromise) return kakahaBackupDbPromise;
  kakahaBackupDbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) { reject(new Error('Браузер не поддерживает локальные резервные копии.')); return; }
    const req = indexedDB.open(KAKAHA_BACKUP_DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('snapshots')) db.createObjectStore('snapshots', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Не удалось открыть локальное хранилище.'));
  });
  return kakahaBackupDbPromise;
}

async function writeLocalBackup(reason = 'Ручная копия') {
  const db = await openKakahaBackupDb();
  const snapshot = {
    id: `backup_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    kind: 'KAKAHA_BACKUP',
    version: 1,
    createdAt: Date.now(),
    reason,
    state: JSON.parse(JSON.stringify(state))
  };
  await new Promise((resolve, reject) => {
    const tx = db.transaction('snapshots', 'readwrite');
    const store = tx.objectStore('snapshots');
    store.put(snapshot);
    const all = store.getAll();
    all.onsuccess = () => {
      const old = (all.result || []).sort((a, b) => b.createdAt - a.createdAt).slice(8);
      old.forEach(item => store.delete(item.id));
    };
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error || new Error('Не удалось сохранить локальную копию.'));
    tx.onabort = () => reject(tx.error || new Error('Сохранение копии отменено.'));
  });
  return snapshot;
}

async function readLocalBackups() {
  const db = await openKakahaBackupDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('snapshots', 'readonly');
    const req = tx.objectStore('snapshots').getAll();
    req.onsuccess = () => resolve((req.result || []).sort((a, b) => b.createdAt - a.createdAt));
    req.onerror = () => reject(req.error || new Error('Не удалось прочитать список копий.'));
  });
}

async function maybeCreateAutoBackup() {
  if (!auth.currentUser || !dbReady || window._kakahaAutoBackupRunning) return;
  const last = Number(localStorage.getItem('kakaha_last_auto_backup') || 0);
  if (Date.now() - last < 12 * 60 * 60 * 1000) return;
  window._kakahaAutoBackupRunning = true;
  try {
    await writeLocalBackup('Автоматическая копия');
    localStorage.setItem('kakaha_last_auto_backup', String(Date.now()));
    renderLocalBackupList();
  } catch (e) {
    console.warn('Kakaha auto-backup failed:', e);
  } finally {
    window._kakahaAutoBackupRunning = false;
  }
}

async function createManualLocalBackup() {
  try {
    await writeLocalBackup('Создана вручную');
    localStorage.setItem('kakaha_last_auto_backup', String(Date.now()));
    await renderLocalBackupList();
    toast('🛟 Резервная копия сохранена в этом браузере.');
  } catch (e) {
    toast(`Не удалось создать копию: ${e.message || e}`);
  }
}

function downloadKakahaBackup() {
  const payload = {
    kind: 'KAKAHA_BACKUP', version: 1, createdAt: Date.now(),
    app: 'Kakaha', state: JSON.parse(JSON.stringify(state))
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kakaha-backup-${getDailyDateKey()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  toast('⬇️ Полная копия Kakaha скачивается.');
}

async function applyKakahaBackupState(candidate, reason = 'Восстановленная копия') {
  const incoming = candidate?.kind === 'KAKAHA_BACKUP' ? candidate.state : candidate;
  if (!incoming || typeof incoming !== 'object' || !incoming.players || !incoming.players.dimas || !incoming.players.leha || !Array.isArray(incoming.diary)) {
    throw new Error('Файл не похож на резервную копию Kakaha или повреждён.');
  }
  if (!auth.currentUser) throw new Error('Сначала войди в клуб через Google, чтобы восстановить облачное состояние.');
  await writeLocalBackup('Перед восстановлением');
  const restored = JSON.parse(JSON.stringify(incoming));
  delete restored._client;
  state = restored;
  ensureStateShape(restored);
  state.updatedAt = Date.now();
  await clubRef.set({ ...JSON.parse(JSON.stringify(state)), _client: CLIENT_ID });
  if (state.apiKeys) {
    localStorage.setItem('kakaha_tmdb', state.apiKeys.tmdb || '');
    localStorage.setItem('kakaha_rawg', state.apiKeys.rawg || '');
    localStorage.setItem('kakaha_steam_key', state.apiKeys.steamKey || '');
    localStorage.setItem('kakaha_steam_proxy', state.apiKeys.steamProxy || '');
  }
  renderAll();
  renderDailyEvent();
  renderLocalBackupList();
  setSyncDot('ok', 'Резервная копия восстановлена в Firebase');
  toast(`✅ ${reason}: данные клуба восстановлены.`);
}

async function restoreKakahaBackupFile(input) {
  const file = input?.files?.[0];
  if (!file) return;
  try {
    if (file.size > 35 * 1024 * 1024) throw new Error('Файл слишком большой (максимум 35 МБ).');
    const text = await file.text();
    const parsed = JSON.parse(text);
    const ok = confirm('Восстановить эту копию? Текущее состояние всего клуба будет заменено. Перед заменой создастся локальная страховочная копия.');
    if (!ok) return;
    await applyKakahaBackupState(parsed, 'Импорт из JSON');
  } catch (e) {
    toast(`Ошибка восстановления: ${e.message || e}`);
  } finally {
    input.value = '';
  }
}

async function restoreLocalBackup(id) {
  try {
    const backups = await readLocalBackups();
    const snapshot = backups.find(x => x.id === id);
    if (!snapshot) throw new Error('Эта локальная копия уже недоступна.');
    const when = new Date(snapshot.createdAt).toLocaleString('ru-RU');
    if (!confirm(`Восстановить копию от ${when}? Текущие данные клуба будут заменены.`)) return;
    await applyKakahaBackupState(snapshot, 'Локальная копия восстановлена');
  } catch (e) {
    toast(`Ошибка восстановления: ${e.message || e}`);
  }
}

async function renderLocalBackupList() {
  const list = document.getElementById('localBackupList');
  const status = document.getElementById('backupStatus');
  if (!list) return;
  try {
    const backups = await readLocalBackups();
    if (status) status.textContent = `${backups.length} локальных копий`;
    list.innerHTML = backups.length ? backups.map(item => `
      <div class="local-backup-row">
        <div><b>${esc(item.reason || 'Резервная копия')}</b><span>${new Date(item.createdAt).toLocaleString('ru-RU')}</span></div>
        <button type="button" class="small" onclick="restoreLocalBackup('${esc(item.id)}')">Восстановить</button>
      </div>`).join('') : '<div class="muted backup-empty">Локальных копий пока нет. Первая появится автоматически после синхронизации изменений.</div>';
  } catch (e) {
    if (status) status.textContent = 'Локальные копии недоступны';
    list.innerHTML = `<div class="muted backup-empty">${esc(e.message || e)}</div>`;
  }
}

function buildSecretStats(userKey) {
  const fk = userKey === 'dimas' ? 'leha' : 'dimas';
  const player = state.players?.[userKey] || {};
  const owned = Array.isArray(player.profile?.cosmetics?.owned) ? player.profile.cosmetics.owned : [];
  const freeIds = new Set(['avatar_steam', 'avatar_poop', 'frame_cocoa', 'title_none', 'banner_cocoa']);
  const boughtCosmeticsCount = owned.filter(id => !freeIds.has(id)).length;

  let broRespectCount = 0;
  let dislikeGivenCount = 0;
  let doubleTens = 0;
  (state.diary || []).forEach(d => {
    const u = d.users?.[userKey];
    const fu = d.users?.[fk];
    if (u && fu && Number(u.rating) === 10 && Number(fu.rating) === 10) doubleTens++;
    if (fu) {
      if (fu.reaction === 'like' && String(fu.reactionNote || '').trim().length >= 2) broRespectCount++;
      if (fu.reaction === 'dislike') dislikeGivenCount++;
    }
  });

  const collectionItemsAdded = (state.collections || []).reduce((sum, col) =>
    sum + (col.items || []).filter(it => it.addedBy === userKey).length, 0);

  const midnightSpins = (player.wheelHistory || []).filter(h => {
    if (!h?.ts) return false;
    const hr = new Date(h.ts).getHours();
    return hr >= 0 && hr < 5;
  }).length;

  const poopClicks = Number(player.dailyEventStats?.poopClicks) || 0;

  return {
    boughtCosmeticsCount,
    broRespectCount,
    dislikeGivenCount,
    doubleTens,
    collectionItemsAdded,
    midnightSpins,
    poopClicks
  };
}

function installKakahaSecretAchievements() {
  if (typeof ACHIEVEMENTS === 'undefined') return;
  KAKAHA_SECRET_ACHIEVEMENTS.forEach(achievement => {
    if (!ACHIEVEMENTS.some(existing => existing.id === achievement.id)) ACHIEVEMENTS.push(achievement);
  });
  if (typeof buildAchievementContext === 'function' && !window._kakahaAchievementContextWrapped) {
    const originalBuildContext = buildAchievementContext;
    buildAchievementContext = function(userKey) {
      const context = originalBuildContext.apply(this, arguments);
      const player = state.players?.[userKey] || {};
      return {
        ...context,
        dailyEventStats: player.dailyEventStats || {},
        secretStats: buildSecretStats(userKey)
      };
    };
    window._kakahaAchievementContextWrapped = true;
  }
}

function initKakahaV8() {
  if (!state.dailyEventHistory || typeof state.dailyEventHistory !== 'object' || Array.isArray(state.dailyEventHistory)) state.dailyEventHistory = {};
  Object.values(state.players || {}).forEach(player => {
    ensureProfileCosmetics(player);
    if (!player.dailyEventStats || typeof player.dailyEventStats !== 'object') {
      player.dailyEventStats = { claimedCount: 0, positiveClaims: 0, negativeClaims: 0, neutralClaims: 0, streak: 0, lateClaims: 0, lastClaimDate: '', poopClicks: 0 };
    }
  });
  installKakahaSecretAchievements();

  const baseRenderProfile = renderProfile;
  const baseRenderAll = renderAll;
  renderAll = function(...args) {
    const result = baseRenderAll.apply(this, args);
    renderDailyEvent();
    maybeCreateAutoBackup();
    return result;
  };
  renderProfile = function(...args) {
    const userKey = viewingFriendProfile ? friendKey() : activeUser;
    ensureProfileCosmetics(state.players?.[userKey]);
    const result = baseRenderProfile.apply(this, args);
    applyProfileCosmetics(userKey, userKey === activeUser && !viewingFriendProfile);
    return result;
  };

  // Hook: Spin wheel (daily event only; midnight achievement checked cleanly on spin finish!)
  const originalSpinWheel = spinWheel;
  spinWheel = function(...args) {
    const p = me();
    const ss = p ? getSlotState(p, p.wheelSlot || 'movie') : null;
    const canCount = !viewingFriendWheel && !isSpinning && Boolean(ss?.activeCard) && !ss?.pendingWinner && !p?.contracts?.[p.wheelSlot || 'movie'] && (ss?.wheel?.length || 0) >= 2;
    const result = originalSpinWheel.apply(this, args);
    if (canCount && isSpinning) {
      recordDailyAction('spin');
    }
    return result;
  };

  window.onWheelSpinFinished = function() {
    const hr = new Date().getHours();
    if (hr >= 0 && hr < 5 && typeof checkAndAwardAchievements === 'function') {
      if (checkAndAwardAchievements(activeUser) > 0) {
        const p = me();
        savePaths({
          ['players/' + activeUser + '/achievements']: p.achievements,
          ['players/' + activeUser + '/coins']: p.coins,
          ['players/' + activeUser + '/xp']: p.xp,
          feed: state.feed
        });
      }
    }
  };

  // Hook: Diary modal add (done + review + long review)
  const originalDiaryAdd = submitDiaryAddModal;
  submitDiaryAddModal = async function(e) {
    const titleOk = Boolean(document.getElementById('daTitle')?.value.trim());
    const isDone = document.getElementById('daStatus')?.value === 'done';
    const revLen = (document.getElementById('daReview')?.value || '').trim().length;
    const result = await originalDiaryAdd.apply(this, arguments);
    if (titleOk) {
      if (isDone) recordDailyAction('diary_done');
      if (revLen >= 30) recordDailyAction('diary_review');
      if (revLen >= 80) recordDailyAction('diary_long_review');
    }
    return result;
  };

  // Hook: Diary inline edit (closes active wheel contracts too!)
  if (typeof saveDiaryUserEdit === 'function') {
    const originalDiaryEdit = saveDiaryUserEdit;
    saveDiaryUserEdit = function(idx) {
      const d = state.diary?.[idx];
      const prev = d?.users?.[activeUser] || {};
      const nextSt = document.getElementById('st_' + idx)?.value;
      const nextRev = (document.getElementById('rv_' + idx)?.value || '').trim();
      const prevRev = String(prev.review || '').trim();
      const result = originalDiaryEdit.apply(this, arguments);
      if (d) {
        if (nextSt === 'done' && prev.status !== 'done') recordDailyAction('diary_done');
        if (nextRev.length >= 30 && nextRev !== prevRev) recordDailyAction('diary_review');
        if (nextRev.length >= 80 && nextRev !== prevRev) recordDailyAction('diary_long_review');
      }
      return result;
    };
  }

  // Hook: Diary reactions & comments (daily event + secret achievements)
  if (typeof toggleDiaryReaction === 'function') {
    const originalToggleReact = toggleDiaryReaction;
    toggleDiaryReaction = function(idx, targetUser, kind) {
      const result = originalToggleReact.apply(this, arguments);
      const u = state.diary?.[idx]?.users?.[targetUser];
      if (u?.reaction) {
        recordDailyAction('diary_react');
        if (typeof checkAndAwardAchievements === 'function' && checkAndAwardAchievements(activeUser) > 0) {
          saveMyPlayer({ feed: state.feed });
        }
      }
      return result;
    };
  }
  if (typeof saveDiaryReactionComment === 'function') {
    const originalSaveReactNote = saveDiaryReactionComment;
    saveDiaryReactionComment = function(idx, targetUser) {
      const uBefore = state.diary?.[idx]?.users?.[targetUser];
      const prevNote = String(uBefore?.reactionNote || '').trim();
      const result = originalSaveReactNote.apply(this, arguments);
      const nextNote = String(state.diary?.[idx]?.users?.[targetUser]?.reactionNote || '').trim();
      if (nextNote && nextNote !== prevNote) {
        recordDailyAction('diary_react');
        if (typeof checkAndAwardAchievements === 'function' && checkAndAwardAchievements(activeUser) > 0) {
          saveMyPlayer({ feed: state.feed });
        }
      }
      return result;
    };
  }

  // Hook: Friend drops (from Backlog tab & from Diary)
  if (typeof submitRecommendation === 'function') {
    const originalSubmitRec = submitRecommendation;
    submitRecommendation = function(toFriend) {
      const hasTitle = Boolean(document.getElementById('recInput')?.value.trim());
      const result = originalSubmitRec.apply(this, arguments);
      if (toFriend && hasTitle) recordDailyAction('friend_drop');
      return result;
    };
  }
  if (typeof dumpDiaryToFriend === 'function') {
    const originalDumpDiary = dumpDiaryToFriend;
    dumpDiaryToFriend = function(idx) {
      const prevLen = (state.backlog || []).length;
      const result = originalDumpDiary.apply(this, arguments);
      if ((state.backlog || []).length > prevLen) recordDailyAction('friend_drop');
      return result;
    };
  }

  // Hook: Bets
  if (typeof placeBet === 'function') {
    const originalPlaceBet = placeBet;
    placeBet = function(...args) {
      const prevLen = (state.bets || []).length;
      const result = originalPlaceBet.apply(this, arguments);
      if ((state.bets || []).length > prevLen) recordDailyAction('bet_place');
      return result;
    };
  }

  // Hook: Collections (daily event + secret curator achievement)
  const originalCollectionAdd = addMediaToCollection;
  addMediaToCollection = function(...args) {
    const result = originalCollectionAdd.apply(this, args);
    if (result) {
      recordDailyAction('collection_add');
      if (typeof checkAndAwardAchievements === 'function' && checkAndAwardAchievements(activeUser) > 0) {
        saveMyPlayer({ feed: state.feed });
      }
    }
    return result;
  };

  // Hook: Smart recommendations
  if (typeof generateSmartRecommendations === 'function') {
    const originalRecommendations = generateSmartRecommendations;
    generateSmartRecommendations = async function(...args) {
      const result = await originalRecommendations.apply(this, args);
      const output = document.getElementById('smartRecommendationResults');
      if (output && output.querySelector('.smart-rec-item')) recordDailyAction('recommendations');
      return result;
    };
  }

  // Hook: Poop logo easter egg (secret achievement)
  if (typeof playPoopEasterEgg === 'function') {
    const originalPoopEgg = playPoopEasterEgg;
    playPoopEasterEgg = function(...args) {
      const result = originalPoopEgg.apply(this, args);
      const p = me();
      if (p) {
        if (!p.dailyEventStats || typeof p.dailyEventStats !== 'object') p.dailyEventStats = {};
        p.dailyEventStats.poopClicks = (Number(p.dailyEventStats.poopClicks) || 0) + 1;
        if (typeof checkAndAwardAchievements === 'function' && checkAndAwardAchievements(activeUser) > 0) {
          saveMyPlayer({ feed: state.feed });
        } else if (auth.currentUser && dbReady) {
          savePaths({ ['players/' + activeUser + '/dailyEventStats/poopClicks']: p.dailyEventStats.poopClicks });
        }
      }
      return result;
    };
  }

  renderDailyEvent();
  renderLocalBackupList();
  if (typeof renderAll === 'function') renderAll();

  if (typeof savePaths === 'function') {
    const originalSavePaths = savePaths;
    savePaths = function(pathsObj) {
      Object.values(state.players || {}).forEach(ensureProfileCosmetics);
      const result = originalSavePaths.apply(this, arguments);
      maybeCreateAutoBackup();
      return result;
    };
    const originalSaveAllState = saveAllState;
    saveAllState = function(...args) {
      Object.values(state.players || {}).forEach(ensureProfileCosmetics);
      const result = originalSaveAllState.apply(this, args);
      maybeCreateAutoBackup();
      return result;
    };
  }
}

initKakahaV8();
