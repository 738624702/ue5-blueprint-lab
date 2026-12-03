(() => {
  'use strict';
  const {esc} = window.BlueprintUI;
  const nav = document.querySelector('.site-header nav');
  nav.querySelector('[data-open-backup]').insertAdjacentHTML('beforebegin',
    '<button type="button" class="command-trigger" aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K"><span>搜索节点</span><kbd>Ctrl K</kbd></button>');
  const trigger = nav.querySelector('.command-trigger');
  const mac = /Mac|iPhone|iPad/.test(navigator.platform || '');
  if (mac) trigger.querySelector('kbd').textContent = '⌘ K';
  document.body.insertAdjacentHTML('beforeend',
    '<dialog id="command-search" aria-labelledby="command-title"><div class="dialog-head">' +
    '<h2 id="command-title">节点速查</h2><button type="button" data-command-close>关闭</button></div>' +
    '<label for="command-input">节点名或课程</label><input id="command-input" type="search" ' +
    'placeholder="例如 LineTrace、Cast To、Timeline、Branch" autocomplete="off">' +
    '<p id="command-count" class="command-count" role="status"></p><ul id="command-results"></ul></dialog>');
  const dialog = document.querySelector('#command-search');
  const field = dialog.querySelector('input');
  const results = dialog.querySelector('ul');
  const status = dialog.querySelector('#command-count');
  let previousFocus;
  function draw() {
    const matches = window.BlueprintCurriculum.search(field.value, window.BLUEPRINT_COURSES);
    status.textContent = matches.length ? (field.value.trim() ? '找到 ' + matches.length + ' 项' : '常用节点') : '没有找到匹配的节点或步骤。';
    results.innerHTML = matches.map(item => {
      if (item.status === 'planned') {
        return '<li class="command-planned"><strong>' + esc(item.label) + '</strong><small>专题规划中</small></li>';
      }
      const url = 'lesson.html?id=' + encodeURIComponent(item.course.id) + '&step=' + item.step;
      return '<li><a href="' + url + '"><strong>' + esc(item.label) + '</strong><small>' +
        esc(item.course.title) + ' · 第 ' + item.step + ' 步</small></a></li>';
    }).join('');
  }
  function open(query = '', anchor = document.activeElement) {
    if (dialog.open || document.querySelector('#backup-dialog')?.open) return;
    previousFocus = anchor;
    field.value = query;
    draw();
    dialog.showModal();
    field.focus();
  }
  trigger.addEventListener('click', () => open());
  document.addEventListener('click', event => {
    const tag = event.target.closest('[data-node-tag]');
    if (!tag || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    open(tag.dataset.nodeTag,tag);
  });
  dialog.querySelector('[data-command-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => previousFocus?.focus());
  field.addEventListener('input', draw);
  document.addEventListener('keydown', event => {
    if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      open();
    }
  });
  dialog.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      dialog.close();
      return;
    }
    const links = [...results.querySelectorAll('a')];
    if (!links.length) return;
    if (event.key === 'Enter' && document.activeElement === field) {
      event.preventDefault();
      links[0].click();
    }
    const index = links.indexOf(document.activeElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      links[Math.min(index + 1, links.length - 1)].focus();
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      (links[index - 1] || field).focus();
    }
  });
})();
