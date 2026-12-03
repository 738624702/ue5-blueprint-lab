/* Convert a lesson step's simulation into frames for the existing graph player. */
(() => {
  'use strict';

  function trace(graph, caseIndex) {
    const frames = [];
    const labels = new Map(graph.nodes.map(node => [node.id, node.label]));
    function emit(node, detail, output, extra = {}) {
      if (!labels.has(node)) throw new Error('Unknown simulation node: ' + node);
      frames.push({node,detail,output,...extra});
    }
    function wireIndex(predicate) {
      const index = graph.edges.findIndex(predicate);
      if (index < 0) throw new Error('Simulation referenced a missing wire');
      return index;
    }
    const actions = {
      show: emit,
      enter(from,to,detail,output,{pin,waitMs} = {}) {
        const index = wireIndex(edge => edge.from === from && edge.to === to &&
          edge.kind !== 'data' && (!pin || pin === edge.fromPin));
        emit(to,detail,output,{pulse:[index],waitMs});
      },
      read(to,pin,supply) {
        const index = wireIndex(edge => edge.kind === 'data' && edge.to === to && edge.toPin === pin);
        const wire = graph.edges[index];
        const title = labels.get(to) + ' · ' + pin;
        emit(wire.from,'读取 ' + title + ' 需要的输入。',undefined,{pulse:[index],reverse:true});
        const value = supply();
        const display = typeof value === 'object' ? JSON.stringify(value) : String(value);
        emit(to,pin + ' 收到 ' + display + '。',undefined,{pulse:[index]});
        return value;
      },
    };
    graph.run(actions,graph.cases[caseIndex].values);
    return frames;
  }

  window.BlueprintStepRuntime = {trace};
})();
