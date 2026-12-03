/* Roadmap batch 1 · four lessons around one playable energy-collection exercise. */
(() => {
  'use strict';
  const {node:n,exec:e,data:d,relation:r,scenario:s,quiz,step} = window.BlueprintLessonDetails;
  const {docs,register} = window.BlueprintRoadmap;
  const begin = n('begin','事件开始运行（Event BeginPlay）','事件','这个 Actor 实例开始参与游戏时触发。',0);
  const branch = (col,row=0) => n('branch','分支（Branch）','分支流程','按 Condition 选择 True 或 False。',col,row);
  const log = (id,col,row,detail) => n(id,'打印字符串（Print String）','函数',detail,col,row);
  const flow = {
    level:'零基础',minutes:35,badge:'第 1 课 · Gameplay 框架（Gameplay Framework）',
    description:'用能量收集原型学会执行引脚、数据引脚、纯函数、分支与数组遍历。',
    outcome:'在关卡里运行三个能量标记的统计图，空数组也能安全完成，并根据数量判断出口是否可解锁。',
    premise:'用游戏（Games）→ 第三人称模板（Third Person Template）创建蓝图工程。在内容浏览器（Content Browser）新建 Actor（Actor）蓝图 BP_EnergyCounter，拖入关卡。只使用自己创建的练习资源。',
    concept:'白色执行引脚（Exec Pin）决定执行先后；彩色数据引脚（Data Pin）传递值。纯函数（Pure Function）按消费者需要提供值。遍历数组时，每项用循环体（Loop Body）处理，循环结束用完成（Completed）收尾。',
    flow:['事件开始运行（Event BeginPlay）','纯函数（Pure Function）按需取值','分支（Branch）决定条件出口','逐项循环（For Each Loop）统计数组'],
    tags:['Event BeginPlay','Branch','For Each Loop'],
    officialDocs:[
      docs('蓝图基础脚本编写（Basic Scripting with Blueprints）',['构建游戏','蓝图可视化脚本','蓝图基础脚本编写'],'basic-scripting-with-blueprints-in-unreal-engine'),
      docs('函数：纯函数与非纯函数（Functions: Pure vs. Impure）',['构建游戏','蓝图可视化脚本','函数','纯函数和非纯函数'],'functions-in-unreal-engine'),
      docs('流程控制（Flow Control）',['构建游戏','蓝图可视化脚本','流程控制'],'flow-control-in-unreal-engine'),
    ],
    params:[['EnergyCount','Integer · 0','本轮已经统计的总量'],['EnergyGoal','Integer · 3','可以打开出口的门槛'],['EnergyValues','Integer Array · [1, 1, 1]','示例能量标记，各增加 1']],
    pitfalls:[
      ['节点放在图里却不执行','检查 Actor 实例是否进了关卡，且有白线从事件出发。'],
      ['每项都打印最终成绩','计数在 Loop Body；只在 Completed 从总量判断出口。'],
      ['纯函数读取很多次','多个消费者可能分别求值。需要固定快照时先保存结果，再复用变量。'],
    ],
    check:'在副本中先看 3 个能量单位解锁出口；改为 2 个时保持锁定；使用空数组时仍得到 0。',
    microChallenge:quiz('想在数组全部处理完后判断是否通关，应从逐项循环（For Each Loop）的哪个引脚开始？',
      ['Loop Body','Array Element','Completed'],2,'Loop Body 每处理一项就执行一次；Completed 在循环退出时继续，空数组也能抵达这条白线。'),
    steps:[
      step('事件开始运行（Event BeginPlay）与打印字符串（Print String）',
        '打开 BP_EnergyCounter 的事件图表（Event Graph）。从事件开始运行（Event BeginPlay）的白线拉出打印字符串（Print String），In String 填「能量关卡启动」。编译（Compile）后将实例拖入关卡，点击运行（Play）。',
        '事件告诉实例何时开始。白线决定打印是否执行，In String 是字符串（String）数据的默认值。',
        '没看见输出时，先确认正在 Play，实例在当前地图，且节点开启屏幕打印（Print to Screen）。',
        ['Event BeginPlay','Print String'],
        [begin,log('print',1,0,'In String=能量关卡启动。')],
        [e('begin','Then','print')],
        [s('关卡中有一个实例',{actors:1}),s('只创建了蓝图资源',{actors:0})],
        ({show,enter},{actors})=>{
          show('begin',actors?'Actor 实例收到 BeginPlay。':'当前关卡没有这个 Actor 实例。');
          if(actors)enter('begin','print','白线到达打印节点。','能量关卡启动');
          else show('begin','事件未派发。','没有输出');
        }),
      step('纯函数（Pure Function）为消费者提供数据',
        '在 BP_EnergyCounter 添加 EnergyCount（整数（Integer），默认 0）。在我的蓝图（My Blueprint）创建返回整数的 GetEnergyPreview 函数，在详情（Details）勾选纯（Pure）。让它读取当前 EnergyCount。把返回值经转为字符串（To String (Integer)）接到打印字符串的 In String。',
        '消费者沿彩线取值，纯函数自己没有白执行线。执行到 Print String 后才需要查询能量数。',
        '纯函数不要用副作用写计数，也别假设它在整次运行中只会计算一次。',
        ['Get EnergyCount','To String (Integer)','Print String'],
        [begin,n('get','读取能量（GetEnergyPreview）','纯数据','由本练习自定义的只读函数。',0,1),
          n('str','转为字符串（To String (Integer)）','纯数据','将整数显示为字符。',1,1),
          log('print',2,0,'需要 In String 时回读数据。')],
        [e('begin','Then','print'),d('get','Return Value','str','In Int'),d('str','Return Value','print','In String')],
        [s('当前没有能量',{value:0}),s('当前已有三颗',{value:3})],
        ({show,enter,read},{value})=>{
          show('begin','启动这一条执行链。');
          const answer=read('print','In String',()=>String(read('str','In Int',()=>value)));
          enter('begin','print','打印当前只读结果。','能量数 '+answer);
        }),
      step('分支（Branch）根据布尔条件选择出口',
        '用大于等于（Greater Equal）比较 EnergyCount 与 EnergyGoal。把布尔值（Boolean）结果接分支（Branch）的 Condition。BeginPlay 接 Branch 的执行输入，True 打印「出口解锁」，False 打印「还需收集」。',
        '比较属于纯数据运算。到了 Branch 才需要布尔值；白线只会走命中的出口。',
        'True 和 False 各自放一条测试路径。用 2、3 验证边界，别误用 > 导致刚好三颗仍锁定。',
        ['Branch','Greater Equal (Integer)','Print String'],
        [begin,n('gte','大于等于（Greater Equal）','纯数据','比较 EnergyCount >= 3。',0,1),
          branch(1),log('yes',2,0,'出口解锁。'),log('no',2,1,'还需收集。')],
        [e('begin','Then','branch'),d('gte','Return Value','branch','Condition'),
          e('branch','True','yes'),e('branch','False','no')],
        [s('只有两颗',{energy:2}),s('刚好达到三颗',{energy:3})],
        ({show,enter,read},{energy})=>{
          show('begin','读取当前能量数 '+energy+'。');
          const unlocked=read('branch','Condition',()=>energy>=3);
          enter('begin','branch','以比较结果选择出口。');
          enter('branch',unlocked?'yes':'no','只执行命中的路径。',unlocked?'出口解锁':'还需收集');
        }),
      step('逐项循环（For Each Loop）统计数组',
        '创建整数数组（Integer Array）EnergyValues。每次开始先设置（Set）EnergyCount 为 0，再把数组接逐项循环（For Each Loop）。用循环体（Loop Body）及数组元素（Array Element）配合加法（Add）累加。完成（Completed）之后再接上一节的分支。',
        '循环白线每项进入一次计数。彩线传当前数组元素与累计值；Completed 的白线读取最终状态。',
        '反复调用这段图时先清零。数组为空时没有 Loop Body，但仍走 Completed。不要在循环中删除被遍历的元素。',
        ['For Each Loop','Add (Integer)','Set EnergyCount','Branch'],
        [begin,n('init','设置能量计数（Set EnergyCount）','变量写入','每次先设为 0。',1),
          n('values','获取能量数组（Get EnergyValues）','纯数据','示例整数数组。',1,1),
          n('loop','逐项循环（For Each Loop）','分支流程','每项发 Loop Body，退出后发 Completed。',2),
          n('add','加法（Add）','纯数据','累加当前元素。',3,1),
          n('write','设置能量计数（Set EnergyCount）','变量写入','保存本项的累加结果。',4),
          n('check','检查出口（CheckExit）','函数','练习自定义函数：总量达到 3 才解锁。',4,2)],
        [e('begin','Then','init'),e('init','Then','loop'),d('values','EnergyValues','loop','Array'),
          e('loop','Loop Body','write'),d('loop','Array Element','add','B'),d('add','Return Value','write','EnergyCount'),
          e('loop','Completed','check')],
        [s('三颗能量',{values:[1,1,1]}),s('两颗能量',{values:[1,1]}),s('空数组',{values:[]})],
        ({show,enter,read},{values})=>{
          show('begin','开始统计。');
          enter('begin','init','初始化累计值。');
          const list=read('loop','Array',()=>values);
          enter('init','loop','开始遍历 '+list.length+' 项。');
          let total=0;
          for(const value of list){
            total=read('write','EnergyCount',()=>total+read('add','B',()=>value));
            enter('loop','write','保存当前累计值。','已收集 '+total);
          }
          enter('loop','check','循环结束后只判定一次。','计数 '+total+' · '+(total>=3?'出口解锁':'出口锁定'));
        }),
    ],
  };

  const framework = {
    level:'基础',minutes:45,badge:'第 2 课 · Gameplay 框架（Gameplay Framework）',
    description:'明确游戏模式、玩家控制器、角色和游戏实例的职责，建立能量关卡的胜负规则。',
    outcome:'能在编辑器指定框架类、从模板角色开始游戏，并验证收集成功、提前离开或超时三种结果。',
    premise:'沿用第三人称模板（Third Person Template）。复制地图为 L_EnergyRun，保留玩家起点（Player Start）。本练习使用单机游戏。',
    concept:'游戏模式（GameMode）掌握当前地图的规则，玩家控制器（PlayerController）拥有输入并控制角色（Character）；游戏实例（GameInstance）可跨关卡保存本次进程的临时状态。多人游戏时，GameMode 只存在于权威端，可将需要共享的状态放在游戏状态（GameState）或玩家状态（PlayerState）。',
    flow:['游戏模式（GameMode）应用地图设定','玩家控制器（PlayerController）控制角色（Character）','规则提交胜负','游戏实例（GameInstance）暂存跨关卡结果'],
    tags:['GameMode','PlayerController','GameInstance'],
    officialDocs:[
      docs('Gameplay 框架概述（Gameplay Framework）',['构建游戏','Gameplay 框架'],'gameplay-framework-in-unreal-engine'),
      docs('Gameplay 框架快速参考（Gameplay Framework Quick Reference）',['构建游戏','Gameplay 框架','快速参考'],'gameplay-framework-quick-reference-in-unreal-engine'),
      docs('游戏模式与游戏状态（Game Mode and Game State）',['构建游戏','Gameplay 框架','游戏模式和游戏状态'],'game-mode-and-game-state-in-unreal-engine'),
    ],
    params:[['EnergyGoal','Integer · 3','本局的出口门槛'],['RoundSeconds','Float · 60','关卡计时长度'],['LastResult','Enum · Playing / Won / Lost','当前游戏进程中跨地图读取的临时结果']],
    pitfalls:[
      ['项目默认已设，实际地图仍不对','检查世界设置（World Settings）里的游戏模式覆盖（GameMode Override）。'],
      ['超时和出口都重复结算','只允许当前局在 Playing 时提交，切换结果前取消计时。'],
      ['关闭游戏后一切清零','GameInstance 随游戏进程结束，长期纪录交给存档（SaveGame）。'],
    ],
    check:'玩家出生后能移动。能量不足抵达出口时继续计时；取得三颗后出门成功；超时失败。切回菜单可在本次进程读到一次结算。',
    microChallenge:quiz('关卡的胜负规则应该由哪个对象集中处理？',
      ['当前角色（Character）','游戏模式或其规则组件（GameMode）','结果 Widget'],1,'由规则所在对象提交唯一结果；角色提交动作，界面收到通知后显示结果。'),
    steps:[
      step('为地图指定游戏模式（GameMode）',
        '在内容浏览器新建基于游戏模式基础类（GameModeBase）的 BP_EnergyMode。在 L_EnergyRun 的世界设置（World Settings）选择游戏模式覆盖（GameMode Override）。在类默认值（Class Defaults）指定默认 Pawn 类（Default Pawn Class）和玩家控制器类（Player Controller Class）。',
        '框架读取的是类引用配置，灰线表示启动关系；流程由引擎在加载地图时安排。后续只有一个规则入口维护本局目标。',
        '要确认当前实际模式，用获取游戏模式（Get Game Mode）打印类型。多人客户端可能拿到 None，别在客户端用它读取记分板。',
        ['GameModeBase','Get Game Mode','Default Pawn Class','World Settings'],
        [n('world','世界设置（World Settings）','组件','读取 GM Override 或项目默认。',0),
          n('mode','游戏模式（GameMode）','对象引用','为这张地图负责规则。',1),
          n('pawn','默认 Pawn 类（Default Pawn Class）','对象引用','当前游戏模式配置的角色。',2)],
        [r('world','GameMode Override','mode','地图规则'),r('mode','Default Pawn Class','pawn','启动角色')],
        [s('地图设了覆盖',{mode:'BP_EnergyMode'}),s('漏设覆盖',{mode:'模板 GameMode'})],
        ({show,enter},{mode})=>{
          show('world','读取运行地图的设置。');
          enter('world','mode','确定当前有效的规则类。',mode);
          enter('mode','pawn','使用此规则类配置的默认 Pawn。');
        }),
      step('把本机输入准备放在玩家控制器（PlayerController）',
        '新建 BP_EnergyController，父类为 PlayerController；在 BP_EnergyMode 配置它，并沿用模板的角色（Character）和移动输入。先在单机中从控制事件（Event On Possess）打印被控制的 Pawn，再从获取受控 Pawn（Get Controlled Pawn）检查引用。',
        '玩家控制器读取输入并控制 Pawn；角色承载实体移动和碰撞。白线从 On Possess 到调试输出，彩线传入受控引用。',
        'BeginPlay 未必意味着已经拥有 Pawn。监听需要正确的控制生命周期；多人时权威端 Possess 与客户端本机输入初始化应分别处理。',
        ['Event On Possess','Get Controlled Pawn','Is Valid','Print String'],
        [n('possess','控制事件（Event On Possess）','事件','这个单机课中先检查受控对象。',0),
          n('valid','有效性检查（Is Valid）','分支流程','对 In Pawn 作有效性保护。',1),
          log('ready',2,0,'有受控 Pawn 才初始化本机相关内容。')],
        [e('possess','Then','valid'),d('possess','In Pawn','valid','Input Object'),e('valid','Is Valid','ready')],
        [s('控制了模板角色',{pawn:'BP_ThirdPersonCharacter'}),s('诊断空引用',{pawn:null})],
        ({show,enter,read},{pawn})=>{
          show('possess','观察初始化边界。');
          const actor=read('valid','Input Object',()=>pawn);
          enter('possess','valid','先做引用检查。');
          if(actor)enter('valid','ready','确认角色和控制器已配对。','已控制 '+actor);
          else show('valid','无效引用路径安全退出。','等待控制完成');
        }),
      step('用游戏模式维护唯一胜负状态',
        '在 BP_EnergyMode 创建 RoundState 枚举（Enum）：Playing、Won、Lost。放置出口触发盒（Box Collision），验证玩家重叠后调用自定义事件（Custom Event）TryExit；计时器（Set Timer by Event）在 60 秒调用 TryTimeout。两个事件只在 Playing 时允许提交，TryExit 还检查能量数量，提交后清除并失效计时器（Clear and Invalidate Timer by Handle）。',
        '每种事件有自己的白线，但共享唯一的状态写入。布尔条件从彩线读取，用于防止两次提交。',
        '始终先改变 RoundState，再通知界面，避免在回调中重复进入结果路径。退出关卡时释放计时器。',
        ['Set Timer by Event','Clear and Invalidate Timer by Handle','Branch','Set RoundState'],
        [n('exit','尝试离开（TryExit）','事件','从出口触发区调用。',0),
          n('timer','超时回调（TryTimeout）','事件','演示计时器回调。',0,2),
          n('ready','读取规则条件（CanFinishRound）','纯数据','自定义检查：仍在 Playing 并满足请求条件。',1,1),
          branch(2),n('set','设置局状态（Set RoundState）','变量写入','首个有效结果写入 Won 或 Lost。',3),
          n('clear','清除并失效计时器（Clear and Invalidate Timer by Handle）','函数','结束回合后停止计时。',4)],
        [e('exit','Then','branch'),e('timer','Then','branch'),d('ready','Return Value','branch','Condition'),
          e('branch','True','set'),e('set','Then','clear')],
        [s('达标离开',{event:'exit',energy:3,state:'Playing'}),s('提前到出口',{event:'exit',energy:2,state:'Playing'}),
          s('计时耗尽',{event:'timer',energy:2,state:'Playing'}),s('已获胜后又收到超时',{event:'timer',energy:3,state:'Won'})],
        ({show,enter,read},{event,energy,state})=>{
          show(event,'收到规则请求。已有状态 '+state+'。');
          const allowed=read('branch','Condition',()=>state==='Playing'&&(event==='timer'||energy>=3));
          enter(event,'branch','检查是否允许提交。');
          if(!allowed){show('branch','保持原状态。','仍为 '+state);return;}
          const result=event==='exit'?'Won':'Lost';
          enter('branch','set','只提交一次状态。',result);
          enter('set','clear','停止本局计时。','最终状态 '+result);
        }),
      step('用游戏实例（GameInstance）带走本局结果',
        '新建 BP_EnergyInstance，父类选 GameInstance，在项目设置（Project Settings）→ 地图和模式（Maps & Modes）指定 Game Instance Class。GameMode 确定回合结果后，获取游戏实例（Get Game Instance），转换类型（Cast To BP_EnergyInstance），保存 LastResult；切回菜单后读取它。',
        '切地图会替换地图内的规则对象。当前进程的 GameInstance 可以让菜单读取临时结算；保存到磁盘由下一节内容负责。',
        '别在 GameInstance 持有已销毁的地图 Actor 引用。用数值、枚举和当前流程需要的 ID。',
        ['Get Game Instance','Cast To BP_EnergyInstance','Set LastResult','Get LastResult'],
        [n('result','回合已结算（OnRoundResolved）','事件','上一节在规则端已确定结果。',0),
          n('instance','获取游戏实例（Get Game Instance）','纯数据','当前运行进程唯一的实例。',0,1),
          n('cast','转换类型（Cast To BP_EnergyInstance）','分支流程','得到已配置的子类实例。',1),
          n('save','设置结果（Set LastResult）','变量写入','只写本次游戏进程的值。',2),
          n('menu','读取结果（Get LastResult）','纯数据','另一张地图的菜单读取这份临时值。',3)],
        [e('result','Then','cast'),d('instance','Return Value','cast','Object'),
          e('cast','Then','save'),d('cast','As BP Energy Instance','save','Target'),r('save','LastResult','menu','同一进程的读数')],
        [s('正常切图',{configured:true,result:'Won'}),s('未配置 GameInstance 类',{configured:false,result:'Lost'})],
        ({show,enter,read},{configured,result})=>{
          show('result','准备传递临时结果。');
          const instance=read('cast','Object',()=>configured?'BP_EnergyInstance':'默认 GameInstance');
          enter('result','cast','核对实例类型。');
          if(!configured){show('cast','Cast Failed，跳过写入。','请检查 Maps & Modes');return;}
          read('save','Target',()=>instance);
          enter('cast','save','写入 LastResult。',result);
          enter('save','menu','新地图读取同一个运行进程的临时值。','菜单读到 '+result);
        }),
    ],
  };

  const input = {
    level:'基础',minutes:50,badge:'第 3 课 · 通用基石',
    description:'沿用模板的增强输入，并用三种蓝图通信方式，让 E 键触发能量开关和界面更新。',
    outcome:'能注册本机输入、以接口调用关卡机关、通过事件分发器将能量变化推给 HUD，并安全处理没有命中的情况。',
    premise:'使用已配置的 BP_EnergyController 与 BP_EnergyMode。练习图的能量开关与门由你创建；模板资源路径以本机版本为准。',
    concept:'增强输入（Enhanced Input）把键位映射与动作分开。转换类型（Cast To）针对已有实例，蓝图接口（Blueprint Interface）约定共同调用方式，事件分发器（Event Dispatcher）发布状态变化。',
    flow:['输入映射情境（Input Mapping Context）','动作开始（Started）','交互消息（Interact (Message)）','分发器（Event Dispatcher）通知状态'],
    tags:['Enhanced Input','Blueprint Interface','Event Dispatcher'],
    officialDocs:[
      docs('增强输入（Enhanced Input）',['构建游戏','输入','增强输入'],'enhanced-input-in-unreal-engine'),
      docs('蓝图通信用法（Blueprint Communication Usage）',['构建游戏','Actor 通信','蓝图通信用法'],'blueprint-communication-usage-in-unreal-engine'),
      docs('事件分发器（Event Dispatchers）',['构建游戏','蓝图可视化脚本','事件分发器'],'event-dispatchers-in-unreal-engine'),
    ],
    params:[['IA_Interact','Boolean / E','交互请求'],['IMC_Default','Priority 0','将输入动作映射给拥有控制权的本机玩家'],['OnEnergyChanged','Count: Integer','先保存新状态，再向 HUD 广播']],
    pitfalls:[
      ['编辑了 IA，按键没反应','确认 IMC 绑定 E，且它已经注册在本机玩家增强输入子系统。沿用模板已有的注册路径。'],
      ['接口消息调用对象错误','用带信封图标的消息版本，Target 指向实现接口的 Actor。'],
      ['HUD 重建时接到失效回调','关闭或重绑时解除自己在原发送者的注册。首次显示直接读取一次当前状态。'],
    ],
    check:'按 E 对准能量开关，计数写入一次并更新 HUD；对准空处安全结束。重建 HUD 后先显示旧数值，下一次收集只更新一次。',
    microChallenge:quiz('门与能量开关是不同的蓝图类。哪个方式适合给它们发送同一条交互命令？',
      ['逐个转换到两种具体类','给两者实现同一个蓝图接口（Blueprint Interface）','让 Widget 每帧直接写入每个 Actor'],1,'接口让调用者向不同实例发送同一条消息，实例保留各自实现。结果要通知多个监听者时，可单独用事件分发器。'),
    steps:[
      step('注册增强输入（Enhanced Input）映射',
        '在内容浏览器创建输入动作（Input Action）IA_Interact，值类型为布尔值（Boolean）。在模板正在使用的输入映射情境（Input Mapping Context）IMC_Default 将 E 绑定到 IA_Interact。核查本机玩家的增强输入本地玩家子系统（Enhanced Input Local Player Subsystem）已调用添加映射情境（Add Mapping Context）。',
        '注册有白线；情境资产与优先级走彩线。注册完成后，按键由输入系统转为动作事件。',
        '模板若已 Add Mapping Context，直接编辑已有 IMC。给单机练习的控制器添加新情境前，先确认 Is Local Controller 和子系统有效。',
        ['Input Action','Input Mapping Context','Get Enhanced Input Local Player Subsystem','Add Mapping Context'],
        [begin,n('get','获取增强输入本地玩家子系统（Get Enhanced Input Local Player Subsystem）','纯数据','使用本机 PlayerController。',0,1),
          n('valid','有效性检查（Is Valid）','分支流程','没有本机子系统时不注册。',1),
          n('add','添加映射情境（Add Mapping Context）','函数','IMC_Default，优先级 0，情境内有 IA_Interact。',2)],
        [e('begin','Then','valid'),d('get','Return Value','valid','Input Object'),d('get','Return Value','add','Target'),e('valid','Is Valid','add')],
        [s('本机玩家',{local:true}),s('无本机子系统',{local:false})],
        ({show,enter,read},{local})=>{
          show('begin','确认输入环境。');
          const subsystem=read('valid','Input Object',()=>local?'LocalPlayerSubsystem':null);
          enter('begin','valid','检查子系统。');
          if(!subsystem){show('valid','无有效子系统，安全结束。','未添加映射');return;}
          read('add','Target',()=>subsystem);
          enter('valid','add','为本机玩家注册。','IMC_Default 已注册');
        }),
      step('转换类型（Cast To）验证一个明确的对象',
        '为了读本机练习的规则对象，从获取游戏模式（Get Game Mode）拉到转换类型（Cast To BP_EnergyMode）。成功出口使用 As BP Energy Mode 调用调试函数 PrintRoundState；失败出口打印「地图未配置练习模式」。',
        'Cast 的 Object 是彩色对象数据。白执行线区分成功与失败。转换成功得到同一个实例的更具体类型。',
        '没有初始引用时，Cast 不会帮你查找对象。多人客户端不要这么取 GameMode。频繁依赖许多具体蓝图类型的场景用清晰接口。',
        ['Get Game Mode','Cast To BP_EnergyMode','Print String'],
        [n('event','检查配置（CheckMode）','事件','单机练习的调试入口。',0),
          n('mode','获取游戏模式（Get Game Mode）','纯数据','返回当前关卡的规则对象，可能为空。',0,1),
          n('cast','转换类型（Cast To BP_EnergyMode）','分支流程','根据实例类型选继续或失败。',1),
          log('ok',2,0,'练习模式已配置。'),log('fail',2,1,'请检查世界设置。')],
        [e('event','Then','cast'),d('mode','Return Value','cast','Object'),e('cast','Then','ok'),e('cast','Cast Failed','fail')],
        [s('练习模式',{mode:'BP_EnergyMode'}),s('其他模式',{mode:'BP_ThirdPersonMode'})],
        ({show,enter,read},{mode})=>{
          show('event','从已有的地图取得规则对象。');
          const candidate=read('cast','Object',()=>mode);
          enter('event','cast','运行时判断类型。');
          const ok=candidate==='BP_EnergyMode';
          enter('cast',ok?'ok':'fail','只走对应出口。',ok?'练习模式已配置':'地图未配置练习模式');
        }),
      step('对机关发送蓝图接口消息（Blueprint Interface Message）',
        '创建蓝图接口（Blueprint Interface）BPI_EnergyInteract，定义无返回值的 Interact。让三个能量开关与出口实现它。开关以 bActivated（默认 false）检查是否已用过，首次交互先置 true，再请 BP_EnergyMode 增加 1；出口转给 TryExit。角色事件图表里从 IA_Interact 的开始（Started）接按通道进行线条追踪（Line Trace By Channel）。命中时拆分命中结果（Break Hit Result），把命中的 Actor 接带信封的交互消息（Interact (Message)）。',
        '追踪与交互调用由白线触发。彩线传 Hit Actor 与命中条件，接口根据目标实例选择实现。',
        '同时处理未命中和未实现接口的对象。开关只在第一次启用时加能量；出口用上一课的 TryExit 判定。',
        ['IA_Interact','Line Trace By Channel','Break Hit Result','Branch','Interact (Message)'],
        [n('input','交互动作（IA_Interact）','输入事件','走 Started，避免同一次按住连续触发。',0),
          n('trace','按通道进行线条追踪（Line Trace By Channel）','函数','从摄像机沿前方追踪。',1),
          n('hit','拆分命中结果（Break Hit Result）','纯数据','取 Hit Actor。',1,1),
          branch(2),n('message','交互消息（Interact (Message)）','函数','目标实现 BPI_EnergyInteract。',3)],
        [e('input','Started','trace'),e('trace','Then','branch'),d('trace','Return Value','branch','Condition'),
          d('trace','Out Hit','hit','Hit'),d('hit','Hit Actor','message','Target'),e('branch','True','message')],
        [s('命中能量开关',{target:'开关'}),s('命中出口',{target:'出口'}),s('命中墙壁',{target:'墙壁'}),s('未命中',{target:null})],
        ({show,enter,read},{target})=>{
          show('input','按下 E。');
          enter('input','trace','取得注视方向上的目标。');
          const found=read('branch','Condition',()=>target!==null);
          enter('trace','branch','判断追踪是否命中。');
          if(!found){show('branch','未命中时不调用消息。','无交互');return;}
          const actor=read('message','Target',()=>read('hit','Hit',()=>target));
          const effects={开关:'首次操作，获得一颗能量',出口:'请求 TryExit',墙壁:'未实现接口，忽略消息'};
          enter('branch','message','由目标实现决定结果。',effects[actor]);
        }),
      step('用事件分发器（Event Dispatcher）推送新计数',
        '在规则对象上创建 OnEnergyChanged(Count: Integer)。HUD 的构造事件（Event Construct）先绑定事件（Bind Event to OnEnergyChanged），再读当前 EnergyCount 首刷。开关更新计数后调用分发器（Call OnEnergyChanged）；HUD 更新文本（SetText (Text)）。关闭界面时解除绑定（Unbind Event from OnEnergyChanged）。',
        '调用分发器的白线在写入后到达。彩线传本次 Count；界面通过绑定得到回调，避免逐帧轮询。',
        '按同一个规则实例绑定和解绑。重进 HUD 时先同步当前计数，分发器不会补发过去的通知。',
        ['Event Construct','Bind Event to OnEnergyChanged','Call OnEnergyChanged','SetText (Text)','Unbind Event from OnEnergyChanged'],
        [n('construct','构造事件（Event Construct）','事件','HUD 初始化。',0,1),
          n('bind','绑定事件（Bind Event to OnEnergyChanged）','函数','绑定自己签名匹配的回调。',1,1),
          n('set','写入能量（Set EnergyCount）','变量写入','状态提交成功。',0),
          n('call','调用分发器（Call OnEnergyChanged）','函数','Count 为刚保存的数。',1),
          n('render','更新文本（SetText (Text)）','函数','监听者回调更新显示。',2)],
        [e('construct','Then','bind'),e('set','Then','call'),d('set','EnergyCount','call','Count'),r('call','事件通知','render','监听者回调')],
        [s('HUD 已绑定',{current:2,listening:true}),s('HUD 已关闭',{current:2,listening:false})],
        ({show,enter,read},{current,listening})=>{
          if(listening){show('construct','准备 HUD。');enter('construct','bind','注册回调并首刷。','能量 '+current);}
          const after=current+1;
          show('set','提交状态。');
          read('call','Count',()=>after);
          enter('set','call','广播已经保存的值。','规则计数 '+after);
          if(listening)enter('call','render','UI 回调更新文本。','HUD 计数 '+after);
          else show('call','当前没有已绑定的界面。','规则计数 '+after+' · HUD 未更新');
        }),
    ],
  };

  const gameLoop = {
    level:'基础',minutes:55,badge:'第 4 课 · 通用基石',
    description:'把入口、运行、暂停、结果和本地纪录串成一个可重玩的单机流程。',
    outcome:'从主菜单开始能量关卡，可暂停和继续，胜负有结果页，重开应用能读取自己的最好纪录。',
    premise:'使用 L_EnergyRun、BP_EnergyMode 和 BP_EnergyInstance。新建菜单地图 L_EnergyMenu，以及三个控件蓝图（Widget Blueprint）：WBP_MainMenu、WBP_Pause、WBP_Result。',
    concept:'打开关卡（Open Level）切换场景，设置游戏暂停（Set Game Paused）冻结常规游戏逻辑。存档（SaveGame）需要显式创建、填值、写入槽位、读取，和网页 JSON 学习备份各自独立。',
    flow:['主菜单（Main Menu）','运行关卡（Open Level）','暂停／继续（Set Game Paused）','胜负结果','存档槽位（SaveGame Slot）'],
    tags:['Open Level','Set Game Paused','Save Game to Slot'],
    officialDocs:[
      docs('存档与读档（Saving and Loading Your Game）',['构建游戏','Gameplay 框架','保存和加载游戏'],'saving-and-loading-your-game-in-unreal-engine'),
      docs('UMG 快速入门（UMG UI Designer Quick Start Guide）',['制作用户界面','UMG','UI 设计器快速入门'],'umg-ui-designer-quick-start-guide-in-unreal-engine'),
      docs('使用关卡（Working with Levels）',['构建世界','关卡','使用关卡'],'working-with-levels-in-unreal-engine'),
      docs('设置游戏暂停（Set Game Paused）',['蓝图 API','游戏','设置游戏暂停'],'BlueprintAPI/Game/SetGamePaused'),
    ],
    params:[['Maps','L_EnergyMenu / L_EnergyRun','菜单与可玩地图都随包发布'],['Save Slot Name / User Index','EnergyRun / 0','读取与写入使用同一对值'],['Version / BestSeconds / bHasRecord','1 / Float / Boolean','存档仅保存原始值，区分无成绩与已通关']],
    pitfalls:[
      ['暂停后无法继续','通过暂停控件的按钮解除暂停。若额外用按键恢复，需配置可在暂停时触发的输入。'],
      ['运行时可以切图，打包后进不去','把实际资源地图加入烹饪列表。用地图资产引用可减少改名错误。'],
      ['加载了旧档却读取错误数据','检查槽位、用户索引、转换后的存档类和版本。失败时保留原档并显示提示。'],
    ],
    check:'菜单→开始→暂停→继续→结算→重试可完整走通。完成一次有效胜利后退出并重开，菜单显示纪录；未创建槽位或旧格式时安全回退。',
    microChallenge:quiz('退出游戏后再次启动，哪一种方式能恢复上次最好纪录？',
      ['只把数值保存在 GameInstance','每帧更新结果 Widget','把值写入 SaveGame 的槽位，并在下次启动时读回同一槽位'],
      2,'GameInstance 只覆盖当前进程。写入并读取槽位才能跨应用运行恢复被序列化的纪录。'),
    steps:[
      step('创建主菜单（Main Menu）并打开关卡（Open Level）',
        '在菜单地图的本机玩家控制器中调用创建控件（Create Widget）和添加到视口（Add to Viewport），建立 WBP_MainMenu。设置仅界面输入（Set Input Mode UI Only），显示鼠标光标。开始按钮的点击事件（On Clicked）调用打开关卡（Open Level (by Object Reference)），引用 L_EnergyRun。',
        '点击给打开关卡发白线，彩线提供地图资源。切图后新地图重新初始化 GameMode，HUD 由它所属的本机控制器创建。',
        '在项目设置指定入口地图为 L_EnergyMenu。打包前确认两个地图都被包含。进入玩法后用设置仅游戏输入（Set Input Mode Game Only）恢复移动控制。',
        ['Create Widget','Add to Viewport','Set Input Mode UI Only','On Clicked','Open Level (by Object Reference)'],
        [n('click','点击事件（On Clicked）','事件','主菜单的开始按钮。',0),
          n('map','关卡引用（Level Reference）','对象引用','允许进入的玩法地图资产。',0,1),
          n('open','打开关卡（Open Level (by Object Reference)）','函数','读取地图引用后开始切换。',1),
          n('start','事件开始运行（Event BeginPlay）','事件','新地图启动。',2)],
        [e('click','Then','open'),d('map','Level','open','Level'),r('open','地图切换','start','地图启动')],
        [s('从主菜单开始')],
        ({show,enter,read})=>{
          show('click','开始按钮被点击。');
          const map=read('open','Level',()=> 'L_EnergyRun');
          enter('click','open','切换到选定的玩法地图。');
          enter('open','start','地图完成启动。','当前地图：'+map);
        }),
      step('设置游戏暂停（Set Game Paused）并恢复输入模式',
        '在玩法控制器监听暂停动作，从当前状态选择打开 WBP_Pause 或忽略。显示控件后切到界面输入，把设置游戏暂停设为 true；暂停控件内的继续按钮先设 false，再从父级移除（Remove from Parent），设置仅游戏输入并隐藏鼠标。',
        '两条白线负责进入与退出。Paused 输入是布尔数据。控件的点击事件可用于解除暂停，恢复后规则计时器继续工作。',
        '测试不使用暂停时被停掉的游戏逻辑来解除暂停。确保暂停控件只创建一份，关闭后焦点可回到游戏。',
        ['Set Game Paused','Create Widget','Add to Viewport','Set Input Mode UI Only','Set Input Mode Game Only','Remove from Parent'],
        [n('pause','暂停动作（IA_Pause）','输入事件','打开暂停菜单。',0),
          n('menu','添加到视口（Add to Viewport）','函数','显示暂停控件。',1),
          n('true','设置游戏暂停（Set Game Paused）','函数','Paused=true。',2),
          n('resume','点击事件（On Clicked）','事件','暂停菜单继续按钮。',0,1),
          n('false','设置游戏暂停（Set Game Paused）','函数','Paused=false。',1,1),
          n('restore','设置仅游戏输入（Set Input Mode Game Only）','函数','移除菜单后恢复玩法输入。',2,1)],
        [e('pause','Started','menu'),e('menu','Then','true'),e('resume','Then','false'),e('false','Then','restore')],
        [s('按下暂停',{action:'pause'}),s('用继续按钮恢复',{action:'resume'})],
        ({show,enter},{action})=>{
          show(action,'触发对应的界面路径。');
          if(action==='pause'){enter('pause','menu','在本机显示 WBP_Pause。');enter('menu','true','暂停常规游戏流程。','Paused=true');}
          else{enter('resume','false','先解除暂停。');enter('false','restore','移除界面并恢复游戏输入。','Paused=false');}
        }),
      step('结算后把有效纪录写入存档槽位（SaveGame Slot）',
        '创建继承存档（SaveGame）的 BP_EnergyRecord，添加 Version、BestSeconds、bHasRecord。在通关结算的白线下，创建存档对象（Create Save Game Object），与已有纪录对比后写入本次最快时间；再调用保存游戏到槽位（Save Game to Slot），Slot Name=EnergyRun、User Index=0。按 Return Value 提示成功或失败。',
        '结果页先读取明确的胜负。写入的时间和版本是数据。保存节点需要白线调用且有失败结果，本课模拟小型单机纪录。',
        '失败局和更慢的通关不覆盖当前最快纪录。若需在实时玩法频繁自动保存，用异步保存（Async Save Game to Slot）并等待结果。',
        ['Create Save Game Object','Save Game to Slot','Branch','Print String'],
        [n('result','回合已结算（OnRoundResolved）','事件','规则只提交一次结果。',0),
          n('eligible','读取纪录条件（IsNewRecord）','纯数据','赢且有更快的有效用时。',0,1),
          branch(1),n('create','创建存档对象（Create Save Game Object）','函数','类选 BP_EnergyRecord。',2),
          n('save','保存游戏到槽位（Save Game to Slot）','函数','EnergyRun / User Index 0。',3),
          n('message','分支（Branch）','分支流程','检查 Save Game to Slot 的 Return Value。',4)],
        [e('result','Then','branch'),d('eligible','Return Value','branch','Condition'),e('branch','True','create'),
          e('create','Then','save'),d('create','Return Value','save','Save Game Object'),
          e('save','Then','message'),d('save','Return Value','message','Condition')],
        [s('刷新纪录且写入成功',{won:true,time:35,best:42,saved:true}),s('赢了但更慢',{won:true,time:42,best:35,saved:true}),
          s('失败不写',{won:false,time:20,best:35,saved:true}),s('系统写入失败',{won:true,time:32,best:35,saved:false})],
        ({show,enter,read},{won,time,best,saved})=>{
          show('result',won?'结果为通关。':'结果为失败。');
          const valid=read('branch','Condition',()=>won&&time>0&&(best===null||time<best));
          enter('result','branch','仅新的有效纪录允许保存。');
          if(!valid){show('branch','不写入槽位。','保留已有纪录');return;}
          enter('branch','create','建立并写入 Version=1 和 BestSeconds。');
          read('save','Save Game Object',()=>({version:1,bestSeconds:time,hasRecord:true}));
          enter('create','save','尝试写入本机 EnergyRun 槽位。');
          const result=read('message','Condition',()=>saved);
          enter('save','message','根据返回值更新提示。',result?'已保存 '+time+' 秒':'写入失败，未更新纪录');
        }),
      step('从槽位加载游戏（Load Game from Slot）并重试',
        '菜单启动时先检查存档是否存在（Does Save Game Exist）。存在时从槽位加载游戏（Load Game from Slot），转换类型（Cast To BP_EnergyRecord），校验 Version、bHasRecord 及有效用时，再写到菜单显示。不兼容或缺档时显示「暂无纪录」。结果界面的重试按钮重新打开 L_EnergyRun。',
        '存在检查、读取、类型校验用白线定义次序，彩线传存档对象、版本及纪录。重新打开玩法地图建立新局，记录用独立的文件槽保留。',
        '用正确的槽名和用户索引。保存格式变更时先做版本迁移或保留旧档并提示，别自动用空值覆盖。',
        ['Does Save Game Exist','Load Game from Slot','Cast To BP_EnergyRecord','Branch','Open Level (by Object Reference)'],
        [begin,n('exists','检查存档是否存在（Does Save Game Exist）','纯数据','查找 EnergyRun / 用户 0。',0,1),
          branch(1),n('load','从槽位加载游戏（Load Game from Slot）','函数','以相同 Slot Name / User Index 读取。',2),
          n('cast','转换类型（Cast To BP_EnergyRecord）','分支流程','先判断子类，再用版本与数值校验。',3),
          n('validate','分支（Branch）','分支流程','Version=1 且存在有效通关纪录。',4),
          n('text','更新文本（SetText (Text)）','函数','展示本机最好成绩或空状态。',5)],
        [e('begin','Then','branch'),d('exists','Return Value','branch','Condition'),e('branch','True','load'),
          e('load','Then','cast'),d('load','Return Value','cast','Object'),e('cast','Then','validate'),e('validate','True','text')],
        [s('首次启动，槽位不存在',{slot:null}),s('有效纪录',{slot:{version:1,time:35}}),
          s('存档版本不兼容',{slot:{version:0,time:50}})],
        ({show,enter,read},{slot})=>{
          show('begin','菜单初始化。');
          const exists=read('branch','Condition',()=>Boolean(slot));
          enter('begin','branch','先检查文件槽是否存在。');
          if(!exists){show('branch','未创建存档槽。','暂无纪录');return;}
          enter('branch','load','使用同一槽名与用户索引读回。');
          const loaded=read('cast','Object',()=>slot);
          enter('load','cast','本例的文件对象类匹配。');
          enter('cast','validate','检查版本与有效用时。');
          if(loaded.version!==1||loaded.time<=0){show('validate','保留旧档，只显示安全状态。','旧档需要迁移');return;}
          enter('validate','text','菜单显示有效纪录。','最快 '+loaded.time+' 秒');
        }),
    ],
  };

  register('foundations',[flow,framework,input,gameLoop]);
})();
