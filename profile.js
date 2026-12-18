/* ===================== PROFILE & ACHIEVEMENTS (STAGE 3 v3.2) ===================== */

let viewingFriendProfile = false;
let achModalUser = 'dimas';
let achFilter = 'all';
let peDraft = { favGames: [null, null, null, null], favMedia: [null, null, null, null] };

function getGameShowcaseCount(p) {
  const extra = Math.min(3, Math.max(0, Number(p?.profile?.extraGames) || 0));
  return 4 + extra * 4;
}
function getMediaShowcaseCount(p) {
  const extra = Math.min(3, Math.max(0, Number(p?.profile?.extraMovies) || 0));
  return 4 + extra * 4;
}
let peAcTimers = {};

function setProfileViewer(isFriend) {
  viewingFriendProfile = isFriend;
  document.getElementById('btnProfMy').classList.toggle('active', !isFriend);
  document.getElementById('btnProfFriend').classList.toggle('active', isFriend);
  renderProfile();
}

function resolveShowcaseItem(entry) {
  if (!entry) return null;
  if (typeof entry === 'string') {
    return state.diary.find(d => d.id === entry) || null;
  }
  if (typeof entry === 'object' && entry.title) {
    const inDiary = state.diary.find(d => d.id === entry.id || (normTitle(d.title) === normTitle(entry.title) && d.type === entry.type));
    return inDiary ? { ...entry, ...inDiary, poster: inDiary.poster || entry.poster || '' } : entry;
  }
  return null;
}

function normalizeGenreKeys(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return [];
  const parts = s.split(/\s*(?:&|\/|,|\s+и\s+)\s*/).filter(Boolean);
  const map = {
    'action': 'action', 'боевик': 'action', 'экшен': 'action', 'экшн': 'action',
    'adventure': 'adventure', 'приключения': 'adventure', 'приключение': 'adventure',
    'comedy': 'comedy', 'комедия': 'comedy',
    'drama': 'drama', 'драма': 'drama',
    'horror': 'horror', 'ужасы': 'horror',
    'thriller': 'thriller', 'триллер': 'thriller',
    'crime': 'crime', 'криминал': 'crime',
    'mystery': 'mystery', 'детектив': 'mystery',
    'fantasy': 'fantasy', 'фэнтези': 'fantasy',
    'sci-fi': 'scifi', 'science fiction': 'scifi', 'фантастика': 'scifi', 'нф': 'scifi',
    'animation': 'animation', 'мультфильм': 'animation', 'аниме': 'animation', 'anime': 'animation',
    'romance': 'romance', 'мелодрама': 'romance',
    'family': 'family', 'семейный': 'family',
    'documentary': 'documentary', 'документальный': 'documentary',
    'history': 'history', 'история': 'history',
    'war': 'war', 'военный': 'war', 'война': 'war',
    'politics': 'politics', 'политика': 'politics',
    'music': 'music', 'музыка': 'music',
    'western': 'western', 'вестерн': 'western',
    'rpg': 'rpg', 'role-playing': 'rpg', 'ролевая': 'rpg', 'ролевые': 'rpg',
    'shooter': 'shooter', 'шутер': 'shooter',
    'strategy': 'strategy', 'стратегия': 'strategy', 'стратегии': 'strategy',
    'simulation': 'simulation', 'симулятор': 'simulation',
    'puzzle': 'puzzle', 'головоломка': 'puzzle', 'головоломки': 'puzzle',
    'platformer': 'platformer', 'платформер': 'platformer',
    'racing': 'racing', 'гонки': 'racing',
    'sports': 'sports', 'спорт': 'sports',
    'fighting': 'fighting', 'файтинг': 'fighting', 'файтинги': 'fighting',
    'indie': 'indie', 'инди': 'indie',
    'arcade': 'arcade', 'аркада': 'arcade',
    'casual': 'casual', 'казуальные': 'casual'
  };
  return parts.map(p => map[p] || p);
}

