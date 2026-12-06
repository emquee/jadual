/*
 * A tiny reactive store backed by localStorage.
 * Every change goes through commit(), which saves and notifies subscribers.
 */
import { uid } from './utils.js';

const KEY = 'jadual.v1';

export const emptyState = () => ({
  version: 1,
  settings: {
    name: '',
    term: '',
    termStart: '',
    termWeeks: 14,
    theme: 'auto',
    showWeekend: false,
  },
  courses: [],   // { id, code, name, credits, lecturer, color }
  sessions: [],  // { id, courseId, day (0=Mon), start "HH:MM", end "HH:MM", type, room }
  tasks: [],     // { id, courseId, title, type, due "YYYY-MM-DD", weight, notes, done, doneAt }
  semesters: [], // { id, label, rows: [{ id, code, name, credits, grade }] }
});

const list = (v) => (Array.isArray(v) ? v : []);

export function normalise(data) {
  const base = emptyState();
  const d = data && typeof data === 'object' ? data : {};
  return {
    ...base,
    settings: { ...base.settings, ...(d.settings || {}) },
    courses: list(d.courses),
    sessions: list(d.sessions).map((s) => ({ ...s, day: Number(s.day) || 0 })),
    tasks: list(d.tasks),
    semesters: list(d.semesters).map((s) => ({ ...s, rows: list(s.rows) })),
  };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return normalise(JSON.parse(raw));
  } catch (err) {
    console.warn('Jadual: could not read saved data', err);
  }
  return emptyState();
}

let state = load();
const listeners = new Set();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Jadual: could not save', err);
  }
}

export const get = () => state;

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function commit(mutate) {
  mutate(state);
  persist();
  listeners.forEach((fn) => fn(state));
}

/** Insert or update an item in one of the top-level collections. */
export function upsert(collection, item) {
  const record = { ...item, id: item.id || uid() };
  commit((s) => {
    const i = s[collection].findIndex((x) => x.id === record.id);
    if (i >= 0) s[collection][i] = record;
    else s[collection].push(record);
  });
  return record;
}

export function remove(collection, id) {
  commit((s) => {
    s[collection] = s[collection].filter((x) => x.id !== id);
  });
}

/** Deep copy, used for one-click undo. */
export const snapshot = () => JSON.parse(JSON.stringify(state));

export function replace(data) {
  state = normalise(data);
  persist();
  listeners.forEach((fn) => fn(state));
}

export const course = (id) => state.courses.find((c) => c.id === id);
