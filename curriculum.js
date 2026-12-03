(() => {
  'use strict';

  // Stage metadata points at the existing curriculum. Course IDs and step arrays stay stable.
  const stages = [
    {id:'execution', title:'基础执行流', courses:['first-blueprint','character-move','camera-follow','character-jump']},
    {id:'control', title:'变量与控制流', courses:['character-sprint','health-variables','health-ui']},
    {id:'communication', title:'蓝图通信', courses:['door-interaction','blueprint-communication','season-challenge-ui'], topics:[
      {title:'Cast To', aliases:'casting 类型转换', status:'ready', course:'blueprint-communication', step:1},
      {title:'Blueprint Interface', aliases:'BPI 接口', status:'ready', course:'blueprint-communication', step:2},
      {title:'Event Dispatcher', aliases:'事件分发器 dispatcher', status:'ready', course:'blueprint-communication', step:3},
      {title:'GameInstance', aliases:'game instance 游戏实例', status:'planned'},
    ]},
  ];

  // Entries use human-facing, one-based step numbers.
  const nodeIndex = [
    ['Cast To','Casting 类型转换','blueprint-communication',1],
    ['Blueprint Interface','BPI_Interactable Interact Message 接口','blueprint-communication',2],
    ['Event Dispatcher','Bind Event Call Unbind Event 事件分发器','blueprint-communication',3],
    ['Event BeginPlay','Begin Play 起始事件','first-blueprint',1],
    ['Print String','打印 字符串 调试','first-blueprint',2],
    ['Get Player Character','获取玩家角色','first-blueprint',3],
    ['Get Display Name','显示名','first-blueprint',3],
    ['IA_Move','Enhanced Input Axis2D 输入','character-move',2],
    ['Add Movement Input','Get Control Rotation Forward Vector Right Vector 移动','character-move',3],
    ['Get Control Rotation','获取控制旋转','character-move',3],
    ['Spring Arm','CameraBoom FollowCamera 摄像机','camera-follow',1],
    ['Target Arm Length','镜头距离','camera-follow',2],
    ['Jump','IA_Jump Started 起跳','character-jump',2],
    ['Stop Jumping','Canceled Completed 停止跳跃','character-jump',3],
    ['Is Falling','落地 空中','character-jump',4],
    ['IA_Sprint','冲刺输入 Enhanced Input','character-sprint',1],
    ['Set Max Walk Speed','IA_Sprint SprintSpeed WalkSpeed','character-sprint',4],
    ['Event AnyDamage','收到伤害','health-variables',2],
    ['Clamp (Float)','Clamp 限制范围 生命值','health-variables',3],
    ['Apply Damage','伤害测试','health-variables',2],
    ['Cast To Character','CastTo 动态转换 Cast To 类型转换','door-interaction',3],
    ['Is Valid','Accessed None NearbyDoor 引用有效 空引用','door-interaction',4],
    ['Branch','分支 条件 布尔 True False','door-interaction',4],
    ['Line Trace By Channel','LineTrace Raycast 射线检测','door-interaction',4],
    ['Timeline','Lerp Rotator 时间轴 平滑开门','door-interaction',5],
    ['Create Widget','Add to Viewport WBP_HUD','health-ui',2],
    ['Set Percent','Progress Bar CurrentHealth MaxHealth 比例','health-ui',3],
    ['UpdateHealth','UpdateHP HUD_Ref HUDRef 更新血条','health-ui',4],
    ['OnClaimClicked','领取 挑战 子向父 通信','season-challenge-ui',4],
    ['Expose on Spawn','生成时暴露 结构体','season-challenge-ui',5],
    ['CommitStage','ApplyStage UMG 分页 奖励','season-challenge-ui',4],
    ['RefreshStageConditions','ListView 多语言','season-challenge-ui',5],
  ];
  const extensions = {
    'first-blueprint': {3:[
      ['从输出常量到输出角色名','用 Get Player Character 获取角色引用，接到 Get Display Name 的 Object，再把 Return Value 连到 Print String 的 In String。白线仍从 BeginPlay 直接连到 Print String。'],
    ]},
    'door-interaction': {
      3:[['类型转换练习 · Cast To Character','从重叠事件的 Other Actor 拉出 Cast To Character。转换成功时才能使用角色特有的属性，Cast Failed 时跳过。Cast To 本身不负责查找门。']],
      4:[
        ['眼前交互练习 · Line Trace By Channel','用摄像机位置作为 Start。End 用摄像机位置加强度适中的前向向量，如前向向量乘 300 cm。按 E 执行射线，Break Hit Result 取 Hit Actor，验证对象有效后再调用交互。检查门的 Visibility 碰撞响应。'],
        ['空引用保护 · Branch','如果使用纯版 Is Valid，将其布尔输出接入 Branch 的 Condition。True 才调用 OpenDoor，False 结束。也可使用带两条白色出口的 Is Valid 节点。'],
      ],
    },
  };
  const normalize = input => input.normalize('NFKC').toLowerCase().replace(/[\s_().-]/g,'');
  function search(query, courses) {
    const value = normalize(query);
    const findCourse = id => courses.find(course => course.id === id);
    const matches = nodeIndex.map(([label, aliases, id, step]) => {
      const course = findCourse(id);
      if (!course?.steps[step-1]) return null;
      const name = normalize(label);
      const rank = !value ? 2 : name.startsWith(value) ? 0 : normalize(label + ' ' + aliases).includes(value) ? 1 : 3;
      return { label, course, step, rank, status:'ready' };
    }).filter(item => item && item.rank < 3);
    if (value) {
      for (const course of courses) {
        const exact = course.steps.findIndex(step => normalize(step.title).includes(value));
        if (exact >= 0 || normalize(course.title).includes(value)) {
          const step = exact < 0 ? 1 : exact + 1;
          matches.push({label:exact < 0 ? course.title : course.steps[exact].title, course, step, rank:2, status:'ready'});
        }
        course.steps.forEach((step,index) => {
          for (const label of step.search || []) {
            const name = normalize(label);
            if (!name.includes(value) || matches.some(match => match.course?.id === course.id &&
              match.step === index + 1 && normalize(match.label) === name)) continue;
            matches.push({label,course,step:index+1,rank:name.startsWith(value)?0:1,status:'ready'});
          }
        });
        for (const label of course.tags || []) {
          const name = normalize(label);
          if (!name.includes(value) || matches.some(match => match.course?.id === course.id &&
            normalize(match.label) === name)) continue;
          const step = course.steps.findIndex(step =>
            normalize(step.title + ' ' + step.body + ' ' + step.search?.join(' ')).includes(name));
          matches.push({label,course,step:step < 0 ? 1 : step+1,rank:2,status:'ready'});
        }
        for (const item of course.nodes) {
          if (!normalize(item.label).includes(value) || matches.some(match => match.course?.id === course.id && normalize(match.label) === normalize(item.label))) continue;
          const i = course.steps.findIndex(step => normalize(step.body + ' ' + step.help).includes(normalize(item.label)));
          if (i >= 0) matches.push({label:item.label, course, step:i + 1, rank:2, status:'ready'});
        }
      }
      for (const stage of stages) for (const topic of stage.topics || []) {
        if (topic.status === 'planned' && normalize(topic.title + ' ' + topic.aliases).includes(value)) {
          matches.push({label:topic.title, rank:1, status:'planned'});
        }
      }
    }
    return matches.sort((a,b) => a.rank - b.rank).slice(0,12);
  }


  const cardTags = {
    'first-blueprint':['Event BeginPlay','Print String','Get Player Character'],
    'character-move':['Add Movement Input','IA_Move','Get Control Rotation'],
    'camera-follow':['Spring Arm','Target Arm Length'],
    'character-jump':['Jump','Stop Jumping','Is Falling'],
    'character-sprint':['IA_Sprint','Set Max Walk Speed'],
    'health-variables':['Clamp','Event AnyDamage','Apply Damage'],
    'door-interaction':['Is Valid','Branch','Timeline'],
    'health-ui':['Widget','Set Percent','UpdateHP'],
    'season-challenge-ui':['CommitStage','ApplyStage','ListView'],
  };
  const tagsFor = course => course.tags || cardTags[course.id] || [];

  window.BlueprintCurriculum = {stages, search, extensions, tagsFor};
})();
