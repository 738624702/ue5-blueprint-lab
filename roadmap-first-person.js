/* First Person · training arena, wave loop, and roguelite upgrades. */
(() => {
  'use strict';
  const {node:n,exec:e,data:d,relation:r,scenario:s,quiz,step} = window.BlueprintLessonDetails;
  const {docs,register} = window.BlueprintRoadmap;
  const event=(id,title,detail,x=0,y=0)=>n(id,title,'事件',detail,x,y);
  const pure=(id,title,detail,x,y=1)=>n(id,title,'纯数据',detail,x,y);
  const call=(id,title,detail,x,y=0)=>n(id,title,'函数',detail,x,y);
  const gate=(x,y=0)=>n('gate','分支（Branch）','分支流程','读取 Condition，选择一个执行出口。',x,y);
  const get=(slug,title,...path)=>docs(title,['构建游戏',...path],slug);
  const inputRef=get('enhanced-input-in-unreal-engine','增强输入（Enhanced Input）','输入','增强输入');
  const tracesRef=get('traces-in-unreal-engine---overview','追踪概述（Traces Overview）','碰撞','追踪');
  const modeRef=get('game-mode-and-game-state-in-unreal-engine','游戏模式与游戏状态（Game Mode and Game State）','Gameplay 框架','游戏模式与游戏状态');
  const saveRef=get('saving-and-loading-your-game-in-unreal-engine','保存和加载游戏（Saving and Loading Your Game）','Gameplay 框架','保存和加载游戏');
  const pressed=event('press','发射动作（IA_Fire）','示例采用 Started 单次发射。');

  const equip={
    level:'进阶',minutes:50,badge:'第 9 课 · 训练竞技场',
    description:'用骨骼插槽挂载自制练习道具，分离输入、冷却状态与本机镜头反馈。',
    outcome:'在单机 First Person 训练关持有虚构发射器；一次获准输入产生一次发射请求和镜头反馈。',
    premise:'用第一人称模板（First Person Template）的标准变体（None）创建练习工程并复制地图为 L_TrainingArena。使用自己的低模道具 BP_TrainingEmitter 和靶标。Lyra 示例游戏（Lyra Sample Game）仅作装备、动作与表现分离的架构参考，本课程采用独立蓝图。',
    concept:'骨骼网格体插槽（Skeletal Mesh Socket）确定道具相对手部的位置。增强输入（Enhanced Input）提交动作，组件检查状态，本机摄像机晃动（Camera Shake）作为表现。',
    flow:['骨骼插槽（Socket）','附加到组件（Attach Actor To Component）','单次发射与冷却','本机镜头反馈'],
    tags:['Socket','Set Timer by Event','Camera Shake'],
    officialDocs:[
      get('skeletal-mesh-sockets-in-unreal-engine','骨骼网格体插槽（Skeletal Mesh Sockets）','骨骼网格体','插槽'),
      get('camera-shakes-in-unreal-engine','摄像机晃动（Camera Shakes）','摄像机','摄像机抖动'),
      get('gameplay-timers-in-unreal-engine','Gameplay 计时器（Gameplay Timers）','Gameplay 框架','计时器'),
      inputRef,
    ],
    params:[['SocketName','TrainingGrip','示例手部插槽名称'],['Cooldown','0.25 s','演示状态门延时，单次计时器'],['IA_Fire','Boolean · Started','一次发射请求']],
    pitfalls:[['附件留在地上','检查使用的是实际显示的手部骨骼网格体、正确的 Socket，以及附加节点成功。'],['频繁按键穿过冷却','先关状态门，再通知发射，并且只用一个计时器恢复。'],['反馈造成晕动','镜头抖动短且弱，允许关闭，不能用摄像机表现决定实际命中。']],
    check:'装备后道具随手部移动。冷却未结束的按键被拒绝。禁用镜头震动后，同一获准请求仍进入第 10 课的命中逻辑。',
    microChallenge:quiz('松散地播放镜头震动，能证明一次发射已被规则接受吗？',['能，只要镜头动了','可以用动画结束决定冷却','不能，命中请求应来自成功的状态门，震动独立'],2,'装备、冷却、弹药先决定请求是否成立，表现可以按设置关闭。'),
    steps:[
      step('创建骨骼网格体插槽（Skeletal Mesh Socket）',
        '打开练习角色所用的第一人称手部骨骼网格体，或添加自己的手部网格体。展开骨架树（Skeleton Tree），在持握骨骼上添加插槽（Add Socket），命名 TrainingGrip；添加预览资产（Add Preview Asset）并对齐低模道具。若使用同骨架的另一网格体，要核对插槽保存在哪个资产。',
        '插槽是骨骼上的相对变换数据，附着预览没有蓝图执行线。附着后的道具跟着对应骨骼更新。',
        '选择实际绑定的 Mesh。有的角色同时有第一和第三人称网格体；两者的名称和 Socket 不保证一样。',
        ['Skeletal Mesh Socket','Does Socket Exist','Get Socket Transform'],
        [n('mesh','骨骼网格体（Skeletal Mesh）','组件','选实际显示的第一人称手部网格体。',0),
          pure('exists','插槽是否存在（Does Socket Exist）','检查名字 TrainingGrip。',1),
          pure('transform','获取插槽变换（Get Socket Transform）','读取当前插槽姿势。',2)],
        [d('mesh','Mesh','exists','Target'),d('mesh','Mesh','transform','Target')],
        [s('正确手部网格体',{exists:true}),s('错误 Mesh 或名字',{exists:false})],
        ({show,read},{exists})=>{
          show('mesh','检查装备前提。');read('exists','Target',()=> 'FirstPersonMesh');
          if(exists){read('transform','Target',()=> 'FirstPersonMesh');show('transform','使用 TrainingGrip。','可装备');}
          else show('exists','停止本次装备，修正网格体或插槽。','插槽无效');
        }),
      step('生成并附加练习道具',
        '在角色的本机练习装备事件，确认插槽存在、没有现存道具。生成 Actor（Spawn Actor from Class）BP_TrainingEmitter，检查有效性（Is Valid），再附加 Actor 到组件（Attach Actor To Component）：Target=生成对象，Parent=FirstPersonMesh，Socket Name=TrainingGrip。位置、旋转用贴合目标（Snap to Target），缩放保持世界（Keep World），保存实例引用。',
        '白线依次生成与附加；彩线将同一实例传给后续装备逻辑。插槽附着的是道具的根组件。',
        '养成检查 Spawn 返回值的习惯。道具网格若模拟物理，先停止模拟后再附加，避免位置跳动。',
        ['Spawn Actor from Class','Is Valid','Attach Actor To Component'],
        [event('equip','开始装备（EquipEmitter）','已检查插槽，且尚未持有。'),
          call('spawn','生成 Actor（Spawn Actor from Class）','类选 BP_TrainingEmitter。',1),
          call('attach','附加 Actor 到组件（Attach Actor To Component）','Parent=FirstPersonMesh；Socket=TrainingGrip。',2)],
        [e('equip','Then','spawn'),e('spawn','有效返回后','attach'),d('spawn','Return Value','attach','Target')],
        [s('首次装备',{spawned:true}),s('生成失败',{spawned:false})],
        ({show,enter,read},{spawned})=>{
          show('equip','开始装备。');enter('equip','spawn','检查是否生成实例。');
          if(!spawned){show('spawn','没有有效对象。','装备失败');return;}
          read('attach','Target',()=> 'BP_TrainingEmitter_01');
          enter('spawn','attach','使用根组件附加并保存引用。','已附加至 TrainingGrip');
        }),
      step('配置单次请求和冷却',
        '创建增强输入 IA_Fire（Boolean）并加入活动 IMC。Started 进入 TryFire：需要已装备且 bCoolingDown=false，未来同时检查弹药和换弹。成功先写 bCoolingDown=true，再派发 OnFireAccepted，并用按事件设置计时器（Set Timer by Event）在 0.25 秒后清门。失败不生成反馈。',
        '白线在同一请求中提交状态后再通知；布尔条件是数据。计时器到时有独立回调，避免用每帧事件（Event Tick）轮询。',
        '释放不会为单发重复派发。换地图或销毁组件时清理计时器；发射事件没有写入成功时不能扣弹。',
        ['IA_Fire','Branch','Set Timer by Event','Clear and Invalidate Timer by Handle'],
        [pressed,pure('ready','读取发射资格（CanFire）','有效装备且冷却结束。',0),gate(1),
          call('lock','写入冷却并派发（OnFireAccepted）','先锁状态。',2),
          call('timer','按事件设置计时器（Set Timer by Event）','0.25 秒后将 bCoolingDown 清 false。',3)],
        [e('press','Started','gate'),d('ready','Return Value','gate','Condition'),e('gate','True','lock'),e('lock','Then','timer')],
        [s('已经装备且冷却结束',{equipped:true}),s('冷却中再次按下',{equipped:true,cooling:true}),s('未装备',{equipped:false})],
        ({show,enter,read},{equipped,cooling})=>{
          show('press','收到请求。');const ready=read('gate','Condition',()=>equipped&&!cooling);enter('press','gate','检查状态。');
          if(!ready){show('gate','拒绝本次请求。',equipped?'冷却中':'未装备');return;}
          enter('gate','lock','派发一次获准请求。','发射一次');enter('lock','timer','安排冷却解除。','发射一次 · 冷却 0.25 秒');
        }),
      step('把摄像机抖动（Camera Shake）作为可关闭反馈',
        '创建摄像机抖动基础类（CameraShakeBase）蓝图，用短时低幅度的噪声抖动模式（Perlin Noise Camera Shake Pattern）。在获准发射后由本机 PlayerController 获取玩家摄像机管理器（Get Player Camera Manager）并调用开始摄像机晃动（Start Camera Shake）。设置关闭时跳过，仅保留射线与动画。',
        '白线允许或跳过表现，不更改已经成立的请求。彩线传抖动类和强度。',
        '本机抖动不参与追踪和物理值计算。先采样本次瞄准，再播放摄像机反馈。',
        ['CameraShakeBase','Get Player Camera Manager','Start Camera Shake','Branch'],
        [event('fired','获准发射（OnFireAccepted）','逻辑已经完成。'),
          pure('enabled','读取反馈设置（Get bCameraShakeEnabled）','本机偏好。',0),gate(1),
          call('shake','开始摄像机晃动（Start Camera Shake）','使用本机 Player Camera Manager。',2)],
        [e('fired','Then','gate'),d('enabled','Value','gate','Condition'),e('gate','True','shake')],
        [s('启用反馈',{enabled:true}),s('关闭反馈',{enabled:false})],
        ({show,enter,read},{enabled})=>{
          show('fired','保持已获准的请求。');const cue=read('gate','Condition',()=>enabled);enter('fired','gate','检查本机设置。');
          if(cue)enter('gate','shake','执行可选表现。','发射一次，播放镜头反馈');
          else show('gate','不调用表现。','发射一次，跳过镜头反馈');
        }),
    ],
  };

  const trace={
    level:'进阶',minutes:55,badge:'第 10 课 · 训练竞技场',
    description:'在虚构训练关用视线追踪识别目标分区，并分别处理积分判定和反馈。',
    outcome:'准星指向训练靶才计一次命中；墙先挡住时不加分，反馈贴花出现在实际命中表面。',
    premise:'沿用 L_TrainingArena 和第 9 课的 OnFireAccepted。创建自定义追踪通道 TrainingTrace，避免无关物体响应冲突。用自制的标记插片和颜色区分训练靶。',
    concept:'按通道进行线条追踪（Line Trace By Channel）返回第一个阻挡命中。拆分命中结果（Break Hit Result）提供表面和目标数据；游戏规则与贴花（Decal）表现单独处理。',
    flow:['准星起点和前方追踪','拆分命中并识别分区','应用虚构训练倍率','贴花与无命中反馈'],
    tags:['Line Trace By Channel','Break Hit Result','Spawn Decal at Location'],
    officialDocs:[tracesRef,
      get('using-a-single-line-trace-raycast-by-channel-in-unreal-engine','使用按通道进行的单条追踪（Using a Single Line Trace by Channel）','碰撞','单条追踪'),
      get('decal-materials-in-unreal-engine','贴花材质（Decal Materials）','材质','贴花材质'),
    ],
    params:[['TraceChannel','TrainingTrace','场景掩体和训练靶显式阻挡'],['Target.Core / Target.Shield','×2 / ×0.5','自制训练靶的虚构分区示例'],['Decal Life Span','2 s','限制场景临时反馈对象']],
    pitfalls:[['命中自己','把玩家和所持道具放到 Actors to Ignore。'],['墙后也加分','使用首个 Blocking Hit，且只接受实现训练靶接口的对象。'],['贴花盖到别处','使用 Impact Point 与 Impact Normal，选 Deferred Decal 材质和支持接收的表面。']],
    check:'对准开放训练靶得到一次事件；对准外壳得到不同分区值；墙挡住或射空时不加分。只在有表面时生成短时贴花。',
    microChallenge:quiz('遮挡物比训练靶更近，单条按通道追踪应如何结算？',['先给靶标加分再绘制墙反馈','将首个阻挡物视为真实命中，墙不触发靶标积分','把墙与靶都计入'],1,'单条通道追踪根据第一个阻挡命中选择结果。'),
    steps:[
      step('让获准的请求触发一次视线追踪',
        '在 OnFireAccepted 回调中，取摄像机世界位置（Get World Location）与前向向量（Get Forward Vector）。Start=位置，End=Start+Forward×调试距离。调用按通道进行线条追踪（Line Trace By Channel），Trace Channel=TrainingTrace；Actors to Ignore 加角色与装备。调试 Draw Debug Type 选 For One Frame。',
        '开火获准的白线触发一次追踪。起止点与忽略对象是彩线。未命中时 Return Value=false，停止命中路径。',
        '检查通道响应 Block 而非 Overlap。仅有可见模型不意味着已经添加碰撞。',
        ['Get World Location','Get Forward Vector','Line Trace By Channel','Branch'],
        [event('fired','获准发射（OnFireAccepted）','来自第 9 课。'),
          pure('view','读取视线（Camera Transform）','起点和指向由本机摄像机给出。',0),
          call('trace','按通道进行线条追踪（Line Trace By Channel）','TrainingTrace，忽略自身。',1),gate(2)],
        [e('fired','Then','trace'),d('view','Camera Location','trace','Start'),d('view','End','trace','End'),
          e('trace','Then','gate'),d('trace','Return Value','gate','Condition')],
        [s('训练靶位于射线上',{hit:'训练靶'}),s('墙挡在前面',{hit:'墙'}),s('完全射空',{hit:null})],
        ({show,enter,read},{hit})=>{
          show('fired','采样一次。');read('trace','Start',()=> 'Camera Location');read('trace','End',()=> 'Camera Location + Forward × Distance');
          enter('fired','trace','查找最先阻挡的表面。');read('gate','Condition',()=>Boolean(hit));
          enter('trace','gate','仅继续有效的命中。',hit?'首个阻挡：'+hit:'未命中');
        }),
      step('拆分命中结果（Break Hit Result）并读取目标分区',
        '拆分 Trace.Out Hit，取 Hit Actor、Hit Component、Impact Point 与 Impact Normal。给自制靶的核心插片碰撞组件加 Target.Core 标签，护罩加 Target.Shield。先验证 Hit Actor 实现 BPI_TrainingTarget，再对 Hit Component 调用组件含有标签（Component Has Tag），读取一项训练分区。',
        '白线控制是否评估对象。彩线传命中的具体组件和表面数据。用显式标签区分虚构靶标部位，不按模型外观猜测。',
        '组件标签和 Actor 标签入口不同。未分类的合法靶标回落到默认值；普通墙不进入靶标结算。',
        ['Break Hit Result','Does Implement Interface','Component Has Tag','Branch'],
        [event('hit','发现阻挡（OnTraceHit）','前一阶段证实命中。'),
          pure('split','拆分命中结果（Break Hit Result）','Hit Actor / Hit Component。',0),
          pure('has','组件含有标签（Component Has Tag）','检查训练分区标签。',1),
          call('apply','选择训练分区（ResolveTargetZone）','仅训练靶结果有效。',2)],
        [e('hit','Then','apply'),d('hit','HitResult','split','Hit'),d('split','Hit Component','has','Target'),
          d('has','Zone','apply','Zone')],
        [s('训练核心',{actor:'靶',zone:'Core'}),s('护罩',{actor:'靶',zone:'Shield'}),s('墙面',{actor:'墙',zone:'Default'})],
        ({show,enter,read},{actor,zone})=>{
          show('hit','检查 Actor 是否实现 BPI_TrainingTarget。');
          if(actor!=='靶'){show('hit','没有训练接口。','只有表面反馈');return;}
          const resolved=read('apply','Zone',()=>read('has','Target',()=>read('split','Hit',()=>zone)));
          enter('hit','apply','读当前命中的碰撞组件标签。','训练分区 '+resolved);
        }),
      step('向虚构靶标提交一次伤害和命中积分',
        '在训练靶的交互消息或应用伤害（Apply Damage）中明确唯一写入口。基础值为 10；在示例中核心分区倍率 2、护罩 0.5、其他 1。用乘法（Multiply）得到数值，再提交一次靶标命中通知，UI 或第 12 课规则用该通知统计；若选 Apply Damage，在 Event AnyDamage 处理状态，不再用接口扣第二次。',
        '白线抵达写入口时彩线提供本次倍率和结果。积分规则只监听已提交的命中事件。',
        '不要从贴花、HUD 或多个碰撞组件再次扣值。射空不触发这一写入口。',
        ['Multiply (Float)','Apply Damage','Event AnyDamage'],
        [event('resolved','训练分区已确定（OnZoneResolved）','仅在有效目标上触发。'),
          pure('scale','乘法（Multiply）','Base × 练习分区倍率。',1),
          call('damage','应用伤害（Apply Damage）','目标为虚构训练靶。',2)],
        [e('resolved','Then','damage'),d('resolved','Multiplier','scale','B'),d('scale','Return Value','damage','Base Damage')],
        [s('核心插片',{multiplier:2}),s('护罩插片',{multiplier:0.5}),s('普通分区',{multiplier:1})],
        ({show,enter,read},{multiplier})=>{
          show('resolved','确认靶标分区。');const value=read('damage','Base Damage',()=>10*read('scale','B',()=>multiplier));
          enter('resolved','damage','只通过唯一入口写入。','训练值 '+value);
        }),
      step('在实际命中表面生成短时贴花',
        '命中后使用拆分结果的 Impact Point 和 Impact Normal。用由 X 轴构造旋转（Make Rot from X）调整贴花投影轴，按材质与方向预览确定法线正负；调用在位置生成贴花（Spawn Decal at Location），Lifetime=2 秒。墙和靶可以使用不同的自制标记，但该分支不加分。',
        '白线只在确实有命中时创建表现；彩线传位置、法线与材质。UI 反馈与实际状态各自监听。',
        '如果贴花只在背面出现，检查投影朝向和 Receives Decals。多个命中时限制贴花寿命与数量。',
        ['Break Hit Result','Make Rot from X','Spawn Decal at Location'],
        [event('hit','表面命中（OnTraceHit）','只有阻挡命中才派发。'),
          pure('rotation','由 X 轴构造旋转（Make Rot from X）','朝向使用命中法线。',1),
          call('decal','在位置生成贴花（Spawn Decal at Location）','2 秒后清理。',2)],
        [e('hit','Then','decal'),d('hit','Impact Point','decal','Location'),d('hit','Impact Normal','rotation','X'),
          d('rotation','Return Value','decal','Rotation')],
        [s('墙的接触表面',{surface:'墙'}),s('靶标的接触表面',{surface:'训练靶'}),s('没有接触表面',{surface:null})],
        ({show,enter,read},{surface})=>{
          show('hit','读取可用表面。');if(!surface){show('hit','不创建没有位置的贴花。','没有贴花');return;}
          read('decal','Location',()=>surface+' 的命中点');
          read('decal','Rotation',()=>read('rotation','X',()=>surface+' 的法线'));
          enter('hit','decal','表现不写训练数据。',surface+'贴花 · 2 秒');
        }),
    ],
  };

  const enemy={
    level:'进阶',minutes:65,badge:'第 11 课 · 训练竞技场',
    description:'实现弹匣、备用弹药与换弹锁，再用导航和视觉感知驱动训练机器人。',
    outcome:'合法发射才扣弹，换弹完成才转移数量。机器人巡逻，看到玩家时追击，丢失时回到巡逻。',
    premise:'沿用第 9–10 课的虚构训练发射器。创建 BP_TrainingBot、BP_TrainingAIController 和两个训练巡逻点。以下示例采用单机蓝图，音画与移动速度为自定义演示。',
    concept:'弹药状态由装备逻辑统一写入；AI 控制器（AI Controller）处理关卡内行动。AI 感知组件（AI Perception Component）报告刺激，导航系统（Navigation System）执行路由。',
    flow:['开火门槛与弹量','换弹锁与定时完成','巡逻、路径失败与退避','视觉感知与返回巡逻'],
    tags:['AI Move To','AI Perception','NavMesh'],
    officialDocs:[
      get('basic-navigation-in-unreal-engine','基础导航（Basic Navigation）','AI','导航系统','基础导航'),
      get('ai-perception-in-unreal-engine','AI 感知（AI Perception）','AI','感知'),
      get('BlueprintAPI/AI/AIMoveTo','AI 移动到（AI Move To）','蓝图 API','AI'),
      get('gameplay-timers-in-unreal-engine','Gameplay 计时器（Gameplay Timers）','Gameplay 框架','计时器'),
    ],
    params:[['Capacity / InMagazine','6 / 0–6','弹匣容量与当前发数'],['Reserve','0 或正整数','转移弹药，不生成额外弹数'],['BotState','Patrol / Chase','丢失玩家后回到有效巡逻点']],
    pitfalls:[['换弹时仍能发射','在 TryFire 统一检查 bReloading。锁定在进入换弹时立即写入。'],['机器人原地不动','确认已由正确 AIController 控制，NavMesh 覆盖巡逻点并测试 On Fail。'],['失去视野还一直追','检查目标、Successfully Sensed 和过期策略。用有限的丢失计时器或显式清除目标。']],
    check:'用 2/8 换弹到 6/4；用 2/1 换弹到 3/0；换弹中连按发射无扣弹。机器人沿两点巡逻，玩家进入视野后追击，离开视野后停止追击并回到巡逻。',
    microChallenge:quiz('弹匣容量 6、当前 2、备用 1，换弹完成后应为多少？',['弹匣 6、备用 0','弹匣 3、备用 0','弹匣 2、备用 0'],1,'实际转移=min(容量−当前, 备用)=1。'),
    steps:[
      step('在统一发射入口验证弹量并扣除',
        '在 BP_TrainingEmitter 保存 Capacity=6、InMagazine=6、Reserve=18、bReloading=false。扩展第 9 课 TryFire：装备有效、非冷却、非换弹、InMagazine>0 才继续。先 Set InMagazine=InMagazine−1，再锁冷却并派发 OnAmmoChanged 与 OnFireAccepted。',
        '白线一次提交一次扣弹。布尔与弹量是彩线；只有成功写入才发出动画、追踪或 UI 更新。',
        '弹匣为空时给出换弹提示即可。不要在界面点击、射线结果或动画完成中再次扣弹。',
        ['Branch','Subtract (Integer)','Set InMagazine','Call OnAmmoChanged'],
        [pressed,pure('ready','读取弹药与动作状态（CanFire）','Ammo>0 且不在换弹、冷却。',0),gate(1),
          call('write','写入弹匣（Set InMagazine）','成功后只减 1。',2),
          call('emit','广播弹量（Call OnAmmoChanged）','通知 HUD，再继续获准发射。',3)],
        [e('press','Started','gate'),d('ready','Return Value','gate','Condition'),e('gate','True','write'),e('write','Then','emit')],
        [s('有弹且空闲',{ammo:3}),s('弹匣为空',{ammo:0}),s('正在换弹',{ammo:3,reloading:true}),s('冷却中',{ammo:2,cooling:true})],
        ({show,enter,read},state)=>{
          show('press','收到请求。');
          const can=read('gate','Condition',()=>state.ammo>0&&!state.reloading&&!state.cooling);
          enter('press','gate','发射和换弹检查同一状态。');
          if(!can){show('gate','安全退出。','当前弹匣 '+state.ammo);return;}
          enter('gate','write','减一并先存数值。');enter('write','emit','通知更新。','当前弹匣 '+(state.ammo-1));
        }),
      step('锁住换弹并在完成时原子转移弹量',
        '创建 IA_Reload（Boolean/R）。Started 在非换弹、InMagazine<Capacity 且 Reserve>0 时设置 bReloading=true，并启动一次按事件设置计时器（Set Timer by Event）。结束回调重新读取状态，Transfer=Min(Capacity−InMagazine,Reserve)，增加弹匣、扣除备用，都写好后才广播 OnAmmoChanged 并解除锁。',
        '启动和完成是不同白线。彩线只用于计算转移量；提交两份数据后再给 UI 一个一致快照。',
        '重复按 R 不能重复开计时器。切换装备或结束关卡时停在一个明确状态并清理 Timer Handle。',
        ['IA_Reload','Set Timer by Event','Min (Integer)','Set InMagazine','Set Reserve'],
        [event('reload','换弹动作（IA_Reload）','Started 先检查空间和储备。'),
          call('timer','按事件设置计时器（Set Timer by Event）','进入后先锁住换弹。',1),
          event('done','换弹完成（FinishReload）','定时回调。',2),
          pure('amount','最小值（Min (Integer)）','空位与备用弹量比较。',2),
          call('commit','提交弹量（CommitAmmoTransfer）','一次提交两份值并解除锁。',3)],
        [e('reload','Started','timer'),r('timer','时间到','done','回调'),e('done','Then','commit'),d('amount','Return Value','commit','Transfer')],
        [s('能装满',{ammo:2,reserve:8}),s('备用不足',{ammo:2,reserve:1}),s('已满',{ammo:6,reserve:8}),s('重复按键',{ammo:2,reserve:8,reloading:true})],
        ({show,enter,read},{ammo,reserve,reloading})=>{
          show('reload','检查换弹资格。');
          if(reloading||ammo>=6||reserve<=0){show('reload','不新开计时器。','当前 '+ammo+'/'+reserve);return;}
          enter('reload','timer','提交换弹锁。');enter('timer','done','回调到达。');
          const amount=read('commit','Transfer',()=>Math.min(6-ammo,reserve));
          enter('done','commit','同时提交两份弹量。','弹匣 '+(ammo+amount)+' / 备用 '+(reserve-amount));
        }),
      step('用 NavMesh 与 AI 移动到（AI Move To）实现巡逻',
        '给训练机器人设置 AI Controller Class，按生成方式开启 Auto Possess AI。在地图放导航网格边界体积（Nav Mesh Bounds Volume）覆盖地面和两个目标点，按 P 查看绿色区域。巡逻事件用 AI 移动到（AI Move To）走向当前目标；On Success 换另一个点，On Fail 经短时定时器再试或退到可行点。',
        '白线发起导航，结果回调走不同出口。彩线传受控 Pawn 与当前目标位置。',
        '目标要在可导航区域。On Fail 不立即同帧重入自身，先记录失败并退避。',
        ['AI Move To','Nav Mesh Bounds Volume','Set Timer by Event','Get Controlled Pawn'],
        [event('patrol','开始巡逻（StartPatrol）','仅当状态为 Patrol 执行。'),
          pure('point','读取巡逻点（Get Patrol Point）','使用可导航地点。',0),
          call('move','AI 移动到（AI Move To）','等待 On Success/On Fail。',1),
          call('next','推进巡逻索引（Advance Patrol Index）','切换到下一个点。',2),
          call('retry','延迟重试（Set Timer by Event）','处理路径失败。',2,1)],
        [e('patrol','Then','move'),d('point','Location','move','Destination'),e('move','On Success','next'),e('move','On Fail','retry')],
        [s('可以到达 B 点',{valid:true}),s('B 点离开导航网格',{valid:false})],
        ({show,enter,read},{valid})=>{
          show('patrol','准备导航。');read('move','Destination',()=> '巡逻点 B');enter('patrol','move','等待路径结果。');
          if(valid)enter('move','next','成功后换点。','下一巡逻点 A');
          else enter('move','retry','先退避，避免同帧循环。','路径失败 · 等待重试');
        }),
      step('用 AI 感知（AI Perception）切换巡逻与追击',
        '给 AI Controller 加 AI Perception，Senses Config 添加视觉感知（AISense Sight）。在目标感知更新事件（On Target Perception Updated）中拆分刺激（Break AIStimulus），过滤类型为玩家；Successfully Sensed 为 true 时保存目标并用 AI Move To 的 Target Actor 追踪，false 时取消当前路径，清理目标并回到巡逻。选用注册刺激源或正确配置感知阵营。',
        '感知事件自带白线与刺激数据。成功和丢失使用不同出口；确保只接受当前目标的失效通知。',
        '开了视觉但无事件时检查刺激源和 Detect Neutrals。玩家从视野丢失不表示已经销毁；需沿清理路径切回巡逻。',
        ['AI Perception','On Target Perception Updated','Break AIStimulus','AI Move To','Stop Movement'],
        [event('sense','目标感知更新（On Target Perception Updated）','只过滤到玩家的刺激。'),
          pure('split','拆分刺激（Break AIStimulus）','读取 Successfully Sensed。',0),gate(1),
          call('chase','AI 移动到（AI Move To）','Target Actor=玩家。',2),
          call('leave','停止移动（Stop Movement）','清除原目标并回到巡逻。',2,1)],
        [e('sense','Then','gate'),d('sense','Stimulus','split','AIStimulus'),d('split','Successfully Sensed','gate','Condition'),
          e('gate','True','chase'),e('gate','False','leave')],
        [s('检测到玩家',{player:true,seen:true}),s('失去当前玩家',{player:true,seen:false}),s('检测到其他训练道具',{player:false,seen:true})],
        ({show,enter,read},{player,seen})=>{
          show('sense','检查本次事件所属对象。');
          if(!player){show('sense','不是追踪对象。','维持当前巡逻');return;}
          const locked=read('gate','Condition',()=>read('split','AIStimulus',()=>seen));
          enter('sense','gate','根据 Successfully Sensed 选择状态。');
          if(locked)enter('gate','chase','保存玩家引用。','Chase');
          else enter('gate','leave','清理目标和当前路径。','Patrol');
        }),
    ],
  };

  const waves={
    level:'进阶',minutes:65,badge:'第 12 课 · 训练竞技场闭环',
    description:'统一波次、失败与胜利条件，用事件更新战斗 HUD 并持久保存训练纪录。',
    outcome:'从开始训练到多波完成或玩家生命归零，得到唯一结果，可在结果页重试，并能读回成绩。',
    premise:'沿用 L_TrainingArena、训练发射器、生命组件与训练机器人。创建 BP_TrainingMode 和 WBP_TrainingHUD；菜单、暂停与本机输入切换复用第 4 课。给本机玩家添加第 7 课式生命组件，或用本课的 100 HP 最小版本测试失败。',
    concept:'游戏模式（GameMode）拥有波次表、活跃对象集合与终态；用户界面（UMG）监听弹量和波次事件。Lyra 的分层是参考，练习使用蓝图本机实现。',
    flow:['生成波次并记录成功实例','清理事件去重和唯一结算','弹药、动态准星与击杀 HUD','保存成绩并重试'],
    tags:['Spawn Actor from Class','GameMode','Save Game to Slot'],
    officialDocs:[modeRef,saveRef,
      get('spawning-and-destroying-unreal-engine-actors','生成和销毁 Actor（Spawning and Destroying Actors）','Gameplay 框架','Actor 生命周期'),
      get('optimization-guidelines-for-umg-in-unreal-engine','UMG 优化指南（Optimization Guidelines for UMG）','用户界面','事件更新'),
    ],
    params:[['WaveSizes','[2, 3, 4]','每波投放的训练机器人计划数'],['ActiveBots','Actor Set','仅计成功生成并确认为本波的实例'],['ArenaRecord','完成波次，积分','档案 ArenaRecord / User Index 0']],
    pitfalls:[['生成失败后波次卡死','只记录有效实例，生成全失败时走显式错误或有限重试。'],['同一机器人计算两次','通过 ActiveBots 的唯一移除计算一次。旧波的回调直接忽略。'],['HUD 每帧重算全部控件','由 OnAmmoChanged、OnReticleStateChanged、OnWaveChanged 等事件更新对应字段。']],
    check:'三波走到唯一胜利，击杀数与实际完成的机器人相符。玩家先死亡时只判败并停止后续生成。进入结果页重试可清空本轮数据，重开应用仍能读取有效胜利纪录。',
    microChallenge:quiz('波次计划 3 只机器人，其中 1 只生成失败，清场应以什么判断？',['始终等待 3 次死亡通知','统计实际成功生成、仍活跃的实例，处理失败入口','每秒把剩余数减 1'],1,'只有实际加入本波集合的活跃对象能被清除。生成全失败需错误或者有限重试。'),
    steps:[
      step('根据波次表生成并登记训练对象',
        '在 BP_TrainingMode 放三个不同可用的 Target Point，配置 WaveSizes=[2,3,4]。StartWave 用有效波次索引读取数量；用有限循环（For Loop）迭代计划，对可用生成点调用生成 Actor（Spawn Actor from Class）。检查返回值（Is Valid）后才把 Actor 放入 ActiveBots。循环完成才允许检查波次结束。',
        '白线每次执行一次生成，彩线传配置与生成结果。流程运行中出现的失败不会产生虚假的活跃对象。',
        '如果全部生成失败，停在错误状态或有限重试。勿立即把空波次视为胜利，也不要任意开启下一波。',
        ['For Loop','Spawn Actor from Class','Is Valid','Add (Set)'],
        [event('start','开始波次（StartWave）','波次预先读取目标数量。'),
          n('loop','有限循环（For Loop）','分支流程','逐个处理生成位置。',1),
          call('spawn','生成 Actor（Spawn Actor from Class）','使用本波可用生成点。',2),
          call('add','登记本波对象（Add ActiveBots）','只加入有效实例。',3)],
        [e('start','Then','loop'),e('loop','Loop Body','spawn'),e('spawn','有效返回后','add'),d('spawn','Return Value','add','Item')],
        [s('两个生成成功',{spawn:[true,true]}),s('三计划一失败',{spawn:[true,false,true]}),s('全部位置被堵',{spawn:[false,false]})],
        ({show,enter,read},{spawn})=>{
          show('start','准备新波。');enter('start','loop','读取计划 '+spawn.length+'。');
          const active=new Set();
          spawn.forEach((ok,i)=>{
            enter('loop','spawn','尝试位置 '+(i+1)+'。');
            if(ok){const bot=read('add','Item',()=> '训练机器人 '+(i+1));active.add(bot);enter('spawn','add','记录实际对象。');}
          });
          show('loop','Completed 后评估结果。',active.size?'本波活跃 '+active.size:'生成全失败 · 等待处理');
        }),
      step('去重计数并提交唯一胜负',
        '机器人终止回调携带 BotRef、WaveId，只移除本波 ActiveBots 中仍存在的对象。成功移除才增加击杀数，最后一个离场后安排下一波；末波提交 Won。铺一个练习危险区：玩家进入 Box 触发 Apply Damage，角色 Event AnyDamage 把 100 HP 扣减并钳到 0；首次归零发 OnDeath 进入唯一的 Lost 分支。结果提交后清理计时器和监听。',
        '白线统一进入当前波次状态判断。彩线的对象标识与波次序号阻止重复、晚到或跨局通知。',
        '胜负只能从 Playing 进入终态。波次生成未结束前不要响应零存活判定；在失败后收到熟悉的 BotRef 仍应忽略。',
        ['Remove (Set)','Branch','Set Timer by Event','Set RunState','Apply Damage','Event AnyDamage'],
        [event('notice','训练对象已清除（OnBotResolved）','携带 BotRef 和 WaveId。'),
          pure('allowed','比较当前波次（IsCurrentActiveBot）','检查 Playing、WaveId 与集合。',0),gate(1),
          call('remove','移除集合项（Remove (Set)）','成功一次才增加击杀。',2),
          call('result','检查波次结束（EvaluateWaveEnd）','清空后选择下一波或胜利。',3),
          event('death','生命归零（OnDeath）','玩家首次归零。',0,2),
          call('lose','提交失败（Set RunState）','仅从 Playing 到 Lost。',2,2)],
        [e('notice','Then','gate'),d('allowed','Return Value','gate','Condition'),e('gate','True','remove'),e('remove','Then','result'),
          e('death','Then','lose')],
        [s('本波剩两只',{count:2,member:true}),s('最后一只且不是末波',{count:1,member:true}),
          s('清完最后一波',{count:1,member:true,last:true}),s('重复或旧波回调',{count:1,member:false}),s('本局已经失败',{count:1,member:true,finished:true}),
          s('玩家先归零',{death:true})],
        ({show,enter,read},{count,member,last,finished,death})=>{
          if(death){
            show('death','本局仍处于 Playing。');enter('death','lose','先提交终态，再让结果页和定时器收到通知。','失败');return;
          }
          show('notice','收到一个终止回调。');
          const eligible=read('gate','Condition',()=>member&&!finished);enter('notice','gate','先核对当前状态与对象。');
          if(!eligible){show('gate','丢弃晚到或重复的通知。','击杀数不变');return;}
          enter('gate','remove','按唯一对象删除并增加 1 击杀。');
          enter('remove','result','判断是否还有有效活动对象。',count>1?'本波剩 '+(count-1):last?'胜利':'开始下一波');
        }),
      step('用事件更新弹药、击杀和动态准星',
        'WBP_TrainingHUD 内创建弹量、当前波次、击杀文本与准星控件。创建后绑定 OnAmmoChanged、OnWaveChanged、OnKillsChanged，并首刷。根据飞行或奔跑状态改变、换弹和获准发射通知更新准星间距；短暂表现用 Widget Animation 恢复静息大小，不让动画改命中规则。',
        '白线由状态变化触发，彩线传弹匣/备用、波次与击杀数。准星只是提示状态，不决定精准度。',
        '停止使用 Tick 轮询全部字段。释放 Widget 时解除原发送者的订阅，重新显示时首刷。',
        ['Bind Event','SetText (Text)','Play Animation','Set Render Scale'],
        [event('ammo','弹量变化（OnAmmoChanged）','装备状态已提交。'),event('wave','波次快照（OnWaveChanged）','规则发出 Wave / Kills。',0,1),
          event('reticle','准星状态（OnReticleStateChanged）','本机表现通知。',0,2),
          call('textAmmo','设置文本（SetText (Text)）','更新弹量。',2),
          call('textWave','设置文本（SetText (Text)）','更新波次和击杀。',2,1),
          call('anim','播放动画（Play Animation）','准星移动或回到静息。',2,2)],
        [e('ammo','Then','textAmmo'),d('ammo','Magazine / Reserve','textAmmo','In Text'),e('wave','Then','textWave'),
          d('wave','Wave / Kills','textWave','In Text'),e('reticle','Then','anim')],
        [s('换弹提交',{kind:'ammo',mag:6,reserve:4}),s('波次更新',{kind:'wave',index:2,kills:2}),s('本机短暂准星反馈',{kind:'cue'})],
        ({show,enter,read},state)=>{
          if(state.kind==='ammo'){show('ammo','更新弹量。');const v=read('textAmmo','In Text',()=>state.mag+'/'+state.reserve);enter('ammo','textAmmo','只更新弹量字段。',v);return;}
          if(state.kind==='wave'){show('wave','收到规则快照。');const v=read('textWave','In Text',()=> '波次 '+state.index+' · 击杀 '+state.kills);enter('wave','textWave','更新规则显示。',v);return;}
          show('reticle','收到可关闭的表现。');enter('reticle','anim','播放后回到静息。','准星短暂扩大');
        }),
      step('保存竞技场纪录，测试失败与重开',
        '结果提交后，由本机规则协调器展示 WBP_TrainingResult。创建 BP_ArenaRecord，含 Version、BestWaves、BestScore；积分为击杀×10 加 max(0, floor(120−用时秒数))。胜利后比较完成波次数，再比较同波积分，仅更优时保存游戏到槽位（Save Game to Slot）ArenaRecord / 0。菜单从槽位加载游戏（Load Game from Slot）、转换类型验版本。重试用打开关卡（Open Level）进入 L_TrainingArena，重新初始化波次与弹药。',
        '结果的白线分出持久化和重试路径。彩线保存整数纪录，和活动机器人及其引用分离。',
        '按 Return Value 显示写入失败并保留先前成绩。不要让重试路径继承上一局的有效回调。',
        ['Create Save Game Object','Save Game to Slot','Load Game from Slot','Open Level'],
        [event('result','收到结算（OnRunResolved）','规则已写终态。'),
          pure('better','比较纪录（IsBetterArenaRecord）','先比完整波次，再比积分。',0),gate(1),
          call('save','保存游戏到槽位（Save Game to Slot）','ArenaRecord / 0。',2),
          event('retry','重试点击（On Clicked）','重新开始单机关。',0,2),call('open','打开关卡（Open Level）','进入 L_TrainingArena。',2,2)],
        [e('result','Then','gate'),d('better','Return Value','gate','Condition'),e('gate','True','save'),e('retry','Then','open')],
        [s('有效的新纪录',{won:true,waves:3,score:140,bestWaves:3,bestScore:130}),
          s('失败不覆写',{won:false,waves:2,score:90,bestWaves:3,bestScore:80}),
          s('有效胜利但写盘失败',{won:true,waves:3,score:150,bestWaves:3,bestScore:140,io:false}),
          s('结算后重试',{retry:true})],
        ({show,enter,read},state)=>{
          if(state.retry){show('retry','玩家选择重试。');enter('retry','open','重新初始化本轮。','返回训练竞技场');return;}
          show('result','取得本轮状态。');
          const valid=read('gate','Condition',()=>state.won&&(state.waves>state.bestWaves||state.waves===state.bestWaves&&state.score>state.bestScore));
          enter('result','gate','按规则比较历史成绩。');
          if(valid)enter('gate','save','依据写入结果显示状态。',state.io===false?'保存失败 · 保留旧档':'纪录 '+state.waves+' 波 / '+state.score+' 分');
          else show('gate','不写入。','保留旧档');
        }),
    ],
  };

  const hex={
    level:'进阶',minutes:80,badge:'第 21 课 · FPS 实战',
    description:'在波次间发放三选一强化。用稀有度和流派标签决定抽卡权重，用独立组件实现疾风步和雷霆一击。',
    outcome:'波次结束后暂停并发牌，玩家选择一张后叠加效果并恢复战斗。满层卡自动离池，衍生伤害不会重复触发海克斯。',
    premise:'沿用第 9–12 课的单机 First Person 竞技场、伤害入口与波次状态。以下用 BP_FPSPlayer 指代你的玩家角色蓝图。先用 H 键调通发牌，再接入波次之间的一次性结算事件。',
    concept:'PDA_HexData 配置卡牌，AC_HexManager 管理抽选、层数和流派，AC_HexEffectBase 子类处理效果，BP_FPSPlayer 发布战斗事件并重算角色属性。UMG 卡片只提交选择，管理器确认成功后才恢复战斗。',
    flow:['建立海克斯数据和事件总线','按流派加权并无放回抽取','暂停选牌、挂载组件、恢复输入','实现数值叠加与战斗事件触发'],
    tags:['Primary Data Asset','Gameplay Tag','Event Dispatcher','Add Component by Class','UMG'],
    officialDocs:[
      get('data-assets-in-unreal-engine','主数据资产（Primary Data Asset）','数据资产'),
      get('blueprint-editor-defaults-tab','读取类默认值（Get Class Defaults）','蓝图','类默认值'),
      get('using-gameplay-tags-in-unreal-engine','Gameplay Tags','Gameplay 框架','Gameplay Tags'),
      get('event-dispatchers-in-unreal-engine','事件分发器（Event Dispatchers）','蓝图','事件分发器'),
      get('creating-widgets-in-unreal-engine','创建控件与设置输入模式','UMG','创建控件'),
      {title:'动态添加组件（AddComponentByClass）',path:['API 参考','AActor','AddComponentByClass'],url:'https://dev.epicgames.com/documentation/en-us/unreal-engine/API/Runtime/Engine/AActor/AddComponentByClass?application_version=5.8',kind:'docs'},
    ],
    params:[
      ['E_HexRarity','枚举 · Silver / Gold / Prismatic','白银 60、黄金 30、棱镜 10。按单张候选牌计算基础权重'],
      ['S_HexDamageContext','蓝图结构体','BaseDamage（浮点）、HitLocation（向量）、HitActor（Actor 引用）、bIsHeadshot、bIsProcEffect（布尔）'],
      ['PDA_HexData','PrimaryDataAsset 子类','名称、描述、图标、Rarity、SynergyTags、MaxStacks、BaseMagnitude、EffectComponentClass'],
      ['AC_HexManager','ActorComponent','维护 AllHexPool、OwnedHexMap、OwnedSynergyTags。提供 RollHexChoices 和 SelectAndApplyHex'],
      ['AC_HexEffectBase','ActorComponent','持有 OwnerCharacter、Magnitude，经 InitializeHex 触发 OnHexActivated'],
      ['BP_FPSPlayer','角色蓝图','分发伤害、击杀、换弹事件。提供属性重算入口'],
      ['WBP_HexCard','子控件蓝图','SetupCard 刷新卡面。OnCardClicked(ClickedData) 通知弹窗'],
      ['WBP_HexSelection','弹窗控件蓝图','InitSelectionUI 绑定回调。HandleCardChosen 提交选牌并恢复战斗'],
    ],
    pitfalls:[
      ['组件激活时读取到默认值','动态挂载可能先进入 BeginPlay。BeginPlay 可缓存角色，管理器在挂载返回后显式调用 InitializeHex，写好 OwnerCharacter 和 Magnitude 后再派发一次 OnHexActivated。'],
      ['EffectComponentClass 接不上 Class 引脚','把它设为 AC_HexEffectBase 的紫色 Class Reference，并选择实际可创建的子类。组件实例通过 Add Component by Class 的返回值取得。'],
      ['InitSelectionUI 里无法添加 Custom Event','先在 Event Graph 建立 HandleCardChosen(ClickedData)，再在函数内用 Create Event 选中同签名回调。'],
      ['从白色执行线找不到 Get Player Controller','从图表空白处右键搜索 GameplayStatics 的纯节点，为 Create Widget 和输入设置提供同一个本地 PlayerController。控件里可用 Get Owning Player。'],
      ['暂停后卡片点不到','确认弹窗已入视口、输入为 UI Only、显示鼠标，并检查卡片启用状态与 Hit Test。按钮点击由 UMG 处理，卡片本身无需依赖暂停时的 Tick。'],
      ['落雷再次触发落雷','武器直接伤害写入 bIsProcEffect=false。落雷、导弹或溅射等衍生伤害统一写 true。事件触发型组件先用这一标记拦截，再处理触发条件。'],
    ],
    check:'在 PIE 中验证以下结果。三张候选各不相同。仅两张可选时只显示两张。卡池耗尽则继续战斗。双击只提交一层。选牌后恢复移动与瞄准。两层疾风步按基础值重算。雷霆一击只响应直接爆头。',
    microChallenge:quiz('动态创建的海克斯组件怎样确保拿到正确的 Magnitude？',['直接在 BeginPlay 使用默认值','等待一帧后读取','挂载返回后显式初始化，再触发 OnHexActivated'],2,'动态组件的 BeginPlay 可能已经执行。显式初始化确定属性写入和效果启动的先后顺序。'),
    steps:[
      step('定义数据资产、层数与战斗事件',
        '创建 E_HexRarity 和 S_HexDamageContext，再从 PrimaryDataAsset 创建 PDA_HexData。纯蓝图做法是为每张牌建数据型子蓝图（Data Only Blueprint），在 Class Defaults 填字段。从效果基类拖出 Class Reference 作为 EffectComponentClass，MaxStacks 至少填 1。把 AC_HexManager 挂到 BP_FPSPlayer，AllHexPool 使用 PDA_HexData 的类引用数组，OwnedHexMap 用同一类引用作为键、整数作为值。流派字段和 OwnedSynergyTags 都用 Gameplay Tag Container。读取卡牌类时用 Get Class Defaults。图标可用软纹理引用。如果所用版本没有暴露图标引脚，就在卡片内按卡牌类引用查图标映射。角色声明 ED_OnDealDamage(Context)、ED_OnKill 和 ED_OnReload。伤害经唯一入口结算后，广播同一份上下文。',
        '静态卡牌配置与每局状态分开存储。角色专注于战斗事件和属性入口，新海克斯通过增加数据和组件接入。',
        '在 Gameplay Tags 管理器登记标签。给疾风步配置移动标签、BaseMagnitude=0.20、MaxStacks=2。给雷霆一击配置闪电标签、MaxStacks=1。再配两张独立卡牌作为三选一和满层测试数据。',
        ['Primary Data Asset','Get Class Defaults','Gameplay Tag Container','Event Dispatcher'],
        [event('start','开始本局','角色已持有 AC_HexManager。'),
          pure('defaults','读取卡牌默认值（Get Class Defaults）','从数据型蓝图读取 MaxStacks、稀有度、标签和效果类。',0),
          call('pool','准备运行时卡池','类引用用作层数 Map 的键。',1)],
        [e('start','Then','pool'),d('defaults','MaxStacks','pool','上限')],
        [s('有效的疾风步数据',{maxStacks:2}),s('未配置效果类',{maxStacks:1,hasEffect:false})],
        ({show,enter,read},state)=>{
          show('start','读取已配置的卡牌。');
          const cap=read('pool','上限',()=>state.maxStacks);
          enter('start','pool','检查数据和效果类。',state.hasEffect===false?'跳过无效卡':'候选有效 · 上限 '+cap+' 层');
        }),
      step('过滤满层卡并按流派无放回抽取',
        '在 RollHexChoices 遍历 AllHexPool，跳过空类、无有效效果类、重复引用和已达 MaxStacks 的卡。遍历每张卡的 SynergyTags，对 OwnedSynergyTags 用 Has Tag（Exact Match=true）逐项统计交集。权重 = 稀有度基础权重 × (1 + 0.5 × 重合标签数)，例如黄金卡重合两项时权重为 60。创建 GetWeightedRandomIndex 函数。先求当前权重总和，抽取 0 到总和之间的随机浮点数，再从左到右返回累计权重首次大于随机值的索引。取到上界时回落至最后一个正权重索引，空池或总权重为零返回 -1。将抽中的牌加入 OutChoices，并从临时卡池和权重数组 Remove Index 同一索引。重复至多 3 次，池空立即停止。将 OutChoices 保存为本次 PendingChoices，供管理器核验提交。',
        '这里的 60/30/10 是每张卡的相对权重，实际稀有度概率还取决于各稀有度的候选数量。抽走一张后使用剩余权重重新计算。',
        '不要删除 AllHexPool 原始数据。展示候选卡不写层数，也不提前合并标签。0 张直接跳过，1–2 张仍开放选择。',
        ['Map Find','Has Tag','Random Float in Range','Remove Index','RollHexChoices','GetWeightedRandomIndex'],
        [event('roll','发牌请求（RollHexChoices）','测试从 H 进入，正式从波次结算进入。'),
          call('filter','过滤满层并计算权重','白银 / 黄金 / 棱镜的基础值分别为 60 / 30 / 10。',1),
          call('draw','累计权重抽取并移除索引','每次抽中后同步移除牌与权重。',2)],
        [e('roll','Then','filter'),e('filter','有效候选','draw'),d('filter','候选权重','draw','Weights')],
        [s('流派亲和度与三张去重',{rolls:[0.55,0.65,0.99]}),
          s('两张已满层，只剩两张',{rolls:[0,0],maxed:['疾风步','雷霆一击']}),
          s('全池已满层',{rolls:[],maxed:['疾风步','雷霆一击','护盾备份','能量回收']})],
        ({show,enter,read},{rolls,maxed=[]})=>{
          const pool=[
            {name:'疾风步',base:60,matches:1},{name:'雷霆一击',base:30,matches:2},
            {name:'护盾备份',base:30,matches:0},{name:'能量回收',base:10,matches:0},
          ].filter(card=>!maxed.includes(card.name));
          show('roll','收到一次发牌请求。');
          enter('roll','filter','移除满层卡。');
          if(!pool.length){show('filter','无牌可选，跳过弹窗。','0 张候选');return;}
          const weights=read('draw','Weights',()=>pool.map(card=>card.base*(1+0.5*card.matches)));
          const choices=[];
          for(const roll of rolls.slice(0,3)){
            if(!pool.length)break;
            const target=roll*weights.reduce((total,weight)=>total+weight,0);
            let cumulative=0;
            const found=weights.findIndex(weight=>(cumulative+=weight)>target);
            const index=found<0?weights.length-1:found;
            choices.push(pool.splice(index,1)[0].name);
            weights.splice(index,1);
          }
          enter('filter','draw','每张牌抽中后立即移除。',choices.length+' 张：'+choices.join('、'));
        }),
      step('接管输入、提交选牌并动态挂载组件',
        '在 BP_FPSPlayer 把测试 H（Pressed）和波次结算连到同一个发牌入口。已有弹窗时跳过。RollHexChoices 返回有牌时，Create Widget（Owning Player 接本地控制器）→ InitSelectionUI → Add to Viewport → Set Game Paused(true) → Set Input Mode UI Only → Set Show Mouse Cursor(true)。InitSelectionUI 保存 HexManagerRef，遍历 Card_0、Card_1、Card_2，仅为有效索引调用 SetupCard 填名称、描述与图标。隐藏其余卡片。每张卡通过 Bind Event to OnCardClicked + Create Event 绑定 Event Graph 的 HandleCardChosen(ClickedData)。Btn_Select.OnClicked 调用 OnCardClicked(CardHexData)，由弹窗先禁用按钮、锁定本次提交，再调用 SelectAndApplyHex。管理器重查 PendingChoices 和层数，Add Component by Class 的 Target 接玩家、Class 接 EffectComponentClass。转换返回值为 AC_HexEffectBase 后调用 InitializeHex(OwnerCharacter, BaseMagnitude)，成功才更新层数、合并标签并清空 PendingChoices。成功返回后 Remove from Parent → Set Game Paused(false) → Set Input Mode Game Only → Set Show Mouse Cursor(false)，并清空弹窗引用。组件创建或初始化失败则丢弃未生效组件，维持弹窗，解除点击锁供重试。',
        '先应用，再提交拥有状态。每个成功选择挂载一个效果实例，叠层按卡牌数据计数。UI 仅提交候选并响应成功或失败。',
        '确保 Create Widget 和 Set Game Paused 成功才交接输入。打开失败时清理本次候选和弹窗。正式流程在波次之间调用，下一波由此次成功或空池跳过路径继续。防止重复结算重复发牌。',
        ['Create Widget','Bind Event to OnCardClicked','Create Event','Set Game Paused','Set Input Mode UI Only','Add Component by Class','Set Input Mode Game Only'],
        [event('open','波次结算 / H 键','RollHexChoices 至少返回一张候选。'),
          call('widget','创建并显示选择弹窗','InitSelectionUI 后暂停，输入切换到 UI Only。',1),
          event('chosen','选牌回调（HandleCardChosen）','点击先锁定本次提交。',1,1),
          call('add','动态挂载组件（Add Component by Class）','先初始化，再写拥有层数与流派标签。',2,1),
          call('resume','关闭弹窗并恢复战斗','解除暂停，切回 Game Only 并隐藏鼠标。',3,1)],
        [e('open','Then','widget'),r('widget','OnCardClicked','chosen','委托回调'),e('chosen','有效提交','add'),e('add','成功','resume')],
        [s('选牌成功',{valid:true,created:true}),s('双击同一卡片',{valid:true,created:true,repeat:true}),
          s('组件挂载失败',{valid:true,created:false}),s('点击过期卡片',{valid:false})],
        ({show,enter},{valid,created,repeat})=>{
          show('open','进入波次间奖励。');
          enter('open','widget','建立本轮候选和 UI 输入。','暂停 · UI Only');
          enter('widget','chosen','校验本轮提交。');
          if(!valid){show('chosen','候选无效，拒绝提交。','仍在选牌');return;}
          enter('chosen','add','尝试创建并初始化效果。');
          if(!created){show('add','恢复可点击状态，层数未变。','仍在选牌');return;}
          enter('add','resume',repeat?'首次点击已关闭弹窗，第二次提交被拦截。':'写入一层后恢复输入。','新增 1 层 · Game Only');
        }),
      step('实现疾风步、雷霆一击与防递归',
        '在 AC_HexEffectBase 的 BeginPlay 通过 Get Owner 验证 BP_FPSPlayer，激活留给显式初始化函数。InitializeHex 写入 OwnerCharacter、Magnitude 并用 bInitialized 保护单次启动，然后调用可在子类覆写的 OnHexActivated。疾风步在激活时把 Magnitude 加进 WalkSpeed_PercentBonus。RecalculateMoveSpeed 汇总固定值和百分比数组，将 (BaseWalkSpeed + Sum(Flat)) × (1 + Sum(Percent)) 写入 Character Movement 的 Max Walk Speed。雷霆一击在激活时绑定 ED_OnDealDamage，Break S_HexDamageContext 后只让 bIsHeadshot=true 且 bIsProcEffect=false 通过。以 HitLocation 在游戏内播放落雷效果，找附近符合条件的虚构敌人，每个目标只结算一次。为每个衍生目标构造自己的 S_HexDamageContext，先写 bIsProcEffect=true、bIsHeadshot=false，再走同一个伤害入口。组件退出时解除自己的事件绑定。若项目支持移除增益，按组件实例记录并移除对应加成后重算。',
        '疾风步保存各层贡献并从基础速度重算。雷霆一击检查伤害来源，额外伤害仍能统一广播，但不会再次触发落雷。',
        '用基础移速 600 验证，第一层 +20% 得 720，两层得 840。直接爆头触发一次，普通命中以及明确带有衍生标记的爆头都应被拦截。',
        ['BeginPlay','RecalculateMoveSpeed','Set Max Walk Speed','Bind Event to ED_OnDealDamage','Break S_HexDamageContext','Branch'],
        [event('activated','效果已激活（OnHexActivated）','初始化完成后，该实例只进入一次。'),
          call('speed','重算移速（RecalculateMoveSpeed）','以基础值与所有生效加成为输入。',1),
          event('hit','伤害广播（ED_OnDealDamage）','广播本次伤害及来源。',0,1),
          pure('context','拆分伤害上下文（Break S_HexDamageContext）','读取爆头与衍生标记。',1,1),
          gate(2,1),call('proc','生成落雷并提交衍生伤害','提交前设置 bIsProcEffect=true。',3,1)],
        [e('activated','数值型','speed'),e('hit','Then','gate'),d('context','直接爆头','gate','Condition'),e('gate','True','proc')],
        [s('两层疾风步',{bonuses:[0.2,0.2]}),s('武器直接爆头',{headshot:true,proc:false}),
          s('普通命中',{headshot:false,proc:false}),s('衍生伤害带爆头标记',{headshot:true,proc:true})],
        ({show,enter,read},{bonuses,headshot,proc})=>{
          if(bonuses){
            show('activated','应用百分比加成。');
            const percent=bonuses.reduce((sum,bonus)=>sum+bonus,0);
            enter('activated','speed','两层分别贡献 20%。',Math.round(600*(1+percent))+' cm/s');
            return;
          }
          show('hit','读取本次伤害上下文。');
          const allowed=read('gate','Condition',()=>headshot&&!proc);
          enter('hit','gate','只接受直接爆头。');
          if(allowed)enter('gate','proc','新上下文标记为衍生。','触发 1 次落雷');
          else show('gate',proc?'已标记为衍生伤害。':'普通命中。','未触发落雷');
        }),
    ],
  };

  register('first-person',[equip,trace,enemy,waves,hex]);
})();
