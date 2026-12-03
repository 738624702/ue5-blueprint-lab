/* A small, deterministic teaching simulation. UE supplies the real evaluation order. */
(() => {
  'use strict';

  function pullInputs(model, target, inputs, frames) {
    const byId = new Map(model.nodes.map(item => [item.id, item]));
    const pending = new Set();
    const local = new Map();
    function read(nodeId, pin) {
      const wireIndex = model.edges.findIndex(wire =>
        wire.kind === 'data' && wire.to === nodeId && wire.toPin === pin);
      if (wireIndex < 0) return undefined;
      const source = byId.get(model.edges[wireIndex].from);
      if (!source?.pure) throw new Error('Expected a pure input source for ' + nodeId + '.' + pin);
      if (pending.has(source.id)) throw new Error('Cycle in the pure input chain');
      frames.push({
        node: source.id,
        pulse: [wireIndex],
        reverse: true,
        title: '按需读取 · ' + source.label,
        detail: byId.get(nodeId).label + ' 需要 ' + pin + '，沿绿色连线回溯到数据来源。',
      });
      if (!local.has(source.id)) {
        pending.add(source.id);
        local.set(source.id, source.pure(input => read(source.id, input), inputs));
        pending.delete(source.id);
      }
      const value = local.get(source.id);
      frames.push({
        node: nodeId,
        pulse: [wireIndex],
        title: '传递数据 · ' + pin,
        detail: source.label + ' 提供 ' + (value === null ? 'None' : String(value)) + '。',
      });
      return value;
    }
    return pin => read(target, pin);
  }

  function homeTrace(model) {
    const frames = [
      {node:'begin', title:'BeginPlay 发出信号', detail:'白色执行线把控制权交给 Print String。'},
      {node:'print', pulse:[0], title:'执行抵达 Print String', detail:'执行函数体之前，先准备 In String。'},
    ];
    const input = pullInputs(model, 'print', {character:'BP_ThirdPersonCharacter'}, frames);
    const displayName = input('In String');
    frames.push({node:'print', title:'屏幕输出', detail:'输入就绪，Print String 执行。', output:displayName});
    return frames;
  }

  function doorTrace(model, simulateFailure, guarded) {
    const target = guarded ? 'guard' : 'open';
    const frames = [
      {node:'press', title:'按下 E', detail:'交互事件发出白色执行信号。'},
      {node:target, pulse:[0], title:'执行抵达 ' + (guarded ? 'Is Valid' : 'OpenDoor'),
        detail:guarded ? '先读 Object，再决定走哪个执行分支。' : '尝试调用当前门实例上的 OpenDoor。'},
    ];
    const inputs = {nearbyDoor:simulateFailure ? null : 'BP_Door_01'};
    let door = pullInputs(model, target, inputs, frames)(guarded ? 'Input Object' : 'Target');
    if (guarded && door === null) {
      frames.push({node:'skip', pulse:[3], title:'Is Not Valid · 跳过调用',
        detail:'引用为 None，流程进入无效分支，安全结束。', output:'未开门 · 无报错'});
      return frames;
    }
    if (guarded) {
      frames.push({node:'open', pulse:[1], title:'Is Valid · 继续开门', detail:'已确认引用有效，进入 OpenDoor。'});
      door = pullInputs(model, 'open', inputs, frames)('Target');
    }
    if (door === null) {
      frames.push({node:'open', severity:'error', title:'Accessed None · NearbyDoor',
        detail:'NearbyDoor 没有指向门实例。启用「添加 Is Valid」并重跑，让空引用走无效分支。',
        output:'未开门 · Accessed None'});
    } else {
      frames.push({node:'open', title:'OpenDoor 完成', detail:'目标是 ' + door + '，模拟门轴旋转。', output:'开门成功'});
    }
    return frames;
  }
  window.BlueprintEvaluation = {homeTrace, doorTrace};
})();
