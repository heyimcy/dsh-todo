# dsh-todo

[English](README.md) | 中文

[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) Web UI 的待办清单面板插件。

它在侧边栏的全局面板栏里加一个清单图标；点开后，中央主面板会出现待办页面（与对话并列），
支持多行任务、P0/P1/P2 优先级、可选截止日期，以及一个独立的「已完成」类目。

## 功能

- **多行任务**：添加框与行内编辑框都是自动增高的多行输入，列表会保留你写的换行。
- **优先级**：`P0` / `P1` / `P2` 或无，彩色徽标；添加时可选，也可在行详情里改。
- **截止日期（选填）**：添加时或行详情里设置。行上按界面语言显示 `今天到期`、`明天到期`、
  `已逾期 · 11月20日`，按本地日历日期计算；任务已完成后不再标逾期。
- **进行中 / 已完成两个类目**：勾选完成任务后，它不再留在列表里画横线，而是收进「已完成」。
  在那个类目里可以逐条删除，或一次清除全部已完成。
- **分组**：不分组 / 按优先级（`P0 → P1 → P2 → 未设优先级`），空分组自动隐藏。
- **快速编辑**：双击任务（或聚焦后按 `Enter`/`F2`）原地编辑；`Enter` 保存、`Shift+Enter` 换行、
  `Esc` 取消。带输入法判断，中文输入法用回车选词不会误提交。
- **跟随主题与语言**：只用宿主 `--dsw-alias-*` 主题 token（自动明暗切换），文案中英双语，
  日期用 `Intl` 按当前语言格式化。
- **零构建**：纯 ES module，客户端半边就是一个 `window.__ModuleLoader__` 工厂。

## 安装

需要 Web UI 带插槽系统（`sidebar.panellist` + `main`）的 DeepSeek Harness，当前版本的
`dsh web` 都满足。插件注册的面板 id 是 `todo`。

从 npm 安装到提供 Web UI 的 profile：

```sh
dsh plugin --profile web add dsh-todo
```

从本地目录安装（开发时推荐：profile 会链接该目录，改完不用重装）：

```sh
dsh plugin --profile web add /绝对路径/dsh-todo
```

然后刷新 Web UI 页面（或重启 `dsh web`），侧边栏会出现清单图标，排在内置面板之后。

卸载：

```sh
dsh plugin --profile web remove dsh-todo
```

## 使用

| 操作 | 方式 |
| --- | --- |
| 添加任务 | 在输入框输入后按 `Enter`；`Shift+Enter` 换行 |
| 标记完成 | 点左侧圆圈（或聚焦后按 `Space`）；任务会移出「进行中」，进入「已完成」 |
| 查看已完成 | 切到「已完成」类目；行上的 `×` 删除单条 |
| 编辑文字 | 双击任务，或聚焦后按 `Enter` / `F2` |
| 优先级 / 截止日期 | 行右侧 `⋯` 展开详情面板 |
| 分组 | 工具栏 `分组：不分组 / 按优先级` |
| 删除 | 行上的 `×`（已完成类目里常显，其他行悬停出现），或编辑时清空内容保存 |
| 清理已完成 | 「已完成」类目底部的「清除已完成」 |

## 数据

每个任务是一条普通记录，存在本浏览器 `localStorage` 的 `dsh-todo:v2` 下：

```json
{ "id": "m1x2y3", "text": "…", "done": false, "priority": "p1",
  "due": "2026-11-30", "createdAt": 1700000000000, "updatedAt": 1700000000000 }
```

- `priority` 为 `null | "p0" | "p1" | "p2"`；`due` 为 `null` 或本地日历日期 `YYYY-MM-DD`。
- 校验失败的记录会被单条丢弃，不会让面板崩掉；旧的 `dsh-todo:v1` 数据会在首次读取时迁移。
- 待办是**插件自己的浏览器数据，不是会话事件**：不进 Session 日志，模型看不到也改不到。
  （模型自己的任务清单是另一个 `todo_write` 工具。）
- `localStorage` 按 origin（含端口）隔离，所以数据绑定在创建它的那个 Web UI 地址上。
  想跨重启保留，就让 Web UI 固定端口启动。

## 目录结构

| 文件 | 作用 |
| --- | --- |
| `cordis.patch.yml` | bundle 补丁：插入宿主行 `dsh-todo`。 |
| `index.js` | 宿主半边；不注册任何模型可见能力（无工具、无会话状态）。 |
| `client.js` | 客户端半边：注册 `sidebar.panellist` 与 `main`。 |
| `locale/en.json`、`locale/zh.json` | 插件管理里显示的标题与描述。 |
| `icon.svg` | 插件图标。 |

## 开发

没有构建步骤：直接改 `client.js`，运行中的 Web UI 会热重载这个 bundle（DSH 会监听已安装的
客户端 bundle 并推送重建帧）；若没生效就刷新页面。

仓库里用到的检查（无需安装依赖）：

```sh
node --check client.js
node --check index.js
for f in package.json locale/*.json; do node -e "JSON.parse(require('fs').readFileSync('$f','utf8'))"; done
```

## 许可

[MIT](LICENSE)
