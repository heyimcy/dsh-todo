/**
 * Client half of the Todo panel bundle.
 *
 * Registers two seats of the Harness Web UI under one panel id (`todo`):
 *  - `sidebar.panellist` — the checklist glyph in the sidebar's global rail.
 *    The sidebar owns the button, so this entry only draws the icon and lets
 *    the owner project the localized label.
 *  - `main` — the Todo page, rendered in the central column once that panel is
 *    selected (selection is driven by the sidebar entry id, so no navigation
 *    call is needed here).
 *
 * A task is a plain record: `{ id, text, done, priority, due, createdAt,
 * updatedAt }`. `priority` is `null | 'p0' | 'p1' | 'p2'`; `due` is an optional
 * local calendar day formatted `YYYY-MM-DD`. Tasks are plugin-owned browser
 * data kept in `localStorage`; the Host half of this bundle registers nothing.
 */
window.__ModuleLoader__.load({
  id: 'dsh-todo',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Locale namespace for this plugin's dictionaries. */
    const NS = 'dsh-todo'
    /** Panel id: the sidebar cell id and the `main` dispatch key. */
    const PANEL_ID = 'todo'
    /** Storage key; versioned because the record shape gained fields. */
    const STORAGE_KEY = 'dsh-todo:v2'
    /** Previous key, read once to carry tasks forward. */
    const LEGACY_STORAGE_KEY = 'dsh-todo:v1'
    /** One task's text cap, in characters (a task may span several lines). */
    const TEXT_LIMIT = 2000
    /** Priority ladder, highest first. */
    const PRIORITY_IDS = ['p0', 'p1', 'p2']
    /** Grouping modes: flat list or grouped by priority. */
    const GROUP_MODES = ['none', 'priority', 'status']

    /** Visible copy. Every rendered string comes from here through `t`. */
    const STRINGS = {
      zh: {
        panel: '待办',
        title: '待办清单',
        add: '添加',
        addPlaceholder: '写下待办；回车添加，Shift + 回车换行',
        filterActive: '进行中',
        filterCompleted: '已完成',
        remaining: '剩余 {count} 项',
        allDone: '全部完成',
        clearCompleted: '清除已完成',
        delete: '删除',
        editHint: '双击编辑',
        markDone: '标记为已完成',
        markActive: '标记为未完成',
        editAria: '编辑待办内容',
        editSaveHint: '回车保存 · Shift + 回车换行 · Esc 取消',
        priority: '优先级',
        priorityNone: '无',
        due: '截止日期',
        dueClear: '清除日期',
        details: '编辑详情',
        detailsClose: '收起详情',
        group: '分组',
        groupNone: '不分组',
        groupPriority: '按优先级',
        groupUnassigned: '未设优先级',
        overdue: '已逾期',
        dueToday: '今天到期',
        dueTomorrow: '明天到期',
        viewCompleted: '查看已完成（{count}）',
        emptyNoTasksTitle: '还没有待办事项',
        emptyNoTasksHint: '在上方输入框写下第一件事。',
        emptyActiveTitle: '没有进行中的事项',
        emptyActiveHint: '所有待办都已完成。',
        emptyCompletedTitle: '还没有完成的事项',
        emptyCompletedHint: '勾选完成的待办会出现在这里。',
      },
      en: {
        panel: 'Todos',
        title: 'Todo list',
        add: 'Add',
        addPlaceholder: 'Add a task — Enter to add, Shift+Enter for a new line',
        filterActive: 'Active',
        filterCompleted: 'Completed',
        remaining: '{count} left',
        allDone: 'All done',
        clearCompleted: 'Clear completed',
        delete: 'Delete',
        editHint: 'Double-click to edit',
        markDone: 'Mark as done',
        markActive: 'Mark as not done',
        editAria: 'Edit task text',
        editSaveHint: 'Enter to save · Shift+Enter for a new line · Esc to cancel',
        priority: 'Priority',
        priorityNone: 'None',
        due: 'Due date',
        dueClear: 'Clear date',
        details: 'Edit details',
        detailsClose: 'Hide details',
        group: 'Group',
        groupNone: 'None',
        groupPriority: 'By priority',
        groupUnassigned: 'No priority',
        overdue: 'Overdue',
        dueToday: 'Due today',
        dueTomorrow: 'Due tomorrow',
        viewCompleted: 'View completed ({count})',
        emptyNoTasksTitle: 'No tasks yet',
        emptyNoTasksHint: 'Add the first one above.',
        emptyActiveTitle: 'Nothing left to do',
        emptyActiveHint: 'Every task is completed.',
        emptyCompletedTitle: 'Nothing completed yet',
        emptyCompletedHint: 'Checked tasks show up here.',
      },
    }

    /** Page styles; tokens only, so the panel follows the active theme. */
    const CSS = [
      '.dsh-todo-page{',
      '--todo-border:var(--dsw-alias-border-l2);',
      '--todo-hover:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-1));',
      '--todo-text:var(--dsw-alias-label-primary);',
      '--todo-muted:var(--dsw-alias-label-secondary);',
      '--todo-faint:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary));',
      '--todo-accent:var(--dsw-alias-brand-primary);',
      '--todo-on-accent:var(--dsw-alias-label-primary-foreground,var(--dsw-alias-bg-base));',
      '--todo-danger:var(--dsw-alias-state-error-primary);',
      '--todo-warn:var(--dsw-alias-state-warn-primary);',
      '--todo-focus:var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));',
      'width:100%;min-width:0;height:100%;min-height:0;display:flex;flex-direction:column;',
      'overflow:hidden;color:var(--todo-text);background:var(--dsw-alias-bg-base);',
      'font-size:14px;line-height:1.6;}',

      '.dsh-todo-scroll{flex:1;min-height:0;overflow:auto;scrollbar-gutter:stable;}',
      '.dsh-todo-content{max-width:760px;margin:0 auto;padding:0 clamp(20px,4vw,40px) 40px;}',

      '.dsh-todo-heading{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;',
      'gap:12px;padding-top:28px;margin-bottom:20px;}',
      '[data-platform="darwin"] .dsh-todo-heading{padding-top:calc(28px + var(--dsh-frame-top-clearance,0px));}',
      '.dsh-todo-heading h1{flex:0 auto;min-width:0;max-width:100%;margin:0;font-size:20px;font-weight:500;line-height:28px;}',
      '.dsh-todo-summary{color:var(--todo-faint);font-size:13px;line-height:20px;white-space:nowrap;}',

      '.dsh-todo-add{display:flex;flex-direction:column;gap:8px;margin-bottom:18px;}',
      '.dsh-todo-input{box-sizing:border-box;display:block;width:100%;min-height:38px;',
      'max-height:240px;padding:8px 12px;border:.5px solid var(--todo-border);border-radius:12px;',
      'background:transparent;color:var(--todo-text);font:inherit;line-height:22px;',
      'resize:none;overflow-y:auto;outline:none;transition:border-color .15s;}',
      '.dsh-todo-input::placeholder{color:var(--todo-faint);}',
      '.dsh-todo-input:focus{border-color:var(--todo-accent);}',
      '.dsh-todo-addRow{display:flex;flex-wrap:wrap;align-items:center;gap:8px;}',
      '.dsh-todo-addRow .dsh-todo-addButton{margin-left:auto;}',
      '.dsh-todo-addButton{flex:none;height:38px;padding:0 16px;border:0;border-radius:12px;',
      'background:var(--dsw-alias-button-primary-fill,var(--todo-accent));color:var(--todo-on-accent);',
      'font:inherit;font-size:14px;cursor:pointer;transition:opacity .15s;}',
      '.dsh-todo-addButton:hover{opacity:.9;}',
      '.dsh-todo-addButton:disabled{opacity:.45;cursor:default;}',

      '.dsh-todo-field{display:flex;align-items:center;gap:8px;font-size:12px;line-height:20px;',
      'color:var(--todo-faint);}',
      '.dsh-todo-fieldLabel{white-space:nowrap;}',
      '.dsh-todo-select{height:30px;padding:0 6px;border:.5px solid var(--todo-border);border-radius:8px;',
      'background:transparent;color:var(--todo-text);font:inherit;font-size:12px;',
      'cursor:pointer;outline:none;}',
      '.dsh-todo-select:focus{border-color:var(--todo-accent);}',
      '.dsh-todo-dateInput{height:28px;padding:0 6px;border:.5px solid var(--todo-border);border-radius:8px;',
      'background:transparent;color:var(--todo-text);font:inherit;font-size:12px;outline:none;}',
      '.dsh-todo-dateInput:focus{border-color:var(--todo-accent);}',
      '.dsh-todo-dateInput::-webkit-calendar-picker-indicator{opacity:.55;cursor:pointer;}',

      '.dsh-todo-toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;margin-bottom:8px;}',
      '.dsh-todo-filters,.dsh-todo-groupModes{display:flex;flex-wrap:wrap;align-items:center;gap:4px;}',
      '.dsh-todo-groupModes{margin-left:auto;}',
      '.dsh-todo-groupModes .dsh-todo-filter{font-size:12px;}',
      '.dsh-todo-groupLabel{color:var(--todo-faint);font-size:12px;margin-right:2px;}',
      '.dsh-todo-filter{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px;',
      'border:0;border-radius:14px;background:transparent;color:var(--todo-faint);',
      'font:inherit;font-size:13px;line-height:20px;white-space:nowrap;cursor:pointer;}',
      '.dsh-todo-filter:hover{background:var(--todo-hover);}',
      '.dsh-todo-filter[aria-pressed="true"]{background:var(--todo-hover);color:var(--todo-text);}',
      '.dsh-todo-filterCount{opacity:.7;font-variant-numeric:tabular-nums;}',
      '.dsh-todo-clear{height:28px;padding:0 10px;border:0;border-radius:14px;background:transparent;',
      'color:var(--todo-faint);font:inherit;font-size:13px;line-height:20px;cursor:pointer;}',
      '.dsh-todo-clear:hover:not(:disabled){background:var(--todo-hover);color:var(--todo-text);}',
      '.dsh-todo-clear:disabled{opacity:.45;cursor:default;}',
      '.dsh-todo-footer{display:flex;justify-content:flex-end;margin-top:10px;}',

      '.dsh-todo-groups{display:block;}',
      '.dsh-todo-group{margin-top:16px;}',
      '.dsh-todo-group:first-child{margin-top:0;}',
      '.dsh-todo-groupHead{display:flex;align-items:center;gap:8px;padding:0 6px 6px 4px;',
      'color:var(--todo-faint);font-size:12px;font-weight:500;line-height:18px;}',
      '.dsh-todo-groupHead[data-priority="p0"]{color:var(--todo-danger);}',
      '.dsh-todo-groupHead[data-priority="p1"]{color:var(--todo-warn);}',
      '.dsh-todo-groupHead[data-priority="p2"]{color:var(--todo-accent);}',
      '.dsh-todo-groupCount{opacity:.7;font-variant-numeric:tabular-nums;}',

      '.dsh-todo-list{display:flex;flex-direction:column;gap:2px;margin:0;padding:0;list-style:none;}',
      '.dsh-todo-item{display:flex;flex-direction:column;border-radius:10px;}',
      '.dsh-todo-item:hover{background:var(--todo-hover);}',
      '.dsh-todo-row{display:flex;align-items:flex-start;gap:10px;padding:8px 6px 8px 4px;}',
      '.dsh-todo-body{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;}',
      '.dsh-todo-check{flex:none;display:inline-flex;align-items:center;justify-content:center;',
      'width:20px;height:20px;margin-top:1px;padding:0;border:1.5px solid var(--todo-muted);',
      'border-radius:50%;background:transparent;color:var(--todo-on-accent);cursor:pointer;}',
      '.dsh-todo-check:hover{border-color:var(--todo-accent);}',
      '.dsh-todo-check[aria-checked="true"]{background:var(--todo-accent);border-color:var(--todo-accent);}',
      '.dsh-todo-text{min-width:0;padding:2px 0;line-height:22px;overflow-wrap:anywhere;',
      'white-space:pre-wrap;cursor:text;outline:none;}',
      '.dsh-todo-rowDone .dsh-todo-text{color:var(--todo-faint);text-decoration:line-through;}',
      '.dsh-todo-edit{box-sizing:border-box;display:block;width:100%;min-height:26px;',
      'max-height:240px;padding:2px 8px;border:.5px solid var(--todo-accent);border-radius:8px;',
      'background:transparent;color:var(--todo-text);font:inherit;line-height:22px;',
      'resize:none;overflow-y:auto;outline:none;}',
      '.dsh-todo-meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px;}',
      '.dsh-todo-chip{display:inline-flex;align-items:center;height:18px;padding:0 7px;border-radius:9px;',
      'font-size:11px;font-weight:500;line-height:18px;letter-spacing:.02em;white-space:nowrap;}',
      '.dsh-todo-chipP0{background:color-mix(in srgb,var(--todo-danger) 14%,transparent);color:var(--todo-danger);}',
      '.dsh-todo-chipP1{background:color-mix(in srgb,var(--todo-warn) 16%,transparent);color:var(--todo-warn);}',
      '.dsh-todo-chipP2{background:color-mix(in srgb,var(--todo-accent) 14%,transparent);color:var(--todo-accent);}',
      '.dsh-todo-chipDue{background:var(--todo-hover);color:var(--todo-faint);}',
      '.dsh-todo-chipOverdue{background:color-mix(in srgb,var(--todo-danger) 14%,transparent);color:var(--todo-danger);}',
      '.dsh-todo-chipToday{background:color-mix(in srgb,var(--todo-warn) 16%,transparent);color:var(--todo-warn);}',
      '.dsh-todo-more{flex:none;display:inline-flex;align-items:center;justify-content:center;',
      'width:26px;height:26px;padding:0;border:0;border-radius:8px;background:transparent;',
      'color:var(--todo-faint);cursor:pointer;opacity:.55;}',
      '.dsh-todo-item:hover .dsh-todo-more,.dsh-todo-more:focus-visible{opacity:1;}',
      '.dsh-todo-more:hover{background:var(--todo-hover);color:var(--todo-text);}',
      '.dsh-todo-more[aria-expanded="true"]{opacity:1;color:var(--todo-text);}',
      '.dsh-todo-remove{flex:none;display:inline-flex;align-items:center;justify-content:center;',
      'width:26px;height:26px;padding:0;border:0;border-radius:8px;background:transparent;',
      'color:var(--todo-faint);cursor:pointer;opacity:0;transition:opacity .12s;}',
      '.dsh-todo-item:hover .dsh-todo-remove,.dsh-todo-remove:focus-visible{opacity:1;}',
      '.dsh-todo-remove:hover{color:var(--todo-danger);background:var(--todo-hover);}',
      '.dsh-todo-rowDone .dsh-todo-remove{opacity:.55;}',

      '.dsh-todo-details{display:flex;flex-wrap:wrap;align-items:center;gap:10px 20px;',
      'padding:0 8px 10px 34px;}',
      '.dsh-todo-prios{display:flex;align-items:center;gap:4px;}',
      '.dsh-todo-prio{height:24px;padding:0 9px;border:.5px solid var(--todo-border);border-radius:12px;',
      'background:transparent;color:var(--todo-faint);font:inherit;font-size:12px;cursor:pointer;}',
      '.dsh-todo-prio:hover{background:var(--todo-hover);color:var(--todo-text);}',
      '.dsh-todo-prio[aria-pressed="true"]{border-color:var(--todo-accent);color:var(--todo-accent);}',
      '.dsh-todo-prio[data-priority="p0"][aria-pressed="true"]{border-color:var(--todo-danger);color:var(--todo-danger);}',
      '.dsh-todo-prio[data-priority="p1"][aria-pressed="true"]{border-color:var(--todo-warn);color:var(--todo-warn);}',
      '.dsh-todo-dateClear{height:24px;padding:0 8px;border:0;border-radius:12px;background:transparent;',
      'color:var(--todo-faint);font:inherit;font-size:12px;cursor:pointer;}',
      '.dsh-todo-dateClear:hover{background:var(--todo-hover);color:var(--todo-danger);}',

      '.dsh-todo-empty{display:flex;flex-direction:column;align-items:center;gap:4px;',
      'padding:48px 20px;text-align:center;color:var(--todo-faint);}',
      '.dsh-todo-emptyTitle{margin:0;color:var(--todo-muted);font-size:14px;}',
      '.dsh-todo-emptyHint{margin:0;font-size:13px;}',
      '.dsh-todo-emptyAction{height:30px;margin-top:10px;padding:0 14px;',
      'border:.5px solid var(--todo-border);border-radius:15px;background:transparent;',
      'color:var(--todo-muted);font:inherit;font-size:13px;cursor:pointer;}',
      '.dsh-todo-emptyAction:hover{background:var(--todo-hover);color:var(--todo-text);}',
      '.dsh-todo-page :focus-visible{outline:2px solid var(--todo-focus);outline-offset:2px;}',
      '.dsh-todo-text:focus-visible{border-radius:4px;}',
      '.dsh-todo-input:focus-visible,.dsh-todo-edit:focus-visible,.dsh-todo-select:focus-visible,',
      '.dsh-todo-dateInput:focus-visible{outline:none;}',
    ].join('')

    /** Monotonic-enough id: two calls in one millisecond stay distinct. */
    const nextId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

    /** `YYYY-MM-DD` for a local calendar day. */
    const pad2 = (value) => String(value).padStart(2, '0')
    const isoOf = (date) =>
      `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
    const todayIso = () => isoOf(new Date())
    /** Shift an ISO day string by whole days, staying on the local calendar. */
    const shiftIso = (iso, days) => {
      const [year, month, day] = iso.split('-').map(Number)
      const date = new Date(year, month - 1, day)
      date.setDate(date.getDate() + days)
      return isoOf(date)
    }

    const isDueString = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    const isPriorityString = (value) => value === null || PRIORITY_IDS.indexOf(value) !== -1

    /** Whether a stored record looks like a task this version can render. */
    const isStoredItem = (value) =>
      value !== null &&
      typeof value === 'object' &&
      typeof value.id === 'string' &&
      value.id !== '' &&
      typeof value.text === 'string'

    /** Coerce one stored record into the current task shape. */
    const normalize = (item) => {
      const now = Date.now()
      return {
        id: item.id,
        text: item.text.slice(0, TEXT_LIMIT),
        done: item.done === true,
        priority: isPriorityString(item.priority) ? item.priority : null,
        due: isDueString(item.due) ? item.due : null,
        createdAt: Number.isFinite(item.createdAt) ? item.createdAt : now,
        updatedAt: Number.isFinite(item.updatedAt) ? item.updatedAt : now,
      }
    }

    /** Parse one stored payload into tasks, dropping malformed records. */
    function parseList(raw) {
      try {
        const parsed = JSON.parse(raw)
        const list = Array.isArray(parsed)
          ? parsed
          : parsed !== null && typeof parsed === 'object' && Array.isArray(parsed.items)
            ? parsed.items
            : []
        return list.filter(isStoredItem).map(normalize)
      } catch (error) {
        console.warn('[dsh-todo] could not parse stored tasks; starting empty', error)
        return []
      }
    }

    /** Read tasks, carrying a v1 payload forward on first run. */
    function readTasks() {
      try {
        const current = window.localStorage.getItem(STORAGE_KEY)
        if (current !== null) return parseList(current)
        const legacy = window.localStorage.getItem(LEGACY_STORAGE_KEY)
        if (legacy === null) return []
        const migrated = parseList(legacy)
        writeTasks(migrated)
        return migrated
      } catch (error) {
        console.warn('[dsh-todo] could not read stored tasks; starting empty', error)
        return []
      }
    }

    /** Persist tasks; a denied write degrades to an in-memory list. */
    function writeTasks(tasks) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 2, items: tasks }))
      } catch (error) {
        console.warn('[dsh-todo] could not save tasks', error)
      }
    }

    /** Short, locale-aware label for a due day (`Nov 30` / `11月30日`). */
    const dateFormatters = new Map()
    function formatDue(iso, localeId) {
      const [year, month, day] = iso.split('-').map(Number)
      const withYear = year !== new Date().getFullYear()
      const key = `${localeId}|${withYear}`
      let formatter = dateFormatters.get(key)
      if (formatter === undefined) {
        try {
          formatter = new Intl.DateTimeFormat(
            localeId || undefined,
            withYear
              ? { year: 'numeric', month: 'short', day: 'numeric' }
              : { month: 'short', day: 'numeric' }
          )
        } catch {
          formatter = null
        }
        dateFormatters.set(key, formatter)
      }
      if (formatter === null) return iso
      try {
        return formatter.format(new Date(year, month - 1, day))
      } catch {
        return iso
      }
    }

    /** `overdue` / `today` / `tomorrow` / `future` for one due day. */
    function dueState(due, today) {
      if (due < today) return 'overdue'
      if (due === today) return 'today'
      if (due === shiftIso(today, 1)) return 'tomorrow'
      return 'future'
    }

    /**
     * Keep a textarea exactly as tall as its content, up to the CSS max-height
     * (which then takes over and scrolls). Re-measured on value and width
     * changes so wrapped lines never clip.
     */
    function useAutoGrow(ref, value) {
      React.useLayoutEffect(() => {
        const node = ref.current
        if (node === null) return undefined
        const fit = () => {
          node.style.height = 'auto'
          // `scrollHeight` excludes the border, which `box-sizing:border-box`
          // counts, so add it back to avoid a 1px scrollbar.
          node.style.height = Math.ceil(node.scrollHeight + 1) + 'px'
        }
        fit()
        window.addEventListener('resize', fit)
        return () => window.removeEventListener('resize', fit)
      }, [ref, value])
    }

    /** True while an IME candidate window owns the Enter key (e.g. Chinese input). */
    const isComposingEvent = (event) =>
      (event.nativeEvent !== undefined && event.nativeEvent.isComposing === true) ||
      event.keyCode === 229

    /** The sidebar rail glyph; the owner supplies the active state and size. */
    function TodoIcon(props) {
      const size = typeof props.size === 'number' ? props.size : 20
      const active = props.active === true
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          'aria-hidden': true,
          focusable: 'false',
          style: { display: 'block' },
        },
        h('rect', {
          x: 3.4,
          y: 3.4,
          width: 17.2,
          height: 17.2,
          rx: 5,
          stroke: 'currentColor',
          strokeWidth: active ? 1.9 : 1.6,
          opacity: active ? 1 : 0.9,
        }),
        h('path', {
          d: 'M7.7 12.4l2.7 2.7 5.9-6.1',
          stroke: 'currentColor',
          strokeWidth: 1.9,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        })
      )
    }

    /** Small inline glyphs keep the bundle free of the Client primitives. */
    function CheckGlyph() {
      return h(
        'svg',
        {
          width: 12,
          height: 12,
          viewBox: '0 0 12 12',
          fill: 'none',
          'aria-hidden': true,
          focusable: 'false',
        },
        h('path', {
          d: 'M2.2 6.2l2.6 2.6 5-5.2',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        })
      )
    }

    function RemoveGlyph() {
      return h(
        'svg',
        {
          width: 13,
          height: 13,
          viewBox: '0 0 12 12',
          fill: 'none',
          'aria-hidden': true,
          focusable: 'false',
        },
        h('path', {
          d: 'M3 3l6 6M9 3l-6 6',
          stroke: 'currentColor',
          strokeWidth: 1.6,
          strokeLinecap: 'round',
        })
      )
    }

    function MoreGlyph() {
      return h(
        'svg',
        {
          width: 14,
          height: 14,
          viewBox: '0 0 16 16',
          fill: 'currentColor',
          'aria-hidden': true,
          focusable: 'false',
        },
        h('circle', { cx: 3.4, cy: 8, r: 1.3 }),
        h('circle', { cx: 8, cy: 8, r: 1.3 }),
        h('circle', { cx: 12.6, cy: 8, r: 1.3 })
      )
    }

    /** The Todo page: the whole `main` seat for the `todo` panel id. */
    function TodoPage(props) {
      const translate = typeof props.t === 'function' ? props.t : (key) => key
      const t = (key, params) => translate(key, params)
      const getLocale = typeof props.getLocale === 'function' ? props.getLocale : () => undefined

      const [tasks, setTasks] = React.useState(readTasks)
      const [draft, setDraft] = React.useState('')
      const [draftPriority, setDraftPriority] = React.useState(null)
      const [draftDue, setDraftDue] = React.useState(null)
      const [filter, setFilter] = React.useState('active')
      const [grouping, setGrouping] = React.useState('none')
      const [editingId, setEditingId] = React.useState(null)
      const [editingText, setEditingText] = React.useState('')
      const [detailsId, setDetailsId] = React.useState(null)
      const draftRef = React.useRef(null)
      const editRef = React.useRef(null)
      /** Set while an Escape-cancel is tearing the editor down, so the blur that
       * follows does not commit the abandoned text. */
      const skipBlurRef = React.useRef(false)

      // Both fields are multi-line: grow them to the text so nothing is hidden.
      useAutoGrow(draftRef, draft)
      useAutoGrow(editRef, editingText)

      React.useEffect(() => {
        writeTasks(tasks)
      }, [tasks])

      React.useEffect(() => {
        if (editingId === null) return
        const node = editRef.current
        if (node === null) return
        node.focus()
        // Single-line tasks open with all text selected for a quick rewrite;
        // multi-line ones keep the caret at the end so the lines stay readable.
        if (node.value.includes('\n')) node.setSelectionRange(node.value.length, node.value.length)
        else node.select()
      }, [editingId])

      const today = todayIso()
      const activeTasks = tasks.filter((task) => !task.done)
      const doneTasks = tasks.filter((task) => task.done)
      const remaining = activeTasks.length
      const completed = doneTasks.length

      const patchTask = (id, patch) => {
        setTasks((current) =>
          current.map((task) =>
            task.id === id ? { ...task, ...patch, updatedAt: Date.now() } : task
          )
        )
      }

      const addTask = () => {
        const text = draft.trim()
        if (text === '') {
          if (draftRef.current !== null) draftRef.current.focus()
          return
        }
        const now = Date.now()
        const task = {
          id: nextId(),
          text: text.slice(0, TEXT_LIMIT),
          done: false,
          priority: draftPriority,
          due: draftDue,
          createdAt: now,
          updatedAt: now,
        }
        setTasks((current) => current.concat(task))
        setDraft('')
        setDraftPriority(null)
        setDraftDue(null)
        if (draftRef.current !== null) draftRef.current.focus()
      }

      const toggleTask = (id) => {
        const task = tasks.find((item) => item.id === id)
        if (task === undefined) return
        patchTask(id, { done: !task.done })
      }

      const removeTask = (id) => {
        setTasks((current) => current.filter((task) => task.id !== id))
        setEditingId((current) => (current === id ? null : current))
        setDetailsId((current) => (current === id ? null : current))
      }

      const clearCompleted = () => {
        setTasks((current) => current.filter((task) => !task.done))
      }

      const startEdit = (task) => {
        skipBlurRef.current = false
        setEditingId(task.id)
        setEditingText(task.text)
      }

      const cancelEdit = () => {
        skipBlurRef.current = true
        setEditingId(null)
        setEditingText('')
      }

      const commitEdit = () => {
        if (skipBlurRef.current) {
          skipBlurRef.current = false
          return
        }
        const id = editingId
        if (id === null) return
        // Consume the editing session: a blur raised while this editor unmounts
        // must not commit the already-reset text (which would delete the task).
        skipBlurRef.current = true
        const text = editingText.trim()
        setEditingId(null)
        setEditingText('')
        if (text === '') {
          setTasks((current) => current.filter((task) => task.id !== id))
          return
        }
        setTasks((current) =>
          current.map((task) =>
            task.id === id ? { ...task, text: text.slice(0, TEXT_LIMIT), updatedAt: Date.now() } : task
          )
        )
      }

      // Done tasks live in their own tab: checking a task takes it off the
      // active list, and only the Completed view brings it back.
      const visible = filter === 'completed' ? doneTasks : activeTasks

      const emptyCopy =
        filter === 'completed'
          ? { title: t('emptyCompletedTitle'), hint: t('emptyCompletedHint') }
          : tasks.length === 0
            ? { title: t('emptyNoTasksTitle'), hint: t('emptyNoTasksHint') }
            : { title: t('emptyActiveTitle'), hint: t('emptyActiveHint') }

      const filters = [
        { id: 'active', label: t('filterActive'), count: remaining },
        { id: 'completed', label: t('filterCompleted'), count: completed },
      ]

      const groupModes = [
        { id: 'none', label: t('groupNone') },
        { id: 'priority', label: t('groupPriority') },
      ]

      /** Sections of the current list; a flat list is one anonymous section. */
      const groups =
        grouping === 'priority'
          ? PRIORITY_IDS.map((id) => ({
              id,
              label: id.toUpperCase(),
              priority: id,
              tasks: visible.filter((task) => task.priority === id),
            }))
              .concat([
                {
                  id: 'none',
                  label: t('groupUnassigned'),
                  priority: null,
                  tasks: visible.filter((task) => task.priority === null),
                },
              ])
              .filter((group) => group.tasks.length > 0)
          : visible.length === 0
            ? []
            : [{ id: 'all', label: null, priority: null, tasks: visible }]

      const priorityOptions = [{ id: null, label: t('priorityNone') }].concat(
        PRIORITY_IDS.map((id) => ({ id, label: id.toUpperCase() }))
      )

      const renderRow = (task) => {
        const editing = editingId === task.id
        const open = detailsId === task.id
        const state = task.due === null ? null : dueState(task.due, today)
        const dueTone = task.done ? null : state
        const dueText =
          task.due === null
            ? null
            : dueTone === 'overdue'
              ? `${t('overdue')} · ${formatDue(task.due, getLocale())}`
              : dueTone === 'today'
                ? t('dueToday')
                : dueTone === 'tomorrow'
                  ? t('dueTomorrow')
                  : formatDue(task.due, getLocale())

        return h(
          'li',
          { key: task.id, className: 'dsh-todo-item' },
          h(
            'div',
            { className: task.done ? 'dsh-todo-row dsh-todo-rowDone' : 'dsh-todo-row' },
            h(
              'button',
              {
                type: 'button',
                role: 'checkbox',
                className: 'dsh-todo-check',
                'aria-checked': task.done,
                'aria-label': t(task.done ? 'markActive' : 'markDone'),
                title: t(task.done ? 'markActive' : 'markDone'),
                onClick: () => toggleTask(task.id),
              },
              task.done ? h(CheckGlyph) : null
            ),
            h(
              'div',
              { className: 'dsh-todo-body' },
              editing
                ? h('textarea', {
                    ref: editRef,
                    className: 'dsh-todo-edit',
                    value: editingText,
                    rows: 1,
                    maxLength: TEXT_LIMIT,
                    'aria-label': t('editAria'),
                    title: t('editSaveHint'),
                    onChange: (event) => setEditingText(event.target.value),
                    onBlur: commitEdit,
                    onKeyDown: (event) => {
                      if (event.key === 'Escape') {
                        event.preventDefault()
                        cancelEdit()
                        return
                      }
                      if (event.key !== 'Enter' || event.shiftKey || isComposingEvent(event)) return
                      event.preventDefault()
                      commitEdit()
                    },
                  })
                : h(
                    'span',
                    {
                      className: 'dsh-todo-text',
                      tabIndex: 0,
                      title: t('editHint'),
                      onDoubleClick: () => startEdit(task),
                      onKeyDown: (event) => {
                        if (event.key === 'Enter' || event.key === 'F2') {
                          event.preventDefault()
                          startEdit(task)
                        }
                      },
                    },
                    task.text
                  ),
              task.priority === null && task.due === null
                ? null
                : h(
                    'div',
                    { className: 'dsh-todo-meta' },
                    task.priority === null
                      ? null
                      : h(
                          'span',
                          {
                            className: 'dsh-todo-chip dsh-todo-chip' + task.priority.toUpperCase(),
                            title: t('priority') + ': ' + task.priority.toUpperCase(),
                          },
                          task.priority.toUpperCase()
                        ),
                    task.due === null
                      ? null
                      : h(
                          'span',
                          {
                            className:
                              'dsh-todo-chip dsh-todo-chipDue' +
                              (dueTone === null
                                ? ''
                                : dueTone === 'overdue'
                                  ? ' dsh-todo-chipOverdue'
                                  : dueTone === 'today' || dueTone === 'tomorrow'
                                    ? ' dsh-todo-chipToday'
                                    : ''),
                            title: t('due') + ': ' + task.due,
                          },
                          dueText
                        )
                  )
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'dsh-todo-more',
                'aria-expanded': open,
                'aria-controls': 'dsh-todo-details-' + task.id,
                'aria-label': t(open ? 'detailsClose' : 'details'),
                title: t(open ? 'detailsClose' : 'details'),
                onClick: () => setDetailsId(open ? null : task.id),
              },
              h(MoreGlyph)
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'dsh-todo-remove',
                'aria-label': t('delete'),
                title: t('delete'),
                onClick: () => removeTask(task.id),
              },
              h(RemoveGlyph)
            )
          ),
          open
            ? h(
                'div',
                { className: 'dsh-todo-details', id: 'dsh-todo-details-' + task.id },
                h(
                  'div',
                  { className: 'dsh-todo-field' },
                  h('span', { className: 'dsh-todo-fieldLabel' }, t('priority')),
                  h(
                    'div',
                    { className: 'dsh-todo-prios', role: 'group', 'aria-label': t('priority') },
                    priorityOptions.map((option) =>
                      h(
                        'button',
                        {
                          key: option.id === null ? 'none' : option.id,
                          type: 'button',
                          className: 'dsh-todo-prio',
                          'data-priority': option.id === null ? 'none' : option.id,
                          'aria-pressed': task.priority === option.id,
                          onClick: () => patchTask(task.id, { priority: option.id }),
                        },
                        option.label
                      )
                    )
                  )
                ),
                h(
                  'div',
                  { className: 'dsh-todo-field' },
                  h('span', { className: 'dsh-todo-fieldLabel' }, t('due')),
                  h('input', {
                    type: 'date',
                    className: 'dsh-todo-dateInput',
                    value: task.due === null ? '' : task.due,
                    'aria-label': t('due'),
                    onChange: (event) => {
                      const value = event.target.value
                      patchTask(task.id, { due: isDueString(value) ? value : null })
                    },
                  }),
                  task.due === null
                    ? null
                    : h(
                        'button',
                        {
                          type: 'button',
                          className: 'dsh-todo-dateClear',
                          onClick: () => patchTask(task.id, { due: null }),
                        },
                        t('dueClear')
                      )
                )
              )
            : null
        )
      }

      return h(
        'section',
        { className: 'dsh-todo-page', 'aria-label': t('title') },
        h('style', null, CSS),
        h(
          'div',
          { className: 'dsh-todo-scroll' },
          h(
            'div',
            { className: 'dsh-todo-content' },
            h(
              'div',
              { className: 'dsh-todo-heading' },
              h('h1', null, t('title')),
              h(
                'span',
                { className: 'dsh-todo-summary', 'aria-live': 'polite' },
                remaining === 0 && tasks.length > 0
                  ? t('allDone')
                  : t('remaining', { count: remaining })
              )
            ),
            h(
              'form',
              {
                className: 'dsh-todo-add',
                onSubmit: (event) => {
                  event.preventDefault()
                  addTask()
                },
              },
              h('textarea', {
                ref: draftRef,
                className: 'dsh-todo-input',
                value: draft,
                rows: 1,
                maxLength: TEXT_LIMIT,
                placeholder: t('addPlaceholder'),
                'aria-label': t('addPlaceholder'),
                onChange: (event) => setDraft(event.target.value),
                onKeyDown: (event) => {
                  if (event.key !== 'Enter' || event.shiftKey || isComposingEvent(event)) return
                  event.preventDefault()
                  addTask()
                },
              }),
              h(
                'div',
                { className: 'dsh-todo-addRow' },
                h(
                  'label',
                  { className: 'dsh-todo-field' },
                  h('span', { className: 'dsh-todo-fieldLabel' }, t('priority')),
                  h(
                    'select',
                    {
                      className: 'dsh-todo-select',
                      value: draftPriority === null ? '' : draftPriority,
                      onChange: (event) => {
                        const value = event.target.value
                        setDraftPriority(PRIORITY_IDS.indexOf(value) === -1 ? null : value)
                      },
                    },
                    priorityOptions.map((option) =>
                      h('option', { key: option.id === null ? 'none' : option.id, value: option.id === null ? '' : option.id }, option.label)
                    )
                  )
                ),
                h(
                  'label',
                  { className: 'dsh-todo-field' },
                  h('span', { className: 'dsh-todo-fieldLabel' }, t('due')),
                  h('input', {
                    type: 'date',
                    className: 'dsh-todo-dateInput',
                    value: draftDue === null ? '' : draftDue,
                    onChange: (event) => {
                      const value = event.target.value
                      setDraftDue(isDueString(value) ? value : null)
                    },
                  })
                ),
                h(
                  'button',
                  {
                    type: 'submit',
                    className: 'dsh-todo-addButton',
                    disabled: draft.trim() === '',
                  },
                  t('add')
                )
              )
            ),
            h(
              'div',
              { className: 'dsh-todo-toolbar' },
              h(
                'div',
                { className: 'dsh-todo-filters', role: 'group', 'aria-label': t('title') },
                filters.map((entry) =>
                  h(
                    'button',
                    {
                      key: entry.id,
                      type: 'button',
                      className: 'dsh-todo-filter',
                      'aria-pressed': filter === entry.id,
                      onClick: () => setFilter(entry.id),
                    },
                    h('span', null, entry.label),
                    h('span', { className: 'dsh-todo-filterCount' }, String(entry.count))
                  )
                )
              ),
              h(
                'div',
                { className: 'dsh-todo-groupModes', role: 'group', 'aria-label': t('group') },
                h('span', { className: 'dsh-todo-groupLabel' }, t('group')),
                groupModes.map((mode) =>
                  h(
                    'button',
                    {
                      key: mode.id,
                      type: 'button',
                      className: 'dsh-todo-filter',
                      'aria-pressed': grouping === mode.id,
                      onClick: () => setGrouping(mode.id),
                    },
                    mode.label
                  )
                )
              )
            ),
            visible.length === 0
              ? h(
                  'div',
                  { className: 'dsh-todo-empty' },
                  h('p', { className: 'dsh-todo-emptyTitle' }, emptyCopy.title),
                  h('p', { className: 'dsh-todo-emptyHint' }, emptyCopy.hint),
                  filter === 'active' && completed > 0
                    ? h(
                        'button',
                        {
                          type: 'button',
                          className: 'dsh-todo-emptyAction',
                          onClick: () => setFilter('completed'),
                        },
                        t('viewCompleted', { count: completed })
                      )
                    : null
                )
              : h(
                  'div',
                  { className: 'dsh-todo-groups' },
                  groups.map((group) =>
                    h(
                      'div',
                      { key: group.id, className: 'dsh-todo-group' },
                      group.label === null
                        ? null
                        : h(
                            'div',
                            {
                              className: 'dsh-todo-groupHead',
                              'data-priority': group.priority === null ? undefined : group.priority,
                            },
                            h('span', null, group.label),
                            h('span', { className: 'dsh-todo-groupCount' }, String(group.tasks.length))
                          ),
                      h('ul', { className: 'dsh-todo-list' }, group.tasks.map(renderRow))
                    )
                  )
                ),
            filter === 'completed' && completed > 0
              ? h(
                  'div',
                  { className: 'dsh-todo-footer' },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'dsh-todo-clear',
                      onClick: clearCompleted,
                    },
                    t('clearCompleted')
                  )
                )
              : null
          )
        )
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, STRINGS), 'dsh-todo: dictionaries')
        const t = ctx.locale.bind(NS)

        ctx.slots.inject('main', () =>
          ctx.slots.register(
            {
              name: 'main',
              key: PANEL_ID,
              order: 20,
              locale: NS,
              inject: () => ({
                getLocale: () => ctx.locale.getSnapshot().active,
              }),
            },
            TodoPage
          )
        )

        ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register(
            {
              name: 'sidebar.panellist',
              id: PANEL_ID,
              order: 20,
              label: () => t('panel'),
              locale: NS,
            },
            TodoIcon
          )
        )
      },
    }
  },
})