function buildAchievementContext(uKey) {
  const fk = uKey === 'dimas' ? 'leha' : 'dimas';
  const p = state.players?.[uKey] || {};
  const allEntries = [];
  const allDone = [];
  const dropped = [];
  let coopSameDay = 0;
  let sharedDone = 0;
  let sharedDisputes = 0;
  let sharedTwins = 0;
  const dayCounts = {};
  const uniqueGenresSet = new Set();
  const uniqueCountriesSet = new Set();

  state.diary.forEach(d => {
    const u = d.users && d.users[uKey];
    if (!u || u.status === 'techdrop') return;
    const hrs = getEffectiveHours(d, uKey, u);
    const rec = { d, u, hrs };
    allEntries.push(rec);

    const fu = d.users && d.users[fk];
    if (u.rating && fu?.rating) {
      const r1 = Number(u.rating), r2 = Number(fu.rating);
      if (Math.abs(r1 - r2) >= 3) sharedDisputes++;
      if (r1 === r2) sharedTwins++;
    }

    if (u.status === 'dropped') dropped.push(rec);
    if (u.status === 'done') {
      allDone.push(rec);
      (d.genres || []).forEach(g => normalizeGenreKeys(g).forEach(k => uniqueGenresSet.add(k)));
      if (d.type !== 'game') {
        (d.countries || []).forEach(cc => { const s = String(cc).trim().toUpperCase(); if (s) uniqueCountriesSet.add(s); });
      }
      const ts = u.completedAt || u.updatedAt;
      if (ts) {
        const dt = new Date(ts);
        const dayKey = `${dt.getFullYear()}-${dt.getMonth()}-${dt.getDate()}`;
        dayCounts[dayKey] = (dayCounts[dayKey] || 0) + 1;
      }
      if (fu && fu.status === 'done') {
        sharedDone++;
        if (d.type === 'game' && u.coop && fu.coop && sameCalendarDay(u.completedAt || u.updatedAt, fu.completedAt || fu.updatedAt)) {
          coopSameDay++;
        }
      }
    }
  });

  const movies = allDone.filter(x => x.d.type === 'movie');
  const games = allDone.filter(x => x.d.type === 'game');
  const series = allDone.filter(x => x.d.type === 'series');
  const anime = allDone.filter(x => x.d.type === 'anime');
  const watchables = [...movies, ...series, ...anime];
  const platinums = games.filter(x => x.u.platinum).length;
  const totalHours = allDone.reduce((s, x) => s + (Number(x.hrs) || 0), 0);
  const totalEpisodes = [...series, ...anime].reduce((s, x) => s + (Number(x.u.episodes || x.d.episodes) || 0), 0);
  const totalReviewChars = allEntries.reduce((s, x) => s + String(x.u.review || '').trim().length, 0);
  const maxDayDone = Math.max(0, ...Object.values(dayCounts));
  const marathonsDone = (p.marathons || []).filter(m => m.status === 'done').length;
  const betsWon = (state.bets || []).filter(b => b.bettor === uKey && b.status === 'won').length;
  const showcaseUpgrades = (Number(p.profile?.extraGames) || 0) + (Number(p.profile?.extraMovies) || 0);

  return {
    allEntries, allDone, dropped, movies, games, series, anime, watchables,
    platinums, totalHours, totalEpisodes, totalReviewChars, coopSameDay,
    sharedDone, sharedDisputes, sharedTwins, maxDayDone,
    uniqueGenres: uniqueGenresSet.size, uniqueCountries: uniqueCountriesSet.size,
    marathonsDone, betsWon, showcaseUpgrades
  };
}

function checkAndAwardAchievements(uKey, silent = false) {
  const p = state.players[uKey];
  if (!p) return 0;
  if (!p.achievements || typeof p.achievements !== 'object') p.achievements = {};

  const ctx = buildAchievementContext(uKey);
  let newlyUnlocked = 0;

  ACHIEVEMENTS.forEach(ach => {
    if (p.achievements[ach.id]) return;
    const cur = ach.calc(ctx);
    if (cur >= ach.target) {
      p.achievements[ach.id] = { ts: Date.now() };
      newlyUnlocked++;
      addCoins(uKey, ach.reward, ach.reward);
      state.feed.unshift({
        id: Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        user: uKey,
        icon: '🏆',
        text: `выбил достижение «${ach.name}» (+${ach.reward} 🪙)`,
        ts: Date.now()
      });
      if (state.feed.length > 60) state.feed.length = 60;
      if (!silent && uKey === activeUser) {
        playSound('win');
        toast(`🏆 Достижение: ${ach.name} (+${ach.reward} 🪙)!`);
      }
    }
  });

  return newlyUnlocked;
}

