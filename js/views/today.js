/* Today: a calm overview of the day and week. */
import * as store from '../store.js';
import {
  esc, DAYS, DAYS_SHORT, fromISO, toISO, addDays, diffDays, weekdayIndex, startOfWeek,
  toMin, fmtTime, colorOf, plural, cap, termWeek, gpaOf,
} from '../utils.js';
import { icon, toast } from '../ui.js';
import { taskRow, bindTasks } from './tasks.js';
import { openCourseForm } from './courses.js';
import { sampleData } from '../sample.js';

const byStart = (a, b) => toMin(a.start) - toMin(b.start);
const byDue = (a, b) => a.due.localeCompare(b.due);

function welcome() {
  return `
    <section class="welcome">
      <p class="eyebrow">Welcome to Jadual</p>
      <h1>A quiet place to keep your semester in order.</h1>
      <p class="lede">Add your courses, drop in your weekly classes and list what's due.
        Everything stays on this device. No account, no sign-up.</p>
      <ol class="steps">
        <li><span><strong>Add your courses</strong> with their codes and credit hours.</span></li>
        <li><span><strong>Build your timetable</strong> by clicking an empty slot in the grid.</span></li>
        <li><span><strong>Track deadlines</strong> and tick them off as you go.</span></li>
      </ol>
      <div class="actions">
        <button type="button" class="btn btn-primary" data-act="course">Add your first course</button>
        <button type="button" class="btn" data-act="sample">Explore with sample data</button>
      </div>
    </section>`;
}

