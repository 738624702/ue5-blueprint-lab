const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const context=vm.createContext({window:{}});
const runFiles=names=>names.forEach(name=>vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),context,{filename:name}));
const plain=item=>JSON.parse(JSON.stringify(item));
runFiles(['data.js','lesson-detail-schema.js','lesson-details-01-05.js','season-data.js','bridge-data.js','lesson-details-06-10.js']);
const {window}=context;
const legacy=plain(window.BLUEPRINT_COURSES);
runFiles(['roadmap-data.js','roadmap-foundations.js','lesson-step-runtime.js','backup.js','curriculum.js']);
const {tracks,coursesFor}=window.BlueprintRoadmap;
assert.equal(tracks.length,5);
assert.deepEqual(plain(tracks.flatMap(track=>track.slots.map(slot=>slot.number))),Array.from({length:20},(_,i)=>i+1));
assert.equal(new Set(tracks.flatMap(track=>track.slots.map(slot=>slot.id))).size,20);
assert.ok(tracks.every(track=>track.systems.length===5 && track.slots.length===4));
assert.deepEqual(plain(tracks.map(track=>coursesFor(track.id).length)),[4,0,0,0,0]);
assert.deepEqual(plain(window.BLUEPRINT_COURSES.slice(0,10)),legacy);
const opened=coursesFor('foundations');
let scenarios=0;
for(const course of opened){
 assert.equal(course.steps.length,4);
 assert.ok(course.microChallenge.choices[course.microChallenge.correct]);
 assert.ok(course.officialDocs.some(ref=>ref.kind==='docs'));
 assert.ok(course.officialDocs.some(ref=>ref.kind==='template'));
 for(const ref of course.officialDocs){
  const url=new URL(ref.url);
  assert.equal(url.hostname,'dev.epicgames.com');
  assert.ok(ref.path.length>=2 && ref.title && url.protocol==='https:');
 }
 for(const step of course.steps){
  assert.ok(step.principle&&step.search.length&&step.help);
  const graph=step.graph;
  const ids=new Set(graph.nodes.map(node=>node.id));
  assert.equal(ids.size,graph.nodes.length);
  assert.ok(graph.edges.every(edge=>ids.has(edge.from)&&ids.has(edge.to)&&edge.fromPin&&edge.toPin));
  graph.cases.forEach((scenario,index)=>{
   const frames=window.BlueprintStepRuntime.trace(graph,index);
   assert.ok(frames.length);
   assert.ok(frames.every(frame=>ids.has(frame.node)));
   scenarios++;
  });
 }
}
const last=(course,index,scenario)=>window.BlueprintStepRuntime.trace(opened[course].steps[index].graph,scenario).at(-1).output;
assert.equal(last(0,3,2),'计数 0 · 出口锁定');
assert.equal(last(1,2,3),'仍为 Won');
assert.equal(last(2,2,3),'无交互');
assert.equal(last(3,2,3),'写入失败，未更新纪录');
assert.equal(last(3,3,1),'最快 35 秒');
assert.ok(window.BlueprintCurriculum.search('Save Game to Slot',window.BLUEPRINT_COURSES).some(item=>item.course?.id==='foundations-game-loop'));
const previous={format:'blueprintlab-backup',version:1,lessons:legacy.map(course=>({
 id:course.id,completed:course.steps.map((_,i)=>i===0),notes:'保留旧版',view:0,
}))};
const imported=window.BlueprintBackup.prepareImport(previous,window.BLUEPRINT_COURSES,course=>({
 completed:course.steps.map(()=>false),notes:'',view:0,
}));
assert.equal(imported.updates.length,10);
assert.equal(imported.deferred.length,0);
assert.ok(imported.updates.every(record=>record.notes==='保留旧版'));
console.log('PASS: five tracks, 20 slots, four complete lessons, 16 steps, '+scenarios+' executed scenarios, official references and archive compatibility.');
