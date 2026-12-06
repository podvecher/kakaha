/* ===================== KAKAHA DIARY MODULE (v3.6.1) ===================== */

let diaryViewMode = localStorage.getItem('kakaha_diary_view') || 'list';

function setDiaryFilter(f, btn) {
  diaryFilter = f;
  document.querySelectorAll('#tab-diary .pill-filter').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderDiary();
}

function setDiaryView(mode) {
  diaryViewMode = mode === 'grid' ? 'grid' : 'list';
  localStorage.setItem('kakaha_diary_view', diaryViewMode);
  document.getElementById('btnDiaryList')?.classList.toggle('active', diaryViewMode === 'list');
  document.getElementById('btnDiaryGrid')?.classList.toggle('active', diaryViewMode === 'grid');
  renderDiary();
}

function toggleDiaryExpand(id) {
  expandedDiaryId = expandedDiaryId === id ? null : id;
  renderDiary();
}

function updateDiaryModalFields() {
  const t = document.getElementById('daType')?.value || 'movie';
  const epRow = document.getElementById('daEpisodesRow');
  const gfRow = document.getElementById('daGameFlagsRow');
  if (epRow) epRow.style.display = (t === 'series' || t === 'anime') ? 'block' : 'none';
  if (gfRow) gfRow.style.display = t === 'game' ? 'flex' : 'none';
}

function recalcHoursFromEpisodes() {
  const t = document.getElementById('daType')?.value || 'movie';
  const eps = Number(document.getElementById('daEpisodes')?.value) || 0;
  const hrEl = document.getElementById('daHours');
  if (!hrEl || !eps) return;
  const epMin = selectedAcItem.diaryModal?.epRuntime || (t === 'anime' ? 24 : 45);
  hrEl.value = +((eps * epMin) / 60).toFixed(1);
}

function openDiaryAddModal() {
  document.getElementById('daTitle').value = '';
  document.getElementById('daReview').value = '';
  document.getElementById('daHours').value = '';
  document.getElementById('daEpisodes').value = '';
  document.getElementById('daStatus').value = 'done';
  document.getElementById('daRating').value = '8';
  ['daPlatinum','daCoop','daRoguelike','daInteractive'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.checked = false;
  });
  document.getElementById('daMetaStatus').style.display = 'none';
  selectedAcItem.diaryModal = null;
  updateDiaryModalFields();
  openModal('diaryAddModal');
}

function calcEntryReward(entry, rec) {
  const { base, dropBonus } = calcBaseReward(entry.type, rec.hours, rec.episodes);
  let coins = rec.fromEvent ? base : Math.round(base * 0.5);
  if (rec.fromDrop) coins += dropBonus;
  const mult = Number(rec.conditionCard?.mult) || 1;
  coins = Math.round(coins * mult);
  if (entry.type === 'game' && rec.platinum) coins = Math.round(coins * 2);

  const revLen = String(rec.review || '').trim().length;
  if (revLen >= 5) {
    if (rec.conditionCard?.chaos === 'long_review' && revLen >= 100) coins += 15;
    else coins += 5;
  }
  const xp = coins;
  return { coins, xp };
}