function renderProfile() {
  const uKey = viewingFriendProfile ? friendKey() : activeUser;
  const isMe = uKey === activeUser;
  const uMeta = USERS[uKey];
  const p = state.players[uKey];
  if (!p) return;

  const ctx = buildAchievementContext(uKey);
  const rank = getRankInfo(p.xp || 0);
  const prevXp = RANKS[rank.idx]?.xp || 0;
  const pct = rank.nextXp ? Math.min(100, Math.max(0, Math.round(((rank.curXp - prevXp) / (rank.nextXp - prevXp)) * 100))) : 100;
  const unlockedCount = Object.keys(p.achievements || {}).length;
  const avatarUrl = state.steamAvatars?.[uKey] || '';

  const topAct = document.getElementById('profileTopActions');
  if (isMe) {
    topAct.innerHTML = `<button class="small primary" onclick="openProfileEditModal()">⚙️ Настроить витрины</button>`;
  } else {
    topAct.innerHTML = `
      <button class="small" onclick="openSendMediaModal('image')">🖼️ Картинка (15🪙)</button>
      <button class="small" onclick="openSendMediaModal('screamer')">👻 Скример (150🪙)</button>
      <button class="small primary" onclick="openMandatoryDropModal()">📌 Приказ (150🪙)</button>`;
  }

  const profCfg = p.profile || { favGames: [], mediaMode: 'recent', favMedia: [], extraGames: 0, extraMovies: 0 };
  const gameMax = getGameShowcaseCount(p);
  const mediaMax = getMediaShowcaseCount(p);
  const favGames = (profCfg.favGames || []).slice(0, gameMax).map(resolveShowcaseItem).filter(Boolean);

  let rightItems = [];
  let rightTitle = '🎬 Недавно просмотренное';
  if (profCfg.mediaMode === 'fav') {
    rightTitle = mediaMax > 4 ? `⭐ Любимое (${mediaMax})` : '⭐ Любимое (Кино / Сериалы / Аниме)';
    rightItems = (profCfg.favMedia || []).slice(0, mediaMax).map(resolveShowcaseItem).filter(Boolean);
  } else {
    rightItems = [...ctx.watchables]
      .sort((a, b) => (b.u.completedAt || b.u.updatedAt || 0) - (a.u.completedAt || a.u.updatedAt || 0))
      .slice(0, mediaMax)
      .map(x => x.d);
  }

  const renderShowcaseSlots = (items, isGame, maxSlots) => {
    let html = '';
    for (let i = 0; i < maxSlots; i++) {
      const it = items[i];
      if (!it) {
        html += `<div class="showcase-slot empty" ${isMe ? 'onclick="openProfileEditModal()"' : ''}>${isMe ? '+ Выбрать слот' : 'Пусто'}</div>`;
      } else {
        const uRec = it.users?.[uKey];
        const rTxt = uRec?.rating ? `★ ${uRec.rating}` : (it.extRating ? `★ ${it.extRating}` : '');
        const hTxt = isGame ? (fmtHoursNum(getEffectiveHours(it, uKey, uRec)) || it.year || '') : (it.year || '');
        html += `
          <div class="showcase-slot" title="${esc(it.title)}">
            ${it.poster
              ? `<img src="${esc(it.poster)}" class="showcase-poster ${isGame ? 'game-wide' : ''}" alt="">`
              : `<div class="showcase-poster ${isGame ? 'game-wide' : ''}">${typeIcon(it.type)}</div>`}
            <div class="showcase-caption">${esc(it.title)}</div>
            <div class="showcase-meta"><span>${hTxt || typeIcon(it.type)}</span><span style="color:var(--gold);font-weight:700;">${rTxt}</span></div>
          </div>`;
      }
    }
    return html;
  };

  document.getElementById('profileContent').innerHTML = `
    <div class="profile-hero">
      <div class="profile-avatar ${uKey}">
        ${avatarUrl ? `<img src="${esc(avatarUrl)}" alt="${esc(uMeta.name)}">` : uMeta.emoji}
      </div>

      <div class="profile-identity">
        <div class="profile-name" style="color:${uMeta.color};">
          <span>${uMeta.emoji} ${uMeta.name}</span>
          ${isMe ? `<span class="wallet-pill" style="font-size:13px;">🪙 ${p.coins || 0}</span>` : ''}
        </div>
        <div class="profile-rank-title">💩 ${esc(rank.name)}</div>
        <div class="xp-bar-wrap">
          <div class="xp-bar-head">
            <span>Уровень ${rank.idx + 1} / ${RANKS.length}</span>
            <span>${rank.nextXp ? `${rank.curXp} / ${rank.nextXp} ДО ???` : `MAX (${rank.curXp} XP)`}</span>
          </div>
          <div class="xp-bar-track"><div class="xp-bar-fill" style="width:${pct}%;"></div></div>
        </div>
      </div>

      <div class="profile-trophy-box" onclick="openAchievementsModal('${uKey}')" title="Открыть все ${ACHIEVEMENTS.length} достижений">
        <div class="t-icon">🏆</div>
        <div class="t-count">${unlockedCount} / ${ACHIEVEMENTS.length}</div>
        <div class="t-sub">Достижения →</div>
      </div>
    </div>

    <div class="profile-stats-4">
      <div class="p-stat-card">
        <div class="ps-icon">🎮</div>
        <div class="ps-val">${ctx.games.length}</div>
        <div class="ps-lbl">Пройдено игр</div>
      </div>
      <div class="p-stat-card">
        <div class="ps-icon">🎬</div>
        <div class="ps-val">${ctx.watchables.length}</div>
        <div class="ps-lbl">Кино / Сериалы / Аниме</div>
      </div>
      <div class="p-stat-card">
        <div class="ps-icon">🏆</div>
        <div class="ps-val" style="color:var(--gold);">${ctx.platinums}</div>
        <div class="ps-lbl">Платин выбито</div>
      </div>
      <div class="p-stat-card">
        <div class="ps-icon">⏱️</div>
        <div class="ps-val">${Math.round(ctx.totalHours)}</div>
        <div class="ps-lbl">Часов всего</div>
      </div>
    </div>

    <div class="grid-even">
      <div class="card">
        <h2>
          <span>🎮 Любимые игры</span>
          ${isMe ? `<button class="small" onclick="openProfileEditModal()">✏️</button>` : ''}
        </h2>
        <div class="showcase-grid-4">${renderShowcaseSlots(favGames, true, gameMax)}</div>
      </div>

      <div class="card">
        <h2>
          <span>${rightTitle}</span>
          ${isMe ? `<button class="small" onclick="openProfileEditModal()">✏️</button>` : ''}
        </h2>
        <div class="showcase-grid-4">${renderShowcaseSlots(rightItems, false, mediaMax)}</div>
      </div>
    </div>
  `;
}

