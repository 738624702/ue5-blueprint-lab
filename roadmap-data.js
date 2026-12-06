/* Routes, core systems and Epic source index for the curriculum. */
(() => {
  'use strict';

  /** @typedef {{id:string, number:number, title:string}} LessonSlot */
  /** @typedef {{title:string, path:string[], url:string, kind:'docs'|'template'|'sample'}} OfficialDoc */
  /** @typedef {{id:string, label:string, title:string, goal:string, template:OfficialDoc,
   * resources:OfficialDoc[], systems:{label:string, outcome:string}[], slots:LessonSlot[]}} GameTrack */
  /** @typedef {{id:string, trackId:string, number:number, officialDocs:OfficialDoc[], steps:object[]}} RoadmapCourse */

  const domain = 'https://dev.epicgames.com/documentation';
  const docs = (title, path, slug) => ({title,path,url:domain+(slug.startsWith('BlueprintAPI/')?'/unreal-engine/':'/zh-cn/unreal-engine/')+slug,kind:'docs'});
  const template = (title, slug, variant) => ({
    title, path:['开始使用虚幻引擎','模板参考',title,...(variant?[variant]:[])],
    url:domain+'/unreal-engine/'+slug, kind:'template',
  });
  const firstPerson = template('第一人称模板（First Person Template）','first-person-template-in-unreal-engine');
  const thirdPerson = template('第三人称模板（Third Person Template）','third-person-template-in-unreal-engine');
  const sideScroller = template('第三人称模板变体：横向卷轴（Side Scroller）','variants-in-game-templates','横向卷轴（Side Scroller）');
  const topDown = template('俯视角模板（Top Down Template）','top-down-template-in-unreal-engine');
  const lyra = {
    title:'Lyra 示例游戏（Lyra Sample Game）',
    path:['示例与教程','游戏示例项目','Lyra 示例游戏'],
    url:domain+'/unreal-engine/lyra-sample-game-in-unreal-engine',kind:'sample',
  };
  const systemLabels = ['核心操控','战斗与交互','AI 与关卡规则','用户界面（UMG）','存档与胜负结算'];
  const track = (id,label,title,goal,reference,start,lessons,outcomes,resources=[]) => ({
    id,label,title,goal,template:reference,resources,
    slots:lessons.map(([slug,title,number],index)=>({id:id+'-'+slug,number:number??start+index,title})),
    systems:outcomes.map((outcome,index)=>({label:systemLabels[index],outcome})),
  });

  /** @type {GameTrack[]} */
  const tracks = [
    track('foundations','通用基石','UE5 官方通用基石',
      '完成一个限时收集原型：收集三颗能量、解锁出口，并保存个人纪录。',
      thirdPerson,1,[
        ['flow','蓝图执行流、纯函数求值与流程控制'],
        ['framework','UE5 官方游戏框架核心类'],
        ['input-communication','增强输入与蓝图通信三剑客'],
        ['game-loop','完整游戏通用闭环：主菜单、暂停与本地存档'],
      ],['沿用模板角色，掌握事件与输入','按 E 启动能量机关，接口接收命令','目标计数、限时和出口判定','入口菜单、暂停、记录和结果页','本地存档、胜负、重新开始'],[
        docs('Gameplay 框架（Gameplay Framework）',['构建游戏','Gameplay 框架'],'gameplay-framework-in-unreal-engine'),
      ]),
    track('third-person','第三人称动作','第三人称动作冒险',
      '探索一段遗迹，解开机关、使用钥匙并活着到达出口。',
      thirdPerson,5,[
        ['movement','越肩视角与立体移动'],
        ['puzzles','环境解谜与接口交互'],
        ['combat','组件化战斗与伤害系统'],
        ['hud-results','冒险 HUD 与关卡胜负结算'],
      ],['越肩镜头、跑动与朝向','钥匙、压力板、机关和受击','门禁条件、巡逻或危险区与目标规则','生命条、互动提示和结果面板','本地完成记录、通关或失败后重试']),
    track('first-person','第一人称射击','第一人称射击 FPS',
      '在虚构竞技场完成目标波次，查看战斗成绩并重开。',
      firstPerson,9,[
        ['weapon','第一人称武器挂载与后坐力控制'],
        ['trace','精准射线检测与受击反馈'],
        ['ammo-ai','弹匣换弹与敌人 AI 巡逻追击'],
        ['waves-hud','波次刷怪器与 FPS 战斗 HUD'],
        ['roguelite-hex','UE5 蓝图实战：PVE FPS 肉鸽海克斯（三选一强化）系统核心闭环',21],
      ],['模板移动、装备切换与冷却状态','游戏内命中、受击与换弹状态','巡逻、追击、波次和竞技场边界','准星、弹药、波次与成绩','本地最高纪录、达标或失败后重试'],[lyra]),
    track('platformer','平台跳跃','平台跳跃闯关',
      '穿过机关、拾取金币、使用检查点，并刷新最快完成时间。',
      sideScroller,13,[
        ['jump-feel','平台跳跃手感调优'],
        ['hazards','动态关卡机关与致命陷阱'],
        ['checkpoint','检查点与生命重生系统'],
        ['time-trial','收集品统计与关卡竞速结算'],
      ],['横向镜头、空中控制与土狼时间','金币、移动平台、跳板与陷阱','检查点、深渊检测、重生和终点规则','金币、生命和竞速计时','最佳用时、失败重试和通关结算']),
    track('top-down','俯视角与重构','俯视角驱动与工程重构',
      '完成俯视角技能和拾取原型，再拆分界面并验证打包前的完整玩法。',
      topDown,17,[
        ['aim-skills','俯视角控制器与鼠标指向技能'],
        ['item-data','结构体与数据表驱动道具系统'],
        ['large-ui','大型系统 UI 拆分与事件冒泡'],
        ['package','完整游戏性能体检与打包规范'],
      ],['指向输入、俯视移动与范围技能','掉落、拾取、物品与快捷栏','挑战条件、目标区域和技能命中规则','背包、子控件、快捷栏与结果页','本地挑战记录、胜负回归和打包验收']),
  ];

  const byId = new Map(tracks.map(item=>[item.id,item]));
  const available = new Map();

  function register(trackId, definitions) {
    const route = byId.get(trackId);
    if (!route || definitions.length !== route.slots.length) {
      throw new Error('Course definitions must match the roadmap slots: '+trackId);
    }
    for (const [index, definition] of definitions.entries()) {
      const slot = route.slots[index];
      if (available.has(slot.id) || !definition.steps.length ||
          !definition.officialDocs.some(ref=>ref.kind==='docs')) {
        throw new Error('Invalid roadmap course: '+slot.id);
      }
      const course = {
        ...definition,
        ...slot,
        trackId,
        module:route.label,
        officialDocs:[...definition.officialDocs,route.template,...route.resources.filter(ref=>ref.kind==='sample')],
        nodes:[...new Map(definition.steps.flatMap(item=>item.graph.nodes)
          .map(({label,type,detail})=>[label,{label,type,desc:detail}])).values()],
      };
      available.set(slot.id,course);
      window.BLUEPRINT_COURSES.push(course);
    }
  }

  const coursesFor = trackId => {
    const route=byId.get(trackId);
    return route ? route.slots.map(({id})=>available.get(id)).filter(Boolean) : [];
  };
  window.BlueprintRoadmap = {tracks,docs,register,find:id=>byId.get(id),coursesFor};
})();
