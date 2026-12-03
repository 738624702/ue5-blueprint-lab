/* Courses 13–16 · Side Scroller · a timed platform course. */
(() => {
  'use strict';
  const {node:n,exec:e,data:d,relation:r,scenario:s,quiz,step} = window.BlueprintLessonDetails;
  const {docs,register} = window.BlueprintRoadmap;
  const event=(id,name,detail,x=0,y=0)=>n(id,name,'事件',detail,x,y);
  const pure=(id,name,detail,x,y=1)=>n(id,name,'纯数据',detail,x,y);
  const call=(id,name,detail,x,y=0)=>n(id,name,'函数',detail,x,y);
  const gate=(x,y=0)=>n('gate','分支（Branch）','分支流程','检查 Condition 并选择一个执行出口。',x,y);
  const ref=(title,slug,...path)=>docs(title,['构建游戏',...path],slug);
  const launchRef=ref('发射角色（Launch Character）','BlueprintAPI/Character/LaunchCharacter','蓝图 API','角色');
  const moveRef={
    title:'角色移动组件（UCharacterMovementComponent）',
    path:['API 参考','Engine','UCharacterMovementComponent'],
    url:'https://dev.epicgames.com/documentation/unreal-engine/API/Runtime/Engine/UCharacterMovementComponent?application_version=5.8',
    kind:'docs',
  };
  const modeRef=ref('游戏模式与游戏状态（Game Mode and Game State）','game-mode-and-game-state-in-unreal-engine','Gameplay 框架','游戏模式与游戏状态');
  const clockRef=ref('Gameplay 定时器（Gameplay Timers）','gameplay-timers-in-unreal-engine','Gameplay 框架','定时器');
  const saveRef=ref('保存和加载游戏（Saving and Loading Your Game）','saving-and-loading-your-game-in-unreal-engine','Gameplay 框架','存档与读档');

  const jump={
    level:'初级',minutes:45,badge:'第 13 课 · 横向闯关',
    description:'用平面约束、下落重力和一次性土狼时间调出可控的跳跃。',
    outcome:'角色能沿横向关卡移动，上升与下落手感可分别调节，走出平台后有一次短暂的补跳机会。',
    premise:'在新建游戏中选择第三人称模板（Third Person Template）的横向卷轴变体（Side Scroller）。如果本机版本没有这个变体，使用基础第三人称模板，先配置固定相机、移动输入和移动平面。复制地图为 L_SideTrial。',
    concept:'角色移动组件（Character Movement Component）负责重力、移动模式和空气控制。土狼时间（Coyote Time）是本课自定义的离地宽限窗口，依赖单次消费状态。',
    flow:['平面移动与固定相机','按下跳跃（Jump）','下落重力比例（Gravity Scale）','土狼时间（Coyote Time）'],
    tags:['Jump','Gravity Scale','Launch Character'],
    officialDocs:[moveRef,launchRef,
      ref('增强输入（Enhanced Input）','enhanced-input-in-unreal-engine','输入','增强输入'),
      ref('移动组件（Movement Components）','movement-components-in-unreal-engine','Gameplay 框架','移动组件'),
    ],
    params:[['Plane Constraint','X–Z 平面 / 法向量为 Y','示例世界轴，按本机地图验证'],['Gravity Scale','上升 1.0 / 下落 2.0','只在对应阶段写一次'],['Air Control / Coyote Window','0.35 / 0.10 s','示例起点，允许按关卡调优']],
    pitfalls:[['角色可离开横向赛道','打开 Constrain to Plane，并确认实际关卡轴向。'],['落地后仍保持高重力','恢复原值；用移动模式切换验证重置时机。'],['跳一次之后还能在空中补跳','正常 Jump 之前也要消费窗口；仅 Walking→Falling 的步行离地可建立窗口。']],
    check:'按短跳和长跳各一次；在斜坡、台阶边、移动平台上反复测试。下落更快且落地恢复；走离后 0.08 秒可补跳，0.12 秒不能补跳。',
    microChallenge:quiz('为什么正常起跳也要记录 bJumpConsumed？',['为所有跳跃开启二段跳','防止 Jump 导致 Falling 后又开启离地宽限','让重力一直翻倍'],1,'普通起跳也会离地；消费标记让土狼窗口只允许真正的走落补跳。'),
    steps:[
      step('核对平面约束与空气控制（Air Control）',
        '在模板角色的角色移动组件（Character Movement Component）检查平面约束（Plane Constraint）。练习沿 X 水平、Z 竖直，约束法向量 Y。保留侧面固定 Camera，调空气控制（Air Control）到 0.35，确认 IA_Move 只送 X 方向。若模板本身的世界轴不同，先跟模板轴对齐再改值。',
        '平面约束和组件配置是数据；输入白线只负责提交移动意图。约束阻止角色沿场景深度漂移。',
        '先用一个走廊测相机和角色的坐标方向，再逐步加平台。不要把角色 Plane Constraint 的法向量和镜头左/右混在一起。',
        ['Character Movement','Set Plane Constraint Normal','Add Movement Input','Air Control'],
        [event('input','移动动作（IA_Move）','按住左右提交输入。'),
          pure('axis','移动方向（World Direction）','目标是 X–Z 平面。',0),
          call('move','添加移动输入（Add Movement Input）','组件应用平面约束。',1)],
        [e('input','Triggered','move'),d('axis','Direction','move','World Direction')],
        [s('沿 X 轴移动',{x:1,y:0}),s('附带深度偏移',{x:1,y:0.5})],
        ({show,enter,read},{x,y})=>{
          show('input','采样输入向量。');const dir=read('move','World Direction',()=>[x,y,0]);
          enter('input','move','约束拒绝 Y 深度偏移。','平面方向 ('+dir[0]+', 0, 0)');
        }),
      step('用增强输入支撑短按和长按跳跃',
        '在角色事件图表（Event Graph）找 IA_Jump，增强输入（Enhanced Input）的 Started 白线接跳跃（Jump）；Completed 与 Canceled 都接停止跳跃（Stop Jumping）。类默认值（Class Defaults）先设 Jump Max Count=1，若要观察持续按压差异，可设短的 Jump Max Hold Time 并实测。',
        '白线发出一次起跳请求或解除保持；实际速度与按压时长由 Character 状态提供。按键释放不会直接切回地面。',
        '同一动作不要同时把 Triggered 接到 Jump。先测 Jump，再加入土狼时间，留出回归基线。',
        ['IA_Jump','Jump','Stop Jumping','Jump Max Hold Time'],
        [event('jump','跳跃输入（IA_Jump）','开始、结束或取消。'),
          call('takeoff','跳跃（Jump）','请求地面起跳。',1),
          call('release','停止跳跃（Stop Jumping）','结束按键保持。',1,1)],
        [e('jump','Started','takeoff'),e('jump','Completed','release'),e('jump','Canceled','release')],
        [s('按下',{pin:'Started'}),s('正常释放',{pin:'Completed'}),s('动作取消',{pin:'Canceled'})],
        ({show,enter},{pin})=>{
          show('jump',pin+' 白线。');
          enter('jump',pin==='Started'?'takeoff':'release','沿输入状态执行。',pin==='Started'?'发起地面跳跃':'清除跳跃保持',{pin});
        }),
      step('只在下落时增加重力比例（Gravity Scale）',
        '从角色移动组件拖出是否下落（Is Falling）。获取速度（Get Velocity）拆分 Z，条件为 Is Falling 且 Z<0。空中用受控检查读取阶段，速度第一次越过零时把 Gravity Scale 写为 2.0，起跳与落地恢复默认值。可在角色的移动模式切换（Event On Movement Mode Changed）停掉空中检查。',
        '彩线给出移动模式与 Z 速度。分支（Branch）白线只在阶段变化时写入，下降和上升不是两套引擎状态。',
        'On Landed 当帧仍可能处于 Falling。恢复逻辑可挂到实际新模式，防止下落标记残留；不要每帧不加判断地重写变量。',
        ['Is Falling','Get Velocity','Branch','Set Gravity Scale','Event On Movement Mode Changed'],
        [event('check','检查空中阶段（UpdateAirPhase）','只在空中阶段检查，落地也执行复位。'),
          pure('down','比较状态（Is Falling AND Z<0）','读取是否空中与 Z 速度。',0),gate(1),
          call('heavy','设置重力比例（Set Gravity Scale）','进入下落用 2.0。',2),
          call('base','恢复重力（Set Gravity Scale）','上升和地面用默认值。',2,1)],
        [e('check','Then','gate'),d('down','Result','gate','Condition'),e('gate','True','heavy'),e('gate','False','base')],
        [s('向上',{air:true,z:100}),s('正在下落',{air:true,z:-90}),s('已经落地',{air:false,z:0})],
        ({show,enter,read},{air,z})=>{
          show('check','读取此时移动状态。');const down=read('gate','Condition',()=>air&&z<0);enter('check','gate','判断下落阶段。');
          enter('gate',down?'heavy':'base','仅在与前一档不同的时候写值。','Gravity Scale = '+(down?'2.0':'1.0'));
        }),
      step('为走出平台加入一次性土狼时间',
        '维护 bJumpConsumed 和 GraceUntil。在 Walking→Falling 且未主动跳跃时，GraceUntil=游戏时间秒数（Get Game Time in Seconds）+0.10。按跳时先看是否着地，着地先设 bJumpConsumed 再 Jump；空中仅在尚未消费且当前时间≤GraceUntil 时，先消费，再发射角色（Launch Character），仅覆盖 Z 速度。回到 Walking 时清零标记和期限。',
        '开始、离地和重置各有白线。时间窗口和 bJumpConsumed 决定当前请求可否执行。Launch Character 是显式的宽限跳，不依赖引擎内置二段跳。',
        '在 BeginPlay 将 GraceUntil 初始化为过期值。走离后连续按两次只允许第一次；被外力弹起应同时消费或关闭宽限状态。',
        ['Event On Movement Mode Changed','Get Game Time in Seconds','Jump','Launch Character','Branch'],
        [event('request','跳跃请求（IA_Jump Started）','地面交给 Jump，空中评估宽限。'),
          pure('grace','读取宽限（Get Game Time in Seconds）','允许时限为 0.10 秒且不能已消费。',0),
          gate(1),call('launch','发射角色（Launch Character）','消费后仅覆盖 Z。',2)],
        [e('request','Then','gate'),d('grace','Inside Grace','gate','Condition'),e('gate','True','launch')],
        [s('走落 0.08 秒',{elapsed:0.08,armed:true}),s('走落 0.12 秒',{elapsed:0.12,armed:true}),
          s('已经用掉一次',{elapsed:0.04,armed:true,used:true}),s('普通跳跃后',{elapsed:0.04,armed:false,used:true})],
        ({show,enter,read},{elapsed,armed,used})=>{
          show('request','当前为空中，对照宽限。');const valid=read('gate','Condition',()=>armed&&!used&&elapsed>=0&&elapsed<=0.10);
          enter('request','gate','检查窗口与消费状态。');
          if(valid)enter('gate','launch','先消费机会，再改变 Z 速度。','宽限跳成功');
          else show('gate','不再发起起跳。','宽限跳被拒绝');
        }),
    ],
  };

  const hazards={
    level:'初级',minutes:50,badge:'第 14 课 · 横向闯关',
    description:'制作往复平台、弹簧跳板和训练陷阱，用固定的关卡测试路径调试。',
    outcome:'角色可乘移动平台、被跳板弹到下一层，碰到致命训练触发区时进入同一死亡请求。',
    premise:'在 L_SideTrial 另存布局副本。用自己的方块做移动平台 BP_MovingPlatform、跳板 BP_SpringPad 和危险触发区 BP_TrialHazard。',
    concept:'时间轴（Timeline）驱动沿平面的安全路线，盒形碰撞（Box Collision）触发跳板或陷阱。角色速度和死亡只由明确的规则入口修改。',
    flow:['确定平台参考空间','用时间轴往复移动','弹簧跳板（Launch Character）','向同一生命规则派发危险触发'],
    tags:['Timeline','Set Relative Location','Launch Character'],
    officialDocs:[launchRef,
      ref('创建时间轴（Creating Timelines）','creating-timelines-in-unreal-engine','蓝图可视化脚本','时间轴'),
      ref('事件（Events）','events-in-unreal-engine','蓝图可视化脚本','事件'),
    ],
    params:[['Platform Start / End','0 → 450 cm','示例在自身局部 X 轴'],['TravelTime','2 s 单程','使用浮点轨道 Alpha'],['Pad Launch','Z=850（示例）','Z Override=true，XY Override=false']],
    pitfalls:[['一运行路径就漂移','局部 Start/End 都相对根组件；不要将当前位置每帧当作新的起点。'],['角色站不上去','平台网格保持 Movable 和能阻挡 Pawn 的碰撞。测试 Character 能否 Step Up。'],['一脚踩陷阱扣数次','只让玩家胶囊触发，死亡由同一规则门去重。']],
    check:'在平台端点和途中跳上再跳下；跳板每次给一致 Z 起速；普通道具进入陷阱不触发玩家死亡，角色进入后只通知一次。',
    microChallenge:quiz('用时间轴 Alpha 驱动平台位置时，A 与 B 应如何设置？',['每帧把当前位置当 A，终点当 B','固定并处于同一个坐标空间','A 用世界坐标，B 用相对坐标'],1,'两端固定且同空间时，中点和终点才稳定可复现。'),
    steps:[
      step('确定移动平台父子结构与坐标空间',
        '新建 BP_MovingPlatform。根用场景组件（Scene Component），平台静态网格体（Static Mesh）作为子组件并设可移动（Movable）。在 Details 给目标位置设相对点 Vector(450,0,0)，起点取子组件初始相对位置，编译后放进 L_SideTrial。',
        '父子附着为引擎关系，移动数据以同一平台根组件为基准。即使整个平台转向，局部路线仍一致。',
        '用固定 Scene 根与 Movable 子平台，别在蓝图中一边读世界坐标一边写相对坐标。',
        ['Scene Component','Static Mesh','Get Relative Location','Set Relative Location'],
        [n('root','场景组件（Scene Component）','组件','平台的局部参考系。',0),
          n('deck','静态网格体（Static Mesh）','组件','Movable、可承载玩家。',1)],
        [r('root','父组件','deck','相对位置')],
        [s('局部起点',{progress:0}),s('局部终点',{progress:1})],
        ({show,enter},{progress})=>{show('root','保持平台根组件的空间。');enter('root','deck','位置由局部偏移得到。','相对 X '+450*progress+' cm');}),
      step('用时间轴（Timeline）完成去回两程',
        '在平台 Event BeginPlay 接时间轴 Play。Float Alpha 从 0→1，Update 接设置相对位置（Set Relative Location），局部位置由向量线性插值（Lerp (Vector)）给出。Finished 后依据时间轴 Direction 切换 Reverse 或 Play。Looping 留空，由 Finished 负责反向。',
        '每个 Update 的白线应用一次位置；彩线传 Alpha。Finished 只决定下一程方向，平台不会瞬移回起点。',
        '反向不要用 Play from Start。用明确的方向条件；若触发机关控制，可使用独立 Start/Stop 指令而非全局 Tick。',
        ['Add Timeline','Lerp (Vector)','Set Relative Location','Switch on ETimelineDirection'],
        [event('start','事件开始运行（Event BeginPlay）','场景启动。'),
          call('time','时间轴（PlatformTimeline）','Update 输出 Alpha。',1),
          pure('calc','向量线性插值（Lerp (Vector)）','固定局部端点。',1),
          call('move','设置相对位置（Set Relative Location）','Target=平台网格体。',2)],
        [e('start','Then','time','Play'),e('time','Update','move'),d('time','Alpha','calc','Alpha'),d('calc','Return Value','move','New Location')],
        [s('正向',{samples:[0,0.5,1]}),s('反向',{samples:[1,0.5,0]})],
        ({show,enter,read},{samples})=>{
          show('start','启动按时间计算的位置更新。');enter('start','time','沿当前方向。');
          for(const alpha of samples){
            const x=read('move','New Location',()=>450*read('calc','Alpha',()=>alpha));
            enter('time','move','Update 应用局部位置。','平台 X = '+x+' cm');
          }
        }),
      step('制作只影响玩家的弹簧跳板',
        '在 BP_SpringPad 的 Box 中添加组件开始重叠事件（On Component Begin Overlap）。检查是关卡当前玩家胶囊，获取 BP_SideCharacter 引用。调用发射角色（Launch Character），速度 Z=850，开启 Z Override，关闭 XY Override，消耗土狼窗口。',
        '重叠白线进门槛，彩线传玩家实例和向上的速度。Z 覆盖让落下时也使用同一上抛速度，横向惯性保留。',
        '忽略从边缘碰撞进来的非角色附属组件。重叠面若太高会提前弹起，先看碰撞可视化。',
        ['On Component Begin Overlap','Launch Character','Branch'],
        [event('hit','组件开始重叠（On Component Begin Overlap）','先过滤玩家。'),gate(1),
          call('launch','发射角色（Launch Character）','Z Override=true，XY Override=false。',2)],
        [e('hit','Out','gate'),e('gate','True','launch'),d('hit','Other Actor','launch','Target')],
        [s('玩家踩板',{player:true}),s('掉落物触碰',{player:false})],
        ({show,enter,read},{player})=>{
          show('hit','处理触发来源。');enter('hit','gate','只接收玩家。');
          if(player){read('launch','Target',()=> 'BP_SideCharacter');enter('gate','launch','首个合法接触生效。','上抛：Z = 850');}
          else show('gate','跳过非玩家。','未弹起');
        }),
      step('让危险触发区只发一次失败请求',
        '尖刺或坠落坑使用自制可见标识与 Box。对玩家胶囊重叠后调用模式的 RequestRespawn(Reason)，或者复用第 7 课生命组件的死亡通知二选一。本路线使用直接请求，统一由 BP_SideMode 判断是否正处于 Playing 且还未开始重生。',
        '危险区只发白线请求和原因；角色的位置和剩余生命由规则统一维护。触发器不自行销毁玩家。',
        '用 Begin Overlap 处理离散接触。调试 Box 的响应，避免角色附属组件重复进入。锁由下一课接收端维护。',
        ['On Component Begin Overlap','Branch','RequestRespawn'],
        [event('hit','组件开始重叠（On Component Begin Overlap）','仅接受危险区上的玩家。'),
          gate(1),call('push','请求重生（RequestRespawn）','自定义模式入口。',2)],
        [e('hit','Out','gate'),e('gate','True','push')],
        [s('玩家碰陷阱',{valid:true}),s('普通道具越界',{valid:false})],
        ({show,enter},{valid})=>{
          show('hit','收到重叠。');enter('hit','gate','确认玩家资格。');
          if(valid)enter('gate','push','只提交统一请求。','原因：陷阱');
          else show('gate','拒绝非玩家请求。','生命未改变');
        }),
    ],
  };

  const checkpoint={
    level:'进阶',minutes:50,badge:'第 15 课 · 横向闯关',
    description:'保存安全的检查点变换、统一掉落请求，在重生时保留金币和计时。',
    outcome:'深渊或陷阱触发一次生命扣除，返回到最近有效检查点；耗尽生命后只出现一次失败结果。',
    premise:'沿用 L_SideTrial、BP_TrialHazard 和 BP_SideCharacter。用 BP_SideMode 维护 CheckpointTransform、RunState 和剩余生命。将兜底触发区放在世界 Kill Z 上方。',
    concept:'检查点（Checkpoint）保存可重建的变换（Transform）；重生（Respawn）复位角色本身，游戏模式（GameMode）继续拥有本局记录。',
    flow:['写入检查点变换','深渊和陷阱共用入口','停止运动并送回安全点','生命耗尽时唯一结算'],
    tags:['Transform','Teleport','GameMode'],
    officialDocs:[modeRef,moveRef,
      ref('玩家出生点（Player Start）','player-start-actor-in-unreal-engine','Gameplay 框架','玩家起点'),
      ref('事件（Events）','events-in-unreal-engine','蓝图可视化脚本','事件'),
    ],
    params:[['LivesRemaining','Integer · 3','包含当前这一条生命'],['RespawnPoint / CheckpointId','Transform / Name','保存安全标记变换与可读 ID'],['RunState','Playing / Won / Lost','拒绝重复请求与已结算的状态变更']],
    pitfalls:[['传送到检查点盒内又触发陷阱','用盒子旁另一个安全 Arrow 组件作为坐标，扫掠或预检角色胶囊可放置。'],['掉落扣了两条命','写入 bRespawning 后再做延迟、碰撞切换或传送。'],['重生金币或计时归零','只复位角色位移与需要恢复的生命，金币、计时和进度留在当前局的模式对象。']],
    check:'先跳过检查点再坠落，应回起点；触发第二个检查点再坠落，应回到检查点且金币不变。连续三次合法失败时结算一次。',
    microChallenge:quiz('重生时哪个引用更适合记录检查点？',['在对象已经销毁后仍读取它的指针','安全点 Transform 与稳定 ID','截图中的像素坐标'],1,'本局保存安全位置与可传递的 ID，能脱离短暂的触发器引用工作。'),
    steps:[
      step('将安全点变换写入本局规则',
        '新建 BP_Checkpoint，组件包含 Box 与箭头（Arrow Component）RespawnMarker。将箭头摆在无障碍的平台上方。玩家胶囊开始重叠时，先确认仍 Playing，再把获取组件变换（Get World Transform）返回值和 CheckpointId 写进模式；没有检查点时使用玩家出生点（Player Start）作为兜底。',
        '重叠白线控制何时更新；彩线传 Transform。检查点不主动改变角色位置，只更新下一次的目标。',
        '不要把 Box 中心或过窄的边缘当重生点。若闭环要求不能倒退覆盖已有点，额外验证检查点顺序。',
        ['On Component Begin Overlap','Get World Transform','Set CheckpointTransform'],
        [event('overlap','组件开始重叠（On Component Begin Overlap）','过滤同一玩家。'),
          pure('marker','获取组件变换（Get World Transform）','独立安全 Arrow。',0),
          call('set','设置检查点（Set CheckpointTransform）','由 BP_SideMode 保存。',1)],
        [e('overlap','合法重叠后','set'),d('marker','Return Value','set','Transform')],
        [s('玩家经过中段',{player:true,id:'BridgeCheckpoint'}),s('道具碰到检查点',{player:false,id:'BridgeCheckpoint'})],
        ({show,enter,read},{player,id})=>{
          show('overlap','确认触发对象。');
          if(!player){show('overlap','忽略道具。','保持原检查点');return;}
          read('set','Transform',()=>({at:id,z:200}));enter('overlap','set','保存安全变换。','检查点 '+id);
        }),
      step('统一处理深渊掉落和陷阱',
        '在关卡下方放覆盖赛道的死亡 Box，略高于世界 Kill Z。重叠后向模式调用 RequestRespawn(Fall)；陷阱沿用同一入口。模式先检查玩家与 Playing，再检查 bRespawning。接受时先置锁再扣 1 条命。在重生动画或短暂延迟期间保留这一把锁。',
        '来自多个环境事件的白线合到统一入口，彩线的原因只用于提示。状态锁防止重叠、死亡通知和回调重复扣命。',
        'World Kill Z 可能先销毁 Pawn。优先把 Box 布置在其上方并测试地图边缘。',
        ['On Component Begin Overlap','Branch','Set bRespawning','Set LivesRemaining'],
        [event('request','请求重生（RequestRespawn）','原因来自 Fall 或 Hazard。'),
          pure('state','读取本局（CanStartRespawn）','Playing 且 bRespawning 为假。',0),
          gate(1),call('lock','设置重生锁（Set bRespawning）','先设锁，再扣一条命。',2)],
        [e('request','Then','gate'),d('state','Return Value','gate','Condition'),e('gate','True','lock')],
        [s('首次掉落',{lives:3,reason:'Fall'}),s('同一掉落的第二次回调',{lives:2,reason:'Fall',busy:true}),
          s('胜利后触碰陷阱',{lives:2,reason:'Hazard',finished:true})],
        ({show,enter,read},{lives,reason,busy,finished})=>{
          show('request','原因 '+reason+'。');const allowed=read('gate','Condition',()=>!busy&&!finished&&lives>0);
          enter('request','gate','检查锁和终态。');
          if(allowed)enter('gate','lock','提交本次扣命。','剩余生命 '+(lives-1));
          else show('gate','拒绝晚到或重复的请求。','剩余生命 '+lives);
        }),
      step('重置角色运动，保留本局记录',
        '还有生命时读取最新有效 CheckpointTransform，找不到时用起点。暂时禁止角色输入，调用立即停止移动（Stop Movement Immediately），用传送（Teleport）返回安全位置，检查 Return Value，再清理移动状态、恢复输入并解锁。失败可尝试起点一次；仍被阻挡则报错并给重试入口。金币和计时仍留在 BP_SideMode。',
        '先停运动再传送的白线决定次序。彩线只传角色引用和目标变换，没有覆盖局积分。',
        '重生后仍在 Falling 时检查目标点高度和碰撞。别用角色或地图销毁来复位整局，否则已收集对象和用时可能被重置。',
        ['Stop Movement Immediately','Teleport','Is Valid','Get Actor Transform'],
        [event('resolved','开始复位（PerformRespawn）','只有生命大于零才开始。'),
          pure('point','读取安全点（Get CheckpointTransform）','无检查点用 Player Start。',1),
          call('stop','立即停止移动（Stop Movement Immediately）','清理角色速度。',1),
          call('teleport','传送（Teleport）','验证是否可落在该位置。',2),
          call('release','结束重生（FinishRespawn）','恢复输入并清锁。',3)],
        [e('resolved','Then','stop'),e('stop','Then','teleport'),d('point','Location','teleport','Dest Location'),
          d('point','Rotation','teleport','Dest Rotation'),e('teleport','成功后','release')],
        [s('回到检查点',{point:'桥头',coins:4,ok:true}),s('回到起点',{point:null,coins:0,ok:true}),
          s('检查点被堵，起点仍可用',{point:'桥头',coins:4,ok:false,fallback:true}),
          s('两个位置均被阻挡',{point:'桥头',coins:4,ok:false,fallback:false})],
        ({show,enter,read},{point,coins,ok,fallback})=>{
          show('resolved','角色准备复位。');enter('resolved','stop','把已有速度归零。');
          const destination=read('teleport','Dest Location',()=>point||'起点');
          read('teleport','Dest Rotation',()=> '安全点朝向');
          enter('stop','teleport','检查传送返回值。');
          if(!ok&&!fallback){show('teleport','保持锁，引导重试整局。','重生位置受阻');return;}
          if(!ok)show('teleport','尝试兜底，已回到起点。');
          enter('teleport','release','保持本轮计时和金币。','回到'+(ok?destination:'起点')+' · 金币 '+coins);
        }),
      step('耗尽生命时进入唯一的失败状态',
        '在扣命后读取 LivesRemaining。如果等于 0，先将 RunState 设置 Lost，不再排重生定时器，并向本机控制器发送 OnRunResolved。若还有生命则调用 PerformRespawn。结果回调只在过去的状态为 Playing 时允许提交。',
        '白线根据彩线上的生命和当前状态决定下一步；最后一条生命消耗后没有额外重生。',
        '明确 LivesRemaining 是否包含正在用的这一命，本课包含。失败后仍可能有未完成的机关回调，这些全部早退。',
        ['Branch','Set RunState','Call OnRunResolved'],
        [event('spent','扣命完成（OnLifeSpent）','先完成合法生命扣除。'),
          pure('remaining','读取生命数（Get LivesRemaining）','0 表示无可用生命。',0),gate(1),
          call('respawn','尝试复位（PerformRespawn）','还有生命。',2),
          call('lost','提交失败（Set RunState）','设置 Lost 后广播。',2,1)],
        [e('spent','Then','gate'),d('remaining','Has Life','gate','Condition'),e('gate','True','respawn'),e('gate','False','lost')],
        [s('还有一条命',{lives:1}),s('最后一次扣命',{lives:0}),s('已提交过失败',{lives:0,finished:true})],
        ({show,enter,read},{lives,finished})=>{
          show('spent','检查结算门。');
          if(finished){show('spent','跳过迟到回调。','终态已提交');return;}
          const can=read('gate','Condition',()=>lives>0);enter('spent','gate','当前剩余 '+lives+'。');
          enter('gate',can?'respawn':'lost','执行唯一合法路径。',can?'继续本局':'结果：失败');
        }),
    ],
  };

  const timeTrial={
    level:'进阶',minutes:55,badge:'第 16 课 · 横向闯关闭环',
    description:'按稳定 ID 收集金币，记录有效竞速成绩，在通关与失败面板中完成保存和重试。',
    outcome:'可玩完一条包含机关、检查点、倒计时显示和结果的路线。通关后重开应用仍能读回最佳用时。',
    premise:'沿用 L_SideTrial、BP_SideMode 与前两课的检查点。创建 WBP_SideHUD、WBP_SideResult 和继承存档（SaveGame）的 BP_TrialRecord。菜单和暂停可复用第 4 课。',
    concept:'金币计数、用时与生命属于游戏模式（GameMode）。胜利以关卡终点规则为准；稳定的用时计算与持久存档使用不同的计时基准和数据格式。',
    flow:['金币 ID 去重','显示游戏计时','提交终点与胜负','本地最好时间和重开'],
    tags:['Get Game Time in Seconds','Save Game to Slot','GameMode'],
    officialDocs:[modeRef,saveRef,clockRef,
      ref('获取游戏时间秒数（Get Game Time in Seconds）','BlueprintAPI/Utilities/Time/GetGameTimeinSeconds','蓝图 API','时间'),
    ],
    params:[['CoinGoal','3','至少 3 枚不同金币才可结算胜利'],['Clock','Elapsed = Current Game Time − StartGameTime','游戏时间会暂停，重生继续计时'],['SaveSlot','SideTrialRecord / 0','BestTimeSeconds、bHasBest、Version']],
    pitfalls:[['金币被重复计入','Set<Name> 去重，确认写入后再销毁拾取物。'],['用定时器触发次数当秒数','定时器只刷新显示，用时间差计算成绩。'],['失败或未通关覆盖纪录','仅保存成功合法、比原纪录更快的成绩。']],
    check:'测试先到终点但少币、收齐三枚后获胜、生命耗尽失败、暂停计时和点重试。保存首次纪录，再跑更慢与更快三局，重启验证最终值。',
    microChallenge:quiz('界面每 0.2 秒刷新，为什么仍用游戏时间之差算成绩？',['刷新回调可能延迟，时间差不依赖回调次数','0.2 秒回调自动存盘','定时器用来让所有值固定不变'],0,'刷新和时间来源承担不同职责，切换刷新频率不应改变计时结果。'),
    steps:[
      step('为每枚金币设置稳定 ID 并去重',
        '为 BP_Coin 设置可编辑的 CoinId（Name），关卡里每个实例用唯一值，例如 Coin_Bridge_01。玩家重叠后调用 BP_SideMode.TryCollectCoin，检查 ID 非空、RunState=Playing 且不在集合 CollectedIds。先添加，再广播数值，最后隐藏或销毁金币。',
        '白线提交一次收集；彩线携带稳定 ID 和集合长度。重生不会清空当前局收集集合。',
        '不要用数组下标代表关卡物件；移动或插入物件时下标会变化。给重复 ID 测一条回归。',
        ['On Component Begin Overlap','Contains (Set)','Add (Set)','Destroy Actor'],
        [event('pickup','拾取请求（TryCollectCoin）','接收 CoinId。'),pure('unique','集合包含（Contains (Set)）','已收集的 ID 不再计。',0),
          gate(1),call('add','添加集合项（Add (Set)）','成功后更新 HUD 与拾取物。',2)],
        [e('pickup','Then','gate'),d('unique','Is New','gate','Condition'),e('gate','True','add'),d('pickup','CoinId','add','Item')],
        [s('新金币',{known:false,count:1}),s('重复金币',{known:true,count:2})],
        ({show,enter,read},{known,count})=>{
          show('pickup','已收到合法玩家请求。');const isNew=read('gate','Condition',()=>!known);enter('pickup','gate','检查唯一 ID。');
          if(isNew){read('add','Item',()=> 'Coin_Bridge_01');enter('gate','add','添加后再通知。','金币 '+(count+1));}
          else show('gate','保持累计数。','金币 '+count);
        }),
      step('用游戏时间驱动 HUD 的显示计时',
        '在 StartRun 保存 Get Game Time in Seconds。按事件设置计时器（Set Timer by Event）每 0.20 秒推送显示，将当前游戏时间减 StartGameTime，格式化文本（Format Text）后使用设置文本（SetText (Text)）。暂停由 Set Game Paused 处理；结果提交时记录精确差值并停止刷新。',
        '白线是刷新节奏；彩线是真正的时间差。暂停期间游戏时间不继续前进，界面可以留在暂停层。',
        '初始化时先发一次时间。清除定时器并使用同一份 frozen 结果，避免结果页和档案分数不一致。',
        ['Get Game Time in Seconds','Set Timer by Event','Format Text','SetText (Text)'],
        [event('refresh','刷新回调（OnClockRefresh）','不是计时来源。'),
          pure('clock','获取游戏时间秒数（Get Game Time in Seconds）','游戏暂停时保持。',0),
          pure('elapsed','获取用时（Get ElapsedSeconds）','Current − StartGameTime。',1),
          call('text','设置文本（SetText (Text)）','显示 0.01 秒精度。',2)],
        [e('refresh','Then','text'),d('clock','Return Value','elapsed','Now'),d('elapsed','Seconds','text','In Text')],
        [s('持续运行',{start:5,now:12.25}),s('暂停后的同一游戏时刻',{start:5,now:12.25})],
        ({show,enter,read},{start,now})=>{
          show('refresh','读取当前计时基准。');
          const final=read('text','In Text',()=>((read('elapsed','Now',()=>now)-start).toFixed(2)));
          enter('refresh','text','显示快照。','用时 '+final+' 秒');
        }),
      step('终点规则只提交一次结果',
        '在终点 Box 验证玩家前置条件：RunState=Playing、LivesRemaining>0、目标金币满足。成功写 Won，冻结最终用时，停止机关与计时器，通知控制器显示结果。失败由第 15 课扣命触发；金币不足只是提示，不退出本局。',
        '门槛数据先由彩线读取，合法白线路径先改状态、再打开结果。结果面板不会自己判定胜负。',
        '保留“还差几枚”的反馈。终态判定和写入要在同一自定义事件中完成；不要在 UI 动画结束后才判定。',
        ['On Component Begin Overlap','Branch','Set RunState','Call OnRunResolved'],
        [event('exit','触发终点（TryFinish）','已确认玩家。'),pure('goal','读取通关资格（CanFinish）','Playing、可用生命、达到金币数。',0),
          gate(1),call('win','设置胜利结果（Set RunState）','先冻结时间再通知。',2)],
        [e('exit','Then','gate'),d('goal','Return Value','gate','Condition'),e('gate','True','win')],
        [s('三个金币有效通关',{coins:3,lives:1}),s('只收两个',{coins:2,lives:1}),
          s('最后一命已耗尽',{coins:3,lives:0}),s('已结算时重复重叠',{coins:3,lives:1,finished:true})],
        ({show,enter,read},{coins,lives,finished})=>{
          show('exit','检查终点条件。');const valid=read('gate','Condition',()=>!finished&&lives>0&&coins>=3);
          enter('exit','gate','依据当前局状态。');
          if(valid)enter('gate','win','冻结用时并通知结果。','结果：胜利');
          else show('gate','没有改变本局状态。',coins<3?'还差 '+(3-coins)+' 枚金币':'跳过此次终点请求');
        }),
      step('保存最好用时并验证重开',
        '创建 BP_TrialRecord，Version=1，记录 bHasBest、BestTimeSeconds；永远用 SideTrialRecord / User Index 0 读写。菜单用检查存档是否存在（Does Save Game Exist）→ 从槽位加载游戏（Load Game from Slot）→ 转换类型（Cast To BP_TrialRecord），验证版本和时间。获胜且刷新纪录时调用保存游戏到槽位（Save Game to Slot）并检查返回值。结果页按重试使用打开关卡（Open Level）重新加载 L_SideTrial。',
        '白线控制读盘、比对、写入和重开。读取的 Float 仅用于历史记录；新局重新初始化计数。写失败保留旧档。',
        '首次无档、未来格式和写失败都应有提示。不要让失败回合或读档失败自动覆盖现有文件。',
        ['Save Game to Slot','Load Game from Slot','Does Save Game Exist','Open Level'],
        [event('result','收到结算（OnRunResolved）','合法结果已提交。'),
          pure('better','比较用时（IsBetterTime）','没有旧档或更快的有效胜利。',0),gate(1),
          call('save','保存游戏到槽位（Save Game to Slot）','SideTrialRecord / 0。',2),
          event('retry','重试点击（On Clicked）','结果页。',0,2),
          call('open','打开关卡（Open Level）','重进 L_SideTrial。',2,2)],
        [e('result','Then','gate'),d('better','Return Value','gate','Condition'),e('gate','True','save'),e('retry','Then','open')],
        [s('首次胜利',{won:true,time:62,best:null}),s('更慢保留旧纪录',{won:true,time:71,best:62}),
          s('写盘失败',{won:true,time:55,best:62,writable:false}),s('重试整局',{retry:true})],
        ({show,enter,read},{won,time,best,writable=true,retry})=>{
          if(retry){show('retry','按下重试。');enter('retry','open','初始化新一局与计时。','返回横向赛道');return;}
          show('result','比较当前成绩。');
          const valid=read('gate','Condition',()=>won&&time>0&&(best===null||time<best));enter('result','gate','保留历史最优。');
          if(valid)enter('gate','save','看写盘返回值。',writable?'最佳用时 '+time+' 秒':'写入失败 · 保留旧档');
          else show('gate','不覆盖旧档。','保留历史纪录');
        }),
    ],
  };

  register('platformer',[jump,hazards,checkpoint,timeTrial]);
})();