function submitDiaryAddModal(e) {
  if (e && e.preventDefault) e.preventDefault();
  const title = document.getElementById('daTitle').value.trim();
  if (!title) { toast('Введи название!'); return; }
  const type = document.getElementById('daType').value;
  const status = document.getElementById('daStatus').value;
  const rating = document.getElementById('daRating').value;
  const review = document.getElementById('daReview').value.trim();
  const hours = document.getElementById('daHours').value;
  const episodes = document.getElementById('daEpisodes').value;
  const platinum = Boolean(document.getElementById('daPlatinum')?.checked);
  const coop = Boolean(document.getElementById('daCoop')?.checked);
  const roguelike = Boolean(document.getElementById('daRoguelike')?.checked);
  const interactive = Boolean(document.getElementById('daInteractive')?.checked);

  const base = selectedAcItem.diaryModal ? { ...selectedAcItem.diaryModal } : {
    id: 'man_' + Date.now(), type, title, year: '', poster: '', desc: '', genres: [], extRating: '', url: ''
  };
  base.type = type;

  const entry = upsertDiaryUser(base, activeUser, {
    status, rating, review, hours, episodes, platinum, coop, roguelike, interactive,
    fromEvent: false, fromDrop: false, conditionCard: null
  });

  const rec = entry.users[activeUser];
  if (status === 'done' && !rec.rewarded) {
    rec.rewarded = true;
    rec.completedAt = Date.now();
    const rw = calcEntryReward(entry, rec);
    addCoins(activeUser, rw.coins, rw.xp);
    logEvent('📖', `закрыл вне ивента «${entry.title}» (+${rw.coins} 🪙, +${rw.xp} XP)`);
  } else {
    logEvent('📖', `добавил «${entry.title}» в Дневник`);
  }

  checkAchievementsForUser(activeUser, false);
  saveMyPlayer({ diary: state.diary, feed: state.feed });
  closeModal('diaryAddModal');
  renderAll();
  toast('📖 Запись сохранена!');
}

function upsertDiaryUser(media, userKey, userFields) {
  let entry = state.diary.find(d =>
    (media.id && d.id === media.id) ||
    (normTitle(d.title) === normTitle(media.title) && d.type === media.type)
  );
  const now = Date.now();
  if (!entry) {
    entry = {
      id: media.id || ('d_' + now + '_' + Math.random().toString(36).slice(2,5)),
      type: media.type || 'movie',
      title: media.title,
      origTitle: media.origTitle || '',
      year: media.year || '',
      poster: media.poster || '',
      desc: media.desc || '',
      genres: media.genres || [],
      tags: media.tags || [],
      countries: media.countries || [],
      publisher: media.publisher || '',
      runtime: media.runtime || 0,
      episodes: media.episodes || 0,
      extRating: media.extRating || '',
      url: media.url || '',
      addedAt: now,
      createdAt: now,
      users: {}
    };
    state.diary.unshift(entry);
  } else {
    if (!entry.poster && media.poster) entry.poster = media.poster;
    if (!entry.year && media.year) entry.year = media.year;
    if (!entry.desc && media.desc) entry.desc = media.desc;
    if (!entry.extRating && media.extRating) entry.extRating = media.extRating;
    if (!entry.url && media.url) entry.url = media.url;
    if (!entry.publisher && media.publisher) entry.publisher = media.publisher;
    if (!entry.runtime && media.runtime) entry.runtime = media.runtime;
    if (!entry.episodes && media.episodes) entry.episodes = media.episodes;
    if ((!entry.genres || !entry.genres.length) && media.genres?.length) entry.genres = media.genres;
    if (media.tags?.length) entry.tags = [...new Set([...(entry.tags || []), ...media.tags])];
  }

  const prev = entry.users[userKey] || {};
  const nextStatus = userFields.status || prev.status || 'playing';
  entry.users[userKey] = {
    status: nextStatus,
    rating: userFields.rating !== undefined ? userFields.rating : (prev.rating || ''),
    review: userFields.review !== undefined ? userFields.review : (prev.review || ''),
    hours: userFields.hours !== undefined ? userFields.hours : (prev.hours || ''),
    episodes: userFields.episodes !== undefined ? userFields.episodes : (prev.episodes || ''),
    platinum: userFields.platinum !== undefined ? Boolean(userFields.platinum) : Boolean(prev.platinum),
    coop: userFields.coop !== undefined ? Boolean(userFields.coop) : Boolean(prev.coop),
    roguelike: userFields.roguelike !== undefined ? Boolean(userFields.roguelike) : Boolean(prev.roguelike),
    interactive: userFields.interactive !== undefined ? Boolean(userFields.interactive) : Boolean(prev.interactive),
    fromEvent: userFields.fromEvent !== undefined ? userFields.fromEvent : Boolean(prev.fromEvent),
    fromDrop: userFields.fromDrop !== undefined ? userFields.fromDrop : Boolean(prev.fromDrop),
    mandatory: userFields.mandatory !== undefined ? userFields.mandatory : Boolean(prev.mandatory),
    conditionCard: userFields.conditionCard !== undefined ? userFields.conditionCard : (prev.conditionCard || null),
    techDropReason: prev.techDropReason || '',
    rewarded: Boolean(prev.rewarded),
    penalized: Boolean(prev.penalized),
    completedAt: nextStatus === 'done' ? (prev.completedAt || now) : (prev.completedAt || 0),
    updatedAt: now
  };

  if (nextStatus === 'done') {
    checkMarathonsOnDiaryDone(userKey, entry);
  }

  checkAchievementsForUser(userKey, false);
  return entry;
}

