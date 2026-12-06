/*
 * Demo semester. Dates are generated relative to today so the
 * sample always looks "live" whenever someone opens the app.
 */
import { uid, toISO, addDays, startOfWeek } from './utils.js';

export function sampleData() {
  const today = new Date();
  const due = (n) => toISO(addDays(today, n));

  const course = (code, name, credits, color, lecturer) => ({ id: uid(), code, name, credits, color, lecturer });
  const courses = [
    course('CSC584', 'Enterprise Programming', 4, 'ink', 'Dr. Hafiz Rahman'),
    course('ITT632', 'Mobile Cloud Computing', 3, 'teal', 'Pn. Nurul Izzati'),
    course('ISP650', 'Final Year Project', 4, 'plum', 'Dr. Siti Aisyah'),
    course('ENT600', 'Technology Entrepreneurship', 3, 'ochre', 'En. Faizal Hamid'),
    course('ELC650', 'English for Professional Interaction', 2, 'moss', 'Ms. Priya Nair'),
  ];
  const [csc, itt, isp, ent, elc] = courses.map((c) => c.id);

  const session = (courseId, day, start, end, type, room) => ({ id: uid(), courseId, day, start, end, type, room });
  const sessions = [
    session(csc, 0, '08:00', '10:00', 'Lecture', 'BK 3.12'),
    session(itt, 0, '10:00', '12:00', 'Lecture', 'DK 1'),
    session(ent, 1, '08:00', '10:00', 'Lecture', 'DK 4'),
    session(isp, 1, '14:00', '15:00', 'Online', 'Supervisor meeting'),
    session(elc, 2, '10:00', '12:00', 'Lecture', 'BK 2.10'),
    session(csc, 2, '14:00', '16:00', 'Lab', 'Makmal 2'),
    session(itt, 3, '09:00', '10:00', 'Tutorial', 'BK 2.04'),
    session(ent, 3, '14:00', '15:00', 'Tutorial', 'BK 1.08'),
    session(elc, 4, '08:30', '10:00', 'Tutorial', 'BK 2.10'),
    session(isp, 4, '10:30', '12:00', 'Lab', 'Makmal 4'),
  ];

  const task = (courseId, title, type, offset, weight = null, done = false, notes = '') => ({
    id: uid(), courseId, title, type, due: due(offset), weight, notes, done,
    doneAt: done ? addDays(today, offset).toISOString() : null,
  });
  const tasks = [
    task(csc, 'Lab 6: JSP session handling', 'Lab report', -1, 5),
    task(ent, 'Business model canvas draft', 'Assignment', 0, 10, false, 'Use the template from week 7 slides.'),
    task(itt, 'Read: computation offloading paper', 'Reading', 1),
    task(itt, 'Case study report', 'Assignment', 3, 20, false, 'Individual. Submit PDF via the course page.'),
    task(elc, 'Mock interview recording', 'Presentation', 5, 15),
    task(isp, 'Chapter 3 to supervisor', 'Project', 9),
    task(csc, 'Quiz 2', 'Quiz', 12, 5),
    task(ent, 'Pitch deck rehearsal', 'Presentation', 16, 20),
    task(csc, 'Lab 5: servlets', 'Lab report', -6, 5, true),
    task(elc, 'Email etiquette exercise', 'Assignment', -4, 5, true),
    task(isp, 'Chapter 2 literature review', 'Project', -10, null, true),
  ];

  const row = (code, name, credits, grade) => ({ id: uid(), code, name, credits, grade });
  const semesters = [
    { id: uid(), label: 'Semester 1', rows: [
      row('CSC402', 'Programming I', 3, 'A-'),
      row('MAT406', 'Foundation Mathematics', 3, 'B+'),
      row('ICT400', 'Fundamentals of IT', 3, 'A'),
      row('ELC401', 'Integrated Language Skills I', 2, 'A-'),
      row('HBU111', 'National Kesatria I', 1, 'A'),
    ] },
    { id: uid(), label: 'Semester 2', rows: [
      row('CSC435', 'Object-Oriented Programming', 3, 'B+'),
      row('MAT423', 'Discrete Mathematics', 3, 'B'),
      row('CSC429', 'Computer Organisation', 3, 'A-'),
      row('ELC501', 'English for Critical Academic Reading', 2, 'A'),
      row('CTU551', 'Islamic Civilisation & Asian Civilisation', 2, 'B+'),
    ] },
    { id: uid(), label: 'Semester 3', rows: [
      row('CSC508', 'Data Structures', 3, 'A'),
      row('ISP550', 'Systems Analysis & Design', 3, 'A-'),
      row('ITT440', 'Network Programming', 3, 'B+'),
      row('STA404', 'Statistics for Business & Social Sciences', 3, 'A'),
    ] },
    { id: uid(), label: 'Semester 4', rows: [
      row('CSC577', 'Mobile Application Development', 3, 'A'),
      row('ISP560', 'Database Systems', 3, 'A-'),
      row('ITT570', 'Cloud Fundamentals', 3, 'A'),
      row('ITS430', 'Information Security', 3, 'B+'),
      row('ELC590', 'English for Oral Presentations', 2, 'A'),
    ] },
  ];

  return {
    version: 1,
    settings: {
      name: '',
      term: 'Semester 5',
      termStart: toISO(addDays(startOfWeek(today), -7 * 8)),
      termWeeks: 14,
      theme: 'auto',
      showWeekend: false,
    },
    courses, sessions, tasks, semesters,
  };
}
