/* Entry point: routing, theme, keyboard shortcuts. */
import * as store from './store.js';
import { termWeek } from './utils.js';
import { openTaskForm } from './views/tasks.js';

import today from './views/today.js';
import timetable from './views/timetable.js';
import tasks from './views/tasks.js';
import courses from './views/courses.js';
import grades from './views/grades.js';
import settings from './views/settings.js';

const views = { today, timetable, tasks, courses, grades, settings };
const titles = {
  today: 'Today', timetable: 'Timetable', tasks: 'Tasks',
  courses: 'Courses', grades: 'Grades', settings: 'Settings',
};
const order = Object.keys(views);

const root = document.getElementById('view');
const termLabel = document.getElementById('term-label');

function currentRoute() {
  const name = location.hash.replace(/^#\/?/, '').split(/[?/]/)[0];
  return views[name] ? name : 'today';
}

function render() {
  const name = currentRoute();
  root.replaceChildren();
  views[name].render(root);

  document.querySelectorAll('.nav a').forEach((a) => {
    if (a.dataset.route === name) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  document.title = `${titles[name]} · Jadual`;

  const s = store.get().settings;
  const week = termWeek(s);
  termLabel.textContent = [s.term, week?.short].filter(Boolean).join(' · ');
}

/* ---------- Theme ---------- */

const darkQuery = matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const pref = store.get().settings.theme || 'auto';
  const theme = pref === 'auto' ? (darkQuery.matches ? 'dark' : 'light') : pref;
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')
    .setAttribute('content', theme === 'dark' ? '#191816' : '#f4f1e9');
}
darkQuery.addEventListener('change', applyTheme);

/* ---------- Wiring ---------- */

window.addEventListener('hashchange', () => {
  render();
  window.scrollTo(0, 0);
  root.focus({ preventScroll: true });
});

store.subscribe(() => {
  applyTheme();
  render();
});

document.getElementById('quick-add').addEventListener('click', () => openTaskForm());

document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.target.closest('input, textarea, select, [contenteditable]')) return;
  if (document.querySelector('dialog[open]')) return;

  if (e.key === 'n' || e.key === 'N') {
    e.preventDefault();
    openTaskForm();
  } else if (/^[1-6]$/.test(e.key)) {
    location.hash = `#/${order[Number(e.key) - 1]}`;
  }
});

applyTheme();
render();
