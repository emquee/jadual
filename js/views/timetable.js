/* Timetable: a weekly grid. Click an empty slot to add a class. */
import * as store from '../store.js';
import {
  esc, DAYS, DAYS_SHORT, addDays, startOfWeek, weekdayIndex, toMin, fromMin,
  fmtTime, colorOf, plural, SESSION_TYPES,
} from '../utils.js';
import { openForm, toast, icon } from '../ui.js';

const HOUR_PX = 60;

export function openSessionForm(session = null, preset = {}) {
  const s = store.get();
  if (!s.courses.length) {
    toast('Add a course first, then its classes.');
    location.hash = '#/courses';
    return;
  }
  const values = session || { courseId: s.courses[0].id, type: 'Lecture', day: 0, start: '08:00', end: '10:00', ...preset };

  openForm({
    title: session ? 'Edit class' : 'Add a class',
    values,
    submitLabel: session ? 'Save changes' : 'Add class',
    fields: [
      { name: 'courseId', label: 'Course', type: 'select', options: s.courses.map((c) => ({ value: c.id, label: `${c.code} · ${c.name}` })) },
      { name: 'type', label: 'Type', type: 'select', half: true, options: SESSION_TYPES.map((t) => ({ value: t, label: t })) },
      { name: 'day', label: 'Day', type: 'select', half: true, options: DAYS.map((d, i) => ({ value: i, label: d })), transform: Number },
      { name: 'start', label: 'Starts', type: 'time', required: true, half: true, step: 300 },
      { name: 'end', label: 'Ends', type: 'time', required: true, half: true, step: 300 },
      { name: 'room', label: 'Room or link', placeholder: 'e.g. BK 3.12' },
    ],
    onSubmit: (data) => {
      if (toMin(data.end) <= toMin(data.start)) return 'The class needs to end after it starts.';
      store.upsert('sessions', { ...(session || {}), ...data });
      toast(session ? 'Class updated' : 'Class added');
    },
    onDelete: session ? () => {
      const snap = store.snapshot();
      store.remove('sessions', session.id);
      toast('Class removed', { action: 'Undo', onAction: () => store.replace(snap) });
    } : null,
  });
}

/** Assigns side-by-side lanes to overlapping sessions. */
function layout(list) {
  const sorted = [...list].sort((a, b) => toMin(a.start) - toMin(b.start));
  const out = [];
  let cluster = [];
  let laneEnds = [];
  let clusterEnd = -1;
  const flush = () => {
    cluster.forEach((item) => { item.lanes = laneEnds.length; });
    out.push(...cluster);
    cluster = [];
    laneEnds = [];
    clusterEnd = -1;
  };
  for (const x of sorted) {
    const st = toMin(x.start);
    const en = toMin(x.end);
    if (cluster.length && st >= clusterEnd) flush();
    let lane = laneEnds.findIndex((end) => end <= st);
    if (lane < 0) { lane = laneEnds.length; laneEnds.push(en); } else laneEnds[lane] = en;
    cluster.push({ x, lane });
    clusterEnd = Math.max(clusterEnd, en);
  }
  flush();
  return out;
}

