const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),{test}=require('node:test');
const root=path.resolve(__dirname,'..');
function api(includeBridge=false){
 const ctx=vm.createContext({window:{}});
 for(const name of ['data.js','season-data.js',...(includeBridge?['bridge-data.js']:[]),'backup.js'])vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),ctx,{filename:name});
 return ctx.window;
}
const plain=x=>JSON.parse(JSON.stringify(x));
const empty=c=>({completed:c.steps.map(()=>false),view:0,notes:''});
const row=(c,notes='导入笔记')=>({id:c.id,completed:c.steps.map((_,i)=>i===0),view:c.steps.length-1,notes});
const backup=lessons=>({format:'blueprintlab-backup',version:1,lessons});
test('original course IDs and step counts remain unchanged',()=>{
 const w=api();assert.equal(w.BLUEPRINT_COURSES.length,9);
 assert.deepEqual(plain(w.BLUEPRINT_COURSES.slice(0,8).map(c=>[c.id,c.steps.length])),[
 ['first-blueprint',4],['character-move',4],['camera-follow',4],['character-jump',4],
 ['character-sprint',5],['health-variables',4],['door-interaction',5],['health-ui',4]]);
});
test('old backup merges both completed steps and notes without mutation',()=>{
 const w=api(),cs=w.BLUEPRINT_COURSES,b=backup(cs.slice(0,8).map(c=>row(c))),before=JSON.stringify(b);
 const r=w.BlueprintBackup.prepareImport(b,cs,c=>({...empty(c),completed:c.steps.map((_,i)=>i===1),notes:'已有笔记'}));
 assert.equal(r.updates.length,8);assert.equal(r.deferred.length,0);assert.equal(JSON.stringify(b),before);
 for(const r0 of r.updates){assert.equal(r0.completed[0],true);assert.equal(r0.completed[1],true);assert.match(r0.notes,/已有笔记/);assert.match(r0.notes,/导入笔记/)}
});
test('new course survives downgrade, export and reimport into newer version',()=>{
 const w=api(),cs=w.BLUEPRINT_COURSES,old=cs.slice(0,8),b=backup(cs.map(c=>row(c)));
 const down=w.BlueprintBackup.prepareImport(b,old,empty);
 assert.equal(down.updates.length,8);assert.equal(down.deferred.length,1);
 const exported=w.BlueprintBackup.prepareExport(old,empty,down.deferred);
 assert.equal(exported.lessons.length,8);assert.equal(exported.deferredLessons.length,1);
 const restored=w.BlueprintBackup.prepareImport({...backup([]),...exported},cs,empty);
 const season=restored.updates.find(r=>r.course.id==='season-challenge-ui');
 assert.equal(season.completed[0],true);assert.equal(season.view,7);assert.equal(season.notes,'导入笔记');assert.equal(restored.deferred.length,0);
});
test('step-count mismatch is retained without writing indices to another layout',()=>{
 const w=api(),cs=w.BLUEPRINT_COURSES,course=cs[0],b=backup([{...row(course),completed:[true,false,true],view:2}]);
 const result=w.BlueprintBackup.prepareImport(b,cs,()=>{throw Error('must not touch mismatched course')});
 assert.equal(result.updates.length,0);assert.equal(result.deferred.length,1);
 const exp=w.BlueprintBackup.prepareExport(cs,empty,result.deferred);
 assert.equal(exp.lessons[0].completed.length,4);assert.equal(exp.deferredLessons[0].completed.length,3);
 const compatible=[{...course,steps:[{},{},{}]}];
 const restored=w.BlueprintBackup.prepareImport({format:'blueprintlab-backup',version:1,...exp},compatible,empty);
 assert.deepEqual(plain(restored.updates[0].completed),[true,false,true]);
});
test('duplicate IDs and malformed deferred records fail validation',()=>{
 const w=api(),cs=w.BLUEPRINT_COURSES,r=row(cs[0]);
 for(const b of [backup([r,r]),backup([{...r,completed:['true',false,false,false]}]),backup([{...r,view:0.5}]),{...backup([r]),deferredLessons:[{...r,id:'future',notes:'x'.repeat(10001)}]}, {...backup([r]),deferredLessons:null}]){
  assert.throws(()=>w.BlueprintBackup.prepareImport(b,cs,empty));
 }
});
test('all input is validated before reading current records',()=>{
 const w=api(),cs=w.BLUEPRINT_COURSES;let reads=0;
 assert.throws(()=>w.BlueprintBackup.prepareImport(backup([row(cs[0]),{...row(cs[1]),completed:['invalid']}]),cs,()=>{reads++;return empty(cs[0])}));
 assert.equal(reads,0);
});
test('deferred records merge idempotently and recover automatically when supported',()=>{
 const w=api(),cs=w.BLUEPRINT_COURSES,r=row(cs[8]),a=w.BlueprintBackup.prepareImport(backup([r]),cs.slice(0,8),empty);
 const b=w.BlueprintBackup.prepareImport(backup([r]),cs.slice(0,8),empty,a.deferred);
 assert.equal(b.deferred.length,1);assert.equal(b.deferred[0].notes,r.notes);
 const recovered=w.BlueprintBackup.prepareImport({...backup([]),deferredLessons:b.deferred},cs,empty);
 assert.equal(recovered.updates.length,1);assert.equal(recovered.deferred.length,0);
});
test('merged notes limit rejects overflow instead of truncating',()=>{
 const w=api(),cs=w.BLUEPRINT_COURSES;
 assert.throws(()=>w.BlueprintBackup.prepareImport(backup([row(cs[0],'b'.repeat(6000))]),cs,c=>({...empty(c),notes:'a'.repeat(6000)})),/10000/);
});
test('all three entry points request updated shared scripts before app',()=>{
 for(const file of ['index.html','courses.html','lesson.html']){
  const s=fs.readFileSync(path.join(root,file),'utf8');
  const release=JSON.parse(fs.readFileSync(path.join(root,'release.json'),'utf8')).release;
  for(const name of ['backup.js','app.js','season-project.js'])assert.ok(s.includes(name+'?v='+release),file+' '+name);
  assert.ok(s.indexOf('backup.js')<s.indexOf('app.js'));
 }
});