/* ===================== ACHIEVEMENTS MODAL ===================== */
function openAchievementsModal(uKey) {
  achModalUser = uKey || activeUser;
  achFilter = 'all';
  document.querySelectorAll('[data-af]').forEach(b => b.classList.toggle('active', b.dataset.af === 'all'));
  renderAchievementsModal();
  openModal('achievementsModal');
}

function setAchFilter(f, btn) {
  achFilter = f;
  document.querySelectorAll('[data-af]').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderAchievementsModal();
}

function renderAchievementsModal() {
  const p = state.players[achModalUser];
  const unlockedMap = p?.achievements || {};
  const ctx = buildAchievementContext(achModalUser);
  const totalUnlocked = Object.keys(unlockedMap).length;

  document.getElementById('achModalTitle').textContent =
    `🏆 Достижения ${USERS[achModalUser].name} (${totalUnlocked} / ${ACHIEVEMENTS.length})`;

  let list = ACHIEVEMENTS.map(ach => {
    const unlocked = Boolean(unlockedMap[ach.id]);
    const hidden = Boolean(ach.secret && !unlocked);
    const cur = hidden ? 0 : (unlocked ? ach.target : Math.min(ach.target, ach.calc(ctx)));
    const pct = hidden ? 0 : Math.min(100, Math.round((cur / ach.target) * 100));
    return { ach, unlocked, hidden, cur, pct, ts: unlockedMap[ach.id]?.ts || 0 };
  });

  if (achFilter === 'unlocked') list = list.filter(x => x.unlocked);
  else if (achFilter === 'locked') list = list.filter(x => !x.unlocked);

  list.sort((a, b) => (b.unlocked - a.unlocked) || (a.hidden - b.hidden) || (b.pct - a.pct));

  const grid = document.getElementById('achModalGrid');
  if (!list.length) {
    grid.innerHTML = '<p class="muted" style="grid-column:1/-1;text-align:center;padding:24px;">В этой категории пока пусто.</p>';
    return;
  }

  grid.innerHTML = list.map(x => `
    <div class="ach-card ${x.unlocked ? 'unlocked' : ''} ${x.hidden ? 'is-secret-locked' : ''}">
      <div class="ach-head">
        <div class="ach-icon">${x.hidden ? '❔' : x.ach.icon}</div>
        <div style="min-width:0;flex:1;">
          <div class="ach-title">${x.hidden ? 'Секретное достижение' : esc(x.ach.name)}</div>
          <div class="ach-desc">${x.hidden ? 'Условия неизвестны. Может, однажды само откроется…' : esc(x.ach.desc)}</div>
        </div>
      </div>
      <div class="ach-prog-track"><div class="ach-prog-fill" style="width:${x.pct}%;"></div></div>
      <div class="ach-foot">
        <span>${x.hidden ? '???' : (x.unlocked ? `✅ ${fmtDate(x.ts)}` : `${x.cur} / ${x.ach.target}`)}</span>
        <span style="color:var(--gold);font-weight:700;">${x.hidden ? '???' : `+${x.ach.reward} 🪙`}</span>
      </div>
    </div>
  `).join('');
}

