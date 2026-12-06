/* Grades: semester results, CGPA and a target calculator. */
import * as store from '../store.js';
import { esc, uid, GRADES, gradePoint, gpaOf, plural } from '../utils.js';
import { openForm, toast, icon } from '../ui.js';

const target = { cgpa: '3.50', credits: '' };
const DEANS_LIST = 3.5;

function semesterForm(sem = null) {
  const s = store.get();
  openForm({
    title: sem ? 'Edit semester' : 'Add a semester',
    values: sem || { label: `Semester ${s.semesters.length + 1}`, fromCourses: s.courses.length > 0 },
    submitLabel: sem ? 'Save' : 'Add semester',
    deleteLabel: 'Delete semester',
    fields: [
      { name: 'label', label: 'Name', required: true, placeholder: 'Semester 5' },
      ...(sem || !s.courses.length ? [] : [{
        name: 'fromCourses', type: 'checkbox', label: 'Start with my current courses',
        hint: 'Grades stay blank until you fill them in.',
      }]),
    ],
    onSubmit: (data) => {
      store.commit((st) => {
        if (sem) {
          st.semesters.find((x) => x.id === sem.id).label = data.label;
        } else {
          st.semesters.push({
            id: uid(),
            label: data.label,
            rows: data.fromCourses
              ? st.courses.map((c) => ({ id: uid(), code: c.code, name: c.name, credits: c.credits, grade: '' }))
              : [],
          });
        }
      });
    },
    onDelete: sem ? () => {
      const snap = store.snapshot();
      store.commit((st) => { st.semesters = st.semesters.filter((x) => x.id !== sem.id); });
      toast(`${sem.label} deleted`, { action: 'Undo', onAction: () => store.replace(snap) });
    } : null,
  });
}

function rowForm(semId, row = null) {
  openForm({
    title: row ? 'Edit subject' : 'Add a subject',
    values: row || { credits: 3, grade: '' },
    submitLabel: row ? 'Save' : 'Add subject',
    deleteLabel: 'Remove',
    fields: [
      { name: 'code', label: 'Code', required: true, half: true, placeholder: 'CSC508', transform: (v) => v.toUpperCase() },
      { name: 'credits', label: 'Credit hours', type: 'number', required: true, half: true, min: 0, max: 12 },
      { name: 'name', label: 'Course name', placeholder: 'Optional' },
      {
        name: 'grade', label: 'Grade', type: 'select',
        options: [{ value: '', label: 'Not graded yet' }, ...GRADES.map(([g, p]) => ({ value: g, label: `${g}  ·  ${p.toFixed(2)}` }))],
      },
    ],
    onSubmit: (data) => {
      store.commit((st) => {
        const sem = st.semesters.find((x) => x.id === semId);
        if (row) Object.assign(sem.rows.find((r) => r.id === row.id), data);
        else sem.rows.push({ id: uid(), ...data });
      });
    },
    onDelete: row ? () => {
      const snap = store.snapshot();
      store.commit((st) => {
        const sem = st.semesters.find((x) => x.id === semId);
        sem.rows = sem.rows.filter((r) => r.id !== row.id);
      });
      toast(`${row.code} removed`, { action: 'Undo', onAction: () => store.replace(snap) });
    } : null,
  });
}

function trendChart(points) {
  if (points.length < 2) {
    return `<p class="note">Your GPA trend appears once you have two graded semesters.</p>`;
  }
  const W = 360, H = 130, padL = 30, padR = 14, padT = 14, padB = 24;
  const lo = Math.min(2.5, Math.floor(Math.min(...points.map((p) => p.gpa)) * 2) / 2);
  const x = (i) => padL + (i * (W - padL - padR)) / (points.length - 1);
  const y = (v) => padT + ((4 - v) * (H - padT - padB)) / (4 - lo);
  const ticks = [];
  for (let t = lo; t <= 4.0001; t += 0.5) ticks.push(t);
  const line = points.map((p, i) => `${x(i).toFixed(1)},${y(p.gpa).toFixed(1)}`).join(' ');

  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="GPA by semester: ${points.map((p) => `${p.label} ${p.gpa.toFixed(2)}`).join(', ')}">
    ${ticks.map((t) => `<line x1="${padL}" x2="${W - padR}" y1="${y(t)}" y2="${y(t)}" class="grid ${t === DEANS_LIST ? 'deans' : ''}"/>
      <text x="${padL - 6}" y="${y(t) + 3.5}" class="tick" text-anchor="end">${t.toFixed(1)}</text>`).join('')}
    <polyline points="${line}" class="line"/>
    ${points.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.gpa)}" r="3.5" class="dot"><title>${esc(p.label)}: ${p.gpa.toFixed(2)}</title></circle>
      <text x="${x(i)}" y="${H - 6}" class="tick" text-anchor="middle">S${i + 1}</text>`).join('')}
  </svg>`;
}

function targetMessage(total) {
  const goal = parseFloat(target.cgpa);
  const left = parseFloat(target.credits);
  if (!(goal > 0 && goal <= 4)) return 'Enter a target between 0.00 and 4.00.';
  if (!(left > 0)) return 'Enter how many credit hours you still have to take.';
  const need = (goal * (total.credits + left) - total.points) / left;
  if (need <= 0) return `You will stay at or above <b>${goal.toFixed(2)}</b> whatever happens. Well done.`;
  if (need > 4) return `Out of reach this time: you would need <b>${need.toFixed(2)}</b>, above the 4.00 maximum.`;
  return `You need an average of <b>${need.toFixed(2)}</b> over your remaining ${left} credit hours.`;
}

