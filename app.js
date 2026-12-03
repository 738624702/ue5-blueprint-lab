/* Dynamic workbench. Keeps blueprintlab:v1:<courseId> and all original step indices. */
(() => {
'use strict';
const courses=window.BLUEPRINT_COURSES, page=document.body.dataset.page;
const roadmap=window.BlueprintRoadmap;
const legacyCourses=courses.filter(course=>!course.trackId);
const totalSteps=courses.reduce((sum,course)=>sum+course.steps.length,0);
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function read(k,f){try{return JSON.parse(localStorage.getItem(k)??JSON.stringify(f))}catch{return f}}
function write(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{const el=$('#storage-feedback');el.hidden=false;el.textContent='浏览器无法保存记录，请及时导出备份。';return false}}
const key=id=>'blueprintlab:v1:'+id;
const deferredKey='blueprintlab:deferred-lessons:v1';
const quizKey=id=>'blueprintlab:quiz:v1:'+id;
const quizPassed=c=>read(quizKey(c.id),false)===true;
function completed(c){const a=read(key(c.id),[]);return c.steps.map((_,i)=>Array.isArray(a)&&a[i]===true)}
const count=c=>completed(c).filter(Boolean).length;
const courseDone=c=>quizPassed(c)||count(c)===c.steps.length;
const total=()=>courses.reduce((n,c)=>n+count(c),0);
function card(course) {
 const finished = count(course);
 const steps = course.steps.length;
 const lessonLink = 'lesson.html?id=' + encodeURIComponent(course.id);
 const tags = window.BlueprintCurriculum.tagsFor(course);

 const catalogueQuery=course.trackId?'track='+encodeURIComponent(course.trackId):'archive=1';
 const tagList = tags.map(tag => '<li><a data-node-tag="' + esc(tag) + '" href="courses.html?'+catalogueQuery+'&amp;q=' +
   encodeURIComponent(tag) + '">' + esc(tag) + '</a></li>').join('');
 const progress = finished ? '<progress class="course-progress" max="' + steps + '" value="' + finished +
   '" aria-label="' + esc(course.title) + ' UE5 实操进度"></progress>' : '';
 return '<article class="course-card"><div class="course-identity"><span class="card-meta">' +
   esc(course.module) + ' · ' + esc(course.level) + '</span><h3><a class="course-card-link" href="' +
   lessonLink + '">' + (course.number?'第 '+course.number+' 课 · ':'') + esc(course.title) + '</a></h3><p>' + esc(course.description) + '</p></div>' +
   '<span class="course-state">' + (finished ? finished + ' / ' + steps + ' 步已确认' : '约 ' + course.minutes + ' 分钟') +
   (courseDone(course) ? ' · 已完成' : '') + '</span><span class="course-arrow" aria-hidden="true">→</span>' +
   (tagList ? '<ul class="course-tags" aria-label="核心节点">' + tagList + '</ul>' : '') +
   progress + '</article>';
}
function renderHome(){
 const recent = courses.find(course => course.id === read('blueprintlab:last-course:v1',''));
 const practiced = courses.find(course => count(course) > 0 || read('blueprintlab:view:v1:' + course.id, 0) > 0 || Boolean(read('blueprintlab:notes:v1:' + course.id, '')));
 const firstTrack = roadmap.coursesFor('foundations');
 const c = recent || practiced || firstTrack[0] || courses[0];
 const returning = Boolean(recent || practiced);
 const saved = read('blueprintlab:view:v1:' + c.id, 0);
 const index = Number.isInteger(saved) ? Math.max(0, Math.min(c.steps.length - 1, saved)) : 0;
 const link = 'lesson.html?id=' + encodeURIComponent(c.id) + (returning ? '&step=' + (index + 1) : '');
 const trackCourses = courses.filter(course=>course.trackId);
 const planned = roadmap.tracks.reduce((total,track)=>total+track.slots.length,0);
 $('#home-courses').innerHTML = trackCourses.map(card).join('');
 $('#home-course-summary').textContent = roadmap.tracks.length + ' 个板块，' + trackCourses.length + ' / ' + planned + ' 课可学习。记录保存在当前浏览器。';
 $('#learning-return').innerHTML =
   '<section class="focus-lesson ' + (returning ? '' : 'recommended-lesson') + '">' +
   '<div class="focus-context"><span>' + (returning ? '继续学习' : '推荐起点 · 第 1 课') +
   '</span><span>约 ' + c.minutes + ' 分钟</span></div><h2>' +
   esc(c.title) + '</h2><p>' +
   (returning ? '第 ' + (index + 1) + ' 步 · ' + esc(c.steps[index].title) : esc(c.outcome)) +
   '</p><div class="focus-bottom"><span>' + count(c) + ' / ' + c.steps.length +
   ' 步已确认</span><a class="btn btn-primary" href="' + link + '">' +
   (returning ? '回到上次步骤' : '开始学习') + ' →</a></div></section>' +
   '<section class="practice-record"><h2>我的学习记录</h2><div class="record-value">' + total() +
   '<small> / ' + totalSteps + ' 个步骤已在 UE 中确认</small></div><progress value="' + total() +
   '" max="' + totalSteps + '" aria-label="已确认操作步骤"></progress><p>' +
   courses.filter(courseDone).length + ' / ' + courses.length +
   ' 节课程已完成。</p><button class="text-button" type="button" data-open-backup>导出或恢复记录 →</button></section>';
}
if(page==='home')renderHome();
if (page === 'courses') {
 const params = new URLSearchParams(location.search);
 if(params.get('archive')==='1'||params.has('module')||params.has('stage'))renderArchive(params);
 else window.BlueprintRoadmapView.mount({esc,card,courseDone});
}
function renderArchive(params) {
 const term = $('#course-search');
 const bar = $('#course-filters');
 $('#catalogue-title').textContent='旧版课程';
 $('#catalogue-intro').textContent='原有课程、学习进度和 UE 工程下载可继续使用。';
 const switcher=$('#catalogue-switch');
 switcher.textContent='返回游戏开发路线';
 const modules = ['全部', ...new Set(legacyCourses.map(course => course.module))];
 const stages = window.BlueprintCurriculum.stages;
 let active = modules.includes(params.get('module')) ? params.get('module') : '全部';
 let stageId = stages.find(stage => stage.id === params.get('stage'))?.id || '';
 term.value = params.get('q') || '';
 const categoryButtons = modules.map(module => {
   const button = document.createElement('button');
   button.type = 'button';
   button.className = 'filter';
   button.dataset.module = module;
   button.textContent = module;
   return button;
 });
 bar.replaceChildren(...categoryButtons);
 const stagePicker = document.createElement('label');
 stagePicker.className = 'course-stage';
 stagePicker.innerHTML = '学习阶段 <select id="course-stage"><option value="">全部阶段</option>' +
   stages.map(stage => '<option value="' + stage.id + '">' + esc(stage.title) + '</option>').join('') + '</select>';
 bar.insertAdjacentElement('afterend',stagePicker);
 const select = stagePicker.querySelector('select');
 select.value = stageId;
 const stageTopics = document.createElement('p');
 stageTopics.className = 'course-stage-topics';
 bar.closest('.course-controls').insertAdjacentElement('afterend',stageTopics);
 function draw() {
   const q = term.value.trim().toLocaleLowerCase();
   const stage = stages.find(item => item.id === stageId);
   for (const button of categoryButtons) {
     const pressed = button.dataset.module === active;
     button.classList.toggle('active',pressed);
     button.setAttribute('aria-pressed',String(pressed));
   }
   stageTopics.hidden = !stage?.topics;
   stageTopics.textContent = stage?.topics?.map(topic => topic.title + (topic.status === 'planned' ? '（规划中）' : '（可练习）')).join(' · ') || '';
   const matches = legacyCourses.filter(course => (active === '全部' || course.module === active) &&
     (!stage || stage.courses.includes(course.id)) &&
     [course.title,course.module,course.description,course.concept,...course.nodes.map(node => node.label),...window.BlueprintCurriculum.tagsFor(course)].join(' ').toLowerCase().includes(q));
   $('#course-results').innerHTML = matches.length ? matches.map(card).join('') :
     '<div class="empty-state">没有匹配的课程。试试调整阶段、分类或关键词。</div>';
   $('#course-count').textContent = '找到 ' + matches.length + ' 节课程 · 当前分类：' + active;
   const url = new URL(location.href);
   url.searchParams.set('archive','1');
   switcher.href='courses.html'+(q?'?q='+encodeURIComponent(term.value.trim()):'');
   active === '全部' ? url.searchParams.delete('module') : url.searchParams.set('module',active);
   q ? url.searchParams.set('q',term.value.trim()) : url.searchParams.delete('q');
   stageId ? url.searchParams.set('stage',stageId) : url.searchParams.delete('stage');
   history.replaceState({},'',url.pathname + url.search);
 }
 term.addEventListener('input',draw);
 bar.addEventListener('click',event => {
   const button = event.target.closest('[data-module]');
   if (button) { active = button.dataset.module; draw(); }
 });
 select.addEventListener('change', () => {stageId = select.value;draw();});
 window.addEventListener('blueprint:backup-restored',draw);
 draw();
}
let lesson,stepIndex=0;
if(page==='lesson'){
const params=new URLSearchParams(location.search);lesson=courses.find(c=>c.id===params.get('id'))||courses[0];document.title=lesson.title+' — Blueprint Lab';
const requested=params.has('step')?Number(params.get('step'))-1:read('blueprintlab:view:v1:'+lesson.id,0);stepIndex=Number.isInteger(requested)?Math.max(0,Math.min(lesson.steps.length-1,requested)):0;
write('blueprintlab:last-course:v1',lesson.id);
const standaloneLab=lesson.id==='season-challenge-ui'||!lesson.steps.some(step=>step.graph);
const lessonSeries=lesson.trackId?roadmap.coursesFor(lesson.trackId):legacyCourses;
const catalogueURL=lesson.trackId?'courses.html?track='+encodeURIComponent(lesson.trackId):'courses.html?archive=1';
const material=window.BLUEPRINT_MATERIALS.materials.find(m=>m.courseId===lesson.id);
const next=lessonSeries[lessonSeries.indexOf(lesson)+1];
const references=lesson.officialDocs?.length
  ? '<section class="lesson-reference official-references" aria-labelledby="official-title"><h2 id="official-title">Epic 官方文档与模板</h2><ul>'+
    lesson.officialDocs.map(ref=>'<li><a href="'+esc(ref.url)+'" target="_blank" rel="noopener">'+esc(ref.title)+
      '<span class="sr-only">（在新标签页打开）</span></a><span>'+esc(ref.path.join(' / '))+'</span></li>').join('')+'</ul></section>'
  : '';
$('#lesson-content').innerHTML=`<div class="crumbs"><a href="${catalogueURL}">${lesson.trackId?"游戏开发路线":"旧版课程"}</a><span>›</span>${esc(lesson.module)}</div><section class="lesson-head"><p class="lesson-context">${esc(lesson.badge)}</p><h1>${esc(lesson.title)}</h1><p>${esc(lesson.outcome)}</p><div class="lesson-meta"><span>约 ${lesson.minutes} 分钟</span><span>${lesson.steps.length} 个步骤</span><span id="step-progress"></span><span id="lesson-completion-status"></span></div></section>
<section class="step-workbench" aria-labelledby="active-step-title"><div class="step-navigation" aria-label="操作步骤">${lesson.steps.map((s,i)=>`<button type="button" data-step-nav="${i}" aria-label="第 ${i+1} 步：${esc(s.title)}"><span>${i+1}</span><span>${esc(s.title)}</span></button>`).join('')}</div><div class="active-step"><div class="step-counter-label" id="step-counter"></div><h2 id="active-step-title" tabindex="-1"></h2><p id="active-step-body"></p><p class="step-principle" id="active-step-principle" hidden></p><p class="step-hint" id="active-step-help"></p><div id="active-step-extension" hidden></div><div class="step-actions"><label class="complete-control"><input type="checkbox" id="active-step-complete">我已在 UE5 中完成这一步</label><div class="step-pager"><button type="button" id="previous-step">上一步</button><button type="button" id="next-step">下一步 →</button></div></div><section class="micro-challenge" id="micro-challenge" hidden><h3>课后微挑战</h3><div id="lesson-quiz" class="quiz-widget"></div></section></div></section>
<section class="workspace-panel"><div class="workspace-tabs" role="tablist" aria-label="本课学习材料">${[['graph','节点与实验'],['pins','逐引脚说明'],['media',standaloneLab?'截图任务'+(material?' · '+material.screenshots.length:''):'编辑器验收'],['paper','Paper2D 衔接']].map(([id,label],i)=>`<button type="button" role="tab" id="tab-${id}" aria-controls="panel-${id}" aria-selected="${i===0}" tabindex="${i===0?'0':'-1'}" data-tab="${id}">${label}</button>`).join('')}</div><div id="panel-graph" role="tabpanel" aria-labelledby="tab-graph"><div id="lesson-graph"></div>${standaloneLab?'<div class="experiment-heading"><h2>'+ (lesson.id==='season-challenge-ui'?'赛季分页演练':'概念实验台') +'</h2></div><div id="lesson-lab" class="lab-widget" aria-label="本课概念实验台"></div>':''}</div>${['pins','media','paper'].map(id=>`<div id="panel-${id}" role="tabpanel" aria-labelledby="tab-${id}" hidden></div>`).join('')}</section>
<section class="lesson-reference"><details><summary>准备条件、原理与关键参数</summary><p>${esc(lesson.premise)}</p><p>${esc(lesson.concept)}</p><div class="table-scroll"><table class="parameter-table"><thead><tr><th>名称</th><th>示例值</th><th>作用</th></tr></thead><tbody>${lesson.params.map(row=>`<tr>${row.map(cell=>`<td>${esc(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details><details><summary>排查常见问题</summary>${lesson.pitfalls.map(p=>`<div class="faq-item"><strong>${esc(p[0])}</strong><p>${esc(p[1])}</p></div>`).join('')}</details></section>
${references}<section class="notes-block"><div class="section-heading"><h2>本课笔记</h2><span id="notes-status" role="status">保存在当前浏览器</span></div><label class="sr-only" for="lesson-notes">本课学习笔记</label><textarea id="lesson-notes" maxlength="10000" rows="3" placeholder="记录在 UE5 中遇到的问题、参数或自己的理解…"></textarea></section><div class="completion" id="completion"><div><h2>检查实际运行结果</h2><p>${esc(lesson.check)}</p></div><a class="btn btn-secondary" href="${next?'lesson.html?id='+next.id:catalogueURL}">${next?'下一节课 →':'返回课程目录 →'}</a></div>`;
function redraw(){
$('#lesson-sidebar').innerHTML=lessonSeries.map(c=>`<a class="sidebar-link ${c.id===lesson.id?'active':''}" ${c.id===lesson.id?'aria-current="page"':''} href="lesson.html?id=${c.id}"><small>${esc(c.module)} · ${count(c)} / ${c.steps.length} 步</small>${esc(c.title)}</a>`).join('');$('#step-progress').textContent=`已确认 ${count(lesson)} / ${lesson.steps.length}`;$('#total-progress-label').textContent=`学习进度：${total()} / ${totalSteps} 步`;$('#total-progress-fill').style.width=`${total()/totalSteps*100}%`;$('#completion').classList.toggle('done',courseDone(lesson));$('#lesson-completion-status').textContent=courseDone(lesson)?'课程已完成':'';document.querySelectorAll('[data-step-nav]').forEach(b=>{const i=Number(b.dataset.stepNav);b.classList.toggle('step-done',completed(lesson)[i]);b.classList.toggle('step-current',i===stepIndex);if(i===stepIndex)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
}
function showStep(index,focus=false,persist=true){stepIndex=Math.max(0,Math.min(lesson.steps.length-1,index));const s=lesson.steps[stepIndex];$('#step-counter').textContent=`第 ${stepIndex+1} 步 / 共 ${lesson.steps.length} 步`;$('#active-step-title').textContent=s.title;$('#active-step-body').textContent=s.body;const principle=$('#active-step-principle');principle.hidden=!s.principle;principle.textContent=s.principle?'原理 · '+s.principle:'';$('#active-step-help').textContent=s.principle?'避坑 · '+s.help:s.help;const extras=window.BlueprintCurriculum.extensions[lesson.id]?.[stepIndex+1]||[];const extension=$('#active-step-extension');extension.hidden=!extras.length;extension.innerHTML=extras.map(([heading,body])=>'<details class="step-extension"><summary>'+esc(heading)+'</summary><p>'+esc(body)+'</p></details>').join('');$('#micro-challenge').hidden=stepIndex!==lesson.steps.length-1;$('#active-step-complete').checked=completed(lesson)[stepIndex];$('#previous-step').disabled=stepIndex===0;$('#next-step').disabled=stepIndex===lesson.steps.length-1;if(persist){write('blueprintlab:view:v1:'+lesson.id,stepIndex);const u=new URL(location.href);u.searchParams.set('id',lesson.id);u.searchParams.set('step',stepIndex+1);history.replaceState({},'',u.pathname+u.search)}redraw();window.dispatchEvent(new CustomEvent('blueprint:step',{detail:{index:stepIndex}}));if(focus)$('#active-step-title').focus({preventScroll:true})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-step-nav]');if(b)showStep(Number(b.dataset.stepNav),true)});$('#previous-step').addEventListener('click',()=>showStep(stepIndex-1,true));$('#next-step').addEventListener('click',()=>showStep(stepIndex+1,true));$('#active-step-complete').addEventListener('change',e=>{const a=completed(lesson);a[stepIndex]=e.target.checked;write(key(lesson.id),a);redraw()});
const notes=$('#lesson-notes');notes.value=read('blueprintlab:notes:v1:'+lesson.id,'');notes.addEventListener('input',()=>{$('#notes-status').textContent=write('blueprintlab:notes:v1:'+lesson.id,notes.value)?'已保存到当前浏览器':'未能保存，请导出备份'});
const media=matchMedia('(min-width:961px)');$('.curriculum').open=media.matches;media.addEventListener('change',e=>{$('.curriculum').open=e.matches});showStep(stepIndex,false,false);
write('blueprintlab:view:v1:'+lesson.id,stepIndex);
window.BlueprintLesson={lesson,material,showStep,getStepIndex:()=>stepIndex,
 hasPassedQuiz:()=>quizPassed(lesson),
 passQuiz(){const saved=quizPassed(lesson)||write(quizKey(lesson.id),true);if(saved)redraw();return saved;},
};
}
const dialog=$('#backup-dialog'),feedback=$('#backup-feedback');
const maxBackupBytes=2_000_000;
const pastedBackup=$('#backup-json');
pastedBackup.maxLength=maxBackupBytes;
document.addEventListener('click',e=>{if(e.target.closest('[data-open-backup]')){feedback.textContent='';dialog.showModal()}if(e.target.closest('[data-close-backup]'))dialog.close()});
const currentRecord=c=>({completed:completed(c),view:read('blueprintlab:view:v1:'+c.id,0),notes:read('blueprintlab:notes:v1:'+c.id,''),quizPassed:quizPassed(c)});
$('#export-progress').addEventListener('click',()=>{
 try{
  const snapshot=window.BlueprintBackup.prepareExport(courses,currentRecord,read(deferredKey,[]));
  const data={format:'blueprintlab-backup',version:1,exportedAt:new Date().toISOString(),...snapshot};
  const json=JSON.stringify(data,null,2);
  if(new Blob([json]).size>maxBackupBytes)throw Error('备份超过 2 MB，请先整理笔记后再导出。');
  const url=URL.createObjectURL(new Blob([json],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='blueprint-lab-learning-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);feedback.textContent='备份已生成，包含暂不支持的课程记录，请保存下载的 JSON 文件。';
 }catch(error){feedback.textContent=error.message||'备份未生成，请保留当前学习记录。'}
});

function restoreBackup(data){
 const {updates,deferred}=window.BlueprintBackup.prepareImport(data,courses,currentRecord,read(deferredKey,[]));
 let saved=true;
 for(const row of updates){saved=write(key(row.course.id),row.completed)&&saved;saved=write('blueprintlab:notes:v1:'+row.course.id,row.notes)&&saved;saved=write('blueprintlab:view:v1:'+row.course.id,row.view)&&saved;if(row.quizPassed)saved=write(quizKey(row.course.id),true)&&saved;}
 if(!saved)throw Error('浏览器未能保存全部记录，请保留原备份。');
 if(!write(deferredKey,deferred))throw Error('暂不支持的课程记录未能保存，请保留原备份。');
 feedback.textContent='已合并 '+updates.length+' 节课程的记录。'+(deferred.length?'另有 '+deferred.length+' 份课程记录已保留，当前版本暂不支持；导出备份时会一并带上。':'');
 if(page==='home')renderHome();
 if(lesson){$('#lesson-notes').value=read('blueprintlab:notes:v1:'+lesson.id,'');window.BlueprintLesson.showStep(read('blueprintlab:view:v1:'+lesson.id,stepIndex))}
 window.dispatchEvent(new Event('blueprint:backup-restored'));
}
if(read(deferredKey,[]).length){
 try{restoreBackup({format:'blueprintlab-backup',version:1,lessons:[],deferredLessons:read(deferredKey,[])})}
 catch(error){const notice=$('#storage-feedback');notice.hidden=false;notice.textContent='保留的课程记录尚未恢复：'+error.message}
}
$('#import-progress').addEventListener('change',async e=>{
 const file=e.target.files[0];if(!file)return;
 try{if(file.size>maxBackupBytes)throw Error('文件超过 2 MB，请选择本站导出的备份。');restoreBackup(JSON.parse(await file.text()))}
 catch(error){feedback.textContent=error.message||'读取失败，请选择有效备份。'}
 e.target.value='';
});
$('#restore-pasted').addEventListener('click',()=>{
 try{
  const json=pastedBackup.value;
  if(new Blob([json]).size>maxBackupBytes)throw Error('备份超过 2 MB，请检查粘贴内容。');
  restoreBackup(JSON.parse(json));
 }
 catch(error){feedback.textContent=error instanceof SyntaxError?'JSON 不完整或格式有误，请粘贴完整备份。':error.message}
});
window.BlueprintUI={esc,read,write};
})();

