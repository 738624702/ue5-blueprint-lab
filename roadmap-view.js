/* Catalogue route view. Archive filters and storage are still owned by app.js. */
(() => {
  'use strict';

  function mount({esc,card,courseDone}) {
    const {tracks,find,coursesFor} = window.BlueprintRoadmap;
    const params = new URLSearchParams(location.search);
    const term = document.getElementById('course-search');
    const filters = document.getElementById('course-filters');
    const results = document.getElementById('course-results');
    const notice = document.getElementById('course-count');
    const normalize = value => value.normalize('NFKC').toLocaleLowerCase().replace(/[\s_\-]/g,'');
    let selected = find(params.get('track'))?.id || '';
    term.value = params.get('q') || '';
    term.placeholder = '搜索课程、节点或游戏系统…';
    filters.setAttribute('aria-label','游戏板块');
    results.classList.remove('course-grid');
    results.classList.add('roadmap-results');
    const choices = [{id:'', label:'全部'}, ...tracks].map(track => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'filter';
      button.dataset.track = track.id;
      button.textContent = track.label;
      return button;
    });
    filters.replaceChildren(...choices);

    function trackSection(track, slots, ready) {
      const links = [track.template,...track.resources].map(reference =>
        '<a href="' + esc(reference.url) + '" target="_blank" rel="noopener">' +
        esc(reference.title) + '<span aria-hidden="true"> ↗</span></a>').join('');
      const completed = [...ready.values()].filter(courseDone).length;
      const titleId = 'roadmap-'+track.id;
      const candidates = slots.map(slot=>ready.get(slot.id)).filter(Boolean);
      const next = candidates.find(course=>!courseDone(course)) || candidates[0];
      const start = next ? '<a class="roadmap-start" href="lesson.html?id=' + encodeURIComponent(next.id) +
        '">进入第 ' + next.number + ' 课 <span aria-hidden="true">→</span></a>' : '';
      const systems = track.systems.map(system => '<div><dt>' + esc(system.label) + '</dt><dd>' + esc(system.outcome) + '</dd></div>').join('');
      const list = slots.map(slot => {
        const course = ready.get(slot.id);
        return course
          ? '<li class="roadmap-slot">' + card(course) + '</li>'
          : '<li class="roadmap-slot roadmap-planned"><span>第 ' + slot.number + ' 课</span><p>' +
            esc(slot.title) + '</p><span class="roadmap-plan-label">计划中</span></li>';
      }).join('');
      return '<section class="roadmap-track" data-roadmap-track="' + track.id + '" aria-labelledby="' + titleId + '"><header class="roadmap-header"><div>' +
        '<h2 id="' + titleId + '">' + esc(track.title) + '</h2><p>' + esc(track.goal) + '</p><div class="roadmap-sources">' + links +
        '</div></div><div class="roadmap-progress"><div><span>学习进度</span><strong>' + completed + ' / ' + track.slots.length + ' 课</strong></div>' +
        '<progress max="' + track.slots.length + '" value="' + completed + '" aria-label="' + esc(track.title) + '学习进度"></progress>' +
        '<small>' + ready.size + ' / ' + track.slots.length + ' 课可学习</small>' + start + '</div></header>' +
        '<div class="roadmap-track-body"><div class="roadmap-systems"><h3>游戏系统清单</h3><dl>' + systems +
        '</dl></div><ol class="course-grid roadmap-lessons" aria-label="' + esc(track.title) + '课程">' + list + '</ol></div></section>';
    }

    function draw() {
      const query = normalize(term.value.trim());
      let count=0;
      let readyCount=0;
      const content = tracks.filter(track=>!selected||selected===track.id).map(track=>{
        const ready = new Map(coursesFor(track.id).map(course=>[course.id,course]));
        const trackMatch = normalize([track.title, track.goal, ...track.systems.map(system=>system.label+' '+system.outcome)].join(' ')).includes(query);
        const slots = track.slots.filter(slot=>{
          const course=ready.get(slot.id);
          return trackMatch || normalize([slot.title, course?.description, course?.concept, ...(course?.tags || []),
            ...(course?.steps.flatMap(step=>step.search || []) || [])].join(' ')).includes(query);
        });
        if(!slots.length)return '';
        count+=slots.length;
        readyCount+=slots.filter(slot=>ready.has(slot.id)).length;
        return trackSection(track,slots,ready);
      }).join('');
      for (const button of choices) {
        const active=button.dataset.track===selected;
        button.classList.toggle('active',active);
        button.setAttribute('aria-pressed',String(active));
      }
      notice.textContent = '显示 ' + count + ' 节课程 · ' + readyCount + ' 课可学习';
      results.innerHTML = content || '<p class="empty-state">没有匹配的课程。试试其他关键词或切换板块。</p>';
      const url = new URL(location.href);
      if(selected)url.searchParams.set('track',selected);else url.searchParams.delete('track');
      if(query)url.searchParams.set('q',term.value.trim());else url.searchParams.delete('q');
      history.replaceState({},'',url.pathname+url.search+url.hash);
      document.getElementById('catalogue-switch').href = 'courses.html?archive=1' +
        (query ? '&q=' + encodeURIComponent(term.value.trim()) : '');
    }

    filters.addEventListener('click',event=>{
      const button = event.target.closest('button[data-track]');
      if(!button)return;
      selected = button.dataset.track;
      draw();
    });
    term.addEventListener('input',draw);
    window.addEventListener('blueprint:backup-restored',draw);
    window.addEventListener('storage',event=>{
      if(event.key===null || event.key.startsWith('blueprintlab:'))draw();
    });
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)draw();});
    draw();
  }

  window.BlueprintRoadmapView = {mount};
})();