export default {
  render(root) {
    const s = store.get();
    const el = document.createElement('div');
    el.className = 'page page-today';
    root.append(el);

    if (!s.courses.length && !s.tasks.length) {
      el.innerHTML = welcome();
      el.querySelector('[data-act="course"]').addEventListener('click', () => openCourseForm());
      el.querySelector('[data-act="sample"]').addEventListener('click', () => {
        const demo = sampleData();
        demo.settings = { ...demo.settings, name: s.settings.name, theme: s.settings.theme };
        store.replace(demo);
        toast('Sample semester loaded. Reset it any time in Settings.');
      });
      return;
    }

    const now = new Date();
    const hour = now.getHours();
    const nowMin = hour * 60 + now.getMinutes();
    const dayIdx = weekdayIndex(now);
    const course = (id) => s.courses.find((c) => c.id === id);
    const sessions = s.sessions.filter((x) => course(x.courseId));

    const classes = sessions.filter((x) => x.day === dayIdx).sort(byStart);
    const remaining = classes.filter((x) => toMin(x.end) > nowMin).length;
    const open = s.tasks.filter((t) => !t.done);
    const late = open.filter((t) => diffDays(now, fromISO(t.due)) < 0).sort(byDue);
    const soon = open.filter((t) => {
      const n = diffDays(now, fromISO(t.due));
      return n >= 0 && n <= 7;
    }).sort(byDue);

    /* Heading */
    const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    const first = s.settings.name.trim().split(/\s+/)[0];
    const partA = !classes.length ? 'No classes today'
      : remaining ? `${cap(plural(remaining, 'class', 'classes'))} still to go today`
      : 'Classes are done for the day';
    const partB = soon.length ? `${plural(soon.length, 'deadline')} in the next seven days` : 'nothing due in the next seven days';
    const sentence = `${partA}, and ${partB}.${late.length ? ` <span class="pen">${plural(late.length, 'task')} overdue.</span>` : ''}`;

    /* Stats */
    const week = termWeek(s.settings, now);
    const credits = s.courses.reduce((sum, c) => sum + (Number(c.credits) || 0), 0);
    const cgpa = gpaOf(s.semesters.flatMap((x) => x.rows)).gpa;
    const stats = [
      ['Semester week', week ? week.text : '—', week ? week.sub : '<a href="#/settings">set start date</a>'],
      ['Open tasks', open.length, late.length ? `<span class="pen">${late.length} late</span>` : ''],
      ['Credit hours', credits, plural(s.courses.length, 'course')],
      ['CGPA', cgpa != null ? cgpa.toFixed(2) : '—', cgpa != null ? '' : '<a href="#/grades">add grades</a>'],
    ];

    /* Week strip */
    const monday = startOfWeek(now);
    const strip = DAYS_SHORT.map((label, i) => {
      const d = addDays(monday, i);
      const iso = toISO(d);
      const dots = sessions.filter((x) => x.day === i).sort(byStart)
        .map((x) => `<i style="--c:${colorOf(course(x.courseId).color)}"></i>`).join('');
      const due = open.filter((t) => t.due === iso).length;
      const cls = i === dayIdx ? 'is-today' : i < dayIdx ? 'is-past' : '';
      return `<li class="${cls}">
        <span class="dname">${label}</span>
        <span class="dnum">${d.getDate()}</span>
        <span class="dots">${dots}</span>
        <span class="ddue">${due ? `${due} due` : ''}</span>
      </li>`;
    }).join('');

    /* Today's classes */
    let agenda;
    if (classes.length) {
      agenda = `<ol class="agenda">${classes.map((x) => {
        const c = course(x.courseId);
        const st = toMin(x.start);
        const en = toMin(x.end);
        const state = en <= nowMin ? 'is-past' : st <= nowMin ? 'is-now' : '';
        return `<li class="slot ${state}" style="--c:${colorOf(c.color)}">
          <time>${fmtTime(x.start)}<span>${fmtTime(x.end)}</span></time>
          <div class="slot-body">
            <p class="slot-title"><strong>${esc(c.code)}</strong>${esc(c.name)}</p>
            <p class="slot-meta">${esc(x.type)}${x.room ? ` · ${esc(x.room)}` : ''}${state === 'is-now' ? ' · <span class="pen">happening now</span>' : ''}</p>
          </div>
        </li>`;
      }).join('')}</ol>`;
    } else if (!sessions.length) {
      agenda = `<p class="note">Your timetable is empty. <a href="#/timetable">Add your classes</a> and they will show up here.</p>`;
    } else {
      let next = null;
      for (let k = 1; k <= 7 && !next; k++) {
        const d = (dayIdx + k) % 7;
        const first = sessions.filter((x) => x.day === d).sort(byStart)[0];
        if (first) next = { ...first, k };
      }
      const when = next.k === 1 ? 'tomorrow' : `on ${DAYS[next.day]}`;
      agenda = `<p class="note">No classes today. Next up is <strong>${esc(course(next.courseId).code)}</strong> ${when} at ${fmtTime(next.start)}.</p>`;
    }

    /* Due soon */
    const dueItems = [...late, ...soon];
    const dueList = dueItems.length
      ? `<ul class="task-list">${dueItems.map((t) => taskRow(t, s)).join('')}</ul>`
      : `<p class="note">Nothing due in the next week. Enjoy it.</p>`;

    el.innerHTML = `
      <header class="page-head">
        <div>
          <p class="eyebrow">${now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1>${greet}${first ? `, ${esc(first)}` : ''}.</h1>
          <p class="lede">${sentence}</p>
        </div>
      </header>

      <dl class="stats">
        ${stats.map(([label, value, sub]) => `<div class="stat"><dt>${label}</dt><dd>${value}${sub ? `<small>${sub}</small>` : ''}</dd></div>`).join('')}
      </dl>

      <ol class="weekstrip" aria-label="This week">${strip}</ol>

      <div class="cols">
        <section>
          <header class="panel-head"><h2>Today's classes</h2><a class="link" href="#/timetable">Timetable ${icon('arrow')}</a></header>
          ${agenda}
        </section>
        <section>
          <header class="panel-head"><h2>Due soon</h2><a class="link" href="#/tasks">All tasks ${icon('arrow')}</a></header>
          ${dueList}
        </section>
      </div>`;

    bindTasks(el);
  },
};
