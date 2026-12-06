# Jadual

A calm, offline-first semester planner for university students. Keep your timetable, deadlines, courses and CGPA in one place, with no account and no backend.

*Jadual* is Malay for "schedule".

![Today view](docs/today.png)

## Features

- **Today**: a daily overview showing the semester week, today's classes (including the one happening now), upcoming deadlines and a seven-day strip.
- **Timetable**: a weekly grid. Click any empty slot to add a class. Overlapping classes sit side by side, and a red line marks the current time.
- **Tasks**: deadlines grouped into *Overdue*, *Today*, *Tomorrow*, *Later this week*, *Next week* and *Further ahead*. Filter them by course, and tick them off with undo.
- **Courses**: course codes, credit hours, lecturers and colours. Each course shows its weekly contact hours and its next deadline.
- **Grades**: per-semester GPA, cumulative GPA, a GPA trend chart, Dean's list badges and a **"What do I need?"** calculator for a target CGPA.
- **Settings**: light, dark or auto theme. Export and import JSON backups, load a sample semester, or erase everything.
- Keyboard shortcuts: <kbd>N</kbd> creates a new task, and <kbd>1</kbd>–<kbd>6</kbd> switch between pages.
- Undo for destructive actions, accessible native `<dialog>` forms and a responsive layout down to phone width.

| Timetable | Grades |
| --- | --- |
| ![Timetable](docs/timetable.png) | ![Grades](docs/grades.png) |

![Tasks in dark mode](docs/tasks-dark.png)

## Tech

The app uses plain HTML, CSS and JavaScript (ES modules), with no frameworks, build step or dependencies.

- A small reactive store (`js/store.js`) persists the data to `localStorage`.
- Pages are switched through hash-based routing (`#/today`, `#/tasks` and so on).
- Each view has its own JS module and its own stylesheet.
- Theming uses CSS custom properties.

```
jadual/
├── index.html
├── assets/favicon.svg
├── css/
│   ├── base.css            tokens, typography, buttons, inputs
│   ├── layout.css          app shell and sidebar
│   ├── components.css      dialogs, toasts, tabs, task rows
│   └── views/              one stylesheet per page
└── js/
    ├── app.js              routing, theme, shortcuts
    ├── store.js            state and persistence
    ├── ui.js               form dialogs, confirm, toasts
    ├── utils.js            dates, grading scale, helpers
    ├── sample.js           demo semester
    └── views/              today, timetable, tasks, courses, grades, settings
```

## Running locally

ES modules need to be served over HTTP, because opening `index.html` directly as a file will not work. Any static server will do:

```bash
# Python
python -m http.server 8000

# or Node
npx serve .
```

Then open <http://localhost:8000>. The **Live Server** extension in VS Code also works.

## Deploying to GitHub Pages

1. Push the repository to GitHub.
2. Go to **Settings → Pages**, set the source to **Deploy from a branch**, choose `main` and select `/ (root)`.
3. The app will be live at `https://<your-username>.github.io/jadual/`.

## Grading scale

The default scale is the common Malaysian 4.00 scale (A+/A = 4.00, A− = 3.67, B+ = 3.33 … F = 0.00). To use a different one, edit `GRADES` in `js/utils.js`.

## Your data

Everything stays in your browser's `localStorage`. Nothing is sent anywhere. Use **Settings → Export backup** to move your data to another device.

## Licence

MIT
