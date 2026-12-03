(() => {
  'use strict';

  const library = '/Script/Engine.KismetSystemLibrary';
  const game = '/Script/Engine.GameplayStatics';
  const get = (name, category, options = {}) => ({name, category, ...options});
  const execIn = () => get('execute','exec');
  const execOut = (name = 'then') => get(name,'exec',{output:true});
  const world = () => get('WorldContextObject','object',{object:'/Script/CoreUObject.Object',hidden:true});
  const call = (name, parent, member, x, y, pins, pure = false) =>
    ({name,type:'CallFunction',x,y,pins,parent,member,pure});
  const print = (message, x = 320) => call('K2Node_CallFunction_3',library,'PrintString',x,0,[
    execIn(), execOut(), world(), get('InString','string',{value:message}),
    get('bPrintToScreen','bool',{value:'true'}), get('bPrintToLog','bool',{value:'true'}),
    get('Duration','real',{sub:'float',value:'2.0'}),
  ]);

  function nameExample() {
    const character = call('K2Node_CallFunction_1',game,'GetPlayerCharacter',0,144,[
      world(), get('PlayerIndex','int',{value:'0'}),
      get('ReturnValue','object',{object:'/Script/Engine.Character',output:true}),
    ],true);
    const display = call('K2Node_CallFunction_2',library,'GetDisplayName',260,144,[
      get('Object','object',{object:'/Script/CoreUObject.Object'}), get('ReturnValue','string',{output:true}),
    ],true);
    return {
      label:'Get Player Character、Get Display Name、Print String',
      instructions:'在 Actor 的 Event Graph 空白处粘贴，再把现有 BeginPlay 的白线接到 Print String。',
      nodes:[character,display,print('Blueprint Lab',550)],
      links:[[0,'ReturnValue',1,'Object'],[1,'ReturnValue',2,'InString']],
    };
  }
  function guardExample() {
    return {
      label:'Is Valid、Branch、Print String',
      instructions:'在 Actor 的 Event Graph 粘贴。接入现有交互事件和 Target 对象，再把 True 分支改接你的开门逻辑。',
      nodes:[
        call('K2Node_CallFunction_1',library,'IsValid',0,130,[
          get('Object','object',{object:'/Script/CoreUObject.Object'}),get('ReturnValue','bool',{output:true}),
        ],true),
        {name:'K2Node_IfThenElse_0',type:'IfThenElse',x:265,y:0,pins:[
          execIn(),get('Condition','bool',{value:'false'}),execOut(),execOut('else'),
        ]},
        print('Target is valid',530),
      ],
      links:[[0,'ReturnValue',1,'Condition'],[1,'then',2,'execute']],
    };
  }
  const debugText = new Map([
    ['camera-follow','CameraBoom updated'],['character-jump','Jump input started'],
    ['character-sprint','Movement speed changed'],['health-variables','CurrentHealth updated'],
    ['health-ui','UpdateHP called'],['season-challenge-ui','CommitStage reached'],
  ]);
  function example(id) {
    if (id === 'first-blueprint' || id === 'character-move') return nameExample();
    if (id === 'door-interaction') return guardExample();
    return {
      label:'Print String 调试节点',
      instructions:'在对应蓝图的 Event Graph 或函数图粘贴，把它插入要检查的白色执行线。',
      nodes:[print(debugText.get(id) || 'Hello Blueprint!')], links:[],
    };
  }

  const quote = value => '"' + String(value).replace(/["\\]/g,'\\$&') + '"';
  const guid = value => ('765DF28BB102483A' + value.toString(16).toUpperCase().padStart(16,'0'));

  function serialize({nodes,links}) {
    const id = (i,j) => guid(1024 + i * 32 + j);
    const find = (i,name) => nodes[i].pins.findIndex(pin => pin.name === name);
    return nodes.map((node,i) => {
      const props = [
        'Begin Object Class=/Script/BlueprintGraph.K2Node_' + node.type + ' Name=' + quote(node.name),
        '   NodePosX=' + node.x, '   NodePosY=' + node.y, '   NodeGuid=' + guid(i + 1),
      ];
      if (node.parent) props.push('   FunctionReference=(MemberParent=' + node.parent + ',MemberName=' + quote(node.member) + ')');
      if (node.pure) props.push('   bIsPureFunc=True');
      node.pins.forEach((pin,j) => {
        const fields = ['PinId=' + id(i,j),'PinName=' + quote(pin.name),'PinType.PinCategory=' + quote(pin.category)];
        if (pin.output) fields.push('Direction="EGPD_Output"');
        if (pin.sub) fields.push('PinType.PinSubCategory=' + quote(pin.sub));
        if (pin.object) fields.push('PinType.PinSubCategoryObject=' + quote('/Script/CoreUObject.Class' + "'" + pin.object + "'"));
        if (pin.value !== undefined) fields.push('DefaultValue=' + quote(pin.value));
        if (pin.hidden) fields.push('bHidden=True');
        const mates = links.flatMap(([a,p,b,q]) => i === a && pin.name === p ? [[b,q]] : i === b && pin.name === q ? [[a,p]] : []);
        if (mates.length) fields.push('LinkedTo=(' + mates.map(([index,name]) => nodes[index].name + ' ' + id(index,find(index,name))).join(',') + ',)');
        props.push('   CustomProperties Pin (' + fields.join(',') + ',)');
      });
      return props.join('\r\n') + '\r\nEnd Object';
    }).join('\r\n') + '\r\n';
  }

  window.BlueprintSnippets = {example, serialize};
  const lesson = window.BlueprintLesson?.lesson;
  if (!lesson) return;
  const {esc} = window.BlueprintUI;
  const demo = example(lesson.id);
  const text = serialize(demo);
  document.querySelector('.workspace-panel').insertAdjacentHTML('afterend',
    '<section class="ue-snippet" aria-label="UE5 节点片段"><div><strong>' + esc(demo.label) +
    '</strong><p>' + esc(demo.instructions) + '</p></div><button type="button" data-copy-snippet>复制节点到 UE5</button>' +
    '<p class="snippet-status" role="status" aria-live="polite"></p><label class="snippet-fallback" hidden>' +
    '节点文本<textarea readonly rows="5" spellcheck="false"></textarea></label></section>');
  const root = document.querySelector('.ue-snippet');
  const status = root.querySelector('.snippet-status');
  const fallback = root.querySelector('.snippet-fallback');
  root.querySelector('button').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(text);
      fallback.hidden = true;
      status.textContent = '已复制。在 UE5 蓝图图表按 Ctrl+V，粘贴后点击 Compile 检查。';
    } catch {
      fallback.hidden = false;
      const field = fallback.querySelector('textarea');
      field.value = text;
      field.focus();
      field.select();
      status.textContent = '请复制下方已选中的文本，再粘贴到 UE5 图表。';
    }
  });
})();
