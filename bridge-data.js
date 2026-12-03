/* Four-step bridge between the HUD lesson and the UMG project. Existing IDs are kept. */
(() => {
  'use strict';
  const id = 'blueprint-communication';
  const course = {
    id, module:'蓝图通信', level:'进阶起点', minutes:40,
    title:'蓝图通信：Cast To、接口与事件分发器',
    description:'让门和开关响应同一交互，将状态变化广播给 HUD，练习大型 UI 项目会用到的通信方式。',
    badge:'基础交互 → UMG 实战',
    outcome:'同一个交互入口能触发两类对象，HUD 只在状态变化时刷新。',
    premise:'先完成开门与生命值 UI 课。准备一个可交互门、一个开关和一个已创建的 HUD Widget。',
    concept:'已知目标类型时用 Cast To 获取类型特有成员。不同类型共享动作时用接口。状态变化要通知一个或多个监听方时用事件分发器。',
    flow:['检查对象引用','调用统一交互接口','广播已提交的状态','HUD 监听并刷新'],
    tags:['Cast To','Blueprint Interface','Event Dispatcher'],
    nodes:[
      {label:'Cast To BP_Door',type:'类型检查',desc:'Object 接已有引用。成功时使用 As BP Door，Cast Failed 时结束。'},
      {label:'Interact (Message)',type:'接口消息',desc:'Target 接实现 BPI_Interactable 的实例，调用方不依赖具体 Actor 类。'},
      {label:'Bind Event to OnInteractionStateChanged',type:'订阅',desc:'在 HUD 所属生命周期绑定匹配签名的事件，清理时解绑。'},
      {label:'Call OnInteractionStateChanged',type:'广播',desc:'写完新状态后把对象、状态传给监听者。'},
      {label:'UpdateInteractionState',type:'Widget 函数',desc:'用传入的状态更新提示文字。'},
    ],
    steps:[
      {
        title:'拿到对象引用，再用 Cast To 检查类型',
        body:'在交互角色的 Event Graph 中将 E 键射线的 Hit Actor（Actor Object Reference）接入 Cast To BP_Door 的 Object，沿输入事件接通白执行线。从 As BP Door 拖出已有的 OpenDoor 调用。把 Cast Failed 接到 Print String，分别传入门对象、开关和 None，验证只有门执行开门。',
        help:'Cast To 根据已有引用判断类型。As BP Door 只在成功出口使用，失败时先检查引用及实际类型。',
      },
      {
        title:'用 Blueprint Interface 统一门与开关的交互',
        body:'在内容浏览器新建 BPI_Interactable，定义无返回值的 Interact（可加 Instigator Actor 参数），再添加返回 Boolean 的 GetInteractionState。在门和开关蓝图的 Class Settings 中添加该接口，各自实现 Event Interact，更新本地 bActive，并由 GetInteractionState 返回该状态。把角色以前的开门调用改为 Interact (Message)，Target 使用当前目标。用 Is Valid 和 Does Implement Interface 处理空目标与未实现接口的对象。',
        help:'门和开关各自决定怎么响应。同一处消息调用不需要为每种对象各写一个 Cast。',
      },
      {
        title:'绑定事件分发器，让 HUD 接收状态变化',
        body:'在角色蓝图的 My Blueprint → Event Dispatchers 新建 OnInteractionStateChanged，输入 TargetActor（Actor）和 bActive（Boolean）。在角色 Event Graph 中，用 GetInteractionState 比较 Interact (Message) 调用前后的状态。变化时先保存 LastInteractionTarget 和 LastInteractionActive，再执行 Call OnInteractionStateChanged。将 Actor 和新状态接到广播的数据引脚。',
        help:'给广播节点临时接 Print String 计数。无效引用、未实现接口和状态未变时都不应广播。',
      },
      {
        title:'整合交互、状态发布与 Widget 刷新',
        body:'给 WBP_InteractionHUD 传入已初始化的角色引用。在 Widget 的 Event Graph 中，用 Construct 触发 Bind Event to OnInteractionStateChanged，Event 接签名匹配的自定义事件。绑定后读取角色保存的状态完成首刷。Destruct 或换观察对象时，用原引用和原回调执行 Unbind Event。测试门、开关、普通对象，关闭并重开 HUD，确认每次状态变化只刷新一次。',
        help:'用这个职责分工进入赛季 UI 课：先提交唯一状态，再由视图统一刷新。若重建 HUD 后重复更新，检查初始化绑定与解绑。',
      },
    ],
    params:[
      ['Object / As BP Door','Actor 引用 / BP_Door 引用','分别对应类型检查的输入与成功输出。'],
      ['Interact (Message).Target','Actor 对象','指向实现 BPI_Interactable 的实际对象。'],
      ['OnInteractionStateChanged','TargetActor: Actor, bActive: Boolean','广播与接收事件签名保持一致。'],
    ],
    pitfalls:[
      ['类型检查失败','检查对象是否有效以及它实际所属的类。'],
      ['调用接口没有响应','确认实现该接口的是消息 Target，并检查 Event Interact。'],
      ['HUD 首次不显示或每次刷新两遍','先读当前状态，确认来源与生命周期，重建时解除旧绑定。'],
    ],
    check:'同一交互可驱动门和开关，空目标与不支持接口的对象安全退出，重进 HUD 后每次状态变化只刷新一次。',
  };
  const courses = window.BLUEPRINT_COURSES;
  if (courses.some(item => item.id === id)) return;
  const projectIndex = courses.findIndex(item => item.id === 'season-challenge-ui');
  courses.splice(projectIndex < 0 ? courses.length : projectIndex,0,course);

  const node = (id,label,type,detail,x,y) => ({id,label,type,detail,x,y});
  const exec = (from,to,fromPin,toPin='Exec') => ({from,to,kind:'exec',label:fromPin,fromPin,toPin});
  const models = window.BLUEPRINT_GRAPH_MODELS ||= {};
  models[id] = {
    nodes:[
      node('cast','Cast To BP_Door','类型检查','独立练习：从已有对象判断类型，只在成功出口使用 As BP Door。',24,22),
      node('interact','IA_Interact','输入事件','同一个按键触发候选对象的交互消息。',24,167),
      node('interface','Interact (Message)','接口调用','Target 需具备 BPI_Interactable。各对象负责自己的实现。',290,167),
      node('dispatch','Call OnInteractionStateChanged','广播','状态提交后广播 TargetActor 和 bActive，供监听方使用。',560,167),
      node('hud','UpdateInteractionState','Widget 函数','绑定的事件接收广播，用传入信息刷新。',825,167),
    ],
    edges:[
      exec('interact','interface','Started'),
      exec('interface','dispatch','交互成功后'),
      {from:'dispatch',to:'hud',kind:'relation',label:'通知监听者',fromPin:'Call',toPin:'已绑定事件'},
    ],
  };
})();
