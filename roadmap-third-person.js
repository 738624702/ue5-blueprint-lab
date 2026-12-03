/* Courses 5–8 · Third Person · a ruin with a puzzle, hazards and an exit. */
(() => {
  'use strict';
  const {node:n,exec:e,data:d,relation:r,scenario:s,quiz,step} = window.BlueprintLessonDetails;
  const {docs,register} = window.BlueprintRoadmap;
  const event=(id,title,detail,x=0,y=0)=>n(id,title,'事件',detail,x,y);
  const pure=(id,title,detail,x,y=1)=>n(id,title,'纯数据',detail,x,y);
  const call=(id,title,detail,x,y=0)=>n(id,title,'函数',detail,x,y);
  const gate=(x,y=0)=>n('gate','分支（Branch）','分支流程','读取 Condition，选择一个执行出口。',x,y);
  const get=(slug,title,...path)=>docs(title,['构建游戏',...path],slug);
  const cap=(v,min,max)=>Math.min(max,Math.max(min,v));
  const gameDoc=get('game-mode-and-game-state-in-unreal-engine','游戏模式与游戏状态（Game Mode and Game State）','Gameplay 框架','游戏模式与游戏状态');
  const saveDoc=get('saving-and-loading-your-game-in-unreal-engine','保存和加载游戏（Saving and Loading Your Game）','Gameplay 框架','保存和加载游戏');
  const inputDoc=get('enhanced-input-in-unreal-engine','增强输入（Enhanced Input）','输入','增强输入');
  const communicationDoc=get('blueprint-communication-usage-in-unreal-engine','蓝图通信用法（Blueprint Communication Usage）','Actor 通信','蓝图通信用法');
  const begin=event('begin','事件开始运行（Event BeginPlay）','实例进入游戏。');

  const movement={
    level:'初级',minutes:45,badge:'第 5 课 · 遗迹冒险',
    description:'搭建越肩镜头、相机相对移动和可反转的奔跑过渡。',
    outcome:'在转角、坡道和狭窄墙边用 WASD、鼠标、跳跃和 Shift 控制角色，镜头离开墙后复位。',
    premise:'新建第三人称模板（Third Person Template），选择标准变体（None）。复制模板地图为 L_Ruins，保留玩家起点（Player Start）与角色蓝图（Character Blueprint），自己搭出墙角和坡道。',
    concept:'控制器旋转（Control Rotation）作用于弹簧摇臂（Spring Arm）；角色移动组件（Character Movement Component）负责移动与朝向。时间轴（Timeline）只插值速度上限。',
    flow:['弹簧摇臂（Spring Arm）越肩取景','碰撞测试（Do Collision Test）','相机偏航决定水平移动','时间轴（Timeline）调整速度'],
    tags:['Spring Arm','Add Movement Input','Timeline'],
    officialDocs:[
      {
        title:'弹簧摇臂组件（USpringArmComponent）', path:['API 参考','Engine','USpringArmComponent'],
        url:'https://dev.epicgames.com/documentation/unreal-engine/API/Runtime/Engine/USpringArmComponent?application_version=5.8', kind:'docs',
      },
      get('creating-timelines-in-unreal-engine','创建时间轴（Creating Timelines）','蓝图可视化脚本','时间轴'),
      inputDoc,
    ],
    params:[['CameraBoom','350 cm / Socket Offset Y = 55 cm','目标臂长和右肩偏移'],['WalkSpeed / SprintSpeed','300 / 650 cm/s','移动组件速度上限'],['SprintTimeline','0.25 s / Float Alpha 0→1','线性过渡，可从当前位置反放']],
    pitfalls:[['靠墙抖动或穿墙','确认墙体阻挡 Camera 通道，保持 FollowCamera 的相对位置为零，越肩位移用 Socket Offset。'],['必须可独立转镜头','角色关闭 Use Controller Rotation Yaw，移动组件开启 Orient Rotation to Movement。'],['松开 Shift 速度卡住','Completed 和 Canceled 都接入 Reverse，别接 Reverse from End。']],
    check:'Play：原地移动鼠标时镜头改变、角色原地朝向保持；转镜头后按 W 沿其水平前向移动；贴墙缩臂；在奔跑半程松开 Shift 时平滑返回 300。',
    microChallenge:quiz('半程松开 Shift 时，哪个时间轴输入能从当前位置平滑减速？',['从末端反放（Reverse from End）','反放（Reverse）','从头播放（Play from Start）'],1,'Reverse 从现有播放时间向零返回。'),
    steps:[
      step('搭建越肩镜头与防穿墙',
        '在角色 Components 中保留 CameraBoom（Spring Arm）与其子组件 FollowCamera（Camera）。设置目标臂长（Target Arm Length）350，Socket Offset 的 Y=55。CameraBoom 勾选使用 Pawn 控制旋转（Use Pawn Control Rotation）和执行碰撞测试（Do Collision Test）；FollowCamera 自己关闭控制旋转。用 Details 检查墙的 Camera 响应。',
        '组件附着和引擎的碰撞探测无需事件白线。数据描述目标臂长与探测结果；弹簧臂会在受阻时缩短。',
        'Socket Offset 参与摇臂位置计算，避免将所有侧偏移都放在 Camera 上。本例的距离输出是概念模拟。',
        ['Spring Arm','Camera','Target Arm Length','Do Collision Test'],
        [n('boom','弹簧摇臂（Spring Arm）','组件','350 cm，Y 偏移 55 cm，阻挡时缩回。',0),
          n('cam','摄像机（Camera）','组件','挂在摇臂末端。',1)],
        [r('boom','末端位置','cam','附着位置')],
        [s('开阔区域',{wall:999}),s('靠墙',{wall:130}),s('墙未阻挡 Camera',{wall:130,ignore:true})],
        ({show,enter},{wall,ignore})=>{
          const arm=ignore?350:Math.min(wall,350);
          show('boom',arm===350?'保持目标臂长。':'探测到阻挡，缩回。');enter('boom','cam','镜头使用此次有效距离。','镜头距约 '+arm+' cm');
        }),
      step('让移动取控制器的水平朝向',
        '在模板 Move 图沿用 IA_Move（Axis2D）的已触发（Triggered）出口。获取控制旋转（Get Control Rotation）→ 拆分旋转体（Break Rotator）→ 构造旋转体（Make Rotator），只连接 Yaw。用获取前向向量（Get Forward Vector）与获取右向向量（Get Right Vector）计算方向。两次添加移动输入（Add Movement Input）分别接 Y、X；检查角色的朝向设置。',
        '白线依次应用两次移动；彩线携带移动轴和剔除俯仰后的世界方向。角色按移动方向转身，镜头仍由控制器控制。',
        '右移接 X，前进接 Y。仅用控制器 Yaw，避免俯仰改变水平输入。模板已有逻辑时不要重复绑定。',
        ['IA_Move','Get Control Rotation','Break Rotator','Make Rotator','Get Forward Vector','Get Right Vector','Add Movement Input'],
        [event('input','增强输入移动（IA_Move）','Triggered 提供 Axis2D。'),
          pure('rotation','获取控制旋转（Get Control Rotation）','含偏航、俯仰与横滚。',0),
          pure('break','拆分旋转体（Break Rotator）','仅连出 Yaw。',1),
          pure('make','构造旋转体（Make Rotator）','Pitch 和 Roll 留零。',2),
          pure('forward','获取前向向量（Get Forward Vector）','从水平 Rotator 计算。',3,1),
          pure('right','获取右向向量（Get Right Vector）','使用同一水平 Rotator。',3,2),
          call('move1','添加移动输入（Add Movement Input）','Scale Value=Y。',4),
          call('move2','添加移动输入（Add Movement Input）','Scale Value=X。',5)],
        [e('input','Triggered','move1'),e('move1','Then','move2'),d('rotation','Return Value','break','In Rot'),
          d('break','Yaw','make','Yaw'),d('make','Return Value','forward','In Rot'),
          d('make','Return Value','right','In Rot'),d('forward','Return Value','move1','World Direction'),
          d('right','Return Value','move2','World Direction'),d('input','Action Value Y','move1','Scale Value'),d('input','Action Value X','move2','Scale Value')],
        [s('镜头朝前，W+D',{yaw:0,x:1,y:1}),s('偏航 90° 后按 W',{yaw:90,x:0,y:1}),s('偏航 90°、抬头后按 W',{yaw:90,pitch:40,x:0,y:1})],
        ({show,enter,read},{yaw,pitch=0,x,y})=>{
          show('input','接收轴向输入。');
          const planar=()=>read('make','Yaw',()=>read('break','In Rot',()=>({yaw,pitch})).yaw)*Math.PI/180;
          const f=read('move1','World Direction',()=>{const a=read('forward','In Rot',planar);return [Math.cos(a),Math.sin(a)];});
          const forwardScale=read('move1','Scale Value',()=>y);enter('input','move1','叠加前后输入。');
          const right=read('move2','World Direction',()=>{const a=read('right','In Rot',planar);return [-Math.sin(a),Math.cos(a)];});
          const rightScale=read('move2','Scale Value',()=>x);
          const direction=f.map((v,i)=>Math.round((v*forwardScale+right[i]*rightScale)*100)/100);
          enter('move1','move2','上下俯仰不参与合成。','平面输入 ('+direction.join(', ')+')');
        }),
      step('用时间轴（Timeline）平滑奔跑',
        '增强输入（Enhanced Input）新建 IA_Sprint（Boolean），绑定左 Shift。创建 SprintTimeline，时长 0.25 秒，Alpha Float 轨道 0→1。Started 接播放（Play），Completed 和 Canceled 接反放（Reverse）。Update 白线接设置最大行走速度（Set Max Walk Speed），Alpha 接浮点线性插值（Lerp (Float)），A=300，B=650。',
        '按键只发播放命令，时间轴每次 Update 负责写速度。彩线传当前 Alpha；持续移动仍由 IA_Move 驱动。',
        'Set Max Walk Speed 的 Target 是 Character Movement。变量值是速度上限，和实际速度不是一回事。',
        ['IA_Sprint','Add Timeline','Lerp (Float)','Set Max Walk Speed'],
        [event('sprint','奔跑动作（IA_Sprint）','开始/释放/中断。'),call('timeline','时间轴（SprintTimeline）','Alpha 由播放位置决定。',1),
          pure('lerp','浮点线性插值（Lerp (Float)）','A=300，B=650。',2),
          call('speed','设置最大行走速度（Set Max Walk Speed）','目标 Character Movement。',3)],
        [e('sprint','Started','timeline','Play'),e('sprint','Completed','timeline','Reverse'),e('sprint','Canceled','timeline','Reverse'),
          e('timeline','Update','speed'),d('timeline','Alpha','lerp','Alpha'),d('lerp','Return Value','speed','Max Walk Speed')],
        [s('按住至全速',{pin:'Started',samples:[0,0.5,1]}),s('半程松开',{pin:'Completed',samples:[0.5,0.25,0]}),s('动作被取消',{pin:'Canceled',samples:[0.75,0]})],
        ({show,enter,read},{pin,samples})=>{
          show('sprint',pin+' 一次。');enter('sprint','timeline','从当前位置改变方向。',undefined,{pin});
          for(const sample of samples){
            const value=read('speed','Max Walk Speed',()=>300+350*read('lerp','Alpha',()=>sample));
            enter('timeline','speed','Update 写入速度上限。',value+' cm/s');
          }
        }),
      step('用坡道、转角和空中路径验收',
        '在 L_Ruins 保存一段可走坡道、低障碍与拐角。保持模板 IA_Jump 的 Started → 跳跃（Jump），Completed/Canceled → 停止跳跃（Stop Jumping）。将下落状态（Is Falling）设为诊断值，验证空中按 Shift 的规则：选择只允许落地启动，本例松键仍回到步速。',
        '按键白线经分支（Branch）选择是否进入播放；移动组件的下落状态是彩线。一次按键不触发多个跳跃。',
        '不要把 Reverse 也堵在地面判断里。用于调试的帧日志验证完成后关闭。',
        ['Jump','Stop Jumping','Is Falling','Branch','Timeline'],
        [event('sprint','奔跑动作（IA_Sprint）','已准备的 Started / Completed。'),
          pure('ground','下落状态（Is Falling）','从 Character Movement 获取，取反供分支。',0),
          gate(1),call('timeline','时间轴（SprintTimeline）','地面可 Play；释放仍可 Reverse。',2)],
        [e('sprint','Started','gate'),d('ground','NOT Is Falling','gate','Condition'),e('gate','True','timeline','Play'),
          e('sprint','Completed','timeline','Reverse')],
        [s('地面按下',{falling:false}),s('空中按下',{falling:true}),s('空中松开',{falling:true,release:true})],
        ({show,enter,read},{falling,release})=>{
          show('sprint','收到本次输入。');
          if(release){enter('sprint','timeline','释放不受地面条件限制。','Reverse');return;}
          const allowed=read('gate','Condition',()=>!falling);enter('sprint','gate','判断当前是否落地。');
          if(allowed)enter('gate','timeline','允许新加速。','Play');
          else show('gate','False，保持当前速度上限。','空中不启动奔跑');
        }),
    ],
  };

  const puzzle={
    level:'初级',minutes:50,badge:'第 6 课 · 遗迹冒险',
    description:'把钥匙、压力板和出口门接到一条交互规则，分别验证命中、重叠与重复拾取。',
    outcome:'拾取钥匙并压住压力板后，朝门按 E 才可开门；提示会指出当前缺少的条件。',
    premise:'沿用 L_Ruins，建立 BP_RuinsCharacter、BP_RuinsDoor、BP_RuinsPlate、BP_RuinsKey。门、开关等教学资产自行创建；每块压力板使用一个碰撞组件。',
    concept:'蓝图接口（Blueprint Interface）定义不同对象的共同交互；按键由角色统一接收。门锁、压力板和背包分别拥有自己的状态。',
    flow:['按 E 选择交互对象','重叠更新压力板','钥匙稳定 ID 入库','校验条件后开门'],
    tags:['Blueprint Interface','Line Trace By Channel','On Component Begin Overlap'],
    officialDocs:[communicationDoc,
      get('implementing-blueprint-interfaces-in-unreal-engine','实现蓝图接口（Implement Interface in Blueprint）','蓝图可视化脚本','蓝图接口'),
      get('traces-in-unreal-engine---overview','追踪概述（Traces Overview）','碰撞','追踪'),
    ],
    params:[['BPI_Use.Interact','Interactor: Actor','接收游戏角色提供的交互者引用'],['RequiredKeyId','Name · RuinsKey','物品以稳定 ID 识别'],['Plate Held / Door Open','Boolean','压板组合与门当前状态']],
    pitfalls:[['所有门一起响应','只有本次命中且实现接口的 Actor 接收消息。'],['一个 Actor 多个组件触发重叠','用 Pawn Capsule 专用响应或按对象维护重叠集合，离开时只移除对应对象。'],['门已开却重复执行','先提交 bDoorOpen，再播动画；已有标记时安全退出。']],
    check:'保持角色在板上、钥匙在库存且瞄准门时才开门。试没钥匙、松开板、重复拾取各一次；失败路径保持原状态并显示原因。',
    microChallenge:quiz('为何钥匙用固定 ID，而不把关卡里的 Actor 引用写入持久状态？',['固定 ID 能在重开关卡后重新识别物品','Actor 引用会自动指向新关卡同名物品','只要变量同名就可保存 Actor 实例'],0,'关卡切换会销毁原实例。固定 ID 可跨关卡重建状态。'),
    steps:[
      step('用角色的蓝图接口（Blueprint Interface）统一按 E',
        '创建 BPI_Use，新增无返回的 Interact(Interactor: Actor)，让门在类设置（Class Settings）中实现。角色 IA_Interact.Started 发按通道进行线条追踪（Line Trace By Channel），从摄像机位置沿前方取短距离。用拆分命中结果（Break Hit Result）取 Hit Actor，命中且有效时从对象引脚搜索带信封的 Interact (Message)，Target=Hit Actor。',
        '白线开始追踪并经过命中分支；彩线携带命中结果、目标与角色引用。每个对象自己实现 Interact。',
        '检查门是否阻挡选定 Trace Channel，空命中直接退出，普通墙不响应接口。',
        ['IA_Interact','Line Trace By Channel','Break Hit Result','Interact (Message)'],
        [event('use','交互动作（IA_Interact）','Started。'),call('trace','按通道进行线条追踪（Line Trace By Channel）','检测面前对象。',1),
          gate(2),pure('hit','拆分命中结果（Break Hit Result）','取 Hit Actor。',2),
          call('message','接口消息（Interact (Message)）','把角色 Self 作为 Interactor。',3)],
        [e('use','Started','trace'),e('trace','Then','gate'),d('trace','Return Value','gate','Condition'),d('trace','Out Hit','hit','Hit'),
          d('hit','Hit Actor','message','Target'),e('gate','True','message')],
        [s('对准门',{target:'门'}),s('对准墙',{target:'墙'}),s('对准空处',{target:null})],
        ({show,enter,read},{target})=>{
          show('use','发送交互意图。');enter('use','trace','读取本次命中。');
          const hit=read('gate','Condition',()=>target!==null);enter('trace','gate','分支验证。');
          if(!hit){show('gate','结束。','没有命中');return;}
          read('message','Target',()=>read('hit','Hit',()=>target));
          enter('gate','message','给该实例一次机会。',target==='门'?'门接收请求':'目标不实现接口');
        }),
      step('用碰撞重叠更新压力板',
        '给 BP_RuinsPlate 添加盒形碰撞（Box Collision）与可见网格。开启生成重叠事件（Generate Overlap Events）；Begin/End Overlap 检查 Other Actor 是否为可压板对象，在整数索引之外更稳妥的是维护 Actor 引用集合（Set），进入 Add、离开 Remove。比较集合是否为空，在变化时向门或规则对象通知 bPlateHeld。',
        '开始重叠与结束重叠各有一条白线；彩线传入对象和去重后的数量。两个物体压板时，一件离开仍保持开启。',
        '触发器和对象都要允许重叠。角色离开事件可能来自附属组件，建议只接受指定对象的根碰撞。',
        ['On Component Begin Overlap','On Component End Overlap','Add (Set)','Remove (Set)','Length'],
        [event('in','组件开始重叠（On Component Begin Overlap）','接受指定压板物体。'),
          event('out','组件结束重叠（On Component End Overlap）','移除同一个实例。',0,2),
          call('add','添加集合项（Add (Set)）','插入有效引用。',1),call('remove','移除集合项（Remove (Set)）','移除有效引用。',1,2),
          call('state','更新压板（Set bPlateHeld）','检查集合 Count > 0。',2,1)],
        [e('in','Out','add'),e('out','Out','remove'),d('in','Other Actor','add','Item'),d('out','Other Actor','remove','Item'),
          e('add','Then','state'),e('remove','Then','state')],
        [s('空板加入箱子',{prior:[],actor:'箱子',in:true}),s('两物体离开其一',{prior:['箱子','玩家'],actor:'玩家'}),
          s('最后一个离开',{prior:['玩家'],actor:'玩家'}),s('重复进入同一对象',{prior:['箱子'],actor:'箱子',in:true})],
        ({show,enter,read},sample)=>{
          const source=sample.in?'in':'out',op=sample.in?'add':'remove';
          const settled=new Set(sample.prior);show(source,'收到重叠事件。');
          const actor=read(op,'Item',()=>sample.actor);
          if(sample.in)settled.add(actor);else settled.delete(actor);
          enter(source,op,'应用集合操作。');enter(op,'state','根据剩余引用更新压板。','压板 '+(settled.size?'压下':'释放')+' · '+settled.size+' 个对象');
        }),
      step('拾取钥匙并去重',
        '在 BP_RuinsKey 的重叠事件中验证玩家，将 KeyId=RuinsKey 交给角色上的 KeyIds（Name Set）。先用包含（Contains）检查，再调用添加（Add），保存后销毁 Actor（Destroy Actor）。门与 HUD 读取同一背包状态，存档仍用稳定 ID。',
        '白线先验证、写入，再销毁场景拾取物。彩线传 ID；集合去重使重复进入不会增加钥匙数。',
        '不要把销毁放在条件判断前。做两把不同钥匙时，给每扇门明确配置 RequiredKeyId。',
        ['On Component Begin Overlap','Contains (Set)','Add (Set)','Destroy Actor'],
        [event('overlap','组件开始重叠（On Component Begin Overlap）','前置条件已验证玩家。'),
          pure('contains','包含（Contains (Set)）','比较 KeyIds 是否已有当前 ID。',0),gate(1),
          call('add','添加集合项（Add (Set)）','加入 RuinsKey。',2),call('destroy','销毁 Actor（Destroy Actor）','只销毁拾取物实例。',3)],
        [e('overlap','Out','gate'),d('contains','Return Value','gate','Condition'),e('gate','False','add'),e('add','Then','destroy')],
        [s('第一次拾取',{has:false}),s('重复重叠',{has:true})],
        ({show,enter,read},{has})=>{
          show('overlap','玩家进入钥匙碰撞。');
          const known=read('gate','Condition',()=>has);enter('overlap','gate','检查已存 ID。');
          if(known){show('gate','已入库，结束。','仍是 1 把钥匙');return;}
          enter('gate','add','写入 RuinsKey。');enter('add','destroy','移除拾取物。','已获得 RuinsKey');
        }),
      step('用门状态实现组合条件与提示',
        '门的接口事件交给 TryOpen。若未开门，用布尔与（AND Boolean）检查 HasRequiredKey、bPlateHeld；通过后先 Set bDoorOpen=true，再播放 DoorTimeline，Update 接设置相对旋转（Set Relative Rotation），Target 为门轴 Scene 组件。不通过时发回缺项提示。',
        '白线只允许有效路径播放。钥匙、压板和门状态是三个数据输入；错误路径只读状态。',
        '本练习允许门在首次打开后保持打开。若要自动关闭，另建明确的 CloseDoor 路径。不要用 Flip Flop 代替开门权限。',
        ['Event Interact','AND Boolean','Branch','Set Relative Rotation','DoorTimeline'],
        [event('interact','接口事件（Event Interact）','门实现的统一入口。'),
          pure('allowed','读取组合条件（CanOpenDoor）','有钥匙、板压下、门未开。',0),gate(1),
          call('open','播放门动画（DoorTimeline.Play）','先置 bDoorOpen 再播放。',2),
          call('hint','刷新提示（ShowInteractionHint）','告诉玩家缺少的条件。',2,1)],
        [e('interact','Then','gate'),d('allowed','Return Value','gate','Condition'),e('gate','True','open'),e('gate','False','hint')],
        [s('条件满足',{key:true,plate:true}),s('只有钥匙',{key:true,plate:false}),s('已有打开状态',{key:true,plate:true,open:true}),s('缺钥匙',{key:false,plate:true})],
        ({show,enter,read},state)=>{
          show('interact','读取本次交互状态。');
          const allowed=read('gate','Condition',()=>state.key&&state.plate&&!state.open);enter('interact','gate','决定是否提交开门。');
          if(allowed)enter('gate','open','标记并播放动画。','门已打开');
          else enter('gate','hint','状态不更改。',state.open?'门已经打开':state.key?'需要压住压力板':'需要遗迹钥匙');
        }),
    ],
  };

  const health={
    level:'进阶',minutes:50,badge:'第 7 课 · 遗迹冒险',
    description:'抽出独立生命组件，处理伤害、受击回调与一次性死亡。',
    outcome:'角色和练习守卫复用同一生命组件，危险区伤害经过统一入口，始终按合法血量通知界面。',
    premise:'保留 BP_RuinsCharacter；新建蓝图 Actor 组件（Actor Component）AC_HealthComponent，添加到角色和可选的练习守卫 BP_RuinsGuard。单机练习。',
    concept:'应用伤害（Apply Damage）通知目标 Actor，任意伤害事件（Event AnyDamage）转发给其生命组件。组件保存血量并发事件分发器（Event Dispatcher）；显示与音效只是监听者。',
    flow:['初始化生命组件','Apply Damage → Event AnyDamage','钳制并通知','反馈与危险区验收'],
    tags:['AC_HealthComponent','Apply Damage','Event AnyDamage'],
    officialDocs:[
      get('components-in-unreal-engine','组件（Components）','Gameplay 框架','组件'),
      get('events-in-unreal-engine','事件：任意伤害（Events: Event AnyDamage）','蓝图可视化脚本','事件'),
      get('BlueprintAPI/Game/Damage/ApplyDamage','应用伤害（Apply Damage）','蓝图 API','游戏与伤害'),
    ],
    params:[['MaxHealth / CurrentHealth','Float · 100','组件持有的合法血量'],['bDead','Boolean · false','一次性死亡保护'],['伤害事件','OnHealthChanged(Current, Max) / OnDeath','分别更新 UI 与规则']],
    pitfalls:[['角色和组件各自扣血','角色只转发，唯一的血量写入点放在组件。'],['重叠一次扣多次','入区伤害使用选择性的开始重叠；持续伤害由单一定时器定频触发。'],['从 0 继续收到伤害','死后早退。写入 bDead 后再广播 OnDeath。']],
    check:'初始 100，收到 25 后为 75，20 受 30 后为 0。玩家倒下单次广播死亡，伤害源和 HUD 均无需拥有生命变量。',
    microChallenge:quiz('HUD 应该在哪里写 CurrentHealth？',['刷新血条时写一次','由 AC_HealthComponent 统一写，HUD 只监听','在玩家控制器的 Tick 中写'],1,'生命组件是状态的拥有者，HUD 只显示最新的合法血量。'),
    steps:[
      step('在 Actor 组件（Actor Component）初始化共享血量',
        '创建 AC_HealthComponent。组件中新建 Float MaxHealth=100、CurrentHealth，Boolean bDead=false。组件的事件开始运行（Event BeginPlay）先把非负 MaxHealth 赋给 CurrentHealth。给角色和可选守卫添加该组件。组件的 Initialize/BeginPlay 可重用同一个初始化方法。',
        '白线决定初始化时写入；彩线把各实例的 MaxHealth 交给 CurrentHealth。每个组件实例各自存数据。',
        'MaxHealth 必须为正；演示将无效上限限制为 0，实际项目应阻止生成零上限角色或显式初始化死亡状态。',
        ['Actor Component','Event BeginPlay','Max (Float)','Set CurrentHealth'],
        [begin,pure('max','最大值（Max (Float)）','保护配置不小于 0。',0),
          call('set','设置生命（Set CurrentHealth）','写入本组件实例。',1)],
        [e('begin','Then','set'),d('max','Return Value','set','CurrentHealth')],
        [s('玩家',{max:100}),s('弱小守卫',{max:45}),s('错误的上限',{max:-10})],
        ({show,enter,read},{max})=>{
          show('begin','组件准备。');const hp=read('set','CurrentHealth',()=>Math.max(0,max));
          enter('begin','set','保存初始值。','CurrentHealth = '+hp);
        }),
      step('让应用伤害（Apply Damage）进入组件',
        '在练习危险区 BP_RuinsHazard 的盒形碰撞（Box Collision）开始重叠后确认 Other Actor 是可受伤的玩家，应用伤害（Apply Damage），Damaged Actor=该玩家，Base Damage=25。玩家蓝图的任意伤害事件（Event AnyDamage）执行 ApplyHealthDamage，Target=AC_HealthComponent，Amount 接 Damage。',
        '两个 Actor 的白线由引擎伤害派发衔接；彩线传目标、金额与组件引用。图中灰线表示引擎跨 Actor 的派发。',
        '单机走本地权威端。多人时不要从非权威客户端直接调用 Apply Damage，也不要让组件与角色各扣一次。',
        ['Apply Damage','Event AnyDamage','ApplyHealthDamage'],
        [event('overlap','组件开始重叠（On Component Begin Overlap）','已检查触发对象。'),
          call('damage','应用伤害（Apply Damage）','Base Damage=25。',1),
          event('any','任意伤害事件（Event AnyDamage）','目标角色接收引擎事件。',2),
          call('forward','组件扣血（ApplyHealthDamage）','本课自定义 AC_HealthComponent 函数。',3)],
        [e('overlap','Out','damage'),d('overlap','Other Actor','damage','Damaged Actor'),
          r('damage','引擎派发','any','目标 Actor'),e('any','Out','forward'),d('any','Damage','forward','Amount')],
        [s('玩家进入危险区',{player:true}),s('非玩家对象',{player:false})],
        ({show,enter,read},{player})=>{
          show('overlap','检查重叠对象。');
          if(!player){show('overlap','过滤掉非玩家实例。','没有伤害请求');return;}
          read('damage','Damaged Actor',()=> 'BP_RuinsCharacter');enter('overlap','damage','提交演示伤害。');
          enter('damage','any','引擎将事件派发给目标。');const amount=read('forward','Amount',()=>25);
          enter('any','forward','把伤害转交给唯一组件。','组件收到 '+amount+' 点伤害');
        }),
      step('钳制 Float 并保证死亡只提交一次',
        '在组件自定义事件（Custom Event）ApplyHealthDamage 入口跳过 bDead 或非正 Amount。计算减法（Subtract）CurrentHealth−Amount，通过钳制（Clamp (Float)）限定 [0, MaxHealth]。写入后广播 OnHealthChanged。等于 0 时先 Set bDead=true，再 Call OnDeath。',
        '减法与 Clamp 属于彩线运算。先执行写入再广播，监听者能读到一致状态。死后分支提前退出。',
        '暴露给伤害系统时拒绝负伤害，将治疗放到独立方法也使用 Clamp。治疗复活需要另定规则。',
        ['Subtract','Clamp (Float)','Branch','Call OnHealthChanged','Call OnDeath'],
        [event('apply','组件扣血（ApplyHealthDamage）','检查 Amount 和 bDead。'),
          pure('calc','钳制（Clamp (Float)）','限制 CurrentHealth−Amount。',0),gate(1),
          call('write','写入生命并广播（OnHealthChanged）','先持久化本组件状态。',2),
          call('death','调用死亡分发器（Call OnDeath）','标记 bDead 后只广播一次。',3)],
        [e('apply','Then','gate'),e('gate','True','write'),d('calc','Return Value','write','CurrentHealth'),
          e('write','归零后的白线','death')],
        [s('普通受击',{hp:100,damage:25}),s('致死受击',{hp:20,damage:30}),s('死后再受击',{hp:0,damage:25,dead:true})],
        ({show,enter,read},{hp,damage,dead})=>{
          show('apply','Amount='+damage+'。');enter('apply','gate','先确认仍可扣血。');
          if(dead||damage<=0){show('gate','忽略本次输入。','没有新伤害');return;}
          const current=read('write','CurrentHealth',()=>cap(hp-damage,0,100));
          enter('gate','write','保存与通知同时使用新值。','HP '+current);
          if(current===0)enter('write','death','先记 bDead，再通知关卡。','死亡通知一次');
        }),
      step('订阅受击反馈并验收危险区',
        '角色绑定 OnHealthChanged，在血量下降时触发自制受击闪烁或播放动画蒙太奇（Play Anim Montage）。规则对象绑定 OnDeath，用玩家死亡结束本局。可选：给守卫配 AI 控制器（AI Controller）与导航网格边界体积（Nav Mesh Bounds Volume），在两个点间使用 AI 移动到（AI Move To）；第 11 课细讲追击。',
        '组件广播通过灰线派发多个回调。角色执行表现，规则执行失败判定。每个回调有自己的白线。',
        '受击动画不是血量状态的来源。换角色或回到菜单时解绑旧组件；重复进入危险区仍只按规定扣血。',
        ['Bind Event to OnHealthChanged','Play Anim Montage','AI Move To','OnDeath'],
        [event('changed','生命变化（OnHealthChanged）','组件已写入。'),event('dead','死亡（OnDeath）','只触发一次。',0,2),
          call('feedback','播放动画蒙太奇（Play Anim Montage）','本地受击表现。',1),
          call('loss','提交失败（ResolveRun）','本练习游戏模式的规则。',1,2)],
        [e('changed','Then','feedback'),e('dead','Then','loss')],
        [s('普通受击',{hp:75}),s('已经归零',{hp:0})],
        ({show,enter},{hp})=>{
          show('changed','血量更新为 '+hp+'。');enter('changed','feedback','刷新表现。','HP '+hp);
          if(hp===0){show('dead','第一次归零。');enter('dead','loss','规则提交失败。','结果：失败');}
        }),
    ],
  };

  const hud={
    level:'进阶',minutes:55,badge:'第 8 课 · 遗迹冒险闭环',
    description:'让血条、目标提示与结果面板响应同一份状态，并保存通关纪录。',
    outcome:'从遗迹入口到开门、抵达终点或倒下、显示结果、重试、重新启动后读档，形成可重复验收的闭环。',
    premise:'沿用 L_Ruins 与已完成的门、压板和 AC_HealthComponent。创建 BP_RuinsMode、WBP_RuinsHUD、WBP_RuinsResult、BP_RuinsRecord。可复用第 4 课的菜单与输入模式切换。',
    concept:'游戏模式（GameMode）决定回合唯一结果；本机玩家控制器（PlayerController）显示用户界面（UMG），通过事件驱动刷新。存档（SaveGame）写可重建的纪录。',
    flow:['创建 HUD 并首刷','用事件刷新血条与提示','提交胜负并显示结果','纪录保存、读档与重开'],
    tags:['Set Percent','GameMode','Save Game to Slot'],
    officialDocs:[gameDoc,saveDoc,
      get('umg-ui-designer-quick-start-guide-in-unreal-engine','UMG UI 设计器快速入门（UMG UI Designer Quick Start Guide）','用户界面','UMG 快速入门'),
      get('optimization-guidelines-for-umg-in-unreal-engine','UMG 优化指南（Optimization Guidelines for UMG）','用户界面','事件更新'),
    ],
    params:[['RunState','Playing / Won / Lost','GameMode 中唯一来源'],['HUD','HealthPercent 0–1 / ObjectiveHint Text','在本机读初始值并监听'],['SaveSlot','RuinsRecord / 0','保存 bHasWin 与 BestSeconds，独立于通用课与竞技场']],
    pitfalls:[['HUD 只在到达终点时才显示正确','绑定后立即读取组件当前值并首刷。'],['结算 UI 打开两份','Rules 从 Playing 退出后不接受第二个结果；PlayerController 持有唯一结果控件。'],['失败覆盖原纪录','只比较有效胜利用时，确认写入返回值。']],
    check:'三条验收路线：有钥匙、板压下、开门且存活进入出口→胜利；带伤到终点但门未开→继续；生命归零→失败。通关后退出应用，重开能读同一槽位纪录。',
    microChallenge:quiz('在同一帧收到死亡和出口事件，怎样防止两个结算面板？',['按先进入且仍在 Playing 的有效路径只提交一次，之后拒绝','两个回调各创建一次结果 Widget','用 Tick 每帧检查并关闭较早的面板'],0,'规则在广播前先提交唯一终态。与死亡有关的资格检查使用本帧已提交的有效生命状态。'),
    steps:[
      step('本机创建 HUD、绑定后首刷',
        '在 BP_RuinsController 准备受控角色后调用创建控件（Create Widget），Class=WBP_RuinsHUD，Owning Player=Self。保存引用，再添加到视口（Add to Viewport）。对角色的生命组件绑定事件（Bind Event to OnHealthChanged），并主动显示 InitialHP。Pawn 变化时解绑原组件，再绑定新实例。',
        '创建、添加、订阅是一串白线。传给 UI 的引用和彩色数据来自本机控制器及其受控组件。',
        '不要从 GameMode 向远端构造 Widget。单机里也只在本机控制器创建一次，重生时复用窗口。',
        ['Create Widget','Add to Viewport','Bind Event to OnHealthChanged'],
        [begin,call('create','创建控件（Create Widget）','类选 WBP_RuinsHUD。',1),
          call('view','添加到视口（Add to Viewport）','Target 为返回的实例。',2),call('bind','绑定后首刷（Bind + Refresh）','订阅当前生命组件。',3)],
        [e('begin','Then','create'),e('create','Then','view'),d('create','Return Value','view','Target'),e('view','Then','bind')],
        [s('新开局满血',{hp:100}),s('重新创建界面时已受伤',{hp:75})],
        ({show,enter,read},{hp})=>{
          show('begin','本机界面准备。');enter('begin','create','创建实例。');read('view','Target',()=> 'WBP_RuinsHUD');
          enter('create','view','显示 HUD。');enter('view','bind','绑定后读取当前血量。','首刷 HP '+hp);
        }),
      step('事件驱动更新血条和出口提示',
        'WBP_RuinsHUD 使用进度条（Progress Bar）HealthBar 和文本块（Text Block）ObjectiveText。OnHealthChanged(Current, Max) 先做 Max>0 流程分支，再计算 Clamp(Current/Max,0,1)，调用设置百分比（Set Percent）。独立 OnObjectiveChanged 只做设置文本（SetText (Text)）。',
        '生命与目标各有白线；进度百分比与提示是两种彩色数据。状态变化才刷新，无需每帧绑定。',
        'Max=0 用明确的 Branch 回退为零，别在无效路径求除法。不要让 HUD 代写生命值。',
        ['Progress Bar','Set Percent','SetText (Text)','Clamp (Float)','Branch'],
        [event('hp','生命变化（OnHealthChanged）','来自组件。'),pure('percent','归一化（Clamp / Divide）','先检查上限。',1),
          call('bar','设置百分比（Set Percent）','健康条 0–1。',2),
          event('goal','目标变化（OnObjectiveChanged）','来自机关或规则。',0,2),
          call('label','设置文本（SetText (Text)）','显示目标提示。',2,2)],
        [e('hp','Then','bar'),d('percent','Ratio','bar','In Percent'),e('goal','Then','label'),d('goal','Hint','label','In Text')],
        [s('角色受伤',{hp:75,max:100}),s('上限无效',{hp:25,max:0}),s('出口还缺钥匙',{hint:'寻找遗迹钥匙'})],
        ({show,enter,read},{hp,max,hint})=>{
          if(hint){show('goal','目标已变更。');const text=read('label','In Text',()=>hint);enter('goal','label','改写目标提示。',text);return;}
          show('hp','生命发生变化。');const p=read('bar','In Percent',()=>max>0?cap(hp/max,0,1):0);
          enter('hp','bar','更新填充比例。','血条 '+p*100+'%');
        }),
      step('判断胜负与打开结果面板',
        '在 BP_RuinsMode 添加 Playing/Won/Lost，并实现 TryResolve。出口 Box 的玩家重叠只有 bDoorOpen 且玩家仍存活时可提交 Won；生命组件 OnDeath 可提交 Lost。任一路径先检查仍在 Playing，写终态并停掉危险区和计时器，再通知本机控制器显示结果与重试按钮。',
        '两个来源都走一个白线入口。彩线携带门、生命和当前状态；GameMode 写终态后才让 UMG 获得显示值。',
        '读到生命已归零时出口不能判胜。规定临界结果顺序，明确尝试重复通知不应改判。',
        ['GameMode','Branch','Set RunState','Event Dispatcher','Create Widget'],
        [event('request','尝试结算（TryResolve）','来自出口或死亡事件。'),
          pure('allowed','检查结果资格（CanResolve）','仍 Playing 且符合对应条件。',0),gate(1),
          call('write','提交终态（Set RunState）','只提一次。',2),call('display','显示结果（WBP_RuinsResult）','本机控制器响应通知。',3)],
        [e('request','Then','gate'),d('allowed','Return Value','gate','Condition'),e('gate','True','write'),r('write','结算通知','display','显示结果')],
        [s('开门并存活',{state:'Playing',door:true,alive:true}),s('门未开',{state:'Playing',door:false,alive:true}),
          s('生命归零',{state:'Playing',death:true}),s('结算后又收到请求',{state:'Won',death:true})],
        ({show,enter,read},state)=>{
          show('request','收到一个请求。');
          const valid=read('gate','Condition',()=>state.state==='Playing'&&(state.death||state.door&&state.alive));
          enter('request','gate','检查当前状态与请求资格。');
          if(!valid){show('gate','保持原状态。',state.state);return;}
          const outcome=state.death?'失败':'胜利';
          enter('gate','write','提交终态。',outcome);enter('write','display','显示一次。','结果面板：'+outcome);
        }),
      step('写入遗迹存档并支持重试',
        '从结果页保存通关时的有效用时。创建存档对象（Create Save Game Object）BP_RuinsRecord，包括 Version、bHasWin、BestSeconds。保存游戏到槽位（Save Game to Slot）使用 RuinsRecord / 0；菜单启动用从槽位加载游戏（Load Game from Slot）读回，转换类型并验版本。结果页重试按钮用打开关卡（Open Level）加载 L_Ruins。',
        '白线执行比较、写槽与重试；持久化值只包含纪录。重开地图会清楚地初始化本轮钥匙、压板和血量。',
        '验证首次启动、失败、慢纪录和写盘失败。恢复故事进度时存稳定 ID，而非地图实例引用。',
        ['Create Save Game Object','Save Game to Slot','Load Game from Slot','Open Level'],
        [event('result','收到结算（OnRunResolved）','结果已确定。'),pure('compare','比较纪录（IsNewRecord）','仅有效胜利更新。',0),gate(1),
          call('save','保存游戏到槽位（Save Game to Slot）','RuinsRecord / 0。',2),
          event('retry','重试点击（On Clicked）','结果按钮。',0,2),call('open','打开关卡（Open Level）','重新加载 L_Ruins。',2,2)],
        [e('result','Then','gate'),d('compare','Return Value','gate','Condition'),e('gate','True','save'),e('retry','Then','open')],
        [s('更快的有效通关',{won:true,time:34,best:42}),s('首次通关',{won:true,time:55,best:null}),
          s('失败不能覆写',{won:false,time:30,best:42}),
          s('点击重试',{retry:true})],
        ({show,enter,read},state)=>{
          if(state.retry){show('retry','用户重试。');enter('retry','open','地图重新初始化。','重新进入 L_Ruins');return;}
          show('result','开始比较纪录。');const eligible=read('gate','Condition',()=>state.won&&state.time>0&&(state.best===null||state.time<state.best));
          enter('result','gate','只有有效更快通关才更新。');
          if(eligible)enter('gate','save','写槽成功的示例。','遗迹最快 '+state.time+' 秒');
          else show('gate','本局不写槽。','保留 '+state.best+' 秒');
        }),
    ],
  };

  register('third-person',[movement,puzzle,health,hud]);
})();
