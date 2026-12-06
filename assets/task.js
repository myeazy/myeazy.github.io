(() => {
  'use strict';
  const { $, icon, escapeHtml, storage } = window.EAZY;
  const params = new URLSearchParams(location.search);
  const requestedId = Number(params.get('id'));
  const dataOk = typeof window.getTask === 'function' && typeof window.getTasks === 'function' && Array.isArray(window.CATALOG) && window.CATALOG.some(e => e.active && e.subjects.some(s => s.active));
  const basicExam=window.CATALOG?.find(e=>e.id==='ege-basic');
  const savedExam=localStorage.getItem('yasno-exam');
  const firstActiveSubject = dataOk ? (((savedExam==='ege-basic'?basicExam:(window.CATALOG.find(e=>e.id===savedExam)||window.CATALOG.find(e=>e.id==='ege')||window.CATALOG.find(e=>e.active)||window.CATALOG[0])).subjects||[]).find(s=>s.active)||{}).id : null;
  const subjectId = params.get('subject') || localStorage.getItem('yasno-subject-ege-basic') || firstActiveSubject;
  const requestedTask = dataOk && subjectId ? window.getTask(requestedId, subjectId) : null;
  const id = requestedTask?.lessonId || requestedId;
  const taskMeta = id === requestedId ? requestedTask : window.getTask(id, subjectId);
  const subjectData = dataOk ? (window.CATALOG.flatMap(e => e.subjects).find(s => s.id === subjectId) || basicExam?.subjects.find(s=>s.id===subjectId) || {}) : {};
  const subjectName = subjectData.name || subjectId;
  const subjectCase = subjectData.caseForm || String(subjectName).toLowerCase();
  const taskLabel = subjectId === 'angliysky' && id === 19 ? '19–24' : taskMeta?.numberLabel || String(id);
  const numberedTitle = taskMeta?.numberLabel?.startsWith('Устное') ? taskLabel : `Задание ${taskLabel}`;
  const root = $('#lesson-content');
  if (params.get('view') === 'overview') {
    const back = `/app/?subject=${encodeURIComponent(subjectId || '')}`;
    const guides = window.SUBJECT_GUIDES || {};
    const guide = Object.hasOwn(guides,subjectId) ? guides[subjectId] : null;
    if (!guide || !subjectData.name) {
      document.title = 'Обзор не найден — EAZY';
      $('#breadcrumb-task').textContent = 'Обзор не найден';
      root.innerHTML = '<div class="empty-state"><h1>Обзор не найден</h1><p>Выбери предмет в каталоге.</p><a class="button button-primary" href="/app/">К каталогу</a></div>';
      return;
    }
    const [code,score,format,prep,strategy] = guide;
    const english = subjectId === 'angliysky';
    const baseMath = subjectId === 'matematika_baza';
    const subjectCrumb = $('#breadcrumb-subject');
    subjectCrumb.textContent = subjectName;
    subjectCrumb.href = back;
    $('#breadcrumb-task').textContent = 'Обзор';
    document.title = `${subjectName}: обзор экзамена — EAZY`;
    const scoreText = baseMath ? 'Средний тестовый балл для базового уровня здесь не приводится: не подменяем его показателем профильного экзамена.' : !score ? 'Точное среднее в отчёте не указано. ФИПИ отмечает рост по сравнению с 2025 годом.' : english
      ? `<strong>${escapeHtml(score)}</strong> — сумма средних первичных баллов по пяти разделам (таблица 4), не тестовый балл.`
      : `<strong>${escapeHtml(score)} из 100</strong> тестовых баллов.`;
    const sections = [
      ['format','Что проверяют',escapeHtml(format)],
      ['score','Средний результат ЕГЭ‑2026',`${scoreText} Это статистика, а не проходной балл в вуз. ${baseMath ? '<a class="text-link" href="https://doc.fipi.ru/ege/demoversii-specifikacii-kodifikatory/2027/ma_11_2027.zip">Источник формата: демоверсия и спецификация ФИПИ‑2027</a>.' : `<a class="text-link" href="https://doc.fipi.ru/ege/analiticheskie-i-metodicheskie-materialy/2026/${escapeHtml(code)}_mr_2026.pdf">Источник: ФИПИ</a>.`}`],
      ['prep','Как готовиться',escapeHtml(prep)],
      ['strategy','С чего начать на экзамене',escapeHtml(strategy)]
    ];
    root.innerHTML = `<header class="lesson-header"><h1>${escapeHtml(subjectName)}</h1><p class="lesson-description">Обзор ЕГЭ: формат, результаты и стратегия</p></header>
      <div class="lesson-layout"><div class="lesson-content">${sections.map(([id,title,text],i) => `<section id="${id}" class="lesson-section"><h2><span class="section-index">0${i+1}</span>${title}</h2><p>${text}</p></section>`).join('')}
      <p><a class="text-link" href="https://fipi.ru/ege/demoversii-specifikacii-kodifikatory">Демоверсии и спецификации ФИПИ</a></p><nav class="lesson-nav"><a href="${escapeHtml(back)}">← К карточкам предмета</a></nav></div>
      <aside class="lesson-aside"><div class="toc"><p class="toc-title">Содержание</p><nav>${sections.map(([id,title])=>`<a href="#${id}">${title}</a>`).join('')}</nav></div></aside></div>`;
    if (sections.some(([id]) => location.hash === '#'+id)) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
    return;
  }
  let task = null;

  const shareLink = window.EAZY.shareLink;

  function figBlock(fig) {
    if (!fig || !fig.svg) return '';
    return `<figure class="figure-card">${fig.svg}${fig.caption ? `<figcaption>${escapeHtml(fig.caption)}</figcaption>` : ''}</figure>`;
  }
  const normFormula = f => Array.isArray(f) ? { title: f[0], text: f[1] } : f;

  function normalize(value) {
    return String(value).trim().toLowerCase().replace(/\s+/g, ' ').replace(/,\s*(?=\d)/g, '.').replace(/[ё]/g, 'е');
  }
  function highlightCode(source) {
    let s = escapeHtml(source);
    const stash = [];
    s = s.replace(/(#[^\n]*|('[^'\n]*'|"[^"\n]*"))/g, m => { stash.push(m); return `\x00${stash.length - 1}\x00`; });
    s = s.replace(/\b(from|import|for|in|if|all|range|break|print|def|return|while|len|int|not|and|or|with|as|strict)\b/g, '<span class="code-keyword">$1</span>');
    s = s.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="code-number">$1</span>');
    s = s.replace(/(\x00\d+\x00)/g, token => {
      const m = stash[Number(token.replace(/\x00/g, ''))];
      const cls = m.startsWith('#') ? 'code-comment' : 'code-string';
      return `<span class="${cls}">${m}</span>`;
    });
    return s.replace(/\b(ip_network|product|max|min|abs|count)\b/g, '<span class="code-function">$1</span>');
  }
  function mathTex(src) {
    const GREEK = { alpha:'α', beta:'β', gamma:'γ', delta:'δ', theta:'θ', lambda:'λ', mu:'μ', pi:'π', sigma:'σ', phi:'φ', varphi:'φ', omega:'ω' };
    const OPS = { cdot:'·', times:'×', pm:'±', geq:'≥', leq:'≤', neq:'≠', to:'→', Rightarrow:'⇒', infty:'∞', deg:'°', approx:'≈', in:'∈' };
    const FN = ['log', 'ln', 'sin', 'cos', 'tg', 'ctg', 'lim', 'min', 'max'];
    let s = escapeHtml(src);
    s = s.replace(/\\begin\{[a-zA-Z*]+\}/g, '').replace(/\\end\{[a-zA-Z*]+\}/g, '');
    s = s.replace(/\\text\{([^{}]*)\}/g, '<span class="m-fn">$1</span>');
    s = s.replace(/\\overline\{([^{}]*)\}/g, '<span class="m-overline">$1</span>');
    s = s.replace(/\\left/g, '').replace(/\\right/g, '');
    s = s.replace(/\\\\/g, '<br>');
    let prev;
    do {
      prev = s;
      s = s.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/, '<span class="m-frac"><span class="m-num">$1</span><span class="m-den">$2</span></span>');
    } while (s !== prev);
    s = s.replace(/\\sqrt\[([^\]]*)\]\{([^{}]*)\}/g, '<span class="m-sqrt"><span class="m-root">$1</span>√<span class="m-sqrt-body">$2</span></span>');
    s = s.replace(/\\sqrt\{([^{}]*)\}/g, '<span class="m-sqrt">√<span class="m-sqrt-body">$1</span></span>');
    s = s.replace(/\\vec\{([^{}]*)\}/g, '<span class="m-vec">$1</span>');
    s = s.replace(/\\([a-zA-Z]+)/g, (m, name) => GREEK[name] || OPS[name] || (FN.includes(name) ? '<span class="m-fn">' + name + '</span>' : name));
    s = s.replace(/\^\{([^{}]*)\}/g, '<sup>$1</sup>').replace(/\^(\S)/g, '<sup>$1</sup>');
    s = s.replace(/_\{([^{}]*)\}/g, '<sub>$1</sub>').replace(/_(\S)/g, '<sub>$1</sub>');
    return '<span class="m">' + s + '</span>';
  }
  function mathInline(html) {
    return String(html).replace(/\$([^$]+)\$/g, (m, tex) => mathTex(tex));
  }
  function videoEmbed(url) {
    const u = typeof url === 'string' ? url : '';
    const ytId = (u.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/) || [])[1];
    const rtId = (u.match(/rutube\.ru\/video\/([\da-f]+)/) || [])[1];
    if (ytId) return `https://www.youtube-nocookie.com/embed/${ytId}`;
    if (rtId) return `https://rutube.ru/play/embed/${rtId}/`;
    return null;
  }

  function renderBroken() {
    document.title = 'Что-то сломалось — EAZY';
    $('#breadcrumb-task').textContent = 'Ошибка';
    root.innerHTML = `<div class="empty-state" style="margin-top:10px"><h2 style="font-size:22px">Кажется, с сайтом беда 🛠</h2><p>Данные не загрузились так, как надо. Напиши нам — починим быстро.</p><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:16px"><a class="button button-primary" href="https://t.me/eazy_official" target="_blank" rel="noopener noreferrer">Написать в Telegram</a><a class="button button-secondary" href="https://github.com/myeazy/myeazy.github.io/issues" target="_blank" rel="noopener noreferrer">Issue на GitHub</a></div></div>`;
  }

  function render() {
    const content = (window.EAZY_CONTENT || {})[id] || null;
    task = taskMeta ? { ...taskMeta, ...(content || {}) } : null;
    $('#breadcrumb-task').textContent = task ? taskLabel : 'Не найдено';
    const bcSubject = $('#breadcrumb-subject');
    if (bcSubject) {
      bcSubject.textContent = subjectName;
      bcSubject.href = `/app/?subject=${encodeURIComponent(subjectId)}`;
      bcSubject.addEventListener('click', () => {
        storage.set('subject', subjectId);
        if (subjectId === 'matematika_baza') storage.set('exam', 'ege-basic');
      });
    }
    if (!task) {
      root.innerHTML = `<div class="empty-state"><h3>Такого задания нет</h3><p>Проверь ссылку или выбери номер из каталога.</p><a class="button button-primary" href="/app/">К каталогу</a></div>`;
      document.title = 'Задание не найдено — EAZY';
      return;
    }
    document.title = `${numberedTitle}: ${task.title} — EAZY`;
    if (taskMeta.ready && !content) {
      root.innerHTML = `<div class="empty-state" style="margin-top:10px"><h2 style="font-size:22px">Разбор не загрузился</h2><p>Похоже, сбоит соединение или кеш браузера. Чаще всего помогает обычное обновление страницы.</p><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:16px"><button class="button button-primary" id="lesson-retry" type="button">Обновить страницу</button><a class="button button-secondary" href="/app/">В каталог</a></div></div>`;
      $('#lesson-retry')?.addEventListener('click', () => location.reload());
      return;
    }
    if (!taskMeta.ready) {
      const firstReady = window.getTasks(subjectId).find(x => x.ready);
      const altHref = firstReady ? `/task/?subject=${subjectId}&id=${firstReady.id}` : '/app/';
      const altLabel = firstReady ? `Открыть задание ${firstReady.id}` : 'В каталог';
      root.innerHTML = `<div class="empty-state" style="margin-top:10px"><h2 style="font-size:22px">Задание ${task.id}. ${escapeHtml(task.title)}</h2><p>${escapeHtml(task.short)}.<br>Полный разбор уже в работе — загляни позже, а пока посмотри готовые номера.</p><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:16px"><a class="button button-primary" href="${altHref}">${altLabel}</a><a class="button button-secondary" href="/app/">Все задания</a></div></div>`;
      return;
    }
    const subjectTasks = window.getTasks(subjectId);
    const ready = subjectTasks.filter(t => t.ready && (!t.lessonId || t.lessonId === t.id));
    const readyIdx = ready.findIndex(t => t.id === task.id);
    const prev = readyIdx > 0 ? ready[readyIdx - 1] : null;
    const next = readyIdx >= 0 && readyIdx < ready.length - 1 ? ready[readyIdx + 1] : null;
    const embed = task.video ? videoEmbed(task.video) : null;
    const answers = storage.get(`answers-${subjectId}-${task.id}`, {});

    const hasVideo = !!task.video;
    const hasCode = !!task.code;
    const hasDerivation = Array.isArray(task.derivation) && task.derivation.length > 0;
    const examples = task.examples || [];
    const errors = task.errors || [];
    const hasErrorsOnly = !hasCode && errors.length > 0;
    const practices = task.practices || [];

    const formulasBlock = `<div class="formula-grid">${(task.formulas || []).map(raw => {
      const f = normFormula(raw);
      return `<div class="formula-card${f.figure ? ' with-figure' : ''}"><h4>${escapeHtml(f.title)}</h4>${figBlock(f.figure)}<p>${mathInline(f.text)}</p></div>`;
    }).join('')}</div>`;
    const stepsBlock = `<p class="sec-label">Алгоритм решения</p><ol class="algorithm-list">${(task.steps || []).map(s => `<li>${mathInline(s)}</li>`).join('')}</ol>`;
    const exampleBlock = task.example ? `<div class="worked-example"><div class="example-problem"><p>${mathInline(task.example.text)}</p></div><div class="example-solution"><p>${mathInline(task.example.solution)}</p><div class="example-answer">${icon('check')} Ответ: <strong>${mathInline(escapeHtml(task.example.answer))}</strong></div></div></div>` : '';
    const examplesBlock = examples.length ? `<div class="example-list">${examples.map(ex => `
      <details class="example-item">
        <summary><span class="ex-title">${escapeHtml(ex.title)}</span><span class="ex-chev" aria-hidden="true"></span></summary>
        <div class="ex-body">
          <p class="ex-task">${mathInline(ex.text)}</p>
          ${figBlock(ex.figure)}
          <div class="ex-solution"><p>${mathInline(ex.solution)}</p><div class="ex-answer">Ответ: <strong>${mathInline(escapeHtml(ex.answer))}</strong></div></div>
        </div>
      </details>`).join('')}</div>` : '';
    const errorsBox = `<div class="errors-box">${errors.map(e => `<div class="error-item"><button type="button" aria-expanded="false">${icon('plus')}<span>${mathInline(escapeHtml(e))}</span></button><p class="error-detail" hidden>Обрати на это внимание при проверке решения: именно здесь чаще всего теряют балл в этом номере.</p></div>`).join('')}</div>`;
    const codePanel = `<div class="code-panel"><div class="code-toolbar"><span class="file-tab">решение.py</span><span>python 3.12</span><button class="copy-code" data-copy>${icon('copy')} Копировать</button></div><pre><code>${highlightCode(task.code)}</code></pre><div class="code-note">${icon('info')} Код можно вставить в IDLE или редактор на экзамене — библиотеки из стандартной поставки разрешены.</div></div>`;

    const cheatView = `
      <section class="lesson-section"><p class="sec-label">${task.cheatTables ? 'Грамматические таблицы' : task.openPractice ? 'План и полезные фразы' : 'Формулы и чертежи'}</p>${task.cheatTables ? task.cheatTables.join('<br>') + '<p>V1: write; V2: wrote; V3: written. Маркеры — подсказки, не правило. В бланке: WASBUILT без пробелов.</p>' : formulasBlock}</section>
      <section class="lesson-section">${stepsBlock}</section>`;

    let fullNo = 0;
    const fnum = () => String(++fullNo).padStart(2, '0');
    const fullView = `
      <section class="lesson-section" id="theory"><h2><span class="section-index">${fnum()}</span>Теория без воды</h2>
        <p class="lead">${mathInline(task.theory)}</p>
        ${figBlock(task.figure)}
      </section>
      <section class="lesson-section" id="plan"><h2><span class="section-index">${fnum()}</span>Пошаговый план решения</h2>
        ${stepsBlock}
      </section>
      ${hasDerivation ? `<section class="lesson-section" id="derivation"><h2><span class="section-index">${fnum()}</span>${escapeHtml(task.derivationTitle || 'Почему формулы работают')}</h2>
        <div class="proof-list">${task.derivation.map(d => `<div class="proof-card"><h3>${escapeHtml(d.title)}</h3><div class="proof-text">${mathInline(d.text)}</div></div>`).join('')}</div>
      </section>` : ''}
      ${examples.length ? `<section class="lesson-section" id="examples"><h2><span class="section-index">${fnum()}</span>Примеры из КИМ по типам</h2>${examplesBlock}</section>` : ''}
      ${task.example ? `<section class="lesson-section" id="example"><h2><span class="section-index">${fnum()}</span>Разбираем на примере</h2>${exampleBlock}</section>` : ''}
      ${hasVideo ? `<section class="lesson-section" id="video"><h2><span class="section-index">${fnum()}</span>Видеоразбор</h2>
        <div class="video-card"><div class="video-placeholder"><button class="video-play-button" aria-label="Загрузить видео">${icon('play')}</button><div class="video-info"><h3>${escapeHtml(task.videoTitle)}</h3><p>${escapeHtml(task.videoAuthor)} · загрузится после нажатия</p><a class="text-link" href="${task.video}" target="_blank" rel="noopener noreferrer">Открыть на сайте источника ↗</a></div></div></div>
      </section>` : ''}
      ${hasCode ? `<section class="lesson-section" id="code"><h2><span class="section-index">${fnum()}</span>Проверяем кодом</h2>
        <div class="material-tabs" role="tablist"><button class="material-tab active" data-tab="code" role="tab">Python-код</button><button class="material-tab" data-tab="mistakes" role="tab">Типичные ошибки</button></div>
        <div id="panel-code" role="tabpanel">${codePanel}</div>
        <div id="panel-mistakes" role="tabpanel" hidden>${errorsBox}</div>
      </section>` : (hasErrorsOnly ? `<section class="lesson-section" id="errors"><h2><span class="section-index">${fnum()}</span>Типичные ошибки</h2>${errorsBox}</section>` : '')}
      ${task.openPractice ? `<section class="lesson-section" id="open-practice"><h2><span class="section-index">${fnum()}</span>Самостоятельная тренировка</h2>${task.openPractice}</section>` : ''}
      ${practices.length ? `<section class="lesson-section" id="practice"><div class="practice-header"><h2><span class="section-index">${fnum()}</span>Тренировка</h2></div>
        <div class="practice-area">${practices.map((p, i) => {
          const saved = answers[i];
          const savedFeedback = saved ? (saved.correct
            ? `<strong>Верно.</strong><div class="answer-explanation">${mathInline(p.explanation)}</div>`
            : task.retryPractice ? '<strong>Пока не сходится. Попробуй ещё раз.</strong>' : `<strong>Не сходится.</strong> Правильный ответ: <strong>${mathInline(escapeHtml(p.answer))}</strong>.<div class="answer-explanation">${mathInline(p.explanation)}</div>`) : '';
          return `${p.group ? `<h3 class="practice-group-title">${escapeHtml(p.group)}</h3>` : ''}<article class="practice-card ${saved ? (saved.correct ? 'correct' : 'incorrect') : ''}" data-index="${i}">
            <div class="practice-card-header"><span class="practice-label">Задача ${escapeHtml(p.number || i + 1)}</span><h3>${mathInline(p.text)}</h3>${figBlock(p.figure)}</div>
            <div class="practice-controls"><input class="answer-input" type="text" inputmode="text" aria-label="Ответ к задаче ${escapeHtml(p.number || i + 1)}" placeholder="Твой ответ" value="${saved ? escapeHtml(saved.value) : ''}" autocomplete="off"><div class="practice-btns"><button class="hint-button" data-hint="${i}">Подсказка</button><button class="button button-primary" data-check="${i}">${icon('check')} Проверить</button></div></div>
            <div class="practice-feedback" aria-live="polite">${savedFeedback}</div>${task.retryPractice ? `<details><summary>Показать решение</summary><p>${escapeHtml(p.answer)}. ${mathInline(p.explanation)}</p></details>` : ''}
          </article>`;
        }).join('')}</div>
      </section>` : ''}`;

    const views = { cheat: cheatView, full: fullView };
    const modeKey = task.defaultView ? `view-mode-${subjectId}-${id}` : 'view-mode';
    const mode = storage.get(modeKey, task.defaultView || 'cheat') === 'full' ? 'full' : 'cheat';

    const shellHtml = m => `
      <div class="lesson-header">
        <div class="lesson-head-main">
          <h1>${escapeHtml(task.title)}</h1>
          <p class="lesson-description">${mathInline(escapeHtml(task.intro))}</p>
        </div>
        <button class="lesson-share" id="lesson-share" type="button" aria-label="Поделиться разбором" title="Поделиться разбором">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>
        </button>
      </div>
      <div class="lesson-toggle" role="tablist" aria-label="Режим страницы">
        <button class="lt-btn${m === 'cheat' ? ' active' : ''}" data-mode="cheat" role="tab" aria-selected="${m === 'cheat'}">⚡ Шпаргалка</button>
        <button class="lt-btn${m === 'full' ? ' active' : ''}" data-mode="full" role="tab" aria-selected="${m === 'full'}">Полный разбор</button>
      </div>
      <div class="lesson-layout" data-mode="${m}">
        <div class="lesson-content">
          <div id="lesson-view">${views[m]}</div>
          <nav class="lesson-nav">${prev ? `<a href="/task/?subject=${subjectId}&id=${prev.id}"><small>← Предыдущий разбор</small>${escapeHtml(prev.numberLabel || `Задание ${prev.id}`)}: ${escapeHtml(prev.short)}</a>` : '<span></span>'}${next ? `<a class="next" href="/task/?subject=${subjectId}&id=${next.id}"><small>Следующий разбор →</small>${escapeHtml(next.numberLabel || `Задание ${next.id}`)}: ${escapeHtml(next.short)}</a>` : '<span></span>'}</nav>
        </div>
        <aside class="lesson-aside"><div class="toc"><p class="toc-title">Содержание</p><nav>
          <a href="#theory" class="active">Теория</a><a href="#plan">План</a>${hasDerivation ? `<a href="#derivation">${escapeHtml(task.derivationTitle || 'Почему формулы')}</a>` : ''}${examples.length ? '<a href="#examples">Примеры</a>' : ''}${task.example ? '<a href="#example">Разбор</a>' : ''}${hasVideo ? '<a href="#video">Видеоразбор</a>' : ''}${hasCode ? '<a href="#code">Код и ошибки</a>' : (hasErrorsOnly ? '<a href="#errors">Типичные ошибки</a>' : '')}${practices.length ? '<a href="#practice">Тренировка</a>' : ''}${task.openPractice ? '<a href="#open-practice">Тренировка</a>' : ''}
        </nav></div></aside>
      </div>`;

    root.innerHTML = shellHtml(mode);

    const bindView = () => {
      const view = root.querySelector('#lesson-view');
      if (!view) return;

      view.querySelector('.video-play-button')?.addEventListener('click', () => {
        if (!embed) {
          window.showToast('Видео откроется на сайте источника');
          window.open(task.video, '_blank', 'noopener');
          return;
        }
        const card = view.querySelector('.video-card');
        card.innerHTML = `<div class="video-embed"><iframe src="${embed}" title="${escapeHtml(task.videoTitle)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
      });

      view.querySelectorAll('.material-tab').forEach(tab => tab.addEventListener('click', () => {
        view.querySelectorAll('.material-tab').forEach(t => t.classList.toggle('active', t === tab));
        const pc = view.querySelector('#panel-code');
        const pm = view.querySelector('#panel-mistakes');
        if (pc) pc.hidden = tab.dataset.tab !== 'code';
        if (pm) pm.hidden = tab.dataset.tab !== 'mistakes';
      }));

      view.querySelectorAll('.error-item button').forEach(btn => btn.addEventListener('click', () => {
        const item = btn.closest('.error-item'); const open = item.classList.toggle('expanded');
        btn.setAttribute('aria-expanded', open); item.querySelector('.error-detail').hidden = !open;
      }));

      view.querySelectorAll('[data-copy]').forEach(btn => btn.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(task.code); window.showToast('Код скопирован в буфер обмена'); }
        catch { window.showToast('Не получилось скопировать — выдели код вручную'); }
      }));

      const check = (card, index) => {
        const p = practices[index];
        const inputEl = card.querySelector('.answer-input');
        const feedback = card.querySelector('.practice-feedback');
        const value = inputEl.value;
        if (!value.trim()) { window.showToast('Сначала введи ответ'); inputEl.focus(); return; }
        const normalizedAnswer = normalize(value).replace(/[\s,;.:()]/g, '');
        const correct = p.unorderedDigits
          ? /^\d+$/.test(normalizedAnswer) && [...normalizedAnswer].sort().join('') === [...String(p.answer)].sort().join('')
          : p.accepted.some(a => normalize(a).replace(/[\s,;.:()]/g, '') === normalizedAnswer);
        card.classList.remove('correct', 'incorrect'); card.classList.add(correct ? 'correct' : 'incorrect');
        inputEl.setAttribute('aria-invalid', String(!correct));
        feedback.innerHTML = correct ? `<strong>Верно.</strong><div class="answer-explanation">${mathInline(p.explanation)}</div>` : task.retryPractice ? '<strong>Пока не сходится. Попробуй ещё раз.</strong>' : `<strong>Не сходится.</strong> Правильный ответ: <strong>${mathInline(escapeHtml(p.answer))}</strong>.<div class="answer-explanation">${mathInline(p.explanation)}</div>`;
        const cur = storage.get(`answers-${subjectId}-${task.id}`, {});
        cur[index] = { value, correct }; storage.set(`answers-${subjectId}-${task.id}`, cur);
        if (correct) window.showToast('Верно! Так держать');
      };
      view.querySelectorAll('[data-check]').forEach(btn => btn.addEventListener('click', () => check(btn.closest('.practice-card'), Number(btn.dataset.check))));
      view.querySelectorAll('.answer-input').forEach(inp => inp.addEventListener('keydown', e => { if (e.key === 'Enter') check(inp.closest('.practice-card'), Number(inp.closest('.practice-card').dataset.index)); }));
      view.querySelectorAll('[data-hint]').forEach(btn => btn.addEventListener('click', () => {
        const card = btn.closest('.practice-card');
        if (card.querySelector('.practice-hint')) { card.querySelector('.practice-hint').remove(); return; }
        card.insertAdjacentHTML('beforeend', `<div class="practice-hint">${icon('info')} ${mathInline(practices[Number(btn.dataset.hint)].hint)}</div>`);
      }));

      const links = [...root.querySelectorAll('.toc a')];
      const sections = links.map(a => root.querySelector(a.getAttribute('href'))).filter(Boolean);
      if (sections.length) {
        const spy = new IntersectionObserver(entries => {
          entries.forEach(en => { if (en.isIntersecting) links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === `#${en.target.id}`)); });
        }, { rootMargin: '-20% 0px -60% 0px' });
        sections.forEach(s => spy.observe(s));
      }
    };

    const bindToggle = () => {
      root.querySelectorAll('.lt-btn').forEach(btn => btn.addEventListener('click', () => {
        const m = btn.dataset.mode;
        const layout = root.querySelector('.lesson-layout');
        if (!layout || layout.dataset.mode === m) return;
        const values = [...root.querySelectorAll('.answer-input')].map(i => i.value);
        root.querySelectorAll('.lt-btn').forEach(x => { x.classList.toggle('active', x === btn); x.setAttribute('aria-selected', String(x === btn)); });
        layout.dataset.mode = m;
        storage.set(modeKey, m);
        const host = root.querySelector('#lesson-view');
        if (host) {
          host.innerHTML = views[m];
          host.querySelectorAll('.answer-input').forEach((el, i) => { if (values[i]) el.value = values[i]; });
        }
        bindView();
        window.scrollTo(0, 0);
      }));
    };

    bindToggle();
    bindView();

    $('#lesson-share')?.addEventListener('click', () => {
      const data = {
        title: `${numberedTitle}: ${task.title} — EAZY`,
        text: `🔥 Смотри, разбор «${task.title}» для ЕГЭ по ${subjectCase}.`,
        url: location.href
      };
      if (shareLink) { shareLink(data); return; }
      if (navigator.share) { navigator.share(data).catch(() => {}); return; }
      window.showToast('Не получилось поделиться — скопируй ссылку из адресной строки');
    });
  }

  window.addEventListener('scroll', () => {
    const bar = $('#reading-progress');
    if (!bar) return;
    const h = document.documentElement;
    bar.style.width = `${(h.scrollTop / (h.scrollHeight - h.clientHeight || 1)) * 100}%`;
  }, { passive: true });

  const loadContent = done => {
    if (!taskMeta || !taskMeta.ready) { done(); return; }
    const s = document.createElement('script');
    const contentDir = subjectId === 'matematika_baza' ? 'matematika/baza' : subjectId;
    s.src = `/assets/tasks/${contentDir}/${String(id).padStart(2, '0')}.js`;
    s.onload = () => done();
    s.onerror = () => done();
    document.head.appendChild(s);
  };
  document.addEventListener('DOMContentLoaded', () => dataOk ? loadContent(render) : renderBroken());
})();
