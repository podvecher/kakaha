/* ===================== KAKAHA WHEEL MODULE (v3.2) ===================== */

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
  ss.collectionSourceId = null;
  ss.collectionSourceName = '';
  ss.lastEliminated = null;
  ss.hasSpun = false;
  if (card.chaos === 'elim_only') ss.wheelMode = 'elim';

  playSound(card.cat === 'buff' ? 'win' : (card.cat === 'chaos' ? 'fart' : 'tick'));
  logEvent('🃏', `вытянул условие для «${SLOT_META[slot].label}»: ${card.name}`);
  saveMySlot(slot, { feed: state.feed });
  renderWheelArea();
}

function getEffectiveFilterSpec(slot, card) {
  const fp = card?.fp || {};
  const antiRepeat = document.getElementById('fAntiRepeat').checked;
  const plat = document.getElementById('fPlatform').value;
  const steamChecked = slot === 'game' && (document.getElementById('wheelSteamOnly')?.checked || document.getElementById('fSteamOnly')?.checked);

  if (!card || card.cat === 'clean') {
    const yFrom = +document.getElementById('fYearFrom').value || 1985;
    const yTo = +document.getElementById('fYearTo').value || 2026;
    const minMeta = +document.getElementById('fMinMeta').value || 60;
    const incGameGenre = document.getElementById('fIncludeGameGenre').value;
    return {
      mode: 'clean',
      slots: fp.slots || +document.getElementById('fSlots').value || 8,
      yFrom,
      yTo,
      minR: +document.getElementById('fMinRating').value || 5.5,
      maxR: 10,
      minV: +document.getElementById('fMinVotes').value || 500,
      minMeta,
      maxMeta: 100,
      plat,
      antiRepeat,
      incMovieGenre: document.getElementById('fIncludeMovieGenre').value,
      incCountry: document.getElementById('fIncludeCountry').value,
      incGameGenre,
      exclMovieGenres: [...excludedMovieGenres],
      exclCountries: [...excludedCountries],
      exclGameGenres: [...excludedGameGenres],
      steamOnly: steamChecked,
      hasCardFilter: false,
      needsSteamMeta: steamChecked && Boolean(incGameGenre || minMeta > 60 || yFrom > 1990 || yTo < 2025),
      friendDropsOnly: false,
      noUS: false,
      minRuntime: 0,
      withGenre: '',
      genreLabel: ''
    };
  }

  const hasCardFilter = card.cat === 'filter' && !fp.friendDropsOnly;
  const steamOnly = steamChecked && !fp.friendDropsOnly;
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
    steamOnly,
    hasCardFilter,
    needsSteamMeta: steamOnly && hasCardFilter,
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
  } else if (slot === 'game' && spec.steamOnly) {
    tags.push('🎮 Только мой Steam');
    if (spec.needsSteamMeta) {
      tags.push(`📅 ${spec.yFrom}–${spec.yTo}`);
      tags.push(`MC ${spec.minMeta}${spec.maxMeta < 100 ? '–' + spec.maxMeta : '+'}`);
      if (spec.withGenre) tags.push(`🎯 Жанр: ${spec.genreLabel || spec.withGenre}`);
      else if (spec.mode === 'clean' && spec.incGameGenre) tags.push(`🎮 Жанр задан`);
    }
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
  if (isFriend) friendViewedSlot = friendPlayer()?.wheelSlot || 'movie';
  const myWheelButton = document.getElementById('btnViewMyWheel');
  const friendWheelButton = document.getElementById('btnViewFriendWheel');
  myWheelButton.classList.toggle('active', !isFriend);
  friendWheelButton.classList.toggle('active', isFriend);
  myWheelButton.setAttribute('aria-pressed', String(!isFriend));
  friendWheelButton.setAttribute('aria-pressed', String(isFriend));
  renderWheelArea();
}

function selectContractSlot(slot) {
  if (viewingFriendWheel) {
    friendViewedSlot = slot;
    renderWheelArea();
    return;
  }
  const p = me();
  p.wheelSlot = slot;
  savePaths({ ['players/' + activeUser + '/wheelSlot']: slot });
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
  saveMySlot(p.wheelSlot || 'movie');
}

function onSeriesSubChange() {
  if (viewingFriendWheel) return;
  const p = me();
  const ss = getSlotState(p, 'series_anime');
  ss.wheelSubType = document.getElementById('seriesSubType').value;
  saveMySlot('series_anime');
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
  const curSlot = getViewedSlot(p);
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
    let forkHtml = '';
    if (it.type === 'movie' && pw.franchiseChecked && pw.franchise && !pw.franchise.allDone) {
      const fr = pw.franchise;
      const firstUnseen = fr.firstUnseen;
      const isNotFirst = firstUnseen && firstUnseen.id !== it.id;
      const alreadyActiveM = (p.marathons || []).some(m => m.colId === fr.colId && m.status === 'active');
      forkHtml = `
        <div class="franchise-fork-box">
          <div style="font-weight:800;font-size:13px;color:var(--accent);">🎞️ Франшиза: «${esc(fr.name)}» (закрыто ${fr.doneCount} из ${fr.parts.length})</div>
          <div class="muted" style="font-size:12px;margin-top:3px;">
            ${isNotFirst ? `Это не первая непросмотренная часть (по хронологии впереди: <b>«${esc(firstUnseen.title)}»</b>${firstUnseen.year ? ` (${firstUnseen.year})` : ''}).` : `Это первая непросмотренная часть серии!`}
          </div>
          <div class="row" style="margin-top:8px;gap:6px;flex-wrap:wrap;">
            <button type="button" class="small primary" onclick="acceptPendingWinner()">1️⃣ Взять как есть («${esc(it.title)}»)</button>
            ${isNotFirst ? `<button type="button" class="small" onclick="switchPendingToFirstFranchisePart()">2️⃣ Откатиться на «${esc(firstUnseen.title)}»</button>` : ''}
            ${!alreadyActiveM ? `<button type="button" class="small" onclick="startFranchiseMarathonFromPending()">3️⃣ Запустить марафон серии (+бонус 🪙)</button>` : `<span class="tag">🔥 Марафон этой серии уже активен</span>`}
          </div>
        </div>`;
    } else if (it.type === 'movie' && !pw.franchiseChecked && state.apiKeys?.tmdb && (it.tmdbId || String(it.id).startsWith('tmdb_'))) {
      forkHtml = `<div class="muted" style="font-size:11.5px;margin-top:6px;">🎞️ Проверяю, входит ли фильм во франшизу TMDB...</div>`;
      setTimeout(() => checkPendingWinnerFranchise(), 20);
    }

    pwBox.style.display = 'block';
    pwBox.innerHTML = `
      <div class="pending-box">
        <div class="row" style="justify-content:space-between;align-items:flex-start;">
          <div class="row" style="align-items:flex-start;flex:1;min-width:0;">
            ${it.poster ? `<img src="${esc(it.poster)}" style="width:72px;border-radius:10px;">` : `<div style="width:64px;height:90px;background:var(--bg2);border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:28px;">${typeIcon(it.type)}</div>`}
            <div class="col" style="gap:4px;flex:1;min-width:0;">
              <div style="font-size:12px;color:var(--gold);font-weight:800;">🏆 ВЫПАЛ КОНТРАКТ (${SLOT_META[pw.slot].label.toUpperCase()})</div>
              <div style="font-size:20px;font-weight:900;">${esc(it.title)} ${it.year ? `<span class="muted">(${it.year})</span>` : ''}</div>
              <div class="muted">${pw.card ? `Условие: <b>${esc(pw.card.name)}</b>` : ''} ${it.extRating ? `• ★ ${it.extRating}` : ''}</div>
              <div class="row" style="margin-top:4px;">
                ${it.url ? `<a href="${esc(it.url)}" target="_blank" class="tag">🔗 Карточка</a>` : ''}
                ${kinopoiskLinkTag(it)}${hltbLinkTag(it)}
                <a href="https://www.google.com/search?q=${encodeURIComponent(it.title + ' ' + (TYPE_META[it.type]?.label||''))}" target="_blank" class="tag">🔍 Google</a>
              </div>
              ${forkHtml}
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
  const wheelLockedForLoad = !isMe || !ss.activeCard || Boolean(ss.pendingWinner) || slotBusy || (Boolean(ss.hasSpun) && ss.wheel.length >= 2);
  document.getElementById('btnLoadWheel').disabled = wheelLockedForLoad;
  const colBtn = document.getElementById('btnLoadCollection');
  if (colBtn) {
    const isClean = isMe && ss.activeCard?.cat === 'clean';
    colBtn.style.display = isClean ? 'inline-flex' : 'none';
    colBtn.disabled = wheelLockedForLoad;
    colBtn.textContent = ss.activeCard?.collectionPass ? '🗂️ Из коллекции ✓' : '🗂️ Из коллекции (150 🪙)';
  }

  const restBtn = document.getElementById('btnRestoreSector');
  restBtn.style.display = (isMe && ss.lastEliminated && !ss.pendingWinner) ? 'inline-flex' : 'none';

  drawWheel();
  renderWheelList();
  if (typeof renderWheelHistory === 'function') renderWheelHistory();
}

function getNextRerollCost(p, ss) {
  if (ss?.activeCard?.buff === 'free_reroll' && ss.activeCard.freeRerollLeft > 0) return 0;
  if (!p.freeRerollUsed) return 0;
  const costs = [25, 50, 100];
  return costs[Math.min(p.rerollStreak || 0, costs.length - 1)];
}

let checkingFranchiseLock = false;
async function checkPendingWinnerFranchise() {
  if (checkingFranchiseLock) return;
  const p = me();
  const curSlot = p.wheelSlot || 'movie';
  const ss = getSlotState(p, curSlot);
  const pw = ss.pendingWinner;
  if (!pw || pw.franchiseChecked || pw.item?.type !== 'movie') return;
  checkingFranchiseLock = true;
  try {
    const info = await inspectMovieFranchiseForUser(pw.item, activeUser);
    pw.franchiseChecked = true;
    pw.franchise = info;
    saveMySlot(curSlot);
    renderWheelArea();
  } finally {
    checkingFranchiseLock = false;
  }
}

async function switchPendingToFirstFranchisePart() {
  const p = me();
  const curSlot = p.wheelSlot || 'movie';
  const ss = getSlotState(p, curSlot);
  const pw = ss.pendingWinner;
  const first = pw?.franchise?.firstUnseen;
  if (!first) return;
  pw.item = {
    id: first.id, tmdbId: first.tmdbId, type: 'movie', title: first.title, origTitle: first.origTitle || '',
    year: first.year || '', poster: first.poster || '', desc: first.desc || '', extRating: first.extRating || '',
    genres: [], countries: [], url: `https://www.themoviedb.org/movie/${first.tmdbId}`
  };
  toast(`🎞️ Цель контракта изменена на «${first.title}»!`);
  await acceptPendingWinner();
}

