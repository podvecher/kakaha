/* ===================== KAKAHA PROFILE & ACHIEVEMENTS MODULE (v3.6.1) ===================== */

let viewingFriendProfile = false;
let achFilter = 'all';
let achTargetUserKey = null;

function viewedUserKey() {
  return viewingFriendProfile ? friendKey() : activeUser;
}

function viewedProfilePlayer() {
  return state.players[viewedUserKey()];
}

function getGameShowcaseCount(p) {
  const extra = Math.min(3, Math.max(0, Number(p?.profile?.extraGames) || 0));
  return 4 + extra * 4;
}

function getMediaShowcaseCount(p) {
  const extra = Math.min(3, Math.max(0, Number(p?.profile?.extraMovies) || 0));
  return 4 + extra * 4;
}

function setProfileViewer(isFriend) {
  viewingFriendProfile = isFriend;
  document.getElementById('btnProfMy').classList.toggle('active', !isFriend);
  document.getElementById('btnProfFriend').classList.toggle('active', isFriend);
  renderProfile();
}

function computeUserStats(userKey) {
  const fk = userKey === 'dimas' ? 'leha' : 'dimas';
  const allEntries = [];
  const allDone = [];
  const movies = [];
  const games = [];
  const series = [];
  const anime = [];
  let platinums = 0;
  let totalHours = 0;
  let coopSameDay = 0;
  let droppedCnt = 0;

  (state.diary || []).forEach(d => {
    const u = d.users?.[userKey];
    if (!u || u.status === 'techdrop') return;
    let hrs = Number(u.hours) || 0;
    if (!hrs && d.type === 'movie') hrs = d.runtime ? +(d.runtime / 60).toFixed(1) : 2;
    const item = { d, u, hrs };
    allEntries.push(item);

    if (u.status === 'dropped') droppedCnt++;
    if (u.status === 'done') {
      allDone.push(item);
      totalHours += hrs;
      if (d.type === 'movie') movies.push(item);
      else if (d.type === 'game') {
        games.push(item);
        if (u.platinum) platinums++;
        const fu = d.users?.[fk];
        if (fu?.status === 'done' && (u.coop || hasGenreMatch(d, ['co-op', 'coop', 'кооп'])) && sameCalendarDay(u.completedAt || u.updatedAt, fu.completedAt || fu.updatedAt)) {
          coopSameDay++;
        }
      }
      else if (d.type === 'series') series.push(item);
      else if (d.type === 'anime') anime.push(item);
    }
  });

  const watchables = [...movies, ...series, ...anime];
  const wonBets = (state.bets || []).filter(b => b.bettor === userKey && b.status === 'won').length;
  return { allEntries, allDone, movies, games, series, anime, watchables, platinums, totalHours, coopSameDay, droppedCnt, wonBets };
}

function getAchProgress(ach, ctx) {
  try {
    return Math.max(0, Number(ach.calc(ctx)) || 0);
  } catch (e) {
    return 0;
  }
}

function checkAchievementsForUser(userKey, silent = false) {
  const p = state.players[userKey];
  if (!p) return false;
  if (!p.achievements || typeof p.achievements !== 'object') p.achievements = {};
  const ctx = computeUserStats(userKey);
  let unlockedAny = false;

  ACHIEVEMENTS.forEach(ach => {
    if (p.achievements[ach.id]) return;
    const val = getAchProgress(ach, ctx);
    if (val >= ach.target) {
      p.achievements[ach.id] = Date.now();
      addCoins(userKey, ach.reward, ach.reward);
      unlockedAny = true;
      logEvent('🏆', `открыл достижение «${ach.name}» (+${ach.reward} 🪙, +${ach.reward} XP)!`);
      if (!silent && userKey === activeUser) {
        playSound('win');
        toast(`🏆 Ачивка: ${ach.name} (+${ach.reward} 🪙)!`);
      }
    }
  });
  return unlockedAny;
}

function renderShowcaseSlot(item, emptyLabel, isGame, canEdit) {
  if (!item) {
    return `<div class="showcase-slot empty" ${canEdit ? 'onclick="openProfileEditModal()"' : ''}><span>＋</span><span>${emptyLabel}</span></div>`;
  }
  const rating = item.userRating ? `★ ${item.userRating}/10` : (item.extRating ? `★ ${item.extRating}` : '');
  const posterCls = isGame ? 'showcase-poster game-wide' : 'showcase-poster';
  return `
    <div class="showcase-slot">
      ${item.poster ? `<img src="${esc(item.poster)}" class="${posterCls}" alt="">` : `<div class="${posterCls}">${typeIcon(item.type)}</div>`}
      <div class="showcase-caption" title="${esc(item.title)}">${esc(item.title)}</div>
      <div class="showcase-meta"><span>${item.year || TYPE_META[item.type]?.label || ''}</span><span>${rating}</span></div>
    </div>`;
}

