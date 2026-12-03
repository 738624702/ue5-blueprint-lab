/* Lessons 6–10. Each step attaches to the original ID and index. */
(() => {
  'use strict';
  const {node:n,exec,data,relation,scenario,quiz,step,attach} = window.BlueprintLessonDetails;

  const begin = n('begin','Event BeginPlay','事件','Actor 开始参与游戏时派发。',0);
  const readMax = n('max','Get MaxHealth','纯数据','Float，生命上限默认为 100。',0,2);
  const readHealth = n('hp','Get CurrentHealth','纯数据','读取角色本次扣血前的当前生命值。',0,1);
  const hurt = n('hurt','Event AnyDamage','事件','有权威的伤害回调；Damage 是 Float。',0);
  const setHealth = (column,row=0) => n('write','Set CurrentHealth','变量写入','保存新生命值。白线从 Then 继续。',column,row);
  const clampHealth = (health,max) => Math.max(0,Math.min(health,Math.max(0,max)));
  const health = {
    id:'health-variables',
    outcome:'角色能接收伤害，生命值限制在 0 到上限。第一次归零时禁用输入并打印死亡反馈。',
    flow:['BeginPlay 初始化','Event AnyDamage','Subtract → Clamp (Float)','归零时只处理一次'],
    params:[
      ['MaxHealth / CurrentHealth','100.0 / 100.0','Float；BeginPlay 用上限初始化当前生命'],
      ['Base Damage','25.0','本机调试键的 Apply Damage 数值'],
      ['bIsDead','false','识别第一次归零，避免重复禁用输入与打印'],
    ],
    pitfalls:[
      ['伤害不触发','确认 Damaged Actor 指向角色，Can Be Damaged 开启，伤害值为正。多人游戏应由权威端处理。'],
      ['血量变成负数或超过上限','所有扣血和回血入口先限制范围，再写变量。先保证 MaxHealth ≥ 0。'],
      ['死亡反馈反复执行','在首次死亡分支先设置 bIsDead，再禁用输入和通知外观。'],
    ],
    check:'初始 100 HP，按一次调试键得到 75；以 20 HP 承受 25 伤害应得到 0，连续伤害只打印一次死亡。',
    microChallenge:quiz('为什么用 Apply Damage 和 Event AnyDamage 传递伤害？',
      ['攻击方不必知道对象内部如何保存生命值','攻击方可以绕过目标的归零规则','只允许对玩家伤害'],
      0,'攻击方提交统一的伤害请求。玩家、怪物和可破坏物体可以各自决定扣血、忽略或播放反馈。'),
    steps:[
      step('创建两份生命变量，并在 BeginPlay 初始化',
        '在 Character → My Blueprint 新建 MaxHealth 和 CurrentHealth，类型 Float，默认值均为 100.0。Compile 后在 Event Graph 从 BeginPlay 接 Set CurrentHealth；将 Get MaxHealth 接到数值输入。已有 BeginPlay 时保留原路径，可用 Sequence 合并。',
        '白色执行线使 Set 真正写入。Get MaxHealth 的彩色 Float 数据给出初始值，单独放置 Get 节点不会更改状态。',
        '不要将 Get CurrentHealth 接回自身。若支持重生或换关卡保留生命，明确在哪些初始化事件重置。',
        ['Event BeginPlay','Get MaxHealth','Set CurrentHealth','Sequence'],
        [begin,readMax,setHealth(2)], [exec('begin','Then','write'),data('max','MaxHealth','write','CurrentHealth')],
        [scenario('默认角色',{max:100}),scenario('实例上限改为 150',{max:150})],
        ({show,enter,read},{max}) => {
          show('begin','开始初始化角色。');
          const hp=read('write','CurrentHealth',()=>max);
          enter('begin','write','保存上限作为初始生命。','CurrentHealth = '+hp);
        }),
      step('让 Apply Damage 触发 Event AnyDamage',
        '在独立或单机 PIE 的 Character Event Graph，临时用调试键 H.Pressed 连 Apply Damage，Damaged Actor 接 Self，Base Damage=25。右键添加 Event AnyDamage；先接 Print String，把 Damage 转为字符串观察。',
        '白线让攻击端执行 Apply Damage，目标 Actor 收到自己的一条事件白线。Damage 大小是事件的彩色数据。图中虚线表示跨事件的引擎派发关系。',
        '多人时 Event AnyDamage 在权威端运行；只在远程客户端按调试键可能收不到回调。检查 Can Be Damaged 与传入的目标。',
        ['H（Keyboard Event）','Apply Damage','Event AnyDamage','To String (Float)','Print String'],
        [n('key','H','输入事件','调试用键盘 H，仅本节暂用。',0,1),
          n('damage','Apply Damage','函数','Damaged Actor = Self，Base Damage = 25。',1,1),{...hurt,x:576},
          n('text','To String (Float)','纯数据','将 Damage 转成调试文字。',3,1),n('log','Print String','函数','输出收到的 Damage。',4)],
        [exec('key','Pressed','damage'),relation('damage','Damaged Actor','hurt','引擎派发'),
          exec('hurt','Out','log'),data('hurt','Damage','text','In Double'),data('text','Return Value','log','In String')],
        [scenario('权威端调试',{authorized:true,baseDamage:25}),scenario('远端客户端直接调用',{authorized:false,baseDamage:25})],
        ({show,enter,read},{authorized,baseDamage}) => {
          show('key','按下 H。');
          enter('key','damage','尝试提交 '+baseDamage+' 点伤害。');
          if(!authorized){show('damage','本例没有在权威端调用。','未派发 Event AnyDamage');return;}
          enter('damage','hurt','引擎向目标派发伤害。');
          const value=read('log','In String',()=>String(read('text','In Double',()=>baseDamage)));
          enter('hurt','log','调试显示事件实际接收值。','Damage = '+value);
        }),
      step('扣血，钳制范围，然后写入变量',
        '从 Event AnyDamage 拖白线接 Set CurrentHealth。放置 Subtract，使用浮点输入：A 接 CurrentHealth，B 接 Damage。结果接 Clamp (Float).Value，Min=0、Max 接 MaxHealth。Clamp 的返回值连 Set CurrentHealth。',
        '白线只在受伤时写一次。减法、Clamp 与 Get 都是彩色数据求值，进入 Set 时才需要取得新生命值。',
        '必须在写变量之前 Clamp。120 点治疗的结果同样应限制到 MaxHealth；治疗用独立事件，不用负伤害代替。',
        ['Event AnyDamage','Subtract（Float）','Clamp (Float)','Set CurrentHealth'],
        [hurt,readHealth,readMax,n('subtract','Subtract','纯数据','A、B 为 Float 或 Double；计算 CurrentHealth − Damage。',1,1),
          n('clamp','Clamp (Float)','纯数据','Min=0，Max=MaxHealth。',2,1),setHealth(3)],
        [exec('hurt','Out','write'),data('hurt','Damage','subtract','B'),data('hp','CurrentHealth','subtract','A'),
          data('subtract','Return Value','clamp','Value'),data('max','MaxHealth','clamp','Max'),data('clamp','Return Value','write','CurrentHealth')],
        [scenario('100 HP 受 25 伤害',{hp:100,damage:25,max:100}),scenario('20 HP 受 25 伤害',{hp:20,damage:25,max:100})],
        ({show,enter,read},{hp,damage,max}) => {
          show('hurt','进入伤害回调。');
          const result=read('write','CurrentHealth',()=>{
            const raw=read('clamp','Value',()=>read('subtract','A',()=>hp)-read('subtract','B',()=>damage));
            const upper=read('clamp','Max',()=>max);
            return clampHealth(raw,upper);
          });
          enter('hurt','write','只写入合法的生命值。','CurrentHealth = '+result);
        }),
      step('判定第一次死亡并测试禁用输入',
        '从 Set CurrentHealth 的 Then 接 Branch。用 Less Equal 比较 CurrentHealth ≤ 0，与 NOT bIsDead 用 AND 合并接 Condition。True 先 Set bIsDead=true，再调用 Disable Input(Target=Self, Player Controller=该角色本机控制器)，最后 Print String("角色死亡")。单机按 H 测正常和致死伤害。',
        '先写生命值，再从彩色布尔数据选择 True/False。bIsDead 提供一次性门闩；后续伤害走 False，避免重复副作用。',
        'Disable Input 只针对传入的 Actor 与控制器；如果项目把移动绑定在 PlayerController，需在那里也按死亡状态拦截。保留 UI 所需输入。',
        ['Less Equal（Float）','AND Boolean','Branch','Disable Input','Print String'],
        [setHealth(0),n('zero','Less Equal','纯数据','比较 CurrentHealth ≤ 0。',1,1),
          n('alive','NOT Boolean','纯数据','对 bIsDead 取反。',1,2),
          n('condition','AND Boolean','纯数据','血量归零且还没处理死亡。',2,1),
          n('branch','Branch','分支流程','Condition 是首次死亡条件。False 结束。',2),
          n('dead','Set bIsDead','变量写入','设为 true，挡住重复死亡回调。',3),
          n('disable','Disable Input','函数','Target=Self，Player Controller 为本机控制器。',4),
          n('log','Print String','函数','文字为角色死亡。',5)],
        [exec('write','Then','branch'),data('write','CurrentHealth','zero','A'),
          data('zero','Return Value','condition','A'),data('alive','Return Value','condition','B'),
          data('condition','Return Value','branch','Condition'),exec('branch','True','dead'),
          exec('dead','Then','disable'),exec('disable','Then','log')],
        [scenario('生命剩 20',{hp:20,alreadyDead:false}),scenario('刚扣至 0',{hp:0,alreadyDead:false}),scenario('已经死亡又受伤',{hp:0,alreadyDead:true})],
        ({show,enter,read},{hp,alreadyDead}) => {
          show('write','本次合法生命值已经写入。','CurrentHealth = '+hp);
          const firstDeath=read('branch','Condition',()=>{
            const depleted=read('condition','A',()=>read('zero','A',()=>hp)<=0);
            const previouslyAlive=read('condition','B',()=>!alreadyDead);
            return depleted&&previouslyAlive;
          });
          enter('write','branch','依据写入后的生命值判断。');
          if(!firstDeath){show('branch','False，结束这条执行路径。',alreadyDead?'已处理过死亡':'未死亡');return;}
          enter('branch','dead','第一次归零，记录死亡状态。');
          enter('dead','disable','关闭当前角色的调试输入。');
          enter('disable','log','输出一次死亡反馈。','角色死亡');
        }),
    ],
  };

  const doorPivot = n('pivot','DoorPivot (Scene)','组件','本地旋转枢轴放在门框边缘。',0);
  const eKey = n('key','E','输入事件','BP_Door Actor 的 E.Pressed。',0);
  const flip = n('flip','Flip Flop','分支流程','每次进入轮流走 A、B；实例各自保存状态。',1);
  const doorTimeline = n('time','DoorTimeline','函数','Alpha 浮点轨道从 0 到 1。Play 向前，Reverse 从当前位置倒放。',2);
  const door = {
    id:'door-interaction',
    outcome:'只在玩家进入指定门的触发区时响应 E。门扇围绕边缘枢轴平滑旋转 0–90°。',
    flow:['组件枢轴','过滤重叠并启停输入','E → Flip Flop','Timeline.Update → Set Relative Rotation','双门验收'],
    params:[
      ['DoorPivot / DoorMesh','Scene 父组件 / Static Mesh 子组件','枢轴在门框边缘，门网格只做局部偏移'],
      ['DoorTimeline.Alpha','0→1，示例 0.5 s','开合程度'],
      ['Yaw','0°→90°','围绕门轴的相对 Z 旋转'],
      ['Get Player Character / Get Player Controller','Player Index 0','单机玩家过滤与输入来源'],
    ],
    pitfalls:[
      ['门在中心自转','DoorMesh 必须挂在边缘 DoorPivot 下，Set Relative Rotation.Target 选 DoorPivot。'],
      ['NPC 或附加碰撞也启用开门','先做 Other Actor 与本机玩家比较，启用互相兼容的 Overlap 响应。多人改用匹配的玩家控制器。'],
      ['两扇门触发区同时覆盖玩家','两扇都可能已启用输入。Consume Input 与输入优先级会影响分发；要明确选门可在角色侧集中路由。'],
    ],
    check:'放两扇触发区分开的门，靠近第一扇按 E 两次平滑开关；离开后 E 无效。NPC 穿过不产生玩家输入权限，确认第二扇独立维护状态。',
    microChallenge:quiz('两扇门的触发区互不重叠，为什么靠近 A 时只打开 A？',
      ['Flip Flop 会查找最近的门','进入 A 的触发区后，仅对 A 实例调用 Enable Input','所有门都收到 E，Timeline 自动过滤 B'],
      1,'本例通过各门的触发区管理输入资格，只有玩家进入的门被启用。若触发区重叠，需要另外定义输入消费或选中目标规则。'),
    steps:[
      step('把门网格挂到边缘枢轴',
        '创建 Actor 蓝图 BP_Door，Components 内添加 Scene 命名 DoorPivot，让 DoorMesh 成为其子组件。移动枢轴到门框边缘，用子网格的局部偏移对齐门框。Box Collision 作为固定触发区挂到根节点，避免随门扇转走。',
        '组件父子关系由设计器建立，灰线表示附着；当前没有事件白线。相对位置和旋转是组件数据。',
        'Box 不应跟着可转动门扇。对网格中心调用 Set World Rotation 无法修复错误的门轴。',
        ['Scene（Components）','Static Mesh（Components）','Box Collision（Components）','Set Relative Rotation'],
        [doorPivot,n('mesh','DoorMesh (Static Mesh)','组件','门网格只相对 DoorPivot 偏移。',1),
          n('root','DefaultSceneRoot','组件','Actor 根位置和固定触发区。',0,1),
          n('box','Box Collision','组件','保持在门框或交互区附近。',1,1)],
        [relation('pivot','父组件','mesh','子组件'),relation('root','父组件','box','子组件')],
        [scenario('门轴位于边缘',{edge:true}),scenario('误把枢轴放回中心',{edge:false})],
        ({show,enter},{edge})=>{
          show('pivot','练习设定的转轴：'+(edge?'门框边缘':'网格中心')+'。');
          enter('pivot','mesh','改变父级相对 Yaw，网格跟随。',edge?'门扇绕边缘转动':'门扇从中心自转');
          enter('root','box','触发区挂在根上，保持原位。');
        }),
      step('按重叠来源启用和禁用门的输入',
        '选中 Box，在 Details → Events 添加 On Component Begin Overlap 与 On Component End Overlap。两处分别把 Other Actor 和 Get Player Character(0) 接 Equal (Object)，布尔值接 Branch。Begin 的 True → Enable Input，End 的 True → Disable Input；两节点的 Target=Self、Player Controller 接 Get Player Controller(0)。',
        '白线由重叠事件触发，经 Branch 过滤。彩线传入 Other Actor、玩家引用、相等结果与控制器引用。',
        '配置 Generate Overlap Events 和 Pawn 的 Overlap 响应。只对玩家启停输入，别让 NPC 离开时替玩家禁用。该方案是单机 Actor 输入练习。',
        ['On Component Begin Overlap','On Component End Overlap','Equal (Object)','Get Player Character','Get Player Controller','Enable Input','Disable Input'],
        [n('begin','On Component Begin Overlap','事件','Box 开始重叠。',0),
          n('end','On Component End Overlap','事件','Box 结束重叠。',0,2),
          n('object','Get Player Character','纯数据','Player Index=0。',0,1),
          n('sameIn','Equal (Object)','纯数据','比较进入对象与玩家。',1,1),
          n('sameOut','Equal (Object)','纯数据','比较离开对象与玩家。',1,3),
          n('in','Branch','分支流程','Begin 的 True 才启用。',2),
          n('out','Branch','分支流程','End 的 True 才停用。',2,2),
          n('controller','Get Player Controller','纯数据','Player Index=0。',2,1),
          n('enable','Enable Input','函数','仅对本扇门启用输入。',3),
          n('disable','Disable Input','函数','仅对本扇门停用输入。',3,2)],
        [exec('begin','Out','in'),exec('end','Out','out'),exec('in','True','enable'),exec('out','True','disable'),
          data('begin','Other Actor','sameIn','A'),data('end','Other Actor','sameOut','A'),
          data('object','Return Value','sameIn','B'),data('object','Return Value','sameOut','B'),
          data('sameIn','Return Value','in','Condition'),data('sameOut','Return Value','out','Condition'),
          data('controller','Return Value','enable','Player Controller'),data('controller','Return Value','disable','Player Controller')],
        [scenario('玩家进框',{actor:'Player',inside:true}),scenario('NPC 进框',{actor:'NPC',inside:true}),scenario('玩家出框',{actor:'Player',inside:false})],
        ({show,enter,read},{actor,inside})=>{
          const event=inside?'begin':'end', test=inside?'in':'out', equal=inside?'sameIn':'sameOut';
          const action=inside?'enable':'disable';
          show(event,'重叠对象：'+actor+'。');
          const isPlayer=read(test,'Condition',()=>read(equal,'A',()=>actor)===read(equal,'B',()=> 'Player'));
          enter(event,test,'判断 Other Actor 是否为玩家。');
          if(!isPlayer){show(test,'False 不操作门的输入状态。','已过滤 NPC');return;}
          read(action,'Player Controller',()=> 'PC_0');
          enter(test,action,'用本机控制器更新当前门实例。',inside?'门可以接收 E':'门停止接收 E');
        }),
      step('用 Flip Flop 在 Play 与 Reverse 之间切换',
        '在 BP_Door Event Graph 搜索键盘 E，从 Pressed 接 Flip Flop。右键 Add Timeline，命名 DoorTimeline，配置 0~0.5 秒、Alpha 由 0→1。Flip Flop 的 A 接 Play、B 接 Reverse。角色侧若已有 IA_Interact 使用同一个按键，请按练习切换为一种路径。',
        '每次按键只沿 A 或 B 的白线进入时间轴。各门保存自己的切换状态。Alpha 是下一步驱动旋转的彩色数据。',
        '用 Play/Reverse 保留当前播放位置。若多个来源会请求绝对开关状态，Flip Flop 容易失同步，改用门自身布尔状态或明确的 OpenDoor、CloseDoor 入口。',
        ['E（Keyboard Event）','Flip Flop','Add Timeline'],
        [eKey,flip,doorTimeline],
        [exec('key','Pressed','flip'),exec('flip','A','time','Play'),exec('flip','B','time','Reverse')],
        [scenario('从关闭开始按两次',{presses:2}),scenario('只按第一次',{presses:1})],
        ({show,enter},{presses})=>{
          let opened=false;
          for(let i=0;i<presses;i++){
            show('key','第 '+(i+1)+' 次按下 E。');
            enter('key','flip','轮到 '+(opened?'B':'A')+' 出口。');
            enter('flip','time',opened?'从当前位置倒放。':'从当前位置正向播放。',opened?'Reverse · 请求关门':'Play · 请求开门',{pin:opened?'B':'A'});
            opened=!opened;
          }
        }),
      step('把 Alpha 转成门轴的相对旋转',
        '从 DoorPivot 引用拖出 Set Relative Rotation。将 DoorTimeline.Update 白线接入。Lerp (Rotator) 的 A 设为零旋转，B 仅将 Yaw (Z) 改为 90°，Alpha 接轨道输出，Return Value 接 New Rotation。',
        '每次 Update 都执行一次写入。彩线把 Alpha 送进旋转插值，从 0°、45° 到 90°；白线让 DoorPivot 应用当帧结果。',
        'Roll、Pitch、Yaw 三个字段中只改 Yaw。若门轴本身有初始旋转，用保存的初始相对旋转和目标相对旋转作为 A/B。',
        ['Lerp (Rotator)','Set Relative Rotation','Get DoorPivot'],
        [{...doorTimeline,x:24},n('lerp','Lerp (Rotator)','纯数据','A Yaw=0°、B Yaw=90°，Alpha 读取时间轴。',1,1),
          n('pivot','Get DoorPivot','组件引用','指向门轴的 Scene 组件，不是 DoorMesh。',1,2),
          n('rotate','Set Relative Rotation','函数','只写目标组件的局部旋转。',2)],
        [exec('time','Update','rotate'),data('time','Alpha','lerp','Alpha'),
          data('lerp','Return Value','rotate','New Rotation'),data('pivot','DoorPivot','rotate','Target')],
        [scenario('正向开门',{samples:[0,0.5,1]}),scenario('反向关门',{samples:[1,0.5,0]})],
        ({show,enter,read},{samples})=>{
          for(const alpha of samples){
            show('time','Update 采样。');
            const yaw=read('rotate','New Rotation',()=>90*read('lerp','Alpha',()=>alpha));
            read('rotate','Target',()=> 'DoorPivot');
            enter('time','rotate','写入相对 Yaw。','Yaw = '+yaw+'°');
          }
        }),
      step('验收两扇门并对比输入竞争',
        '在关卡放两扇 BP_Door。先让触发区完全分开，确认离开 A 后只能在 B 开关。再让触发区稍微重叠，选 E 事件检查 Consume Input。只需交互准星所指门的项目，改用角色侧集中 IA_Interact、射线目标与 Is Valid。',
        'Enable Input 决定各实例可否收到白色的按键事件，Consume Input 会影响同一按键是否继续传递。优先级和重叠状态是这一回归实验的输入条件。',
        '“最近的门自动获胜”不是 Actor 输入栈的规则。需要唯一目标时，由角色先选出一个有效实例再调用。',
        ['Enable Input','Disable Input','E（Consume Input）','Is Valid','IA_Interact'],
        [eKey,n('a','BP_Door A · Flip Flop','分支流程','A 实例的开关状态。',2),
          n('b','BP_Door B · Flip Flop','分支流程','B 实例的开关状态，本示例设为更晚启用。',2,1)],
        [relation('key','玩家按键分发','a','实例 A 的 E.Pressed'),relation('key','玩家按键分发','b','实例 B 的 E.Pressed')],
        [scenario('仅 A 的触发区内',{a:true,b:false}),scenario('已离开两扇门',{a:false,b:false}),scenario('重叠，B 消费 E',{a:true,b:true,consume:true}),scenario('重叠，B 不消费 E',{a:true,b:true,consume:false})],
        ({show,enter},{a,b,consume})=>{
          show('key','向可接收输入的门派发 E。');
          const targets=[];
          if(b){targets.push('B');enter('key','b','B 实例收到 E。');}
          if(a&&!(b&&consume)){targets.push('A');enter('key','a','A 实例收到 E。');}
          show('key',consume&&b?'B 消费输入，结束本次向下分发。':'根据开启状态分发到各实例。',targets.length?'收到 E：'+targets.join('、'):'没有门收到 E');
        }),
    ],
  };

  const createHUD = (column,row=0) => n('widget','Create Widget','函数','Class=WBP_HUD，Owning Player 使用本机控制器。',column,row);
  const updateHUD = (column,row=0) => n('update','UpdateHealth','函数','教程自定义事件，输入 Current 与 Max。旧工程 UpdateHP 是同一职责。',column,row);
  const percent = (id,column,row=0) => n(id,'Set Percent','函数','Target=HealthBar，In Percent 是 0–1。',column,row);
  const healthUI = {
    id:'health-ui',
    outcome:'创建 HUD 后首刷血条；生命值变化时再次推送，MaxHealth=0 时显示空条。',
    flow:['Designer 创建 HealthBar','BeginPlay 创建与保存 HUD','比例归一化','AnyDamage 完成后推送'],
    params:[
      ['HealthBar','Progress Bar · Is Variable','课程练习名称；已有 HPBar 可继续使用'],
      ['HUD_Ref','WBP_HUD Object Reference','保留 Create Widget.Return Value；已有 HUDRef 可继续使用'],
      ['UpdateHealth','Current: Float, Max: Float','接收生命数据，Max>0 时计算安全比例'],
    ],
    pitfalls:[
      ['血条一直满格','Set Percent 接 0–1。Max>0 时 Current / Max，再 Clamp (Float)。'],
      ['Widget 组件能看到却无法拖进 Graph','在 Designer 中打开 HealthBar 的 Is Variable。'],
      ['每帧查血量或同时绑定 Percent','清除旧绑定，用角色事件首次推送、变化时刷新。'],
    ],
    check:'初始 100/100 显示满条，当前 75 / 上限 100 显示 75%，Max=0 时显示空条；未创建 HUD 时安全跳过。',
    microChallenge:quiz('把 100 点血量直接传给 Set Percent，会看到什么？',
      ['100% 满条，输入降至 1 以下才逐渐变化','按上限自动计算百分数','把数值显示成 100 个小格'],
      0,'Percent 使用 0–1。先验证 Max > 0，再用 Current ÷ Max，把结果限制在 0–1。'),
    steps:[
      step('在 Designer 放置 HealthBar',
        '新建 Widget Blueprint WBP_HUD，在 Designer 放置 Progress Bar，命名 HealthBar，勾选 Is Variable。将 Percent 分别试设 0、0.5、1，确认预览。已有工程使用 HPBar 时，可保留名字并复用。',
        'Designer 中填 Percent 相当于配置初始数据，不会跑事件白线。运行时由 Set Percent 接收比例和控件引用的彩线，并在白线到达时写入。',
        '先检查控件可见且填充颜色与背景可区分。若 Percent 旁已有 Bind，事件驱动练习应清除该绑定。',
        ['Progress Bar（Designer）','Set Percent'],
        [n('designer','Progress Bar','组件','Designer 中设置 Percent，运行时控件命名为 HealthBar。',0),
          n('value','Percent','结果','0=空，1=满。灰线表示编辑器配置与预览。',1)],
        [relation('designer','Designer.Percent','value','预览')],
        [scenario('空条',{value:0}),scenario('半条',{value:0.5}),scenario('满条',{value:1})],
        ({show,enter},{value})=>{
          show('designer','设置初始 Percent='+value+'。');
          enter('designer','value','预览填充比例。','显示 '+(value*100)+'%');
        }),
      step('Create Widget、保存 HUD_Ref、挂上视口',
        '在本机角色 BeginPlay 的现有初始化后，放 Create Widget，Class 选 WBP_HUD，Owning Player 接有效的本机 PlayerController。把 Return Value 提升为 HUD_Ref。连 Set HUD_Ref → Add to Viewport，Target 接这个实例；随后按同一份 Current/Max 调用更新作首刷。',
        'Create Widget、变量写入、Add to Viewport 是依次经过的白线；Return Value 是彩色对象引用。它是刚创建的实例，视口和后续更新都用这一个。',
        '先初始化血量再首刷。已有 HUD 创建逻辑时复用；不要每次受伤都 Create Widget。多人时 UI 只创建在所属本机玩家端。',
        ['Event BeginPlay','Create Widget','Set HUD_Ref','Add to Viewport','UpdateHealth（自定义）'],
        [begin,createHUD(1),n('save','Set HUD_Ref','变量写入','保存刚创建的 WBP_HUD。',2),
          n('view','Add to Viewport','函数','挂载同一个 Widget 实例。',3),updateHUD(4)],
        [exec('begin','Then','widget'),exec('widget','Then','save'),exec('save','Then','view'),exec('view','Then','update'),
          data('widget','Return Value','save','HUD_Ref'),data('save','HUD_Ref','view','Target'),data('save','HUD_Ref','update','Target')],
        [scenario('初始化后首刷',{health:100}),scenario('测试预设生命值',{health:75})],
        ({show,enter,read},{health})=>{
          show('begin','已完成生命值初始化。');
          enter('begin','widget','本机玩家创建 WBP_HUD。');
          const widget=read('save','HUD_Ref',()=> 'WBP_HUD_01');
          enter('widget','save','保存实例。');
          read('view','Target',()=>widget);
          enter('save','view','将原实例加入视口。');
          read('update','Target',()=>widget);
          enter('view','update','用已初始化的 Current 和 Max 首刷。','首刷 '+health+'%');
        }),
      step('在 UpdateHealth 中安全计算比例',
        '在 WBP_HUD 的 Event Graph 新建 Custom Event，命名 UpdateHealth，加 Float 输入 Current 与 Max。执行进 Branch，Condition=Max>0。True 接一个 Set Percent，读取 Divide(Current/Max) → Clamp (Float)(0,1)；False 接另一个 Set Percent，In Percent=0。',
        'Branch 先选择白线出口，只有 True 上的字段需要除法结果。彩线把 Float 比例传给 Set Percent；控件不需要读取角色。',
        '不要把两路结果先接 Select 再期待它拦下除零。用 Branch 让 Max=0 时不执行读取除法的路径。',
        ['Add Custom Event','Branch','Greater（Float）','Divide（Float）','Clamp (Float)','Set Percent'],
        [n('event','UpdateHealth','事件','Current、Max 由调用方传入。',0),
          n('compare','Greater','纯数据','Max > 0。',1,1),n('branch','Branch','分支流程','选择可除或直接显示空条。',2),
          n('divide','Divide','纯数据','A = Current，B = Max。仅 True 路径读取。',1,2),
          n('clamp','Clamp (Float)','纯数据','Min 0，Max 1。',2,2),percent('bar',3),percent('empty',3,1)],
        [exec('event','Then','branch'),data('event','Max','compare','A'),data('compare','Return Value','branch','Condition'),
          exec('branch','True','bar'),exec('branch','False','empty'),data('event','Current','divide','A'),
          data('event','Max','divide','B'),data('divide','Return Value','clamp','Value'),data('clamp','Return Value','bar','In Percent')],
        [scenario('75 / 100',{hp:75,max:100}),scenario('上限为 0',{hp:75,max:0}),scenario('异常输入超过上限',{hp:120,max:100})],
        ({show,enter,read},{hp,max})=>{
          show('event','接收 Current='+hp+'、Max='+max+'。');
          const valid=read('branch','Condition',()=>read('compare','A',()=>max)>0);
          enter('event','branch','先判断 Max 是否可除。');
          if(!valid){enter('branch','empty','False 路径直接写 0。','血条 0%');return;}
          const ratio=read('bar','In Percent',()=>clampHealth(read('clamp','Value',()=>
            read('divide','A',()=>hp)/read('divide','B',()=>max)),1));
          enter('branch','bar','将比例写入 HealthBar。','血条 '+(ratio*100)+'%');
        }),
      step('生命值变化后检查 HUD 句柄并推送',
        '在角色 Event AnyDamage 的 Set CurrentHealth 之后接带白线的 Is Valid，Input Object=HUD_Ref。有效出口调用 WBP_HUD 的 UpdateHealth，Target=HUD_Ref，传入写入后的 CurrentHealth 与 MaxHealth。无效出口安全结束。有死亡逻辑时也要让生命刷到 0。',
        'HUD 引用与血量均走彩线；实际调用只有 Is Valid 的白线出口才会执行。创建首刷与受伤更新使用同一个事件。',
        '联机时 Event AnyDamage 在权威端。客户端的本地 HUD 用复制状态通知或本机事件刷新，不能假设服务器能访问客户端的 Widget。',
        ['Event AnyDamage','Is Valid（Macro）','UpdateHealth（自定义）','Get CurrentHealth','Get MaxHealth'],
        [setHealth(0),n('ref','Get HUD_Ref','对象引用','可能尚未创建，或切换视口后失效。',0,1),
          n('valid','Is Valid','分支流程','有问号和两条白色出口的宏。',1),
          {...readHealth,x:300,y:200},{...readMax,x:300,y:390},updateHUD(2)],
        [exec('write','Then','valid'),data('ref','HUD_Ref','valid','Input Object'),
          exec('valid','Is Valid','update'),data('ref','HUD_Ref','update','Target'),
          data('hp','CurrentHealth','update','Current'),data('max','MaxHealth','update','Max')],
        [scenario('HUD 可用',{hud:'WBP_HUD_01',hp:50,max:100}),scenario('HUD 尚未创建',{hud:null,hp:50,max:100}),
          scenario('死后刷新到零',{hud:'WBP_HUD_01',hp:0,max:100})],
        ({show,enter,read},{hud,hp,max})=>{
          show('write','新的生命值已经写入。');
          const widget=read('valid','Input Object',()=>hud);
          enter('write','valid','验证 HUD 是否可调用。');
          if(!widget){show('valid','Is Not Valid，跳过更新。','安全结束');return;}
          read('update','Target',()=>widget);
          const current=read('update','Current',()=>hp);
          const ceiling=read('update','Max',()=>max);
          enter('valid','update','复用 UpdateHealth 的计算路径。','血条 '+(ceiling>0?clampHealth(current/ceiling,1)*100:0)+'%');
        }),
    ],
  };

  const interactInput = n('input','IA_Interact','输入事件','在角色侧绑定 E，示例从 Started 发出白线。',0);
  const traceHit = n('trace','Line Trace By Channel','函数','Start=摄像机世界位置；End=Start+前向×300 cm；本例忽略自己。',1);
  const hitActor = n('hit','Break Hit Result','纯数据','Hit Actor 是射线击中的实际实例。',1,1);
  const sender = n('source','Get BossRef','对象引用','当前 Boss 实例。',0,1);
  const broadcast = n('call','Call OnBossDied','函数','自定义分发器；先提交状态，再通知当前绑定者。',1);
  const communication = {
    id:'blueprint-communication',
    title:'蓝图通信三剑客',
    description:'用 Cast To、蓝图接口和事件分发器沟通，并用 Is Valid 防止 Accessed None。',
    outcome:'能处理转换失败、向不同类型发同一条消息、让多个监听者独立响应，并让空引用路径安全退出。',
    flow:['Cast To 检查已有引用','BPI_Interact 统一消息','分发器广播','Is Valid 与解绑'],
    params:[
      ['Cast To BP_Door','Object → As BP Door','只在成功出口使用类型专属成员'],
      ['BPI_Interact / Interact (Message)','Target=Hit Actor','课程示例名，前版 BPI_Interactable 可沿用'],
      ['OnBossDied','Boss: Actor','示例分发器签名与所有绑定的事件一致'],
    ],
    pitfalls:[
      ['Cast 一写就认为能寻路找对象','先取得具体实例；Cast 只做已有引用的类型验证。避免大量 Cast To 具体蓝图类带来的硬引用。'],
      ['调用了本地 Interact 函数','从 Object 类型的 Hit Actor 拉出带小信封的 Interact (Message)，核对目标是否实现接口。'],
      ['重复绑定、失效引用','使用带执行分支的 Is Valid，反复创建 UI 时对同一个发送者解绑当前回调。'],
    ],
    check:'门转换成功、普通 Actor 转换失败；门、宝箱、NPC 对同一消息各自回应。Boss 第一次状态提交后，三个监听者各收到一次；销毁目标后，带 Is Valid 的路径安全跳过。',
    microChallenge:quiz('准星可指向 50 种道具，按 E 用一个入口完成互动，首选什么？',
      ['一条接一条 Cast To 所有类','Blueprint Interface 的 Interact (Message)','让所有道具每帧读取玩家按键'],
      1,'调用方只要求目标实现共同的 Interact 契约。门、宝箱和 NPC 用各自的事件实现，不必让玩家蓝图知道每个类。'),
    steps:[
      step('已知类型时用 Cast To，处理失败出口',
        '在 Character Event Graph 用已有的 Hit Actor（Actor Object Reference）作 Object，在交互白线后接 Cast To BP_Door。成功出口从 As BP Door 拖出门的 OpenDoor；如果练习门尚未定义该事件，可先加 Custom Event OpenDoor → DoorTimeline.Play。失败出口打印后停止。',
        '白线由 Cast 的成功或失败出口继续。As BP Door 是彩色对象引用；它指向原对象，暴露特定类型的成员。Cast 不创建实例。',
        '将错误类型或 None 传入时必须安全结束。Cast 到具体蓝图类通常增加硬引用；用 Reference Viewer 查看依赖，多种类型共享操作时优先考虑接口。',
        ['Cast To BP_Door','Print String','OpenDoor（自定义）','Reference Viewer'],
        [interactInput,n('target','Get TargetActor','对象引用','来自前置检测的实际 Actor。',0,1),
          n('cast','Cast To BP_Door','分支流程','Object=TargetActor。As BP Door 仅成功时可用。',1),
          n('open','OpenDoor','函数','调用 BP_Door 自己的事件，进入门时间轴。',2),
          n('fail','Print String','函数','Cast Failed，仅做调试提示。',2,1)],
        [exec('input','Started','cast'),data('target','TargetActor','cast','Object'),
          exec('cast','Then','open'),data('cast','As BP Door','open','Target'),exec('cast','Cast Failed','fail')],
        [scenario('命中门',{target:'BP_Door'}),scenario('命中 NPC',{target:'BP_NPC'}),scenario('未选中物体',{target:null})],
        ({show,enter,read},{target})=>{
          show('input','开始交互。');
          const object=read('cast','Object',()=>target);
          enter('input','cast','检查对象的运行时类型。');
          if(object!=='BP_Door'){enter('cast','fail','Cast Failed 安全收尾。','未调用开门');return;}
          read('open','Target',()=>object);
          enter('cast','open','成功出口使用门引用。','门接收 OpenDoor');
        }),
      step('对准对象发送 Blueprint Interface 消息',
        '在 Content Browser 新建 Blueprint Interface：BPI_Interact，添加无返回的 Interact。给门、宝箱与 NPC 的 Class Settings 添加接口，在各自 Event Graph 实现 Event Interact。在角色 IA_Interact.Started 下方做 Line Trace By Channel，依据 Return Value 判断命中，将 Break Hit Result.Hit Actor 接带小信封的 Interact (Message).Target。',
        '白线发出交互意图并检查命中；Hit Actor 走彩线传给消息的 Target。引擎把消息交给实现同一契约的实例。',
        '小信封标明消息调用。找不到时从 Actor 引用引脚拖线搜索。未实现接口的目标会忽略消息；要显示明确提示，可加 Does Implement Interface。',
        ['IA_Interact','Line Trace By Channel','Break Hit Result','Branch','Interact (Message)','Event Interact'],
        [interactInput,traceHit,hitActor,n('branch','Branch','分支流程','Condition 读取 Trace 返回的命中状态。',2),
          n('message','Interact (Message)','函数','Target=Hit Actor，使用接口消息版本。',3),
          n('event','Event Interact','事件','目标各自实现逻辑。',4)],
        [exec('input','Started','trace'),exec('trace','Then','branch'),data('trace','Return Value','branch','Condition'),
          data('trace','Out Hit','hit','Hit'),data('hit','Hit Actor','message','Target'),exec('branch','True','message'),
          relation('message','接口派发','event','由目标实现')],
        [scenario('命中门',{target:'门'}),scenario('命中宝箱',{target:'宝箱'}),scenario('命中 NPC',{target:'NPC'}),
          scenario('命中未实现接口的墙',{target:'墙'}),scenario('射线未命中',{target:null})],
        ({show,enter,read},{target})=>{
          show('input','按 E 请求交互。'); enter('input','trace','执行短距离射线。');
          const hit=read('branch','Condition',()=>target!==null);
          enter('trace','branch','检查是否命中。');
          if(!hit){show('branch','False 安全结束。','没有命中');return;}
          read('message','Target',()=>read('hit','Hit',()=>target));
          enter('branch','message','只发一条接口消息。');
          const response={门:'开门',宝箱:'打开宝箱',NPC:'开启对话'}[target];
          if(response)enter('message','event','目标实现了接口。',response);
          else show('message','该目标未实现接口。','目标忽略消息');
        }),
      step('用 Event Dispatcher 通知多个监听者',
        '在示例 BP_Boss 的 My Blueprint → Event Dispatchers 新建 OnBossDied(Boss: Actor)。在本例死亡处理入口确认 bIsDead 已提交后 Call OnBossDied。UI、音效和关卡门初始化时分别对同一个 BossRef 使用 Bind Event to OnBossDied，事件签名一致。',
        '绑定和广播各需要白线。Target 与 Event 是绑定节点的数据引脚；通知时 Boss 参数送到各监听者。引擎派发的回调关系用灰线表示。',
        '分发器不会补发绑定前的事件，也不要依赖监听者顺序。监听对象关闭或换 Boss 时，从原发送者解除自己的绑定。',
        ['Bind Event to OnBossDied（自定义）','Call OnBossDied（自定义）','Unbind Event from OnBossDied（自定义）'],
        [sender,n('bind','Bind Event to OnBossDied','函数','初始化时用 BossRef 和匹配签名的事件注册各监听者。',2,1),
          n('init','Event Construct','事件','本例 UI 在构建时完成绑定；其他监听者在各自初始化时绑定。',0,2),
          n('listener','Create Event','纯数据','为 UI 选择签名匹配的 OnBossDied_UI 回调。',1,2),
          n('death','OnDeathConfirmed','事件','示例自定义事件，死亡状态已经提交。',0),broadcast,
          n('ui','OnBossDied_UI','事件','显示 Boss 已击败。',3),
          n('audio','OnBossDied_Audio','事件','播放音效。',3,1),
          n('gate','OnBossDied_Door','事件','通知关卡门打开。',3,2)],
        [exec('init','Then','bind'),data('source','BossRef','bind','Target'),data('listener','Event','bind','Event'),
          exec('death','Then','call'),
          relation('call','委托派发','ui','回调'),relation('call','委托派发','audio','回调'),relation('call','委托派发','gate','回调')],
        [scenario('三个监听者均绑定',{list:['ui','audio','gate']}),scenario('HUD 已解绑',{list:['audio','gate']}),scenario('尚未完成绑定',{list:[]})],
        ({show,enter,read},{list})=>{
          const callbacks={ui:'UI 提示',audio:'播放音效',gate:'开门'};
          if(list.includes('ui')){
            show('init','展示 UI 监听者的绑定过程。');
            read('bind','Target',()=> 'BP_Boss_01');
            read('bind','Event',()=> 'OnBossDied_UI');
            enter('init','bind','UI 把回调加入 Boss 的监听列表。');
          }
          if(list.length)show('bind','本轮广播前共有 '+list.length+' 个有效监听者。');
          show('death','确认本次死亡状态。');
          enter('death','call','广播一次。');
          for(const id of list)enter('call',id,'调用已绑定的事件。',callbacks[id]);
          show('call','所有有效回调均完成。','通知 '+list.length+' 个监听者');
        }),
      step('用 Is Valid 防止通信时的 Accessed None',
        '在调用门事件或绑定 HUD 前，从白线拉出带问号的 Is Valid（宏）；把目标引用连 Input Object，Is Valid 出口调用目标方法，Is Not Valid 出口记录提示或直接结束。重建 HUD 时，对同一个发送者重新 Bind，移除时按原事件 Unbind。',
        '白线负责先验证再进入调用；彩线运送对象引用。变量已声明不代表指向活着的实例，None 与将要销毁的对象都不能放心用。',
        '只有布尔版本的 Is Valid 需要再接 Branch。禁止把未接通的宏误当成保护；关掉保护做网页对照时不要把这种路径留在实际 UE 图中。',
        ['Is Valid（Macro）','Print String','Unbind Event from OnBossDied（自定义）'],
        [interactInput,n('ref','Get TargetActor','对象引用','可能是活动门实例，也可能是 None。',0,1),
          n('guard','Is Valid','分支流程','带两条执行出口。',1),
          n('open','OpenDoor','函数','Target 必须是有效实例。',2),
          n('skip','Print String','函数','调试提示，跳过调用。',2,1)],
        [exec('input','Started','guard'),data('ref','TargetActor','guard','Input Object'),exec('guard','Is Valid','open'),
          data('ref','TargetActor','open','Target'),exec('guard','Is Not Valid','skip')],
        [scenario('有效门引用',{target:'BP_Door_01'}),scenario('门已销毁或未选中',{target:null})],
        ({show,enter,read},{target})=>{
          show('input','收到通信请求。');
          const object=read('guard','Input Object',()=>target);
          enter('input','guard','验证对象引用。');
          if(!object){enter('guard','skip','Is Not Valid，安全跳过调用。','无 Accessed None');return;}
          read('open','Target',()=>object);
          enter('guard','open','对象有效，执行业务。','OpenDoor 已调用');
        }),
    ],
  };

  const season = {
    id:'season-challenge-ui',
    microChallenge:quiz('给 Widget 的 ChallengeData 勾选 Expose on Spawn，使用 Create Widget 时会怎样？',
      ['Variable 会定期自动刷新整个 Widget','可在 Create Widget 上直接传入 ChallengeData 初始化数据','引脚会改为全局变量，所有实例共用'],
      1,'编译 Widget 后，以这个具体类型创建时，该变量会成为输入引脚。Create Widget 与 ListView 虚拟化条目使用不同的初始化入口。'),
    steps:[
      step('打开交付工程，建立可比较的基线',
        '下载本页交付工程，用项目标注的 UE 5.8.4 打开练习副本。分别记录任务卡悬浮、三页奖励/条件、当前进度与三档尺寸。打开 WBP_SeasonChallengeScreen 和记下当前事件入口、变量初值和预期输出。',
        '基线是同一组输入数据对应的可观察结果。事件白线决定何时进入刷新；StageIndex 与阶段数据的彩线决定显示哪一组内容。',
        '保存练习副本和原始截图。新增教学例的 WBP_SeasonHeader 等子组件、结构体与领取逻辑应放在练习副本。',
        ['Event Construct','Is Valid Index','CommitStage（交付工程函数）','ApplyStage（交付工程函数）'],
        [n('init','Event Construct','事件','练习 Widget 构建完成时检查数据并加载首页。',0),
          n('load','CommitStage','函数','交付工程统一阶段提交函数的练习入口。',1),
          n('index','Get PreviewStage','纯数据','需要拍照确认的第几页。',0,1),
          n('apply','ApplyStage','函数','用同一次提交刷新奖励。',2)],
        [exec('init','Then','load'),data('index','PreviewStage','load','Stage Index（示例）'),
          exec('load','Then','apply'),data('load','当前索引','apply','Stage Index（示例）')],
        [scenario('基线第一页',{index:0}),scenario('基线最后一页',{index:2})],
        ({show,enter,read},{index})=>{
          show('init','进入基线采样。');
          const selected=read('load','Stage Index（示例）',()=>index);
          enter('init','load','确认索引处于演示数据 0–2。');
          read('apply','Stage Index（示例）',()=>selected);
          enter('load','apply','保存该页奖励及其对应的条件清单。','基线记录：第 '+(selected+1)+' 页');
        }),
      step('拆清职责与三层容器约束',
        '在练习副本创建 WBP_SeasonHeader（标题与倒计时）、WBP_ChallengeItem（单项挑战）和 WBP_RewardPreview（奖励预览），让主屏组合它们。在交付工程中对照 WBP_InteractiveBase、WBP_NavItem 和 WBP_TaskCard 的实际职责。嵌套 Widget 的容器继续累计三层约束。',
        '同一父页面的白线把视图更新依次交给三个子组件。标题、任务数据和奖励数据走独立彩线，组件彼此无需查找。',
        '拆 Widget 前先写出组件负责的输入和输出。容器计数包含嵌套资产内实际引入的 Panel；不要为拆分再加不必要容器。',
        ['Create Widget','Sequence','SetText (Text)','WBP_SeasonHeader / WBP_ChallengeItem / WBP_RewardPreview（练习组件）'],
        [n('construct','Event Construct','事件','练习父页面构建后由 Sequence 分发。',0),
          n('state','Get PreviewState','纯数据','父控件创建并拥有标题、任务、奖励数据。',0,1),
          n('seq','Sequence','分支流程','Then 0/1/2 分别初始化三个组件。',1),
          n('header','RenderHeader','函数','练习函数：标题、倒计时。',2),
          n('item','RenderChallenge','函数','练习函数：挑战卡内容。',2,1),
          n('reward','RenderReward','函数','练习函数：奖励预览。',2,2)],
        [exec('construct','Then','seq'),exec('seq','Then 0','header'),exec('seq','Then 1','item'),exec('seq','Then 2','reward'),
          data('state','Title','header','Title'),data('state','ChallengeData','item','Data'),data('state','RewardId','reward','Reward Id')],
        [scenario('初始页',{title:'第 1 赛季',task:'探索任务',reward:'徽章'}),scenario('后续页',{title:'第 2 赛季',task:'委托任务',reward:'头像框'})],
        ({show,enter,read},{title,task,reward})=>{
          show('construct','父页面已有完整状态。');
          enter('construct','seq','依次把三个输入送到对应子控件。');
          read('header','Title',()=>title);enter('seq','header','子控件更新标题。',title);
          read('item','Data',()=>task);enter('seq','item','子控件渲染挑战。',task);
          read('reward','Reward Id',()=>reward);enter('seq','reward','子控件更新奖励。',reward);
        }),
      step('悬浮只放大背景，点击只反馈边框',
        '在交付工程的 WBP_TaskCard 找 IMG_Artwork 与 GetHoverAnimation。悬浮动画只绑定 IMG_Artwork.Render Transform.Scale，0 秒=1、0.18 秒=1.2。卡片根与图片区 Clip to Bounds；检查 ApplyVisualState 的边框，以及导航的独立绿色反馈。',
        '鼠标进入/离开事件的白线控制 Play Animation 或 Reverse Animation。彩线传入同一 Widget 动画资产引用；缓动、时长与轨道由动画数据提供。',
        '不对整个卡片父容器或文字做 Scale。连续 On Mouse Move 不应反复重启动画；沿 bHovered 的状态变化触发。',
        ['On Mouse Enter','On Mouse Leave','Play Animation','Reverse Animation','ApplyVisualState（交付工程函数）'],
        [n('enter','On Mouse Enter','事件','从卡片外进入。',0),n('exit','On Mouse Leave','事件','指针离开卡片。',0,2),
          n('animation','GetHoverAnimation','纯数据','返回绑定 IMG_Artwork 的 UMG 动画。',1,1),
          n('play','Play Animation','函数','只放大图片，文字保持 1 倍。',2),
          n('reverse','Reverse Animation','函数','从当前状态返回。',2,2)],
        [exec('enter','Then','play'),exec('exit','Then','reverse'),data('animation','Return Value','play','In Animation'),
          data('animation','Return Value','reverse','In Animation')],
        [scenario('指针进入',{hover:true}),scenario('指针离开',{hover:false})],
        ({show,enter,read},{hover})=>{
          const event=hover?'enter':'exit', action=hover?'play':'reverse';
          show(event,'悬浮状态发生一次变化。');
          read(action,'In Animation',()=> 'ART_Hover');
          enter(event,action,'只更新背景图变换，文字缩放维持 1。',hover?'背景 1.2×':'背景恢复 1×');
        }),
      step('统一切页提交，再练习 OnClaimClicked 向上通知',
        '交付工程中沿 RequestStageDelta → CommitStage，确认一次阶段提交同时驱动 ApplyStage、RefreshStageConditions。另在练习版 WBP_ChallengeItem 建 OnClaimClicked(ChallengeId)；Button.OnClicked Call 分发器，父屏在创建条目后 Bind，接到 OnClaim 先检查领取资格并更新总分，再用同一状态刷新积分和奖励。',
        '子控件白线发出事件，ChallengeId 走彩线传给父屏已绑定的回调。父屏拥有积分和奖励数据，先写入再更新两个显示区域。',
        '交付工程的切页使用 CommitStage。OnClaimClicked 是练习组件示例；不要把演示点击当成真实奖励领取。真实项目由权威端确认领取及幂等。',
        ['On Clicked (Button)','Call OnClaimClicked（练习分发器）','Bind Event to OnClaimClicked（练习）',
          'CommitStage（交付工程）','RefreshStageConditions（交付工程）'],
        [n('click','On Clicked (Button)','事件','领取按钮被点击。',0),
          n('id','Get Challenge Id','纯数据','条目数据中的稳定挑战 ID。',0,1),
          n('emit','Call OnClaimClicked','函数','派发 ChallengeId，子控件不持有父屏硬引用。',1),
          n('receive','OnClaim','事件','父屏已绑定回调，读取 ID 后检查资格。',2),
          n('branch','Branch','分支流程','仅对尚未领取且完成的任务提交。',3),
          n('write','Set TotalPoints','变量写入','算出新积分并记录已领取。',4),
          n('apply','RefreshRewardPreview','函数','从父屏同一份积分状态刷新预览。',5)],
        [exec('click','Then','emit'),data('id','ChallengeId','emit','ChallengeId'),relation('emit','委托派发','receive','回调'),
          data('emit','ChallengeId','receive','ChallengeId'),exec('receive','Then','branch'),exec('branch','True','write'),
          exec('write','Then','apply'),data('write','TotalPoints','apply','Current Points')],
        [scenario('挑战可领取',{eligible:true,points:25}),scenario('重复点击已领取挑战',{eligible:false,points:35})],
        ({show,enter,read},{eligible,points})=>{
          show('click','子条目的按钮被点击。');
          const id=read('emit','ChallengeId',()=> 'c01');
          enter('click','emit','发送统一子向父事件。');read('receive','ChallengeId',()=>id);
          enter('emit','receive','父屏接收本次事件。');enter('receive','branch','检查是否已完成且从未领取。');
          if(!eligible){show('branch','False 结束，不重复计分。','积分 '+points);return;}
          const total=points+10;
          enter('branch','write','提交新积分和领取状态。','积分 '+total);
          read('apply','Current Points',()=>total);
          enter('write','apply','以提交后的同一值更新积分和奖励。','积分 '+total+' · 预览已刷新');
        }),
      step('结构体驱动任务条目，并区分 ListView 复用',
        'Content Browser 新建 Structure：S_ChallengeData，包含 ChallengeId、Title、Current、Target。在练习 WBP_ChallengeItem 添加变量 ChallengeData，勾选 Instance Editable 和 Expose on Spawn，编译。在 Create Widget 的输入引脚传入结构体；Event Construct 读取数据并更新文本。交付工程的虚拟化条件条目由 On List Item Object Set 重写所有显示内容。',
        'Create Widget 的结构体输入是彩色数据，创建和初始化是白线；Construct 可以因重建重复出现。ListView 每次分配新对象会派发另一条白线，即使复用的 Widget 早就 Construct 过。',
        '具体 Widget 类编译后，Create Widget 才会出现对应的生成引脚。ListView 条目复用时不要用 Construct 留下来的旧状态；已完成、选中、禁用也要重新设置。',
        ['Make S_ChallengeData','Create Widget','Event Construct','Break S_ChallengeData','SetText (Text)',
          'On List Item Object Set'],
        [n('parent','AddChallenge','事件','练习父屏创建条目。',0),
          n('make','Make S_ChallengeData','纯数据','构造挑战标题及完成数。',0,1),
          n('create','Create Widget','函数','Class = WBP_ChallengeItem，接 ChallengeData 生成引脚。',1),
          n('init','Event Construct','事件','练习普通 Widget 读取已传入的变量。',2),
          n('list','On List Item Object Set','事件','交付工程复用时收到新条目对象。',2,2),
          n('stored','Get ChallengeData','纯数据','生成时传入后，可在 Widget 中读取实例变量。',2,1),
          n('entry','Get EntryData','纯数据','示意：从已校验的条目对象读取本次显示数据。',3,3),
          n('break','Break S_ChallengeData','纯数据','拆出教程结构体的 Title、Current、Target。',3,1),
          n('format','Format Text','纯数据','组合文本与进度数值。',4,1),
          n('text','SetText (Text)','函数','在更新函数中渲染本次标题和数字。',5)],
        [exec('parent','Then','create'),data('make','S_ChallengeData','create','Challenge Data'),
          relation('create','创建实例','init','构建回调'),data('stored','ChallengeData','break','S_ChallengeData'),
          data('list','List Item Object','entry','Object'),data('entry','Entry Data','format','Entry Data（复用示意）'),
          data('break','Title','format','Title'),data('break','Current','format','Current'),data('break','Target','format','Target'),
          data('format','Result','text','In Text'),exec('init','Then','text'),exec('list','Then','text')],
        [scenario('新建条目',{title:'任务 A',current:1,target:3,reuse:false}),scenario('虚拟列表复用',{title:'任务 B',current:0,target:5,reuse:true})],
        ({show,enter,read},{title,current,target,reuse})=>{
          const payload={title,current,target};
          if(!reuse){
            show('parent','创建一个普通任务控件。');read('create','Challenge Data',()=>payload);
            enter('parent','create','把结构体作为创建参数。');enter('create','init','控件构建后按当前数据刷新。');
          }else show('list','已存在的行收到一个新条目。');
          const label=read('text','In Text',()=>{
            if(reuse){
              const item=read('format','Entry Data（复用示意）',()=>read('entry','Object',()=>payload));
              return item.title+' '+item.current+'/'+item.target;
            }
            const item=read('break','S_ChallengeData',()=>payload);
            const name=read('format','Title',()=>item.title);
            const done=read('format','Current',()=>item.current);
            const total=read('format','Target',()=>item.target);
            return name+' '+done+'/'+total;
          });
          enter(reuse?'list':'init','text','完全覆盖这一行原有文字和状态。',label);
        }),
      step('三档布局与进度自动更新',
        '检查交付项目的 Standard / Tablet / Wide 布局资产，按课程表核对列宽与高度。按新的 CurrentStars 和 阶段阈值触发已有数据刷新入口。用 Format Text 组合数字、用 SetText 写入文本，不在图片上烘焙进度。',
        '数据改变事件白线触发刷新。彩线传入阈值、数字和本地化 Text；对同一画面组合按照验收表切换配置。',
        '宽屏档为 3100×1440。排查文字重叠时先设文本与换行，再读 Desired Size；避免在 Tick 每帧执行 Force Layout Prepass。',
        ['Format Text','SetText (Text)','Get Desired Size','Force Layout Prepass'],
        [n('change','OnProgressChanged','事件','教学事件：收到新的星数和阈值。',0),
          n('format','Format Text','纯数据','本例模板为 Stars / Target。',1,1),
          n('paint','SetText (Text)','函数','将格式化结果显示到主目标文本。',2)],
        [exec('change','Then','paint'),data('change','CurrentStars','format','Stars'),
          data('change','Threshold','format','Target'),data('format','Result','paint','In Text')],
        [scenario('标准版进度',{width:2560,height:1440,stars:1,threshold:3}),
          scenario('高屏布局',{width:2560,height:1792,stars:2,threshold:3}),
          scenario('宽屏满足阈值',{width:3100,height:1440,stars:3,threshold:3})],
        ({show,enter,read},{width,height,stars,threshold})=>{
          show('change','布局 '+width+'×'+height+' 收到本次进度。');
          const value=read('paint','In Text',()=>read('format','Stars',()=>stars)+' / '+read('format','Target',()=>threshold));
          enter('change','paint','更新文本后检查换行与相邻控件。',value+(stars>=threshold?' · 目标达成':' · 未达成'));
        }),
      step('用 Find References 和 Collapse to Function 无损重构',
        '记录一次页面刷新输入、外部调用与显示结果。选废弃变量用 Find References 查读写；先从引用路径迁移，再删除确实未使用的变量。选同一职责、单入口、无 Delay 等潜伏操作的节点，右键 Collapse to Function，如 RefreshStageView；逐个 Compile 并用基线数据对照。',
        '函数调用的白线保留执行次序，彩线让输入与输出显式化。实验用同一份阶段索引分别走展开版或收拢版，比较渲染结果。',
        '别先删再寻找引用。不能无损地把 Delay、Timeline 或事件节点折进普通函数；侧效应和读写时机也要一起比对。',
        ['Find References（编辑器）','Collapse to Function（编辑器）','RefreshStageView（示例函数）'],
        [n('input','OnStageChanged','事件','收到当前合法索引。',0),
          n('choose','Branch','分支流程','练习用布尔开关对比收拢前与收拢后。',1),
          n('old','ApplyStage / RefreshStageConditions','函数','展开版：先后刷新两块区域。',2),
          n('refactor','RefreshStageView','函数','收拢版：保留两次更新及其顺序。',2,1),
          n('ui','奖励与条件','结果','两种路径都应显示同一页。',3)],
        [exec('input','Then','choose'),exec('choose','False','old'),exec('choose','True','refactor'),
          data('input','StageIndex','old','Index'),data('input','StageIndex','refactor','Index'),
          relation('old','渲染结果','ui','奖励与条件'),relation('refactor','渲染结果','ui','奖励与条件')],
        [scenario('收拢之前',{folded:false,index:1}),scenario('收拢之后',{folded:true,index:1})],
        ({show,enter,read},{folded,index})=>{
          const target=folded?'refactor':'old';
          show('input','同一个阶段提交进入。');enter('input','choose','选择对比路径。');
          const stage=read(target,'Index',()=>index);
          enter('choose',target,'按相同次序刷新奖励和条件。');
          enter(target,'ui','观察输出与修改前基线一致。','奖励页 '+(stage+1)+' / 条件页 '+(stage+1));
        }),
      step('整理可评审交付，并做页边界回归',
        '把练习副本解压到新目录，核对 SHA256SUMS、引擎版本与默认地图。Play 并检查悬浮、分页、长文本、进度、三档尺寸。首尾不循环，空数组不读索引。实际 Cook 成功、截图、警告和未测项按自己的运行结果记录。',
        '白线从本次分页请求进入保护门，数据线提交候选索引。只有数组非空且索引合法时才刷新；验证网页路径有助于编写 UE 复测清单。',
        '网页自测和课程勾选只记录浏览器结果。原工程的运行截图与实际下载继续通过本课提供，练习版本需自行 Play 验收。',
        ['Is Valid Index','Branch','RequestStageDelta（交付工程）','CommitStage（交付工程）'],
        [n('request','RequestStageDelta','事件','示例分页请求；交付工程中为项目函数。',0),
          n('valid','Is Valid Index','纯数据','验证目标阶段索引属于非空数组。',1,1),
          n('guard','Branch','分支流程','保护数组边界。',2),n('commit','CommitStage','函数','仅在合法索引时刷新视图。',3)],
        [exec('request','Then','guard'),data('request','Target Index','valid','Index'),
          data('valid','Return Value','guard','Condition'),exec('guard','True','commit'),
          data('request','Target Index','commit','Index')],
        [scenario('第一页 → 第二页',{size:3,current:0,delta:1}),scenario('末页继续下一页',{size:3,current:2,delta:1}),
          scenario('空数据',{size:0,current:0,delta:1})],
        ({show,enter,read},{size,current,delta})=>{
          const candidate=current+delta;
          show('request','模拟目标索引 '+candidate+'。');
          const valid=read('guard','Condition',()=>{
            const index=read('valid','Index',()=>candidate);
            return index>=0&&index<size;
          });
          enter('request','guard','不取模，不访问不存在的数据。');
          if(!valid){show('guard','False 保持当前状态。',size?'保持第 '+(current+1)+' 页':'空数据安全结束');return;}
          const index=read('commit','Index',()=>candidate);
          enter('guard','commit','统一提交显示状态。','奖励与条件均为第 '+(index+1)+' 页');
        }),
    ],
  };

  attach([health,door,healthUI,communication,season]);
})();