async function startFranchiseMarathonFromPending() {
  const p = me();
  const curSlot = p.wheelSlot || 'movie';
  const ss = getSlotState(p, curSlot);
  const pw = ss.pendingWinner;
  const fr = pw?.franchise;
  if (!fr || fr.allDone) return;
  createOrActivateMarathon(activeUser, {
    kind: 'franchise',
    colId: fr.colId,
    title: `🎞️ ${fr.name}`,
    items: fr.parts
  });
  if (fr.firstUnseen && fr.firstUnseen.id !== pw.item.id && confirm(`Начать марафон с первой непросмотренной части «${fr.firstUnseen.title}»? (Отмена — начать с выпавшей «${pw.item.title}»)`)) {
    const first = fr.firstUnseen;
    pw.item = {
      id: first.id, tmdbId: first.tmdbId, type: 'movie', title: first.title, origTitle: first.origTitle || '',
      year: first.year || '', poster: first.poster || '', desc: first.desc || '', extRating: first.extRating || '',
      genres: [], countries: [], url: `https://www.themoviedb.org/movie/${first.tmdbId}`
    };
  }
  await acceptPendingWinner();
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
  ss.hasSpun = false;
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

async function confirmTechReroll() {
  const p = me();
  const curSlot = p.wheelSlot || 'movie';
  const ss = getSlotState(p, curSlot);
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

  let addedMsg = '';
  if (ss.wheel.length < 2 && ss.activeCard) {
    const need = 2 - ss.wheel.length;
    const extra = await fetchPoolCandidates(curSlot, ss, need, new Set(ss.wheel.map(x => x.id)));
    if (extra.length) {
      extra.forEach(x => {
        const w = ss.activeCard?.chaos === 'crooked' ? +(0.4 + Math.random() * 4.5).toFixed(1) : 1;
        ss.wheel.push({ ...x, weight: w, addedBy: 'auto' });
      });
      addedMsg = ` Автодобор: +${extra.length} сектор(а)!`;
    }
  }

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
  toast('🛠️ Техреролл выполнен!' + addedMsg);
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
  const theme = getComputedStyle(document.body);
  const themeColor = (name, fallback) => theme.getPropertyValue(name).trim() || fallback;
  const wheelBg = themeColor('--card', '#191e28');
  const wheelText = themeColor('--muted', '#9ba4b5');
  const wheelAccent = themeColor('--accent', '#7b83e8');
  const wheelDimas = themeColor('--dimas', '#78c899');
  const wheelLeha = themeColor('--leha', '#86bce0');
  const wheelShield = themeColor('--accent2', '#78b9a6');
  const wheelHub = themeColor('--bg2', '#131720');
  ctx.clearRect(0, 0, cv.width, cv.height);

  if (!ss.wheel.length) {
    ctx.fillStyle = wheelBg; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = wheelText; ctx.font = 'bold 17px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(ss.activeCard ? 'Нажми «Загрузить варианты»' : 'Сначала вытяни условие 🃏', cx, cy);
    return;
  }

  const blind = ss.activeCard?.chaos === 'blind' && !ss.pendingWinner;
  const totalW = ss.wheel.reduce((s, it) => s + (it.weight || 1), 0);
  let cur = wheelAngle - Math.PI / 2;

  ss.wheel.forEach((it, idx) => {
    const slice = ((it.weight || 1) / totalW) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, cur, cur + slice); ctx.closePath();
    ctx.fillStyle = it.shield ? wheelShield : (it.addedBy === 'dimas' ? wheelDimas : (it.addedBy === 'leha' ? wheelLeha : SLICE_PALETTE[idx % SLICE_PALETTE.length]));
    ctx.fill(); ctx.strokeStyle = 'rgba(8,10,15,0.34)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(cur + slice / 2);
    ctx.fillStyle = '#f7f8fb'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'right';
    const txt = blind ? `??? #${idx+1}` : ((it.shield ? '🛡️ ' : '') + (it.title.length > 20 ? it.title.slice(0,18) + '…' : it.title));
    ctx.fillText(txt, r - 14, 5);
    ctx.restore();
    cur += slice;
  });

  ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI*2);
  ctx.fillStyle = wheelHub; ctx.fill(); ctx.strokeStyle = wheelAccent; ctx.lineWidth = 3; ctx.stroke();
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
  const locked = Boolean(ss.pendingWinner);
  const canReplaceFromCol = !viewingFriendWheel && !locked && !ss.hasSpun && Boolean(ss.collectionSourceId);

  const colHeaderHtml = ss.collectionSourceId
    ? `<div class="col-wheel-banner"><span>🗂️ Папка: <b>${esc(ss.collectionSourceName || 'Коллекция')}</b></span>${canReplaceFromCol ? '<span class="muted">Жми 🔄 чтобы заменить сектор вручную</span>' : ''}</div>`
    : '';

  box.innerHTML = colHeaderHtml + ss.wheel.map((it, i) => {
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
          ${canReplaceFromCol ? `<button class="small" style="border-color:var(--gold);color:var(--gold);" onclick="openCollectionReplaceModal(${i})" title="Заменить на другой тайтл из этой коллекции">🔄</button>` : ''}
          ${!blind ? `<button class="small" onclick="openItemInfo(${i})" title="Описание">ℹ️</button>` : ''}
          ${!locked && ss.wheelMode === 'elim' && !it.shield ? `<button class="small" onclick="buySectorShield('${targetUser}',${i})" title="Щит (${hasFreeAction?'Бесплатно':'50 🪙'})">🛡️</button>` : ''}
          ${!locked ? `<button class="small" onclick="buyDoubleSector('${targetUser}',${i})" title="Увеличить шанс ×2 (70 🪙)">×2</button>` : ''}
          ${!locked ? `<button class="small danger" onclick="buyDeleteSector('${targetUser}',${i})" title="Удалить сектор (${hasFreeAction?'Бесплатно':'100 🪙'})">✂️</button>` : ''}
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
  ss.hasSpun = true;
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
          const wheelSnapshot = ss.wheel.map(x => ({ id: x.id || '', title: x.title, type: x.type }));
          if (typeof recordWheelHistory === 'function') recordWheelHistory('shield', hit, ss, curSlot, wheelSnapshot);
          hit.shield = false;
          playSound('win');
          toast(`🛡️ Щит спас «${hit.title}» от вылета!`);
          logEvent('🛡️', `щит спас «${hit.title}» на колесе!`);
          saveMyPlayer({ feed: state.feed });
          if (typeof onWheelSpinFinished === 'function') onWheelSpinFinished();
          renderWheelArea();
          if (typeof flushPendingRemoteSnapshot === 'function') flushPendingRemoteSnapshot();
          return;
        }
        const wheelSnapshot = ss.wheel.map(x => ({ id: x.id || '', title: x.title, type: x.type }));
        const dropped = ss.wheel.splice(winIdx, 1)[0];
        if (typeof recordWheelHistory === 'function') recordWheelHistory('eliminated', dropped, ss, curSlot, wheelSnapshot);
        ss.lastEliminated = { item: dropped, index: winIdx };
        playSound('fart');
        toast(`🚽 Выбывает: ${dropped.title}! Осталось: ${ss.wheel.length}`);
        saveMyPlayer();
        if (typeof onWheelSpinFinished === 'function') onWheelSpinFinished();
        renderWheelArea();
        if (typeof flushPendingRemoteSnapshot === 'function') flushPendingRemoteSnapshot();
      } else {
        let winner;
        if (ss.wheelMode === 'elim') {
          const hit = ss.wheel[winIdx];
          if (hit.shield) {
            const wheelSnapshot = ss.wheel.map(x => ({ id: x.id || '', title: x.title, type: x.type }));
            if (typeof recordWheelHistory === 'function') recordWheelHistory('shield', hit, ss, curSlot, wheelSnapshot);
            hit.shield = false;
            playSound('win');
            toast(`🛡️ Щит спас «${hit.title}» в финале! Крути ещё раз!`);
            saveMyPlayer();
            if (typeof onWheelSpinFinished === 'function') onWheelSpinFinished();
            renderWheelArea();
            if (typeof flushPendingRemoteSnapshot === 'function') flushPendingRemoteSnapshot();
            return;
          }
          winner = ss.wheel[1 - winIdx];
        } else {
          winner = ss.wheel[winIdx];
        }
        ss.pendingWinner = { item: winner, slot: curSlot, card: ss.activeCard };
        const wheelSnapshot = ss.wheel.map(x => ({ id: x.id || '', title: x.title, type: x.type }));
        if (typeof recordWheelHistory === 'function') recordWheelHistory('winner', winner, ss, curSlot, wheelSnapshot);
        playSound('win');
        logEvent('🎡', `выкрутил на колесе «${winner.title}»`);
        saveMyPlayer({ feed: state.feed });
        if (typeof onWheelSpinFinished === 'function') onWheelSpinFinished();
        renderWheelArea();
        if (typeof flushPendingRemoteSnapshot === 'function') flushPendingRemoteSnapshot();
      }
    }
  }
  requestAnimationFrame(frame);
}

