/* Small, dependency-free helpers shared across the app. */

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const DAYS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const COLORS = [
  { id: 'ink',   name: 'Ink',   value: '#2f5b88' },
  { id: 'clay',  name: 'Clay',  value: '#b5562f' },
  { id: 'teal',  name: 'Teal',  value: '#2d7b73' },
  { id: 'plum',  name: 'Plum',  value: '#7b4b7f' },
  { id: 'ochre', name: 'Ochre', value: '#b88a2c' },
  { id: 'moss',  name: 'Moss',  value: '#5f7a35' },
  { id: 'rose',  name: 'Rose',  value: '#b24a5e' },
  { id: 'slate', name: 'Slate', value: '#5c6573' },
];
export const colorOf = (id) => (COLORS.find((c) => c.id === id) || COLORS[7]).value;

/* Common Malaysian 4.00 grading scale. Edit here if your university differs. */
export const GRADES = [
  ['A+', 4.0], ['A', 4.0], ['A-', 3.67],
  ['B+', 3.33], ['B', 3.0], ['B-', 2.67],
  ['C+', 2.33], ['C', 2.0], ['C-', 1.67],
  ['D+', 1.33], ['D', 1.0], ['E', 0.67], ['F', 0.0],
];
export const gradePoint = (g) => {
  const found = GRADES.find((x) => x[0] === g);
  return found ? found[1] : null;
};
export function gpaOf(rows) {
  let points = 0;
  let credits = 0;
  for (const r of rows) {
    const gp = gradePoint(r.grade);
    if (gp === null) continue;
    const c = Number(r.credits) || 0;
    points += gp * c;
    credits += c;
  }
  return { gpa: credits ? points / credits : null, credits, points };
}

export const TASK_TYPES = ['Assignment', 'Quiz', 'Test', 'Lab report', 'Presentation', 'Project', 'Reading', 'Other'];
export const SESSION_TYPES = ['Lecture', 'Tutorial', 'Lab', 'Online'];

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]);

export const pad = (n) => String(n).padStart(2, '0');
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------- Dates (always local time, stored as YYYY-MM-DD) ---------- */

export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => toISO(new Date());
export function fromISO(s) {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
export function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
export function addDays(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}
/** Whole days from a to b (b − a). */
export const diffDays = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / 86400000);
/** Monday = 0 … Sunday = 6 */
export const weekdayIndex = (d) => (d.getDay() + 6) % 7;
export const startOfWeek = (d) => addDays(startOfDay(d), -weekdayIndex(d));

export const fmtDate = (iso, opts = { day: 'numeric', month: 'short' }) =>
  fromISO(iso).toLocaleDateString('en-GB', opts);

export function relDue(iso) {
  const n = diffDays(new Date(), fromISO(iso));
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n === -1) return 'Yesterday';
  if (n < 0) return `${-n} days ago`;
  if (n < 7) return fromISO(iso).toLocaleDateString('en-GB', { weekday: 'long' });
  return fmtDate(iso);
}

/* ---------- Times ("HH:MM") ---------- */

export function toMin(t) {
  const [h, m] = String(t).split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}
export const fromMin = (m) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
export function fmtTime(t) {
  const [h, m] = String(t).split(':').map(Number);
  const h12 = ((h + 11) % 12) + 1;
  return `${h12}${m ? ':' + pad(m) : ''} ${h < 12 ? 'am' : 'pm'}`;
}

/* ---------- Semester week ---------- */

export function termWeek(settings, now = new Date()) {
  if (!settings.termStart) return null;
  const total = Number(settings.termWeeks) || 14;
  const days = diffDays(fromISO(settings.termStart), now);
  if (days < 0) return { text: '—', sub: `starts in ${plural(-days, 'day')}`, short: 'Starts soon' };
  const week = Math.floor(days / 7) + 1;
  if (week > total) return { text: '✓', sub: 'semester over', short: 'Semester over' };
  return { text: String(week), sub: `of ${total}`, short: `Week ${week}` };
}

/* ---------- Misc ---------- */

export function download(filename, text, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
