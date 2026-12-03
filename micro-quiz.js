(() => {
  'use strict';
  const lesson = window.BlueprintLesson;
  if (!lesson) return;
  const {esc} = window.BlueprintUI;
  const bank = {
'first-blueprint':['BeginPlay 已连接但运行时没有输出，先检查什么？',['Actor 是否放入关卡','天空颜色','窗口大小'],0,'Actor 必须真实存在于运行关卡中才会触发。'],
'character-move':['IA_Move 主要提供哪类数据？',['二维移动输入意图','碰撞盒尺寸','血量'],0,'Axis2D 提供二维输入，之后才转换成世界方向。'],
'camera-follow':['拉远第三人称镜头应该改哪个参数？',['Jump Z Velocity','Target Arm Length','Max Walk Speed'],1,'Target Arm Length 是弹簧臂目标距离。'],
'character-jump':['空格 Started 应调用哪个角色函数？',['Stop Jumping','Set Percent','Jump'],2,'Jump 请求起跳，结束输入时调用 Stop Jumping。'],
'character-sprint':['松开 Shift 后应该怎么做？',['销毁角色','恢复 WalkSpeed','关闭输入'],1,'Completed 与 Canceled 都应有恢复分支。'],
'health-variables':['20 HP 受到 25 伤害，Clamp 后是多少？',['-5','25','0'],2,'Clamp(20−25,0,100)=0。'],
'door-interaction':['调用 OpenDoor 前先判断什么？',['角色等级','Is Valid(NearbyDoor)','窗口分辨率'],1,'先验证目标引用，避免访问 None。'],
'health-ui':['75/100 的 Progress Bar.Percent 应是多少？',['0.75','75','100'],0,'Progress Bar 使用 0～1 的比例。']};
  bank['blueprint-communication'] = [
    '角色需要让不同类型的门和开关响应同一个交互动作，应该怎样组织？',
    ['给每种对象写一套 Cast To','让门和开关实现同一个 Blueprint Interface','让 HUD 每帧轮询所有对象'],
    1, '角色向目标发送同一接口消息，各对象负责实现。状态刷新可通过事件分发器通知 HUD。',
  ];
  bank['season-challenge-ui'] = [
    '奖励切到下一页，条件仍是上一页，先检查哪里？',
    ['为奖励和条件加两个独立索引','检查 CommitStage 是否统一刷新两者','每帧重建所有控件'],
    1, '奖励、标题、分页和条件应来自同一次阶段提交。',
  ];
  const existing = bank[lesson.lesson.id];
  const challenge = lesson.lesson.microChallenge || (existing && {
    question:existing[0], choices:existing[1], correct:existing[2], explanation:existing[3],
  });
  if (!challenge) return;
  const {question, choices, correct, explanation} = challenge;
  const quiz = document.querySelector('#lesson-quiz');
  function update() {
    const passed = lesson.hasPassedQuiz();
    quiz.querySelector('.quiz-feedback').textContent = passed
      ? '已通过课后挑战，课程标记为完成。' : '选出答案，答对即可完成课程。';
  }
  quiz.innerHTML = '<p class="quiz-question">' + esc(question) + '</p><div class="quiz-options">' +
    choices.map((choice, index) => '<button type="button" class="quiz-option" data-answer="' + index + '">' +
      esc(choice) + '</button>').join('') + '</div><p class="quiz-feedback" role="status" aria-live="polite"></p>';
  quiz.addEventListener('click', event => {
    const selected = event.target.closest('[data-answer]');
    if (!selected) return;
    const answer = Number(selected.dataset.answer);
    quiz.querySelectorAll('[data-answer]').forEach(button => {
      button.classList.toggle('correct', Number(button.dataset.answer) === correct);
      button.classList.toggle('incorrect', button === selected && answer !== correct);
    });
    const passed = answer === correct && lesson.passQuiz();
    quiz.querySelector('.quiz-feedback').textContent = (answer !== correct
      ? '再试一次。' : passed ? '答对了，课程已完成。' : '答对了，当前浏览器无法保存结果。') + explanation;
  });
  window.addEventListener('blueprint:backup-restored', update);
  update();
})();