/* ===================== SHOP ACTIONS & WHEEL MODS ===================== */
function buySectorShield(targetUser, idx) {
  const targetP = state.players[targetUser];
  const targetSlot = targetUser === activeUser ? (me().wheelSlot || 'movie') : getViewedSlot(targetP);
  const ss = getSlotState(targetP, targetSlot);
  if (ss.pendingWinner) { toast('Колесо уже докручено — модификации заблокированы!'); return; }
  const it = ss.wheel[idx]; if (!it || it.shield) return;
  const free = (targetUser === activeUser && ss.activeCard?.buff === 'free_shield' && ss.activeCard.freeActionLeft > 0);
  if (!free && me().coins < 50) { toast('Нужно 50 🪙 для щита!'); return; }
  if (free) ss.activeCard.freeActionLeft--;
  else addCoins(activeUser, -50, 0);
  it.shield = true;
  logEvent('🛡️', `повесил щит на «${it.title}»${targetUser !== activeUser ? ' (у друга)' : ''}`);
  savePaths({
    ['players/' + activeUser + '/coins']: me().coins,
    ['players/' + targetUser + '/slotStates/' + targetSlot]: ss,
    feed: state.feed
  });
  renderWheelArea();
  toast('🛡️ Щит установлен!');
}

function buyDoubleSector(targetUser, idx) {
  const targetP = state.players[targetUser];
  const targetSlot = targetUser === activeUser ? (me().wheelSlot || 'movie') : getViewedSlot(targetP);
  const ss = getSlotState(targetP, targetSlot);
  if (ss.pendingWinner) { toast('Колесо уже докручено — модификации заблокированы!'); return; }
  const it = ss.wheel[idx]; if (!it) return;
  if (me().coins < 70) { toast('Нужно 70 🪙 для ×2!'); return; }
  addCoins(activeUser, -70, 0);
  it.weight = +((it.weight || 1) * 2).toFixed(1);
  logEvent('⚖️', `увеличил сектор «${it.title}» в 2 раза${targetUser !== activeUser ? ' на колесе друга' : ''} (-70 🪙)`);
  savePaths({
    ['players/' + activeUser + '/coins']: me().coins,
    ['players/' + targetUser + '/slotStates/' + targetSlot]: ss,
    feed: state.feed
  });
  renderWheelArea();
  toast(`⚖️ Шанс «${it.title}» увеличен ×2!`);
}

function buyDeleteSector(targetUser, idx) {
  const targetP = state.players[targetUser];
  const targetSlot = targetUser === activeUser ? (me().wheelSlot || 'movie') : getViewedSlot(targetP);
  const ss = getSlotState(targetP, targetSlot);
  if (ss.pendingWinner) { toast('Колесо уже докручено — модификации заблокированы!'); return; }
  if (ss.wheel.length <= 2) { toast('На колесе должно остаться минимум 2 варианта!'); return; }
  const it = ss.wheel[idx]; if (!it) return;
  const free = (targetUser === activeUser && ss.activeCard?.buff === 'free_shield' && ss.activeCard.freeActionLeft > 0);
  if (!free && me().coins < 100) { toast('Нужно 100 🪙 для удаления сектора!'); return; }
  if (free) ss.activeCard.freeActionLeft--;
  else addCoins(activeUser, -100, 0);
  ss.wheel.splice(idx, 1);
  playSound('fart');
  logEvent('✂️', `удалил сектор «${it.title}»${targetUser !== activeUser ? ' с колеса друга' : ''}`);
  savePaths({
    ['players/' + activeUser + '/coins']: me().coins,
    ['players/' + targetUser + '/slotStates/' + targetSlot]: ss,
    feed: state.feed
  });
  renderWheelArea();
  toast(`✂️ Сектор «${it.title}» удалён!`);
}

