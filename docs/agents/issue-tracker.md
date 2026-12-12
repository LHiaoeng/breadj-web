# 问题跟踪：本地 Markdown

本项目的需求和问题记录在 `.scratch/` 目录。

## 文件约定

- 每个功能单独使用一个目录：`.scratch/<feature-slug>/`
- 功能说明放在 `.scratch/<feature-slug>/spec.md`
- 每个实现任务单独建文件：`.scratch/<feature-slug>/issues/<NN>-<slug>.md`，从 `01` 开始编号
- 在任务文件顶部用 `Status:` 记录状态，状态名称见 `docs/agents/triage-labels.md`
- 讨论记录追加到文件末尾的 `## Comments` 标题下

技能要求“发布到问题跟踪器”时，在对应功能目录中新建 Markdown 文件；要求读取任务时，按用户提供的路径或编号读取对应文件。

## Wayfinder 文件约定

- 地图文件：`.scratch/<effort>/map.md`，记录 Notes、Decisions-so-far 和 Fog
- 子任务文件：`.scratch/<effort>/issues/NN-<slug>.md`，编号从 `01` 开始
- `Type:` 记录 `research`、`prototype`、`grilling` 或 `task`
- `Status:` 记录 `claimed` 或 `resolved`
- `Blocked by:` 列出前置任务编号；列出的任务都完成后，该任务才解除阻塞
- 从编号最小、未关闭、无阻塞且未认领的任务开始
- 开始工作前先将状态设为 `claimed`
- 完成后在 `## Answer` 下记录结果，将状态设为 `resolved`，再把结论摘要和链接追加到地图的 Decisions-so-far
