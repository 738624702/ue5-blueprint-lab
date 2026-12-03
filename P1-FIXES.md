# P1 修复与发布核对（3.1.1）

## 修改范围

- 赛季课实操小步直接读取主步骤已经校验的索引，非法或小数 step 参数不再产生空白小步。
- 备份继续使用 format=blueprintlab-backup、version=1，保留原课程 ID、步骤顺序和浏览器存储键。
- 导入时恢复当前版本支持的课程；不认识的课程及步骤数量不匹配的记录保存在 blueprintlab:deferred-lessons:v1。
- 导出时把暂不支持的记录放在 deferredLessons 中；后续版本识别该课程与步骤数量后，刷新页面会合并恢复。
- 未知课程也执行完整格式校验；损坏备份、重复课程、非法勾选值和超过长度的笔记仍会拒绝，不截断笔记。
- 三个入口统一更新 app.js、backup.js、season-project.js 的缓存参数为 3.1.1。

这些兼容行为需要安装本次修复；历史网页不会被自动改写。它不负责把另一套 Sites 网站的不同备份格式转换为本网站格式。步骤数量相同但语义被重新排序仍无法自动识别，因此本次不改原 34 步。

## 验证

- `node scripts/check-progress.cjs`：9 项回归检查。
- `node scripts/check-season.cjs`：原课程不变、赛季课结构、脚本顺序、备份合并及实际下载哈希。
- 可选浏览器检查：安装 Playwright 并提供 Microsoft Edge 后，运行 `node scripts/check-progress-browser.cjs`。可用 BLUEPRINT_PLAYWRIGHT 指定现有 Playwright 包路径。
- 浏览器脚本在本地服务执行 15 个 390px 场景：非法深链接、章节导航、粘贴和文件导入、导出、刷新、跨课程版本恢复、笔记与勾选持久化。
- 浏览器中的 /old/ 路由模拟不含第 9 课的课程表，仍使用修复后的导入器。图片使用测试占位数据，不能作为真实图片或 UE 工程的视觉验收。
- 本次未修改、编译或运行 UE 工程。

## 站点与发布依据

源码： https://github.com/738624702/ue5-blueprint-lab ，默认分支 main；根目录是静态站点。

仓库没有声明唯一正式域名，也没有 Vercel 配置文件或 GitHub Deployments 记录。GitHub 对基线提交 0f6c89afdfee2a05d3ffd375546227c8aebe4349 返回了四个成功的 Vercel 状态：

- ue5-blueprint-lab：https://vercel.com/738624702/ue5-blueprint-lab/BkBJU4jYSSNxPggFA6meHQ3Jik9A
- ue5-blueprint：https://vercel.com/738624702/ue5-blueprint/C5kAFbFtLotk1XuuasSwr4AYmJ6F
- ue5ue5-blueprint-lab：https://vercel.com/738624702/ue5ue5-blueprint-lab/69DayLdXKyV54QJDBZaQ573apTi8
- ue5ue5-blueprint-lab-learn：https://vercel.com/738624702/ue5ue5-blueprint-lab-learn/6GzVQMgtLcFdXCfAPsDxufF7r6Fo

以上是已验证的部署详情入口，不是推测出的访问域名。正式域名需以对应 Vercel 项目的 Domains 信息为准。发布后读取根目录 release.json，确认 release=3.1.1，再在 Vercel 对照修复提交；release.json 是版本标记，不是当前部署提交的证明。

同名 https://ue5-blueprint-lab-0920.naichaogong.chatgpt.site 属于另一套 Sites 源码，本次不替换它。