function buyRestoreSector() {
  const p = me();
  const curSlot = p.wheelSlot || 'movie';
  const ss = getSlotState(p, curSlot);
  if (!ss.lastEliminated) return;
  if (p.coins < 60) { toast('Нужно 60 🪙 для восстановления сектора!'); return; }
  addCoins(activeUser, -60, 0);
  ss.wheel.splice(Math.min(ss.lastEliminated.index, ss.wheel.length), 0, ss.lastEliminated.item);
  const title = ss.lastEliminated.item.title;
  ss.lastEliminated = null;
  logEvent('♻️', `восстановил вылетевший сектор «${title}» (-60 🪙)`);
  saveMySlot(curSlot, { ['players/' + activeUser + '/coins']: p.coins, feed: state.feed });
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

function hasRussianOverview(text) {
  return /[а-яёА-ЯЁ]/.test(String(text || '').trim());
}

async function lookupSteamGameMeta(game) {
  const key = String(game.appid || '');
  if (!key) return { meta: null, fetched: false };
  if (state.steamMeta && state.steamMeta[key]) {
    return { meta: state.steamMeta[key], fetched: false };
  }
  if (!state.apiKeys?.rawg) return { meta: null, fetched: false };

  try {
    const r = await fetch(`https://api.rawg.io/api/games?key=${encodeURIComponent(state.apiKeys.rawg)}&search=${encodeURIComponent(game.title)}&page_size=4`);
    if (!r.ok) return { meta: null, fetched: false };
    const data = await r.json();
    const list = data?.results || [];
    const target = normTitle(game.title);

    let hit = list.find(x => normTitle(x.name) === target);
    if (!hit) {
      hit = list.find(x => {
        const nx = normTitle(x.name);
        return nx && target && (nx.startsWith(target) || target.startsWith(nx));
      });
    }
    if (!hit && list[0]) {
      const words = target.split(' ').filter(w => w.length >= 3);
      const n0 = normTitle(list[0].name);
      if (words.length && words.some(w => n0.includes(w))) hit = list[0];
    }

    const meta = hit ? {
      y: Number((hit.released || '').slice(0, 4)) || 0,
      mc: Number(hit.metacritic) || 0,
      r: hit.rating ? +Number(hit.rating).toFixed(2) : 0,
      g: (hit.genres || []).map(x => x.slug),
      rawgId: hit.id || 0
    } : { miss: 1 };

    if (!state.steamMeta) state.steamMeta = {};
    state.steamMeta[key] = meta;
    return { meta, fetched: true };
  } catch (e) {
    return { meta: null, fetched: false };
  }
}

function matchesSteamGameMeta(meta, spec) {
  if (!meta || meta.miss) return false;

  const checkYear = spec.mode === 'card'
    ? (spec.yFrom > 1995 || spec.yTo < 2026)
    : (spec.yFrom > 1990 || spec.yTo < 2025);
  if (checkYear) {
    if (!meta.y || meta.y < spec.yFrom || meta.y > spec.yTo) return false;
  }

  const reqGenre = spec.withGenre || (spec.mode === 'clean' ? spec.incGameGenre : '');
  const genres = Array.isArray(meta.g) ? meta.g : [];
  if (reqGenre && !genres.includes(reqGenre)) return false;

  const checkScore = spec.mode === 'card'
    ? (spec.minMeta > 55 || spec.maxMeta < 100)
    : (spec.minMeta > 60);
  if (checkScore) {
    const score = meta.mc > 0 ? meta.mc : (meta.r > 0 ? Math.round(meta.r * 19) : 0);
    if (!score || score < spec.minMeta || score > spec.maxMeta) return false;
  }

  return true;
}

/* ===================== v8.1.5: DEEP WHEEL SCAN, POOL STATS & LIGHTWEIGHT COOLDOWN ===================== */
const RECENT_WHEEL_STORAGE_KEY = 'kakaha_recent_wheel_v1';
const RECENT_WHEEL_LIMIT = 180;
let lastPoolFetchMeta = null;

function loadRecentWheelStore() {
  try {
    const raw = localStorage.getItem(RECENT_WHEEL_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return (parsed && typeof parsed === 'object') ? parsed : {};
  } catch (e) {
    return {};
  }
}

function getRecentWheelSet(userKey, slot) {
  const store = loadRecentWheelStore();
  const list = store?.[userKey]?.[slot];
  return new Set(Array.isArray(list) ? list : []);
}

function rememberRecentWheelItems(userKey, slot, items) {
  if (!userKey || !slot || !Array.isArray(items) || !items.length) return;
  try {
    const store = loadRecentWheelStore();
    if (!store[userKey] || typeof store[userKey] !== 'object') store[userKey] = {};
    const prev = Array.isArray(store[userKey][slot]) ? store[userKey][slot] : [];
    const next = [];
    const seen = new Set();
    items.forEach(it => {
      const id = String(it?.id || '').trim();
      if (id && !seen.has(id)) { seen.add(id); next.push(id); }
    });
    prev.forEach(id => {
      const s = String(id || '').trim();
      if (s && !seen.has(s)) { seen.add(s); next.push(s); }
    });
    store[userKey][slot] = next.slice(0, RECENT_WHEEL_LIMIT);
    localStorage.setItem(RECENT_WHEEL_STORAGE_KEY, JSON.stringify(store));
  } catch (e) {}
}

function pickUniqueRandomPages(maxP, count, usedSet) {
  const pages = [];
  let guard = 0;
  while (pages.length < count && usedSet.size < maxP && guard < 300) {
    guard++;
    const rp = Math.floor(Math.random() * maxP) + 1;
    if (!usedSet.has(rp)) {
      usedSet.add(rp);
      pages.push(rp);
    }
  }
  return pages;
}

async function fetchPoolCandidates(curSlot, ss, targetCount, extraSkipIds = new Set()) {
  const p = me();
  const spec = getEffectiveFilterSpec(curSlot, ss.activeCard);
  const bannedIds = new Set([...p.banList.map(b => b.id), ...state.globalTrash.map(b => b.id), ...extraSkipIds]);
  const bannedTitles = new Set([...p.banList.map(b => normTitle(b.title)), ...state.globalTrash.map(b => normTitle(b.title))]);
  const diaryTitles = new Set(state.diary.filter(d => d.users && d.users[activeUser]).map(d => normTitle(d.title)));
  const wheelTitles = new Set((ss.wheel || []).map(x => normTitle(x.title)));
  const recentIds = getRecentWheelSet(activeUser, curSlot);

  lastPoolFetchMeta = { totalPages: 0, totalResults: 0, fromCooldown: 0 };

  const allow = it => {
    const nt = normTitle(it.title);
    if (bannedIds.has(it.id) || (nt && bannedTitles.has(nt))) return false;
    if (extraSkipIds.size && nt && wheelTitles.has(nt)) return false;
    if (!spec.antiRepeat) return true;
    if (diaryTitles.has(nt)) return false;
    if (it.type !== 'game' && findKpArchiveItem(activeUser, it)) return false;
    return true;
  };

  let pool = [];
  const cooldownPool = [];
  const seenIds = new Set();
  const seenCooldownIds = new Set();

  const pushUnique = item => {
    if (!item || !item.id) return false;
    if (recentIds.has(item.id)) {
      if (!seenIds.has(item.id) && !seenCooldownIds.has(item.id)) {
        seenCooldownIds.add(item.id);
        cooldownPool.push(item);
      }
      return false;
    }
    if (pool.length < targetCount && !seenIds.has(item.id)) {
      seenIds.add(item.id);
      pool.push(item);
      return true;
    }
    return false;
  };

  const pushFromPage = (items, perPageCap) => {
    let added = 0;
    for (const it of shuffle(items)) {
      if (pool.length >= targetCount) break;
      if (perPageCap && added >= perPageCap) break;
      if (pushUnique(it)) added++;
    }
  };

  const finalizePool = () => {
    if (pool.length < targetCount && cooldownPool.length) {
      for (const it of shuffle(cooldownPool)) {
        if (pool.length >= targetCount) break;
        if (!seenIds.has(it.id)) {
          seenIds.add(it.id);
          pool.push(it);
          lastPoolFetchMeta.fromCooldown++;
        }
      }
    }
    return pool;
  };

  if (curSlot === 'movie') {
    if (state.apiKeys.tmdb) {
      try {
        const movieSorts = [
          'popularity.desc', 'vote_count.desc', 'vote_average.desc',
          'primary_release_date.desc', 'primary_release_date.asc', 'revenue.desc'
        ];
        const chosenSort = movieSorts[Math.floor(Math.random() * movieSorts.length)];
        let q = `/discover/movie?api_key=${encodeURIComponent(state.apiKeys.tmdb)}&language=ru-RU&sort_by=${chosenSort}&vote_average.gte=${spec.minR}&vote_average.lte=${spec.maxR}&vote_count.gte=${spec.minV}&primary_release_date.gte=${spec.yFrom}-01-01&primary_release_date.lte=${spec.yTo}-12-31`;
        if (spec.withGenre) {
          q += `&with_genres=${spec.withGenre}`;
        } else if (spec.mode === 'clean') {
          if (spec.incMovieGenre) q += `&with_genres=${spec.incMovieGenre}`;
          else if (spec.exclMovieGenres.length) q += `&without_genres=${spec.exclMovieGenres.join(',')}`;
        }
        if (spec.mode === 'clean' && spec.incCountry) {
          q += `&with_origin_country=${encodeURIComponent(spec.incCountry)}`;
        } else {
          const exC = new Set(spec.mode === 'clean' ? spec.exclCountries : DEFAULT_EXCL_COUNTRIES);
          if (spec.noUS) exC.add('US');
          if (exC.size) q += `&without_origin_country=${[...exC].join(',')}`;
        }
        if (spec.minRuntime) q += `&with_runtime.gte=${spec.minRuntime}`;

        const d1 = await tmdbFetchJson(q + '&page=1');
        if (d1) {
          const rawPages = Number(d1.total_pages) || 1;
          const maxP = Math.max(1, Math.min(rawPages, 450));
          lastPoolFetchMeta.totalPages = rawPages;
          lastPoolFetchMeta.totalResults = Number(d1.total_results) || 0;

          const mapMov = m => ({
            id:'tmdb_'+m.id, tmdbId:m.id, type:'movie', title:m.title||m.original_title, origTitle:m.original_title||'',
            year:(m.release_date||'').slice(0,4), poster:m.poster_path?'https://image.tmdb.org/t/p/w342'+m.poster_path:'',
            desc:m.overview||'', extRating:m.vote_average?+m.vote_average.toFixed(1):'', genres:[], countries:[], url:`https://www.themoviedb.org/movie/${m.id}`
          });

          if (maxP === 1) {
            pushFromPage((d1.results || []).filter(m => hasRussianOverview(m.overview)).map(mapMov).filter(allow), 0);
          } else {
            const usedPages = new Set();
            const perPageCap = (maxP >= 6 && targetCount >= 4) ? Math.max(2, Math.ceil(targetCount / 4)) : 0;
            const maxRounds = targetCount <= 2 ? 5 : 9;
            const batchSize = targetCount <= 2 ? 2 : 3;

            for (let round = 0; round < maxRounds && pool.length < targetCount && usedPages.size < maxP; round++) {
              const pages = pickUniqueRandomPages(maxP, batchSize, usedPages);
              if (!pages.length) break;
              const responses = await Promise.all(pages.map(rp =>
                rp === 1 ? Promise.resolve(d1) : tmdbFetchJson(q + '&page=' + rp).catch(() => null)
              ));
              for (const d2 of responses) {
                if (!d2 || !Array.isArray(d2.results)) continue;
                pushFromPage(d2.results.filter(m => hasRussianOverview(m.overview)).map(mapMov).filter(allow), round < 3 ? perPageCap : 0);
              }
            }
          }
        }
      } catch(e) {}
    }
    if (!pool.length && !cooldownPool.length && !state.apiKeys.tmdb) {
      shuffle(LOCAL_DB.filter(x => x.type==='movie' && allow(x))).forEach(pushUnique);
    }
  } else if (curSlot === 'series_anime') {
    const sub = getSlotState(p, 'series_anime').wheelSubType || 'mix';
    if (state.apiKeys.tmdb) {
      try {
        const tvSorts = [
          'popularity.desc', 'vote_count.desc', 'vote_average.desc',
          'first_air_date.desc', 'first_air_date.asc'
        ];
        const chosenSort = tvSorts[Math.floor(Math.random() * tvSorts.length)];
        const tvVotes = sub === 'anime' ? Math.max(180, Math.round((spec.minV || 500) * 0.35)) : Math.max(250, Math.round((spec.minV || 500) * 0.5));
        let q = `/discover/tv?api_key=${encodeURIComponent(state.apiKeys.tmdb)}&language=ru-RU&sort_by=${chosenSort}&vote_average.gte=${spec.minR}&vote_average.lte=${spec.maxR}&vote_count.gte=${tvVotes}&first_air_date.gte=${spec.yFrom}-01-01&first_air_date.lte=${spec.yTo}-12-31`;
        const withoutG = new Set(TV_JUNK_GENRES);
        if (sub === 'anime') {
          q += `&with_genres=16&with_original_language=ja`;
        } else if (sub === 'series') {
          withoutG.add(16);
        }
        q += `&without_genres=${[...withoutG].join(',')}`;

        if (spec.mode === 'clean' && spec.incCountry) {
          q += `&with_origin_country=${encodeURIComponent(spec.incCountry)}`;
        } else if (sub !== 'anime') {
          const exC = new Set(spec.mode === 'clean' ? spec.exclCountries : DEFAULT_EXCL_COUNTRIES);
          if (exC.size) q += `&without_origin_country=${[...exC].join(',')}`;
        }

        const d1 = await tmdbFetchJson(q + '&page=1');
        if (d1) {
          const rawPages = Number(d1.total_pages) || 1;
          const maxP = Math.max(1, Math.min(rawPages, 450));
          lastPoolFetchMeta.totalPages = rawPages;
          lastPoolFetchMeta.totalResults = Number(d1.total_results) || 0;

          const mapTv = m => {
            const isAn = sub === 'anime' || ((m.genre_ids||[]).includes(16) && m.original_language === 'ja');
            return {
              id:'tmdb_tv_'+m.id, tmdbId:m.id, type: isAn ? 'anime' : 'series', title:m.name||m.original_name, origTitle:m.original_name||'',
              year:(m.first_air_date||'').slice(0,4), poster:m.poster_path?'https://image.tmdb.org/t/p/w342'+m.poster_path:'',
              desc:m.overview||'', extRating:m.vote_average?+m.vote_average.toFixed(1):'', genres:[], countries:m.origin_country||[], url:`https://www.themoviedb.org/tv/${m.id}`
            };
          };

          if (maxP === 1) {
            pushFromPage((d1.results || []).filter(m => hasRussianOverview(m.overview)).map(mapTv).filter(allow), 0);
          } else {
            const usedPages = new Set();
            const perPageCap = (maxP >= 6 && targetCount >= 4) ? Math.max(2, Math.ceil(targetCount / 4)) : 0;
            const maxRounds = targetCount <= 2 ? 5 : 9;
            const batchSize = targetCount <= 2 ? 2 : 3;

            for (let round = 0; round < maxRounds && pool.length < targetCount && usedPages.size < maxP; round++) {
              const pages = pickUniqueRandomPages(maxP, batchSize, usedPages);
              if (!pages.length) break;
              const responses = await Promise.all(pages.map(rp =>
                rp === 1 ? Promise.resolve(d1) : tmdbFetchJson(q + '&page=' + rp).catch(() => null)
              ));
              for (const d2 of responses) {
                if (!d2 || !Array.isArray(d2.results)) continue;
                pushFromPage(d2.results.filter(m => hasRussianOverview(m.overview)).map(mapTv).filter(allow), round < 3 ? perPageCap : 0);
              }
            }
          }
        }
      } catch(e) {}
    }
    if (!pool.length && !cooldownPool.length && !state.apiKeys.tmdb) {
      shuffle(LOCAL_DB.filter(x => (x.type==='series' || x.type==='anime') && (sub==='mix' || x.type===sub) && allow(x))).forEach(pushUnique);
    }
  } else {
    if (spec.steamOnly) {
      const lib = state.steam[activeUser] || [];
      if (!lib.length) return [];
      const allowedGames = shuffle(lib.map(steamGameToMedia).filter(allow));
      if (!spec.needsSteamMeta || !state.apiKeys?.rawg) {
        allowedGames.forEach(pushUnique);
        return finalizePool();
      }

      const cached = [];
      const uncached = [];
      allowedGames.forEach(g => {
        const key = String(g.appid || '');
        if (key && state.steamMeta && state.steamMeta[key]) cached.push(g);
        else uncached.push(g);
      });

      // 1. Instantly check ALL cached games first (0 RAWG API calls)
      for (const g of cached) {
        if (pool.length >= targetCount) break;
        const meta = state.steamMeta[String(g.appid)];
        if (matchesSteamGameMeta(meta, spec)) {
          const rawObj = lib.find(x => x.id === g.appid);
          pushUnique(rawObj ? steamGameToMedia(rawObj) : g);
        }
      }

      // 2. If still not enough, scan uncached games via RAWG (limit counts only real API requests)
      if (pool.length < targetCount && uncached.length) {
        const maxApiScan = Math.min(uncached.length, 60);
        const batchSize = 6;
        const metaPatch = {};
        for (let i = 0; i < maxApiScan && pool.length < targetCount; i += batchSize) {
          const batch = uncached.slice(i, i + batchSize);
          const results = await Promise.all(batch.map(async g => {
            const res = await lookupSteamGameMeta(g);
            return { g, ...res };
          }));
          results.forEach(({ g, meta, fetched }) => {
            if (fetched && meta) metaPatch['steamMeta/' + g.appid] = meta;
            if (pool.length < targetCount && matchesSteamGameMeta(meta, spec)) {
              const rawObj = lib.find(x => x.id === g.appid);
              pushUnique(rawObj ? steamGameToMedia(rawObj) : g);
            }
          });
        }
        if (Object.keys(metaPatch).length) {
          savePaths(metaPatch);
        }
      }
      return finalizePool();
    } else if (state.apiKeys.rawg) {
      try {
        const rawgSorts = ['-rating', '-metacritic', '-added', '-released', '-ratings_count'];
        const chosenOrder = rawgSorts[Math.floor(Math.random() * rawgSorts.length)];
        let baseUrl = `https://api.rawg.io/api/games?key=${encodeURIComponent(state.apiKeys.rawg)}&ordering=${encodeURIComponent(chosenOrder)}&dates=${spec.yFrom}-01-01,${spec.yTo}-12-31&metacritic=${spec.minMeta},${spec.maxMeta}&page_size=25`;
        if (spec.plat) baseUrl += `&platforms=${spec.plat}`;
        if (spec.withGenre) baseUrl += `&genres=${spec.withGenre}`;
        else if (spec.mode === 'clean' && spec.incGameGenre) baseUrl += `&genres=${spec.incGameGenre}`;

        const exSet = new Set(spec.mode === 'clean' ? spec.exclGameGenres : []);
        const mapGames = list => (list || [])
          .filter(g => (spec.withGenre || (spec.mode === 'clean' && spec.incGameGenre)) || !(g.genres || []).some(gg => exSet.has(gg.slug)))
          .map(g => ({
            id:'rawg_'+g.id, rawgId:g.id, type:'game', title:g.name, year:(g.released||'').slice(0,4),
            poster:g.background_image||'', desc:'', extRating:g.metacritic||'', hours:g.playtime||'',
            genres:(g.genres||[]).map(x=>x.name), url:`https://rawg.io/games/${g.slug}`
          }))
          .filter(allow);

        const r1 = await fetch(baseUrl + '&page=1');
        if (r1.ok) {
          const d1 = await r1.json();
          const rawPages = Math.max(1, Math.ceil((d1.count || 25) / 25));
          const maxP = Math.max(1, Math.min(rawPages, 160));
          lastPoolFetchMeta.totalPages = rawPages;
          lastPoolFetchMeta.totalResults = Number(d1.count) || 0;

          if (maxP === 1) {
            pushFromPage(mapGames(d1.results), 0);
          } else {
            const usedPages = new Set();
            const perPageCap = (maxP >= 6 && targetCount >= 4) ? Math.max(2, Math.ceil(targetCount / 4)) : 0;
            const maxRounds = targetCount <= 2 ? 4 : 6;
            const batchSize = 2;

            for (let round = 0; round < maxRounds && pool.length < targetCount && usedPages.size < maxP; round++) {
              const pages = pickUniqueRandomPages(maxP, batchSize, usedPages);
              if (!pages.length) break;
              const responses = await Promise.all(pages.map(rp =>
                rp === 1 ? Promise.resolve(d1) : fetch(baseUrl + '&page=' + rp).then(r => r.ok ? r.json() : null).catch(() => null)
              ));
              for (const d2 of responses) {
                if (!d2 || !Array.isArray(d2.results)) continue;
                pushFromPage(mapGames(d2.results), round < 2 ? perPageCap : 0);
              }
            }
          }
        }
      } catch(e) {}
    }
    if (!pool.length && !cooldownPool.length && !state.apiKeys.rawg) {
      shuffle(LOCAL_DB.filter(x => x.type==='game' && allow(x))).forEach(pushUnique);
    }
  }
  return finalizePool();
}

async function loadPoolForActiveRound() {
  const p = me();
  const curSlot = p.wheelSlot || 'movie';
  const ss = getSlotState(p, curSlot);
  if (!ss.activeCard) { toast('Сначала вытяни карточку условия!'); return; }
  if (ss.hasSpun && ss.wheel.length >= 2) { toast('Колесо уже крутили! Для чистки жми ℹ️ → «В мусор и заменить».'); return; }

  const spec = getEffectiveFilterSpec(curSlot, ss.activeCard);

  if (spec.friendDropsOnly) {
    const recs = state.backlog.filter(b => b.owner === activeUser && b.recommendedBy);
    if (recs.length >= 2) {
      ss.wheel = recs.map(x => ({ ...x, weight: 1, addedBy: x.recommendedBy }));
      applyChaosToWheel(ss);
      saveMySlot(curSlot); renderWheelArea();
      toast(`📨 Загружено ${ss.wheel.length} вбросов от друга!`);
      return;
    }
  }

  if (curSlot === 'game' && spec.steamOnly && !(state.steam[activeUser] || []).length) {
    toast('Сначала загрузи Steam в настройках!'); return;
  }

  const btn = document.getElementById('btnLoadWheel');
  const prevBtnText = btn ? btn.textContent : '';
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Подбираю...'; }

  try {
    toast(spec.needsSteamMeta ? '🔍 Проверяю твой Steam через RAWG под условие...' : '🎲 Собираем свежий пул...');
    const pool = await fetchPoolCandidates(curSlot, ss, spec.slots);

    if (spec.steamOnly && pool.length < 2) {
      toast(`⚠️ В твоём Steam нашлось мало игр под это условие (${pool.length} шт.). Попробуй ещё раз, сними галочку Steam или рероллнь условие.`);
      return;
    }
    if (!pool.length) { toast('⚠️ База (TMDB/RAWG) ничего не вернула или временно не ответила — попробуй ещё раз или чуть ослабь фильтры!'); return; }
    ss.wheel = pool.map(x => ({ ...x, weight: 1, addedBy: 'auto' }));
    ss.collectionSourceId = null;
    ss.collectionSourceName = '';
    applyChaosToWheel(ss);
    rememberRecentWheelItems(activeUser, curSlot, pool);
    saveMySlot(curSlot);
    renderWheelArea();

    const meta = lastPoolFetchMeta || {};
    const pagesNote = meta.totalPages > 0 ? ` (в базе под фильтры: ${meta.totalPages} стр.)` : '';
    const cdNote = meta.fromCooldown > 0 ? ` · из недавних: ${meta.fromCooldown}` : '';
    toast(`🎲 Загружено ${ss.wheel.length} вариантов${pagesNote}${cdNote}`);
  } finally {
    if (btn) {
      btn.textContent = prevBtnText || '🎲 Загрузить варианты';
      renderWheelArea();
    }
  }
}

function applyChaosToWheel(ss) {
  if (ss.activeCard?.chaos === 'crooked') {
    ss.wheel.forEach(it => it.weight = +(0.4 + Math.random() * 4.5).toFixed(1));
  }
}

function loadWheelFromRecommendations() {
  const p = me(), ss = activeSlotState(p);
  if (!ss.activeCard) { toast('Сначала вытяни карточку условия!'); return; }
  if (ss.hasSpun && ss.wheel.length >= 2) { toast('Колесо уже крутили в этом раунде!'); return; }
  let recs = state.backlog.filter(b => b.owner === activeUser && b.recommendedBy);
  if (!recs.length) { toast('От друга пока нет вбросов!'); return; }
  let skipped = 0;
  if (document.getElementById('fAntiRepeat')?.checked) {
    const filtered = recs.filter(x => !isMediaAlreadySeenByUser(activeUser, x));
    skipped = recs.length - filtered.length;
    if (filtered.length >= 2) recs = filtered;
    else if (skipped > 0) toast('⚠️ Среди вбросов есть уже просмотренные (оставлены, т.к. меньше 2 новых).');
  }
  ss.wheel = recs.map(x => ({ ...x, weight: 1, addedBy: x.recommendedBy }));
  saveMyPlayer(); renderWheelArea();
  if (skipped > 0 && recs.length >= 2) toast(`📨 Загружено ${ss.wheel.length} вбросов (скрыто ${skipped} уже виденных)`);
}
function loadWheelFromBacklog() {
  const p = me(), ss = activeSlotState(p);
  if (!ss.activeCard) { toast('Сначала вытяни карточку условия!'); return; }
  if (ss.hasSpun && ss.wheel.length >= 2) { toast('Колесо уже крутили в этом раунде!'); return; }
  const mine = state.backlog.filter(b => b.owner === activeUser);
  if (!mine.length) { toast('Твой бэклог пуст!'); return; }
  ss.wheel = mine.map(x => ({ ...x, weight: 1, addedBy: activeUser }));
  saveMyPlayer(); renderWheelArea();
}
function clearWheel() {
  const p = me(), ss = activeSlotState(p);
  if (ss.pendingWinner || (ss.hasSpun && ss.wheel.length >= 2)) { toast('После прокрутки очищать колесо нельзя!'); return; }
  ss.wheel = []; ss.collectionSourceId = null; ss.collectionSourceName = ''; playSound('fart'); saveMySlot(p.wheelSlot || 'movie'); renderWheelArea();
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
  saveMySlot(p.wheelSlot || 'movie'); renderWheelArea();
}

function openItemInfo(i) {
  const ss = activeSlotState(viewedPlayer());
  const it = ss.wheel[i]; if (!it) return;
  const isMe = !viewingFriendWheel;
  const blind = ss.activeCard?.chaos === 'blind' && !ss.pendingWinner;
  const canTrash = isMe && !ss.pendingWinner && !blind;
  const gLink = `https://www.google.com/search?q=${encodeURIComponent(it.title + ' ' + (TYPE_META[it.type]?.label||''))}`;
  document.getElementById('infoModalContent').innerHTML = `
    <h3><span>ℹ️ Карточка</span><button class="small" onclick="closeModal('infoModal')">✕</button></h3>
    <div class="row" style="align-items:flex-start;flex-wrap:nowrap;">
      ${it.poster ? `<img src="${esc(it.poster)}" style="width:100px;border-radius:10px;flex-shrink:0;">` : `<div style="width:80px;height:110px;background:var(--bg2);border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:32px;flex-shrink:0;">${typeIcon(it.type)}</div>`}
      <div class="col" style="gap:6px;flex:1;min-width:0;">
        <div style="font-size:17px;font-weight:800;">${esc(it.title)}</div>
        <div class="muted">${typeIcon(it.type)} ${it.year || ''} ${it.extRating ? '• ★ ' + it.extRating : ''}</div>
        ${getMarathonBadgeHtmlForItem(viewingFriendWheel ? friendKey() : activeUser, it)}
        <p style="font-size:13px;">${esc(it.desc || 'Описание не подгрузилось.')}</p>
        <div class="row">
          ${it.url ? `<a href="${esc(it.url)}" target="_blank" class="tag">🔗 Карточка</a>` : ''}
          ${kinopoiskLinkTag(it)}${hltbLinkTag(it)}
          <a href="${gLink}" target="_blank" class="tag">🔍 Google</a>
        </div>
        ${canTrash ? `
          <div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border);">
            <button type="button" id="btnTrashReplace" class="small danger" onclick="trashAndReplaceWheelItem(${i})">🗑️ В общий мусор и заменить (0 🪙)</button>
            <div class="muted" style="font-size:11px;margin-top:4px;">Для неигровых/несмотрибельных позиций и шоу. Улетит в Ленту (друг может оштрафовать -25 🪙 за абуз).</div>
          </div>` : ''}
      </div>
    </div>`;
  openModal('infoModal');
}

async function trashAndReplaceWheelItem(idx) {
  if (viewingFriendWheel) return;
  const p = me();
  const curSlot = p.wheelSlot || 'movie';
  const ss = getSlotState(p, curSlot);
  if (ss.pendingWinner) return;
  const it = ss.wheel[idx];
  if (!it) return;

  const btn = document.getElementById('btnTrashReplace');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Подбираю замену...'; }

  if (!state.globalTrash.some(x => x.id === it.id)) {
    state.globalTrash.unshift({ id: it.id, title: it.title, type: it.type, reason: 'Слив мусора с колеса', by: activeUser, ts: Date.now() });
  }

  const skipIds = new Set(ss.wheel.map(x => x.id));
  skipIds.add(it.id);
  const repl = await fetchPoolCandidates(curSlot, ss, 1, skipIds);

  if (repl.length) {
    const w = ss.activeCard?.chaos === 'crooked' ? +(0.4 + Math.random() * 4.5).toFixed(1) : (it.weight || 1);
    ss.wheel.splice(idx, 1, { ...repl[0], weight: w, addedBy: 'auto' });
    rememberRecentWheelItems(activeUser, curSlot, [repl[0]]);
  } else {
    ss.wheel.splice(idx, 1);
  }

  state.feed.unshift({
    id: Date.now() + '_' + Math.random().toString(36).slice(2,6),
    user: activeUser,
    icon: '🗑️',
    text: `отправил «${it.title}» в мусор с колеса${repl.length ? ` (замена: «${repl[0].title}»)` : ''}`,
    ts: Date.now(),
    techReroll: { title: it.title, reason: 'Слив мусора с колеса', fined: false }
  });
  if (state.feed.length > 60) state.feed.length = 60;

  saveMySlot(curSlot, { globalTrash: state.globalTrash, feed: state.feed });
  closeModal('infoModal');
  renderWheelArea();
  renderBanLists();
  playSound('fart');
  toast(repl.length ? `🗑️ «${it.title}» → в мусор! Заменено на «${repl[0].title}»` : `🗑️ «${it.title}» отправлен в мусор!`);
}

/* ===================== v8.2.1: PAID COLLECTION PASS ON CLEAN ROLL (150 🪙) & SECTOR REPLACE ===================== */
const COLLECTION_WHEEL_COST = 150;
let pendingReplaceSectorIdx = -1;

function mapCollectionItemToWheelSector(x) {
  return {
    id: x.sourceId || x.id,
    tmdbId: x.tmdbId || '',
    rawgId: x.rawgId || '',
    type: x.type || 'movie',
    title: x.title,
    year: x.year || '',
    poster: x.poster || '',
    desc: x.desc || '',
    genres: Array.isArray(x.genres) ? x.genres : [],
    extRating: x.extRating || '',
    url: x.url || '',
    weight: 1,
    addedBy: 'auto'
  };
}

function openCollectionWheelModal() {
  const p = me();
  const curSlot = p.wheelSlot || 'movie';
  const ss = getSlotState(p, curSlot);
  if (!ss.activeCard || ss.activeCard.cat !== 'clean') {
    toast('Загрузка из коллекции доступна только при выпадении «Чистого ролла»!');
    return;
  }
  if (p.contracts?.[curSlot]) {
    toast('Сначала закрой активный контракт в этом слоте!');
    return;
  }
  if (ss.pendingWinner || (ss.hasSpun && ss.wheel.length >= 2)) {
    toast('Колесо уже крутили в этом раунде!');
    return;
  }
  const cols = Array.isArray(state.collections) ? state.collections : [];
  const body = document.getElementById('collectionWheelModalBody');
  if (!body) return;

  if (!cols.length) {
    body.innerHTML = '<p class="muted" style="text-align:center;padding:18px;">Коллекций пока нет — создай первую на вкладке «Коллекции».</p>';
    openModal('collectionWheelModal');
    return;
  }

  const paid = Boolean(ss.activeCard.collectionPass);
  const spec = getEffectiveFilterSpec(curSlot, ss.activeCard);
  const slotTarget = Math.max(2, spec.slots || 10);

  const infoHtml = paid
    ? `<div class="col-pass-banner paid">✅ Доступ к коллекциям на этот «Чистый ролл» уже оплачен! Выбери папку — подтянется до <b>${slotTarget}</b> случайных вариантов, и любой из них потом можно заменить вручную кнопкой 🔄.</div>`
    : `<div class="col-pass-banner">🪙 Доступ к коллекциям на этот «Чистый ролл» стоит <b>${COLLECTION_WHEEL_COST} 🪙</b> (у тебя сейчас: <b>${p.coins} 🪙</b>).<br>Подтянется до <b>${slotTarget}</b> вариантов из выбранной папки, а ненужные можно будет заменить вручную кнопкой 🔄 до крутки.</div>`;

  const listHtml = cols.map(c => {
    const items = Array.isArray(c.items) ? c.items : [];
    const plannedCnt = items.filter(x => x.status !== 'done').length;
    const canPick = items.length >= 2;
    return `
      <div class="col-pick-row">
        <div class="col-pick-copy">
          <b>🗂️ ${esc(c.name)}</b>
          <span class="muted" style="font-size:11.5px;">Всего: ${items.length} · В планах: ${plannedCnt} · Создал: ${esc(USERS[c.createdBy]?.name || 'участник')}</span>
        </div>
        <button type="button" class="small primary" ${!canPick ? 'disabled title="Нужно минимум 2 элемента"' : ''} onclick="applyCollectionToCleanRoll('${esc(c.id)}')">
          ${paid ? '🎡 Загрузить' : `🪙 ${COLLECTION_WHEEL_COST} · Выбрать`}
        </button>
      </div>`;
  }).join('');

  body.innerHTML = infoHtml + `<div class="col-pick-list">${listHtml}</div>`;
  openModal('collectionWheelModal');
}

function applyCollectionToCleanRoll(collectionId, forcedSlot = null) {
  const p = me();
  const curSlot = forcedSlot || p.wheelSlot || 'movie';
  const ss = getSlotState(p, curSlot);
  if (!ss.activeCard || ss.activeCard.cat !== 'clean') {
    toast('Загрузка из коллекции доступна только при выпадении «Чистого ролла»!');
    return false;
  }
  if (p.contracts?.[curSlot]) {
    toast(`Слот «${SLOT_META[curSlot].label}» занят активным контрактом!`);
    return false;
  }
  if (ss.pendingWinner || (ss.hasSpun && ss.wheel.length >= 2)) {
    toast('Колесо в этом раунде уже крутили!');
    return false;
  }
  const col = (state.collections || []).find(c => c.id === collectionId);
  if (!col || !Array.isArray(col.items) || col.items.length < 2) {
    toast('В коллекции должно быть минимум 2 элемента!');
    return false;
  }

  let justPaid = false;
  if (!ss.activeCard.collectionPass) {
    if (p.coins < COLLECTION_WHEEL_COST) {
      toast(`Нужно ${COLLECTION_WHEEL_COST} 🪙 для загрузки из коллекции (у тебя ${p.coins} 🪙)!`);
      return false;
    }
    if (!confirm(`Потратить ${COLLECTION_WHEEL_COST} 🪙 за загрузку тайтлов из коллекции «${col.name}» на этот Чистый ролл?`)) {
      return false;
    }
    addCoins(activeUser, -COLLECTION_WHEEL_COST, 0);
    ss.activeCard.collectionPass = true;
    justPaid = true;
  }

  const spec = getEffectiveFilterSpec(curSlot, ss.activeCard);
  const targetCount = Math.max(2, spec.slots || 10);

  const planned = shuffle(col.items.filter(x => x.status !== 'done'));
  const doneFallback = shuffle(col.items.filter(x => x.status === 'done'));
  const ordered = [...planned, ...doneFallback];

  // Softly prefer titles not in diary / KP archive when antiRepeat is enabled, but always fill up to targetCount
  const diaryTitles = new Set(state.diary.filter(d => d.users && d.users[activeUser]).map(d => normTitle(d.title)));
  const fresh = [];
  const seenFallback = [];
  ordered.forEach(it => {
    const nt = normTitle(it.title);
    const alreadySeen = spec.antiRepeat && (diaryTitles.has(nt) || (it.type !== 'game' && findKpArchiveItem(activeUser, it)));
    if (alreadySeen) seenFallback.push(it);
    else fresh.push(it);
  });

  const picked = [...fresh, ...seenFallback].slice(0, targetCount);
  p.wheelSlot = curSlot;
  ss.wheel = picked.map(mapCollectionItemToWheelSector);
  ss.collectionSourceId = col.id;
  ss.collectionSourceName = col.name;
  applyChaosToWheel(ss);

  if (justPaid) {
    logEvent('🗂️', `потратил ${COLLECTION_WHEEL_COST} 🪙 и загрузил коллекцию «${col.name}» на Чистый ролл (${ss.wheel.length} сект.)`);
  }
  savePaths({
    ['players/' + activeUser + '/coins']: p.coins,
    ['players/' + activeUser + '/wheelSlot']: p.wheelSlot,
    ['players/' + activeUser + '/slotStates/' + curSlot]: ss,
    ...(justPaid ? { feed: state.feed } : {})
  });
  closeModal('collectionWheelModal');
  renderHUD();
  renderWheelArea();
  toast(`🗂️ Загружено ${ss.wheel.length} вариантов из «${col.name}»! Ненужные можно заменить кнопкой 🔄.`);
  return true;
}

function openCollectionReplaceModal(sectorIdx) {
  const p = me();
  const curSlot = p.wheelSlot || 'movie';
  const ss = getSlotState(p, curSlot);
  if (ss.hasSpun || ss.pendingWinner) {
    toast('После начала крутки ручная замена недоступна!');
    return;
  }
  if (!ss.collectionSourceId) return;
  const currentItem = ss.wheel[sectorIdx];
  if (!currentItem) return;

  pendingReplaceSectorIdx = sectorIdx;
  const hdr = document.getElementById('collectionReplaceHeader');
  if (hdr) {
    hdr.innerHTML = `Заменяем <b>${esc(currentItem.title)}</b> на другой тайтл из папки <b>«${esc(ss.collectionSourceName || 'Коллекция')}»</b>:`;
  }
  const searchEl = document.getElementById('collectionReplaceSearch');
  if (searchEl) searchEl.value = '';
  renderCollectionReplaceList();
  openModal('collectionReplaceModal');
  if (searchEl) setTimeout(() => searchEl.focus(), 60);
}

function renderCollectionReplaceList() {
  const box = document.getElementById('collectionReplaceList');
  if (!box) return;
  const p = me();
  const curSlot = p.wheelSlot || 'movie';
  const ss = getSlotState(p, curSlot);
  const col = (state.collections || []).find(c => c.id === ss.collectionSourceId);
  if (!col || !Array.isArray(col.items)) {
    box.innerHTML = '<p class="muted" style="text-align:center;padding:16px;">Коллекция не найдена.</p>';
    return;
  }

  const onWheelTitles = new Set((ss.wheel || []).map(x => normTitle(x.title)));
  const q = (document.getElementById('collectionReplaceSearch')?.value || '').trim().toLowerCase();

  let candidates = col.items.filter(it => !onWheelTitles.has(normTitle(it.title)));
  if (q) {
    candidates = candidates.filter(it => (it.title || '').toLowerCase().includes(q));
  }
  // Planned items first, then alphabetical
  candidates.sort((a, b) => {
    const aDone = a.status === 'done' ? 1 : 0;
    const bDone = b.status === 'done' ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;
    return String(a.title || '').localeCompare(String(b.title || ''), 'ru');
  });

  if (!candidates.length) {
    box.innerHTML = `<p class="muted" style="text-align:center;padding:16px;">${q ? 'Ничего не нашлось по запросу.' : 'Все тайтлы из этой коллекции уже на колесе!'}</p>`;
    return;
  }

  box.innerHTML = candidates.slice(0, 120).map(it => `
    <div class="col-replace-row" onclick="confirmCollectionSectorReplace('${esc(it.id)}')">
      ${it.poster ? `<img src="${esc(it.poster)}" alt="" loading="lazy">` : `<div class="col-replace-ph">${typeIcon(it.type)}</div>`}
      <div class="col-replace-copy">
        <b>${esc(it.title)}</b>
        <span>${typeIcon(it.type)} ${it.year || '—'}${it.extRating ? ' · ★ ' + it.extRating : ''}${it.status === 'done' ? ' · ✓ готово' : ' · в планах'}</span>
      </div>
      <span class="tag" style="flex-shrink:0;">Выбрать</span>
    </div>`).join('');
}

function confirmCollectionSectorReplace(collectionItemId) {
  const p = me();
  const curSlot = p.wheelSlot || 'movie';
  const ss = getSlotState(p, curSlot);
  if (ss.hasSpun || ss.pendingWinner) {
    closeModal('collectionReplaceModal');
    return;
  }
  const col = (state.collections || []).find(c => c.id === ss.collectionSourceId);
  const picked = col?.items?.find(x => x.id === collectionItemId);
  const old = ss.wheel[pendingReplaceSectorIdx];
  if (!picked || !old) return;

  const replacement = mapCollectionItemToWheelSector(picked);
  replacement.weight = old.weight || 1;
  ss.wheel.splice(pendingReplaceSectorIdx, 1, replacement);
  pendingReplaceSectorIdx = -1;

  saveMySlot(curSlot);
  closeModal('collectionReplaceModal');
  renderWheelArea();
  toast(`🔄 Заменено: «${old.title}» → «${picked.title}»`);
}