/* ===================== PROFILE SHOWCASE EDITOR (ANY TITLE SEARCH + DIARY) ===================== */
function toCompactShowcaseObj(it) {
  if (!it) return null;
  return {
    id: it.id || ('fav_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5)),
    type: it.type || 'movie',
    title: it.title,
    year: it.year || '',
    poster: it.poster || '',
    extRating: it.extRating || ''
  };
}

function openProfileEditModal() {
  const p = me();
  if (!p.profile) p.profile = { favGames: [], mediaMode: 'recent', favMedia: [], extraGames: 0, extraMovies: 0 };
  const gameMax = getGameShowcaseCount(p);
  const mediaMax = getMediaShowcaseCount(p);

  peDraft = {
    favGames: Array.from({ length: gameMax }, () => null),
    favMedia: Array.from({ length: mediaMax }, () => null)
  };
  for (let i = 0; i < gameMax; i++) {
    const g = resolveShowcaseItem((p.profile.favGames || [])[i]);
    if (g) peDraft.favGames[i] = toCompactShowcaseObj(g);
  }
  for (let i = 0; i < mediaMax; i++) {
    const m = resolveShowcaseItem((p.profile.favMedia || [])[i]);
    if (m) peDraft.favMedia[i] = toCompactShowcaseObj(m);
  }

  const gHdr = document.getElementById('peGamesHeader');
  if (gHdr) gHdr.textContent = `🎮 Любимые игры (${gameMax} слотов — любые через поиск или из Дневника)`;
  const mOpt = document.getElementById('peMediaFavOpt');
  if (mOpt) mOpt.textContent = `⭐ ${mediaMax} любимых (вручную)`;
  document.getElementById('peMediaMode').value = p.profile.mediaMode || 'recent';
  renderProfileEditSlots();
  toggleProfileMediaModeUI();
  openModal('profileEditModal');
}

function renderProfileEditSlots() {
  const renderList = (kind, containerId) => {
    const isGame = kind === 'favGames';
    const arr = peDraft[kind];
    document.getElementById(containerId).innerHTML = arr.map((it, i) => {
      if (it) {
        return `
          <div class="pe-slot-row filled">
            ${it.poster ? `<img src="${esc(it.poster)}" class="pe-slot-thumb" alt="">` : `<div class="pe-slot-thumb">${typeIcon(it.type)}</div>`}
            <div class="pe-slot-info">
              <div class="pe-slot-title">${esc(it.title)}</div>
              <div class="pe-slot-sub">${typeIcon(it.type)} ${it.year || '—'} ${it.extRating ? '• ★ ' + it.extRating : ''}</div>
            </div>
            <button type="button" class="small danger" onclick="clearProfileSlot('${kind}',${i})" title="Очистить слот">✕</button>
          </div>`;
      }
      const key = `${kind}_${i}`;
      return `
        <div class="pe-slot-row">
          ${!isGame ? `
            <select id="peType_${key}" style="width:66px;padding:6px 4px;font-size:12px;">
              <option value="movie">🎬</option>
              <option value="series">📺</option>
              <option value="anime">⛩️</option>
            </select>` : ''}
          <div class="ac-wrap" style="min-width:120px;">
            <input id="peInp_${key}" placeholder="${isGame ? 'Поиск любой игры...' : 'Поиск фильма, сериала или аниме...'}" autocomplete="off"
              oninput="onProfileSlotSearch('${kind}',${i})" onkeydown="if(event.key==='Enter'){event.preventDefault();addManualProfileSlot('${kind}',${i});}">
            <div id="peAc_${key}" class="ac-list"></div>
          </div>
          <button type="button" class="small" onclick="addManualProfileSlot('${kind}',${i})" title="Добавить вручную">+</button>
        </div>`;
    }).join('');
  };

  renderList('favGames', 'peGamesSlots');
  renderList('favMedia', 'peMediaSlots');
}

function clearProfileSlot(kind, idx) {
  peDraft[kind][idx] = null;
  renderProfileEditSlots();
}

function isDuplicateInShowcase(kind, idx, candidate) {
  const nTitle = normTitle(candidate.title);
  return peDraft[kind].some((x, i) => i !== idx && x && (x.id === candidate.id || (nTitle && normTitle(x.title) === nTitle)));
}

function pickProfileSlotItem(kind, idx, item) {
  if (isDuplicateInShowcase(kind, idx, item)) {
    toast('Этот тайтл уже выбран в другом слоте витрины!');
    return;
  }
  peDraft[kind][idx] = toCompactShowcaseObj(item);
  renderProfileEditSlots();
}

function addManualProfileSlot(kind, idx) {
  const key = `${kind}_${idx}`;
  const inp = document.getElementById('peInp_' + key);
  if (!inp) return;
  const title = inp.value.trim();
  if (!title) return;
  const type = kind === 'favGames' ? 'game' : (document.getElementById('peType_' + key)?.value || 'movie');
  pickProfileSlotItem(kind, idx, { id: 'fav_' + Date.now(), type, title, year: '', poster: '', extRating: '' });
}

function onProfileSlotSearch(kind, idx) {
  const key = `${kind}_${idx}`;
  const inp = document.getElementById('peInp_' + key);
  const box = document.getElementById('peAc_' + key);
  if (!inp || !box) return;

  clearTimeout(peAcTimers[key]);
  const val = inp.value.trim();
  if (val.length < 2) { box.classList.remove('open'); return; }

  peAcTimers[key] = setTimeout(async () => {
    const type = kind === 'favGames' ? 'game' : (document.getElementById('peType_' + key)?.value || 'movie');
    const nq = normTitle(val);

    // Search Diary first + API search
    const diaryMatches = state.diary
      .filter(d => (kind === 'favGames' ? d.type === 'game' : d.type !== 'game') && normTitle(d.title).includes(nq))
      .slice(0, 3)
      .map(d => ({ ...d, _fromDiary: true }));

    const apiMatches = await searchMedia(val, type);
    const seen = new Set(diaryMatches.map(x => normTitle(x.title)));
    const combined = [...diaryMatches, ...apiMatches.filter(x => !seen.has(normTitle(x.title)))].slice(0, 8);

    if (!combined.length) { box.classList.remove('open'); return; }
    window['_peRes_' + key] = combined;
    box.innerHTML = combined.map((it, rIdx) => `
      <div class="ac-item" onclick="selectProfileAcResult('${kind}',${idx},${rIdx})">
        ${it.poster ? `<img src="${esc(it.poster)}">` : `<div class="poster-sm">${typeIcon(it.type)}</div>`}
        <div style="min-width:0;flex:1;">
          <div style="font-weight:700;font-size:13px;">${esc(it.title)}</div>
          <div class="muted" style="font-size:11px;">${it._fromDiary ? '<span style="color:var(--dimas);">📖 Из дневника</span> • ' : ''}${it.year || '—'} ${it.extRating ? '• ★ ' + it.extRating : ''}</div>
        </div>
      </div>`).join('');
    box.classList.add('open');
  }, 260);
}

function selectProfileAcResult(kind, idx, rIdx) {
  const key = `${kind}_${idx}`;
  const list = window['_peRes_' + key] || [];
  if (list[rIdx]) pickProfileSlotItem(kind, idx, list[rIdx]);
}

function toggleProfileMediaModeUI() {
  const mode = document.getElementById('peMediaMode').value;
  document.getElementById('peMediaSlots').style.display = mode === 'fav' ? 'flex' : 'none';
}

function saveProfileEdit() {
  const p = me();
  const favGames = peDraft.favGames.filter(Boolean);
  const mediaMode = document.getElementById('peMediaMode').value;
  const favMedia = peDraft.favMedia.filter(Boolean);

  p.profile = { ...(p.profile || {}), favGames, mediaMode, favMedia };
  savePaths({ ['players/' + activeUser + '/profile']: p.profile });
  closeModal('profileEditModal');
  renderProfile();
  toast('✅ Витрины профиля сохранены!');
}
