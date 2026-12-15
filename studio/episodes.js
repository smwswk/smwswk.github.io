(() => {
  'use strict';
  const section = document.querySelector('#episodes');
  const controls = section.querySelector('.epcontrols');
  const input = section.querySelector('#episode-search');
  const status = section.querySelector('.epstatus');
  const more = section.querySelector('[data-more]');
  const filters = [...section.querySelectorAll('[data-scope]')];
  const rows = [...section.querySelectorAll('.episode')];
  const normalize = s => s.normalize('NFKC').toLowerCase().replace(/[\s·|,，。?？!-]/g, '');
  const titles = rows.map(r => normalize(r.textContent + (r.dataset.author || '')));
  let scope = 'pick';
  controls.hidden = false;
  function render() {
    const query = normalize(input.value);
    let n = 0;
    rows.forEach((row, i) => {
      const matches = scope === 'all' || row.dataset.year === scope ||
        (scope === 'pick' && row.hasAttribute('data-pick')) ||
        (scope === 'english' && row.hasAttribute('data-author'));
      row.hidden = !matches || !titles[i].includes(query);
      if (!row.hidden) n++;
    });
    filters.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.scope === scope)));
    more.hidden = scope !== 'pick' || !!query;
    status.textContent = n ? '共 ' + n + ' 期' : '没有匹配的节目，试试其他关键词或年份。';
  }
  for (const b of filters) b.addEventListener('click', () => {
    scope = b.dataset.scope;
    render();
  });
  input.addEventListener('input', () => {
    if (scope === 'pick') scope = 'all';
    render();
  });
  more.addEventListener('click', () => {
    scope = 'all';
    render();
    filters[1].focus({preventScroll:true});
    section.scrollIntoView();
  });
  function reveal() {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.classList.contains('episode') || target === section) {
      input.value = '';
      scope = 'all';
      render();
      target.scrollIntoView({block: target === section ? 'start' : 'center'});
    } else render();
  }
  window.addEventListener('hashchange', reveal);
  reveal();
})();
