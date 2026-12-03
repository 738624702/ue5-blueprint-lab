/* Interactive explanatory diagrams; these are never presented as UE5 screenshots. */
(() => {
'use strict';
const {esc} = window.BlueprintUI;
const node=(id,label,type,detail,x,y)=>({id,label,type,detail,x,y});
const edge=(from,to,kind,label)=>({from,to,kind,label});
const models={
'first-blueprint':{nodes:[node('event','Event BeginPlay','事件','Actor 开始参与游戏时发出执行信号。资源必须放入关卡。',20,40),node('print','Print String','函数','白执行线接入后，输出 In String：Hello Blueprint!。',330,40),node('result','Hello Blueprint!','运行结果','这里是屏幕输出的概念位置，不是一个 UE5 节点。',640,40)],edges:[edge('event','print','exec','白执行线'),edge('print','result','result','观察结果')]},
'character-move':{nodes:[node('input','IA_Move','输入事件','Triggered 提供持续移动入口；Action Value 是 Vector2D，X=左右、Y=前后。',20,130),node('yaw','Get Control Rotation','纯数据','只保留 Yaw；Pitch 和 Roll 归零后构造水平旋转。',320,20),node('forward','Get Forward / Right Vector','纯数据','同一份水平旋转生成前向和右向两个世界向量。这里合并展示两个纯函数。',620,20),node('move','Add Movement Input × 2','移动调用','前向的 Scale Value 接 Y，右向接 X；两个 Target 都是当前角色。完整连线见逐引脚说明。',620,230)],edges:[edge('yaw','forward','data','水平旋转'),edge('input','move','exec','Triggered'),edge('forward','move','data','前 / 右向量')]},
'camera-follow':{nodes:[node('input','IA_Look','输入事件','鼠标二维偏移分别提供 Yaw 和 Pitch 输入。',20,50),node('rotation','Add Controller Yaw / Pitch','旋转输入','更新控制器旋转，不是直接设置相机世界坐标。',330,50),node('arm','CameraBoom','组件关系','Spring Arm 使用控制器旋转；Target Arm Length 控制目标距离。',640,50),node('camera','FollowCamera','组件关系','相机挂在弹簧臂末端，自己不重复开启 Use Pawn Control Rotation。',640,230)],edges:[edge('input','rotation','exec','Look 输入'),edge('rotation','arm','data','控制器旋转'),edge('arm','camera','relation','父子关系')]},
'character-jump':{nodes:[node('input','IA_Jump','输入事件','Started 发出起跳请求，Completed / Canceled 结束按键保持。',20,130),node('jump','Jump','角色函数','Target=Self。向 Character 请求跳跃，实际运动由 CharacterMovement 处理。',330,20),node('stop','Stop Jumping','角色函数','松开或取消输入时结束保持，不会把悬空角色立即放回地面。',330,230),node('fall','Is Falling / 落地','状态观察','CharacterMovement 提供真实空中状态；网页落地按钮只用于概念模拟。',640,20)],edges:[edge('input','jump','exec','Started'),edge('input','stop','exec','Completed / Canceled'),edge('jump','fall','result','观察运动状态')]},
'character-sprint':{nodes:[node('input','IA_Sprint','输入事件','Started 与 Completed/Canceled 是不同事件出口，不能串成一条执行线。',20,130),node('fast','Set Max Walk Speed','按下分支','Started→SprintSpeed=600。Target 必须是 CharacterMovement 组件。',330,20),node('walk','Set Max Walk Speed','结束分支','Completed / Canceled→WalkSpeed=300。两种结束出口都要连接。',330,230),node('component','CharacterMovement','组件引用','GET 组件节点是纯引用，没有白执行引脚；所有速度 SET 都使用此 Target。',640,130)],edges:[edge('input','fast','exec','Started'),edge('input','walk','exec','Completed / Canceled'),edge('component','fast','data','Target'),edge('component','walk','data','Target')]},
'health-variables':{nodes:[node('event','Event AnyDamage','伤害事件','Apply Damage 传入 Damage；此事件提供写入流程的白执行线。',20,20),node('subtract','CurrentHealth − Damage','纯运算','A 接当前生命，B 接伤害。计算结果还不能直接保存。',330,200),node('clamp','Clamp (Float)','纯运算','Value=减法结果，Min=0，Max=MaxHealth。20−25 应被限制到 0。',640,200),node('set','Set CurrentHealth','变量写入','白线来自 AnyDamage，数值来自 Clamp。血量写完后才能刷新 HUD。',640,20)],edges:[edge('event','subtract','data','Damage'),edge('subtract','clamp','data','减法结果'),edge('clamp','set','data','新血量'),edge('event','set','exec','执行写入')]},
'door-interaction':{nodes:[node('overlap','Box Begin / EndOverlap','范围事件','进入时把门 Self 写入角色 NearbyDoor；离开时先比较是否仍是本门，再清空。',20,20),node('reference','NearbyDoor','对象引用','变量属于角色，值是门实例。网页只模拟一个当前交互对象。',330,20),node('input','IA_Interact (E)','角色输入','输入监听在角色里。Started 后先判断 NearbyDoor 是否有效。',20,230),node('valid','Is Valid → Branch','有效性判断','None 走 False，跳过开门；有效引用才允许调用门。',330,230),node('open','OpenDoor','跨蓝图调用','Target=NearbyDoor。门蓝图中的同名自定义事件负责旋转门轴。',640,230)],edges:[edge('overlap','reference','data','门实例 / None'),edge('reference','valid','data','Object'),edge('input','valid','exec','Started'),edge('valid','open','exec','True')]},
'health-ui':{nodes:[node('create','Create / 保存 HUDRef','初始化','角色创建 WBP_HUD，保存返回值、Add to Viewport，并首次调用 UpdateHP。',20,20),node('health','Set CurrentHealth','角色写入','先完成生命状态写入，再触发 UI 更新，不使用每帧属性绑定。',20,230),node('update','UpdateHP','主动传值','HUDRef 有效时，传入 CurrentHealth 与 MaxHealth。Widget 不反向读取角色。',330,130),node('ratio','Max>0 → Current / Max','纯数据 + 分支','MaxHealth>0 才计算比例并 Clamp 到 0～1；否则直接显示 0。',640,130),node('percent','Set Percent','控件调用','Target=HPBar，In Percent 是 0～1。75/100=0.75，而不是 75。',640,320)],edges:[edge('create','update','exec','首刷'),edge('health','update','exec','变化后刷新'),edge('update','ratio','data','两个 Float'),edge('ratio','percent','data','安全比例')]}
};
Object.assign(models,window.BLUEPRINT_GRAPH_MODELS||{});
const seasonModel = models['season-challenge-ui'];
if (seasonModel) {
  models['season-challenge-ui'] = {
    nodes: [...seasonModel.nodes, node('objectives', 'Get Objectives', '纯数据', '概念图中的条件数组来自当前阶段。每个条目交给 ListView 生成或刷新对应的 Widget。', 24, 230)],
    edges: [...seasonModel.edges, {...edge('objectives', 'conditions', 'data', 'Objectives'), pinType:'array'}],
  };
}

const STARTER_ID = 'blueprint-starter';
models[STARTER_ID] = {
  nodes: [
    node('begin', 'Event BeginPlay', '事件', '关卡运行时，事件发送一次执行信号。', 24, 18),
    node('print', 'Print String', '函数', '收到执行信号后读取 In String，并把文字写到屏幕。', 600, 18),
    { ...node('character', 'Get Player Character', '纯函数', 'Player Index = 0，用于找到本地第一个玩家控制的角色。', 24, 154), pure: (_, inputs) => inputs.character },
    { ...node('name', 'Get Display Name', '纯函数', '读取对象的显示名，并把 String 交给 Print String。', 312, 154), pure: input => input('Object') || 'None' },
  ],
  edges: [
    { ...edge('begin', 'print', 'exec', '执行'), fromPin: 'Then', toPin: 'Exec' },
    { ...edge('character', 'name', 'data', '角色引用'), fromPin: 'Return Value', toPin: 'Object' },
    { ...edge('name', 'print', 'data', '角色名称'), fromPin: 'Return Value', toPin: 'In String' },
  ],
  trace(model) { return window.BlueprintEvaluation.homeTrace(model); },
};

const lessonNodes = {
  'first-blueprint': ['event', 'event', 'print', 'result'],
  'character-move': ['input', 'input', 'yaw', 'move'],
  'camera-follow': ['arm', 'arm', 'rotation', 'camera'],
  'character-jump': ['input', 'jump', 'stop', 'fall'],
  'character-sprint': ['fast', 'component', 'input', 'fast', 'walk'],
  'health-variables': ['set', 'event', 'clamp', 'set'],
  'door-interaction': ['overlap', 'overlap', 'reference', 'input', 'open'],
  'health-ui': ['create', 'create', 'ratio', 'update'],
  'blueprint-communication': ['cast', 'interface', 'dispatch', 'hud'],
  'season-challenge-ui': ['request', 'request', 'reward', 'commit', 'conditions', 'leave', 'commit', 'conditions'],
};
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let currentGraph;

function visualType(item) {
  if (item.label.includes('Is Valid') || /判断|分支流程|纯数据 \+ 分支/.test(item.type)) return 'control';
  if (/纯|对象引用|组件引用/.test(item.type)) return 'pure';
  if (/事件|角色输入/.test(item.type)) return 'event';
  if (/结果|状态观察/.test(item.type)) return 'control';
  return 'call';
}

function pinIcon(kind) {
  const path = kind === 'exec'
    ? '<path d="M2.5 2.5 10 6.5 2.5 10.5Z" fill="none" stroke="currentColor" stroke-width="1.4"/>'
    : kind === 'array'
      ? Array.from({length: 9}, (_, i) => '<rect x="' + (2 + i % 3 * 3) + '" y="' + (2 + Math.floor(i / 3) * 3) + '" width="2" height="2" fill="currentColor"/>').join('')
      : '<circle cx="6.5" cy="6.5" r="3.4" fill="currentColor"/>';
  return '<svg class="pin-icon pin-' + kind + '" viewBox="0 0 13 13" aria-hidden="true">' + path + '</svg>';
}

function describePins(model) {
  const slots = new Map(model.nodes.map(item => [item.id, { in: [], out: [] }]));
  const endpoints = model.edges.map(wire => {
    function assign(id, side, name) {
      const pins = slots.get(id)[side];
      const key = wire.kind + ':' + name;
      const existing = pins.findIndex(pin => pin.key === key);
      if (existing >= 0) return existing;
      const kind = wire.kind === 'data' && (wire.pinType === 'array' || /Array|Objectives|数组/i.test(name)) ? 'array' : wire.kind;
      pins.push({ key, kind, name });
      return pins.length - 1;
    }
    return {
      from: assign(wire.from, 'out', wire.fromPin || wire.label),
      to: assign(wire.to, 'in', wire.toPin || wire.label),
    };
  });
  return { slots, endpoints };
}

function renderGraph(model) {
  const cardWidth = 214;
  const pins = describePins(model);
  const byId = new Map(model.nodes.map(item => [item.id, item]));
  const width = Math.max(...model.nodes.map(item => item.x + cardWidth)) + 24;
  const height = Math.max(...model.nodes.map(item => {
    const ports = pins.slots.get(item.id);
    return item.y + Math.max(99, 64 + 22 * Math.max(ports.in.length, ports.out.length));
  })) + 18;
  const wires = model.edges.map((wire, index) => {
    const a = byId.get(wire.from);
    const b = byId.get(wire.to);
    const sx = a.x + cardWidth;
    const sy = a.y + 68 + 22 * pins.endpoints[index].from;
    const tx = b.x;
    const ty = b.y + 68 + 22 * pins.endpoints[index].to;
    const distance = Math.max(38, Math.min(150, Math.abs(tx - sx) * .44));
    const d = tx > sx
      ? 'M' + sx + ',' + sy + ' C' + (sx + distance) + ',' + sy + ' ' + (tx - distance) + ',' + ty + ' ' + tx + ',' + ty
      : 'M' + sx + ',' + sy + ' C' + (sx + 44) + ',' + sy + ' ' + (sx + 44) + ',' + ((sy + ty) / 2) + ' ' + (sx + 18) + ',' + ((sy + ty) / 2) + ' L' + (tx - 18) + ',' + ((sy + ty) / 2) + ' C' + (tx - 44) + ',' + ((sy + ty) / 2) + ' ' + (tx - 44) + ',' + ty + ' ' + tx + ',' + ty;
    return '<g class="wire-group wire-' + wire.kind + '" data-wire="' + index + '" data-from="' + wire.from + '" data-to="' + wire.to + '"><path d="' + d + '"/><path class="wire-pulse" pathLength="1" d="' + d + '"/></g>';
  }).join('');
  function pinColumn(items, side) {
    return '<span class="node-pins node-pins-' + side + '">' + items.map(pin =>
      '<span class="node-pin"><span>' + esc(pin.name) + '</span>' + pinIcon(pin.kind) + '</span>'
    ).join('') + '</span>';
  }
  const cards = model.nodes.map((item, index) => {
    const ports = pins.slots.get(item.id);
    return '<button type="button" class="graph-node tone-' + visualType(item) + '" data-node="' + index +
      '" data-node-id="' + item.id + '" style="--node-x:' + item.x + 'px;--node-y:' + item.y +
      'px" aria-pressed="false"><span class="node-heading"><span class="node-type">' + esc(item.type) +
      '</span><strong>' + esc(item.label) + '</strong></span><span class="node-pin-rows">' +
      pinColumn(ports.in, 'in') + pinColumn(ports.out, 'out') + '</span></button>';
  }).join('');
  return '<div class="node-stage" style="--graph-width:' + width + 'px;--graph-height:' + height +
    'px"><svg class="graph-wires" viewBox="0 0 ' + width + ' ' + height +
    '" aria-hidden="true">' + wires + '</svg>' + cards + '</div>';
}

function mountGraph(root, model) {
  const simulation = typeof model.trace === 'function';
  const frames = simulation ? model.trace(model) : [];
  let cursor = -1;
  let selected = -1;
  let timer = null;
  let playing = false;
  const listeners = new AbortController();
  const continuous = simulation ? '运行' : '顺序讲解';
  const single = simulation ? '单步执行' : '下一节点';
  root.setAttribute('data-ui', 'blueprint-graph');
  root.innerHTML = '<div class="graph-toolbar"><div class="graph-legend">' +
    '<span class="legend-exec">' + pinIcon('exec') + '执行线</span>' +
    '<span class="legend-data">' + pinIcon('data') + '数据线</span></div>' +
    '<div class="graph-actions"><button type="button" data-graph-play aria-pressed="false">' + continuous +
    '</button><button type="button" data-graph-next>' + single +
    '</button><button type="button" data-graph-reset>重置</button></div></div>' +
    '<p class="graph-orientation">建议横屏查看。竖屏可左右滑动，跟随当前节点。</p>' +
    '<div class="graph-scroll" tabindex="0" role="region" aria-label="蓝图节点画布，可横向滚动">' +
    renderGraph(model) + '</div><div class="node-inspector" role="status" aria-live="polite" aria-atomic="true">' +
    '<div><strong data-node-title>等待操作</strong><p data-node-detail></p></div>' +
    (simulation ? '<div class="graph-output"><span>模拟输出</span><output data-graph-output>—</output></div>' : '') +
    '</div>';
  const scroll = root.querySelector('.graph-scroll');
  const title = root.querySelector('[data-node-title]');
  const detail = root.querySelector('[data-node-detail]');
  const play = root.querySelector('[data-graph-play]');
  const output = root.querySelector('[data-graph-output]');
  const nodes = [...root.querySelectorAll('[data-node]')];
  const wires = [...root.querySelectorAll('[data-wire]')];
  function listen(element, event, callback) {
    element.addEventListener(event, callback, {signal: listeners.signal});
  }
  function center(button, smooth = true) {
    if (!button || !scroll.clientWidth || scroll.scrollWidth <= scroll.clientWidth) return;
    const rect = button.getBoundingClientRect();
    const viewport = scroll.getBoundingClientRect();
    const target = scroll.scrollLeft + rect.left - viewport.left + (rect.width - viewport.width) / 2;
    scroll.scrollTo({left: Math.max(0, target), behavior: smooth && !reducedMotion.matches ? 'smooth' : 'instant'});
  }
  function clearTimer() {
    clearTimeout(timer);
    timer = null;
    playing = false;
    play.textContent = continuous;
    play.setAttribute('aria-pressed', 'false');
  }
  function select(index, frame = {}, focusCanvas = true) {
    selected = index;
    const item = model.nodes[index];
    root.classList.toggle('graph-error', frame.severity === 'error');
    nodes.forEach((button, i) => {
      button.classList.toggle('node-selected', i === index);
      button.setAttribute('aria-pressed', String(i === index));
    });
    wires.forEach((wire, i) => {
      wire.classList.toggle('wire-active', frame.pulse ? frame.pulse.includes(i) :
        Boolean(item && (wire.dataset.from === item.id || wire.dataset.to === item.id)));
      wire.classList.remove('is-pulsing', 'is-reverse');
    });
    if (frame.pulse && !reducedMotion.matches) {
      // Restart CSS animation on a wire used in consecutive frames.
      scroll.getBoundingClientRect();
      frame.pulse.forEach(i => {
        wires[i]?.classList.add('is-pulsing');
        wires[i]?.classList.toggle('is-reverse', Boolean(frame.reverse));
      });
    }
    title.textContent = frame.title || item?.label || (simulation ? '等待运行' : '点击一个节点');
    detail.textContent = frame.detail || item?.detail || (simulation
      ? '点击运行或单步，观察白色执行线和绿色输入值。'
      : '点击节点查看职责。白线表示执行，绿线传递数据，灰线说明关系或结果。');
    if (output && frame.output !== undefined) output.textContent = frame.output;
    if (focusCanvas) center(nodes[index]);
  }
  function reset() {
    clearTimer();
    cursor = -1;
    if (output) output.textContent = '—';
    select(-1, {}, false);
    scroll.scrollTo({left:0, behavior:'instant'});
  }
  function advance() {
    if (!simulation) {
      select((selected + 1) % nodes.length);
      return;
    }
    if (cursor >= frames.length - 1) reset();
    const frame = frames[++cursor];
    select(model.nodes.findIndex(item => item.id === frame.node), frame);
  }
  function tick() {
    if (!playing) return;
    advance();
    if (simulation ? cursor === frames.length - 1 : selected === nodes.length - 1) { clearTimer(); return; }
    const beat = reducedMotion.matches ? 380 : 980;
    timer = setTimeout(tick, Math.max(beat, simulation ? frames[cursor + 1]?.waitMs || 0 : 0));
  }
  listen(play, 'click', () => {
    if (playing) { clearTimer(); return; }
    if (simulation ? cursor >= frames.length - 1 : selected >= nodes.length - 1) reset();
    playing = true;
    play.textContent = '暂停';
    play.setAttribute('aria-pressed', 'true');
    tick();
  });
  listen(root.querySelector('[data-graph-next]'), 'click', () => { clearTimer(); advance(); });
  listen(root.querySelector('[data-graph-reset]'), 'click', reset);
  nodes.forEach((button, i) => listen(button, 'click', () => { clearTimer(); select(i); }));
  reset();
  return {
    stop: clearTimer,
    centerSelected() { center(nodes[selected], false); },
    destroy() { clearTimer(); listeners.abort(); },
    highlight(nodeId, message) {
      const index = model.nodes.findIndex(item => item.id === nodeId);
      if (index < 0) return;
      clearTimer();
      select(index, message ? {detail: message} : {});
    },
  };
}
if (document.body.dataset.page === 'home') {
  const select = document.querySelector('#preview-course');
  select.innerHTML = '<option value="' + STARTER_ID + '">首屏实验 · 打印角色名称</option>' +
    window.BLUEPRINT_COURSES.map(course => '<option value="' + esc(course.id) + '">' + esc(course.title) + '</option>').join('');
  const open = () => {
    const root = document.querySelector('#home-graph');
    const step = window.BLUEPRINT_COURSES.find(course => course.id === select.value)?.steps[0];
    currentGraph?.destroy();
    currentGraph = undefined;
    if (step?.graph) mountStepGraph(root,step);
    else currentGraph = mountGraph(root,models[select.value]);
  };
  select.addEventListener('change', open);
  open();
}

let debugGraph;
function doorModel(hasGuard, simulateFailure) {
  const reference = {
    ...node('nearby', 'Get NearbyDoor', '纯函数', '返回角色保存的门引用，离开交互范围时为 None。', 24, 163),
    pure: (_, inputs) => inputs.nearbyDoor,
  };
  const press = node('press', 'IA_Interact (E)', '输入事件', 'Started 向后传递白色执行信号。', 24, 18);
  const open = node('open', 'OpenDoor', '函数调用', '只在 Target 指向有效的门实例时执行。', hasGuard ? 625 : 330, 18);
  const guard = node('guard', 'Is Valid', '有效性判断', 'Is Valid 走开门分支，Is Not Valid 走安全退出分支。', 325, 68);
  const skip = node('skip', '安全跳过', '结果 · 无效分支', '此处记录跳过调用的结果。', 625, 168);
  const exec = (from, to, fromPin, toPin = 'Exec') => ({from, to, kind:'exec', label:fromPin, fromPin, toPin});
  const input = (to, toPin) => ({from:'nearby', to, kind:'data', label:'对象引用', fromPin:'NearbyDoor', toPin});
  const nodes = hasGuard ? [press, guard, open, skip, reference] : [press, open, reference];
  const edges = hasGuard
    ? [exec('press','guard','Started'), exec('guard','open','Is Valid'), input('guard','Input Object'),
      exec('guard','skip','Is Not Valid'), input('open','Target')]
    : [exec('press','open','Started'), input('open','Target')];
  return {nodes, edges, trace: model => window.BlueprintEvaluation.doorTrace(model, simulateFailure, hasGuard)};
}
function addDoorDebug() {
  document.getElementById('lesson-graph').insertAdjacentHTML('afterend',
    '<details class="graph-debug"><summary>排错实验 · 开门时的 Accessed None</summary>' +
    '<p>切换为常见错误，运行一次，再添加 Is Valid 对比两个执行分支。</p>' +
    '<div class="graph-debug-controls"><label>运行模式 <select data-door-mode>' +
    '<option value="normal">正常模式 · 已靠近门</option><option value="error">常见错误 · 门引用为空</option>' +
    '</select></label><label><input type="checkbox" data-door-guard> 添加 Is Valid</label></div>' +
    '<div id="door-debug-graph"></div></details>');
  const root = document.querySelector('.graph-debug');
  const mode = root.querySelector('[data-door-mode]');
  const guard = root.querySelector('[data-door-guard]');
  const mount = () => {
    debugGraph?.destroy();
    debugGraph = mountGraph(root.querySelector('#door-debug-graph'), doorModel(guard.checked, mode.value === 'error'));
  };
  root.addEventListener('toggle', () => {
    if (root.open && !debugGraph) mount();
    else if (!root.open) debugGraph?.stop();
  });
  mode.addEventListener('change', mount);
  guard.addEventListener('change', mount);
}

function mountStepGraph(root, step) {
  const {graph} = step;
  root.innerHTML = '<div class="step-simulation-controls"><label for="step-scenario">实验情景</label>' +
    '<select id="step-scenario">' + graph.cases.map((example,index) =>
      '<option value="' + index + '">' + esc(example.label) + '</option>').join('') + '</select></div>' +
    '<p class="step-simulation-note">网页概念实验。单步可跳过等待；运行时会演示延迟。请到 UE5 验收结果。</p>' +
    '<div data-step-canvas></div>';
  const picker = root.querySelector('select');
  function loadCase() {
    currentGraph?.destroy();
    const index = Number(picker.value);
    currentGraph = mountGraph(root.querySelector('[data-step-canvas]'), {
      ...graph, trace: model => window.BlueprintStepRuntime.trace(model,index),
    });
  }
  loadCase();
  picker.addEventListener('change',loadCase);
}

function showStepPins(panel, step) {
  const names = new Map(step.graph.nodes.map(item => [item.id,item.label]));
  const links = step.graph.edges.map(wire =>
    '<div class="pin-row"><span class="pin-kind">' +
    ({exec:'执行',data:'数据',relation:'关系'})[wire.kind] +
    '</span><div><strong>' + esc(names.get(wire.from) + ' · ' + wire.fromPin) +
    '</strong><span class="pin-arrow">→</span><strong>' +
    esc(names.get(wire.to) + ' · ' + wire.toPin) + '</strong></div></div>').join('');
  panel.innerHTML = '<div class="material-content"><h2>本步节点与引脚</h2><p>英文搜索词 · ' +
    step.search.map(esc).join('、') + '</p><p>' + esc(step.principle) + '</p>' +
    (links ? '<div class="pin-list">' + links + '</div>' : '<p>本步只有事件节点。下一步连接它的白色执行出口。</p>') +
    '</div>';
}

if(window.BlueprintLesson){
const {lesson,material,showStep}=window.BlueprintLesson;
const graphRoot = document.querySelector('#lesson-graph');
let detailedCanvas = false;
if (lesson.id === 'door-interaction') addDoorDebug();
function highlightLessonStep(index) {
  const step = lesson.steps[index];
  if (step.graph) {
    currentGraph?.destroy();
    currentGraph = undefined;
    mountStepGraph(graphRoot,step);
    detailedCanvas = true;
    const panel = document.querySelector('#panel-pins');
    if (lesson.id === 'season-challenge-ui') {
      // Keep the project reference below the step-specific wiring.
      if (!panel.querySelector('[data-step-pin-panel]')) {
        panel.innerHTML = '<div data-step-pin-panel></div>';
      }
      showStepPins(panel.querySelector('[data-step-pin-panel]'),step);
    } else {
      showStepPins(panel,step);
    }
    return;
  }
  if (!currentGraph || detailedCanvas) {
    currentGraph?.destroy();
    currentGraph = mountGraph(graphRoot,models[lesson.id]);
    detailedCanvas = false;
  }
  currentGraph.highlight(lessonNodes[lesson.id]?.[index]);
}
window.addEventListener('blueprint:step', event => highlightLessonStep(event.detail.index));
window.addEventListener('blueprint:lab',e=>currentGraph.highlight(e.detail.node,e.detail.message));
const tabs=[...document.querySelectorAll('[data-tab]')];
function activate(tab,focus=false){currentGraph.stop();debugGraph?.stop();tabs.forEach(b=>{const on=b===tab;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;document.getElementById('panel-'+b.dataset.tab).hidden=!on});if(tab.dataset.tab==='graph')currentGraph.centerSelected();if(focus)tab.focus()}
tabs.forEach((b,i)=>{b.addEventListener('click',()=>activate(b));b.addEventListener('keydown',e=>{let next;if(e.key==='ArrowRight')next=(i+1)%tabs.length;if(e.key==='ArrowLeft')next=(i+tabs.length-1)%tabs.length;if(e.key==='Home')next=0;if(e.key==='End')next=tabs.length-1;if(next!==undefined){e.preventDefault();activate(tabs[next],true)}})});
const pins=document.querySelector('#panel-pins'),media=document.querySelector('#panel-media'),paper=document.querySelector('#panel-paper');
const materialJump=material?`<p class="material-focus">本课素材焦点：第 ${material.stepNumber} 步「${esc(lesson.steps[material.stepIndex]?.title || material.originalStepTitle)}」 <button type="button" data-material-jump>打开该步骤 →</button></p>`:'';
if(material){
pins.innerHTML=`<div class="material-content"><h2>逐引脚连接规格</h2><p>${esc(material.websiteCopy.lead)}</p>${materialJump}<p class="material-notice">规格已整理；尚未在 UE5 编辑器中搭建和验证。Exec In/Out 表示白执行引脚。</p><label class="graph-picker">选择蓝图区域<select id="pin-graph-select">${material.graphs.map((g,i)=>`<option value="${i}">${esc(g.title)}</option>`).join('')}</select></label><div id="pin-graph-content"></div><details><summary>变量与参数</summary>${material.parameters.map(p=>`<div class="parameter-entry"><strong>${esc(p.name)}</strong><span>${esc(p.type)}</span><p>${esc(p.value)} · ${esc(p.purpose)}</p></div>`).join('')}</details><details><summary>在 UE5 中如何验收</summary><ul>${material.acceptance.map(a=>`<li>${esc(a)}</li>`).join('')}</ul></details></div>`;
function drawPins(){const g=material.graphs[Number(document.querySelector('#pin-graph-select').value)];document.querySelector('#pin-graph-content').innerHTML=`<p class="graph-location">${esc(g.blueprint)}</p><ol class="node-order">${g.nodeOrder.map(n=>`<li>${esc(n)}</li>`).join('')}</ol><div class="pin-list">${g.connections.map(c=>`<div class="pin-row"><span class="pin-kind">${({exec:'执行',data:'数据',literal:'默认值'})[c.kind]}</span><div><strong>${esc(c.from)}</strong><span class="pin-arrow">→</span><strong>${esc(c.to)}</strong>${c.note?`<p>${esc(c.note)}</p>`:''}</div></div>`).join('')}</div>`}document.querySelector('#pin-graph-select').addEventListener('change',drawPins);drawPins();
media.innerHTML=`<div class="material-content"><h2>真实截图待制作</h2><p>当前已有文字说明和网页概念模拟。下列是拍摄规格，尚未提供 UE5 实拍图片。</p>${materialJump}<details open><summary>当前已有内容</summary><p>${esc(material.currentSummary)}</p><p>${esc(material.simulationSummary)}</p></details><div class="capture-list">${material.screenshots.map(s=>`<details class="capture-task"><summary><span>${esc(s.title)}</span><span class="pending-label">待制作</span></summary><p><strong>取景：</strong>${esc(s.frame)}</p><ul>${s.annotations.map(a=>`<li>${esc(a)}</li>`).join('')}</ul><p><strong>计划文件名：</strong><code>${esc(s.plannedFiles.annotated)}</code></p><p>尚无图片地址；此处不使用模拟截图替代。</p></details>`).join('')}</div></div>`;
paper.innerHTML=`<div class="material-content"><h2>从本课走向 Paper2D</h2><p class="material-notice">后续课程规划，尚未实现横版工程或生肖 Demo。</p><h3>可以复用</h3><p>${esc(material.paper2dBridge.reusable)}</p><h3>需要调整</h3><p>${esc(material.paper2dBridge.changes)}</p><h3>十二生肖 Demo 衔接</h3><p>${esc(material.paper2dBridge.zodiacDemo)}</p><h3>后续学习路线</h3><ol>${window.BLUEPRINT_MATERIALS.paper2dRoadmap.route.map(r=>`<li>${esc(r)}</li>`).join('')}</ol></div>`;
}else{
pins.innerHTML=`<div class="material-content"><h2>本课节点操作</h2><p>本课暂未列入首批五份详细素材规格。以下为当前课程说明，仍需在编辑器中搭建。</p>${lesson.nodes.map(n=>`<div class="parameter-entry"><strong>${esc(n.label)}</strong><p>${esc(n.desc)}</p></div>`).join('')}</div>`;
media.innerHTML='<div class="material-content"><h2>本课截图尚未制作</h2><p>当前提供概念图、文字步骤和浏览器实验。真实编辑器截图将在后续制作后补充。</p></div>';
paper.innerHTML=`<div class="material-content"><h2>Paper2D 后续方向</h2><p class="material-notice">当前为规划，尚无横版工程。</p><p>${lesson.id==='character-jump'?'PaperCharacter 可以沿用 Jump / Stop Jumping；保持 Z 轴跳跃、锁定 Y 轴，再用 Is Falling 切换空中 Flipbook。':lesson.id==='camera-follow'?'横版镜头通常固定侧视方向，配合 XZ 平面移动；本课自由旋转镜头需要另作改造，不能直接照搬。':'先在 UE5 中理解事件与执行线，再将同样的事件驱动思路用于 PaperCharacter 与 Flipbook。'}</p></div>`;
}
if (lesson.steps.some(step => step.graph)) {
  media.innerHTML = '<div class="material-content"><h2>编辑器验收</h2><p>' + esc(lesson.check) + '</p><p>目前提供网页概念实验和文字步骤。UE5 编辑器实拍待补充。</p></div>';
}
highlightLessonStep(window.BlueprintLesson.getStepIndex());
document.addEventListener('click',e=>{if(e.target.closest('[data-material-jump]'))showStep(material.stepIndex,true)});
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){currentGraph?.stop();debugGraph?.stop()}});
})();
