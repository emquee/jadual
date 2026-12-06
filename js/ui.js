/* Shared UI pieces: icons, form dialogs, confirmations and toasts. */
import { esc, COLORS } from './utils.js';

const ICONS = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  arrow: '<path d="M5 12h14m-5-5l5 5-5 5"/>',
  download: '<path d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14"/>',
  upload: '<path d="M12 16V5m0 0L8 9m4-4l4 4M5 20h14"/>',
};

export const icon = (name, cls = '') =>
  `<svg class="i ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;

/* ---------- Form dialog ---------- */

function fieldHTML(f, value) {
  const id = `f-${f.name}`;
  const v = value ?? f.default ?? '';
  const attrs = [
    f.required ? 'required' : '',
    f.placeholder ? `placeholder="${esc(f.placeholder)}"` : '',
    f.min != null ? `min="${f.min}"` : '',
    f.max != null ? `max="${f.max}"` : '',
    f.step != null ? `step="${f.step}"` : '',
  ].join(' ');

  if (f.type === 'checkbox') {
    return `<div class="field field-check">
      <input type="checkbox" id="${id}" name="${f.name}" ${v ? 'checked' : ''}>
      <label for="${id}">${esc(f.label)}${f.hint ? `<small>${esc(f.hint)}</small>` : ''}</label>
    </div>`;
  }

  let control;
  switch (f.type) {
    case 'textarea':
      control = `<textarea id="${id}" name="${f.name}" rows="3" ${attrs}>${esc(v)}</textarea>`;
      break;
    case 'select':
      control = `<select id="${id}" name="${f.name}" ${attrs}>${f.options
        .map((o) => `<option value="${esc(o.value)}" ${String(o.value) === String(v) ? 'selected' : ''}>${esc(o.label)}</option>`)
        .join('')}</select>`;
      break;
    case 'swatches': {
      const current = v || COLORS[0].id;
      control = `<div class="swatches" role="radiogroup" aria-label="${esc(f.label)}">${COLORS.map(
        (c) => `<label class="swatch" style="--c:${c.value}" title="${c.name}">
          <input type="radio" name="${f.name}" value="${c.id}" ${current === c.id ? 'checked' : ''} aria-label="${c.name}"><span></span>
        </label>`).join('')}</div>`;
      break;
    }
    default:
      control = `<input id="${id}" type="${f.type || 'text'}" name="${f.name}" value="${esc(v)}" ${attrs} autocomplete="off">`;
  }

  return `<div class="field ${f.half ? 'half' : ''}">
    <label for="${id}">${esc(f.label)}</label>${control}${f.hint ? `<small>${esc(f.hint)}</small>` : ''}
  </div>`;
}

/**
 * Opens a modal form. onSubmit(data) may return a string to show as an error
 * and keep the dialog open.
 */
export function openForm({ title, intro = '', fields, values = {}, submitLabel = 'Save', onSubmit, onDelete, deleteLabel = 'Delete' }) {
  const dlg = document.createElement('dialog');
  dlg.className = 'sheet';
  dlg.innerHTML = `
    <form class="sheet-form" novalidate>
      <header class="sheet-head">
        <h2>${esc(title)}</h2>
        <button type="button" class="icon-btn" data-close aria-label="Close">${icon('x')}</button>
      </header>
      ${intro ? `<p class="sheet-intro">${intro}</p>` : ''}
      <div class="fields">${fields.map((f) => fieldHTML(f, values[f.name])).join('')}</div>
      <p class="form-error" role="alert" hidden></p>
      <footer class="sheet-foot">
        ${onDelete ? `<button type="button" class="btn btn-quiet danger" data-delete>${esc(deleteLabel)}</button>` : ''}
        <span class="spacer"></span>
        <button type="button" class="btn" data-close>Cancel</button>
        <button type="submit" class="btn btn-primary">${esc(submitLabel)}</button>
      </footer>
    </form>`;
  document.body.append(dlg);

  const form = dlg.querySelector('form');
  const error = dlg.querySelector('.form-error');
  const close = () => dlg.close();
  const showError = (msg, fieldName) => {
    error.textContent = msg;
    error.hidden = false;
    if (fieldName) form.elements[fieldName]?.focus();
  };

  dlg.addEventListener('close', () => dlg.remove());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  dlg.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
  dlg.querySelector('[data-delete]')?.addEventListener('click', () => { close(); onDelete(); });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const data = {};
    for (const f of fields) {
      if (f.type === 'checkbox') { data[f.name] = form.elements[f.name].checked; continue; }
      let v = fd.get(f.name);
      if (typeof v === 'string') v = v.trim();
      if (f.required && (v === null || v === '')) return showError(`${f.label} is required.`, f.name);
      if (f.type === 'number') v = v === '' || v === null ? null : Number(v);
      if (f.transform) v = f.transform(v);
      data[f.name] = v;
    }
    const result = onSubmit(data);
    if (typeof result === 'string') return showError(result);
    close();
  });

  dlg.showModal();
  form.querySelector('input:not([type=radio]):not([type=checkbox]), select, textarea')?.focus();
  return dlg;
}

/* ---------- Confirm ---------- */

export function confirmDialog({ title, message, confirmLabel = 'Confirm', danger = false }) {
  return new Promise((resolve) => {
    const dlg = document.createElement('dialog');
    dlg.className = 'sheet sheet-sm';
    dlg.innerHTML = `<div class="sheet-form">
      <header class="sheet-head"><h2>${esc(title)}</h2></header>
      <p class="sheet-intro">${message}</p>
      <footer class="sheet-foot">
        <span class="spacer"></span>
        <button type="button" class="btn" value="no">Cancel</button>
        <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" value="yes">${esc(confirmLabel)}</button>
      </footer>
    </div>`;
    let answer = false;
    dlg.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (b) { answer = b.value === 'yes'; dlg.close(); }
      else if (e.target === dlg) dlg.close();
    });
    dlg.addEventListener('close', () => { dlg.remove(); resolve(answer); });
    document.body.append(dlg);
    dlg.showModal();
    dlg.querySelector('button[value="yes"]').focus();
  });
}

/* ---------- Toast ---------- */

export function toast(message, { action, onAction, timeout = 4500 } = {}) {
  const wrap = document.getElementById('toasts');
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<span>${esc(message)}</span>${action ? `<button type="button">${esc(action)}</button>` : ''}`;
  wrap.append(t);
  while (wrap.children.length > 3) wrap.firstElementChild.remove();

  const dismiss = () => {
    t.classList.add('out');
    setTimeout(() => t.remove(), 200);
  };
  t.querySelector('button')?.addEventListener('click', () => { onAction?.(); dismiss(); });
  setTimeout(dismiss, timeout);
}