export default {
  render(root) {
    const s = store.get();
    const now = new Date();
    const course = (id) => s.courses.find((c) => c.id === id);
    const all = s.sessions.filter((x) => course(x.courseId));
    const showWeekend = s.settings.showWeekend || all.some((x) => x.day > 4);
    const days = showWeekend ? 7 : 5;
    const shown = all.filter((x) => x.day < days);

    let minH = 8;
    let maxH = 18;
    for (const x of shown) {
      minH = Math.min(minH, Math.floor(toMin(x.start) / 60));
      maxH = Math.max(maxH, Math.ceil(toMin(x.end) / 60));
    }
    const hours = maxH - minH;
    const todayIdx = weekdayIndex(now);
    const monday = startOfWeek(now);
    const nowMin = now.getHours() * 60 + now.getMinutes();

    const totalMin = all.reduce((sum, x) => sum + (toMin(x.end) - toMin(x.start)), 0);
    const minutesFor = (cid) => all.filter((x) => x.courseId === cid)
      .reduce((sum, x) => sum + (toMin(x.end) - toMin(x.start)), 0);
    const hrs = (m) => `${+(m / 60).toFixed(1)}h`;

    const columns = Array.from({ length: days }, (_, i) => {
      const blocks = layout(shown.filter((x) => x.day === i)).map(({ x, lane, lanes }) => {
        const c = course(x.courseId);
        const st = toMin(x.start);
        const en = toMin(x.end);
        const top = (st - minH * 60) / 60;
        const height = (en - st) / 60;
        return `<button type="button" class="block ${height < 1.1 ? 'is-short' : ''}" data-id="${x.id}"
          style="--c:${colorOf(c.color)}; top:calc(${top} * var(--hour)); height:calc(${height} * var(--hour) - 3px);
                 left:calc(${lane} * 100% / ${lanes} + 3px); width:calc(100% / ${lanes} - 6px)"
          title="${esc(c.code)} ${esc(c.name)} · ${fmtTime(x.start)} – ${fmtTime(x.end)}">
          <strong>${esc(c.code)}</strong>
          <span class="b-type">${esc(x.type)}</span>
          ${height >= 1.1 ? `<span class="b-time">${fmtTime(x.start)} – ${fmtTime(x.end)}</span>` : ''}
          ${x.room && height >= 1.5 ? `<span class="b-room">${esc(x.room)}</span>` : ''}
        </button>`;
      }).join('');
      const nowLine = i === todayIdx && nowMin >= minH * 60 && nowMin <= maxH * 60
        ? `<div class="now-line" style="top:calc(${(nowMin - minH * 60) / 60} * var(--hour))"></div>` : '';
      return `<div class="tt-col ${i === todayIdx ? 'is-today' : ''}" data-day="${i}" aria-label="${DAYS[i]}">${blocks}${nowLine}</div>`;
    }).join('');

    const used = s.courses.filter((c) => minutesFor(c.id) > 0);

    const el = document.createElement('div');
    el.className = 'page page-timetable';
    el.innerHTML = `
      <header class="page-head">
        <div>
          <p class="eyebrow">Timetable</p>
          <h1>Your week</h1>
          <p class="lede">${all.length
            ? `${hrs(totalMin).replace('h', ' hours')} of classes a week across ${plural(used.length, 'course')}.`
            : 'Click any empty slot in the grid to add a class.'}</p>
        </div>
        <div class="head-actions">
          <label class="toggle"><input type="checkbox" data-weekend ${showWeekend ? 'checked' : ''}
            ${all.some((x) => x.day > 4) ? 'disabled' : ''}> Weekend</label>
          <button type="button" class="btn btn-primary" data-new>${icon('plus')} Add class</button>
        </div>
      </header>

      <div class="tt-wrap">
        <div class="tt" style="--hour:${HOUR_PX}px; --days:${days}">
          <div class="tt-head">
            <span></span>
            ${Array.from({ length: days }, (_, i) => `<div class="tt-dh ${i === todayIdx ? 'is-today' : ''}">
              ${DAYS_SHORT[i]}<small>${addDays(monday, i).getDate()}</small></div>`).join('')}
          </div>
          <div class="tt-body" style="height:calc(${hours} * var(--hour))">
            <div class="tt-times">${Array.from({ length: hours }, (_, k) =>
              `<span style="top:calc(${k} * var(--hour))">${fmtTime(fromMin((minH + k) * 60))}</span>`).join('')}</div>
            ${columns}
          </div>
        </div>
      </div>

      ${used.length ? `<ul class="tt-legend">${used.map((c) => `<li>
        <span class="chip" style="--c:${colorOf(c.color)}">${esc(c.code)}</span>
        <span>${esc(c.name)}</span><span class="muted">${hrs(minutesFor(c.id))} / week</span>
      </li>`).join('')}</ul>` : ''}
    `;
    root.append(el);

    el.querySelector('[data-new]').addEventListener('click', () => openSessionForm());
    el.querySelector('[data-weekend]').addEventListener('change', (e) => {
      store.commit((st) => { st.settings.showWeekend = e.target.checked; });
    });
    el.querySelector('.tt-body').addEventListener('click', (e) => {
      const block = e.target.closest('.block');
      if (block) {
        openSessionForm(store.get().sessions.find((x) => x.id === block.dataset.id));
        return;
      }
      const col = e.target.closest('.tt-col');
      if (!col) return;
      const y = e.clientY - col.getBoundingClientRect().top;
      const start = minH * 60 + Math.floor((y / HOUR_PX) * 2) * 30;
      const end = Math.min(start + 120, 23 * 60 + 55);
      openSessionForm(null, { day: Number(col.dataset.day), start: fromMin(start), end: fromMin(end) });
    });
  },
};
