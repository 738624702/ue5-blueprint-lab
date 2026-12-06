const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.BLUEPRINT_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'..');
const transparent=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jrGQAAAAASUVORK5CYII=','base64');
const server=http.createServer((req,res)=>{
 let name=decodeURIComponent(new URL(req.url,'http://localhost').pathname),older=name.startsWith('/old/');
 if(older)name=name.slice(4);if(name==='/')name='/index.html';
 if(name.endsWith('.png')){res.setHeader('Content-Type','image/png');res.end(transparent);return}
 const full=path.resolve(root,'.'+name);if(!full.startsWith(root+path.sep)){res.writeHead(403);res.end();return}
 try{let body=fs.readFileSync(full);
 if(name.endsWith('.html')){
  let text=body.toString('utf8');if(older)text=text.replace(/<script src="(?:season-data|bridge-data|roadmap-foundations|roadmap-third-person|roadmap-first-person|roadmap-platformer|roadmap-top-down)[.]js[^"]*" defer><[/]script>/g,'');body=Buffer.from(text);
 }
 res.setHeader('Content-Type',name.endsWith('.js')?'text/javascript; charset=utf-8':name.endsWith('.css')?'text/css; charset=utf-8':'text/html; charset=utf-8');res.end(body);
 }catch{res.writeHead(404);res.end('Not found')}
});
async function jsonDownload(page){
 const wait=page.waitForEvent('download');await page.click('#export-progress');const download=await wait;
 const stream=await download.createReadStream(),chunks=[];for await(const chunk of stream)chunks.push(chunk);
 return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,channel:'msedge'});
 let checks=0;
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const [raw,expected]of [['foo',0],['2.5',0],['',0],['0',0],['-9',0],['999',7],['Infinity',0],['5',4]]){
   await page.goto(origin+'/lesson.html?id=season-challenge-ui&step='+raw);
   await page.waitForSelector('#season-micro li');
   const state=await page.evaluate(()=>{
    const i=window.BlueprintLesson.getStepIndex(),ch=window.SEASON_PROJECT.chapters[i];
    return {i,main:document.querySelector('#active-step-title').textContent,expected:window.BlueprintLesson.lesson.steps[i].title,micro:document.querySelector('#season-micro').textContent,action:ch.walk.steps[0].action};
   });
   assert.equal(state.i,expected);assert.equal(state.main,state.expected);assert.ok(state.micro.includes(state.action));checks++;
  }
  await page.click('#next-step');assert.equal(await page.evaluate(()=>window.BlueprintLesson.getStepIndex()),5);
  await page.click('#previous-step');assert.equal(await page.evaluate(()=>window.BlueprintLesson.getStepIndex()),4);checks++;
  const b=await page.evaluate(()=>({format:'blueprintlab-backup',version:1,lessons:window.BLUEPRINT_COURSES.map(c=>({id:c.id,completed:c.steps.map((_,i)=>i===0),view:c.steps.length-1,notes:c.id==='season-challenge-ui'?'赛季笔记':c.id==='blueprint-communication'?'桥梁课笔记':'原课程笔记'}))}));
  await page.goto(origin+'/old/lesson.html?id=first-blueprint');
  await page.click('[data-open-backup]');await page.locator('.paste-backup summary').click();await page.fill('#backup-json',JSON.stringify(b));await page.click('#restore-pasted');
  assert.match(await page.textContent('#backup-feedback'),/已合并 8.*另有 23/);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('blueprintlab:v1:first-blueprint'))[0]),true);checks++;
  const exported=await jsonDownload(page);assert.equal(exported.lessons.length,8);assert.equal(exported.deferredLessons.length,23);assert.equal(exported.deferredLessons.find(row=>row.id==='season-challenge-ui').notes,'赛季笔记');checks++;
  await page.reload();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('blueprintlab:deferred-lessons:v1')).length),23);checks++;
  await page.goto(origin+'/lesson.html?id=season-challenge-ui');
  await page.waitForSelector('#season-micro li');assert.equal(await page.inputValue('#lesson-notes'),'赛季笔记');assert.equal(await page.evaluate(()=>window.BlueprintLesson.getStepIndex()),7);assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('blueprintlab:deferred-lessons:v1')).length),0);checks++;
  await page.click('[data-open-backup]');await page.setInputFiles('#import-progress',{name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(b))});await page.waitForFunction(()=>document.querySelector('#backup-feedback').textContent.includes('已合并 31'));
  const full=await jsonDownload(page);assert.equal(full.lessons.length,31);assert.equal(full.lessons.find(row=>row.id==='blueprint-communication').notes,'桥梁课笔记');assert.equal(full.deferredLessons,undefined);checks++;
  await page.click('[data-close-backup]');await page.fill('#lesson-notes','追加的浏览器笔记');await page.check('#active-step-complete');await page.reload();
  assert.equal(await page.inputValue('#lesson-notes'),'追加的浏览器笔记');assert.equal(await page.isChecked('#active-step-complete'),true);checks++;
  const bulkPage=await context.newPage();
  bulkPage.on('pageerror',e=>errors.push(e.message));
  await bulkPage.goto(origin+'/courses.html');
  const notes='中文'.repeat(4000);
  const large={...b,lessons:b.lessons.map(lesson=>({...lesson,notes}))};
  const bytes=Buffer.from(JSON.stringify(large));
  assert.ok(bytes.length>200000);
  await bulkPage.click('[data-open-backup]');
  await bulkPage.setInputFiles('#import-progress',{name:'full-notes.json',mimeType:'application/json',buffer:bytes});
  await bulkPage.waitForFunction(()=>document.querySelector('#backup-feedback').textContent.includes('已合并 31'));
  const largeExport=await jsonDownload(bulkPage);
  assert.equal(largeExport.lessons.length,31);
  assert.ok(largeExport.lessons.every(record=>record.notes.includes(notes)));
  assert.equal(largeExport.version,1);checks++;
  await bulkPage.locator('.paste-backup summary').click();
  await bulkPage.fill('#backup-json',JSON.stringify(largeExport));
  await bulkPage.click('#restore-pasted');
  assert.match(await bulkPage.textContent('#backup-feedback'),/已合并 31/);checks++;
  assert.deepEqual(errors,[]);await context.close();
  console.log('PASS: '+checks+' browser scenarios at 390px; deep links, navigation, paste/file import, deferred export, reload recovery and notes/progress persistence.');
 }finally{await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});