function renderProfile() {
  const uKey = viewedUserKey();
  const u = USERS[uKey];
  const p = viewedProfilePlayer();
  const isMe = !viewingFriendProfile;
  const ctx = computeUserStats(uKey);
  const rank = getRankInfo(p.xp || 0);
  const curRankMin = RANKS[rank.idx]?.xp || 0;
  const nextRank = RANKS[rank.idx + 1] || null;
  const rankPct = nextRank ? Math.min(100, Math.round(((rank.curXp - curRankMin) / Math.max(1, nextRank.xp - curRankMin)) * 100)) : 100;
  const achUnlocked = Object.keys(p.achievements || {}).length;
  const avatarUrl = state.steamAvatars?.[uKey] || '';

  const gameMax = getGameShowcaseCount(p);
  const mediaMax = getMediaShowcaseCount(p);

  const topActions = document.getElementById('profileTopActions');
  topActions.innerHTML = `
    <button class="small" onclick="openAchievementsModal('${uKey}')">🏆 Достижения (${achUnlocked}/${ACHIEVEMENTS.length})</button>
    ${isMe ? `<button class="small primary" onclick="openProfileEditModal()">⚙️ Настроить витрины</button>` : ''}
  `;

  const favGames = (p.profile?.favGames || []).slice(0, gameMax);
  const gameSlotsHtml = Array.from({ length: gameMax }, (_, i) => renderShowcaseSlot(favGames[i], 'Любимая игра', true, isMe)).join('');

  const mediaMode = p.profile?.mediaMode || 'recent';
  let mediaItems = [];
  if (mediaMode === 'fav') {
    mediaItems = (p.profile?.favMedia || []).slice(0, mediaMax);
  } else {
    mediaItems = state.diary
      .filter(d => d.type !== 'game' && d.users?.[uKey]?.status === 'done')
      .slice(0, mediaMax)
      .map(d => ({
        id: d.id, type: d.type, title: d.title, year: d.year, poster: d.poster,
        extRating: d.extRating, userRating: d.users[uKey].rating
      }));
  }
  const mediaSlotsHtml = Array.from({ length: mediaMax }, (_, i) =>
    renderShowcaseSlot(mediaItems[i], mediaMode === 'fav' ? 'Любимый тайтл' : 'Пока пусто', false, isMe)
  ).join('');

  const recentFeed = state.feed.filter(f => f.user === uKey).slice(0, 6);

  document.getElementById('profileContent').innerHTML = `
    <div class="profile-hero">
      <div class="profile-avatar ${uKey}">
        ${avatarUrl ? `<img src="${esc(avatarUrl)}" alt="">` : u.emoji}
      </div>
      <div class="profile-identity">
        <div class="profile-name" style="color:${u.color};">${u.emoji} ${u.name}</div>
        <div class="profile-rank-title">💩 ${esc(rank.name)}</div>
        <div class="xp-bar-wrap">
          <div class="xp-bar-head">
            <span>🪙 ${p.coins || 0} • ${rank.curXp} XP</span>
            <span>${nextRank ? `До «${esc(nextRank.name)}»: ${nextRank.xp - rank.curXp} XP` : 'MAX ранг 👑'}</span>
          </div>
          <div class="xp-bar-track"><div class="xp-bar-fill" style="width:${rankPct}%;"></div></div>
        </div>
      </div>
      <div class="profile-trophy-box" onclick="openAchievementsModal('${uKey}')">
        <div class="t-icon">🏆</div>
        <div class="t-count">${achUnlocked} / ${ACHIEVEMENTS.length}</div>
        <div class="t-sub">Достижения →</div>
      </div>
    </div>

    <div class="profile-stats-4">
      <div class="p-stat-card"><div class="ps-icon">✅</div><div class="ps-val">${ctx.allDone.length}</div><div class="ps-lbl">Закрыто</div></div>
      <div class="p-stat-card"><div class="ps-icon">🚽</div><div class="ps-val">${ctx.droppedCnt}</div><div class="ps-lbl">Слито</div></div>
      <div class="p-stat-card"><div class="ps-icon">⏱️</div><div class="ps-val">${Math.round(ctx.totalHours)} ч.</div><div class="ps-lbl">Наиграно / насмотрено</div></div>
      <div class="p-stat-card"><div class="ps-icon">🎰</div><div class="ps-val">${ctx.wonBets}</div><div class="ps-lbl">Ставок зашло</div></div>
    </div>

    <div class="grid-even" style="margin-bottom:16px;">
      <div class="card">
        <h2><span>🎮 Любимые игры (${gameMax})</span></h2>
        <div class="showcase-grid-4">${gameSlotsHtml}</div>
      </div>

      <div class="card">
        <h2>
          <span>${mediaMode === 'fav' ? `⭐ Любимое кино / сериалы (${mediaMax})` : `🕒 Последние завершённые (${mediaMax})`}</span>
          ${isMe ? `<button class="small" onclick="toggleProfileMediaModeQuick()">${mediaMode === 'fav' ? '→ Последние' : '→ Любимые'}</button>` : ''}
        </h2>
        <div class="showcase-grid-4">${mediaSlotsHtml}</div>
      </div>
    </div>

    <div class="card">
      <h2><span>📜 Последняя активность ${u.name}</span></h2>
      <div class="col" style="gap:6px;">
        ${recentFeed.map(f => `
          <div class="wheel-item">
            <span>${f.icon} ${esc(f.text)}</span>
            <span class="muted" style="font-size:11px;">${relTime(f.ts)}</span>
          </div>`).join('') || '<p class="muted">Активности пока нет</p>'}
      </div>
    </div>
  `;
}

