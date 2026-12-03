const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname,'..');
const context = vm.createContext({window:{}});
const load = name => vm.runInContext(readFileSync(path.join(root,name),'utf8'),context,{filename:name});
load('data.js');
load('season-data.js');
load('bridge-data.js');
const {window} = context;
const snapshot = JSON.parse(JSON.stringify(window.BLUEPRINT_COURSES));
load('lesson-detail-schema.js');
load('lesson-details-01-05.js');
load('lesson-step-runtime.js');
load('curriculum.js');

const firstBatch = JSON.parse(JSON.stringify(window.BLUEPRINT_COURSES.slice(0,5)));
assert.deepEqual(JSON.parse(JSON.stringify(window.BLUEPRINT_COURSES.slice(5))),snapshot.slice(5));
load('lesson-details-06-10.js');
const courses = window.BLUEPRINT_COURSES;
assert.deepEqual(
  JSON.parse(JSON.stringify(courses.map(course=>[course.id,course.steps.length]))),
  snapshot.map(course=>[course.id,course.steps.length]),
);
assert.equal(courses.reduce((sum,course)=>sum+course.steps.length,0),46);
assert.deepEqual(JSON.parse(JSON.stringify(courses.slice(0,5))),firstBatch);

const trace = window.BlueprintStepRuntime.trace;
let runCount = 0;
for (const course of courses) {
  const {microChallenge} = course;
  assert.ok(microChallenge.choices[microChallenge.correct],course.id);
  for (const [index, step] of course.steps.entries()) {
    const location = course.id + ' step ' + (index + 1);
    assert.ok(step.title && step.body && step.help && step.principle && step.search.length,location);
    const graph = step.graph;
    const ids = new Set(graph.nodes.map(node=>node.id));
    assert.equal(graph.nodes.length,ids.size,location);
    assert.ok(graph.nodes.length && graph.cases.length,location);
    for (const edge of graph.edges) {
      assert.ok(ids.has(edge.from) && ids.has(edge.to) && edge.fromPin && edge.toPin,location);
      assert.ok(['exec','data','relation'].includes(edge.kind),location);
    }
    for (const [caseIndex, example] of graph.cases.entries()) {
      const locationCase = location + ': ' + example.label;
      const frames = trace(graph,caseIndex);
      assert.ok(frames.length,locationCase);
      assert.ok(frames.every(frame=>ids.has(frame.node)),locationCase);
      assert.ok(frames.every(frame=>frame.pulse?.every(edge=>graph.edges[edge])!==false),locationCase);
      runCount++;
    }
  }
}
const run = (course, step, scenario) => trace(courses[course-1].steps[step-1].graph,scenario);
const outputs = frames => [...new Set(frames.map(frame=>frame.output).filter(Boolean))];
assert.deepEqual(outputs(run(1,1,1)),['BeginPlay × 0']);
assert.deepEqual(outputs(run(1,3,0)),['Hello UE5','Hello UE5 → 2秒后执行']);
assert.equal(run(1,3,0).at(-1).waitMs,2000);
assert.deepEqual(outputs(run(1,4,2)),['Completed × 1']);
assert.deepEqual(outputs(run(2,1,1)),['未添加 IMC_Default']);
assert.deepEqual(outputs(run(2,3,1)),outputs(run(2,3,2)));
assert.deepEqual(outputs(run(2,4,0)),['原始输入合成 (0, 1, 0)']);
assert.match(outputs(run(3,2,1)).at(-1),/120 cm/);
assert.match(outputs(run(3,2,2)).at(-1),/350 cm/);
assert.deepEqual(outputs(run(4,2,1)),['不再次起跳']);
assert.deepEqual(outputs(run(4,4,2)),['落地']);
assert.match(outputs(run(5,3,0)).at(-1),/650 cm\/s/);
assert.match(outputs(run(5,4,1)).at(-1),/保持当前速度上限/);
assert.match(run(5,5,0).at(-1).output,/300 cm\/s/);
assert.ok(window.BlueprintCurriculum.search('Delay',courses).some(result=>result.course.id==='first-blueprint' && result.step===3));
assert.deepEqual(outputs(run(6,3,1)),['CurrentHealth = 0']);
assert.match(run(6,4,1).at(-1).output,/角色死亡/);
assert.match(run(6,4,2).at(-1).output,/已处理过死亡/);
assert.match(run(7,2,1).at(-1).output,/过滤 NPC/);
assert.match(run(7,4,0).at(-1).output,/Yaw = 90°/);
assert.match(run(7,5,2).at(-1).output,/收到 E：B$/);
assert.match(run(7,5,3).at(-1).output,/收到 E：B、A/);
assert.match(run(8,3,0).at(-1).output,/血条 75%/);
assert.match(run(8,3,1).at(-1).output,/血条 0%/);
assert.ok(!run(8,3,1).some(frame=>frame.node==='divide'));
assert.match(run(9,1,1).at(-1).output,/未调用开门/);
assert.match(run(9,2,3).at(-1).output,/目标忽略消息/);
assert.match(run(9,3,0).at(-1).output,/通知 3 个监听者/);
assert.match(run(9,3,1).at(-1).output,/通知 2 个监听者/);
assert.match(run(9,4,1).at(-1).output,/无 Accessed None/);
assert.match(run(10,4,1).at(-1).output,/积分 35$/);
assert.match(run(10,5,1).at(-1).output,/任务 B 0\/5/);
assert.equal(run(10,7,0).at(-1).output,run(10,7,1).at(-1).output);
assert.match(run(10,8,2).at(-1).output,/空数据安全结束/);
assert.ok(window.BlueprintCurriculum.search('OnClaimClicked',courses).some(
 result=>result.course.id==='season-challenge-ui' && result.step===4,
));
for (const entry of ['index.html','courses.html','lesson.html']) {
 const html=readFileSync(path.join(root,entry),'utf8');
 assert.ok(html.indexOf('lesson-detail-schema.js')<html.indexOf('lesson-details-01-05.js'),entry);
 assert.ok(html.indexOf('bridge-data.js')<html.indexOf('lesson-details-06-10.js'),entry);
 assert.ok(html.indexOf('lesson-details-06-10.js')<html.indexOf('app.js'),entry);
}
console.log('PASS: 46 compatible steps in 10 courses; '+runCount+' executed scenarios; both batches, lesson search and entry points.');
