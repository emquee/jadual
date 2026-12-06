/* Tasks: everything that is due, grouped by when. */
import * as store from '../store.js';
import {
  esc, fromISO, toISO, addDays, diffDays, startOfWeek, relDue, fmtDate,
  colorOf, plural, TASK_TYPES,
} from '../utils.js';
import { openForm, toast, icon } from '../ui.js';

let filter = 'upcoming';
let courseFilter = 'all';

const byDue = (a, b) => a.due.localeCompare(b.due) || a.title.localeCompare(b.title);

/* ---------- Shared with other views ---------- */

export function openTaskForm(task = null, preset = {}) {
  const s = store.get();
  const values = task || {
    due: toISO(addDays(new Date(), 7)),
    type: 'Assignment',
    courseId: courseFilter !== 'all' ? courseFilter : '',
    ...preset,
  };

  openForm({
    title: task ? 'Edit task' : 'New task',
    values,
    submitLabel: task ? 'Save changes' : 'Add task',
    fields: [
      { name: 'title', label: 'What needs doing?', required: true, placeholder: 'e.g. Lab report 4' },
      {
        name: 'courseId', label: 'Course', type: 'select', half: true,
        options: [{ value: '', label: 'No course' }, ...s.courses.map((c) => ({ value: c.id, label: `${c.code} · ${c.name}` }))],
      },
      { name: 'type', label: 'Type', type: 'select', half: true, options: TASK_TYPES.map((t) => ({ value: t, label: t })) },
      { name: 'due', label: 'Due date', type: 'date', required: true, half: true },
      { name: 'weight', label: 'Weight (%)', type: 'number', min: 0, max: 100, step: 1, half: true, placeholder: 'Optional' },
      { name: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Submission link, group members, anything useful' },
    ],
    onSubmit: (data) => {
      if (data.weight != null && (data.weight < 0 || data.weight > 100)) return 'Weight should be between 0 and 100.';
      store.upsert('tasks', { done: false, doneAt: null, ...(task || {}), ...data });
      toast(task ? 'Task updated' : 'Task added');
    },
    onDelete: task ? () => deleteTask(task) : null,
  });
}

function deleteTask(task) {
  const snap = store.snapshot();
  store.remove('tasks', task.id);
  toast('Task deleted', { action: 'Undo', onAction: () => store.replace(snap) });
}

function toggleTask(task) {
  const snap = store.snapshot();
  const done = !task.done;
  store.upsert('tasks', { ...task, done, doneAt: done ? new Date().toISOString() : null });
  if (done) toast(`Done: ${task.title}`, { action: 'Undo', onAction: () => store.replace(snap) });
}

export function taskRow(t, s) {
  const c = s.courses.find((x) => x.id === t.courseId);
  const n = diffDays(new Date(), fromISO(t.due));
  const late = !t.done && n < 0;
  const full = fmtDate(t.due, { weekday: 'long', day: 'numeric', month: 'long' });

  return `<li class="task ${t.done ? 'is-done' : ''} ${late ? 'is-late' : ''}" data-id="${t.id}">
    <button type="button" class="check" data-action="toggle" aria-pressed="${t.done}"
      aria-label="${t.done ? 'Mark as not done' : 'Mark as done'}">${icon('check')}</button>
    <button type="button" class="task-main" data-action="edit">
      <span class="task-title">${esc(t.title)}</span>
      <span class="task-meta">
        ${c ? `<span class="chip" style="--c:${colorOf(c.color)}">${esc(c.code)}</span>` : ''}
        <span>${esc(t.type)}</span>
        ${t.weight ? `<span>${t.weight}%</span>` : ''}
        ${t.notes ? '<span>has notes</span>' : ''}
      </span>
    </button>
    <span class="task-due" title="${full}">${late ? `${plural(-n, 'day')} late` : relDue(t.due)}</span>
  </li>`;
}

export function bindTasks(el) {
  el.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action="toggle"], [data-action="edit"]');
    if (!btn) return;
    const id = btn.closest('[data-id]')?.dataset.id;
    const task = store.get().tasks.find((t) => t.id === id);
    if (!task) return;
    if (btn.dataset.action === 'toggle') toggleTask(task);
    else openTaskForm(task);
  });
}

/* ---------- Grouping ---------- */