function toggleProfileMediaModeQuick() {
  const p = me();
  if (!p.profile) p.profile = { favGames: [], mediaMode: 'recent', favMedia: [], extraGames: 0, extraMovies: 0 };
  p.profile.mediaMode = p.profile.mediaMode === 'fav' ? 'recent' : 'fav';
  saveMyPlayer();
  renderProfile();
}

function setAchFilter(f, btn) {
  achFilter = f;
  document.querySelectorAll('#achievementsModal .pill-filter').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  openAchievementsModal(achTargetUserKey || viewedUserKey(), true);
}

function openAchievementsModal(userKey, keepModalOpen = false) {
  const uKey = userKey || viewedUserKey();
  achTargetUserKey = uKey;
  const u = USERS[uKey];
  const p = state.players[uKey];
  const ctx = computeUserStats(uKey);
  const unlocked = p.achievements || {};
  const cnt = Object.keys(unlocked).length;

  document.getElementById('achModalTitle').textContent = `🏆 Достижения ${u.name} (${cnt} / ${ACHIEVEMENTS.length})`;
  const list = ACHIEVEMENTS.filter(ach => {
    if (achFilter === 'unlocked') return Boolean(unlocked[ach.id]);
    if (achFilter === 'locked') return !unlocked[ach.id];
    return true;
  });

  document.getElementById('achModalGrid').innerHTML = list.map(ach => {
    const ts = unlocked[ach.id];
    const cur = Math.min(getAchProgress(ach, ctx), ach.target);
    return `
      <div class="ach-card ${ts ? 'unlocked' : ''}">
        <div class="ach-head">
          <div class="ach-icon">${ach.icon}</div>
          <div style="min-width:0;flex:1;">
            <div class="ach-title">${esc(ach.name)}</div>
            <div class="ach-desc">${esc(ach.desc)}</div>
          </div>
        </div>
        <div class="row" style="justify-content:space-between;font-size:11.5px;margin-top:auto;">
          <span style="color:${ts ? 'var(--dimas)' : 'var(--muted)'};">${ts ? `✅ ${fmtDate(ts)}` : `${cur} / ${ach.target}`}</span>
          <span class="tag" style="${ts ? 'color:var(--gold);border-color:var(--gold);' : ''}">+${ach.reward} 🪙 / XP</span>
        </div>
      </div>`;
  }).join('') || '<p class="muted" style="padding:16px;">В этой категории пока пусто.</p>';
  if (!keepModalOpen) openModal('achievementsModal');
}

/* ===================== PROFILE SHOWCASE EDITOR (DYNAMIC SLOTS) ===================== */
let peDraftGames = [];
let peDraftMedia = [];

