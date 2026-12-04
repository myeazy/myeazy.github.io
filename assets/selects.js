(() => {
  'use strict';
  const { storage } = window.EAZY;
  const exam = () => window.CATALOG.find(e => e.active) || window.CATALOG[0];

  const itemsFor = key => {
    if (key === 'exam') return window.CATALOG.map(e => ({ id: e.id, label: e.label, enabled: e.active, current: e.active }));
    const cur = storage.get('subject', '');
    return [...exam().subjects].sort((x, y) => {
      if (x.id === cur) return -1;
      if (y.id === cur) return 1;
      if (x.active !== y.active) return x.active ? -1 : 1;
      return x.name.localeCompare(y.name, 'ru');
    }).map(s => ({ id: s.id, label: s.caseForm, enabled: s.active || Object.hasOwn(window.SUBJECT_GUIDES || {},s.id), current: s.id === cur }));
  };

  let openPop = null;

  function closePop() {
    if (openPop) { openPop.pop.remove(); openPop.btn.setAttribute('aria-expanded', 'false'); openPop = null; }
  }

  function makePop(btn, key) {
    closePop();
    const pop = document.createElement('div');
    pop.className = 'select-pop';
    pop.setAttribute('role', 'listbox');
    pop.innerHTML = `
      <div class="select-pop-search"><svg><use href="#i-search"/></svg><input type="text" placeholder="Поиск…" autocomplete="off"></div>
      <div class="select-pop-list"></div>`;
    document.body.appendChild(pop);

    const rect = btn.getBoundingClientRect();
    pop.style.top = `${rect.bottom + window.scrollY + 6}px`;
    pop.style.left = `${Math.max(16, Math.min(rect.left + window.scrollX, window.innerWidth - 246))}px`;

    const list = pop.querySelector('.select-pop-list');
    const input = pop.querySelector('input');
    const items = itemsFor(key);
    const render = q => {
      const query = (q || '').trim().toLowerCase();
      const filtered = items.filter(i => i.label.toLowerCase().includes(query));
      list.innerHTML = filtered.length ? filtered.map(i => `
        <button class="select-pop-item ${i.current ? 'active-item' : ''}${i.enabled ? '' : ' disabled'}" role="option" aria-selected="${i.current}" data-id="${i.id}">
          ${i.label}${i.enabled ? '' : '<span class="soon">скоро</span>'}
        </button>`).join('') : '<div class="select-pop-empty">Ничего не найдено</div>';
      list.querySelectorAll('.select-pop-item').forEach(el => el.addEventListener('click', () => {
        const item = items.find(i => i.id === el.dataset.id);
        if (!item || !item.enabled) { window.showToast?.('Этот раздел скоро появится'); return; }
        closePop();
        if (!item.current && key === 'subject') window.dispatchEvent(new CustomEvent('eazy:subject', { detail: item.id }));
        if (!item.current && key === 'exam') window.dispatchEvent(new CustomEvent('eazy:exam', { detail: item.id }));
      }));
    };
    let activeIdx = -1;
    render('');
    input.addEventListener('input', () => { activeIdx = -1; render(input.value); });
    input.addEventListener('keydown', e => {
      const opts = [...list.querySelectorAll('.select-pop-item')];
      if (!opts.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        activeIdx = (activeIdx + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length;
        opts.forEach((o, i) => o.classList.toggle('selected', i === activeIdx));
        opts[activeIdx].scrollIntoView({ block: 'nearest' });
      }
      if (e.key === 'Enter' && activeIdx >= 0) { e.preventDefault(); opts[activeIdx].click(); }
    });
    btn.setAttribute('aria-expanded', 'true');
    openPop = { pop, btn };
  }

  document.addEventListener('click', e => {
    const btn = e.target.closest('.catalog-select');
    if (btn) {
      if (openPop && openPop.btn === btn) { closePop(); return; }
      makePop(btn, btn.dataset.select);
      return;
    }
    if (openPop && !e.target.closest('.select-pop')) closePop();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closePop(); });
  window.addEventListener('scroll', () => { if (openPop) closePop(); }, { passive: true });
  window.addEventListener('resize', () => { if (openPop) closePop(); });
})();
