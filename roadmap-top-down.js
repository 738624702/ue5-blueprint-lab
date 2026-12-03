/* Courses 17–20 · Top Down · a delivery and skill challenge. */
(() => {
  'use strict';
  const {node:n,exec:e,data:d,relation:r,scenario:s,quiz,step} = window.BlueprintLessonDetails;
  const {docs,register} = window.BlueprintRoadmap;
  const event=(id,name,detail,x=0,y=0)=>n(id,name,'事件',detail,x,y);
  const pure=(id,name,detail,x,y=1)=>n(id,name,'纯数据',detail,x,y);
  const call=(id,name,detail,x,y=0)=>n(id,name,'函数',detail,x,y);
  const gate=(x,y=0)=>n('gate','分支（Branch）','分支流程','检查 Condition 并选择一个执行出口。',x,y);
  const ref=(title,slug,...path)=>docs(title,['构建游戏',...path],slug);
  const modeRef=ref('游戏模式与游戏状态（Game Mode and Game State）','game-mode-and-game-state-in-unreal-engine','Gameplay 框架','游戏模式与游戏状态');
  const saveRef=ref('保存和加载游戏（Saving and Loading Your Game）','saving-and-loading-your-game-in-unreal-engine','Gameplay 框架','存档与读档');
  const uiRef=ref('UMG 优化指南（Optimization Guidelines for UMG）','optimization-guidelines-for-umg-in-unreal-engine','用户界面','事件更新');
  const traceRef=ref('追踪概述（Traces Overview）','traces-in-unreal-engine---overview','碰撞','追踪');

  const aim={
    level:'进阶',minutes:55,badge:'第 17 课 · 俯视挑战',
    description:'从官方 Top Down 模板建立指向输入，定位地面、显示范围预览并处理一次技能请求。',
    outcome:'保留模板点击移动，用独立按键预览范围并激活虚构训练信标；无效地形、远距离或冷却期间不生效。',
    premise:'用俯视角模板（Top Down Template）的标准变体（None），另存地图为 L_TopDownTrial。放置自己制作的信标 BP_TrainingBeacon、目标区域和允许定位的地面。运动与技能分别绑定。',
    concept:'玩家控制器（PlayerController）负责鼠标到场景的追踪。角色或技能组件保存冷却与范围规则。范围指示器是显示，不是命令的最终裁决。',
    flow:['鼠标投影到地面','角色按水平朝向转向','复用范围指示器','提交技能并激活信标'],
    tags:['Get Hit Result Under Cursor by Channel','Find Look at Rotation','Sphere Overlap Actors'],
    officialDocs:[traceRef,
      ref('增强输入（Enhanced Input）','enhanced-input-in-unreal-engine','输入','增强输入'),
      {title:'按通道获取光标下命中结果（Get Hit Result Under Cursor by Channel）',
        path:['API 参考','Engine','APlayerController','GetHitResultUnderCursorByChannel'],
        url:'https://dev.epicgames.com/documentation/unreal-engine/API/Runtime/Engine/APlayerController?application_version=5.8',kind:'docs'},
      {title:'球形范围重叠（Sphere Overlap Actors）',
        path:['API 参考','Engine','UKismetSystemLibrary','SphereOverlapActors'],
        url:'https://dev.epicgames.com/documentation/unreal-engine/API/Runtime/Engine/Kismet/UKismetSystemLibrary/SphereOverlapActors?application_version=5.5',kind:'docs'},
    ],
    params:[['Targeting Channel','TrialGround','仅允许定位的地面参与预览'],['Range / Radius','650 / 180 cm','示例点击距离、信标查询半径'],['IA_ConfirmSkill','Boolean · Q','模板点击移动继续使用原键位']],
    pitfalls:[['指示圈落在墙上或 UI 下方','只接受 TrialGround 命中并在 UI 捕获输入时跳过技能采样。'],['鼠标进入空白后使用上次位置','每次确认重新查 Hit 和距离；失败立即隐藏预览并回退。'],['技能一次触发多个相同对象','重叠结果按 Actor 去重或在事件接收端检查本轮 ID。']],
    check:'点击移动、对空处、超范围、UI 上方、冷却中与范围内多个信标均测试。一次有效技能只通知本轮影响的对象，不移动角色或依赖指示器位置。',
    microChallenge:quiz('为什么按下确认时还要重新验证光标命中和距离？',['因为指示器只能由 UI 生成','预览位置可能已过期，规则需要本次有效输入','因为每次需要重新生成角色'],1,'随鼠标显示的外观不保证本次目标仍有效。'),
    steps:[
      step('从俯视控制器读取光标下的地面',
        '在模板 PlayerController 保留原点击移动，并在练习地图新建 TrialGround 通道。允许定位的地面 Block，遮挡/道具按规则选择 Ignore。开始瞄准时调用按通道获取光标下命中结果（Get Hit Result Under Cursor by Channel），用拆分命中结果（Break Hit Result）取 Impact Point；Return Value=false 时清除有效目标。',
        '白线读取一次鼠标投影；彩线传命中点与成功标记。游戏规则以当前命中为准。',
        '确认本机可见鼠标且未处于只接收 UI 输入的状态；旧节点 Get Hit Result Under Cursor 已有按通道版本。',
        ['Get Hit Result Under Cursor by Channel','Break Hit Result','Branch'],
        [event('aim','采样指向（SampleAim）','进入技能瞄准后采样。'),
          call('hit','按通道获取光标下命中结果（Get Hit Result Under Cursor by Channel）','通道只取合法地面。',1),
          pure('break','拆分命中结果（Break Hit Result）','选 Impact Point。',1),
          gate(2),call('point','设置目标点（Set TargetPoint）','只在命中时保存本次结果。',3)],
        [e('aim','Then','hit'),e('hit','Then','gate'),d('hit','Return Value','gate','Condition'),
          d('hit','Hit Result','break','Hit'),d('break','Impact Point','point','TargetPoint'),e('gate','True','point')],
        [s('光标在练习地面',{hit:[240,160,0]}),s('光标在无效区域',{hit:null})],
        ({show,enter,read},{hit})=>{
          show('aim','读取当前像素的场景目标。');enter('aim','hit','执行本次场景追踪。');
          const found=read('gate','Condition',()=>Boolean(hit));enter('hit','gate','校验命中。');
          if(!found){show('gate','隐藏旧指示器。','没有地面目标');return;}
          const location=read('point','TargetPoint',()=>read('break','Hit',()=>hit));
          enter('gate','point','保存当前目标。','目标 ('+location.join(', ')+')');
        }),
      step('用俯视朝向向量控制转身',
        '保持点击移动时的模板朝向。按住瞄准时用查找观察旋转（Find Look at Rotation），Start=角色位置，Target=本次有效的地面点；拆分旋转体（Break Rotator）只使用 Yaw，再设置 Actor 旋转（Set Actor Rotation）。如果移动组件会同时拉回朝向，瞄准时暂时关闭 Orient Rotation to Movement，退出时恢复。',
        '纯数据链算位置与水平偏航；设置旋转需白线。在有独占的瞄准态时才写角色转向。',
        '目标与角色太近时不更新朝向。测试退出瞄准后普通移动是否恢复。',
        ['Find Look at Rotation','Break Rotator','Make Rotator','Set Actor Rotation'],
        [event('update','更新角色朝向（UpdateAimFacing）','只送有效地面点。'),
          pure('look','查找观察旋转（Find Look at Rotation）','Start=角色位置。',0),
          pure('yaw','重组水平朝向（Break/Make Rotator）','保留 Yaw。',1),
          call('face','设置 Actor 旋转（Set Actor Rotation）','仅用于瞄准态。',2)],
        [e('update','Then','face'),d('look','Return Value','yaw','Rotation'),d('yaw','Yaw Only','face','New Rotation')],
        [s('指向正右',{x:0,y:100}),s('指向斜前方',{x:100,y:100}),s('目标与角色重合',{x:0,y:0})],
        ({show,enter,read},{x,y})=>{
          show('update','检查是否有足够的平面距离。');
          if(x===0&&y===0){show('update','忽略零向量。','保留原朝向');return;}
          const yaw=read('face','New Rotation',()=>read('yaw','Rotation',()=>Math.round(Math.atan2(y,x)*180/Math.PI)));
          enter('update','face','以水平偏航应用朝向。','Yaw = '+yaw+'°');
        }),
      step('复用一份范围指示器并校验距离',
        '用自己制作的半透明圆形 BP_AimMarker，仅在进入瞄准时生成一次。可用短周期定时器（Set Timer by Event）更新位置，在目标命中且距离小于等于 650 cm 时设置 Actor 位置（Set Actor Location）并显示。离开技能或 UI 抢占输入时清定时器或隐藏这份预览。',
        '白线仅更新移动的预览对象。距离与目标点来自彩线；可见只代表当前预览有效。',
        '避免每次采样生成一个 Actor。无效区域应清除目标；预览和技能命令都独立验证范围。',
        ['Set Timer by Event','Set Actor Location','Set Actor Hidden In Game','Branch'],
        [event('sample','预览刷新（RefreshAimPreview）','瞄准时按需执行。'),
          pure('range','检查瞄准范围（IsTargetInRange）','有效命中且欧几里得距离 ≤650。',0),gate(1),
          call('move','设置 Actor 位置（Set Actor Location）','更新同一个指示圆实例。',2),
          call('hide','隐藏 Actor（Set Actor Hidden In Game）','旧预览失效。',2,1)],
        [e('sample','Then','gate'),d('range','Return Value','gate','Condition'),e('gate','True','move'),e('gate','False','hide')],
        [s('范围内',{distance:500}),s('距离超限',{distance:700}),s('没有命中',{distance:null})],
        ({show,enter,read},{distance})=>{
          show('sample','采样当前鼠标地面目标。');const allowed=read('gate','Condition',()=>distance!==null&&distance<=650);
          enter('sample','gate','校验范围。');enter('gate',allowed?'move':'hide','更新可见状态。',allowed?'指示器已移动':'指示器隐藏');
        }),
      step('确认一次范围技能并派发信标消息',
        '绑定 IA_ConfirmSkill.Started，确认时重取目标与范围。非冷却且目标有效才锁定本次请求。用球形范围重叠（Sphere Overlap Actors）查本例 BP_TrainingBeacon 的对象类型；用逐项循环（For Each Loop）向有效且未激活的信标发接口消息（ActivateBeacon (Message)）。信标自己防重。',
        '白线从确认进入规则查询，彩线是本次中心、半径与对象数组。激活反馈从信标或模式广播，UI 不负责改状态。',
        '显示成功不等于命中；没有合法对象也要给提示。Overlap 的 Actor 过滤、对象类型和活动状态缺一不可。',
        ['Sphere Overlap Actors','For Each Loop','ActivateBeacon (Message)','Branch'],
        [event('confirm','技能确认（IA_ConfirmSkill Started）','重取一次有效位置。'),
          gate(1),call('overlap','球形范围重叠（Sphere Overlap Actors）','只查训练信标类型。',2),
          call('signal','信标消息（ActivateBeacon (Message)）','遍历已验证对象。',3)],
        [e('confirm','Then','gate'),e('gate','True','overlap'),e('overlap','遍历有效对象','signal'),
          d('overlap','Out Actors','signal','Target（当前项）')],
        [s('两个新信标',{valid:true,before:[],hits:['A','B','A']}),s('旧信标不重复',{valid:true,before:['A'],hits:['A','B']}),
          s('正处在冷却中',{valid:false,before:[],hits:['A']})],
        ({show,enter,read},{valid,before,hits})=>{
          show('confirm','重新核对资格。');enter('confirm','gate','不使用上一帧的预览值。');
          if(!valid){show('gate','不发送技能。','技能被拒绝');return;}
          enter('gate','overlap','取对象集合。');
          const known=new Set(before);let count=0;
          for(const hit of new Set(hits)){
            if(known.has(hit))continue;
            const actor=read('signal','Target（当前项）',()=>hit);
            known.add(actor);count++;enter('overlap','signal','激活 '+actor+'。');
          }
          show('overlap','汇总已提交结果。','新激活 '+count+' 个信标');
        }),
    ],
  };

  const items={
    level:'进阶',minutes:55,badge:'第 18 课 · 俯视挑战',
    description:'用数据表定义物品，用库存组件处理拾取、堆叠和快捷栏，最终把物品交付给终点。',
    outcome:'数据行能驱动同一拾取蓝图显示不同道具。未知行、满背包、重复使用都安全退出。',
    premise:'沿用 L_TopDownTrial。创建 S_ItemData、DT_TrialItems、BP_TrialPickup 和 AC_Inventory。放两种自制道具，示例为 EnergyCell 与 KeyBadge。',
    concept:'结构体（Struct）给物品字段定义形状，数据表（Data Table）保存静态定义。背包只保存 ItemId、数量与槽位，物品的运行时数量不写回数据表。',
    flow:['定义结构体和表行','按稳定行名查物品','处理容量和剩余道具','用快捷栏验证消耗'],
    tags:['Data Table','Get Data Table Row','Struct'],
    officialDocs:[
      ref('数据驱动 Gameplay 元素（Data Driven Gameplay Elements）','data-driven-gameplay-elements-in-unreal-engine','Gameplay 框架','数据表'),
      ref('蓝图变量（Blueprint Variables）','blueprint-variables-in-unreal-engine','蓝图可视化脚本','变量与类型'),
      ref('结构体变量（Struct Variables）','blueprint-struct-variables-in-unreal-engine','蓝图可视化脚本','结构体'),
    ],
    params:[['S_ItemData','DisplayName: Text · MaxStack: Integer · Icon: Soft Object','表行保存静态配置'],['Inventory Entry','ItemId: Name · Quantity: Integer','运行时库存，行名与 ItemId 相同'],['Hotbar Slots','3 · 索引 0–2','空槽有明确的无效或空 ID']],
    pitfalls:[['把 DataTable 当可变库存','表行是定义来源，数量变化写角色库存组件。'],['行名不存在时继续 Break Row','先处理 Row Not Found，避免默认值伪装成可用物品。'],['装满以后物品被吞','只消耗成功转移的数量，剩余继续留在原拾取对象。']],
    check:'查两种合法行和一条不存在的行。背包从 3/5 拾取 4 时接收 2、地上保留 2；再次触发不凭空加量。快捷栏空槽、满槽和消耗后空槽都有记录。',
    microChallenge:quiz('一个堆叠还差 2 个就满，地上有 4 个。应如何记录？',['库存增加 4','库存增加 2，地面保留 2','库存不变且删除全部'],1,'单次转移以可用容量与地面现存数量的较小值为准。'),
    steps:[
      step('用结构体（Struct）与数据表（Data Table）定义道具',
        '内容浏览器创建蓝图结构体（Structure）S_ItemData，字段 DisplayName（Text）、MaxStack（Integer）、Icon（软对象引用（Soft Object Reference））。再新建数据表（Data Table）DT_TrialItems，行结构选择 S_ItemData，添加 EnergyCell、KeyBadge 两个唯一 Row Name。',
        '编辑器表是静态数据。生成或拆分结构体时传颜色数据线，准备字段本身不调用拾取白线。',
        'Row Name 保持稳定，显示名可以本地化。使用 MaxStack≥1 并编译，再配置表；旧档的 ItemId 需要明确迁移而非直接改名。',
        ['Structure','Data Table','Make S_ItemData','Break S_ItemData'],
        [n('table','数据表（DT_TrialItems）','组件','示例 Row Name=EnergyCell 或 KeyBadge。',0),
          pure('break','拆分结构体（Break S_ItemData）','查看对应的数据定义。',1,0)],
        [d('table','示例行','break','S_ItemData')],
        [s('能量单元',{name:'能量单元',max:5}),s('钥匙徽记',{name:'钥匙徽记',max:1})],
        ({show,read},{name,max})=>{
          show('table','查看唯一行名与字段。');
          const row=read('break','S_ItemData',()=>({name,max}));
          show('break','预览静态定义。',row.name+' · 堆叠上限 '+row.max);
        }),
      step('以稳定 ID 查找数据行并处理缺行',
        '为 BP_TrialPickup 添加 ItemId:Name，按生成配置输入。初始化时调用获取数据表行（Get Data Table Row）：Data Table=DT_TrialItems、Row Name=ItemId。Row Found 输出 Out Row，拆分并更新名称；Row Not Found 打印可定位日志并标记禁止拾取。',
        '白线区分 Row Found 与 Row Not Found。Out Row 的颜色数据只有成功路径会用于展示。',
        '把缺行作为真实错误路径来测。不要自动改为另一种物品，也不要在缺行时用默认 MaxStack=0 执行库存算法。',
        ['Get Data Table Row','Break S_ItemData','Print String'],
        [event('init','初始化拾取物（Event BeginPlay）','按 ItemId 取得定义。'),
          call('row','获取数据表行（Get Data Table Row）','固定 DT_TrialItems。',1),
          call('label','刷新物品显示（RefreshPickupVisual）','使用 Out Row。',2),
          call('error','打印字符串（Print String）','标记行缺失并禁止拾取。',2,1)],
        [e('init','Then','row'),e('row','Row Found','label'),e('row','Row Not Found','error'),d('row','Out Row','label','Item Definition')],
        [s('有效行',{id:'EnergyCell',exists:true}),s('表中没有这个 ID',{id:'OldItem',exists:false})],
        ({show,enter,read},{id,exists})=>{
          show('init','尝试用 ID 查行。');enter('init','row','Row Name='+id+'。');
          if(exists){read('label','Item Definition',()=>id);enter('row','label','只在成功后更新。','已加载 '+id);}
          else enter('row','error','保留错误便于排查。','缺少行 '+id);
        }),
      step('提交有容量上限的拾取与剩余数量',
        '在拾取物重叠后调用角色的 AC_Inventory.TryAdd(ItemId, Incoming)。选择同类可用槽，Available=MaxStack−Quantity，Accepted=Min(Incoming, Available)。先写库存数量再从地面数量减 Accepted。剩余大于零则保留，等于零才销毁 Actor（Destroy Actor）；没有空位就提示。',
        '拾取白线只提交成功的部分。彩线表示可用容量、接受数量和地面剩余，以保持数量守恒。',
        '在示例先处理一个槽位。生产扩展多个槽位时遍历有空位置，不要用迭代边修改可能导致越界。',
        ['Min (Integer)','Branch','Set Members in Struct','Destroy Actor'],
        [event('pickup','拾取尝试（TryAdd）','正式接收到地面数量。'),
          pure('accepted','最小值（Min (Integer)）','空余量和请求量的较小值。',0),
          call('write','提交数量（CommitPickup）','所得与地面剩余一起更新。',1),
          gate(2),call('clear','销毁 Actor（Destroy Actor）','仅当地面数量为 0。',3)],
        [e('pickup','Then','write'),d('accepted','Return Value','write','Accepted'),
          e('write','Then','gate'),e('gate','True','clear')],
        [s('部分接收',{prior:3,ground:4}),s('全部接收',{prior:1,ground:2}),s('已满',{prior:5,ground:2})],
        ({show,enter,read},{prior,ground})=>{
          show('pickup','检查兼容槽容量。');
          const accepted=read('write','Accepted',()=>Math.min(ground,Math.max(0,5-prior)));
          const left=ground-accepted;
          enter('pickup','write','只接受可容纳的部分。');enter('write','gate','判断地面是否剩余。');
          const output='库存 '+(prior+accepted)+' · 地面 '+left;
          if(left===0)enter('gate','clear','已全部拾取。',output);
          else show('gate','保留剩余。',output);
        }),
      step('快捷栏只消耗有效绑定的物品',
        '在 AC_Inventory 保存三个可选 ItemId 槽位；按 1、2、3 的增强输入事件传入 0、1、2。先用索引是否有效（Is Valid Index）校验，再读取库存中与 ItemId 对应的数量。有效时使用对应练习效果（例如恢复一格技能充能）并扣除 1；失败保留状态。向 HUD 广播快捷栏新快照。',
        '白线经验证后才使用。彩线携带索引、物品 ID 与数量。物品消耗与视觉表现使用连续的一个事务。',
        '数量为 0 时取消选择或置灰。不要用快捷栏索引直接当数据表行，也不要让界面按钮直接操作库存数组。',
        ['Is Valid Index','Get (a copy)','Branch','OnInventoryChanged'],
        [event('slot','快捷栏使用（UseHotbarSlot）','本例可用索引 0–2。'),
          pure('can','读取可用数量（CanUseItem）','依次核对槽位与库存。',0),gate(1),
          call('use','提交消耗（ConsumeItem）','成功后广播 UI。',2)],
        [e('slot','Then','gate'),d('can','Return Value','gate','Condition'),e('gate','True','use')],
        [s('槽 0 有两个',{index:0,quantity:2}),s('空槽',{index:2,quantity:0}),s('越界槽位',{index:4,quantity:2})],
        ({show,enter,read},{index,quantity})=>{
          show('slot','收到槽位 '+index+'。');const allowed=read('gate','Condition',()=>index>=0&&index<3&&quantity>0);
          enter('slot','gate','检查容量和可用数。');
          if(allowed)enter('gate','use','提交后广播。','槽位剩 '+(quantity-1));
          else show('gate','本次不消耗。','无可用物品');
        }),
    ],
  };

  const ui={
    level:'项目重构',minutes:60,badge:'第 19 课 · 俯视挑战',
    description:'把背包、快捷栏、挑战进度拆成独立控件，用初始化参数与事件冒泡替代相互绑定。',
    outcome:'更换某个子控件时不用更改 Mode 或库存组件，点击只产生一次合法命令，重新打开面板后从真实库存首刷。',
    premise:'沿用 L_TopDownTrial 和 AC_Inventory。建立 WBP_TopDownHUD 与子控件 WBP_InventoryPanel、WBP_Hotbar、WBP_ChallengeRow。旧版赛季挑战项目可独立对照分层布局。',
    concept:'控件蓝图（Widget Blueprint）通过生成时暴露（Expose on Spawn）接收初始化数据。子控件使用事件分发器（Event Dispatcher）通知父控件，库存组件仍拥有真实数据。',
    flow:['拆分职责与状态','生成时暴露初始化','子向父命令通知','虚拟列表复用与重建验收'],
    tags:['Expose on Spawn','Event Dispatcher','On List Item Object Set'],
    officialDocs:[uiRef,
      ref('创建 UMG 控件模板（Creating UMG Widget Templates）','creating-umg-widget-templates-in-unreal-engine','用户界面','控件模板'),
      ref('绑定和解绑事件（Binding and Unbinding Events）','binding-and-unbinding-events-in-unreal-engine','蓝图可视化脚本','事件分发器'),
      ref('蓝图变量（Blueprint Variables）','blueprint-variables-in-unreal-engine','蓝图可视化脚本','变量'),
    ],
    params:[['WBP_TopDownHUD','绑定真实状态、组装视图','控制器只持有根 Widget 实例'],['InitialItem','S_InventoryViewRow / Expose on Spawn','仅用于创建时的数据显示'],['OnUseSlotRequested','SlotIndex: Integer','子控件向父级发送命令，不读模式内部']],
    pitfalls:[['多个子控件都保存可写库存','AC_Inventory 统一提交，视图只保留展示快照。'],['关闭重开后双回调','解绑自己的委托、清理旧 Widget；不要随意 Unbind All。'],['虚拟列表滚动后旧文字残留','分配新条目时覆盖图标、标签、数量以及选中、禁用状态。']],
    check:'创建 10 个测试条目，反复打开关闭面板并滚动，点击快捷栏每次只消耗一个。关闭后改变库存，重新打开时首刷当前值。',
    microChallenge:quiz('ListView 复用一行控件时，何时读取新条目数据？',['只在该控件第一次 Construct 时','收到 On List Item Object Set 时重写当前展示','每帧把整张库存表重新写一遍'],1,'同一可见行可能复用来显示不同对象，分配事件是刷新这行内容的入口。'),
    steps:[
      step('按状态所有权拆分界面',
        '让 WBP_TopDownHUD 拥有控件引用。将可选物品列表拆给 WBP_InventoryPanel，动作按钮给 WBP_Hotbar，目标/季票进度给 WBP_ChallengeRow。根控件以控制器为入口读取库存和模式快照，随后沿独立的蓝图事件图发送 UpdateInventory / UpdateChallenge。',
        '两个子界面共享相同父状态，通过不同白线刷新。彩线传显示快照，不把库存的可写引用散给子控件。',
        '逐块替换并先保存截图或状态记录；不要为了拆分而无上限嵌套容器。练习只重构新地图的 UI。',
        ['Create Widget','Sequence','SetText (Text)','UpdateInventory','UpdateChallenge'],
        [event('refresh','界面刷新（RefreshDashboard）','根控件拥有快照。'),
          pure('snapshot','读取展示状态（Get View Snapshot）','库存和挑战的只读快照。',0),
          n('seq','顺序（Sequence）','分支流程','分别通知两个区域。',1),
          call('inventory','刷新库存（UpdateInventory）','只负责展示。',2),
          call('challenge','刷新挑战（UpdateChallenge）','独立渲染目标。',2,1)],
        [e('refresh','Then','seq'),e('seq','Then 0','inventory'),e('seq','Then 1','challenge'),
          d('snapshot','Items','inventory','Items'),d('snapshot','Progress','challenge','Progress')],
        [s('空背包且目标未开始',{items:0,progress:'0/2'}),s('背包与挑战都有变化',{items:3,progress:'1/2'})],
        ({show,enter,read},{items,progress})=>{
          show('refresh','读取一份显示快照。');enter('refresh','seq','派发独立更新。');
          read('inventory','Items',()=>items);enter('seq','inventory','复用库存视图。','库存项 '+items);
          read('challenge','Progress',()=>progress);enter('seq','challenge','复用目标视图。','挑战 '+progress);
        }),
      step('让生成时暴露（Expose on Spawn）传入初始行',
        'WBP_ChallengeRow 新建 InitialRow（结构体 S_ChallengeViewRow，包含 Title 与 Progress）。勾选实例可编辑（Instance Editable）和生成时暴露（Expose on Spawn），编译。父控件创建控件（Create Widget）选具体类并接 InitialRow；子控件在构造事件（Event Construct）或显式 RenderRow 读取这个变量并显示。',
        '生成的白线创建实例，彩线把初始数据直接赋给生成引脚。Construct 以后也可能重复调用，后续状态由显式刷新事件传入。',
        'Create Widget 的 Class 要是这个具体类型。若改了变量而引脚不刷新，先编译并刷新节点。不要用 Expose on Spawn 期待运行时自动联动。',
        ['Expose on Spawn','Create Widget','Event Construct','SetText (Text)'],
        [event('build','创建子控件（BuildChallengeRow）','父控件已有行数据。'),
          pure('row','创建结构体（Make S_ChallengeViewRow）','标题和进度。',0),
          call('create','创建控件（Create Widget）','Class=WBP_ChallengeRow。',1),
          event('construct','构造事件（Event Construct）','控件构建时读取实例变量。',2),
          call('text','设置文本（SetText (Text)）','呈现 InitialRow。',3)],
        [e('build','Then','create'),d('row','Return Value','create','Initial Row'),
          r('create','生命周期','construct','Construct'),e('construct','Then','text')],
        [s('初始任务',{title:'收集能量单元',progress:'0/2'}),s('当前进度已完成',{title:'激活信标',progress:'2/2'})],
        ({show,enter,read},{title,progress})=>{
          show('build','准备初始化数据。');const row=read('create','Initial Row',()=>({title,progress}));
          enter('build','create','创建时传入行而不是创建后再猜。');enter('create','construct','读取当前实例变量。');
          enter('construct','text','渲染同一行。',row.title+' '+row.progress);
        }),
      step('使用事件分发器（Event Dispatcher）向父级请求命令',
        '在 WBP_Hotbar 建 OnUseSlotRequested(SlotIndex)。子控件的 On Clicked 调用该分发器；父级创建控件后用绑定事件（Bind Event to OnUseSlotRequested）接一个签名相同的自定义事件，再调用库存组件的 UseHotbarSlot。库存提交完成才以 OnInventoryChanged 更新按钮状态。',
        '子控件发命令的白线与库存变化的白线是两个入口。彩线传槽位索引；父级验证并执行，子级不必引用父级具体类型。',
        '关闭面板时解绑当前回调，不要误用解除全部绑定（Unbind All）。重开面板先读当前库存，再显示。',
        ['On Clicked','Call OnUseSlotRequested','Bind Event to OnUseSlotRequested','Unbind Event from OnUseSlotRequested'],
        [event('click','点击事件（On Clicked）','快捷栏按钮。'),
          pure('slot','读取按钮槽位（Get SlotIndex）','布局传入。',0),
          call('dispatch','调用分发器（Call OnUseSlotRequested）','SlotIndex 作为参数。',1),
          event('receive','父级回调（OnSlotRequested）','已绑定相同签名。',2),
          call('forward','转发库存命令（UseHotbarSlot）','AC_Inventory 验证本次。',3)],
        [e('click','Then','dispatch'),d('slot','SlotIndex','dispatch','SlotIndex'),
          r('dispatch','分发','receive','绑定回调'),e('receive','Then','forward'),d('receive','SlotIndex','forward','Index')],
        [s('有效快捷栏',{slot:0,bound:true,quantity:2}),s('空的快捷栏',{slot:1,bound:true,quantity:0}),s('父级已关闭',{slot:0,bound:false,quantity:2})],
        ({show,enter,read},{slot,bound,quantity})=>{
          show('click','收到一次点击。');const index=read('dispatch','SlotIndex',()=>slot);
          enter('click','dispatch','发出命令。');
          if(!bound){show('dispatch','没有绑定者。','保持库存');return;}
          enter('dispatch','receive','父级收到槽位。');read('forward','Index',()=>index);
          enter('receive','forward','委托给库存验证。',quantity>0?'消费一次 · 剩余 '+(quantity-1):'本槽无可用道具');
        }),
      step('验证列表复用、重建和首刷',
        '物品很多时使用列表视图（ListView），条目实现用户对象列表条目（User Object List Entry）。每次条目对象设置事件（On List Item Object Set）进入后核对类型，并重写标签、图标、数量、选中和禁用状态。给根界面测试同处绑定与解绑、关闭期间库存变化及开窗首刷。',
        '列表可能复用相同的 Widget。白线由条目更新事件触发，彩线是新对象数据。旧条目的按钮状态必须被覆盖。',
        '在 Construct 单独赋初值不能替代 ListView 的分配事件。不要用 Event Tick 刷新所有条目。',
        ['ListView','On List Item Object Set','SetText (Text)','Set Is Enabled'],
        [event('entry','条目对象设置事件（On List Item Object Set）','每次复用时派发。'),
          pure('row','读取条目（Get ItemViewData）','包含名称和可用数。',1),
          call('name','设置文本（SetText (Text)）','替换旧文本。',2),
          call('enabled','设置启用状态（Set Is Enabled）','数量为 0 应置为不可操作。',3)],
        [e('entry','Then','name'),d('entry','List Item Object','row','Object'),
          d('row','Label','name','In Text'),e('name','Then','enabled'),d('row','Is Available','enabled','In Is Enabled')],
        [s('用库存项替换旧行',{name:'能量单元',stock:3}),s('以空库存覆盖同一行',{name:'钥匙徽记',stock:0})],
        ({show,enter,read},{name,stock})=>{
          show('entry','可见行取得一个新条目。');
          const label=read('name','In Text',()=>read('row','Object',()=>({name,stock})).name);
          enter('entry','name','用新快照覆盖旧文本。');
          const enabled=read('enabled','In Is Enabled',()=>stock>0);
          enter('name','enabled','覆盖旧状态。',label+' · '+(enabled?'可用':'禁用'));
        }),
    ],
  };

  const packaging={
    level:'项目重构',minutes:65,badge:'第 20 课 · 俯视挑战闭环',
    description:'收尾俯视角挑战的成功、失败和本地档案，检查硬引用与 UI 轮询，再验证真实打包产物。',
    outcome:'玩家激活信标、交付能量单元、得到唯一胜负并可重开。能按官方工具走完依赖排查、性能对照、目标平台打包和全流程验收。',
    premise:'沿用 L_TopDownTrial 与技能、库存和拆分后的 HUD。增加 BP_TopDownTrialMode、WBP_TopDownResult 与 BP_TopDownRecord。入口菜单可复用第 4 课。',
    concept:'引用查看器（Reference Viewer）检查资产依赖。虚幻洞察（Unreal Insights）提供性能证据；打包（Packaging）前应设计可在独立构建中复现的行为验收。',
    flow:['挑战结果与纪录','查硬引用与尺寸','用事件替换每帧 UI 轮询','打包并验收'],
    tags:['Reference Viewer','Unreal Insights','Packaging'],
    officialDocs:[modeRef,saveRef,uiRef,
      ref('引用查看器（Reference Viewer）','reference-viewer-in-unreal-engine','编辑器','内容浏览器','引用查看器'),
      ref('虚幻洞察（Unreal Insights）','unreal-insights-in-unreal-engine','性能和调试','虚幻洞察'),
      ref('打包项目（Packaging Your Project）','packaging-your-project','发布项目','打包项目'),
    ],
    params:[['胜利条件','已激活 2 个信标 + 向终点交付 1 个 EnergyCell','剩余时间为正且库存提交成功'],['TopDownRecord','Version / bCompleted / BestSeconds','使用专用槽位 TopDownRecord / 0'],['打包地图','L_TopDownMenu / L_TopDownTrial','控制打包地图与入口；测试干净存档']],
    pitfalls:[['无结束判定或计时器跑到结果页','把提交封装在 GameMode，写终态后停止玩法与回调。'],['所有软引用都强制实时加载','在菜单或安全时机异步加载，覆盖失败与卸载，不只看 Size Map 的单个数。'],['编辑器能进关卡但打包不行','检查 Game Default Map、地图烹饪列表、软引用加载规则、目标平台 SDK。']],
    check:'对同一个挑战完成编辑器 Play、Development 包与最终配置的匿名本地启动测试。记录版本、平台、截图、帧时间、写盘结果与错误日志；需自己实跑才能标记通过。',
    microChallenge:quiz('打包里的开始按钮打不开地图，先验证哪个条件？',['编辑器蓝图线颜色','默认入口地图与 Gameplay 地图是否加入烹饪与包','把 GameMode 改为每帧重开地图'],1,'打包环境只提供已正确烹饪并包含的资源，编辑器能打开不代表包里有地图。'),
    steps:[
      step('提交挑战成功或超时，并保存有效通关成绩',
        'BP_TopDownTrialMode 维护 Playing/Won/Lost，设置 60 秒计时。信标首次激活计数；终点校验 2 个信标、60 秒内，并调用库存组件消费 1 个 EnergyCell。只有消费成功才置 Won，再广播结果并停计时；超时先改 Lost。已有最终结果拒绝后续消息。用较快有效用时更新 BP_TopDownRecord，调用保存游戏到槽位（Save Game to Slot）。',
        '白线先完成库存变化和模式终态，后续界面与文件使用同一份结算数据。彩线传合法计数、消耗返回值及最佳记录。',
        '用同一 TryResolve 规则避免交付和超时竞态。先判时间和条件，之后才能扣道具。写盘失败不改历史纪录。',
        ['Branch','Set RunState','Save Game to Slot','Clear and Invalidate Timer by Handle'],
        [event('request','挑战判定（TryResolveChallenge）','来自交付区或超时。'),
          pure('valid','核对任务条件（CanResolveChallenge）','仍 Playing，满足交付或确认超时。',0),
          gate(1),call('commit','提交终态（Set RunState）','有效交付先扣一次 EnergyCell。',2),
          call('save','保存游戏到槽位（Save Game to Slot）','仅有效的更快通关成绩进入存档。',3)],
        [e('request','Then','gate'),d('valid','Return Value','gate','Condition'),e('gate','True','commit'),e('commit','更优胜利后','save')],
        [s('首次有效交付',{beacons:2,cells:1,time:42,best:null}),s('缺一处信标',{beacons:1,cells:1,time:30,best:null}),
          s('已经超时',{beacons:2,cells:1,time:60,best:null}),s('更慢通关保留旧纪录',{beacons:2,cells:1,time:50,best:42}),
          s('已经结算的重复请求',{beacons:2,cells:1,time:35,best:42,finished:true})],
        ({show,enter,read},{beacons,cells,time,best,finished})=>{
          show('request','检查本次消息。');
          const timedOut=time>=60;
          const valid=read('gate','Condition',()=>!finished&&(timedOut||beacons>=2&&cells>=1));
          enter('request','gate','验证时间和交付条件。');
          if(!valid){show('gate','拒绝不合法请求。',finished?'已结算':'还需完成目标');return;}
          enter('gate','commit','先提交结果再停掉回调。',timedOut?'失败':'胜利 · 消耗 1 个 EnergyCell');
          if(!timedOut&&(best===null||time<best))enter('commit','save','本次成绩刷新纪录。','最佳用时 '+time+' 秒');
        }),
      step('用引用查看器（Reference Viewer）检查硬引用',
        '对主 Widget、库存数据表和模式资源依次用右键引用查看器（Reference Viewer）。用深度和 Hard/Soft 筛选比较依赖，再打开尺寸图（Size Map）找被间接带入的大资产。可按需显示且经检查适合延迟加载的图标可改为软对象引用（Soft Object Reference），在打开界面时异步加载（Async Load Asset）并提供缺图回退。',
        '引用图是资产依赖信息，没有蓝图白执行线。运行时只由实际进入的白线发起异步加载，结果再更新控件。',
        '区分硬依赖和体积证据。不要在每次鼠标移动时发新加载请求；改动后要验证目标资源被打包。',
        ['Reference Viewer','Size Map','Soft Object Reference','Async Load Asset'],
        [n('asset','俯视角 HUD（WBP_TopDownHUD）','组件','检查实际加载依赖。',0),
          n('reference','引用查看器（Reference Viewer）','组件','区分 Hard、Soft。',1),
          call('load','异步加载资产（Async Load Asset）','在需要时加载软引用图标。',2)],
        [r('asset','资产','reference','依赖调查'),r('reference','检查结果','load','按需策略')],
        [s('图标直接硬引用',{hard:true}),s('图标仅按需软引用',{hard:false})],
        ({show,enter},{hard})=>{
          show('asset','检查引用图的可达资产。');enter('asset','reference','排查资源链。',hard?'发现硬引用':'保留按需软引用');
          enter('reference','load','用独立包测试资源能否加载。',hard?'审查是否可改软引用':'打开时按需加载');
        }),
      step('用数据变化事件替换 UI 每帧轮询',
        '在训练关打开虚幻洞察（Unreal Insights）的时序视图（Timing Insights），记录固定 10 秒的事件次数与帧时间。将库存 Widget 的 Event Tick 轮询改为绑定 OnInventoryChanged 并首刷；保留技能瞄准状态内确实需要的局部采样。相同输入重跑，填写真实测得的前后结果。',
        'Tick 每帧发白线；事件驱动只在状态变化时派发白线，新数值作为彩线进入 HUD。网页计数示意不代表引擎性能基准。',
        '不要为了消除 Tick 删除必要的连续行为。先记基线，保持同一地图、设备和测试条件；避免把样本次数理解成帧时间。',
        ['Event Tick','Bind Event','OnInventoryChanged','Unreal Insights'],
        [event('tick','每帧事件（Event Tick）','旧练习：逐帧重绘。'),
          event('change','库存变化（OnInventoryChanged）','新练习：只刷新不同的快照。',0,1),
          call('refresh','刷新库存（RefreshInventory）','使用新的状态数据。',2)],
        [e('tick','Then','refresh'),e('change','Then','refresh'),d('change','Inventory Snapshot','refresh','State')],
        [s('旧版示例，10 秒 60 帧',{mode:'tick',frames:600,changes:4}),s('新版示例，变化四次',{mode:'change',frames:600,changes:4})],
        ({show,enter,read},{mode,frames,changes})=>{
          show(mode,'比较固定输入的回调数。');
          if(mode==='change')read('refresh','State',()=> '新库存快照');
          enter(mode,'refresh','含首刷时，单独记录首刷次数。','示意：'+(mode==='tick'?frames:changes)+' 次更新');
        }),
      step('打包并对最终产物执行烟雾测试',
        '项目设置（Project Settings）→ 地图和模式（Maps & Modes）核对 Game Default Map，打包设置（Packaging）确认 L_TopDownMenu、L_TopDownTrial 被包含。先做 Development 包，用日志（Output Log）排查失败，再用目标平台 SDK 决定最终配置。启动新输出目录中的游戏，测试开始、瞄准、拾取、通关、超时、暂停、重试与退出读档。',
        '开始/读档按钮的白线需要能解析包内地图与资产。烹饪（Cook）和打包记录是构建证据，能够启动并跑通闭环才有运行证据。',
        '验证在干净存档下首次启动、旧档读取和写盘路径都正确。只记录实际执行的引擎版本、目标平台和结果。',
        ['Open Level','Save Game to Slot','Load Game from Slot','Packaging Settings','Game Default Map'],
        [n('cook','烹饪与打包（Cook / Package）','组件','构建时收集地图与资源。',0),
          event('menu','菜单开始（On Clicked）','打包后检验。',1),
          call('open','打开关卡（Open Level）','地图必须随包。',2),
          call('result','验收存档（Load Game from Slot）','重启后核对磁盘纪录。',3)],
        [r('cook','构建产物','menu','启动后'),e('menu','Then','open'),r('open','完成并重启','result','读档验收')],
        [s('地图漏打包',{included:false,saved:false}),s('完整闭环',{included:true,saved:true}),
          s('关卡可玩但是没有有效存档',{included:true,saved:false})],
        ({show,enter},{included,saved})=>{
          show('cook','检查本次包的验收输入。');enter('cook','menu','点击开始。');enter('menu','open','检查可进入的玩法地图。');
          if(!included){show('open','返回项目设置检查包含的地图。','阻塞：地图未打包');return;}
          enter('open','result','本示意检查跨次启动的档案。',saved?'菜单、关卡与档案通过模拟':'继续排查存档路径');
        }),
    ],
  };

  register('top-down',[aim,items,ui,packaging]);
})();
