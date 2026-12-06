/* ===================== KAKAHA PROFILE & ACHIEVEMENTS MODULE (v3.6) ===================== */

let achFilter = 'all';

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
  const entries = state.diary.filter(d => d.users && d.users[userKey]);
  const movies = entries.filter(d => d.type === 'movie');
  const games = entries.filter(d => d.type === 'game');
  const series = entries.filter(d => d.type === 'series');
  const anime = entries.filter(d => d.type === 'anime');
  const doneAll = entries.filter(d => d.users[userKey].status === 'done');
  const droppedAll = entries.filter(d => d.users[userKey].status === 'dropped');
  const ratedAll = entries.filter(d => d.users[userKey].rating);

  const fk = userKey === 'dimas' ? 'leha' : 'dimas';
  const sharedDone = state.diary.filter(d => d.users?.[userKey]?.status === 'done' && d.users?.[fk]?.status === 'done');
  const sharedRated = state.diary.filter(d => d.users?.[userKey]?.rating && d.users?.[fk]?.rating);
  const wonBets = (state.bets || []).filter(b => b.bettor === userKey && b.status === 'won');

  const totalHours = entries.reduce((s, d) => s + (Number(d.users[userKey].hours) || 0), 0);
  const longestGame = games.filter(d => d.users[userKey].status === 'done').reduce((mx, d) => Math.max(mx, Number(d.users[userKey].hours) || 0), 0);
  const longestSeries = entries.filter(d => (d.type === 'series' || d.type === 'anime') && d.users[userKey].status === 'done')
    .reduce((mx, d) => Math.max(mx, Number(d.users[userKey].hours) || 0), 0);

  return { entries, movies, games, series, anime, doneAll, droppedAll, ratedAll, sharedDone, sharedRated, wonBets, totalHours, longestGame, longestSeries };
}

function getAchProgressText(ach, ctx) {
  const raw = ach.calc(ctx);
  if (ach.bool) return raw >= 1 ? 'Выполнено ✅' : 'Не открыто';
  const cur = Math.min(raw, ach.goal);
  return `${cur} / ${ach.goal}`;
}

function checkAchievementsForUser(userKey, silent = false) {
  const p = state.players[userKey];
  if (!p) return false;
  if (!p.achievements || typeof p.achievements !== 'object') p.achievements = {};
  const ctx = computeUserStats(userKey);
  let unlockedAny = false;

  ACHIEVEMENTS.forEach(ach => {
    if (p.achievements[ach.id]) return;
    const val = ach.calc(ctx);
    const ok = ach.bool ? val >= 1 : val >= ach.goal;
    if (ok) {
      p.achievements[ach.id] = Date.now();
      p.xp = (p.xp || 0) + ach.xp;
      unlockedAny = true;
      logEvent('🏆', `открыл достижение «${ach.title}» (+${ach.xp} XP)!`);
      if (!silent && userKey === activeUser) {
        playSound('win');
        toast(`🏆 Новая ачивка: ${ach.title} (+${ach.xp} XP)!`);
      }
    }
  });
  return unlockedAny;
}

function renderShowcaseCard(item, emptyLabel) {
  if (!item) {
    return `<div class="showcase-slot empty"><span>＋</span><span style="font-size:11px;">${emptyLabel}</span></div>`;
  }
  const rating = item.userRating ? `★ ${item.userRating}/10` : (item.extRating ? `★ ${item.extRating}` : '');
  const sub = [item.year, rating].filter(Boolean).join(' • ');
  return `
    <div class="showcase-slot">
      ${item.poster ? `<img src="${esc(item.poster)}" alt="">` : `<div class="sc-fallback">${typeIcon(item.type)}</div>`}
      <div class="sc-overlay">
        <div class="sc-title">${esc(item.title)}</div>
        <div class="sc-sub">${sub || TYPE_META[item.type]?.label || ''}</div>
      </div>
    </div>`;
}

