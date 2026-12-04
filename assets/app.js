(() => {
  'use strict';
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const icon = name => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const storage = {
    get(key, fallback) { try { const value = localStorage.getItem(`yasno-${key}`); return value ? JSON.parse(value) : fallback; } catch (_) { return fallback; } },
    set(key, value) { try { localStorage.setItem(`yasno-${key}`, JSON.stringify(value)); } catch (_) {} }
  };

  // Системный лист «Поделиться»: title + осмысленный текст + ссылка.
  async function shareLink({ title, text, url }) {
    const abs = /^https?:/i.test(url || '') ? url : location.origin + (url || '/');
    const payload = { title, url: abs };
    if (text) payload.text = text;
    if (navigator.share && (!navigator.canShare || navigator.canShare(payload))) {
      try { await navigator.share(payload); return true; }
      catch (e) { if (e && e.name === 'AbortError') return false; }
    }
    try {
      await navigator.clipboard.writeText(abs);
      window.showToast('Системный «Поделиться» недоступен — ссылка скопирована');
      return true;
    } catch (_) {
      window.showToast('Не получилось — скопируй ссылку из адресной строки');
      return false;
    }
  }

  window.EAZY = { $, $$, icon, escapeHtml, storage, shareLink };

  const CATALOG = Array.isArray(window.CATALOG) ? window.CATALOG : [];
  const getTasks = typeof window.getTasks === 'function' ? window.getTasks : () => [];
  const brokenMsg = '<div class="empty-state"><h3>Кажется, с сайтом беда 🛠</h3><p>Данные не загрузились. Напиши нам — починим быстро.</p><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:12px"><a class="button button-primary" href="https://t.me/eazy_official" target="_blank" rel="noopener noreferrer">Telegram</a><a class="button button-secondary" href="https://github.com/myeazy/myeazy.github.io/issues" target="_blank" rel="noopener noreferrer">GitHub</a></div></div>';

  function applyTheme(dark) {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    $$('#menu-theme use').forEach(u => u.setAttribute('href', dark ? '#i-sun' : '#i-moon'));
    $('meta[name="theme-color"]')?.setAttribute('content', dark ? '#131517' : '#f4f2ec');
  }
  applyTheme(document.documentElement.dataset.theme === 'dark');

  function toggleTheme(x, y) {
    const dark = document.documentElement.dataset.theme !== 'dark';
    try { localStorage.setItem('yasno-theme', dark ? 'dark' : 'light'); } catch (_) {}
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isYandex = /YaBrowser/i.test(navigator.userAgent);
    if (reduced) { applyTheme(dark); return; }
    if (!isYandex && document.startViewTransition) {
      const vt = document.startViewTransition(() => applyTheme(dark));
      vt.ready.then(() => {
        const cx = x ?? innerWidth / 2, cy = y ?? innerHeight / 2;
        const r = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy));
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${cx}px ${cy}px)`, `circle(${r}px at ${cx}px ${cy}px)`] },
          { duration: 480, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' }
        );
      }).catch(() => {});
      return;
    }
    const cx = x ?? innerWidth / 2, cy = y ?? innerHeight / 2;
    const r = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy));
    const clip = document.createElement('div');
    clip.className = 'theme-reveal';
    clip.dataset.to = dark ? 'dark' : 'light';
    document.body.appendChild(clip);
    const anim = clip.animate(
      [{ clipPath: `circle(0px at ${cx}px ${cy}px)` }, { clipPath: `circle(${r}px at ${cx}px ${cy}px)` }],
      { duration: 450, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }
    );
    anim.onfinish = () => {
      applyTheme(dark);
      clip.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).onfinish = () => clip.remove();
    };
  }
  window.toggleTheme = toggleTheme;

  const trapTab = (container, e) => {
    const focusables = [...container.querySelectorAll('a[href], button:not([disabled]), input')].filter(el => el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0], last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  window.showToast = message => {
    let toast = $('.toast');
    if (!toast) { toast = document.createElement('div'); toast.className = 'toast'; toast.setAttribute('role', 'status'); document.body.append(toast); }
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(window.toastTimer);
    window.toastTimer = setTimeout(() => toast.classList.remove('visible'), 2800);
  };

  let currentExamId = storage.get('exam', null);
  const activeExam = () => CATALOG.find(e => e.id === currentExamId) || CATALOG.find(e => e.active) || CATALOG[0];
  const firstSubject = () => (activeExam()?.subjects || []).find(s => s.active)?.id || null;
  const subjectMeta = sid => activeExam().subjects.find(s => s.id === sid) || null;
  const taskUrl = (sid, id) => `/task/?subject=${sid}&id=${id}`;
  // Shared by every exam/subject picker. Favorites never change the current selection.
  const favoriteStorage = 'exam-favorites-v1';
  const readFavorites = () => {
    const saved = storage.get(favoriteStorage, []);
    return new Set(Array.isArray(saved) ? saved : []);
  };
  let favorites = readFavorites();
  const byFavorite = (a,b) => Number(favorites.has(b)) - Number(favorites.has(a));
  const heart = (key,label) => `<button type="button" class="favorite-heart" data-favorite="${escapeHtml(key)}" aria-label="Избранное: ${escapeHtml(label)}" aria-pressed="${favorites.has(key)}" title="Избранное"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.5-9-9a5 5 0 0 1 9-4.5 5 5 0 0 1 9 4.5c-2 4.5-9 9-9 9Z"/></svg></button>`;
  const orderExams = () => [...CATALOG].sort((a,b) => byFavorite(`exam:${a.id}`,`exam:${b.id}`));
  const announceFavorites = () => window.dispatchEvent(new Event('eazy:favorites'));
  Object.assign(window.EAZY,{heart,byFavorite,orderExams});
  document.addEventListener('click', e => {
    const button=e.target.closest('[data-favorite]');
    if (!button) return;
    const key=button.dataset.favorite;
    if (!favorites.delete(key)) favorites.add(key);
    storage.set(favoriteStorage,[...favorites]);
    announceFavorites();
  });
  window.addEventListener('storage', e => {
    if (e.key !== null && e.key !== `yasno-${favoriteStorage}`) return;
    favorites = readFavorites();
    announceFavorites();
  });
  window.addEventListener('eazy:favorites', () => $$('[data-favorite]').forEach(b => b.setAttribute('aria-pressed',String(favorites.has(b.dataset.favorite)))));

  const orderSubjects = subs => [...subs].sort((x, y) => {
    const priority=byFavorite(`subject:${x.id}`,`subject:${y.id}`);
    if (priority) return priority;
    if (x.id === currentSubject) return -1;
    if (y.id === currentSubject) return 1;
    if (x.active !== y.active) return x.active ? -1 : 1;
    return x.name.localeCompare(y.name, 'ru');
  });

  const guides = window.SUBJECT_GUIDES || {};
  const guideUrl = sid => `/app/?subject=${encodeURIComponent(sid)}#subject-guide`;
  const openable = sid => !!subjectMeta(sid) && (getTasks(sid).length || Object.hasOwn(guides,sid));
  const requested = new URLSearchParams(location.search).get('subject');
  let currentSubject = openable(requested) ? requested : storage.get('subject', firstSubject());
  if (!openable(currentSubject)) currentSubject = firstSubject();
  if (openable(requested)) storage.set('subject',currentSubject);
  const lessonUrl = (sid,t) => taskUrl(sid,t.lessonId || t.id);
  const guideCard = sid => {
    const g = Object.hasOwn(guides,sid) ? guides[sid] : null;
    if (!g) return '';
    const [code,score,format,prep,strategy] = g;
    const english = sid === 'angliysky';
    const scoreText = !score ? 'Точное значение в отчёте не опубликовано' : english ? score : `${score} из 100`;
    return `<section class="subject-guide" id="subject-guide" aria-labelledby="guide-title" tabindex="-1" hidden>
      <h2 id="guide-title">${escapeHtml(subjectMeta(sid).name)}: обзор экзамена</h2>
      <div class="subject-guide-body"><p>${escapeHtml(format)}</p><h3>Средний результат ЕГЭ‑2026</h3><p><strong>${escapeHtml(scoreText)}</strong>${english ? ' — сумма средних первичных баллов по пяти разделам (таблица 4), не тестовый балл.' : !score ? '. ФИПИ отмечает рост по сравнению с 2025 годом.' : ' тестовых баллов.'} Это статистика, а не проходной балл в вуз. <a href="https://doc.fipi.ru/ege/analiticheskie-i-metodicheskie-materialy/2026/${code}_mr_2026.pdf">Источник: ФИПИ</a>.</p><h3>Как готовиться</h3><p>${escapeHtml(prep)}</p><h3>С чего начать на экзамене</h3><p>${escapeHtml(strategy)}</p><p><a href="https://fipi.ru/ege/demoversii-specifikacii-kodifikatory">Демоверсии и спецификации ФИПИ</a></p><a href="#catalog-grid">← К списку заданий</a></div></section>`;
  };

  function taskCard(task, sid) {
    const isGuide = task.isGuide;
    const card = task.ready ? 'a' : 'article';
    return `<${card} class="task-card${task.ready ? '' : ' placeholder'}"${task.ready ? ` href="${isGuide ? '#subject-guide' : lessonUrl(sid, task)}" aria-label="${isGuide ? 'Открыть обзор предмета' : `Открыть разбор задания ${escapeHtml(task.numberLabel || task.id)}: ${escapeHtml(task.title)}`}"` : ' aria-disabled="true"'}>
      <div class="task-card-top"><span class="task-number">${isGuide ? 'Обзор предмета' : task.numberLabel?.startsWith('Устное') ? escapeHtml(task.numberLabel) : 'Задание ' + escapeHtml(task.numberLabel || String(task.id).padStart(2, '0'))}</span><span class="task-level">${escapeHtml(task.level || '')}</span></div>
      <h3>${escapeHtml(task.title)}</h3><p>${escapeHtml(task.short)}</p>
      <span class="card-ghost" aria-hidden="true">${isGuide ? 'ЕГЭ' : escapeHtml(task.numberLabel || String(task.id).padStart(2, '0'))}</span>
      <div class="task-card-bottom">${task.ready ? `<span>${isGuide ? 'Открыть обзор' : task.lessonId ? 'Общий разбор №19–24' : `${icon('clock')} ${task.time} мин чтения`}</span><span class="card-arrow" aria-hidden="true">↗</span>` : `<span class="card-tags"><span class="card-tag">скоро</span><span class="card-tag">${task.category === 'code' ? 'Python' : 'теория'}</span></span><span class="task-level">В работе</span>`}</div>
    </${card}>`;
  }

  const catalogGrid = $('#catalog-grid');
  if (catalogGrid && !firstSubject()) {
    catalogGrid.innerHTML = brokenMsg;
    $('#catalog-empty').hidden = true;
    const cs = $('#catalog-search');
    if (cs) cs.disabled = true;
  }
  if (catalogGrid && firstSubject()) {
    const syncGuide = () => {
      const panel = $('#subject-guide');
      if (!panel) return;
      panel.hidden = location.hash !== '#subject-guide';
      if (!panel.hidden) requestAnimationFrame(() => { panel.focus({preventScroll:true}); panel.scrollIntoView(); });
    };
    window.addEventListener('hashchange',syncGuide);
    const renderCatalog = () => {
      const query = ($('#catalog-search').value || '').trim().toLowerCase();
      const list = getTasks(currentSubject).filter(task => {
        const haystack = [task.numberLabel || task.id, task.section, task.title, task.short, ...(task.tags || [])].join(' ').toLowerCase();
        return haystack.includes(query);
      });
      const overview = $('#subject-overview');
      if (overview && overview.dataset.subject !== currentSubject) {
        overview.innerHTML = guideCard(currentSubject);
        overview.dataset.subject = currentSubject;
        syncGuide();
      }
      let section = '';
      const guide = Object.hasOwn(guides,currentSubject) && !query ? taskCard({isGuide:true,ready:true,title:subjectMeta(currentSubject).name,short:'Формат экзамена, средний балл, подготовка и стратегия.'},currentSubject) : '';
      catalogGrid.innerHTML = guide + list.map(task => {
        const heading = task.section && task.section !== section ? `<h2 class="catalog-section-title">${escapeHtml(task.section)}</h2>` : '';
        section = task.section;
        return heading + taskCard(task,currentSubject);
      }).join('');
      $('#catalog-empty').hidden = list.length > 0 || (!query && !!guides[currentSubject]);
      $('#catalog-pending').hidden = !!query || getTasks(currentSubject).length > 0;
    };
    $('#catalog-search').addEventListener('input', renderCatalog);
    $('#reset-catalog')?.addEventListener('click', () => { $('#catalog-search').value = ''; renderCatalog(); });
    const syncSubjectLabel = () => {
      const meta = subjectMeta(currentSubject);
      if (meta) $$('[data-select="subject"] > span').forEach(el => el.textContent = meta.caseForm);
      $$('[data-select="exam"] > span').forEach(el => el.textContent = activeExam().label);
    };
    syncSubjectLabel();
    window.addEventListener('eazy:exam', e => {
      const exam = CATALOG.find(x => x.id === e.detail);
      if (!exam || !exam.active) return;
      currentExamId = exam.id;
      storage.set('exam', exam.id);
      const first = (exam.subjects.find(s => s.active && getTasks(s.id).length) || {}).id;
      if (first) { currentSubject = first; storage.set('subject', first); }
      syncSubjectLabel();
      renderCatalog();
    });
    window.addEventListener('eazy:subject', e => {
      const sid = e.detail;
      if (!openable(sid)) return;
      currentSubject = sid;
      storage.set('subject', sid);
      history.replaceState(null,'',`/app/?subject=${encodeURIComponent(sid)}`);
      syncSubjectLabel();
      renderCatalog();
    });
    renderCatalog();
  }

  const allSearchable = () => CATALOG.filter(e => e.active).flatMap(e =>
    e.subjects.filter(s => s.active).flatMap(s =>
      getTasks(s.id).map(t => ({ ...t, _sid: s.id, _sname: s.name }))));
  const taskMatches = query => {
    const q = query.trim().toLowerCase();
    return allSearchable().filter(t => [t.numberLabel || t.id, t.section, t.title, t.short, t._sname, ...(t.tags || [])].join(' ').toLowerCase().includes(q));
  };
  const resultRow = (task, i, sel) => `<${task.ready ? 'a' : 'div'} class="search-result${sel ? ' selected' : ''}" role="option" id="sr-${i}" aria-selected="${sel}" ${task.ready ? `href="${lessonUrl(task._sid,task)}"` : 'aria-disabled="true"'}><span class="task-number">${task.numberLabel?.startsWith('Устное') ? escapeHtml(task.numberLabel) : '№ ' + escapeHtml(task.numberLabel || task.id)}</span><span class="search-result-title">${escapeHtml(task.title)}<small>${escapeHtml(task.short)} · ${escapeHtml(task._sname)}</small></span><span class="status-label">${task.ready ? 'Разбор →' : 'скоро'}</span></${task.ready ? 'a' : 'div'}>`;

  const menuBtn = $('.menu-btn');
  if (menuBtn) {
    const CHEV = '<svg class="acc-chev" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>';
    const menuExams = CATALOG.length ? orderExams().map(exam => {
      if (!exam.active) {
        return `<div class="acc" data-acc="${exam.id}" data-favorite-row="exam:${exam.id}">
          <button class="acc-head disabled" type="button"><span class="acc-title">${exam.label}</span><span class="menu-soon">скоро</span>${CHEV}</button>${heart(`exam:${exam.id}`,exam.label)}
        </div>`;
      }
      const subjects = orderSubjects(exam.subjects.filter(s => s.inMenu || Object.hasOwn(guides,s.id))).map(s => {
        const tasks = getTasks(s.id);
        return `<div class="acc" data-acc="${s.id}" data-favorite-row="subject:${s.id}">
          <button class="acc-head sub" aria-expanded="false"><span class="acc-title">${s.name}</span>${CHEV}</button>${heart(`subject:${s.id}`,s.name)}
          <div class="acc-body"><div class="menu-tasks"><a class="menu-guide" href="${guideUrl(s.id)}">Обзор предмета →</a>${tasks.map(t => {
            const label = t.numberLabel?.startsWith('Устное') ? escapeHtml(t.numberLabel) : `№${escapeHtml(t.numberLabel || t.id)}`;
            return t.ready ? `<a href="${lessonUrl(s.id,t)}">${label}</a>` : `<span class="off" aria-disabled="true">${label}</span>`;
          }).join('')}</div></div>
        </div>`;
      }).join('');
      return `<div class="acc open" data-acc="${exam.id}" data-favorite-row="exam:${exam.id}">
        <button class="acc-head open" aria-expanded="true"><span class="acc-title">${exam.label}</span>${CHEV}</button>${heart(`exam:${exam.id}`,exam.label)}
        <div class="acc-body open">${subjects}</div>
      </div>`;
    }).join('') : '<div class="search-placeholder">Кажется, с сайтом беда — напиши нам: t.me/eazy_official</div>';

    const ov = document.createElement('div');
    ov.className = 'menu-overlay';
    ov.id = 'menu-overlay';
    ov.hidden = true;
    ov.innerHTML = `
      <div class="menu-panel" role="dialog" aria-modal="true" aria-label="Меню">
        <div class="menu-head">
          <div class="menu-brand"><a class="menu-logo" href="/app/">EAZY<span class="brand-dot">.</span></a><span class="menu-tagline">Every Answer Zips to You</span></div>
          <button class="icon-button menu-close" aria-label="Закрыть меню"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
        </div>
        <div class="menu-search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input id="menu-search-input" type="search" placeholder="Предмет или экзамен…" autocomplete="off" aria-label="Поиск по предметам"></div>
        <div class="menu-scroll">
          <div class="menu-results" id="menu-results" hidden></div>
          <div class="menu-nav" id="menu-nav">${menuExams}</div>
        </div>
        <div class="menu-foot">
          <a class="menu-link accent" href="/support/"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9Z"/></svg> Поддержать</a>
          <a class="icon-button menu-mini" href="/info/" aria-label="О проекте"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.1"/></svg></a>
          <button class="icon-button menu-mini" id="menu-theme" aria-label="Сменить тему"><svg viewBox="0 0 24 24"><use href="#i-moon"/></svg></button>
        </div>
      </div>`;
    document.body.appendChild(ov);

    const openMenu = () => { ov.hidden = false; menuBtn.setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden'; requestAnimationFrame(() => ov.classList.add('open')); ov.querySelector('.menu-close').focus(); };
    const closeMenu = () => { ov.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; menuBtn.focus(); setTimeout(() => { if (!ov.classList.contains('open')) ov.hidden = true; }, 240); };
    menuBtn.addEventListener('click', () => ov.hidden ? openMenu() : closeMenu());
    ov.querySelector('.menu-close').addEventListener('click', closeMenu);
    ov.addEventListener('click', e => { if (e.target === ov) closeMenu(); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !ov.hidden) closeMenu();
      if (e.key === 'Tab' && !ov.hidden) trapTab(ov, e);
    });

    ov.querySelectorAll('.acc-head:not(.disabled)').forEach(head => {
      head.addEventListener('click', () => {
        const acc = head.parentElement;
        const body = acc.querySelector(':scope > .acc-body');
        if (!body) return;
        const willOpen = !body.classList.contains('open');
        [...acc.parentElement.children].forEach(sib => {
          if (sib !== acc && sib.classList.contains('acc')) {
            sib.querySelector(':scope > .acc-body')?.classList.remove('open');
            sib.querySelector(':scope > .acc-head')?.classList.remove('open');
            sib.querySelector(':scope > .acc-head')?.setAttribute('aria-expanded', 'false');
          }
        });
        body.classList.toggle('open', willOpen);
        head.classList.toggle('open', willOpen);
        head.setAttribute('aria-expanded', String(willOpen));
      });
    });
    ov.querySelectorAll('.acc-head.disabled').forEach(b => b.addEventListener('click', () => window.showToast('Этот раздел скоро появится')));
    ov.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
    ov.querySelector('#menu-theme').addEventListener('click', e => {
      const b = e.currentTarget.getBoundingClientRect();
      toggleTheme(b.left + b.width / 2, b.top + b.height / 2);
    });

    const menuSearch = ov.querySelector('#menu-search-input');
    const menuResults = ov.querySelector('#menu-results');
    const menuNav = ov.querySelector('#menu-nav');
    const renderMenuSearch = () => {
      if (!menuSearch.value.trim()) { menuResults.hidden = true; menuNav.hidden = false; return; }
      const q = menuSearch.value.trim().toLowerCase();
      const rows = [];
      CATALOG.forEach(exam => {
        if (exam.label.toLowerCase().includes(q)) rows.push({ title: exam.label, sub: exam.active ? 'Каталог заданий' : 'раздел скоро появится', href: exam.active ? '/app/' : null, sid: null, key: `exam:${exam.id}` });
        exam.subjects.forEach(s => {
          if (s.name.toLowerCase().includes(q) || s.caseForm.includes(q)) rows.push({ title: s.name, sub: exam.label + (s.active ? ' · каталог' : ' · обзор предмета'), href: Object.hasOwn(guides,s.id) ? guideUrl(s.id) : null, sid: s.id, key: `subject:${s.id}` });
        });
      });
      menuResults.innerHTML = rows.length ? rows.sort((a,b) => byFavorite(a.key,b.key)).map(r => `<div class="favorite-search-row">${r.href
        ? `<a class="search-result" href="${r.href}"${r.sid ? ` data-subject="${r.sid}"` : ''}><span class="search-result-title">${r.title}<small>${r.sub}</small></span><span class="status-label">Открыть →</span></a>`
        : `<div class="search-result"><span class="search-result-title">${r.title}<small>${r.sub}</small></span><span class="status-label">скоро</span></div>`}${heart(r.key,r.title)}</div>`).join('')
        : '<div class="search-placeholder">Ничего не найдено. Попробуй «информатика».</div>';
      menuResults.hidden = false;
      menuNav.hidden = true;
      menuResults.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
        if (a.dataset.subject) storage.set('subject', a.dataset.subject);
        closeMenu();
      }));
    };
    menuSearch.addEventListener('input',renderMenuSearch);
    const reorder = parent => {
      if (!parent) return;
      const rows = Array.from(parent.children).filter(row => row.dataset.favoriteRow);
      const sorted = [...rows].sort((a,b) => byFavorite(a.dataset.favoriteRow,b.dataset.favoriteRow) ||
        (a.dataset.favoriteRow.startsWith('exam:') ? CATALOG.findIndex(ex => `exam:${ex.id}` === a.dataset.favoriteRow) - CATALOG.findIndex(ex => `exam:${ex.id}` === b.dataset.favoriteRow) : 0));
      if (rows.some((r,i) => sorted[i] !== r)) sorted.forEach(row => parent.append(row));
    };
    // Keep a stable base order for subjects when a favorite is removed.
    const subjectParents = [...menuNav.querySelectorAll('[data-favorite-row^="exam:"] > .acc-body')];
    const baseOrders = new Map(subjectParents.map(parent => [parent, Array.from(parent.children).sort((a,b) => {
      const subjects=CATALOG.find(ex => ex.id===parent.parentElement.dataset.acc).subjects;
      const x=subjects.find(s => s.id===a.dataset.acc), y=subjects.find(s => s.id===b.dataset.acc);
      return (x.id===currentSubject ? -1 : y.id===currentSubject ? 1 : Number(y.active)-Number(x.active) || x.name.localeCompare(y.name,'ru'));
    })]));
    window.addEventListener('eazy:favorites', () => {
      const focused=document.activeElement;
      const key=ov.contains(focused) ? focused.dataset.favorite : null;
      reorder(menuNav);
      baseOrders.forEach((rows,parent) => {
        const sorted=[...rows].sort((a,b) => byFavorite(a.dataset.favoriteRow,b.dataset.favoriteRow));
        if (sorted.some((r,i) => parent.children[i] !== r)) sorted.forEach(row => parent.append(row));
      });
      if (!menuResults.hidden) renderMenuSearch();
      if (key) [...(menuResults.hidden ? menuNav : menuResults).querySelectorAll('[data-favorite]')].find(b => b.dataset.favorite === key)?.focus({preventScroll:true});
    });

    applyTheme(document.documentElement.dataset.theme === 'dark');
  }

  const shareBtn = $('#share-btn');
  if (shareBtn) {
    shareBtn.addEventListener('click', () => shareLink({
      title: 'EAZY — разборы ЕГЭ',
      text: 'Смотри, я нашёл EAZY — понятные разборы заданий ЕГЭ: теория, примеры, код и тренировка',
      url: 'https://myeazy.github.io/'
    }));
  }

  const contribList = $('#contrib-list');
  if (contribList) {
    const renderContribs = list => {
      contribList.innerHTML = list.map(c => `<a class="contrib" href="${c.html_url}" target="_blank" rel="noopener noreferrer"><img src="${c.avatar_url}" alt="${escapeHtml(c.login)}" loading="lazy"><span>${escapeHtml(c.login)}</span></a>`).join('');
    };
    const cached = storage.get('contributors', null);
    if (cached && Date.now() - cached.at < 3600000) renderContribs(cached.list);
    fetch('https://api.github.com/repos/myeazy/myeazy.github.io/contributors')
      .then(r => r.ok ? r.json() : Promise.reject(new Error('github')))
      .then(list => {
        if (Array.isArray(list) && list.length) {
          storage.set('contributors', { at: Date.now(), list: list.map(c => ({ login: c.login, html_url: c.html_url, avatar_url: c.avatar_url })) });
          renderContribs(list);
        }
      })
      .catch(() => { if (!cached) contribList.innerHTML = '<p class="contrib-empty">Пока пусто — стань первым контрибьютором.</p>'; });
  }

  const overlay = $('#search-overlay');
  if (overlay) {
    const input = $('#global-search');
    const results = $('#search-results');
    let selected = 0, matches = [], previousFocus;
    input?.setAttribute('role', 'combobox');
    input?.setAttribute('aria-expanded', 'false');
    input?.setAttribute('aria-controls', 'search-results');
    results?.setAttribute('role', 'listbox');
    const renderSearch = () => {
      matches = taskMatches(input.value).slice(0, 8);
      selected = Math.min(selected, Math.max(0, matches.length - 1));
      results.innerHTML = matches.length ? matches.map((task, i) => resultRow(task, i, i === selected)).join('') : '<div class="search-placeholder">Ничего не найдено. Попробуй «маска» или «13».</div>';
      if (matches.length) input.setAttribute('aria-activedescendant', `sr-${selected}`);
      else input.removeAttribute('aria-activedescendant');
    };
    const openSearch = () => { previousFocus = document.activeElement; overlay.hidden = false; document.body.style.overflow = 'hidden'; input.value = ''; selected = 0; renderSearch(); input.setAttribute('aria-expanded', 'true'); input.focus(); };
    const closeSearch = () => { overlay.hidden = true; document.body.style.overflow = ''; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); previousFocus?.focus(); };
    $('.modal-close')?.addEventListener('click', closeSearch);
    overlay.addEventListener('click', e => { if (e.target === overlay) closeSearch(); });
    input?.addEventListener('input', () => { selected = 0; renderSearch(); });
    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); overlay.hidden ? openSearch() : closeSearch(); }
      if (overlay.hidden) return;
      if (e.key === 'Escape') closeSearch();
      if (e.key === 'Tab') trapTab(overlay, e);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!matches.length) return;
        e.preventDefault();
        selected = (selected + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length;
        renderSearch();
      }
      if (e.key === 'Enter' && matches[selected]?.ready) window.location.href = lessonUrl(matches[selected]._sid, matches[selected]);
    });
  }

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    let reloaded = false;
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloaded || !hadController) return;
      reloaded = true;
      location.reload();
    });
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then(reg => reg.update()).catch(() => {}));
  }
})();
