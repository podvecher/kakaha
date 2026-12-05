/* ===================== PROFILE & ACHIEVEMENTS (STAGE 3) ===================== */

let viewingFriendProfile = false;
let achModalUser = 'dimas';
let achFilter = 'all';

function setProfileViewer(isFriend) {
  viewingFriendProfile = isFriend;
  document.getElementById('btnProfMy').classList.toggle('active', !isFriend);
  document.getElementById('btnProfFriend').classList.toggle('active', isFriend);
  renderProfile();
}

function buildAchievementContext(uKey) {
  const fk = uKey === 'dimas' ? 'leha' : 'dimas';
  const allEntries = [];
  const allDone = [];
  let coopSameDay = 0;

  state.diary.forEach(d => {
    const u = d.users && d.users[uKey];
    if (!u) return;
    const hrs = getEffectiveHours(d, uKey, u);
    const rec = { d, u, hrs };
    allEntries.push(rec);
    if (u.status === 'done') {
      allDone.push(rec);
      const fu = d.users && d.users[fk];
      if (d.type === 'game' && u.coop && fu && fu.coop && fu.status === 'done') {
        if (sameCalendarDay(u.completedAt || u.updatedAt, fu.completedAt || fu.updatedAt)) {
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

  return {
    allEntries, allDone, movies, games, series, anime, watchables,
    platinums, totalHours, coopSameDay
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
      logEvent('🏆', `выбил достижение «${ach.name}» (+${ach.reward} 🪙)`);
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

  // Top action buttons
  const topAct = document.getElementById('profileTopActions');
  if (isMe) {
    topAct.innerHTML = `<button class="small primary" onclick="openProfileEditModal()">⚙️ Настроить витрины</button>`;
  } else {
    topAct.innerHTML = `
      <button class="small" onclick="openSendMediaModal('image')">🖼️ Картинка (15🪙)</button>
      <button class="small" onclick="openSendMediaModal('screamer')">👻 Скример (150🪙)</button>
      <button class="small primary" onclick="openMandatoryDropModal()">📌 Приказ (150🪙)</button>`;
  }

  // Build 4 favorite games
  const profCfg = p.profile || { favGames: [], mediaMode: 'recent', favMedia: [] };
  const favGames = (profCfg.favGames || []).slice(0, 4).map(id => state.diary.find(d => d.id === id)).filter(Boolean);

  // Build 4 right-showcase media items
  let rightItems = [];
  let rightTitle = '🎬 Недавно просмотренное';
  if (profCfg.mediaMode === 'fav') {
    rightTitle = '⭐ Любимое (Кино / Сериалы / Аниме)';
    rightItems = (profCfg.favMedia || []).slice(0, 4).map(id => state.diary.find(d => d.id === id)).filter(Boolean);
  } else {
    rightItems = [...ctx.watchables]
      .sort((a, b) => (b.u.completedAt || b.u.updatedAt || 0) - (a.u.completedAt || a.u.updatedAt || 0))
      .slice(0, 4)
      .map(x => x.d);
  }

  const renderShowcaseSlots = (items, isGame) => {
    let html = '';
    for (let i = 0; i < 4; i++) {
      const it = items[i];
      if (!it) {
        html += `<div class="showcase-slot empty" ${isMe ? 'onclick="openProfileEditModal()"' : ''}>${isMe ? '+ Выбрать слот' : 'Пусто'}</div>`;
      } else {
        const uRec = it.users?.[uKey];
        const rTxt = uRec?.rating ? `★ ${uRec.rating}` : '';
        const hTxt = isGame ? fmtHoursNum(getEffectiveHours(it, uKey, uRec)) : (it.year || '');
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

      <div class="profile-trophy-box" onclick="openAchievementsModal('${uKey}')" title="Открыть все 44 достижения">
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
        <div class="showcase-grid-4">${renderShowcaseSlots(favGames, true)}</div>
      </div>

      <div class="card">
        <h2>
          <span>${rightTitle}</span>
          ${isMe ? `<button class="small" onclick="openProfileEditModal()">✏️</button>` : ''}
        </h2>
        <div class="showcase-grid-4">${renderShowcaseSlots(rightItems, false)}</div>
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
    const cur = unlocked ? ach.target : Math.min(ach.target, ach.calc(ctx));
    const pct = Math.min(100, Math.round((cur / ach.target) * 100));
    return { ach, unlocked, cur, pct, ts: unlockedMap[ach.id]?.ts || 0 };
  });

  if (achFilter === 'unlocked') list = list.filter(x => x.unlocked);
  else if (achFilter === 'locked') list = list.filter(x => !x.unlocked);

  // Unlocked first, then highest progress
  list.sort((a, b) => (b.unlocked - a.unlocked) || (b.pct - a.pct));

  const grid = document.getElementById('achModalGrid');
  if (!list.length) {
    grid.innerHTML = '<p class="muted" style="grid-column:1/-1;text-align:center;padding:24px;">В этой категории пока пусто.</p>';
    return;
  }

  grid.innerHTML = list.map(x => `
    <div class="ach-card ${x.unlocked ? 'unlocked' : ''}">
      <div class="ach-head">
        <div class="ach-icon">${x.ach.icon}</div>
        <div style="min-width:0;flex:1;">
          <div class="ach-title">${esc(x.ach.name)}</div>
          <div class="ach-desc">${esc(x.ach.desc)}</div>
        </div>
      </div>
      <div class="ach-prog-track"><div class="ach-prog-fill" style="width:${x.pct}%;"></div></div>
      <div class="ach-foot">
        <span>${x.unlocked ? `✅ ${fmtDate(x.ts)}` : `${x.cur} / ${x.ach.target}`}</span>
        <span style="color:var(--gold);font-weight:700;">+${x.ach.reward} 🪙</span>
      </div>
    </div>
  `).join('');
}

/* ===================== PROFILE SHOWCASE EDITOR ===================== */
function openProfileEditModal() {
  const p = me();
  if (!p.profile) p.profile = { favGames: [], mediaMode: 'recent', favMedia: [] };

  const myGames = state.diary.filter(d => d.type === 'game' && d.users?.[activeUser]);
  const myMedia = state.diary.filter(d => d.type !== 'game' && d.users?.[activeUser]);

  const makeSelect = (id, list, selectedId) => `
    <select id="${id}" style="width:100%;font-size:13px;">
      <option value="">— Пустой слот —</option>
      ${list.map(d => `<option value="${esc(d.id)}" ${d.id === selectedId ? 'selected' : ''}>${typeIcon(d.type)} ${esc(d.title)}</option>`).join('')}
    </select>`;

  document.getElementById('peGamesSlots').innerHTML = [0,1,2,3].map(i =>
    makeSelect('peGame_' + i, myGames, (p.profile.favGames || [])[i] || '')
  ).join('');

  document.getElementById('peMediaMode').value = p.profile.mediaMode || 'recent';
  document.getElementById('peMediaSlots').innerHTML = [0,1,2,3].map(i =>
    makeSelect('peMedia_' + i, myMedia, (p.profile.favMedia || [])[i] || '')
  ).join('');

  toggleProfileMediaModeUI();
  openModal('profileEditModal');
}

function toggleProfileMediaModeUI() {
  const mode = document.getElementById('peMediaMode').value;
  document.getElementById('peMediaSlots').style.display = mode === 'fav' ? 'flex' : 'none';
}

function saveProfileEdit() {
  const p = me();
  const favGames = [0,1,2,3].map(i => document.getElementById('peGame_' + i).value).filter(Boolean);
  const mediaMode = document.getElementById('peMediaMode').value;
  const favMedia = [0,1,2,3].map(i => document.getElementById('peMedia_' + i).value).filter(Boolean);

  p.profile = { favGames, mediaMode, favMedia };
  saveMyPlayer();
  closeModal('profileEditModal');
  renderProfile();
  toast('✅ Витрины профиля сохранены!');
}