function statusEmoji(st) {
  if (st === 'done') return '✅';
  if (st === 'dropped') return '🚽';
  if (st === 'techdrop') return '🛠️';
  return '⏳';
}

function ratingColorClass(r) {
  const n = Number(r);
  if (!n) return '';
  if (n >= 9) return 'r-gold';
  if (n >= 7) return 'r-good';
  if (n >= 5) return 'r-mid';
  return 'r-bad';
}

function getDiaryEntryTs(d) {
  const t1 = d.users?.dimas?.completedAt || d.users?.dimas?.updatedAt || 0;
  const t2 = d.users?.leha?.completedAt || d.users?.leha?.updatedAt || 0;
  return Math.max(t1, t2, d.updatedAt || 0, d.addedAt || 0, d.createdAt || 0);
}

function getDiarySortScore(d, sortMode) {
  if (sortMode === 'rating') {
    const r1 = Number(d.users?.dimas?.rating) || 0;
    const r2 = Number(d.users?.leha?.rating) || 0;
    return Math.max(r1, r2);
  }
  if (sortMode === 'dispute') {
    const r1 = Number(d.users?.dimas?.rating) || 0;
    const r2 = Number(d.users?.leha?.rating) || 0;
    return (r1 && r2) ? Math.abs(r1 - r2) : -1;
  }
  return getDiaryEntryTs(d);
}

function buildDiaryUserPill(uKey, rec) {
  const u = USERS[uKey];
  if (!rec) return `<span class="u-pill empty">${u.short}: —</span>`;
  const rCls = ratingColorClass(rec.rating);
  const rHtml = rec.rating ? ` <span class="r-badge ${rCls}">${rec.rating}</span>` : '';
  const pl = rec.platinum ? ' 🏆' : '';
  const dropCls = rec.status === 'dropped' ? ' dropped' : '';
  return `<span class="u-pill ${uKey}${dropCls}">${u.short}: ${statusEmoji(rec.status)}${rHtml}${pl}</span>`;
}