function groupByWhen(list) {
  const now = new Date();
  const weekEnd = addDays(startOfWeek(now), 7);
  const nextWeekEnd = addDays(weekEnd, 7);
  const groups = [
    ['Overdue', []], ['Today', []], ['Tomorrow', []],
    ['Later this week', []], ['Next week', []], ['Further ahead', []],
  ];
  for (const t of list) {
    const d = fromISO(t.due);
    const n = diffDays(now, d);
    const i = n < 0 ? 0 : n === 0 ? 1 : n === 1 ? 2 : d < weekEnd ? 3 : d < nextWeekEnd ? 4 : 5;
    groups[i][1].push(t);
  }
  return groups.filter(([, items]) => items.length).map(([label, items]) => [label, items.sort(byDue)]);
}

/* ---------- View ---------- */

export default {
  render(root) {
    const s = store.get();
    const now = new Date();
    if (courseFilter !== 'all' && !s.courses.some((c) => c.id === courseFilter)) courseFilter = 'all';

    const scoped = s.tasks.filter((t) => courseFilter === 'all' || t.courseId === courseFilter);
    const open = scoped.filter((t) => !t.done);
    const late = open.filter((t) => diffDays(now, fromISO(t.due)) < 0);
    const done = scoped.filter((t) => t.done)
      .sort((a, b) => (b.doneAt || b.due).localeCompare(a.doneAt || a.due));

    const tabs = [
      ['upcoming', 'Upcoming', open.length - late.length],
      ['overdue', 'Overdue', late.length],
      ['done', 'Done', done.length],
      ['all', 'All', scoped.length],
    ];

    let groups;
    if (filter === 'upcoming') groups = groupByWhen(open.filter((t) => !late.includes(t)));
    else if (filter === 'overdue') groups = late.length ? [['Overdue', late.sort(byDue)]] : [];
    else if (filter === 'done') groups = done.length ? [['Completed', done]] : [];
    else groups = [...groupByWhen(open), ...(done.length ? [['Completed', done]] : [])];

    const empty = {
      upcoming: ['Nothing coming up', 'Add a task when something new is set, or enjoy the breathing room.'],
      overdue: ['You are all caught up', 'Nothing is past its due date.'],
      done: ['Nothing ticked off yet', 'Completed tasks will collect here.'],
      all: ['No tasks yet', 'Press N anywhere to add your first one.'],
    }[filter];

    const el = document.createElement('div');
    el.className = 'page page-tasks';
    el.innerHTML = `
      <header class="page-head">
        <div>
          <p class="eyebrow">Tasks</p>
          <h1>What's due</h1>
          <p class="lede">${open.length ? `${plural(open.length, 'open task')}${late.length ? `, <span class="pen">${late.length} overdue</span>` : ''}.` : 'Your list is clear.'}</p>
        </div>
        <button type="button" class="btn btn-primary" data-new>${icon('plus')} New task</button>
      </header>

      <div class="toolbar">
        <div class="tabs" role="tablist" aria-label="Filter tasks">
          ${tabs.map(([key, label, count]) => `<button type="button" class="tab" role="tab" data-filter="${key}"
            aria-selected="${filter === key}">${label}<span class="count">${count}</span></button>`).join('')}
        </div>
        ${s.courses.length ? `<label class="select-inline">Course
          <select data-course>
            <option value="all">All courses</option>
            ${s.courses.map((c) => `<option value="${c.id}" ${courseFilter === c.id ? 'selected' : ''}>${esc(c.code)}</option>`).join('')}
          </select>
        </label>` : ''}
      </div>

      ${groups.length ? groups.map(([label, items]) => `
        <section class="group">
          <h2 class="group-title ${label === 'Overdue' ? 'pen' : ''}">${label}<span>${items.length}</span></h2>
          <ul class="task-list">${items.map((t) => taskRow(t, s)).join('')}</ul>
        </section>`).join('')
      : `<div class="empty"><h3>${empty[0]}</h3><p>${empty[1]}</p></div>`}
    `;
    root.append(el);

    const rerender = () => { root.replaceChildren(); this.render(root); };
    bindTasks(el);
    el.querySelector('[data-new]').addEventListener('click', () => openTaskForm());
    el.querySelectorAll('[data-filter]').forEach((b) =>
      b.addEventListener('click', () => { filter = b.dataset.filter; rerender(); }));
    el.querySelector('[data-course]')?.addEventListener('change', (e) => { courseFilter = e.target.value; rerender(); });
  },
};
