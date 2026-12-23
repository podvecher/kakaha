/* ===================== KAKAHA DIARY MODULE (v3.2) ===================== */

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
  if (status === 'done' && typeof checkMarathonsOnDiaryDone === 'function') checkMarathonsOnDiaryDone(activeUser, d);
  checkAndAwardAchievements(activeUser);
  const friendAch = (type === 'game' && status === 'done' && coop) ? checkAndAwardAchievements(friendKey(), true) : 0;

  const uDone = d.users[activeUser];
  const effHrs = getEffectiveHours(d, activeUser, uDone);
  const hrsSuffix = (status === 'done' && effHrs) ? ` • ⏱️ ${fmtHoursNum(effHrs)}` : '';
  const coinSuffix = (status === 'done' && uDone?.rewardAmount) ? ` (+${uDone.rewardAmount} 🪙)` : '';
  logEvent(
    status === 'dropped' ? '🚽' : (platinum ? '🏆' : (status === 'done' ? '✅' : '⭐')),
    `${status === 'dropped' ? 'слил' : (status === 'done' ? 'закрыл' : 'добавил')} «${media.title}»${rating ? ` — ${rating}/10` : ''}${hrsSuffix}${coinSuffix}`
  );
  if (state.feed[0]) {
    state.feed[0].diaryId = d.id;
    state.feed[0].feedKind = status === 'done' ? 'close' : status;
  }
  closeModal('diaryAddModal');
  const patch = { diary: state.diary, feed: state.feed, ['players/' + activeUser]: me() };
  if (betsChanged || friendAch > 0) {
    if (betsChanged) patch.bets = state.bets;
    patch['players/' + friendKey()] = friendPlayer();
  }
  savePaths(patch);
  renderAll();
  if (status === 'done') openRoosterCongrats(d, uDone, uDone?.rewardAmount || 0);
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
  } else {
    if (!existing.poster && media.poster) existing.poster = media.poster;
    if (!existing.url && media.url) existing.url = media.url;
    if (!existing.desc && media.desc) existing.desc = media.desc;
    if (!existing.year && media.year) existing.year = media.year;
    if (!existing.origTitle && media.origTitle) existing.origTitle = media.origTitle;
    if (!existing.tmdbId && media.tmdbId) existing.tmdbId = media.tmdbId;
    if ((!existing.genres || !existing.genres.length) && Array.isArray(media.genres) && media.genres.length) existing.genres = media.genres;
    if ((!existing.countries || !existing.countries.length) && Array.isArray(media.countries) && media.countries.length) existing.countries = media.countries;
    if (!existing.runtime && media.runtime) existing.runtime = media.runtime;
    if (!existing.episodes && media.episodes) existing.episodes = media.episodes;
    if (!existing.extRating && media.extRating) existing.extRating = media.extRating;
  }
  const prev = existing.users[userKey] || {};
  existing.users[userKey] = { ...prev, ...entryData, updatedAt: Date.now() };
  return existing;
}

let diaryViewMode = localStorage.getItem('kakaha_diary_view') || 'list';

function setDiaryView(mode) {
  diaryViewMode = mode === 'grid' ? 'grid' : 'list';
  localStorage.setItem('kakaha_diary_view', diaryViewMode);
  renderDiary();
}

function setDiaryFilter(f, btn) {
  diaryFilter = f;
  document.querySelectorAll('#tab-diary .pill-filter').forEach(b => b.classList.remove('active'));
  btn.classList.add('active'); renderDiary();
}
function statusEmoji(st) { return st === 'done' ? '✅' : (st === 'dropped' ? '🚽' : (st === 'techdrop' ? '🛠️' : '⏳')); }
function toggleDiaryExpand(id) { expandedDiaryId = expandedDiaryId === id ? null : id; renderDiary(); }

function ratingColorClass(r) {
  const n = Number(r);
  if (!n) return '';
  if (n >= 9) return 'r-gold';
  if (n >= 7) return 'r-good';
  if (n >= 5) return 'r-mid';
  return 'r-bad';
}