test('quiz completion is optional and survives a backward-compatible merge',()=>{
 const w=api(),cs=w.BLUEPRINT_COURSES,c=cs[0],old=backup([row(c)]);
 const pass={...row(c),quizPassed:true};
 const r=w.BlueprintBackup.prepareImport(backup([pass]),cs,empty);
 assert.equal(r.updates[0].quizPassed,true);
 const retained=w.BlueprintBackup.prepareImport(old,cs,target=>({...empty(target),quizPassed:true}));
 assert.equal(retained.updates[0].quizPassed,true);
 assert.throws(()=>w.BlueprintBackup.prepareImport(backup([{...row(c),quizPassed:'true'}]),cs,empty));
 assert.equal(w.BlueprintBackup.prepareExport(cs,target=>({...empty(target),quizPassed:target.id===c.id})).lessons[0].quizPassed,true);
 assert.ok(!('quizPassed' in w.BlueprintBackup.prepareExport(cs,empty).lessons[0]));
});

test('the bridge inserts four steps without changing the nine original courses or their backups',()=>{
 const previous=api().BLUEPRINT_COURSES;
 const current=api(true),courses=current.BLUEPRINT_COURSES;
 const bridge=courses.find(course=>course.id==='blueprint-communication');
 assert.deepEqual(plain(courses.filter(course=>course!==bridge)),plain(previous));
 assert.deepEqual(plain(courses.slice(-3).map(course=>course.id)),['health-ui','blueprint-communication','season-challenge-ui']);
 assert.equal(bridge.steps.length,4);
 assert.equal(courses.reduce((sum,course)=>sum+course.steps.length,0),46);
 const restored=current.BlueprintBackup.prepareImport(backup(previous.map(course=>row(course))),courses,empty);
 assert.equal(restored.updates.length,9);
 assert.equal(restored.deferred.length,0);
 restored.updates.forEach(record=>{
  assert.equal(record.view,record.course.steps.length-1);
  assert.equal(record.completed.filter(Boolean).length,1);
  assert.match(record.notes,/导入笔记/);
 });
});
