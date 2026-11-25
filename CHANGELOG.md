# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.2.0] - 2026-11-25

### Added

- Per-task priority `P0` / `P1` / `P2` (or none), with colour-coded chips.
- Optional due date per task, shown as a chip with `Due today`, `Due tomorrow`
  and `Overdue · <date>` states computed against the local calendar day
  (overdue styling is suppressed once the task is done).
- Grouping by priority (`P0 → P1 → P2 → no priority`) or by done state
  (`active → completed`); empty groups are hidden and the existing
  All / Active / Completed filter stacks on top.
- A per-row `⋯` details panel for setting priority and due date on existing
  tasks, plus `Clear date`.

### Changed

- Storage moved to `dsh-todo:v2` to carry the new fields; a `dsh-todo:v1`
  payload is migrated on first read, so existing tasks survive.
- "Clear completed" moved to a right-aligned footer under the list.
- Locale-aware date formatting (`Intl`) follows the active UI language.

## [1.1.0] - 2026-11-11

### Added

- Multi-line tasks: the add box and the inline editor are auto-growing
  textareas; the list renders stored line breaks.
- IME-safe `Enter` handling, so a candidate selection in Chinese/Japanese input
  does not submit or save.
- Per-task text cap raised from 500 to 2000 characters.

### Changed

- Editing a single-line task selects its text; editing a multi-line task puts
  the caret at the end.

## [1.0.0] - 2026-11-03

### Added

- Initial release: a Todo panel in the sidebar rail (`sidebar.panellist` +
  `main`, panel id `todo`).
- Add, toggle, inline-edit, delete tasks; All / Active / Completed filter;
  clear completed; task counter.
- English and 简体中文 copy, theme-token styling, `localStorage` persistence.