function buildDiaryDetailBody(d) {
  const myRec = d.users?.[activeUser];
  const fk = friendKey();
  const fRec = d.users?.[fk];
  const mBadge = getMarathonBadgeHtmlForItem(activeUser, d);
  const dU = d.users?.dimas, lU = d.users?.leha;
  const disputeDiff = (dU?.rating && lU?.rating) ? Math.abs(Number(dU.rating) - Number(lU.rating)) : 0;

  return `
    <div class="diary-body">
      <div class="diary-exp-hero">
        ${d.poster ? `<div class="diary-exp-bg" style="background-image:url('${esc(d.poster)}')"></div>` : ''}
        ${d.poster
          ? `<img src="${esc(d.poster)}" class="diary-exp-poster" alt="">`
          : `<div class="diary-exp-poster">${typeIcon(d.type)}</div>`}
        <div class="diary-exp-info">
          <div class="row" style="justify-content:space-between;align-items:flex-start;">
            <div>
              <div class="diary-exp-title">${esc(d.title)} ${d.year ? `<span class="muted" style="font-weight:600;font-size:14px;">(${d.year})</span>` : ''}</div>
              <div class="row" style="margin-top:4px;gap:5px;">
                <span class="tag">${typeIcon(d.type)} ${TYPE_META[d.type]?.label || ''}</span>
                ${d.extRating ? `<span class="tag" style="color:var(--gold);border-color:var(--gold);">★ ${d.extRating}</span>` : ''}
                ${d.genres?.length ? `<span class="tag">${esc(d.genres.slice(0, 3).join(', '))}</span>` : ''}
                ${disputeDiff >= 3 ? `<span class="tag" style="color:var(--danger);border-color:var(--danger);">🔥 Срач Δ${disputeDiff}</span>` : ''}
                ${myRec?.conditionCard ? `<span class="tag">${esc(myRec.conditionCard.name)}</span>` : ''}
                ${d.url ? `<a href="${esc(d.url)}" target="_blank" class="tag" style="color:var(--accent);">🔗 Карточка ↗</a>` : ''}
              </div>
              ${mBadge}
            </div>
            ${myRec ? `<button type="button" class="small danger" onclick="deleteDiaryUser('${esc(d.id)}')">🗑️ Удалить</button>` : ''}
          </div>
          ${d.desc ? `<div class="diary-exp-desc">${esc(d.desc)}</div>` : ''}
        </div>
      </div>

      <div class="dual-reviews">
        <div class="rev-box ${activeUser} col" style="gap:8px;">
          <div class="row" style="justify-content:space-between;">
            <b>${USERS[activeUser].emoji} Моя оценка (${USERS[activeUser].name})</b>
            ${!myRec ? `<button type="button" class="small primary" onclick="joinFriendDiary('${esc(d.id)}')">+ Отметить у себя</button>` : ''}
          </div>
          ${myRec ? (myRec.status === 'techdrop' ? `
            <div class="col" style="gap:6px;">
              <span class="tag">🛠️ Закрыто как техдроп (0 🪙)</span>
              <div class="muted" style="font-size:12.5px;">Причина: <b>${esc(myRec.techDropReason || 'Технические проблемы')}</b></div>
            </div>
          ` : `
            <div class="row">
              <select id="edSt_${esc(d.id)}" style="flex:1;">
                <option value="playing" ${myRec.status==='playing'?'selected':''}>⏳ В процессе</option>
                <option value="done" ${myRec.status==='done'?'selected':''}>✅ Пройдено / Посмотрено</option>
                <option value="dropped" ${myRec.status==='dropped'?'selected':''}>🚽 Слито (дроп)</option>
              </select>
              <select id="edRt_${esc(d.id)}" style="width:110px;">
                <option value="">Без оценки</option>
                ${[10,9,8,7,6,5,4,3,2,1].map(n => `<option value="${n}" ${Number(myRec.rating)===n?'selected':''}>★ ${n}/10</option>`).join('')}
              </select>
            </div>
            <div class="row">
              <input id="edHr_${esc(d.id)}" type="number" step="0.5" min="0" placeholder="⏱️ Часы" value="${esc(myRec.hours||'')}" style="flex:1;">
              ${(d.type==='series'||d.type==='anime') ? `<input id="edEp_${esc(d.id)}" type="number" min="0" placeholder="🎞️ Серий" value="${esc(myRec.episodes||'')}" style="flex:1;">` : ''}
            </div>
            ${d.type==='game' ? `
              <div class="row" style="gap:6px;">
                <label class="chk-pill"><input id="edPl_${esc(d.id)}" type="checkbox" ${myRec.platinum?'checked':''}> 🏆 Платина (+100%)</label>
                <label class="chk-pill"><input id="edCoop_${esc(d.id)}" type="checkbox" ${myRec.coop?'checked':''}> 🤝 Кооп</label>
                <label class="chk-pill"><input id="edRog_${esc(d.id)}" type="checkbox" ${myRec.roguelike?'checked':''}> 🎲 Рогалик</label>
                <label class="chk-pill"><input id="edInt_${esc(d.id)}" type="checkbox" ${myRec.interactive?'checked':''}> 🎭 Интерактив</label>
              </div>` : ''}
            <textarea id="edRv_${esc(d.id)}" rows="2" placeholder="Твой отзыв / бомбёж (+5 🪙)...">${esc(myRec.review||'')}</textarea>
            <div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:6px;">
              <button type="button" class="primary" onclick="saveDiaryRow('${esc(d.id)}')">💾 Сохранить</button>
              ${myRec.status === 'playing' ? `<button type="button" class="small" onclick="openTechDropModal('${esc(d.id)}')">🛠️ Техдроп (0 🪙)</button>` : ''}
            </div>
          `) : `<p class="muted" style="font-size:12.5px;">Ты ещё не отмечал этот тайтл.</p>`}
        </div>

        <div class="rev-box ${fk} col" style="gap:6px;">
          <b>${USERS[fk].emoji} Вердикт ${USERS[fk].name}</b>
          ${fRec ? `
            <div class="row">
              <span class="u-pill ${fk}">${statusEmoji(fRec.status)} ${fRec.status === 'done' ? 'Пройдено' : (fRec.status === 'dropped' ? 'Слито' : (fRec.status === 'techdrop' ? 'Техдроп' : 'В процессе'))}</span>
              ${fRec.rating ? `<span class="tag" style="color:var(--gold);border-color:var(--gold);">★ ${fRec.rating}/10</span>` : ''}
              ${fRec.hours ? `<span class="muted" style="font-size:12px;">⏱️ ${fRec.hours} ч.</span>` : ''}
              ${fRec.platinum ? `<span class="tag">🏆 Платина</span>` : ''}
            </div>
            ${fRec.techDropReason ? `<div class="muted" style="font-size:12.5px;">Причина техдропа: <b>${esc(fRec.techDropReason)}</b></div>` : ''}
            <p style="font-size:13px;margin-top:4px;">${fRec.review ? `«${esc(fRec.review)}»` : '<span class="muted">Отзыв пока не написан.</span>'}</p>
          ` : `<p class="muted" style="font-size:12.5px;">${USERS[fk].name} пока не трогал этот тайтл.</p>`}
        </div>
      </div>
    </div>`;
}

