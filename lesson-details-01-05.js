/* Optional lesson details. Course IDs and step positions remain owned by data.js. */
(() => {
  'use strict';

  /**
   * @typedef {{title: string, body: string, help: string, principle: string,
   *   search: string[], graph: StepGraph}} ExpandedLessonStep
   * @typedef {{nodes: object[], edges: object[], cases: object[], run: Function}} StepGraph
   * @typedef {{question: string, choices: string[], correct: number, explanation: string}} MicroChallenge
   * @typedef {{principle?: string, search?: string[], graph?: StepGraph}} OptionalStepDetails
   * @typedef {{microChallenge?: MicroChallenge}} OptionalCourseDetails
   */

  const n = (id, label, type, detail, column, row = 0) =>
    ({id, label, type, detail, x: 24 + 276 * column, y: 22 + 180 * row});
  const exec = (from, fromPin, to, toPin = 'Exec') =>
    ({from, fromPin, to, toPin, kind:'exec', label:fromPin});
  const data = (from, fromPin, to, toPin) =>
    ({from, fromPin, to, toPin, kind:'data', label:toPin});
  const relation = (from, fromPin, to, toPin) =>
    ({from, fromPin, to, toPin, kind:'relation', label:toPin});
  const scenario = (label, values = {}) => ({label, values});
  const quiz = (question, choices, correct, explanation) => ({question, choices, correct, explanation});
  const step = (title, body, principle, help, search, nodes, edges, cases, run) =>
    ({title, body, principle, help, search, graph:{nodes, edges, cases, run}});

  const begin = n('begin','Event BeginPlay','事件','这个 Actor 开始参与游戏时触发一次。',0);
  const hello = n('print','Print String','函数','In String = Hello UE5。Print to Screen 打开。',1);
  const tick = n('tick','Event Tick','事件','每次 Actor Tick 提供 Delta Seconds。',0);
  const characterMovement = (column, row = 1) =>
    n('movement','Get Character Movement','组件引用','返回当前角色的 Character Movement 组件。',column,row);
  const falling = (column, row = 1) =>
    n('falling','Is Falling','纯数据','读取组件是否处于 Falling 模式。',column,row);
  const eventAction = (id, action) =>
    n(id,action,'输入事件','增强输入事件，搜索项目里已经创建的 ' + action + ' 资产名。',0);
  const started = (id, target, pin) => exec(id,'Started',target,pin);

  const first = {
    id:'first-blueprint',
    outcome:'Play 后先输出 Hello UE5，约 2 秒后输出 2秒后执行。能解释 BeginPlay、Tick 和 Delta Seconds。',
    flow:['Event BeginPlay','Print String','Delay','Print String'],
    params:[
      ['Print String · In String','Hello UE5 / 2秒后执行','两次不同的调试输出'],
      ['Delay · Duration','2.0 s','等待后才发出 Completed'],
      ['Event Tick · Delta Seconds','随帧率变化','这次 Tick 对应的游戏时间间隔'],
    ],
    pitfalls:[
      ['Play 后完全没输出','编译并保存，把 BP_Hello 实例拖入关卡视口。确认白线已接好、Print to Screen 已勾选。'],
      ['找不到 Delay','在 Actor 的 Event Graph 搜索。普通蓝图函数不支持此类潜伏节点。'],
      ['正式版本没有调试文字','Print String 仅适合开发调试，Shipping 不执行其调试输出。正式给玩家看的消息用 UMG。'],
    ],
    check:'在 PIE 中先看见 Hello UE5，约 2 秒后看见 2秒后执行。单独打开短暂 Tick 调试，观察 Delta Seconds 会随帧时长变化。',
    microChallenge:quiz(
      '将普通 Delay(2.0) 放在 Event Tick 后，会发生什么？',
      ['每帧都会开一个新的 2 秒计时','等待时忽略重复进入，完成后下一次 Tick 才能再启动','每次 Tick 都把已开始的等待重置为 2 秒'],
      1,'普通 Delay 在一次等待期间忽略对同一节点的重复进入。持续 Tick 的情况下，完成后可以再次启动，因此输出可近似每 2 秒出现一次。精确表达周期任务时，使用 Set Timer by Event。',
    ),
    steps:[
      step('创建 Actor，认识 Event Graph 和 BeginPlay',
        '在 Content Browser 右键 Blueprint Class → Actor，命名 BP_Hello。打开 Event Graph，右键搜索 Event BeginPlay，把蓝图实例从内容浏览器拖入关卡。',
        '白色 Exec 是正在轮到谁执行。BeginPlay 只有 Exec 输出，在该实例进入游戏时触发一次。这里还没有彩色 Data 连线。',
        '仅保存资源不会创建关卡实例。用当前关卡的 World Outliner 确认 BP_Hello 已放进去。',
        ['Event BeginPlay'],
        [begin],
        [],
        [scenario('有关卡实例',{placed:true}),scenario('只有蓝图资源',{placed:false})],
        ({show}, {placed}) => show('begin',placed?'关卡中有实例，派发一次 BeginPlay。':'场景中无实例，游戏没有派发这个 Actor 的事件。',placed?'BeginPlay × 1':'BeginPlay × 0'),
      ),
      step('连接 Print String，输出 Hello UE5',
        '从 Event BeginPlay 的白色引脚拖出 Print String。将 In String 填为 Hello UE5，勾选 Print to Screen。Compile、Save 后在关卡点击 Play。',
        '白线触发 Print String；In String 是数据输入，直接填写的文本是引脚默认值，接一根粉色字符串数据线也能供值。',
        '只填 In String 不会触发打印。Output Log 有字但游戏画面没有时，检查 Print to Screen。',
        ['Event BeginPlay','Print String'],
        [begin,hello],
        [exec('begin','Then','print')],
        [scenario('Play 一次')],
        ({show, enter}) => {
          show('begin','Actor 进入游戏。');
          enter('begin','print','读取文字输入，写入屏幕和调试输出。','Hello UE5');
        },
      ),
      step('用 Delay 串起两次打印',
        '从第一个 Print String 的 Then 接 Delay，Duration 填 2.0。将 Delay 的 Completed 接第二个 Print String，In String 填 2秒后执行。',
        '第一个 Print 的白线把流程交给 Delay，Completed 会延后派发。两段文案都是独立数据；Delay 的 Duration 可直接填写，也可接 Float 数据线。',
        'Duration 要填在 Delay 上。Print String 自己的 Duration 控制文字停留时长，不能用来延迟下一节点。',
        ['Print String','Delay'],
        [begin,hello,n('delay','Delay','函数','Duration 2.0 秒。等待后触发 Completed。',2),
          n('after','Print String','函数','In String = 2秒后执行。',3)],
        [exec('begin','Then','print'),exec('print','Then','delay','In'),exec('delay','Completed','after')],
        [scenario('从 BeginPlay 开始')],
        ({show,enter}) => {
          show('begin','t = 0.0 s');
          enter('begin','print','立即执行第一个 Print String。','Hello UE5');
          enter('print','delay','挂起这条白线，游戏其余逻辑继续。');
          enter('delay','after','t = 2.0 s，Delay 派发 Completed。','Hello UE5 → 2秒后执行', {waitMs:2000});
        },
      ),
      step('对比 Event Tick、帧时间和重复进入 Delay',
        '在 Event Graph 搜索 Event Tick。短暂把 Delta Seconds 转成字符串接 Print String，同时接上白线。再另外对比 Tick → Delay(2.0) → Print String。画布用一个 Branch 和布尔变量 bCompareDelay 来切换两条示例路径。',
        'Tick 的白线每 Tick 发一次，Delta Seconds 是 Float 数据。高频打印只用于观察；周期性任务通常交给 Set Timer by Event。',
        '普通 Delay 等待期间忽略再次进入；Retriggerable Delay 会重置。避免把重逻辑或长期开启的打印直接绑到 Tick。',
        ['Event Tick','To String (Float)','Print String','Delay','Set Timer by Event'],
        [tick,n('convert','To String (Float)','纯数据','把 Delta Seconds 转成字符串。',1,1),
          n('print','Print String','函数','查看单帧的时间数据。',3),
          n('mode','Branch','分支流程','Condition 使用调试变量 bCompareDelay，切换两条演示路径。',1),
          n('compare','Get bCompareDelay','纯数据','从调试变量读取本次是否演示 Delay。',0,1),
          n('delay','Delay','函数','同一节点已在等待时，忽略重复进入。',2,2),
          n('after','Print String','函数','仅从 Delay.Completed 进来。',3,2)],
        [exec('tick','Then','mode'),data('compare','bCompareDelay','mode','Condition'),exec('mode','False','print'),
          data('tick','Delta Seconds','convert','In Double'),data('convert','Return Value','print','In String'),
          exec('mode','True','delay','In'),exec('delay','Completed','after')],
        [scenario('查看 60 FPS 的 Delta Seconds',{fps:60}),scenario('查看 30 FPS 的 Delta Seconds',{fps:30}),scenario('模拟 Tick 重复进入 Delay',{delay:true})],
        ({show, enter, read}, {fps, delay}) => {
          show('tick','Tick 发出一次执行脉冲。');
          read('mode','Condition',() => Boolean(delay));
          enter('tick','mode',delay?'选中 Delay 对照路径。':'选中直接打印路径。');
          if (!delay) {
            const delta = (1/fps).toFixed(4) + ' s';
            read('print','In String',() => read('convert','In Double',() => delta));
            enter('mode','print','打印单帧时长。','Delta Seconds = ' + delta);
            return;
          }
          let pendingUntil = null;
          const duration = 2;
          for (const time of [0, 0.0167, 1, 2, 2.0167]) {
            if (pendingUntil !== null && time >= pendingUntil) {
              enter('delay','after','t = ' + pendingUntil.toFixed(2) + ' s，先完成已排队的等待。','Completed × 1',{waitMs:2000});
              pendingUntil = null;
            }
            const occupied = pendingUntil !== null;
            if (!occupied) pendingUntil = time + duration;
            enter('mode','delay','示例 Tick t = ' + time + ' s。' + (occupied?'等待中，忽略这次输入。':'启动一次 2 秒等待。'));
          }
        },
      ),
    ],
  };

  const axes = n('axes','Break Vector2D','纯数据','X 是左右，Y 是前后。也可右键动作数据引脚选 Split Struct Pin。',1,1);
  const control = n('control','Get Control Rotation','纯数据','获取控制器旋转，演示值包含仰角与偏航角。',0,1);
  const breakRotator = n('break','Break Rotator','纯数据','拆分 Roll、Pitch 与 Yaw，仅使用 Yaw。',1,1);
  const makeRotator = n('make','Make Rotator','纯数据','Pitch = 0，Roll = 0；把输入的 Yaw 重新组成 Rotator。',2,1);
  const forward = n('forward','Get Forward Vector','纯数据','返回旋转对应的世界前方向。',3,1);
  const right = n('right','Get Right Vector','纯数据','返回旋转对应的世界右方向。',3,2);
  const moveInput = eventAction('move','IA_Move');
  const rounded = value => Number(value.toFixed(2));
  const vector = pair => '(' + pair.map(rounded).join(', ') + ', 0)';
  const horizontal = yaw => {
    const radians = yaw * Math.PI / 180;
    return [[Math.cos(radians), Math.sin(radians)],[-Math.sin(radians), Math.cos(radians)]];
  };

  const move = {
    id:'character-move',
    outcome:'按相机水平朝向前后、左右移动；抬头低头时，水平输入不会被 Pitch 缩短。',
    flow:['Add Mapping Context','IA_Move Triggered','只保留 Yaw','Add Movement Input（前 / 右）'],
    params:[['IA_Move','Axis2D','X=左右，Y=前后'],['IMC_Default','Priority = 0','加入本机玩家的映射上下文'],['Pitch / Roll','0° / 0°','只使用 Yaw 算水平移动方向']],
    pitfalls:[
      ['WASD 没有事件','确认角色由本机玩家控制、增强输入开启、IMC 已添加。模板若已有初始化，沿用一处。'],
      ['人物看哪里就往哪里走','Get Actor Forward Vector 依赖角色朝向。本案例要按控制器 Yaw 移动。'],
      ['抬镜头时水平移动变弱','重组 Rotator 时只接 Yaw，给 Pitch 和 Roll 留 0。'],
    ],
    check:'PIE 中让镜头绕角色转 90° 后按 W；角色应跟随镜头水平朝向。抬头后重试，水平输入方向应与只改变 Pitch 前一致。',
    microChallenge:quiz('为什么从 Get Control Rotation 只提取 Yaw？',
      ['让角色跟随摄像机俯仰向天上走','让前进、右移方向保留在水平面','提高 Max Walk Speed'],
      1,'Yaw 绕竖直轴旋转。去掉 Pitch 和 Roll 后，Forward 与 Right 的 Z 分量为 0。'),
    steps:[
      step('在本机玩家上注册 IMC_Default',
        '在 Character Event Graph 的 BeginPlay，Get Controller 的 Return Value 接 Cast To PlayerController.Object。成功后用 As Player Controller 查找 Get Enhanced Input Local Player Subsystem；将其返回值接 Add Mapping Context.Target，Mapping Context = IMC_Default，Priority = 0。Cast Failed 和无效子系统直接结束。',
        '白线从 BeginPlay 进入带执行引脚的 Cast，成功出口再调用 Add Mapping Context。彩线交给 Object、Subsystem Target 和 Mapping Context。',
        'BeginPlay 时 Controller 尚未就绪会 Cast Failed。若角色会重生或晚 Possess，把注册放到本机 PlayerController 的就绪路径。不要与模板已有注册重复。',
        ['Event BeginPlay','Get Controller','Cast To PlayerController','Get Enhanced Input Local Player Subsystem','Add Mapping Context'],
        [begin,n('controller','Get Controller','纯数据','读取当前 Pawn 实际控制器。',0,1),
          n('cast','Cast To PlayerController','分支流程','成功时给出 As Player Controller。失败或空引用时不会注册。',1),
          n('subsystem','Get Enhanced Input Local Player Subsystem','纯数据','从该玩家控制器取得本机增强输入子系统。',2,1),
          n('mapping','Add Mapping Context','函数','IMC_Default，Priority 0。有效子系统上注册。',3),
          n('failed','Print String','函数','仅在排错时报告 Cast Failed。',2,2),
          n('guard','Is Valid','分支流程','验证局部增强输入子系统，空引用时跳过。',2)],
        [exec('begin','Then','cast'),data('controller','Return Value','cast','Object'),
          data('cast','As Player Controller','subsystem','Player Controller'),data('subsystem','Return Value','mapping','Target'),
          exec('cast','Then','guard'),data('subsystem','Return Value','guard','Input Object'),exec('guard','Is Valid','mapping'),exec('cast','Cast Failed','failed')],
        [scenario('本机 PlayerController',{controller:'PlayerController'}),scenario('AIController',{controller:'AIController'})],
        ({show,enter,read}, {controller}) => {
          show('begin','角色初始化。');
          const object = read('cast','Object',() => controller);
          enter('begin','cast','检查 Object 的实际类型。');
          if (object !== 'PlayerController') {
            enter('cast','failed','Cast Failed，注册路径结束。','未添加 IMC_Default');
            return;
          }
          const source = () => read('subsystem','Player Controller',() => object) + ' · Subsystem';
          read('guard','Input Object',source);
          enter('cast','guard','成功出口先确认子系统有效。');
          read('mapping','Target',source);
          enter('guard','mapping','白线走 Is Valid 出口。','IMC_Default 已添加，优先级 0');
        },
      ),
      step('读取 IA_Move 的二维输入',
        '在 Content Browser 打开 IA_Move，将 Value Type 设为 Axis2D。在 IMC_Default 确认 W/S 沿 Y、D/A 沿 X，键盘的一维值必要时使用 Swizzle Input Axis Values 和 Negate。回到 Event Graph 搜索 IA_Move，拆出 Action Value 的 X、Y。',
        'Triggered 是白色执行出口，表示本次输入要交给移动逻辑。Action Value 是有方向的数据，X 左右、Y 前后；Break Vector2D 本身没有白线。',
        'W 和 D 都变成 X=1 时，检查 W 的 Swizzle。S/A 方向相反时，检查对应的 Negate。',
        ['IA_Move','Break Vector2D','Print String'],
        [moveInput,axes,n('print','Print String','函数','本步调试时读取拆出的 X 和 Y，观察输入意图。',2),
          n('format','Format Text','纯数据','把 X / Y 作为参数，显示两个轴的读数。',1,2),n('text','To String (Text)','纯数据','将 Text 转为 Print String 使用的 String。',2,2)],
        [exec('move','Triggered','print'),data('move','Action Value','axes','In Vec'),
          data('axes','X','format','X'),data('axes','Y','format','Y'),data('format','Result','text','In Text'),data('text','Return Value','print','In String')],
        [scenario('按 W',{x:0,y:1}),scenario('按 A',{x:-1,y:0}),scenario('按 W+D',{x:1,y:1})],
        ({show,enter,read}, {x,y}) => {
          show('move','接收到一次 Triggered。');
          const pair = read('axes','In Vec',() => [x,y]);
          for (const [index,pin] of ['X','Y'].entries()) read('format',pin,() => pair[index]);
          const out = read('print','In String',() => read('text','In Text',() => 'X=' + pair[0] + '，Y=' + pair[1]));
          enter('move','print','白线到达后读取已拆出的数据。',out);
        },
      ),
      step('只用 Yaw 求世界前向与右向',
        '从 Get Control Rotation 接 Break Rotator，将 Yaw 接 Make Rotator.Yaw，Pitch、Roll 均填 0。将 Make Rotator 返回值分别接 Get Forward Vector 和 Get Right Vector 的 In Rot。',
        '这条纯函数链全是彩色数据线，没有白色输入。执行到消费方向的节点时，才需要计算这些值。',
        '如果直接传 Control Rotation 原值，抬头时前向向量会包含竖直分量。使用角色自身朝向同样无法保证相机相对移动。',
        ['Get Control Rotation','Break Rotator','Make Rotator','Get Forward Vector','Get Right Vector'],
        [control,breakRotator,makeRotator,forward,right,n('useForward','Add Movement Input','函数','下一步用它消费前向向量。',4,1),
          n('useRight','Add Movement Input','函数','下一步用它消费右向向量。',4,2)],
        [data('control','Return Value','break','In Rot'),data('break','Yaw','make','Yaw'),
          data('make','Return Value','forward','In Rot'),data('make','Return Value','right','In Rot'),
          data('forward','Return Value','useForward','World Direction'),data('right','Return Value','useRight','World Direction')],
        [scenario('正前方',{yaw:0,pitch:0}),scenario('相机转 90°',{yaw:90,pitch:0}),scenario('转 90° 并抬头 45°',{yaw:90,pitch:45})],
        ({show,read}, {yaw,pitch}) => {
          show('useForward','移动逻辑开始取方向。');
          const rotation = () => read('make','Yaw',() => read('break','In Rot',() => ({yaw,pitch})).yaw);
          const results = [['useForward','forward'],['useRight','right']].map(([consumer,source],index) =>
            read(consumer,'World Direction',() => vector(horizontal(read(source,'In Rot',rotation))[index])));
          show('useRight','重组 Rotator 时 Pitch 与 Roll 被清零。','Forward ' + results[0] + ' / Right ' + results[1]);
        },
      ),
      step('用两个 Add Movement Input 驱动角色',
        'IA_Move.Triggered 的白线接第一个 Add Movement Input，World Direction = Forward Vector，Scale Value = Y。Then 接第二个，World Direction = Right Vector，Scale Value = X。Target 为当前角色。',
        '白线依次调用两次。彩线分别采样前后、左右意图；Character Movement 消费合成的输入，结合速度上限等配置产生移动。',
        '前后用 Y，左右用 X。图中向量是输入方向的合成示意，不能当作实际 cm/s 或位移。Max Walk Speed 是组件的速度上限。',
        ['IA_Move','Get Forward Vector','Get Right Vector','Add Movement Input'],
        [moveInput,axes,n('forward','Get Forward Vector','纯数据','来自上一节的水平 Rotator。',2,1),
          n('right','Get Right Vector','纯数据','来自同一水平 Rotator。',3,1),
          n('addForward','Add Movement Input','函数','走前 / 后，Scale Value 读取 Y。',2),
          n('addRight','Add Movement Input','函数','走右 / 左，Scale Value 读取 X。',3)],
        [exec('move','Triggered','addForward'),exec('addForward','Then','addRight'),data('move','Action Value','axes','In Vec'),
          data('axes','Y','addForward','Scale Value'),data('axes','X','addRight','Scale Value'),
          data('forward','Return Value','addForward','World Direction'),data('right','Return Value','addRight','World Direction')],
        [scenario('镜头转 90° 后按 W',{x:0,y:1,yaw:90}),scenario('镜头朝前时按 A',{x:-1,y:0,yaw:0}),scenario('镜头朝前时按 W+D',{x:1,y:1,yaw:0})],
        ({show,enter,read}, {x,y,yaw}) => {
          show('move','Triggered 派发移动执行。');
          const [f,r] = horizontal(yaw);
          const axes = read('axes','In Vec',() => [x,y]);
          const fy = read('addForward','Scale Value',() => axes[1]);
          read('addForward','World Direction',() => vector(f));
          enter('move','addForward','累加前后输入。');
          const rx = read('addRight','Scale Value',() => axes[0]);
          read('addRight','World Direction',() => vector(r));
          enter('addForward','addRight','累加左右输入。','原始输入合成 ' + vector(f.map((value,i) => value*fy+r[i]*rx)));
        },
      ),
    ],
  };

  const camera = {
    id:'camera-follow',
    flow:['Camera 挂到 Spring Arm','摇臂碰撞测试','IA_Look 更新控制器','角色按移动方向转'],
    params:[
      ['Target Arm Length','350 cm','弹簧臂未被碰撞缩短时的目标长度'],
      ['Spring Arm','Use Pawn Control Rotation = true','镜头随控制器旋转'],
      ['Do Collision Test','true','从摇臂原点执行探测球扫掠'],
      ['角色 / Character Movement','Use Controller Rotation Yaw = false / Orient Rotation to Movement = true','角色按移动加速度方向转身'],
    ],
    pitfalls:[
      ['鼠标上下颠倒','先确认项目采用的 Y 正方向。在 IMC_Default 对 IA_Look 的相应映射加 Negate，只反一次。'],
      ['角色一转镜头就立即跟着原地转身','检查角色的 Use Controller Rotation Yaw 是否已关闭，以及 Movement 的 Orient Rotation to Movement。'],
      ['贴墙仍穿墙','确认 Do Collision Test 与 Probe Channel；墙体要 Block 探测通道。'],
    ],
    check:'鼠标转动可绕角色观察，角色不随镜头强制转身。按 W/A/S/D 时角色面向移动方向。贴墙时镜头变近，离墙后恢复目标距离。',
    microChallenge:quiz('角色背靠墙壁时，哪个设置让相机缩到墙之前？',
      ['Spring Arm 的 Do Collision Test','Camera 的 Field of View','Character Movement 的 Max Walk Speed'],
      0,'Spring Arm 在 Probe Channel 上执行探测球扫掠，有阻挡时把相机拉近；离开阻挡后回到目标位置。'),
    steps:[
      step('搭建 Spring Arm 和 Camera 组件层级',
        '打开角色蓝图，在 Components 使用 Add → Spring Arm，命名 CameraBoom。选中摇臂再添加 Camera，命名 FollowCamera。检查树状列表中 Camera 是 Spring Arm 的子组件，将 Target Arm Length 设为 350。',
        '父子组件关系由编辑器配置。灰线表示附着关系，没有蓝图 Exec。Float 长度属于组件数据，颜色数据线示意读取它的位置。',
        'Camera 若与 Spring Arm 同级，改变摇臂长度对它无效。把 Camera 拖到摇臂下并检查相对偏移。',
        ['Spring Arm（Components）','Camera（Components）','Get Target Arm Length'],
        [n('arm','Spring Arm','组件','组件树中的 CameraBoom。',0),
          n('camera','Camera','组件','使用 FollowCamera 作为摇臂的子组件。',1),
          n('length','Get Target Arm Length','纯数据','组件属性，单位 cm。',1,1)],
        [relation('arm','组件父级','camera','组件子级'),data('arm','组件引用','length','Target')],
        [scenario('挂在摇臂下',{attached:true}),scenario('误挂到角色根节点',{attached:false})],
        ({show,enter,read}, {attached}) => {
          const length = read('length','Target',() => 350);
          show('arm','Target Arm Length = '+length+' cm。');
          if (attached) enter('arm','camera','相机位于摇臂端点。','目标距离 '+length+' cm');
          else show('camera','误挂在根节点，组件不会跟随摇臂端点。','调整长度对相机无效');
        },
      ),
      step('使用控制器旋转和摇臂碰撞测试',
        '在 Spring Arm 的 Details 勾选 Use Pawn Control Rotation 与 Do Collision Test。FollowCamera 本身关闭 Use Pawn Control Rotation。在关卡放一面使用适当碰撞预设的墙，贴墙观察。',
        '引擎内部更新摇臂，不用在 Event Tick 上手搓白线。目标长度、Probe Size 与 Probe Channel 是数据；图中的灰线是组件依赖。',
        '调试时检查墙是否 Block 探测通道。碰撞检测并非单根无限细射线，而是按 Probe Size 做形状扫掠。',
        ['Spring Arm（Components）','Get Target Arm Length','Is Collision Fix Applied'],
        [n('arm','Spring Arm','组件','Use Pawn Control Rotation=true，Do Collision Test 可作对照。',0),
          n('probe','Is Collision Fix Applied','纯数据','读取摇臂是否应用了碰撞修正。',1,1),
          n('camera','Camera','组件','使用摇臂最终端点位置。',2)],
        [data('arm','组件引用','probe','Target'),relation('arm','末端位置','camera','附着位置')],
        [scenario('开阔场景',{check:true,wall:Infinity}),scenario('墙距离约 120 cm',{check:true,wall:120}),scenario('关闭 Do Collision Test',{check:false,wall:120})],
        ({show,enter,read}, {check,wall}) => {
          const armLength = 350;
          read('probe','Target',() => 'CameraBoom');
          const shortened = check && wall < armLength;
          show('arm',shortened?'探测遇到阻挡，缩短端点。':'保持目标臂长。');
          enter('arm','camera','使用本例的示意距离。','镜头距约 '+ (shortened?wall:armLength) +' cm；碰撞修正 '+shortened);
        },
      ),
      step('用 IA_Look 驱动 Yaw 和 Pitch',
        '在角色 Event Graph 搜索 IA_Look，Triggered 白线先接 Add Controller Yaw Input，再接 Add Controller Pitch Input。Action Value 拆开后，X 接第一个 Val，Y 接第二个 Val。',
        '白线决定两个输入调用的顺序。两根 Float 数据线让 X 改左右偏航、Y 改上下俯仰。相机会通过摇臂使用控制器朝向。',
        '鼠标上下相反时，核对 IMC_Default 对 Y 的 Negate，避免 IMC 和图表两处同时反号。',
        ['IA_Look','Break Vector2D','Add Controller Yaw Input','Add Controller Pitch Input'],
        [eventAction('look','IA_Look'),axes,n('yaw','Add Controller Yaw Input','函数','Val 读取 X。',2),
          n('pitch','Add Controller Pitch Input','函数','Val 读取 Y。',3)],
        [exec('look','Triggered','yaw'),exec('yaw','Then','pitch'),data('look','Action Value','axes','In Vec'),data('axes','X','yaw','Val'),data('axes','Y','pitch','Val')],
        [scenario('向右移动鼠标',{x:3,y:0}),scenario('向上移动鼠标',{x:0,y:2}),scenario('反转 Y 轴后向上',{x:0,y:-2})],
        ({show,enter,read}, {x,y}) => {
          show('look','IA_Look 派发白线。');
          const pair = read('axes','In Vec',() => [x,y]);
          const yaw = read('yaw','Val',() => pair[0]);
          enter('look','yaw','将 X 送给控制器偏航。');
          const pitch = read('pitch','Val',() => pair[1]);
          enter('yaw','pitch','将 Y 送给控制器俯仰。','Yaw 输入 '+yaw+' / Pitch 输入 '+pitch);
        },
      ),
      step('分离角色朝向与相机朝向',
        '选择角色根对象或 Class Defaults，取消 Use Controller Rotation Yaw。在 Character Movement 的 Rotation Settings 打开 Orient Rotation to Movement。Play 后先原地转动镜头，再斜向移动。',
        '镜头控制器朝向和 Mesh 朝向是两份状态数据。灰线表达设置控制哪个对象，组件内部更新这些状态，此处没有额外白色执行线。',
        '两个选项同时抢转身时，画面会像角色绑在镜头上。角色按移动方向转时还需确认 Rotation Rate 不是 0。',
        ['Use Controller Rotation Yaw（Class Defaults）','Orient Rotation to Movement（Character Movement）','Get Control Rotation','Get Actor Rotation'],
        [n('control','Get Control Rotation','纯数据','观察镜头使用的控制器朝向。',0),
          n('character','Get Actor Rotation','纯数据','记录角色当前朝向。',0,1),
          n('camera','Spring Arm','组件','使用控制器朝向。',1),
          n('movement','Character Movement','组件','按移动加速度决定转身方向。',1,1)],
        [relation('control','控制器朝向','camera','镜头朝向'),relation('movement','移动方向','character','角色朝向')],
        [scenario('原地转镜头 90°',{moving:false}),scenario('朝镜头左侧移动',{moving:true})],
        ({show,enter}, {moving}) => {
          show('control','本例控制器 Yaw 转到 90°。');
          enter('control','camera','摇臂一起转向。','镜头 Yaw = 90°');
          if (moving) enter('movement','character','按镜头左侧移动，本例的世界移动方向对应 Yaw 0°。','角色面向移动方向');
          else show('character','原地不移动时，角色无需跟随镜头转身。','角色保留原朝向');
        },
      ),
    ],
  };

  const jumpInput = eventAction('input','IA_Jump');
  const jumpCall = n('jump','Jump','函数','Target 为 Character Self；由引擎检查能否跳跃。',1);
  const landed = n('land','Event On Landed','事件','Character 刚接触可落地表面时触发；带 Hit 数据。',0);
  const jump = {
    id:'character-jump',
    flow:['Started → Jump','Completed / Canceled → Stop Jumping','Is Falling → Branch','Event On Landed → 反馈'],
    params:[['IA_Jump','Boolean / Space Bar','默认数字输入；按下开始，释放结束'],['Jump Max Count','1','默认只允许一次跳跃'],['Jump Max Hold Time','模板值','大于 0 时短按与长按可能不同']],
    pitfalls:[
      ['空格按下无反应','确认父类是 Character，IA_Jump 已映射 Space Bar，角色确实被本机玩家控制。'],
      ['按住空格重复发送请求','单次起跳使用 Started；持续生效的 Triggered 可以反复触发。'],
      ['On Landed 内 Is Falling 还是 True','On Landed 调用时移动模式可能仍是 Falling。需要依赖 Walking 模式时使用 Event On Movement Mode Changed。'],
    ],
    check:'按下空格起跳，中途释放仍处于空中；着地输出落地，然后能再起跳。默认 Jump Max Count=1 时，空中重复按不会连跳。',
    microChallenge:quiz('为什么默认 Jump 即使没接空中 Branch，角色也不会无限连跳？',
      ['Started 只允许在地面触发','Jump 的内置 CanJump 与 Jump Max Count 限制起跳','Print String 会阻止第二次跳跃'],
      1,'Jump 由 Character 判定。默认 Jump Max Count=1 时，在一次腾空期间不会因为反复请求产生无限跳跃。'),
    steps:[
      step('准备 IA_Jump，观察 Started',
        '在当前 IMC 将 IA_Jump（Boolean）绑定到 Space Bar，保持普通数字动作的默认触发方式。在 Character Event Graph 搜索 IA_Jump，从 Started 接 Jump 做最小验证。',
        'Started 的白线只在开始时发出一次。Action Value 是按键布尔数据，Jump 自身只需收到白线并作用到 Character。',
        '模板可能已接好起跳，先查看现有 IA_Jump，免得重复调用。配置 Hold 等触发器后，要重新核对 Started 的语义。',
        ['IA_Jump','Jump'],
        [jumpInput,jumpCall],
        [started('input','jump')],
        [scenario('空格已映射且按下',{mapped:true}),scenario('漏绑 Space Bar',{mapped:false})],
        ({show,enter}, {mapped}) => {
          show('input',mapped?'增强输入从 None 进入 Started。':'IMC 未将该按键映射到 IA_Jump。');
          if (mapped) enter('input','jump','一次 Started 请求起跳。','Jump 请求 × 1');
        },
      ),
      step('把 Started 接 Jump，验证可否起跳',
        '延用第一步的 Started → Jump。将角色的 Jump Max Count 保持为 1。在地面按下空格，再试着空中重复按，观察 Jump 的内置限制。保持 Jump.Target=Self。',
        '白线请求 Character.Jump。Jump 没有额外的“允许跳跃”数据输入；角色读取自己的移动状态和跳跃次数。可另用 Can Jump 纯函数查状态。',
        '单次起跳不要接到持续的 Triggered。使用已继承 Character 的类，普通 Actor 没有对应 Jump 实现。',
        ['IA_Jump','Jump','Can Jump'],
        [jumpInput,jumpCall,n('allowed','Can Jump','纯数据','可独立读取角色当前是否允许再次跳跃。',2,1)],
        [started('input','jump'),relation('jump','内置规则','allowed','Character 跳跃限制')],
        [scenario('地面按下',{used:0}),scenario('空中已经跳过一次',{used:1})],
        ({show,enter}, {used}) => {
          show('input','按下空格。');
          const allowed = used < 1;
          enter('input','jump','示例 Jump Max Count = 1，已使用 ' + used + ' 次。',allowed?'允许起跳':'不再次起跳');
          enter('jump','allowed','查看简化后的可起跳判定。');
        },
      ),
      step('释放或取消时调用 Stop Jumping',
        '在同一个 IA_Jump 节点上把 Completed 接到 Stop Jumping；Canceled 也接 Stop Jumping，防止取消时保持标记未复原。可分别使用两个目标相同的节点。',
        'Completed 与 Canceled 是不同的白色出口。Stop Jumping 取消跳跃保持输入，随后真正的位置和速度由 Character Movement 更新。',
        '松键不等于落地。若 Jump Max Hold Time 为 0，短按和长按的高度可能相同。',
        ['IA_Jump','Stop Jumping'],
        [jumpInput,n('stop','Stop Jumping','函数','清除当前跳跃保持。',1),
          n('cancel','Stop Jumping','函数','取消输入时也清除跳跃保持。',1,1)],
        [exec('input','Completed','stop'),exec('input','Canceled','cancel')],
        [scenario('正常释放',{pin:'Completed'}),scenario('输入动作取消',{pin:'Canceled'})],
        ({show,enter}, {pin}) => {
          show('input',pin+' 发出白线。');
          enter('input',pin==='Completed'?'stop':'cancel','停止保持，空中角色继续按 Movement 状态更新。','按键保持=false；空中状态不变');
        },
      ),
      step('用 Is Falling 判断空中状态，并捕获落地事件',
        '从 Character Movement 拖出 Is Falling，把 Return Value 接 Branch.Condition。可在临时调试按键的 Pressed 后接 Branch，True/False 各接不同打印。再单独添加 Event On Landed，白线连 Print String，In String 填“落地”。',
        'Branch 收到白线时才拉取绿色/彩色 Bool 数值。On Landed 则是一条独立白线，Hit 引脚携带落点信息。',
        'On Landed 的当帧可能仍显示 Falling。空中状态用 Is Falling，瞬间反馈用 On Landed，需要新模式时观察 On Movement Mode Changed。',
        ['Is Falling','Branch','Event On Landed','Print String'],
        [n('key','P','输入事件','临时键盘 P 事件用于查询一次状态。',0),characterMovement(0),
          falling(1),n('branch','Branch','分支流程','Condition 读取 Is Falling。',2),
          n('air','Print String','函数','True：空中。',3),
          n('ground','Print String','函数','False：非 Falling。',3,1),
          {...landed, y:382},n('notify','Print String','函数','In String = 落地。',2,2)],
        [exec('key','Pressed','branch'),data('movement','Return Value','falling','Target'),data('falling','Return Value','branch','Condition'),
          exec('branch','True','air'),exec('branch','False','ground'),exec('land','Then','notify')],
        [scenario('起跳后按 P',{falling:true}),scenario('站地面按 P',{falling:false}),scenario('落地回调',{landing:true})],
        ({show,enter,read}, {falling,landing}) => {
          if (landing) {
            show('land','命中可落地面。');
            enter('land','notify','白线直接触发落地反馈。','落地');
            return;
          }
          show('key','主动请求读取移动状态。');
          read('falling','Target',() => 'Character Movement');
          const inAir = read('branch','Condition',() => falling);
          enter('key','branch','使用布尔值选择唯一执行出口。');
          enter('branch',inAir?'air':'ground','沿被选中的白线运行。',inAir?'空中':'非 Falling');
        },
      ),
    ],
  };

  const sprintInput = eventAction('input','IA_Sprint');
  const timeline = n('timeline','SprintTimeline','函数','Timeline 浮点轨道 Alpha：0.00s=0，0.25s=1，线性插值。',2);
  const speed = n('speed','Set Max Walk Speed','变量写入','Target 接 Character Movement；单位 cm/s。',4);
  const lerp = n('lerp','Lerp (Float)','纯数据','A = WalkSpeed 300，B = SprintSpeed 650。',3,1);
  const timelineLength = 0.25;
  const walkSpeed = 300;
  const sprintSpeed = 650;
  const alphaAt = seconds => Math.min(1, Math.max(0, seconds / timelineLength));
  const speedAt = alpha => walkSpeed + (sprintSpeed - walkSpeed) * alpha;
  const sprint = {
    id:'character-sprint',
    outcome:'按住 Shift 时速度上限平滑升到 650 cm/s，松开或取消时平滑回到 300 cm/s。空中只拦截新的加速请求。',
    flow:['Started 检查地面','Timeline Play / Reverse','Lerp(Float)','Update → Set Max Walk Speed'],
    params:[
      ['WalkSpeed / SprintSpeed','300 / 650 cm/s','普通及奔跑速度上限'],
      ['IA_Sprint','Boolean / Left Shift','Started 加速，Completed 或 Canceled 回退'],
      ['SprintTimeline.Alpha','0 s=0，0.25 s=1','Float 线性轨道'],
      ['Lerp (Float)','A=300，B=650','Alpha 来自 Timeline 轨道'],
    ],
    pitfalls:[
      ['目标提示类型不匹配','从 Character Movement 引用拖出 Set Max Walk Speed。Self 是角色，变量属于其移动组件。'],
      ['突然跳回满速后才减速','使用 Reverse 从当前播放位置倒放。Reverse from End 会先跳到终点。'],
      ['松键或取消后仍高速','同时验证 Completed 和 Canceled。在空中也允许恢复速度，仅拦截 Started 加速。'],
    ],
    check:'按住 W 和 Shift，查看速度上限依次由 300 经过 475 达到 650；中途松开应从当前值回退。跳起后首次按 Shift 应保持当前步速上限。',
    microChallenge:quiz(
      '不用 Timeline，想让松开 Shift 后的减速比加速更慢，哪个节点可以配合 Tick 使用？',
      ['FInterp To','Flip Flop','Get Actor Forward Vector'],
      0,'FInterp To 的 Current 接当前上限，Target 接期望值，Delta Time 接 Tick 时间。按住和松开使用不同 Interp Speed（减速时用更小值），再把返回值写回。其趋近曲线与固定 0.25 秒线性 Timeline 不同。'),
    steps:[
      step('配置 IA_Sprint，识别开始与结束',
        '在 Content Browser 新建 IA_Sprint（Boolean），在正在使用的 IMC 上绑定 Left Shift。建 Float 变量 WalkSpeed=300、SprintSpeed=650。回到 Character Event Graph 搜索 IA_Sprint，先分别用 Started 与 Completed 打印观察。',
        'Started、Completed、Canceled 都是白色执行出口。Action Value 只表示输入值，角色是否正在移动仍由其他逻辑决定。',
        '别把 IA_Sprint 只创建在内容浏览器。确保启用了包含 Left Shift 映射的上下文，并保留 Canceled 的恢复路径。',
        ['IA_Sprint','Print String','Get Character Movement'],
        [sprintInput,n('on','Print String','函数','Started：开始加速。',1),
          n('off','Print String','函数','Completed 或 Canceled：结束加速。',1,1)],
        [started('input','on'),exec('input','Completed','off'),exec('input','Canceled','off')],
        [scenario('按下 Shift',{pin:'Started'}),scenario('松开 Shift',{pin:'Completed'}),scenario('动作被取消',{pin:'Canceled'})],
        ({show,enter}, {pin}) => {
          show('input',pin+' 发出一次白线。');
          enter('input',pin==='Started'?'on':'off','调试打印确认收到本次输入事件。',pin,{pin});
        },
      ),
      step('初始化步行速度，并新建 SprintTimeline',
        '确保 Character Movement 的 Max Walk Speed 初始为 WalkSpeed，可在 BeginPlay 设置。Event Graph 右键 Add Timeline，命名 SprintTimeline；双击新建 Float 轨道 Alpha，长度设 0.25 秒，两帧分别是 0/0 与 0.25/1，设线性插值。在 IA_Sprint 上 Started 接 Play，Completed 和 Canceled 接 Reverse。',
        'Play/Reverse 接收一次白线命令，Timeline 在播放时不断派发 Update，并输出 Float 轨道数据。Reverse 从当前时间往回走。',
        '不要开 Loop。半程松开用 Reverse，避免 Reverse from End 导致先跳到 650 再减速。',
        ['Add Timeline','IA_Sprint','Set Max Walk Speed','Get Character Movement'],
        [sprintInput,timeline,n('monitor','Print String','函数','临时从 Update 打印 Alpha，验证曲线方向。',4),n('toString','To String (Float)','纯数据','把轨道数值转换为可打印字符串。',3,1)],
        [started('input','timeline','Play'),exec('input','Completed','timeline','Reverse'),exec('input','Canceled','timeline','Reverse'),
          exec('timeline','Update','monitor'),data('timeline','Alpha','toString','In Double'),data('toString','Return Value','monitor','In String')],
        [scenario('正向播放',{samples:[0,0.125,0.25],pin:'Started'}),scenario('半程释放并反向',{samples:[0.125,0.0625,0],pin:'Completed'}),scenario('半程取消',{samples:[0.125,0.0625,0],pin:'Canceled'})],
        ({show,enter,read}, {samples,pin}) => {
          show('input',pin+' 发出白线。');
          enter('input','timeline','从当前播放位置开始。',undefined,{pin});
          for (const time of samples) {
            const alpha = read('monitor','In String',() => 'Alpha '+read('toString','In Double',() => alphaAt(time)));
            enter('timeline','monitor','t = '+time.toFixed(3)+' s，派发 Update。',alpha);
          }
        },
      ),
      step('把 Update 和 Alpha 接到速度上限',
        '从 Character Movement 引用拉出 Set Max Walk Speed。Timeline.Update 接这个节点的白色 Exec。Alpha 接 Lerp (Float).Alpha，A 接 WalkSpeed、B 接 SprintSpeed，Return Value 接 Max Walk Speed。',
        '每次 Update 的白线负责写值。同一时刻的 Alpha 是彩色数据；Lerp 按需计算 300+(650−300)×Alpha。',
        'Target 是 Character Movement。预计 300→650 是速度上限变化；没有移动输入时不会自己向前走。',
        ['Get Character Movement','Lerp (Float)','Set Max Walk Speed'],
        [timeline,lerp,speed,characterMovement(4,2)],
        [exec('timeline','Update','speed'),data('timeline','Alpha','lerp','Alpha'),
          data('lerp','Return Value','speed','Max Walk Speed'),data('movement','Return Value','speed','Target')],
        [scenario('走到奔跑',{samples:[0,0.125,0.25]}),scenario('从 650 回到步行',{samples:[0.25,0.125,0]})],
        ({show,enter,read}, {samples}) => {
          for (const time of samples) {
            show('timeline','采样 t = '+time.toFixed(3)+' s。');
            const max = read('speed','Max Walk Speed',() => speedAt(read('lerp','Alpha',() => alphaAt(time))));
            read('speed','Target',() => 'Character Movement');
            enter('timeline','speed','Update 将计算值写入组件。','Max Walk Speed = '+max+' cm/s');
          }
        },
      ),
      step('用 Branch 拦截空中加速',
        '从 Character Movement 调用 Is Falling。Return Value 接 NOT Boolean，输出接 Branch.Condition。将 IA_Sprint.Started 改接 Branch，True 接 SprintTimeline.Play，False 留空。Completed/Canceled 仍然接 Reverse。',
        '白线只需要经过一个选择门。纯数据线先取 Is Falling 再取反。只有 NOT Is Falling=True 时让 Play 收到脉冲。',
        '不要把释放和取消也放进这个地面判断。角色起跳前已经在跑的话，这个做法只阻止在空中发起新加速；要落地再自动加速需额外处理。',
        ['Get Character Movement','Is Falling','NOT Boolean','Branch','IA_Sprint'],
        [sprintInput,characterMovement(0),falling(1),n('not','NOT Boolean','纯数据','把 Is Falling 取反。',2,1),
          n('branch','Branch','分支流程','仅地面时放行。',1),timeline],
        [started('input','branch'),data('movement','Return Value','falling','Target'),data('falling','Return Value','not','A'),
          data('not','Return Value','branch','Condition'),exec('branch','True','timeline','Play'),
          exec('input','Completed','timeline','Reverse'),exec('input','Canceled','timeline','Reverse')],
        [scenario('地面按 Shift',{inAir:false}),scenario('空中按 Shift',{inAir:true}),scenario('空中松开 Shift',{inAir:true,release:true})],
        ({show,enter,read}, {inAir,release}) => {
          show('input',release?'Completed：直接进入减速通道。':'Started：先检查是否在地面。');
          if (release) {
            enter('input','timeline','空中也能倒放恢复速度上限。','Reverse',{pin:'Completed'});
            return;
          }
          read('falling','Target',() => 'Character Movement');
          const onGround = read('branch','Condition',() => !read('not','A',() => inAir));
          enter('input','branch','Condition = '+onGround+'。');
          if (onGround) enter('branch','timeline','走 True 并启动 Play。','Play');
          else show('branch','False 未连接，安全结束。','保持当前速度上限');
        },
      ),
      step('验收：半程松开、取消和最终恢复',
        '在 PIE 中按住 W 再按 Shift，观察 t=0、0.125 与 0.25 s 的调试速度。加速到一半时松开，数值应从约 475 逐步回落到 300。另测一次完整加速后正常松开，并单独测试项目会触发 Canceled 的输入情况。',
        '白线给时间轴下达播放或倒放命令。实际写入的值依然由 Update 当前帧的 Alpha 决定。中途反向不应丢当前播放位置。',
        '测试数值要读取 Max Walk Speed；实际 Get Velocity 受加速度、摩擦和当前输入影响，未必每一帧都达到上限。',
        ['IA_Sprint','Get Playback Position','Lerp (Float)','Set Max Walk Speed'],
        [sprintInput,timeline,lerp,speed,characterMovement(4,2)],
        [started('input','timeline','Play'),exec('input','Completed','timeline','Reverse'),exec('input','Canceled','timeline','Reverse'),
          exec('timeline','Update','speed'),data('timeline','Alpha','lerp','Alpha'),
          data('lerp','Return Value','speed','Max Walk Speed'),data('movement','Return Value','speed','Target')],
        [scenario('加速到一半后松开',{peak:0.125,stopPin:'Completed'}),scenario('全速后松开',{peak:0.25,stopPin:'Completed'}),scenario('加速途中取消',{peak:0.2,stopPin:'Canceled'})],
        ({show,enter,read}, {peak,stopPin}) => {
          const update = time => {
            const max = read('speed','Max Walk Speed',() => speedAt(read('lerp','Alpha',() => alphaAt(time))));
            read('speed','Target',() => 'Character Movement');
            enter('timeline','speed','当前播放位置 '+time.toFixed(3)+' s。','Max Walk Speed = '+rounded(max)+' cm/s');
          };
          show('input','Started。');
          enter('input','timeline','Play。',undefined,{pin:'Started'});
          update(0);
          update(peak);
          enter('input','timeline','Reverse，从现有时间回退。',undefined,{pin:stopPin});
          update(peak/2);
          update(0);
        },
      ),
    ],
  };

  for (const course of [first,move,camera,jump,sprint]) {
    const current = window.BLUEPRINT_COURSES.find(item => item.id === course.id);
    if (current?.steps.length !== course.steps.length) continue;
    Object.assign(current, course, {
      nodes: [...new Map(course.steps.flatMap(item => item.graph.nodes)
        .map(({label,type,detail}) => [label,{label,type,desc:detail}])).values()],
    });
  }
})();