function renderProfile() {
  const uKey = viewedUserKey();
  const u = USERS[uKey];
  const p = viewedProfilePlayer();
  const isMe = !viewingFriendProfile;
  const ctx = computeUserStats(uKey);
  const rank = getRankInfo(p.xp || 0);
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
  const gameSlotsHtml = Array.from({ length: gameMax }, (_, i) => renderShowcaseCard(favGames[i], 'Любимая игра')).join('');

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
    renderShowcaseCard(mediaItems[i], mediaMode === 'fav' ? 'Любимый тайтл' : 'Пока пусто')
  ).join('');

  const recentFeed = state.feed.filter(f => f.user === uKey).slice(0, 6);

  document.getElementById('profileContent').innerHTML = `
    <div class="col" style="gap:16px;">
      <div class="profile-hero" style="border-color:${u.color}55;">
        <div class="row" style="justify-content:space-between;align-items:flex-start;">
          <div class="row" style="gap:16px;align-items:center;">
            ${avatarUrl
              ? `<img src="${esc(avatarUrl)}" class="profile-avatar" style="border-color:${u.color};">`
              : `<div class="profile-avatar-fallback" style="border-color:${u.color};color:${u.color};">${u.emoji}</div>`}
            <div class="col" style="gap:6px;">
              <div class="row" style="gap:8px;">
                <span style="font-size:24px;font-weight:900;color:${u.color};">${u.name}</span>
                <span class="rank-pill">${esc(rank.name)}</span>
              </div>
              <div class="muted" style="font-size:13px;">
                Баланс: <b style="color:var(--gold);">🪙 ${p.coins || 0}</b> •
                Опыт: <b>${p.xp || 0} XP</b> •
                Ачивки: <b style="color:var(--accent);">${achUnlocked}/${ACHIEVEMENTS.length}</b>
              </div>
              <div style="max-width:340px;">
                <div class="xp-bar"><div class="xp-fill" style="width:${rank.pct}%;"></div></div>
                <div class="muted" style="font-size:11px;margin-top:3px;">${rank.next ? `До ранга «${rank.next.name}»: ${rank.next.min - (p.xp || 0)} XP` : 'Максимальный ранг достигнут! 👑'}</div>
              </div>
            </div>
          </div>

          <div class="profile-kpis">
            <div class="pkpi"><b>${ctx.doneAll.length}</b><span>Пройдено</span></div>
            <div class="pkpi"><b>${ctx.droppedAll.length}</b><span>Слито</span></div>
            <div class="pkpi"><b>${Math.round(ctx.totalHours)} ч.</b><span>Наиграно/насмотрено</span></div>
            <div class="pkpi"><b>${ctx.wonBets.length}</b><span>Ставок зашло</span></div>
          </div>
        </div>
      </div>

      <div class="grid-even">
        <div class="card">
          <h2><span>🎮 Любимые игры (${gameMax})</span></h2>
          <div class="showcase-grid">${gameSlotsHtml}</div>
        </div>

        <div class="card">
          <h2>
            <span>${mediaMode === 'fav' ? `⭐ Любимое кино / сериалы (${mediaMax})` : `🕒 Последние завершённые (${mediaMax})`}</span>
            ${isMe ? `<button class="small" onclick="toggleProfileMediaModeQuick()">${mediaMode === 'fav' ? '→ Последние' : '→ Любимые'}</button>` : ''}
          </h2>
          <div class="showcase-grid">${mediaSlotsHtml}</div>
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

let achTargetUserKey = null;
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

  document.getElementById('achModalTitle').textContent = `🏆 Достижения ${u.name} (${cnt}/${ACHIEVEMENTS.length})`;
  const list = ACHIEVEMENTS.filter(ach => {
    if (achFilter === 'unlocked') return Boolean(unlocked[ach.id]);
    if (achFilter === 'locked') return !unlocked[ach.id];
    return true;
  });

  document.getElementById('achModalGrid').innerHTML = list.map(ach => {
    const ts = unlocked[ach.id];
    const prog = getAchProgressText(ach, ctx);
    return `
      <div class="ach-card ${ts ? 'unlocked' : 'locked'}">
        <div class="ach-ico">${ach.icon}</div>
        <div style="min-width:0;flex:1;">
          <div class="row" style="justify-content:space-between;">
            <b>${esc(ach.title)}</b>
            <span class="tag" style="${ts ? 'color:var(--gold);border-color:var(--gold);' : ''}">+${ach.xp} XP</span>
          </div>
          <div class="muted" style="font-size:12px;margin-top:2px;">${esc(ach.desc)}</div>
          <div style="font-size:11.5px;margin-top:4px;color:${ts ? 'var(--dimas)' : 'var(--muted)'};">
            ${ts ? `Открыто ${fmtDate(ts)}` : `Прогресс: ${prog}`}
          </div>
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
