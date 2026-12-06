/* Courses: the subjects you are taking this semester. */
import * as store from '../store.js';
import { esc, COLORS, colorOf, plural, toMin, fromISO, diffDays, relDue } from '../utils.js';
import { openForm, confirmDialog, toast, icon } from '../ui.js';

function nextColor() {
  const used = new Set(store.get().courses.map((c) => c.color));
  return (COLORS.find((c) => !used.has(c.id)) || COLORS[store.get().courses.length % COLORS.length]).id;
}

export function openCourseForm(course = null) {
  openForm({
    title: course ? 'Edit course' : 'Add a course',
    values: course || { credits: 3, color: nextColor() },
    submitLabel: course ? 'Save changes' : 'Add course',
    fields: [
      { name: 'code', label: 'Course code', required: true, half: true, placeholder: 'CSC584', transform: (v) => v.toUpperCase().replace(/\s+/g, '') },
      { name: 'credits', label: 'Credit hours', type: 'number', required: true, half: true, min: 0, max: 12, step: 1 },
      { name: 'name', label: 'Course name', required: true, placeholder: 'Enterprise Programming' },
      { name: 'lecturer', label: 'Lecturer', placeholder: 'Optional' },
      { name: 'color', label: 'Colour', type: 'swatches' },
    ],
    onSubmit: (data) => {
      const clash = store.get().courses.find((c) => c.code === data.code && c.id !== course?.id);
      if (clash) return `${data.code} is already in your list.`;
      if (data.credits < 0 || data.credits > 12) return 'Credit hours should be between 0 and 12.';
      store.upsert('courses', { ...(course || {}), ...data });
      toast(course ? 'Course updated' : `${data.code} added`);
    },
    onDelete: course ? () => deleteCourse(course) : null,
  });
}

async function deleteCourse(course) {
  const s = store.get();
  const nSessions = s.sessions.filter((x) => x.courseId === course.id).length;
  const nTasks = s.tasks.filter((x) => x.courseId === course.id).length;
  const extra = nSessions || nTasks
    ? ` This also removes its ${[nSessions && plural(nSessions, 'class', 'classes'), nTasks && plural(nTasks, 'task')].filter(Boolean).join(' and ')}.`
    : '';
  const ok = await confirmDialog({
    title: `Delete ${course.code}?`,
    message: `${esc(course.name)} will be removed from your semester.${extra}`,
    confirmLabel: 'Delete course',
    danger: true,
  });
  if (!ok) return;
  const snap = store.snapshot();
  store.commit((st) => {
    st.courses = st.courses.filter((c) => c.id !== course.id);
    st.sessions = st.sessions.filter((x) => x.courseId !== course.id);
    st.tasks = st.tasks.filter((x) => x.courseId !== course.id);
  });
  toast(`${course.code} deleted`, { action: 'Undo', onAction: () => store.replace(snap) });
}

export default {
  render(root) {
    const s = store.get();
    const now = new Date();
    const credits = s.courses.reduce((sum, c) => sum + (Number(c.credits) || 0), 0);
    const sorted = [...s.courses].sort((a, b) => a.code.localeCompare(b.code));

    const rows = sorted.map((c) => {
      const mins = s.sessions.filter((x) => x.courseId === c.id)
        .reduce((sum, x) => sum + toMin(x.end) - toMin(x.start), 0);
      const open = s.tasks.filter((t) => t.courseId === c.id && !t.done).sort((a, b) => a.due.localeCompare(b.due));
      const next = open.find((t) => diffDays(now, fromISO(t.due)) >= 0);
      const sub = [c.lecturer && esc(c.lecturer), next && `Next: ${esc(next.title)}, ${relDue(next.due).toLowerCase()}`]
        .filter(Boolean).join(' · ');
      return `<li>
        <button type="button" class="course" data-id="${c.id}" style="--c:${colorOf(c.color)}">
          <span class="course-code">${esc(c.code)}</span>
          <span class="course-name">${esc(c.name)}${sub ? `<small>${sub}</small>` : ''}</span>
          <span class="course-stat"><b>${c.credits ?? 0}</b>credits</span>
          <span class="course-stat"><b>${+(mins / 60).toFixed(1)}h</b>per week</span>
          <span class="course-stat"><b>${open.length}</b>open ${open.length === 1 ? 'task' : 'tasks'}</span>
        </button>
      </li>`;
    }).join('');

    const el = document.createElement('div');
    el.className = 'page page-courses';
    el.innerHTML = `
      <header class="page-head">
        <div>
          <p class="eyebrow">Courses</p>
          <h1>This semester</h1>
          <p class="lede">${s.courses.length ? `${plural(s.courses.length, 'course')}, ${plural(credits, 'credit hour')} in total.` : 'Start by adding the courses you are registered for.'}</p>
        </div>
        <button type="button" class="btn btn-primary" data-new>${icon('plus')} Add course</button>
      </header>
      ${s.courses.length
        ? `<ul class="course-list">${rows}</ul><p class="course-foot">Click a course to edit it, change its colour or remove it.</p>`
        : `<div class="empty"><h3>No courses yet</h3><p>Each course gets a colour that follows it through your timetable and task list.</p></div>`}
    `;
    root.append(el);

    el.querySelector('[data-new]').addEventListener('click', () => openCourseForm());
    el.querySelectorAll('.course').forEach((b) => b.addEventListener('click', () =>
      openCourseForm(store.get().courses.find((c) => c.id === b.dataset.id))));
  },
};