export default {
  render(root) {
    const s = store.get();
    const total = gpaOf(s.semesters.flatMap((x) => x.rows));
    const points = s.semesters
      .map((x) => ({ label: x.label, gpa: gpaOf(x.rows).gpa }))
      .filter((p) => p.gpa != null);

    const semesters = [...s.semesters].reverse().map((sem) => {
      const g = gpaOf(sem.rows);
      const allCredits = sem.rows.reduce((sum, r) => sum + (Number(r.credits) || 0), 0);
      return `<section class="semester" data-sem="${sem.id}">
        <header class="sem-head">
          <h2>${esc(sem.label)}</h2>
          <span class="sem-gpa">GPA <b>${g.gpa != null ? g.gpa.toFixed(2) : '—'}</b></span>
          ${g.gpa != null && g.gpa >= DEANS_LIST ? `<span class="tag">Dean's list</span>` : ''}
          <span class="spacer"></span>
          <button type="button" class="btn btn-sm btn-quiet" data-sem-edit>Edit</button>
          <button type="button" class="btn btn-sm" data-row-add>${icon('plus')} Subject</button>
        </header>
        ${sem.rows.length ? `<table class="grade-table">
          <thead><tr><th>Code</th><th class="hide-sm">Course</th><th class="num">Credits</th><th>Grade</th><th class="num">Points</th></tr></thead>
          <tbody>${sem.rows.map((r) => {
            const gp = gradePoint(r.grade);
            return `<tr data-row="${r.id}" tabindex="0">
              <td class="code">${esc(r.code)}</td>
              <td class="hide-sm">${esc(r.name || '')}</td>
              <td class="num">${r.credits ?? 0}</td>
              <td>${gp != null ? `<span class="grade">${esc(r.grade)}</span>` : '<span class="pending">In progress</span>'}</td>
              <td class="num">${gp != null ? (gp * (Number(r.credits) || 0)).toFixed(2) : '—'}</td>
            </tr>`;
          }).join('')}</tbody>
          <tfoot><tr><td>Total</td><td class="hide-sm"></td><td class="num">${allCredits}</td><td></td><td class="num">${g.points.toFixed(2)}</td></tr></tfoot>
        </table>` : `<p class="note">No subjects yet.</p>`}
      </section>`;
    }).join('');

    const el = document.createElement('div');
    el.className = 'page page-grades';
    el.innerHTML = `
      <header class="page-head">
        <div>
          <p class="eyebrow">Grades</p>
          <h1>Results &amp; CGPA</h1>
          <p class="lede">Record each semester's results to see your cumulative GPA and what it takes to reach your target.</p>
        </div>
        <button type="button" class="btn btn-primary" data-sem-add>${icon('plus')} Add semester</button>
      </header>

      <section class="grade-summary">
        <div class="cgpa">
          <p class="eyebrow">Cumulative GPA</p>
          <p class="big">${total.gpa != null ? total.gpa.toFixed(2) : '—'}</p>
          <p class="muted">${plural(total.credits, 'credit hour')} graded · ${plural(s.semesters.length, 'semester')}</p>
        </div>
        <figure class="trend">${trendChart(points)}${points.length >= 2 ? '<figcaption>GPA by semester. The red rule marks Dean\'s list (3.50).</figcaption>' : ''}</figure>
        <form class="target" autocomplete="off">
          <h3>What do I need?</h3>
          <div class="row">
            <label>Target CGPA<input type="number" name="cgpa" min="0" max="4" step="0.01" value="${esc(target.cgpa)}"></label>
            <label>Credits left<input type="number" name="credits" min="0" step="1" placeholder="e.g. 30" value="${esc(target.credits)}"></label>
          </div>
          <output>${targetMessage(total)}</output>
        </form>
      </section>

      ${s.semesters.length ? semesters : `<div class="empty"><h3>No results yet</h3><p>Add a semester and fill in your grades. Subjects without a grade are left out of the calculation.</p></div>`}
    `;
    root.append(el);

    el.querySelector('[data-sem-add]').addEventListener('click', () => semesterForm());

    const form = el.querySelector('.target');
    form.addEventListener('submit', (e) => e.preventDefault());
    form.addEventListener('input', (e) => {
      target[e.target.name] = e.target.value;
      form.querySelector('output').innerHTML = targetMessage(total);
    });

    el.querySelectorAll('.semester').forEach((section) => {
      const semId = section.dataset.sem;
      const sem = () => store.get().semesters.find((x) => x.id === semId);
      section.querySelector('[data-sem-edit]').addEventListener('click', () => semesterForm(sem()));
      section.querySelector('[data-row-add]').addEventListener('click', () => rowForm(semId));
      section.querySelectorAll('tr[data-row]').forEach((tr) => {
        const open = () => rowForm(semId, sem().rows.find((r) => r.id === tr.dataset.row));
        tr.addEventListener('click', open);
        tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') open(); });
      });
    });
  },
};