function renderDiary() {
  const q = (document.getElementById('diarySearch')?.value || '').trim().toLowerCase();
  const typeF = document.getElementById('diaryTypeFilter')?.value || 'all';
  const sortMode = document.getElementById('diarySort')?.value || 'new';
  const container = document.getElementById('diaryContainer');
  const thead = document.getElementById('diaryThead');
  const box = document.getElementById('diaryList');
  if (!container || !box) return;

  const isGrid = diaryViewMode === 'grid';
  document.getElementById('btnDiaryList')?.classList.toggle('active', !isGrid);
  document.getElementById('btnDiaryGrid')?.classList.toggle('active', isGrid);
  container.className = isGrid ? 'diary-table grid-mode' : 'diary-table';
  if (thead) thead.style.display = isGrid ? 'none' : 'grid';
  box.className = isGrid ? 'diary-grid' : '';

  let list = state.diary.filter(d => {
    if (typeF !== 'all' && d.type !== typeF) return false;
    if (diaryFilter === 'dimas' && !d.users?.dimas) return false;
    if (diaryFilter === 'leha' && !d.users?.leha) return false;
    if (diaryFilter === 'shared' && !(d.users?.dimas && d.users?.leha)) return false;
    if (diaryFilter === 'playing' && !['dimas','leha'].some(u => d.users?.[u]?.status === 'playing')) return false;
    if (diaryFilter === 'done' && !['dimas','leha'].some(u => d.users?.[u]?.status === 'done')) return false;
    if (diaryFilter === 'dropped' && !['dimas','leha'].some(u => d.users?.[u]?.status === 'dropped')) return false;
    if (diaryFilter === 'techdrop' && !['dimas','leha'].some(u => d.users?.[u]?.status === 'techdrop')) return false;
    if (q) {
      const hay = [d.title, d.users?.dimas?.review, d.users?.leha?.review].filter(Boolean).join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  list = [...list].sort((a, b) => getDiarySortScore(b, sortMode) - getDiarySortScore(a, sortMode));

  if (!list.length) {
    box.className = '';
    box.innerHTML = `<p class="muted" style="padding:24px;text-align:center;">Записей по текущему фильтру не найдено 🧻</p>`;
    return;
  }

  if (isGrid) {
    box.innerHTML = list.map(d => {
      const dU = d.users?.dimas;
      const lU = d.users?.leha;
      const expanded = expandedDiaryId === d.id;
      const isPlaying = dU?.status === 'playing' || lU?.status === 'playing';
      const isDispute = Boolean(dU?.rating && lU?.rating && Math.abs(Number(dU.rating) - Number(lU.rating)) >= 3);
      const cls = ['diary-tile', expanded ? 'active' : '', isDispute ? 'is-dispute' : (isPlaying ? 'is-playing' : '')].filter(Boolean).join(' ');

      const ratingsHtml = ['dimas', 'leha'].map(u => {
        const rec = d.users?.[u];
        if (!rec) return '';
        const rTxt = rec.rating ? ` ★${rec.rating}` : '';
        return `<span class="diary-tile-r ${u}">${USERS[u].short} ${statusEmoji(rec.status)}${rTxt}</span>`;
      }).join('');

      const tileHtml = `
        <div class="${cls}" onclick="toggleDiaryExpand('${esc(d.id)}')">
          ${d.poster
            ? `<img src="${esc(d.poster)}" class="diary-tile-img" alt="">`
            : `<div class="diary-tile-fallback">${typeIcon(d.type)}</div>`}
          <div class="diary-tile-badges">
            <span class="diary-tile-badge-pill">${typeIcon(d.type)}${d.year ? ' ' + d.year : ''}</span>
            ${isDispute ? `<span class="diary-tile-badge-pill" style="color:var(--danger);">🔥</span>` : ''}
          </div>
          <div class="diary-tile-overlay">
            <div class="diary-tile-title">${esc(d.title)}</div>
            <div class="diary-tile-ratings">${ratingsHtml}</div>
          </div>
        </div>`;

      return expanded
        ? tileHtml + `<div class="diary-grid-expand">${buildDiaryDetailBody(d)}</div>`
        : tileHtml;
    }).join('');
    return;
  }

  box.innerHTML = list.map(d => {
    const dU = d.users?.dimas;
    const lU = d.users?.leha;
    const expanded = expandedDiaryId === d.id;
    const myRec = d.users?.[activeUser];
    const fk = friendKey();
    const fRec = d.users?.[fk];
    const isPlaying = dU?.status === 'playing' || lU?.status === 'playing';
    const isDispute = Boolean(dU?.rating && lU?.rating && Math.abs(Number(dU.rating) - Number(lU.rating)) >= 3);
    const wrapCls = ['diary-row-wrap', expanded ? 'open' : '', isDispute ? 'is-dispute' : (isPlaying ? 'is-playing' : '')].filter(Boolean).join(' ');

    const metaParts = [d.year, TYPE_META[d.type]?.label, d.extRating ? `★ ${d.extRating}` : ''].filter(Boolean).join(' • ');
    const notePreview = myRec?.review || fRec?.review || (myRec?.techDropReason ? `🛠️ ${myRec.techDropReason}` : '');
    const ts = getDiaryEntryTs(d);

    return `
      <div class="${wrapCls}">
        <div class="diary-row" onclick="toggleDiaryExpand('${esc(d.id)}')">
          <div class="d-title-cell">
            ${d.poster
              ? `<img src="${esc(d.poster)}" class="d-poster-thumb" alt="">`
              : `<div class="d-poster-thumb">${typeIcon(d.type)}</div>`}
            <div class="d-title-stack">
              <div class="d-title-top">
                <span class="d-title-text">${esc(d.title)}</span>
                ${isDispute ? `<span class="d-inline-badge" title="Срач оценок">🔥</span>` : ''}
                ${myRec?.conditionCard ? `<span class="d-inline-badge" title="${esc(myRec.conditionCard.name)}">🃏</span>` : ''}
              </div>
              <div class="d-title-meta">${esc(metaParts)}</div>
            </div>
          </div>
          <div class="dual-pills">
            ${buildDiaryUserPill('dimas', dU)}
            ${buildDiaryUserPill('leha', lU)}
          </div>
          <div class="d-date-cell">${fmtDate(ts)}</div>
          <div class="d-note-cell">${esc(notePreview || '—')}</div>
        </div>
        ${expanded ? buildDiaryDetailBody(d) : ''}
      </div>`;
  }).join('');
}

function joinFriendDiary(diaryId) {
  const d = state.diary.find(x => x.id === diaryId); if (!d) return;
  upsertDiaryUser(d, activeUser, { status: 'playing', fromEvent: false });
  saveMyPlayer({ diary: state.diary });
  renderDiary();
}

function deleteDiaryUser(diaryId) {
  const idx = state.diary.findIndex(x => x.id === diaryId); if (idx === -1) return;
  const d = state.diary[idx];
  if (!confirm(`Удалить «${d.title}» из твоего Дневника?`)) return;
  delete d.users[activeUser];
  const p = me();
  if (p.contracts) {
    ['movie', 'game', 'series_anime'].forEach(s => {
      if (p.contracts[s]?.diaryId === diaryId) p.contracts[s] = null;
    });
  }
  if (!d.users.dimas && !d.users.leha) state.diary.splice(idx, 1);
  expandedDiaryId = null;
  saveMyPlayer({ diary: state.diary });
  renderAll();
}

function saveDiaryRow(diaryId) {
  const d = state.diary.find(x => x.id === diaryId); if (!d || !d.users?.[activeUser]) return;
  const rec = d.users[activeUser];
  const st = document.getElementById(`edSt_${diaryId}`).value;
  const rt = document.getElementById(`edRt_${diaryId}`).value;
  const hr = document.getElementById(`edHr_${diaryId}`).value;
  const epEl = document.getElementById(`edEp_${diaryId}`);
  const plEl = document.getElementById(`edPl_${diaryId}`);
  const coopEl = document.getElementById(`edCoop_${diaryId}`);
  const rogEl = document.getElementById(`edRog_${diaryId}`);
  const intEl = document.getElementById(`edInt_${diaryId}`);
  const rv = document.getElementById(`edRv_${diaryId}`).value.trim();

  rec.status = st;
  rec.rating = rt;
  rec.hours = hr;
  if (epEl) rec.episodes = epEl.value;
  if (plEl) rec.platinum = plEl.checked;
  if (coopEl) rec.coop = coopEl.checked;
  if (rogEl) rec.roguelike = rogEl.checked;
  if (intEl) rec.interactive = intEl.checked;
  rec.review = rv;
  rec.updatedAt = Date.now();
  if (st === 'done' && !rec.completedAt) rec.completedAt = Date.now();

  const p = me();
  let toastMsg = '💾 Сохранено!';

  if (st === 'done' && !rec.rewarded) {
    rec.rewarded = true;
    const rw = calcEntryReward(d, rec);
    addCoins(activeUser, rw.coins, rw.xp);
    logEvent('✅', `закрыл «${d.title}»${rt ? ` (★ ${rt}/10)` : ''} (+${rw.coins} 🪙, +${rw.xp} XP)`);
    playSound('win');
    toastMsg = `🎉 Контракт закрыт! +${rw.coins} 🪙 и +${rw.xp} XP!`;
  } else if (st === 'dropped' && !rec.penalized) {
    rec.penalized = true;
    const pen = calcDropPenalty(d.type, rec.conditionCard);
    if (pen > 0) addCoins(activeUser, -pen, 0);
    logEvent('🚽', `слил «${d.title}» (${pen > 0 ? `-${pen} 🪙` : 'Индульгенция 0 🪙'})`);
    playSound('fart');
    toastMsg = pen > 0 ? `🚽 Дроп зафиксирован (-${pen} 🪙)` : '😇 Индульгенция спасла от штрафа!';
  }

  if ((st === 'done' || st === 'dropped') && p.contracts) {
    ['movie', 'game', 'series_anime'].forEach(s => {
      if (p.contracts[s]?.diaryId === diaryId) p.contracts[s] = null;
    });
  }

  if (rt) {
    resolveBetsForDiary(diaryId, activeUser, rt);
  }

  if (st === 'done') {
    checkMarathonsOnDiaryDone(activeUser, d);
  }

  checkAchievementsForUser(activeUser, false);
  saveMyPlayer({ diary: state.diary, bets: state.bets, feed: state.feed });
  renderAll();
  toast(toastMsg);
}