function estimateDiaryReward(d, uKey, data) {
  if (!data || data.status !== 'playing' || data.rewarded) return 0;
  const hrs = getEffectiveHours(d, uKey, data);
  const eps = Number(data.episodes || d.episodes) || 1;
  const { base, dropBonus } = calcBaseReward(d.type, hrs, eps);
  let total = data.fromEvent ? base : Math.round(base * 0.5);
  if (data.fromEvent && data.conditionCard?.mult > 1) total = Math.round(total * data.conditionCard.mult);
  if (d.type === 'game' && data.platinum) total += base;
  if (data.fromDrop) total += dropBonus;
  return total;
}

function getEffectiveHours(d, uKey, data) {
  if (data && data.hours !== '' && data.hours !== undefined && Number(data.hours) > 0) return Number(data.hours);
  if (d.type === 'game') { const st = findSteamGame(uKey, d); if (st && st.mins) return +(st.mins / 60).toFixed(1); }
  if (d.type === 'movie' && d.runtime) return +(d.runtime / 60).toFixed(1);
  if (d.type === 'series' || d.type === 'anime') {
    const eps = Number(data?.episodes || d.episodes) || 0;
    if (eps > 0) return +((eps * (d.type === 'anime' ? 24 : 45)) / 60).toFixed(1);
  }
  return 0;
}

function buildDiaryMetaLine(d, ud, ul) {
  const parts = [];
  if (d.year) parts.push(d.year);
  if (Array.isArray(d.genres) && d.genres.length) parts.push(d.genres.slice(0, 2).join(', '));
  const eps = Number(ud?.episodes || ul?.episodes || d.episodes) || 0;
  if ((d.type === 'series' || d.type === 'anime') && eps) parts.push(eps + ' сер.');
  else if (d.type === 'movie' && d.runtime) parts.push(d.runtime + ' мин');
  return parts.join(' · ');
}

