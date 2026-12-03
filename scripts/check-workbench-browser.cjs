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
  assert.match(await page.locator('#learning-return h2').first().textContent(),/从一条执行线开始/);
  const home=page.locator('#home-graph');
  const next=home.locator('[data-graph-next]');
  for(let i=0;i<3;i++)await next.click();
  assert.equal(await home.locator('.is-reverse').getAttribute('data-wire'),'2');
  await page.waitForFunction(()=>document.querySelector('#home-graph .graph-scroll').scrollLeft>90);
  await home.locator('[data-graph-play]').click();
  await page.waitForFunction(()=>document.querySelector('#home-graph output').value==='BP_ThirdPersonCharacter',{},{timeout:12000});
  for(const [query,step] of [['LineTrace',4],['Cast To',3],['Timeline',5],['Branch',4]]){
   await page.locator('.command-trigger').click();
   await page.fill('#command-input',query);
   assert.match(await page.locator('#command-results a').first().getAttribute('href'),new RegExp('door-interaction&step='+step+'$'));
   await page.keyboard.press('Escape');
  }
  await page.keyboard.press('Control+k');
  assert.equal(await page.locator('#command-search').evaluate(d=>d.open),true);
  await page.fill('#command-input','Event Dispatcher');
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
  await imported.waitForFunction(()=>document.querySelector('#backup-feedback').textContent.includes('已合并 9'));
  assert.match(await imported.locator('#lesson-completion-status').textContent(),/已完成/);
  assert.equal(await imported.isChecked('#active-step-complete'),false);
  await fresh.close();
  await page.goto(base+'/courses.html?stage=communication');
  assert.equal(await page.locator('#course-stage').inputValue(),'communication');
  assert.equal(await page.locator('#course-results .course-card').count(),2);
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
  assert.deepEqual(errors,[]);
  await context.close();
  console.log('PASS: home run, demand animation and centering, node search, planned topics, quiz and portable completion, clipboard, three debug scenarios, four viewport widths.');
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});

