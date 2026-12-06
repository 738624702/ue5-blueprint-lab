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
runFiles(['roadmap-data.js','roadmap-foundations.js','roadmap-third-person.js','roadmap-first-person.js','roadmap-platformer.js','roadmap-top-down.js','lesson-step-runtime.js','backup.js','curriculum.js']);
const {tracks,coursesFor}=window.BlueprintRoadmap;
assert.equal(tracks.length,5);
assert.deepEqual(plain(tracks.flatMap(track=>track.slots.map(slot=>slot.number)).sort((a,b)=>a-b)),Array.from({length:21},(_,i)=>i+1));
assert.equal(new Set(tracks.flatMap(track=>track.slots.map(slot=>slot.id))).size,21);
assert.ok(tracks.every(track=>track.systems.length===5));
assert.deepEqual(plain(tracks.map(track=>coursesFor(track.id).length)),[4,4,5,4,4]);
assert.equal(coursesFor('first-person').at(-1).id,'first-person-roguelite-hex');
assert.deepEqual(plain(window.BLUEPRINT_COURSES.slice(0,10)),legacy);
const opened=tracks.flatMap(track=>coursesFor(track.id)).sort((a,b)=>a.number-b.number);
let scenarios=0;
for(const course of opened){
 assert.equal(course.steps.length,4);
 if(course.trackId==='first-person')assert.ok(course.officialDocs.some(ref=>ref.kind==='sample' && /lyra-sample-game/.test(ref.url)));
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
assert.equal(last(4,1,1),last(4,1,2));
assert.equal(last(4,2,1),'300 cm/s');
assert.equal(last(5,1,1),'压板 压下 · 1 个对象');
assert.equal(last(5,3,3),'需要遗迹钥匙');
assert.equal(last(6,2,1),'死亡通知一次');
assert.equal(last(6,2,2),'没有新伤害');
assert.equal(last(7,1,1),'血条 0%');
assert.equal(last(7,2,3),'Won');
assert.equal(last(7,3,1),'遗迹最快 55 秒');
assert.equal(last(8,2,1),'冷却中');
assert.equal(last(9,0,1),'首个阻挡：墙');
assert.equal(last(9,1,2),'只有表面反馈');
assert.equal(last(10,1,1),'弹匣 3 / 备用 0');
assert.equal(last(10,3,1),'Patrol');
assert.equal(last(11,0,2),'生成全失败 · 等待处理');
assert.equal(last(11,1,2),'胜利');
assert.equal(last(11,1,3),'击杀数不变');
assert.equal(last(11,1,5),'失败');
assert.equal(last(11,3,2),'保存失败 · 保留旧档');
assert.ok(window.BlueprintCurriculum.search('AC_HealthComponent',window.BLUEPRINT_COURSES)
  .some(item=>item.course?.id==='third-person-combat'));
assert.equal(last(12,2,1),'Gravity Scale = 2.0');
assert.equal(last(12,3,0),'宽限跳成功');
assert.equal(last(12,3,2),'宽限跳被拒绝');
assert.equal(last(13,1,1),'平台 X = 0 cm');
assert.equal(last(13,2,1),'未弹起');
assert.equal(last(14,1,1),'剩余生命 2');
assert.equal(last(14,2,0),'回到桥头 · 金币 4');
assert.equal(last(14,2,2),'回到起点 · 金币 4');
assert.equal(last(14,2,3),'重生位置受阻');
assert.equal(last(14,3,1),'结果：失败');
assert.equal(last(15,1,0),last(15,1,1));
assert.equal(last(15,2,1),'还差 1 枚金币');
assert.equal(last(15,3,2),'写入失败 · 保留旧档');
assert.equal(last(16,2,1),'指示器隐藏');
assert.equal(last(16,3,0),'新激活 2 个信标');
assert.equal(last(16,3,1),'新激活 1 个信标');
assert.equal(last(17,1,1),'缺少行 OldItem');
assert.equal(last(17,2,0),'库存 5 · 地面 2');
assert.equal(last(17,3,2),'无可用物品');
assert.equal(last(18,2,2),'保持库存');
assert.equal(last(18,3,1),'钥匙徽记 · 禁用');
assert.equal(last(19,0,0),'最佳用时 42 秒');
assert.equal(last(19,0,2),'失败');
assert.equal(last(19,2,1),'示意：4 次更新');
assert.equal(last(19,3,0),'阻塞：地图未打包');
assert.ok(window.BlueprintCurriculum.search('Expose on Spawn',window.BLUEPRINT_COURSES)
  .some(result=>result.course?.id==='top-down-large-ui'));
assert.equal(last(20,1,0),'3 张：雷霆一击、疾风步、能量回收');
assert.equal(last(20,1,1),'2 张：护盾备份、能量回收');
assert.equal(last(20,1,2),'0 张候选');
assert.equal(last(20,2,1),'新增 1 层 · Game Only');
assert.equal(last(20,2,2),'仍在选牌');
assert.equal(last(20,3,0),'840 cm/s');
assert.equal(last(20,3,1),'触发 1 次落雷');
assert.equal(last(20,3,3),'未触发落雷');
assert.ok(window.BlueprintCurriculum.search('GetWeightedRandomIndex',window.BLUEPRINT_COURSES)
  .some(result=>result.course?.id==='first-person-roguelite-hex'));
const previous={format:'blueprintlab-backup',version:1,lessons:legacy.map(course=>({
 id:course.id,completed:course.steps.map((_,i)=>i===0),notes:'保留旧版',view:0,
}))};
const imported=window.BlueprintBackup.prepareImport(previous,window.BLUEPRINT_COURSES,course=>({
 completed:course.steps.map(()=>false),notes:'',view:0,
}));
assert.equal(imported.updates.length,10);
assert.equal(imported.deferred.length,0);
assert.ok(imported.updates.every(record=>record.notes==='保留旧版'));
assert.equal(opened.reduce((count,lesson)=>count+lesson.steps.length,0),84);
console.log('PASS: five tracks, 21 slots, 21 complete lessons, 84 steps, '+scenarios+' executed scenarios, official references and archive compatibility.');