function openProfileEditModal() {
  const p = me();
  const gameMax = getGameShowcaseCount(p);
  const mediaMax = getMediaShowcaseCount(p);
  peDraftGames = Array.from({ length: gameMax }, (_, i) => p.profile?.favGames?.[i] ? { ...p.profile.favGames[i] } : null);
  peDraftMedia = Array.from({ length: mediaMax }, (_, i) => p.profile?.favMedia?.[i] ? { ...p.profile.favMedia[i] } : null);
  document.getElementById('peGamesHeader').textContent = `🎮 Любимые игры (${gameMax} слотов — через поиск или из Дневника)`;
  document.getElementById('peMediaFavOpt').textContent = `⭐ ${mediaMax} любимых (вручную)`;
  document.getElementById('peMediaMode').value = p.profile?.mediaMode || 'recent';
  renderProfileEditSlots();
  toggleProfileMediaModeUI();
  openModal('profileEditModal');
}

function toggleProfileMediaModeUI() {
  const mode = document.getElementById('peMediaMode').value;
  document.getElementById('peMediaSlots').style.display = mode === 'fav' ? 'flex' : 'none';
}

function renderProfileEditSlots() {
  const gBox = document.getElementById('peGamesSlots');
  gBox.innerHTML = peDraftGames.map((it, idx) => `
    <div class="row" style="gap:6px;">
      <div style="position:relative;flex:1;">
        <input id="peGameInp_${idx}" value="${esc(it?.title || '')}" placeholder="Игра #${idx+1} (начни вводить...)" oninput="onPeSearch('game',${idx},this.value)" style="width:100%;">
        <div id="peGameAc_${idx}" class="ac-list"></div>
      </div>
      ${it ? `<button type="button" class="small danger" onclick="peDraftGames[${idx}]=null;renderProfileEditSlots();">✕</button>` : ''}
    </div>`).join('');

  const mBox = document.getElementById('peMediaSlots');
  mBox.innerHTML = peDraftMedia.map((it, idx) => `
    <div class="row" style="gap:6px;">
      <div style="position:relative;flex:1;">
        <input id="peMediaInp_${idx}" value="${esc(it?.title || '')}" placeholder="Фильм/Сериал/Аниме #${idx+1}..." oninput="onPeSearch('movie',${idx},this.value)" style="width:100%;">
        <div id="peMediaAc_${idx}" class="ac-list"></div>
      </div>
      ${it ? `<button type="button" class="small danger" onclick="peDraftMedia[${idx}]=null;renderProfileEditSlots();">✕</button>` : ''}
    </div>`).join('');
}

let peTimers = {};
function onPeSearch(kind, idx, val) {
  const key = kind + '_' + idx;
  clearTimeout(peTimers[key]);
  const acEl = document.getElementById(kind === 'game' ? `peGameAc_${idx}` : `peMediaAc_${idx}`);
  if (!acEl) return;
  if (val.trim().length < 2) { acEl.classList.remove('open'); return; }
  peTimers[key] = setTimeout(async () => {
    let items = [];
    if (kind === 'game') {
      items = await searchMedia(val, 'game');
    } else {
      const [m, s] = await Promise.all([searchMedia(val, 'movie'), searchMedia(val, 'series')]);
      items = [...m.slice(0, 4), ...s.slice(0, 4)];
    }
    if (!items.length) { acEl.classList.remove('open'); return; }
    acEl.innerHTML = items.map((it, i) => `
      <div class="ac-item" data-i="${i}">
        ${it.poster ? `<img src="${esc(it.poster)}">` : `<div class="poster-sm">${typeIcon(it.type)}</div>`}
        <div style="min-width:0;flex:1;">
          <div style="font-weight:700;font-size:12.5px;">${esc(it.title)}</div>
          <div class="muted" style="font-size:11px;">${typeIcon(it.type)} ${it.year || ''}</div>
        </div>
      </div>`).join('');
    acEl.querySelectorAll('.ac-item').forEach(el => {
      el.onclick = () => {
        const picked = items[+el.dataset.i];
        if (kind === 'game') peDraftGames[idx] = picked;
        else peDraftMedia[idx] = picked;
        acEl.classList.remove('open');
        renderProfileEditSlots();
      };
    });
    acEl.classList.add('open');
  }, 280);
}

function saveProfileEdit() {
  const p = me();
  if (!p.profile) p.profile = { favGames: [], mediaMode: 'recent', favMedia: [], extraGames: 0, extraMovies: 0 };
  p.profile.favGames = peDraftGames.filter(Boolean);
  p.profile.favMedia = peDraftMedia.filter(Boolean);
  p.profile.mediaMode = document.getElementById('peMediaMode').value;
  saveMyPlayer();
  closeModal('profileEditModal');
  renderProfile();
  toast('⚙️ Витрины профиля сохранены!');
}
