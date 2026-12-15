(() => {
  'use strict';
  const list = document.querySelector('.skillset');
  const rows = Array.from(list.querySelectorAll('.recipe'));
  const buttons = Array.from(list.querySelectorAll('[data-scope]'));
  const input = list.querySelector('#skill-query');
  const notice = list.querySelector('.skfeedback');
  const normalize = text => text.toLowerCase().normalize('NFKC').replace(/[\s-]/g,'');
  const text = rows.map(r => normalize(r.id + ' ' + r.textContent));
  let category = 'all';
  list.querySelector('.skbar').hidden = false;

  function filter() {
    const term = normalize(input.value);
    let n = 0;
    rows.forEach((row, i) => {
      row.hidden = (category !== 'all' && category !== row.dataset.kind) || !text[i].includes(term);
      if (!row.hidden) n++;
    });
    buttons.forEach(button => button.setAttribute('aria-pressed',String(button.dataset.scope === category)));
    list.querySelector('.skempty').hidden = n > 0;
    notice.textContent = term && n ? '找到 ' + n + ' 个工作流' : '';
  }
  function reset() {
    category = 'all';
    input.value = '';
    filter();
  }
  function reveal() {
    const row = rows.find(row => '#' + row.id === location.hash);
    if (!row) return;
    reset();
    row.open = true;
    row.scrollIntoView({block:'start'});
  }
  for (const button of buttons) button.addEventListener('click', () => {
    category = button.dataset.scope;
    filter();
  });
  input.addEventListener('input', filter);
  list.querySelector('[data-reset]').addEventListener('click', () => { reset(); input.focus(); });
  for (const row of rows) {
    const copy = row.querySelector('[data-copy]');
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      const prompt = row.querySelector('.skask p');
      try {
        await navigator.clipboard.writeText(prompt.textContent);
        copy.textContent = '已复制';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(prompt);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        copy.textContent = '已选中，请复制';
      }
      setTimeout(() => { copy.textContent = '复制提问'; }, 2500);
    });
  }
  window.addEventListener('hashchange', reveal);
  reveal();
})();
