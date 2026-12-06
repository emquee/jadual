/* Settings: profile, appearance and data (backup, restore, reset). */
import * as store from '../store.js';
import { esc, todayISO, download } from '../utils.js';
import { toast, confirmDialog, icon } from '../ui.js';
import { sampleData } from '../sample.js';

export default {
  render(root) {
    const s = store.get();
    const st = s.settings;

    const el = document.createElement('div');
    el.className = 'page page-settings';
    el.innerHTML = `
      <header class="page-head">
        <div>
          <p class="eyebrow">Settings</p>
          <h1>Preferences &amp; data</h1>
        </div>
      </header>

      <form class="settings-block" data-profile autocomplete="off">
        <header>
          <h2>You and your semester</h2>
          <p>The start date lets Jadual show which teaching week you are in.</p>
        </header>
        <div>
          <div class="fields">
            <div class="field half"><label for="s-name">Your name</label>
              <input id="s-name" type="text" name="name" value="${esc(st.name)}" placeholder="Optional"></div>
            <div class="field half"><label for="s-term">Semester label</label>
              <input id="s-term" type="text" name="term" value="${esc(st.term)}" placeholder="e.g. Semester 5"></div>
            <div class="field half"><label for="s-start">First day of lectures</label>
              <input id="s-start" type="date" name="termStart" value="${esc(st.termStart)}"></div>
            <div class="field half"><label for="s-weeks">Teaching weeks</label>
              <input id="s-weeks" type="number" name="termWeeks" min="1" max="30" value="${esc(st.termWeeks)}"></div>
          </div>
          <div class="form-actions"><button type="submit" class="btn btn-primary">Save</button></div>
        </div>
      </form>

      <section class="settings-block">
        <header>
          <h2>Appearance</h2>
          <p>Auto follows your device setting.</p>
        </header>
        <div class="stack">
          <div class="seg" role="radiogroup" aria-label="Theme">
            ${['auto', 'light', 'dark'].map((t) => `<label><input type="radio" name="theme" value="${t}" ${st.theme === t ? 'checked' : ''}><span>${t[0].toUpperCase() + t.slice(1)}</span></label>`).join('')}
          </div>
          <label class="toggle"><input type="checkbox" data-weekend ${st.showWeekend ? 'checked' : ''}> Show Saturday and Sunday on the timetable</label>
        </div>
      </section>

      <section class="settings-block">
        <header>
          <h2>Your data</h2>
          <p>Everything is saved in this browser only. Export a backup before clearing your browser or moving to another device.</p>
        </header>
        <div class="stack">
          <div class="actions">
            <button type="button" class="btn" data-export>${icon('download')} Export backup</button>
            <button type="button" class="btn" data-import>${icon('upload')} Import backup</button>
            <input type="file" accept="application/json,.json" data-file hidden>
          </div>
          <div class="danger-zone">
            <div>
              <strong>Start over</strong>
              <p class="muted">Load the sample semester, or erase everything and begin from a blank page.</p>
            </div>
            <div class="actions">
              <button type="button" class="btn" data-sample>Load sample</button>
              <button type="button" class="btn btn-quiet danger" data-reset>Erase all data</button>
            </div>
          </div>
        </div>
      </section>

      <p class="colophon">Jadual · built with plain HTML, CSS and JavaScript. No frameworks, no tracking.</p>
    `;
    root.append(el);

    el.querySelector('[data-profile]').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      store.commit((state) => {
        state.settings.name = fd.get('name').trim();
        state.settings.term = fd.get('term').trim();
        state.settings.termStart = fd.get('termStart');
        state.settings.termWeeks = Math.max(1, Math.min(30, Number(fd.get('termWeeks')) || 14));
      });
      toast('Settings saved');
    });

    el.querySelectorAll('input[name="theme"]').forEach((r) => r.addEventListener('change', () => {
      store.commit((state) => { state.settings.theme = r.value; });
    }));
    el.querySelector('[data-weekend]').addEventListener('change', (e) => {
      store.commit((state) => { state.settings.showWeekend = e.target.checked; });
    });

    el.querySelector('[data-export]').addEventListener('click', () => {
      download(`jadual-backup-${todayISO()}.json`, JSON.stringify(store.get(), null, 2));
      toast('Backup downloaded');
    });

    const file = el.querySelector('[data-file]');
    el.querySelector('[data-import]').addEventListener('click', () => file.click());
    file.addEventListener('change', async () => {
      const f = file.files[0];
      if (!f) return;
      try {
        const data = JSON.parse(await f.text());
        if (!data || !Array.isArray(data.courses) || !Array.isArray(data.tasks)) throw new Error('shape');
        const ok = await confirmDialog({
          title: 'Replace your data?',
          message: `This backup has ${data.courses.length} courses and ${data.tasks.length} tasks. It will replace what is here now.`,
          confirmLabel: 'Import',
        });
        if (!ok) return;
        const snap = store.snapshot();
        store.replace(data);
        toast('Backup imported', { action: 'Undo', onAction: () => store.replace(snap) });
      } catch {
        toast('That file does not look like a Jadual backup.');
      } finally {
        file.value = '';
      }
    });

    el.querySelector('[data-sample]').addEventListener('click', async () => {
      const hasData = s.courses.length || s.tasks.length || s.semesters.length;
      if (hasData && !(await confirmDialog({
        title: 'Load the sample semester?',
        message: 'Your current courses, tasks and grades will be replaced. You can undo straight after.',
        confirmLabel: 'Load sample',
      }))) return;
      const snap = store.snapshot();
      const demo = sampleData();
      demo.settings = { ...demo.settings, name: st.name, theme: st.theme };
      store.replace(demo);
      toast('Sample semester loaded', { action: 'Undo', onAction: () => store.replace(snap) });
    });

    el.querySelector('[data-reset]').addEventListener('click', async () => {
      const ok = await confirmDialog({
        title: 'Erase everything?',
        message: 'All courses, classes, tasks and grades on this device will be deleted. Export a backup first if you might need them.',
        confirmLabel: 'Erase all data',
        danger: true,
      });
      if (!ok) return;
      const snap = store.snapshot();
      store.replace({ settings: { theme: st.theme } });
      toast('All data erased', { action: 'Undo', onAction: () => store.replace(snap), timeout: 8000 });
    });
  },
};