function renderDiary() {
  const q = (document.getElementById('diarySearch').value || '').toLowerCase();
  const typeF = document.getElementById('diaryTypeFilter').value;
  const sort = document.getElementById('diarySort').value;

  const btnL = document.getElementById('btnDiaryList');
  const btnG = document.getElementById('btnDiaryGrid');
  if (btnL && btnG) {
    btnL.classList.toggle('active', diaryViewMode === 'list');
    btnG.classList.toggle('active', diaryViewMode === 'grid');
  }
  const cont = document.getElementById('diaryContainer');
  const thead = document.getElementById('diaryThead');
  if (cont) cont.classList.toggle('grid-mode', diaryViewMode === 'grid');
  if (thead) thead.style.display = diaryViewMode === 'grid' ? 'none' : '';

  let items = state.diary.map((d, idx) => ({ ...d, _idx: idx }));

  if (typeF !== 'all') items = items.filter(d => d.type === typeF);
  if (q) items = items.filter(d => d.title.toLowerCase().includes(q) || (d.users.dimas?.review||'').toLowerCase().includes(q) || (d.users.leha?.review||'').toLowerCase().includes(q));
  if (diaryFilter === 'dimas') items = items.filter(d => d.users.dimas);
  else if (diaryFilter === 'leha') items = items.filter(d => d.users.leha);
  else if (diaryFilter === 'shared') items = items.filter(d => d.users.dimas && d.users.leha);
  else if (diaryFilter === 'playing') items = items.filter(d => d.users.dimas?.status==='playing' || d.users.leha?.status==='playing');
  else if (diaryFilter === 'done') items = items.filter(d => d.users.dimas?.status==='done' || d.users.leha?.status==='done');
  else if (diaryFilter === 'dropped') items = items.filter(d => d.users.dimas?.status==='dropped' || d.users.leha?.status==='dropped');
  else if (diaryFilter === 'techdrop') items = items.filter(d => d.users.dimas?.status==='techdrop' || d.users.leha?.status==='techdrop');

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
  box.className = diaryViewMode === 'grid' ? 'diary-grid' : '';
  if (!items.length) {
    box.className = '';
    box.innerHTML = '<p class="muted" style="text-align:center;padding:28px;">Записей пока нет.</p>';
    return;
  }

  const buildRevBox = (d, uKey, data) => {
    const isMe = uKey === activeUser;
    const hrs = getEffectiveHours(d, uKey, data);
    const evTag = data?.fromEvent ? `<span class="event-tag">🎡 Ивент</span>` : '';
    const platTag = data?.platinum ? `<span class="plat-tag">🏆 Платина</span>` : '';
    const hrsTag = hrs ? `<span class="steam-hrs-tag">⏱️ ${fmtHoursNum(hrs)}</span>` : '';
    const estCoins = estimateDiaryReward(d, uKey, data);
    const estTag = estCoins ? `<span class="tag" style="color:var(--gold);border-color:rgba(251,191,36,.45);" title="Примерная награда при завершении">≈ +${estCoins} 🪙</span>` : '';

    const renderFriendReactionBadge = rec => {
      if (!rec || (!rec.reaction && !rec.reactionNote)) return '';
      const byKey = rec.reactionBy || friendKey();
      const byMeta = USERS[byKey] || { emoji: '💬', name: 'Друг', color: 'var(--accent)' };
      const ico = rec.reaction === 'like' ? '👍' : (rec.reaction === 'dislike' ? '👎' : (rec.reaction === 'grin' ? '😁' : '💬'));
      const bdCol = rec.reaction === 'like' ? 'rgba(74,222,128,.45)' : (rec.reaction === 'dislike' ? 'rgba(239,83,80,.45)' : (rec.reaction === 'grin' ? 'rgba(251,191,36,.5)' : 'var(--border)'));
      const bgCol = rec.reaction === 'like' ? 'rgba(74,222,128,.08)' : (rec.reaction === 'dislike' ? 'rgba(239,83,80,.08)' : (rec.reaction === 'grin' ? 'rgba(251,191,36,.10)' : 'var(--bg2)'));
      const defaultTxt = rec.reaction === 'grin' ? ' поугорал с твоей записи' : ' оценил твою запись';
      return `
        <div style="margin-top:8px;padding:6px 9px;border-radius:8px;border:1px solid ${bdCol};background:${bgCol};font-size:12px;">
          <span style="font-weight:700;color:${byMeta.color};">${ico} ${byMeta.name}</span>${rec.reactionNote ? `: «${esc(rec.reactionNote)}»` : defaultTxt}
        </div>`;
    };

    if (!isMe) {
      const rCls = ratingColorClass(data?.rating);
      const rKind = data?.reaction || '';
      const rNote = data?.reactionNote || '';
      const likeStyle = rKind === 'like' ? 'border-color:var(--dimas);background:rgba(74,222,128,.18);color:var(--dimas);' : '';
      const disStyle = rKind === 'dislike' ? 'border-color:var(--danger);background:rgba(239,83,80,.18);color:var(--danger);' : '';
      const grinStyle = rKind === 'grin' ? 'border-color:var(--gold);background:rgba(251,191,36,.18);color:var(--gold);' : '';
      const reactControls = data ? `
        <div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border);display:flex;flex-direction:column;gap:6px;">
          <div class="row" style="gap:5px;flex-wrap:nowrap;">
            <button type="button" class="small" style="${likeStyle}" onclick="toggleDiaryReaction(${d._idx},'${uKey}','like')" title="Лайк">👍</button>
            <button type="button" class="small" style="${disStyle}" onclick="toggleDiaryReaction(${d._idx},'${uKey}','dislike')" title="Дизлайк">👎</button>
            <button type="button" class="small" style="${grinStyle}" onclick="toggleDiaryReaction(${d._idx},'${uKey}','grin')" title="Поугорать / потроллить">😁</button>
            <input id="reactNote_${d._idx}" value="${esc(rNote)}" maxlength="180" placeholder="Коммент другу (напр. респект!)" style="flex:1;min-width:0;padding:4px 8px;font-size:12px;" onkeydown="if(event.key==='Enter'){event.preventDefault();saveDiaryReactionComment(${d._idx},'${uKey}');}">
            <button type="button" class="small primary" onclick="saveDiaryReactionComment(${d._idx},'${uKey}')" title="Отправить комментарий">💬</button>
          </div>
        </div>` : '';
      return `
        <div class="rev-box ${uKey}">
          <div style="font-weight:700;color:${USERS[uKey].color};margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
            <span>${USERS[uKey].emoji} ${USERS[uKey].name}</span>
            <div class="row" style="gap:5px;">${evTag}${platTag}${hrsTag}</div>
          </div>
          ${data ? `<div class="muted" style="margin-bottom:6px;font-size:12.5px;">Статус: <b>${statusEmoji(data.status)}</b> • Оценка: <b class="r-badge ${rCls}">${data.rating ? '★ ' + data.rating + '/10' : '—'}</b></div>${data.techDropReason ? `<div class="muted" style="font-size:12px;margin-bottom:4px;">🛠️ Техдроп: <b>${esc(data.techDropReason)}</b></div>` : ''}<div style="font-size:13px;white-space:pre-wrap;">${esc(data.review || 'Без заметки.')}</div>${reactControls}` : `<div class="muted">Ещё не трогал.</div>`}
        </div>`;
    }
    if (data?.status === 'techdrop') {
      return `
        <div class="rev-box ${uKey}">
          <div style="font-weight:700;color:${USERS[uKey].color};margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
            <span>${USERS[uKey].emoji} ${USERS[uKey].name} (твоя запись)</span>
            <span class="tag">🛠️ Техдроп (0 🪙)</span>
          </div>
          <div class="muted" style="font-size:12.5px;">Причина: <b>${esc(data.techDropReason || 'Технические проблемы')}</b></div>
          ${renderFriendReactionBadge(data)}
        </div>`;
    }
    const st = data?.status || 'done', rt = data?.rating || '', rv = data?.review || '';
    const hVal = data?.hours !== undefined && data?.hours !== '' ? data.hours : (hrs || '');
    const eVal = data?.episodes !== undefined && data?.episodes !== '' ? data.episodes : (d.episodes || '');
    return `
      <div class="rev-box ${uKey}">
        <div style="font-weight:700;color:${USERS[uKey].color};margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <span>${USERS[uKey].emoji} ${USERS[uKey].name} (твоя запись)</span>
          <div class="row" style="gap:5px;">${estTag}${evTag}${data?.conditionCard ? `<span class="tag">${esc(data.conditionCard.name)}</span>` : ''}</div>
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
          <button class="small primary" onclick="saveDiaryUserEdit(${d._idx})">💾</button>${st==='playing'?`<button type="button" class="small" onclick="openTechDropModal('${esc(d.id)}')" title="Технический дроп контракта без штрафа (0 🪙)">🛠️ Техдроп</button>`:""}
        </div>
        ${d.type==='game' ? `<div class="row" style="margin-bottom:6px;flex-wrap:wrap;">
          <label class="chk-pill" style="padding:3px 8px;font-size:11.5px;"><input type="checkbox" id="pl_${d._idx}" ${data?.platinum?'checked':''}> 🏆 Платина</label>
          <label class="chk-pill" style="padding:3px 8px;font-size:11.5px;"><input type="checkbox" id="cp_${d._idx}" ${data?.coop?'checked':''}> 🤝 Кооп</label>
          <label class="chk-pill" style="padding:3px 8px;font-size:11.5px;"><input type="checkbox" id="rl_${d._idx}" ${data?.roguelike?'checked':''}> 🎲 Рогалик</label>
          <label class="chk-pill" style="padding:3px 8px;font-size:11.5px;"><input type="checkbox" id="in_${d._idx}" ${data?.interactive?'checked':''}> 🎭 Интерактив</label>
        </div>` : ''}
        <textarea id="rv_${d._idx}" rows="2" style="width:100%;font-size:13px;" placeholder="Твои мысли...">${esc(rv)}</textarea>
        ${renderFriendReactionBadge(data)}
      </div>`;
  };

  const buildExpandedBody = (d, ud, ul) => {
    const metaLine = buildDiaryMetaLine(d, ud, ul);
    return `
      <div class="diary-body">
        <div class="diary-exp-hero">
          ${d.poster ? `<div class="diary-exp-bg" style="background-image:url('${esc(d.poster)}');"></div>` : ''}
          ${d.poster
            ? `<img src="${esc(d.poster)}" class="diary-exp-poster" alt="">`
            : `<div class="diary-exp-poster">${typeIcon(d.type)}</div>`}
          <div class="diary-exp-info">
            <div class="row" style="justify-content:space-between;align-items:flex-start;">
              <div>
                <div class="diary-exp-title">${typeIcon(d.type)} ${esc(d.title)}</div>
                ${metaLine ? `<div class="muted" style="font-size:12px;margin-top:2px;">${esc(metaLine)}</div>` : ''}
              </div>
              <button class="small" onclick="toggleDiaryExpand('${esc(d.id)}')" title="Свернуть">✕</button>
            </div>
            ${typeof getMarathonBadgeHtmlForItem === 'function' ? getMarathonBadgeHtmlForItem(activeUser, d) : ''}
            ${d.desc ? `<div class="diary-exp-desc">${esc(d.desc)}</div>` : ''}
            <div class="row" style="justify-content:space-between;margin-top:auto;padding-top:4px;">
              <div class="row">
                ${d.extRating ? `<span class="tag">База: ★ ${d.extRating}</span>` : ''}
                ${d.publisher ? `<span class="tag">🏢 ${esc(d.publisher)}</span>` : ''}
                ${d.url ? `<a href="${esc(d.url)}" target="_blank" class="tag">🔗 Карточка</a>` : ''}
                ${kinopoiskLinkTag(d)}${hltbLinkTag(d)}
                <button class="small" onclick="dumpDiaryToFriend(${d._idx})">📨 Вбросить другу</button>
              </div>
              ${d.users[activeUser] ? `<button class="small danger" onclick="deleteMyDiaryEntry(${d._idx})">🗑️ Удалить мою запись</button>` : ''}
            </div>
          </div>
        </div>
        <div class="dual-reviews">${buildRevBox(d, 'dimas', ud)}${buildRevBox(d, 'leha', ul)}</div>
      </div>`;
  };

  if (diaryViewMode === 'grid') {
    box.innerHTML = items.map(d => {
      const ud = d.users.dimas, ul = d.users.leha;
      const isOpen = expandedDiaryId === d.id;
      const isPlaying = ud?.status === 'playing' || ul?.status === 'playing';
      const diff = (ud?.rating && ul?.rating) ? Math.abs(ud.rating - ul.rating) : 0;
      const isDispute = diff >= 3;
      const hasEvent = Boolean(ud?.fromEvent || ul?.fromEvent);
      const hasPlat = Boolean(ud?.platinum || ul?.platinum);

      const tileR = (uKey, data) => {
        if (!data) return '';
        const rCls = ratingColorClass(data.rating);
        const rTxt = data.rating ? `<span class="r-badge ${rCls}">★${data.rating}</span>` : statusEmoji(data.status);
        return `<span class="diary-tile-r ${uKey}">${USERS[uKey].short}: ${rTxt}</span>`;
      };

      const leftBadges = [
        hasEvent ? '🎡' : '',
        hasPlat ? '🏆' : '',
        isPlaying ? '⏳' : ''
      ].filter(Boolean).join(' ');

      const tileHtml = `
        <div class="diary-tile ${isOpen ? 'active' : ''} ${isDispute ? 'is-dispute' : (isPlaying ? 'is-playing' : '')}" onclick="toggleDiaryExpand('${esc(d.id)}')">
          ${d.poster
            ? `<img src="${esc(d.poster)}" class="diary-tile-img" alt="${esc(d.title)}" loading="lazy">`
            : `<div class="diary-tile-fallback">${typeIcon(d.type)}</div>`}
          <div class="diary-tile-badges">
            ${leftBadges ? `<span class="diary-tile-badge-pill">${leftBadges}</span>` : `<span></span>`}
            ${isDispute ? `<span class="diary-tile-badge-pill" style="color:#ff8a80;border-color:var(--danger);">🔥Δ${diff}</span>` : `<span class="diary-tile-badge-pill">${typeIcon(d.type)}</span>`}
          </div>
          <div class="diary-tile-overlay">
            <div class="diary-tile-title">${esc(d.title)}</div>
            <div class="diary-tile-ratings">
              ${tileR('dimas', ud)}${tileR('leha', ul)}
            </div>
          </div>
        </div>`;

      return isOpen ? `${tileHtml}<div class="diary-grid-expand">${buildExpandedBody(d, ud, ul)}</div>` : tileHtml;
    }).join('');
    return;
  }

  // LIST MODE
  box.innerHTML = items.map(d => {
    const ud = d.users.dimas, ul = d.users.leha;
    const isOpen = expandedDiaryId === d.id;
    const lastTs = Math.max(ud?.updatedAt || 0, ul?.updatedAt || 0);
    const notePreview = d.users[activeUser]?.review || ud?.review || ul?.review || '';
    const isPlaying = ud?.status === 'playing' || ul?.status === 'playing';
    const diff = (ud?.rating && ul?.rating) ? Math.abs(ud.rating - ul.rating) : 0;
    const isDispute = diff >= 3;
    const hasEvent = Boolean(ud?.fromEvent || ul?.fromEvent);
    const hasPlat = Boolean(ud?.platinum || ul?.platinum);
    const metaLine = buildDiaryMetaLine(d, ud, ul);

    const diffBadge = isDispute
      ? `<span class="tag" style="color:#ff8a80;border-color:var(--danger);font-size:10px;">🔥Δ${diff}</span>` : '';

    const pill = (uKey, data) => {
      if (!data) return `<span class="u-pill empty">${USERS[uKey].short}: —</span>`;
      const hrs = getEffectiveHours(d, uKey, data);
      const rCls = ratingColorClass(data.rating);
      const rHtml = data.rating ? `<span class="r-badge ${rCls}">★${data.rating}</span>` : '';
      return `<span class="u-pill ${uKey} ${data.status==='dropped'?'dropped':''}">${USERS[uKey].short}: ${statusEmoji(data.status)} ${rHtml}${data.platinum?' 🏆':''}${hrs?' · '+fmtHoursNum(hrs):''}</span>`;
    };

    const rowCls = [
      isOpen ? 'open' : '',
      isDispute ? 'is-dispute' : (isPlaying ? 'is-playing' : '')
    ].filter(Boolean).join(' ');

    return `
      <div class="diary-row-wrap ${rowCls}">
        <div class="diary-row" onclick="toggleDiaryExpand('${esc(d.id)}')">
          <div class="d-title-cell">
            ${d.poster
              ? `<img src="${esc(d.poster)}" class="d-poster-thumb" alt="" loading="lazy">`
              : `<div class="d-poster-thumb">${typeIcon(d.type)}</div>`}
            <div class="d-title-stack">
              <div class="d-title-top">
                <span class="d-title-text" title="${esc(d.title)}">${esc(d.title)}</span>
                ${hasEvent ? `<span class="d-inline-badge" title="С колеса">🎡</span>` : ''}
                ${hasPlat ? `<span class="d-inline-badge" title="Платина">🏆</span>` : ''}
                ${diffBadge}
              </div>
              <div class="d-title-meta">${typeIcon(d.type)} ${metaLine ? esc(metaLine) : (TYPE_META[d.type]?.label || '')}</div>
            </div>
          </div>
          <div class="dual-pills">${pill('dimas', ud)}${pill('leha', ul)}</div>
          <div class="d-date-cell">${fmtDate(lastTs)}</div>
          <div class="d-note-cell">${notePreview ? esc(notePreview) : '<span style="opacity:.4">Нет заметки</span>'}</div>
        </div>
        ${isOpen ? buildExpandedBody(d, ud, ul) : ''}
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

  const wasRewarded = Boolean(prev.rewarded);
  settleDiaryEconomy(d, activeUser);
  const betsChanged = rtVal ? resolveBetsForDiary(d.id, activeUser, +rtVal) : false;
  if (st === 'done' && typeof checkMarathonsOnDiaryDone === 'function') checkMarathonsOnDiaryDone(activeUser, d);
  checkAndAwardAchievements(activeUser);
  const friendAch = (d.type === 'game' && st === 'done' && d.users[activeUser].coop) ? checkAndAwardAchievements(friendKey(), true) : 0;

  const uNow = d.users[activeUser];
  const effHrs = getEffectiveHours(d, activeUser, uNow);
  const justClosed = st === 'done' && prev.status !== 'done';
  const justPlat = plat && !prev.platinum;
  const hrsSuffix = (st === 'done' && effHrs) ? ` • ⏱️ ${fmtHoursNum(effHrs)}` : '';
  const freshCoins = (!wasRewarded && uNow?.rewarded && uNow?.rewardAmount) ? uNow.rewardAmount : 0;
  const coinSuffix = freshCoins ? ` (+${freshCoins} 🪙)` : '';
  let feedChanged = false;

  if (st === 'dropped' && prev.status !== 'dropped') {
    playSound('fart');
    logEvent('🚽', `слил в унитаз «${d.title}»`);
    if (state.feed[0]) { state.feed[0].diaryId = d.id; state.feed[0].feedKind = 'dropped'; }
    feedChanged = true;
  } else if (justClosed) {
    logEvent(plat ? '🏆' : '✅', `закрыл «${d.title}»${rtVal ? ` — ${rtVal}/10` : ''}${hrsSuffix}${coinSuffix}`);
    if (state.feed[0]) { state.feed[0].diaryId = d.id; state.feed[0].feedKind = 'close'; }
    feedChanged = true;
  } else if (justPlat) {
    logEvent('🏆', `выбил Платину в «${d.title}»${rtVal ? ` — ${rtVal}/10` : ''}${hrsSuffix}`);
    if (state.feed[0]) { state.feed[0].diaryId = d.id; state.feed[0].feedKind = 'plat'; }
    feedChanged = true;
  } else {
    // Coalesce recent edits (<=30 min) into existing feed item silently, otherwise skip feed spam
    const recent = (state.feed || []).find(f =>
      f && f.user === activeUser &&
      (Date.now() - (Number(f.ts) || 0)) <= 30 * 60 * 1000 &&
      (f.diaryId === d.id || (typeof f.text === 'string' && f.text.includes(`«${d.title}»`))) &&
      ['✅', '🏆', '⭐'].includes(f.icon)
    );
    if (recent) {
      const existingCoins = (uNow?.rewarded && uNow?.rewardAmount) ? ` (+${uNow.rewardAmount} 🪙)` : '';
      const verb = st === 'done' ? 'закрыл' : 'добавил';
      recent.icon = plat ? '🏆' : (st === 'done' ? '✅' : '⭐');
      recent.text = `${verb} «${d.title}»${rtVal ? ` — ${rtVal}/10` : ''}${hrsSuffix}${st === 'done' ? existingCoins : ''}`;
      feedChanged = true;
    }
    toast('💾 Изменения сохранены');
  }

  const patch = { diary: state.diary, ['players/' + activeUser]: me() };
  if (feedChanged) patch.feed = state.feed;
  if (betsChanged || friendAch > 0) {
    if (betsChanged) patch.bets = state.bets;
    patch['players/' + friendKey()] = friendPlayer();
  }
  savePaths(patch);
  renderAll();
  if (justClosed) openRoosterCongrats(d, uNow, freshCoins);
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

function toggleDiaryReaction(idx, targetUser, kind) {
  const d = state.diary[idx];
  const u = d?.users?.[targetUser];
  if (!d || !u || targetUser === activeUser) return;

  const noteEl = document.getElementById('reactNote_' + idx);
  const note = noteEl ? noteEl.value.trim().slice(0, 180) : (u.reactionNote || '');
  const nextKind = u.reaction === kind ? '' : kind;

  u.reaction = nextKind;
  u.reactionNote = note;
  u.reactionBy = (nextKind || note) ? activeUser : '';
  u.reactionTs = Date.now();

  if (nextKind) {
    const ico = nextKind === 'like' ? '👍' : (nextKind === 'dislike' ? '👎' : '😁');
    const verb = nextKind === 'like' ? 'лайкнул запись' : (nextKind === 'dislike' ? 'дизлайкнул запись' : 'поугорал с записи');
    const noteSuffix = note ? `: «${note}»` : '';
    logEvent(ico, `${verb} ${USERS[targetUser].name} «${d.title}»${noteSuffix}`);
    if (nextKind === 'dislike') playSound('fart');
    savePaths({ diary: state.diary, feed: state.feed });
    toast(nextKind === 'like' ? '👍 Лайк отправлен другу!' : (nextKind === 'dislike' ? '👎 Дизлайк отправлен другу!' : '😁 Троллинг отправлен другу!'));
  } else {
    savePaths({ diary: state.diary });
    toast('Реакция убрана');
  }
  renderDiary();
  renderFeed();
  updateBadges();
}

function saveDiaryReactionComment(idx, targetUser) {
  const d = state.diary[idx];
  const u = d?.users?.[targetUser];
  if (!d || !u || targetUser === activeUser) return;

  const noteEl = document.getElementById('reactNote_' + idx);
  const note = (noteEl ? noteEl.value : '').trim().slice(0, 180);
  const prevNote = (u.reactionNote || '').trim();

  u.reactionNote = note;
  u.reactionBy = (u.reaction || note) ? activeUser : '';
  u.reactionTs = Date.now();

  if (note && note !== prevNote) {
    const ico = u.reaction === 'like' ? '👍' : (u.reaction === 'dislike' ? '👎' : (u.reaction === 'grin' ? '😁' : '💬'));
    logEvent(ico, `прокомментировал запись ${USERS[targetUser].name} «${d.title}»: «${note}»`);
    savePaths({ diary: state.diary, feed: state.feed });
    toast('💬 Комментарий отправлен другу!');
  } else {
    savePaths({ diary: state.diary });
    toast(note ? 'Комментарий сохранён' : 'Комментарий очищен');
  }
  renderDiary();
  renderFeed();
  updateBadges();
}

/* ===================== v8.1.2: ROOSTER COMPLETION CELEBRATION ===================== */
const ROOSTER_CONGRATS_PHRASES = [
  'БУМБАЯ',
  'ЭТО БАБОЧКИ ЭФФЕКТ',
  'а теперь скушай какашку',
  'пошла по ляжкам тёпленькая',
  'на снегу тебе желтыми буквами посвящается поздравление',
  'грызть какашки',
  'никогда не сдавайся!',
  'ну ты и чмо',
  'и к чему это всё?',
  'КУКАРЕКУ, ЧЕМПИОН',
  'МАМА, Я В ТЕЛЕВИЗОРЕ',
  'смысл жизни всё ещё не найден',
  'поздравляю, теперь можешь потрогать траву',
  'петух одобряет твой выбор',
  'ЗАВОД ЖДЁТ ТЕБЯ ЗАВТРА В 7 УТРА',
  'однажды ты пожалеешь об этих часах. но не сегодня',
  'ГАЗУЙ, БРАТ, НЕ ОСТАНАВЛИВАЙСЯ',
  'это было мощно, аж бачок потёк',
  'ну и чё, полегчало?',
  'ВЫПИСАНА ПРЕМИЯ: ОДИН СУХАРИК',
  'легенда, которую мы заслужили',
  'ты вообще спать собираешься?',
  'СЮДААААА',
  'всё, теперь точно последний раз',
  'жёлтый снег сегодня особенно хорош',
  'какаха гордится тобой',
  'а мог бы диплом писать...',
  'ЭТО ПОБЕДА, НО КАКОЙ ЦЕНОЙ',
  'курочка по зёрнышку, а ты — по часику',
  'ПЕТУШИНЫЙ ОСКАР УХОДИТ ТЕБЕ',
  'мозг покинул чат, зато галочка стоит',
  'бабушка бы расплакалась от гордости',
  'СРОЧНО В ЗАЛ СЛАВЫ КУРЯТНИКА',
  'после такого надо попить водички с газом',
  'ты просто машина, жаль без тормозов',
  'вот это да, вот это контент',
  'соседи по батарее стучат — аплодируют',
  'ШМЕЛЬ ПРОЛЕТЕЛ, ДЕЛО СДЕЛАНО',
  'теперь официально можно ничего не делать 5 минут',
  'КОКОКОНГРЕТЮЛЕЙШНС'
];
let lastRoosterPhraseIdx = -1;

function openRoosterCongrats(diaryItem, userRec, coinsEarned = 0) {
  const modal = document.getElementById('roosterCongratsModal');
  const phraseEl = document.getElementById('roosterPhrase');
  const metaEl = document.getElementById('roosterMeta');
  if (!modal || !phraseEl || !metaEl) return;

  let idx = Math.floor(Math.random() * ROOSTER_CONGRATS_PHRASES.length);
  if (ROOSTER_CONGRATS_PHRASES.length > 1 && idx === lastRoosterPhraseIdx) {
    idx = (idx + 1 + Math.floor(Math.random() * (ROOSTER_CONGRATS_PHRASES.length - 1))) % ROOSTER_CONGRATS_PHRASES.length;
  }
  lastRoosterPhraseIdx = idx;

  phraseEl.textContent = ROOSTER_CONGRATS_PHRASES[idx];

  const parts = [`${typeIcon(diaryItem?.type)} ${diaryItem?.title || 'Тайтл'}`];
  const hrs = getEffectiveHours(diaryItem, activeUser, userRec);
  if (hrs) parts.push(`⏱️ ${fmtHoursNum(hrs)}`);
  if (userRec?.rating) parts.push(`★ ${userRec.rating}/10`);
  if (coinsEarned > 0) parts.push(`+${coinsEarned} 🪙`);
  metaEl.textContent = parts.join(' • ');

  playSound('win');
  openModal('roosterCongratsModal');
}
