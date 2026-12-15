# dsh-todo

English | [中文](README.zh.md)

A todo-list panel plugin for the [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) Web UI.

It adds a checklist icon to the sidebar's global panel rail. Selecting it opens
a Todo page in the central column, next to the conversation: multi-line tasks,
P0/P1/P2 priority, an optional due date, and a separate Completed view.

## Features

- **Multi-line tasks** — the add box and the inline editor are auto-growing
  textareas; the list keeps the line breaks you typed.
- **Priority** — `P0` / `P1` / `P2`, or none. Colour-coded chips; set it while
  adding or from the row's details panel.
- **Due date (optional)** — set it while adding or in the details panel. Rows
  show `Due today`, `Due tomorrow` or `Overdue · Nov 20` in the active locale,
  computed against your local calendar day; overdue styling stops once a task
  is done.
- **Active / Completed views** — checking a task moves it out of the active
  list instead of leaving a struck-through row. The Completed tab lists
  finished work, where you can delete one task or clear them all.
- **Grouping** — flat list or by priority (`P0 → P1 → P2 → no priority`).
  Empty groups are hidden.
- **Fast editing** — double-click a task (or focus it and press `Enter`/`F2`)
  to edit in place: `Enter` saves, `Shift+Enter` adds a line, `Esc` cancels.
  An IME-safe check keeps a Chinese/Japanese input method's `Enter` from
  submitting by accident.
- **Theme and language aware** — styled only with the host's `--dsw-alias-*`
  tokens (follows light/dark), copy in English and 简体中文, dates via `Intl`.
- **No build step** — plain ES module; the client half is a single
  `window.__ModuleLoader__` factory.

## Install

Requires a DeepSeek Harness build whose Web UI has the slot system
(`sidebar.panellist` + `main`), i.e. any current `dsh web`. The panel registers
itself as panel id `todo`.

From npm, into the profile you serve the Web UI from:

```sh
dsh plugin --profile web add dsh-todo
```

From a local checkout (useful while developing — the profile links the
directory, so edits are picked up without reinstalling):

```sh
dsh plugin --profile web add /absolute/path/to/dsh-todo
```

Then reload the Web UI page (or restart `dsh web`). The checklist icon appears
in the sidebar rail, after the built-in panels.

To remove it:

```sh
dsh plugin --profile web remove dsh-todo
```

## Usage

| Action | How |
| --- | --- |
| Add a task | Type in the box, `Enter`; `Shift+Enter` for a new line |
| Complete a task | Click the circle on the left (or focus it and press `Space`). The task leaves the active list and moves to Completed |
| Review finished work | Open the `Completed` tab; the `×` on a row deletes that task |
| Edit the text | Double-click the task, or focus it and press `Enter` / `F2` |
| Priority / due date | The `⋯` button on the row opens its details panel |
| Group the list | `Group: None / By priority` in the toolbar |
| Remove | The `×` on the row (always visible for completed tasks, revealed on hover otherwise), or empty the text while editing |
| Clear finished work | `Clear completed` at the bottom of the Completed tab |

## Data

A task is a plain record, stored in this browser's `localStorage` under
`dsh-todo:v2`:

```json
{ "id": "m1x2y3", "text": "…", "done": false, "priority": "p1",
  "due": "2026-11-30", "createdAt": 1700000000000, "updatedAt": 1700000000000 }
```

- `priority` is `null | "p0" | "p1" | "p2"`; `due` is `null` or a local
  calendar day as `YYYY-MM-DD`.
- Records that fail validation are dropped individually instead of breaking the
  panel, and an older `dsh-todo:v1` payload is migrated on first read.
- Tasks are plugin-owned browser data, **not** session events: they never enter
  a Session log, and the agent cannot see or edit them. (The agent's own task
  list is the separate `todo_write` tool.)
- `localStorage` is scoped to the page origin — including the port — so tasks
  are tied to the exact Web UI address that created them. Serving the UI on a
  fixed port keeps them across restarts.

## Project layout

| File | Role |
| --- | --- |
| `cordis.patch.yml` | Bundle patch: inserts the Host row `dsh-todo`. |
| `index.js` | Host half. Registers nothing model-facing (no tool, no session state). |
| `client.js` | Client half: registers `sidebar.panellist` and `main`. |
| `locale/en.json`, `locale/zh.json` | Display title and description shown by the Plugin Manager. |
| `icon.svg` | Inventory icon. |

## Development

There is nothing to build: edit `client.js` and the running Web UI reloads the
bundle (DSH watches installed client bundles and ships a rebuild frame), or
refresh the page if it does not.

Checks used in this repo (no dependencies needed):

```sh
node --check client.js
node --check index.js
for f in package.json locale/*.json; do node -e "JSON.parse(require('fs').readFileSync('$f','utf8'))"; done
```

## License

[MIT](LICENSE)
