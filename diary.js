/* ===================== KAKAHA DIARY MODULE (v3.6) ===================== */

function setDiaryFilter(f, btn) {
  diaryFilter = f;
  document.querySelectorAll('#tab-diary .pill-filter').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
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

  const base = selectedAcItem.diaryModal ? { ...selectedAcItem.diaryModal } : {
    id: 'man_' + Date.now(), type, title, year: '', poster: '', desc: '', genres: [], extRating: '', url: ''
  };
  base.type = type;

  const extraTags = [];
  if (type === 'game') {
    if (document.getElementById('daCoop')?.checked) extraTags.push('co-op');
    if (document.getElementById('daRoguelike')?.checked) extraTags.push('roguelike');
    if (document.getElementById('daInteractive')?.checked) extraTags.push('interactive-fiction');
    if (extraTags.length) base.tags = [...new Set([...(base.tags || []), ...extraTags])];
  }

  upsertDiaryUser(base, activeUser, {
    status, rating, review, hours, episodes, platinum,
    fromEvent: false, fromDrop: false, conditionCard: null
  });

  if (status === 'done') {
    const rw = calcReward(base, activeUser, false);
    addCoins(activeUser, rw.coins, rw.xp);
    logEvent('📖', `закрыл вне ивента «${base.title}» (+${rw.coins} 🪙, +${rw.xp} XP)`);
  } else {
    logEvent('📖', `добавил «${base.title}» в Дневник`);
  }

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
  if (!entry) {
    entry = {
      id: media.id || ('d_' + Date.now() + '_' + Math.random().toString(36).slice(2,5)),
      type: media.type || 'movie',
      title: media.title,
      origTitle: media.origTitle || '',
      year: media.year || '',
      poster: media.poster || '',
      desc: media.desc || '',
      genres: media.genres || [],
      tags: media.tags || [],
      countries: media.countries || [],
      extRating: media.extRating || '',
      url: media.url || '',
      createdAt: Date.now(),
      users: {}
    };
    state.diary.unshift(entry);
  } else {
    if (!entry.poster && media.poster) entry.poster = media.poster;
    if (!entry.year && media.year) entry.year = media.year;
    if (!entry.desc && media.desc) entry.desc = media.desc;
    if (!entry.extRating && media.extRating) entry.extRating = media.extRating;
    if (!entry.url && media.url) entry.url = media.url;
    if ((!entry.genres || !entry.genres.length) && media.genres?.length) entry.genres = media.genres;
    if (media.tags?.length) entry.tags = [...new Set([...(entry.tags || []), ...media.tags])];
  }

  const prev = entry.users[userKey] || {};
  entry.users[userKey] = {
    status: userFields.status || prev.status || 'playing',
    rating: userFields.rating !== undefined ? userFields.rating : (prev.rating || ''),
    review: userFields.review !== undefined ? userFields.review : (prev.review || ''),
    hours: userFields.hours !== undefined ? userFields.hours : (prev.hours || ''),
    episodes: userFields.episodes !== undefined ? userFields.episodes : (prev.episodes || ''),
    platinum: userFields.platinum !== undefined ? Boolean(userFields.platinum) : Boolean(prev.platinum),
    fromEvent: userFields.fromEvent !== undefined ? userFields.fromEvent : Boolean(prev.fromEvent),
    fromDrop: userFields.fromDrop !== undefined ? userFields.fromDrop : Boolean(prev.fromDrop),
    mandatory: userFields.mandatory !== undefined ? userFields.mandatory : Boolean(prev.mandatory),
    conditionCard: userFields.conditionCard !== undefined ? userFields.conditionCard : (prev.conditionCard || null),
    rewarded: Boolean(prev.rewarded),
    penalized: Boolean(prev.penalized),
    updatedAt: Date.now()
  };

  if (entry.users[userKey].status === 'done') {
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

function getDiarySortScore(d) {
  if (diarySort === 'rating') {
    const r1 = Number(d.users?.dimas?.rating) || 0;
    const r2 = Number(d.users?.leha?.rating) || 0;
    return Math.max(r1, r2);
  }
  if (diarySort === 'dispute') {
    const r1 = Number(d.users?.dimas?.rating) || 0;
    const r2 = Number(d.users?.leha?.rating) || 0;
    return (r1 && r2) ? Math.abs(r1 - r2) : -1;
  }
  return d.createdAt || 0;
}

function renderDiary() {
  const q = (document.getElementById('diarySearch')?.value || '').trim().toLowerCase();
  const typeF = document.getElementById('diaryTypeFilter')?.value || 'all';
  const container = document.getElementById('diaryContainer');
  const thead = document.getElementById('diaryThead');
  if (!container) return;

  container.className = diaryViewMode === 'grid' ? 'diary-grid' : 'diary-table';
  if (thead) thead.style.display = diaryViewMode === 'grid' ? 'none' : 'grid';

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

  list = [...list].sort((a, b) => getDiarySortScore(b) - getDiarySortScore(a));

  const box = document.getElementById('diaryList');
  if (!list.length) {
    box.innerHTML = `<p class="muted" style="padding:24px;text-align:center;">Записей по текущему фильтру не найдено 🧻</p>`;
    return;
  }

  box.innerHTML = list.map(d => {
    const dU = d.users?.dimas;
    const lU = d.users?.leha;
    const expanded = expandedDiaryId === d.id;
    const myRec = d.users?.[activeUser];
    const fk = friendKey();
    const fRec = d.users?.[fk];

    const dispute = (dU?.rating && lU?.rating && Math.abs(dU.rating - lU.rating) >= 3)
      ? `<span class="tag" style="color:var(--danger);border-color:var(--danger);">🔥 Срач Δ${Math.abs(dU.rating - lU.rating)}</span>` : '';
    const cardTag = myRec?.conditionCard
      ? `<span class="tag">${esc(myRec.conditionCard.name)}</span>` : '';
    const mBadge = getMarathonBadgeHtmlForItem(activeUser, d);

    const pills = ['dimas', 'leha'].map(u => {
      const rec = d.users?.[u];
      if (!rec) return '';
      const rTxt = rec.rating ? ` ★${rec.rating}` : '';
      const plTxt = rec.platinum ? ' 🏆' : '';
      return `<span class="u-pill ${u}">${USERS[u].emoji} ${statusEmoji(rec.status)}${rTxt}${plTxt}</span>`;
    }).join(' ');

    const notePreview = myRec?.review || fRec?.review || '';

    const detailHtml = expanded ? `
      <div class="diary-detail">
        <div class="row" style="justify-content:space-between;align-items:flex-start;margin-bottom:10px;">
          <div class="muted" style="font-size:12.5px;">
            ${d.genres?.length ? `Жанры: <b>${esc(d.genres.join(', '))}</b> • ` : ''}
            ${d.extRating ? `Внешний рейтинг: <b>★ ${d.extRating}</b> • ` : ''}
            ${d.url ? `<a href="${esc(d.url)}" target="_blank" style="color:var(--accent);">Открыть карточку ↗</a>` : ''}
            ${mBadge}
          </div>
          ${myRec ? `<button class="small danger" onclick="deleteDiaryUser('${esc(d.id)}')">🗑️ Удалить мою запись</button>` : ''}
        </div>

        <div class="grid-even">
          <div class="slider-box col" style="gap:8px;">
            <div class="row" style="justify-content:space-between;">
              <b>${USERS[activeUser].emoji} Моя оценка (${USERS[activeUser].name})</b>
              ${!myRec ? `<button class="small primary" onclick="joinFriendDiary('${esc(d.id)}')">+ Отметить у себя</button>` : ''}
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
                <input id="edHr_${esc(d.id)}" type="number" step="0.5" min="0" placeholder="Часы" value="${esc(myRec.hours||'')}" style="flex:1;">
                ${(d.type==='series'||d.type==='anime') ? `<input id="edEp_${esc(d.id)}" type="number" min="0" placeholder="Серий" value="${esc(myRec.episodes||'')}" style="flex:1;">` : ''}
                ${d.type==='game' ? `
                  <label style="display:flex;align-items:center;gap:5px;font-size:12.5px;cursor:pointer;">
                    <input id="edPl_${esc(d.id)}" type="checkbox" ${myRec.platinum?'checked':''} style="width:auto;">
                    🏆 Платина (+100%)
                  </label>` : ''}
              </div>
              <textarea id="edRv_${esc(d.id)}" rows="2" placeholder="Твой отзыв / бомбёж...">${esc(myRec.review||'')}</textarea>
              <div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:6px;">
                <button class="primary" onclick="saveDiaryRow('${esc(d.id)}')">💾 Сохранить и рассчитать награду</button>
                ${myRec.status === 'playing' ? `<button type="button" class="small" onclick="openTechDropModal('${esc(d.id)}')">🛠️ Техдроп (0 🪙)</button>` : ''}
              </div>
            `) : `<p class="muted" style="font-size:12.5px;">Ты ещё не отмечал этот тайтл.</p>`}
          </div>

          <div class="slider-box col" style="gap:6px;">
            <b>${USERS[fk].emoji} Вердикт ${USERS[fk].name}</b>
            ${fRec ? `
              <div class="row">
                <span class="u-pill ${fk}">${statusEmoji(fRec.status)} ${fRec.status === 'done' ? 'Пройдено' : (fRec.status === 'dropped' ? 'Слито' : (fRec.status === 'techdrop' ? 'Техдроп' : 'В процессе'))}</span>
                ${fRec.rating ? `<span class="tag" style="color:var(--gold);border-color:var(--gold);">★ ${fRec.rating}/10</span>` : ''}
                ${fRec.hours ? `<span class="muted" style="font-size:12px;">⏱️ ${fRec.hours} ч.</span>` : ''}
              </div>
              ${fRec.techDropReason ? `<div class="muted" style="font-size:12.5px;">Причина техдропа: <b>${esc(fRec.techDropReason)}</b></div>` : ''}
              <p style="font-size:13px;margin-top:4px;">${fRec.review ? `«${esc(fRec.review)}»` : '<span class="muted">Отзыв пока не написан.</span>'}</p>
            ` : `<p class="muted" style="font-size:12.5px;">${USERS[fk].name} пока не трогал этот тайтл.</p>`}
          </div>
        </div>
      </div>` : '';

    if (diaryViewMode === 'grid') {
      return `
        <div class="diary-grid-card ${expanded ? 'expanded' : ''}">
          <div class="dg-poster-wrap" onclick="toggleDiaryExpand('${esc(d.id)}')">
            ${d.poster
              ? `<img src="${esc(d.poster)}" alt="">`
              : `<div class="dg-fallback">${typeIcon(d.type)}</div>`}
            <div class="dg-top-type">${typeIcon(d.type)} ${d.year || ''}</div>
            <div class="dg-bottom-overlay">
              <div class="dg-title">${esc(d.title)}</div>
              <div class="dg-pills">${pills} ${dispute}</div>
            </div>
          </div>
          ${detailHtml}
        </div>`;
    }

    return `
      <div class="diary-row ${expanded ? 'expanded' : ''}">
        <div class="diary-summary" onclick="toggleDiaryExpand('${esc(d.id)}')">
          <div class="row" style="min-width:0;flex-wrap:nowrap;">
            ${d.poster ? `<img src="${esc(d.poster)}" class="poster-sm">` : `<div class="poster-sm">${typeIcon(d.type)}</div>`}
            <div style="min-width:0;flex:1;">
              <div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(d.title)} <span class="muted">${d.year||''}</span></div>
              <div class="row" style="margin-top:2px;">${cardTag} ${dispute}</div>
            </div>
          </div>
          <div class="row">${pills}</div>
          <div class="muted" style="font-size:12px;">${fmtDate(d.createdAt)}</div>
          <div class="muted" style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(notePreview || 'Нажми для оценки →')}</div>
        </div>
        ${detailHtml}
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
  const rv = document.getElementById(`edRv_${diaryId}`).value.trim();

  rec.status = st;
  rec.rating = rt;
  rec.hours = hr;
  if (epEl) rec.episodes = epEl.value;
  if (plEl) rec.platinum = plEl.checked;
  rec.review = rv;
  rec.updatedAt = Date.now();

  const p = me();
  let toastMsg = '💾 Сохранено!';

  if (st === 'done' && !rec.rewarded) {
    rec.rewarded = true;
    const rw = calcReward(d, activeUser, rec.fromEvent);
    addCoins(activeUser, rw.coins, rw.xp);
    logEvent('✅', `закрыл «${d.title}»${rt ? ` (★ ${rt}/10)` : ''} (+${rw.coins} 🪙, +${rw.xp} XP)`);
    playSound('win');
    toastMsg = `🎉 Контракт закрыт! +${rw.coins} 🪙 и +${rw.xp} XP!`;
  } else if (st === 'dropped' && !rec.penalized) {
    rec.penalized = true;
    const basePen = rec.conditionCard?.chaos === 'hardcore' ? 40 : 20;
    const pen = rec.conditionCard?.buff === 'indulgence' ? 0 : basePen;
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
