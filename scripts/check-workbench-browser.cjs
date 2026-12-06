const assert = require('node:assert/strict');
const fs = require('node:fs'), http = require('node:http'), path = require('node:path');
const {chromium}= require(process.env.BLUEPRINT_PLAYWRIGHT || 'playwright');
const root=path.resolve(__dirname,'..');
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jrGQAAAAASUVORK5CYII=', 'base64');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8'};
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const target=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
 if(!target.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 if(pathname.endsWith('.png')){res.setHeader('Content-Type','image/png');res.end(png);return;}
 fs.readFile(target,(error,data)=>{if(error){res.writeHead(404).end();return;}res.setHeader('Content-Type',mime[path.extname(target)]||'application/octet-stream');res.end(data);});
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true,permissions:['clipboard-read','clipboard-write']});
  const page=await context.newPage();
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(base);
  assert.match(await page.locator('#learning-return h2').first().textContent(),/蓝图执行流、纯函数求值与流程控制/);
  const home=page.locator('#home-graph');
  const next=home.locator('[data-graph-next]');
  for(let i=0;i<3;i++)await next.click();
  assert.equal(await home.locator('.is-reverse').getAttribute('data-wire'),'2');
  await page.waitForFunction(()=>document.querySelector('#home-graph .graph-scroll').scrollLeft>90);
  await home.locator('[data-graph-play]').click();
  await page.waitForFunction(()=>document.querySelector('#home-graph output').value==='BP_ThirdPersonCharacter',{},{timeout:12000});
  for(const [query,id,step] of [['LineTrace','door-interaction',4],['Cast To','blueprint-communication',1],['Cast To Character','door-interaction',3],['Blueprint Interface','blueprint-communication',2],['Event Dispatcher','blueprint-communication',3],['Timeline','door-interaction',5],['Branch','door-interaction',4]]){
   await page.locator('.command-trigger').click();
   await page.fill('#command-input',query);
   assert.ok((await page.locator('#command-results a').first().getAttribute('href')).endsWith(id+'&step='+step));
   await page.keyboard.press('Escape');
  }
  await page.keyboard.press('Control+k');
  assert.equal(await page.locator('#command-search').evaluate(d=>d.open),true);
  await page.fill('#command-input','GameInstance');
  assert.match(await page.locator('#command-results').textContent(),/专题规划中/);
  await page.fill('#command-input','LineTrace');
  await Promise.all([page.waitForURL(/door-interaction&step=4/),page.keyboard.press('Enter')]);
  await page.locator('.step-extension summary').first().click();
  assert.match(await page.locator('#active-step-extension').innerText(),/Visibility/);
  await page.click('#next-step');
  assert.equal(await page.locator('#micro-challenge').isVisible(),true);
  await page.locator('#lesson-quiz [data-answer="0"]').click();
  assert.doesNotMatch(await page.locator('#lesson-completion-status').textContent(),/已完成/);
  await page.locator('#lesson-quiz [data-answer="1"]').click();
  assert.match(await page.locator('#lesson-completion-status').textContent(),/已完成/);
  assert.equal(await page.isChecked('#active-step-complete'),false);
  await page.reload();
  assert.match(await page.locator('#lesson-quiz .quiz-feedback').textContent(),/已通过/);
  await page.locator('[data-copy-snippet]').click();
  const clipboard=await page.evaluate(()=>navigator.clipboard.readText());
  assert.match(clipboard,/Begin Object Class=\/Script\/BlueprintGraph\.K2Node_CallFunction/);
  assert.match(clipboard,/MemberName="IsValid"/);
  assert.match(clipboard,/K2Node_IfThenElse/);
  assert.equal((clipboard.match(/Begin Object/g)||[]).length,(clipboard.match(/End Object/g)||[]).length);
  await page.locator('.graph-debug summary').click();
  const debug=page.locator('#door-debug-graph');
  await debug.locator('[data-graph-play]').click();
  await page.waitForFunction(()=>document.querySelector('#door-debug-graph output').value==='开门成功',{},{timeout:9000});
  await page.locator('[data-door-mode]').selectOption('error');
  await debug.locator('[data-graph-play]').click();
  await page.waitForFunction(()=>document.querySelector('#door-debug-graph').classList.contains('graph-error'),{},{timeout:9000});
  await page.locator('[data-door-guard]').check();
  await debug.locator('[data-graph-play]').click();
  await page.waitForFunction(()=>document.querySelector('#door-debug-graph output').value==='未开门 · 无报错',{},{timeout:9000});
  await page.click('[data-open-backup]');
  const downloaded=page.waitForEvent('download');
  await page.click('#export-progress');
  const parts=[];for await(const part of await (await downloaded).createReadStream())parts.push(part);
  const backup=JSON.parse(Buffer.concat(parts).toString('utf8'));
  assert.equal(backup.version,1);
  assert.equal(backup.lessons.find(course=>course.id==='door-interaction').quizPassed,true);
  assert.equal(backup.lessons.find(course=>course.id==='door-interaction').completed.some(Boolean),false);

  const fresh=await browser.newContext({viewport:{width:390,height:844}});
  const imported=await fresh.newPage();
  await imported.goto(base+'/lesson.html?id=door-interaction&step=5');
  await imported.click('[data-open-backup]');
  await imported.setInputFiles('#import-progress',{name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
  await imported.waitForFunction(()=>document.querySelector('#backup-feedback').textContent.includes('已合并 31'));
  assert.match(await imported.locator('#lesson-completion-status').textContent(),/已完成/);
  assert.equal(await imported.isChecked('#active-step-complete'),false);
  await fresh.close();
  await page.goto(base+'/courses.html?stage=communication');
  assert.equal(await page.locator('#course-stage').inputValue(),'communication');
  assert.equal(await page.locator('#course-results .course-card').count(),3);
  assert.match(await page.locator('.course-stage-topics').textContent(),/GameInstance（规划中）/);
  await page.goto(base);
  assert.match(await page.locator('#learning-return a').first().getAttribute('href'),/door-interaction&step=5$/);
  for(const width of [375,390,768,1440]){
   await page.setViewportSize({width,height:844});
   for(const route of ['/','/courses.html','/lesson.html?id=door-interaction&step=5']){
    await page.goto(base+route);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   }
  }
  for (const width of [320, 390, 767, 768, 1440]) {
   const mobile = width < 768;
   const catalog = await browser.newContext({viewport:{width,height:844},isMobile:mobile,hasTouch:mobile});
   const list = await catalog.newPage();
   list.on('pageerror',error=>errors.push(error.message));
   await list.addInitScript(()=>{
    const key='blueprintlab:v1:first-blueprint';
    if (localStorage.getItem(key)===null) localStorage.setItem(key,'[true,false,false,false]');
   });
   await list.goto(base+'/courses.html?archive=1');
   const cards=list.locator('#course-results .course-card');
   assert.equal(await cards.count(),10);
   const layout=await list.evaluate(()=>{
    const rail=document.querySelector('#course-filters');
    return {
     width:document.documentElement.clientWidth, scrollWidth:document.documentElement.scrollWidth,
     scale:visualViewport.scale, cols:getComputedStyle(document.querySelector('#course-results')).gridTemplateColumns.split(' ').length,
     font:getComputedStyle(document.querySelector('.course-card p')).fontSize, railOverflow:rail.scrollWidth>rail.clientWidth
    };
   });
   assert.equal(layout.width,width);
   assert.equal(layout.scale,1);
   assert.equal(layout.scrollWidth,width);
   assert.equal(layout.cols,mobile?1:2);
   if (mobile) assert.ok(parseFloat(layout.font)>=16);
   if (width<=390) assert.ok(layout.railOverflow);
   assert.deepEqual(await cards.first().locator('progress').evaluate(p=>[p.value,p.max]),[1,4]);
   assert.equal(await cards.nth(1).locator('progress').count(),0);
   assert.ok((await cards.evaluateAll(items=>items.map(item=>item.querySelectorAll('[data-node-tag]').length))).every(count=>count>=2&&count<=3));
   if (width===390) {
    const lastFilter=list.locator('#course-filters button').last();
    await lastFilter.scrollIntoViewIfNeeded();
    const before=await list.locator('#course-filters').evaluate(rail=>rail.scrollLeft);
    assert.ok(before>0);
    await lastFilter.tap();
    assert.equal(await lastFilter.getAttribute('aria-pressed'),'true');
    assert.equal(await list.locator('#course-filters').evaluate(rail=>rail.scrollLeft),before);
    await list.goto(base+'/courses.html?archive=1');
    const tag=cards.first().getByRole('link',{name:'Print String',exact:true});
    await tag.tap();
    assert.equal(await list.locator('#command-input').inputValue(),'Print String');
    await list.keyboard.press('Escape');
    assert.equal(await tag.evaluate(link=>link===document.activeElement),true);
    for (const [word,id] of await cards.evaluateAll(items=>items.flatMap(item=>{
     const id=new URL(item.querySelector('.course-card-link').href).searchParams.get('id');
     return [...item.querySelectorAll('[data-node-tag]')].map(tag=>[tag.dataset.nodeTag,id]);
    }))) {
     assert.ok(await list.evaluate(([word,id])=>window.BlueprintCurriculum.search(word,window.BLUEPRINT_COURSES)
      .some(result=>result.course?.id===id),[word,id]),word+' should find '+id);
    }
    await list.click('[data-open-backup]');
    const oldBackup={format:'blueprintlab-backup',version:1,lessons:[
     {id:'first-blueprint',completed:[false,true,false,false],notes:'旧版笔记',view:1}
    ]};
    await list.setInputFiles('#import-progress',{name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(oldBackup))});
    await list.waitForFunction(()=>document.querySelector('#backup-feedback').textContent.includes('已合并 1'));
    await list.click('[data-close-backup]');
    assert.deepEqual(await cards.first().locator('progress').evaluate(p=>[p.value,p.max]),[2,4]);
    await cards.first().locator('.course-card-link').tap();
    assert.equal(await list.inputValue('#lesson-notes'),'旧版笔记');
    assert.equal(await list.evaluate(()=>window.BlueprintLesson.getStepIndex()),1);
    await list.goto(base+'/lesson.html?id=health-ui');
    assert.match(await list.locator('#completion a').getAttribute('href'),/blueprint-communication$/);
    await Promise.all([list.waitForURL(/id=blueprint-communication$/),list.locator('#completion a').tap()]);
    await list.waitForSelector('[data-step-nav="3"]');
    assert.equal(await list.locator('[data-step-nav]').count(),4);
    assert.match(await list.locator('#lesson-graph').innerText(),/Cast To BP_Door/);
    await list.locator('[data-step-nav="1"]').tap();
    assert.match(await list.locator('#lesson-graph').innerText(),/Interact \(Message\)/);
    await list.locator('[data-step-nav="3"]').tap();
    await list.locator('#lesson-quiz [data-answer="1"]').tap();
    assert.match(await list.locator('#lesson-completion-status').textContent(),/已完成/);
    assert.match(await list.locator('#completion a').getAttribute('href'),/season-challenge-ui$/);
   }
   await catalog.close();
  }
  await page.setViewportSize({width:390,height:844});
  const expanded = [
   ['first-blueprint',4],['character-move',4],['camera-follow',4],['character-jump',4],['character-sprint',5],
   ['health-variables',4],['door-interaction',5],['health-ui',4],['blueprint-communication',4],['season-challenge-ui',8],
  ];
  for (const [id, count] of expanded) {
   await page.goto(base+'/lesson.html?id='+id+'&step=1');
   const graph=page.locator('#lesson-graph');
   assert.equal(await page.locator('[data-step-nav]').count(),count);
   for (let index=0; index<count; index++) {
    assert.equal(await graph.locator('#step-scenario').count(),1);
    assert.match(await page.locator('#active-step-principle').textContent(),/原理/);
    assert.match(await page.locator('#active-step-help').textContent(),/避坑/);
    await graph.locator('[data-graph-next]').click();
    assert.ok(await graph.locator('.node-selected').count());
    await page.locator('#tab-pins').click();
    assert.match(await page.locator('#panel-pins').innerText(),/英文搜索词/);
    await page.locator('#tab-graph').click();
    if (index<count-1) await page.click('#next-step');
   }
   assert.ok(await page.locator('#lesson-quiz .quiz-option').count()>=2);
   if (id==='season-challenge-ui') {
    assert.match(await page.locator('#season-micro').innerText(),/SHA256SUMS/);
    await page.locator('#tab-pins').click();
    assert.equal(await page.locator('#panel-pins .season-pin-card').count(),
      await page.evaluate(()=>Object.keys(window.SEASON_PROJECT.nodeSpecs).length));
    assert.match(await page.locator('#panel-pins .season-pin-card').first().textContent(),/On Mouse Enter/);
    assert.match(await page.locator('[data-step-pin-panel]').innerText(),/Is Valid Index/);
    await page.locator('#tab-media').click();
    assert.ok(await page.locator('#panel-media .season-gallery-image img').isVisible());
    await page.locator('#tab-graph').click();
    await page.locator('[data-season-delta="1"]').click();
    assert.equal(await page.locator('.season-paging').getAttribute('data-season-index'),'1');
    assert.ok(await page.locator('a[download][href$="SeasonChallenge_UI_UE584.zip"]').count());
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  }
  await page.goto(base+'/lesson.html?id=character-sprint&step=4');
  const sprint=page.locator('#lesson-graph');
  await sprint.locator('#step-scenario').selectOption({label:'空中按 Shift'});
  for (let frame=0; frame<10; frame++) {
   await sprint.locator('[data-graph-next]').click();
   if ((await sprint.locator('output').textContent())==='保持当前速度上限') break;
  }
  assert.equal(await sprint.locator('output').textContent(),'保持当前速度上限');
  await page.goto(base+'/lesson.html?id=first-blueprint&step=3');
  const intro=page.locator('#lesson-graph');
  await intro.locator('[data-graph-play]').click();
  await page.waitForFunction(()=>document.querySelector('#lesson-graph output').textContent==='Hello UE5');
  await page.waitForFunction(()=>document.querySelector('#lesson-graph [data-node-id="delay"]').classList.contains('node-selected'));
  assert.equal(await intro.locator('output').textContent(),'Hello UE5');
  await page.waitForFunction(()=>document.querySelector('#lesson-graph output').textContent==='Hello UE5 → 2秒后执行');
  await page.click('#next-step');
  await page.locator('#lesson-quiz [data-answer="1"]').click();
  assert.match(await page.locator('#lesson-completion-status').textContent(),/已完成/);
  assert.equal(await page.isChecked('#active-step-complete'),false);
  const roadmap = await browser.newContext({
   viewport:{width:390,height:844},hasTouch:true,isMobile:true,acceptDownloads:true,
  });
  const routes = await roadmap.newPage();
  routes.on('pageerror',error=>errors.push(error.message));
  await routes.goto(base+'/courses.html');
  assert.equal(await routes.locator('[data-roadmap-track]').count(),5);
  assert.equal(await routes.locator('.roadmap-slot').count(),21);
  assert.equal(await routes.locator('.roadmap-planned a').count(),0);
  assert.equal(await routes.locator('.roadmap-planned').count(),0);
  assert.match(await routes.locator('#course-count').textContent(),/显示 21 节课程 · 21 课可学习/);
  assert.deepEqual(await routes.locator('#course-filters button').allTextContents(),[
   '全部','通用基石','第三人称动作','第一人称射击','平台跳跃','俯视角与重构',
  ]);
  assert.ok(await routes.evaluate(()=>document.documentElement.scrollWidth===390));
  const rail=routes.locator('#course-filters');
  const topdown=rail.getByRole('button',{name:'俯视角与重构'});
  await topdown.scrollIntoViewIfNeeded();
  const offset=await rail.evaluate(element=>element.scrollLeft);
  assert.ok(offset>0);
  await topdown.tap();
  assert.equal(await topdown.getAttribute('aria-pressed'),'true');
  assert.equal(await rail.evaluate(element=>element.scrollLeft),offset);
  assert.equal(await routes.locator('[data-roadmap-track]').count(),1);
  assert.equal(await routes.locator('.roadmap-systems dt').count(),5);
  assert.equal(await routes.locator('.roadmap-progress progress').getAttribute('value'),'0');
  await routes.reload();
  assert.equal(await routes.locator('[data-roadmap-track]').getAttribute('data-roadmap-track'),'top-down');
  await routes.goto(base+'/courses.html?q=SaveGame');
  assert.match(await routes.locator('[data-roadmap-track="foundations"] .roadmap-slot').last().innerText(),/存档/);
  assert.match(await routes.locator('[data-roadmap-track="first-person"] .roadmap-slot').last().innerText(),/Save Game to Slot/);
  await routes.goto(base+'/courses.html?track=first-person&q=海克斯');
  assert.equal(await routes.locator('.roadmap-slot').count(),1);
  assert.match(await routes.locator('.roadmap-slot a[href*="first-person-roguelite-hex"]').first().innerText(),/海克斯/);
  await routes.goto(base+'/courses.html?track=foundations');
  const foundation=routes.locator('[data-roadmap-track="foundations"]');
  assert.equal(await foundation.locator('.course-card').count(),4);
  const progress=foundation.locator('.roadmap-progress progress');
  assert.deepEqual(await progress.evaluate(p=>[p.value,p.max]),[0,4]);
  await routes.locator('[data-open-backup]').click();
  const legacy={format:'blueprintlab-backup',version:1,lessons:[
   {id:'first-blueprint',completed:[true,false,false,false],notes:'旧版笔记',view:1}
  ]};
  await routes.setInputFiles('#import-progress',{name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(legacy))});
  await routes.waitForFunction(()=>document.querySelector('#backup-feedback').textContent.includes('已合并 1'));
  await routes.locator('[data-close-backup]').click();
  assert.equal(await progress.getAttribute('value'),'0');
  await Promise.all([routes.waitForURL(/courses\.html\?archive=1$/),routes.locator('#catalogue-switch').tap()]);
  await routes.waitForSelector('#course-results .course-card');
  assert.equal(await routes.locator('#course-results .course-card').count(),10);
  assert.match(await routes.locator('#catalogue-title').textContent(),/旧版课程/);
  await routes.goto(base+'/lesson.html?id=first-blueprint');
  assert.equal(await routes.inputValue('#lesson-notes'),'旧版笔记');
  assert.equal(await routes.evaluate(()=>window.BlueprintLesson.getStepIndex()),1);
  for(const id of ['flow','framework','input-communication','game-loop']){
   await routes.goto(base+'/lesson.html?id=foundations-'+id+'&step=1');
   assert.equal(await routes.locator('#lesson-sidebar .sidebar-link').count(),4);
   assert.ok(await routes.locator('.official-references a').count()>=3);
   assert.ok((await routes.locator('.official-references a').evaluateAll(links=>links.map(link=>link.hostname)))
     .every(host=>host==='dev.epicgames.com'));
   for(let index=0;index<4;index++){
    assert.match(await routes.locator('#active-step-principle').textContent(),/原理/);
    await routes.locator('#lesson-graph [data-graph-next]').tap();
    assert.equal(await routes.locator('#lesson-graph .node-selected').count(),1);
    if(index<3)await routes.click('#next-step');
   }
   assert.ok(await routes.locator('#lesson-quiz .quiz-option').count()>=2);
  }
  await routes.locator('#lesson-quiz [data-answer="2"]').tap();
  assert.match(await routes.locator('#lesson-completion-status').textContent(),/已完成/);
  await Promise.all([routes.waitForURL(/courses\.html\?track=foundations$/),routes.locator('#completion a').tap()]);
  assert.deepEqual(await progress.evaluate(p=>[p.value,p.max]),[1,4]);
  for(const [track, ids, answer] of [
   ['third-person',['movement','puzzles','combat','hud-results'],0],
   ['first-person',['weapon','trace','ammo-ai','waves-hud','roguelite-hex'],2],
   ['platformer',['jump-feel','hazards','checkpoint','time-trial'],0],
   ['top-down',['aim-skills','item-data','large-ui','package'],1],
  ]){
   await routes.goto(base+'/courses.html?track='+track);
   assert.equal(await routes.locator('[data-roadmap-track] .course-card').count(),ids.length);
   const bar=routes.locator('.roadmap-progress progress');
   assert.deepEqual(await bar.evaluate(p=>[p.value,p.max]),[0,ids.length]);
   for(const id of ids){
    await routes.goto(base+'/lesson.html?id='+track+'-'+id+'&step=1');
    const links=await routes.locator('#lesson-sidebar .sidebar-link').evaluateAll(a=>a.map(link=>link.href));
    assert.equal(links.length,ids.length);
    assert.ok(links.every(url=>url.includes('id='+track+'-')));
    assert.ok(await routes.locator('.official-references a').count()>=4);
    if(track==='first-person')assert.equal(await routes.locator('.official-references a[href*="lyra-sample-game"]').count(),1);
    for(let index=0;index<4;index++){
     assert.match(await routes.locator('#active-step-principle').textContent(),/原理/);
     assert.ok(await routes.locator('#step-scenario option').count()>=2);
     await routes.locator('#lesson-graph [data-graph-next]').tap();
     assert.equal(await routes.locator('#lesson-graph .node-selected').count(),1);
     if(index<3)await routes.click('#next-step');
    }
    assert.ok(await routes.locator('#lesson-quiz .quiz-option').count()===3);
    assert.ok(await routes.evaluate(()=>document.documentElement.scrollWidth===390));
   }
   await routes.locator('#lesson-quiz [data-answer="'+answer+'"]').tap();
   assert.match(await routes.locator('#lesson-completion-status').textContent(),/已完成/);
   await Promise.all([routes.waitForURL('**/courses.html?track='+track),routes.locator('#completion a').tap()]);
   assert.deepEqual(await bar.evaluate(p=>[p.value,p.max]),[1,ids.length]);
  }
  await roadmap.close();
  assert.deepEqual(errors,[]);
  await context.close();
  console.log('PASS: home run, demand animation and centering, node search, planned topics, quiz and portable completion, clipboard, three debug scenarios, catalogue breakpoint, touch filters, all node tags, legacy card progress, bridge navigation and 46 archive steps, five roadmap filters, 84 roadmap steps, source links and compatible progress.');
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});

