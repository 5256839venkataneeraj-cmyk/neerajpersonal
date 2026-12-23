/* Scholar OS Dashboard + Lenis Smooth Scroll + GSAP Animations
   Runs cleanly alongside Neeraj_Babu.html without touching its intro or base64 data. */

(function () {
  'use strict';

  // ---- Editable Timetable & Course Config ----
  // Days: 0 = Sun, 1 = Mon, 2 = Tue, 3 = Wed, 4 = Thu, 5 = Fri, 6 = Sat
  const COURSES = [
    {
      code: 'BACSE104',
      title: 'BACSE104',
      room: 'PRP118',
      slot: 'L33+L34',
      attendance: { attended: 22, total: 26 },
    },
    {
      code: 'BCSE202',
      title: 'Data Structures & Algorithms',
      room: 'SJT308',
      slot: 'A1+TA1',
      attendance: { attended: 19, total: 24 },
    },
    {
      code: 'BCSE302',
      title: 'Database Systems',
      room: 'PRP210',
      slot: 'B1+TB1',
      attendance: { attended: 17, total: 22 },
    },
    {
      code: 'BCSE204',
      title: 'Design & Analysis of Algorithms',
      room: 'SJT401',
      slot: 'C1+TC1',
      attendance: { attended: 18, total: 21 },
    },
    {
      code: 'BMAT201',
      title: 'Complex Variables & Linear Algebra',
      room: 'TT524',
      slot: 'D1+TD1',
      attendance: { attended: 15, total: 20 },
    },
    {
      code: 'BCSE303',
      title: 'Operating Systems',
      room: 'PRP122',
      slot: 'E1+TE1',
      attendance: { attended: 20, total: 24 },
    },
  ];

  const TIMETABLE = [
    { id: 'mon-1', day: 1, courseCode: 'BCSE202', room: 'SJT308', slot: 'A1', start: '09:00', end: '09:50' },
    { id: 'mon-2', day: 1, courseCode: 'BCSE302', room: 'PRP210', slot: 'B1', start: '10:00', end: '10:50' },
    { id: 'mon-3', day: 1, courseCode: 'BACSE104', room: 'PRP118', slot: 'L33+L34', start: '14:00', end: '15:40' },
    { id: 'mon-4', day: 1, courseCode: 'BACSE104', room: 'PRP118', slot: 'L33+L34', start: '16:30', end: '17:30' },
    { id: 'tue-1', day: 2, courseCode: 'BCSE204', room: 'SJT401', slot: 'C1', start: '09:00', end: '09:50' },
    { id: 'tue-2', day: 2, courseCode: 'BMAT201', room: 'TT524', slot: 'D1', start: '11:00', end: '11:50' },
    { id: 'tue-3', day: 2, courseCode: 'BCSE303', room: 'PRP122', slot: 'E1', start: '14:00', end: '14:50' },
    { id: 'wed-1', day: 3, courseCode: 'BCSE202', room: 'SJT308', slot: 'A1', start: '08:00', end: '08:50' },
    { id: 'wed-2', day: 3, courseCode: 'BCSE302', room: 'PRP210', slot: 'B1', start: '10:00', end: '10:50' },
    { id: 'wed-3', day: 3, courseCode: 'BACSE104', room: 'PRP118', slot: 'L33+L34', start: '15:00', end: '16:40' },
    { id: 'thu-1', day: 4, courseCode: 'BCSE204', room: 'SJT401', slot: 'C1', start: '10:00', end: '10:50' },
    { id: 'thu-2', day: 4, courseCode: 'BMAT201', room: 'TT524', slot: 'D1', start: '12:00', end: '12:50' },
    { id: 'thu-3', day: 4, courseCode: 'BCSE303', room: 'PRP122', slot: 'E1', start: '16:00', end: '16:50' },
    { id: 'fri-1', day: 5, courseCode: 'BCSE202', room: 'SJT308', slot: 'TA1', start: '09:00', end: '09:50' },
    { id: 'fri-2', day: 5, courseCode: 'BCSE302', room: 'PRP210', slot: 'TB1', start: '11:00', end: '11:50' },
    { id: 'fri-3', day: 5, courseCode: 'BACSE104', room: 'PRP118', slot: 'L33+L34', start: '14:00', end: '15:40' },
  ];

  const FALLBACK_CLASS = {
    courseCode: 'BACSE104',
    title: 'BACSE104',
    room: 'PRP118',
    slot: 'L33+L34',
  };

  // ---- Initial sample data (same localStorage keys as scholar-os) ----
  const DAILY_LIMIT = 20;
  const KEYS = {
    tasks: 'scholaros_tasks_v1',
    habits: 'scholaros_habits_v1',
    deadlines: 'scholaros_deadlines_v1',
    attendanceStats: 'scholaros_attendance_stats_v1',
    attendanceLogs: 'scholaros_attendance_logs_v1',
    advisor: 'scholaros_bunk_advisor_v1',
  };

  const DEFAULT_TASKS = [
    { id: 'task-1', title: 'Hardware learning', done: false },
    { id: 'task-2', title: 'c programming', done: false },
    { id: 'task-3', title: 'python practise', done: false },
  ];

  const DEFAULT_HABITS = [
    { id: 'habit-1', title: 'DSA Revision (30m)', streak: 0, doneToday: false, lastCompletedDate: null },
    { id: 'habit-2', title: 'Sleep Before 1 AM', streak: 0, doneToday: false, lastCompletedDate: null },
    { id: 'habit-3', title: 'Evening Walk / Gym', streak: 0, doneToday: false, lastCompletedDate: null },
    { id: 'habit-4', title: 'Drink 2.5L Water', streak: 0, doneToday: false, lastCompletedDate: null },
  ];

  const DEFAULT_DEADLINES = [
    { id: 'dl-1', title: 'B+ Tree Indexing Implementation', courseCode: 'BCSE302', dueAt: '2026-12-08T10:22:00', completed: false },
    { id: 'dl-2', title: 'OS Process Scheduler Lab Report', courseCode: 'BCSE303', dueAt: '2026-12-23T18:00:00', completed: false },
    { id: 'dl-3', title: 'BACSE104 Micro-Project Demo Slides', courseCode: 'BACSE104', dueAt: '2026-12-27T11:30:00', completed: false },
  ];

  const DEFAULT_STATS = Object.fromEntries(
    COURSES.map((c) => [c.code, { attended: c.attendance.attended, total: c.attendance.total }])
  );

  // ---- Crisp inline SVG icons ----
  const ICONS = {
    spark: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>',
    pin: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
    check: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    x: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    grad: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
    clock: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    tasks: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="m9 12 2 2 4-4"/></svg>',
    flame: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>',
    plus: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    arrow: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>',
    trash: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>',
    search: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
  };

  // ---- Helpers ----
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const RING_R = 42;
  const RING_C = 2 * Math.PI * RING_R;

  function todayKey(d = new Date()) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function greetingText(d = new Date()) {
    const h = d.getHours();
    if (h < 12) return 'Good morning, Scholar';
    if (h < 17) return 'Good afternoon, Scholar';
    return 'Good evening, Scholar';
  }

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function readStore(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeStore(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      // Ignore quota errors
    }
  }

  function toMinutes(hhmm) {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  }

  function getCourse(code) {
    return COURSES.find((c) => c.code === code) || {
      code,
      title: code,
      room: 'TBA',
      slot: '',
      attendance: { attended: 0, total: 0 },
    };
  }

  function getActiveClass(now = new Date()) {
    const day = now.getDay();
    const secNow = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    const todayClasses = TIMETABLE
      .filter((entry) => entry.day === day)
      .sort((a, b) => toMinutes(a.start) - toMinutes(b.start));

    for (const entry of todayClasses) {
      const startSec = toMinutes(entry.start) * 60;
      const endSec = toMinutes(entry.end) * 60;
      if (secNow >= startSec && secNow < endSec) {
        const course = getCourse(entry.courseCode);
        return {
          ...entry,
          title: course.title,
          status: 'live',
          secondsLeft: endSec - secNow,
          progress: Math.max(0, Math.min(1, (secNow - startSec) / (endSec - startSec))),
        };
      }
    }

    for (const entry of todayClasses) {
      const startSec = toMinutes(entry.start) * 60;
      if (startSec > secNow) {
        const course = getCourse(entry.courseCode);
        return {
          ...entry,
          title: course.title,
          status: 'upcoming',
          secondsLeft: startSec - secNow,
          progress: 0,
        };
      }
    }

    const secIntoHour = now.getMinutes() * 60 + now.getSeconds();
    return {
      ...FALLBACK_CLASS,
      status: 'live',
      secondsLeft: 3600 - secIntoHour,
      progress: Math.max(0.05, Math.min(1, secIntoHour / 3600)),
    };
  }

  function formatCountdown(sec) {
    const s = Math.max(0, Math.floor(sec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function formatDue(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  }

  function duePill(iso, nowMs) {
    const diff = new Date(iso).getTime() - nowMs;
    const dayMs = 86400000;
    if (diff < 0) {
      const days = Math.max(1, Math.floor(Math.abs(diff) / dayMs));
      return { text: `${days} ${days === 1 ? 'day' : 'days'} ago`, cls: 'due-pill--overdue' };
    }
    const daysLeft = Math.ceil(diff / dayMs);
    if (diff <= 48 * 3600000) {
      const hrs = Math.max(1, Math.round(diff / 3600000));
      return { text: hrs < 24 ? `${hrs}h left` : `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`, cls: 'due-pill--soon' };
    }
    return { text: `${daysLeft} days left`, cls: 'due-pill--later' };
  }

  function balanceMessage(score) {
    if (score >= 85) return 'Locked in! Strong day, Scholar.';
    if (score >= 65) return 'Solid momentum — keep the streak rolling!';
    if (score >= 40) return 'Good progress so far. Finish strong!';
    return 'Rough day, but tomorrow is a fresh start!';
  }

  function evaluateBunkRisk(activeClass) {
    const now = new Date();
    const nowMs = now.getTime();
    const next48 = nowMs + 48 * 3600000;

    const urgent = state.deadlines.filter((d) => {
      if (d.completed) return false;
      const ms = new Date(d.dueAt).getTime();
      return ms >= nowMs && ms <= next48;
    });
    const overdue = state.deadlines.filter((d) => !d.completed && new Date(d.dueAt).getTime() < nowMs);

    const breakdown = COURSES.map((c) => {
      const st = state.attendanceStats[c.code] || c.attendance;
      const pct = st.total > 0 ? Math.round((st.attended / st.total) * 100) : 100;
      const afterBunkPct = Math.round((st.attended / (st.total + 1)) * 100);
      const safeBunksLeft = Math.max(0, Math.floor((st.attended - 0.75 * st.total) / 0.75));
      return { code: c.code, pct, afterBunkPct, safeBunksLeft };
    });

    const cur = breakdown.find((c) => c.code === activeClass.courseCode) || breakdown[0];
    const risky = breakdown.filter((c) => c.pct < 78 || c.afterBunkPct < 75);

    let level = 'safe';
    let headline = `All clear to skip ${cur.code} if needed`;
    let summary = `All ${COURSES.length} courses stay above 75% (${cur.code}: ${cur.pct}% → ${cur.afterBunkPct}%) and no deadlines fall in the next 48 hours.`;

    if (urgent.length > 0 && cur.afterBunkPct < 75) {
      level = 'danger';
      headline = `Do not bunk ${cur.code}`;
      summary = `Skipping drops ${cur.code} to ${cur.afterBunkPct}% (below 75%) and you have ${urgent.length} deadline(s) due within 48h.`;
    } else if (cur.afterBunkPct < 75) {
      level = 'danger';
      headline = `Attend ${cur.code} (${cur.pct}%)`;
      summary = `Skipping today pushes ${cur.code} to ${cur.afterBunkPct}%, under 75%.${overdue.length ? ` Also clear ${overdue.length} overdue item(s).` : ''}`;
    } else if (urgent.length > 0) {
      level = 'caution';
      headline = 'Caution — 48h deadline ahead';
      summary = `${cur.code} stays at ${cur.afterBunkPct}%, but ${urgent.map((d) => d.title).join(', ')} is due within 48 hours.`;
    } else if (risky.length > 0) {
      level = 'caution';
      headline = `Watch ${risky.length} low-buffer course(s)`;
      summary = `${cur.code} is safe at ${cur.pct}% (${cur.safeBunksLeft} bunk(s) left), but keep an eye on ${risky.map((c) => `${c.code} (${c.pct}%)`).join(', ')}.`;
    }

    return {
      level,
      headline,
      summary,
      courseCode: cur.code,
      coursePct: cur.pct,
      urgentCount: urgent.length,
      overdueCount: overdue.length,
    };
  }

  // ---- State ----
  const today = todayKey();
  const rawHabits = readStore(KEYS.habits, DEFAULT_HABITS);
  const rawAdvisor = readStore(KEYS.advisor, { date: today, callsUsed: 0, lastVerdict: null });

  const state = {
    tasks: readStore(KEYS.tasks, DEFAULT_TASKS),
    habits: (Array.isArray(rawHabits) ? rawHabits : DEFAULT_HABITS).map((h) => ({
      ...h,
      doneToday: h.lastCompletedDate === today ? Boolean(h.doneToday) : false,
    })),
    deadlines: readStore(KEYS.deadlines, DEFAULT_DEADLINES),
    attendanceStats: { ...DEFAULT_STATS, ...readStore(KEYS.attendanceStats, {}) },
    attendanceLogs: readStore(KEYS.attendanceLogs, {}),
    advisor:
      rawAdvisor && rawAdvisor.date === today
        ? {
            date: today,
            callsUsed: Math.min(DAILY_LIMIT, Math.max(0, Number(rawAdvisor.callsUsed) || 0)),
            lastVerdict: rawAdvisor.lastVerdict || null,
          }
        : { date: today, callsUsed: 0, lastVerdict: null },
    addingTask: false,
    showDoneTasks: true,
    addingDeadline: false,
    showAllDeadlines: false,
    compactHabits: false,
  };

  function calcScores() {
    const tasksPct = state.tasks.length
      ? Math.round((state.tasks.filter((t) => t.done).length / state.tasks.length) * 100)
      : 0;
    const habitsPct = state.habits.length
      ? Math.round((state.habits.filter((h) => h.doneToday).length / state.habits.length) * 100)
      : 0;
    const budgetPct = 100;
    const total = Math.round(tasksPct * 0.4 + habitsPct * 0.3 + budgetPct * 0.3);
    return { total, tasksPct, habitsPct, budgetPct };
  }

  // ---- Build Dashboard DOM ----
  const dashRoot = document.getElementById('dashboard');
  if (!dashRoot) return;

  dashRoot.innerHTML = `
    <div class="dash-head">
      <div>
        <p class="dash-kicker">Scholar OS</p>
        <h2 class="dash-title" id="dash-greeting"></h2>
      </div>
      <button type="button" class="dash-search-btn" id="open-search">
        ${ICONS.search}
        <span>Search OS</span>
        <kbd>⌘K</kbd>
      </button>
    </div>

    <div class="dash-grid">
      <div class="dash-col">
        <article class="glass-card anim-card" id="card-balance" aria-label="Today's Balance Score">
          <div class="balance-top">
            <div>
              <div class="eyebrow-label">${ICONS.spark}<span>Today's Balance Score</span></div>
              <div class="score-row">
                <span class="score-value" id="balance-score-val">0</span>
                <span class="score-denom">/ 100</span>
              </div>
              <p class="score-msg" id="balance-msg"></p>
            </div>
            <div class="ring-wrap">
              <svg viewBox="0 0 100 100" role="img" aria-label="Focus score ring">
                <circle cx="50" cy="50" r="${RING_R}" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="8"></circle>
                <circle id="balance-ring" cx="50" cy="50" r="${RING_R}" fill="none" stroke="#3f8cff" stroke-width="8" stroke-linecap="round"
                  stroke-dasharray="${RING_C}" stroke-dashoffset="${RING_C}"
                  style="filter: drop-shadow(0 0 10px rgba(63,140,255,.55));"></circle>
              </svg>
              <div class="ring-center">Focus</div>
            </div>
          </div>
          <div class="card-divider"></div>
          <div class="score-breakdown">
            <div class="inner-tile stat-tile"><div class="stat-label">Tasks</div><div class="stat-val stat-val--blue" id="stat-tasks">0%</div></div>
            <div class="inner-tile stat-tile"><div class="stat-label">Habits</div><div class="stat-val" id="stat-habits">0%</div></div>
            <div class="inner-tile stat-tile"><div class="stat-label">Budget</div><div class="stat-val stat-val--blue" id="stat-budget">100%</div></div>
          </div>
        </article>

        <article class="glass-card glass-card--featured anim-card" id="card-class" aria-label="Now in Class">
          <div class="class-top">
            <div class="eyebrow-label" style="margin:0;color:#fff">${ICONS.spark}<span id="class-label">Now in Class</span></div>
            <span class="class-countdown" id="class-countdown">--:-- left</span>
          </div>
          <h3 class="class-title" id="class-title"></h3>
          <div class="class-meta">
            <span class="class-room">${ICONS.pin}<span id="class-room"></span></span>
            <span class="class-att-pct" id="class-att-pct"></span>
          </div>
          <div class="progress-track"><div class="progress-fill" id="class-progress"></div></div>
          <div class="class-footer">
            <span class="att-status-text" id="class-att-status">Attendance:</span>
            <div class="att-buttons">
              <button type="button" class="btn-present" id="btn-present">${ICONS.check}<span>Present</span></button>
              <button type="button" class="btn-bunk" id="btn-bunk">${ICONS.x}<span>Bunk</span></button>
            </div>
          </div>
        </article>

        <article class="glass-card anim-card" id="card-advisor" aria-label="Bunk Advisor">
          <div class="card-head" style="flex-wrap:wrap">
            <div class="card-head-left">
              <div class="card-icon">${ICONS.grad}</div>
              <div>
                <h3 class="card-title">Bunk Advisor</h3>
                <p class="card-sub" id="advisor-calls">20/20 AI calls left today</p>
              </div>
            </div>
            <button type="button" class="btn-primary-blue" id="btn-ask-advisor">Ask Bunk Advisor</button>
          </div>
          <div id="advisor-body"></div>
        </article>

        <article class="glass-card anim-card" id="deadlines" aria-label="Deadline Radar">
          <div class="card-head">
            <div class="card-head-left">
              <div class="card-icon card-icon--red">${ICONS.clock}</div>
              <div>
                <h3 class="card-title">Deadline Radar</h3>
                <p class="card-sub" id="dl-sub"></p>
              </div>
            </div>
            <div class="card-actions">
              <button type="button" class="icon-btn" id="btn-toggle-dl-form" aria-label="Add deadline">${ICONS.plus}</button>
              <button type="button" class="icon-btn icon-btn--ghost" id="btn-toggle-dl-all" aria-label="Show all deadlines">${ICONS.arrow}</button>
            </div>
          </div>
          <form class="inline-form" id="dl-form" hidden>
            <input type="text" class="dash-input" id="dl-title-input" placeholder="Deadline title..." required>
            <div class="inline-form-grid">
              <select class="dash-input dash-input--mono" id="dl-course-input">
                ${COURSES.map((c) => `<option value="${esc(c.code)}">${esc(c.code)}</option>`).join('')}
              </select>
              <input type="datetime-local" class="dash-input dash-input--mono" id="dl-date-input" value="2026-12-24T23:59" required>
            </div>
            <div class="form-actions">
              <button type="button" class="btn-ghost-sm" id="dl-cancel">Cancel</button>
              <button type="submit" class="btn-primary-blue">Save</button>
            </div>
          </form>
          <ul class="item-list" id="dl-list"></ul>
        </article>
      </div>

      <div class="dash-col">
        <article class="glass-card anim-card" id="tasks" aria-label="Tasks Today">
          <div class="card-head">
            <div class="card-head-left">
              <div class="card-icon">${ICONS.tasks}</div>
              <div>
                <h3 class="card-title">Tasks Today</h3>
                <p class="card-sub" id="tasks-sub"></p>
              </div>
            </div>
            <div class="card-actions">
              <button type="button" class="icon-btn" id="btn-toggle-task-form" aria-label="Add task">${ICONS.plus}</button>
              <button type="button" class="icon-btn icon-btn--ghost" id="btn-toggle-task-filter" aria-label="Toggle completed tasks">${ICONS.arrow}</button>
            </div>
          </div>
          <form class="inline-form" id="task-form" hidden>
            <div class="inline-form-row">
              <input type="text" class="dash-input" id="task-input" placeholder="Add a task for today..." required>
              <button type="submit" class="btn-primary-blue">Add</button>
            </div>
          </form>
          <ul class="item-list" id="task-list"></ul>
        </article>

        <article class="glass-card anim-card" id="habits" aria-label="Daily Habits">
          <div class="card-head">
            <div class="card-head-left">
              <div class="card-icon card-icon--amber">${ICONS.flame}</div>
              <div>
                <h3 class="card-title">Daily Habits</h3>
                <p class="card-sub" id="habits-sub">Keep your hostel streaks alive</p>
              </div>
            </div>
            <div class="card-actions">
              <button type="button" class="icon-btn icon-btn--ghost" id="btn-toggle-habits-sub" aria-label="Toggle habit summary">${ICONS.arrow}</button>
            </div>
          </div>
          <div class="habits-grid" id="habits-grid"></div>
        </article>
      </div>
    </div>
  `;

  // Create Search OS Modal
  const modal = document.createElement('div');
  modal.className = 'search-backdrop';
  modal.id = 'search-modal';
  modal.hidden = true;
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Search Scholar OS');
  modal.setAttribute('data-lenis-prevent', '');
  modal.innerHTML = `
    <div class="glass-card search-modal">
      <div class="search-bar">
        ${ICONS.search}
        <input type="text" id="search-input" placeholder="Search tasks, habits, deadlines, or courses...">
        <button type="button" class="icon-btn" id="search-close" aria-label="Close search">${ICONS.x}</button>
      </div>
      <ul class="search-results" id="search-results" data-lenis-prevent></ul>
      <div class="search-foot"><span>Click to toggle or jump</span><span>ESC to close</span></div>
    </div>
  `;
  document.body.appendChild(modal);

  // ---- Render functions ----
  const scoreCounter = { val: 0 };
  let siteStarted = false;
  let scoreDidAnimate = false;

  function updateGreeting() {
    const text = greetingText();
    const heroGreet = document.getElementById('hero-greeting');
    const dashGreet = document.getElementById('dash-greeting');
    if (heroGreet) heroGreet.textContent = text;
    if (dashGreet) dashGreet.textContent = text;
  }

  function renderBalance(animate = false) {
    const { total, tasksPct, habitsPct, budgetPct } = calcScores();
    document.getElementById('stat-tasks').textContent = `${tasksPct}%`;
    document.getElementById('stat-habits').textContent = `${habitsPct}%`;
    document.getElementById('stat-budget').textContent = `${budgetPct}%`;
    document.getElementById('balance-msg').textContent = balanceMessage(total);

    const valEl = document.getElementById('balance-score-val');
    const ringEl = document.getElementById('balance-ring');
    const targetOffset = RING_C * (1 - Math.max(0, Math.min(100, total)) / 100);

    if (reduceMotion || !window.gsap || (!animate && !scoreDidAnimate)) {
      scoreCounter.val = total;
      valEl.textContent = String(total);
      ringEl.style.strokeDashoffset = String(targetOffset);
      if (animate) scoreDidAnimate = true;
      return;
    }

    scoreDidAnimate = true;
    window.gsap.to(scoreCounter, {
      val: total,
      duration: 0.75,
      ease: 'power3.out',
      onUpdate: () => {
        valEl.textContent = String(Math.round(scoreCounter.val));
      },
    });
    window.gsap.to(ringEl, {
      strokeDashoffset: targetOffset,
      duration: 0.85,
      ease: 'power3.out',
    });
  }

  function renderClass(animateBar = false) {
    const ac = getActiveClass();
    const stat = state.attendanceStats[ac.courseCode] || { attended: 0, total: 0 };
    const pct = stat.total > 0 ? Math.round((stat.attended / stat.total) * 100) : 100;
    const logKey = `${todayKey()}_${ac.courseCode}`;
    const marked = state.attendanceLogs[logKey] || null;

    document.getElementById('class-label').textContent = ac.status === 'live' ? 'Now in Class' : 'Next Class';
    document.getElementById('class-countdown').textContent =
      ac.status === 'live' ? `${formatCountdown(ac.secondsLeft)} left` : `in ${formatCountdown(ac.secondsLeft)}`;
    document.getElementById('class-title').textContent = `${ac.courseCode} – ${ac.title}`;
    document.getElementById('class-room').textContent = `${ac.room} (${ac.slot})`;

    const pctEl = document.getElementById('class-att-pct');
    pctEl.textContent = `${pct}% attendance (${stat.attended}/${stat.total})`;
    pctEl.classList.toggle('is-low', pct < 75);

    const statusEl = document.getElementById('class-att-status');
    statusEl.innerHTML = marked
      ? `Attendance: <strong class="${marked === 'present' ? 'is-present' : 'is-bunk'}">Marked ${marked === 'present' ? 'Present' : 'Bunk'}</strong>`
      : 'Attendance:';

    document.getElementById('btn-present').classList.toggle('is-selected', marked === 'present');
    document.getElementById('btn-bunk').classList.toggle('is-selected', marked === 'bunk');

    const bar = document.getElementById('class-progress');
    const scale = Math.max(0.04, Math.min(1, ac.progress || 0));
    if (animateBar && !reduceMotion && window.gsap) {
      window.gsap.fromTo(bar, { scaleX: 0 }, { scaleX: scale, duration: 0.95, ease: 'power3.out' });
    } else if (!reduceMotion && window.gsap) {
      window.gsap.to(bar, { scaleX: scale, duration: 0.45, ease: 'power2.out' });
    } else {
      bar.style.transform = `scaleX(${scale})`;
    }
  }

  function renderAdvisor() {
    const left = Math.max(0, DAILY_LIMIT - state.advisor.callsUsed);
    document.getElementById('advisor-calls').textContent = `${left}/${DAILY_LIMIT} AI calls left today`;
    const btn = document.getElementById('btn-ask-advisor');
    btn.disabled = left <= 0;
    btn.textContent = left <= 0 ? 'Limit reached' : 'Ask Bunk Advisor';

    const body = document.getElementById('advisor-body');
    const v = state.advisor.lastVerdict;
    if (!v) {
      body.innerHTML = `<p class="advisor-copy">Tap &quot;Ask Bunk Advisor&quot; to evaluate today's ${COURSES.length} course(s) and 48h deadlines before skipping.</p>`;
      return;
    }

    const label = v.level === 'safe' ? 'Safe' : v.level === 'danger' ? 'Attend' : 'Caution';
    body.innerHTML = `
      <div class="verdict-box is-${esc(v.level)}">
        <div class="verdict-top">
          <span class="verdict-headline">${esc(v.headline)}</span>
          <span class="verdict-pill is-${esc(v.level)}">${label}</span>
        </div>
        <p class="verdict-summary">${esc(v.summary)}</p>
        <div class="verdict-chips">
          <span class="verdict-chip">${esc(v.courseCode)}: ${v.coursePct}%</span>
          <span class="verdict-chip">48h deadlines: ${v.urgentCount}</span>
          <span class="verdict-chip">Overdue: ${v.overdueCount}</span>
        </div>
      </div>
    `;
  }

  function renderTasks() {
    const pending = state.tasks.filter((t) => !t.done).length;
    document.getElementById('tasks-sub').textContent = `${pending} pending`;
    document.getElementById('btn-toggle-task-filter').classList.toggle('is-active', !state.showDoneTasks);

    const list = state.showDoneTasks ? state.tasks : state.tasks.filter((t) => !t.done);
    const ul = document.getElementById('task-list');
    if (!list.length) {
      ul.innerHTML = `<li class="inner-tile empty-note">${state.tasks.length ? 'All tasks completed!' : 'No tasks yet. Hit + to add one.'}</li>`;
      return;
    }

    ul.innerHTML = list
      .map(
        (t) => `
      <li class="inner-tile task-row" data-task-id="${esc(t.id)}">
        <button type="button" class="task-toggle" data-action="toggle-task" data-id="${esc(t.id)}">
          <span class="check-circle ${t.done ? 'is-checked' : ''}">${ICONS.check}</span>
          <span class="task-label ${t.done ? 'is-done' : ''}">${esc(t.title)}</span>
        </button>
        <button type="button" class="row-delete" data-action="delete-task" data-id="${esc(t.id)}" aria-label="Delete ${esc(t.title)}">${ICONS.trash}</button>
      </li>`
      )
      .join('');
  }

  function renderHabits() {
    const doneCount = state.habits.filter((h) => h.doneToday).length;
    document.getElementById('habits-sub').textContent = state.compactHabits
      ? `${doneCount}/${state.habits.length} completed today`
      : 'Keep your hostel streaks alive';
    document.getElementById('btn-toggle-habits-sub').classList.toggle('is-active', state.compactHabits);

    document.getElementById('habits-grid').innerHTML = state.habits
      .map(
        (h) => `
      <button type="button" class="inner-tile habit-tile ${h.doneToday ? 'is-done' : ''}" data-action="toggle-habit" data-id="${esc(h.id)}" aria-pressed="${h.doneToday}">
        <div class="habit-info">
          <div class="habit-title">${esc(h.title)}</div>
          <div class="habit-streak ${h.streak > 0 ? 'is-lit' : ''}">${ICONS.flame}<span>${h.streak}d streak</span></div>
        </div>
        <span class="check-circle ${h.doneToday ? 'is-checked' : ''}">${ICONS.check}</span>
      </button>`
      )
      .join('');
  }

  function renderDeadlines() {
    const nowMs = Date.now();
    const pending = state.deadlines.filter((d) => !d.completed);
    document.getElementById('dl-sub').textContent = `${pending.length} pending ${pending.length === 1 ? 'deadline' : 'deadlines'}`;
    document.getElementById('btn-toggle-dl-all').classList.toggle('is-active', state.showAllDeadlines);

    const list = state.showAllDeadlines
      ? state.deadlines
      : pending.slice().sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt));

    const ul = document.getElementById('dl-list');
    if (!list.length) {
      ul.innerHTML = '<li class="inner-tile empty-note">All clear — no pending deadlines!</li>';
      return;
    }

    ul.innerHTML = list
      .map((d) => {
        const pill = duePill(d.dueAt, nowMs);
        return `
        <li class="inner-tile dl-row">
          <div class="dl-left">
            <button type="button" class="check-circle check-circle--sm ${d.completed ? 'is-checked' : ''}" data-action="toggle-dl" data-id="${esc(d.id)}" aria-label="Toggle ${esc(d.title)}">${ICONS.check}</button>
            <div class="dl-meta">
              <div class="dl-title ${d.completed ? 'is-done' : ''}">${esc(d.title)}</div>
              <div class="dl-due">Due ${esc(formatDue(d.dueAt))}${d.courseCode ? ` · ${esc(d.courseCode)}` : ''}</div>
            </div>
          </div>
          <div class="dl-right">
            ${d.completed ? '<span class="dl-due">Done</span>' : `<span class="due-pill ${pill.cls}">${esc(pill.text)}</span>`}
            <button type="button" class="row-delete" data-action="delete-dl" data-id="${esc(d.id)}" aria-label="Delete ${esc(d.title)}">${ICONS.trash}</button>
          </div>
        </li>`;
      })
      .join('');
  }

  function bounce(el) {
    if (!el || reduceMotion || !window.gsap) return;
    window.gsap.fromTo(el, { scale: 0.78 }, { scale: 1, duration: 0.42, ease: 'back.out(2.8)' });
  }

  // ---- Search Modal ----
  let searchOpen = false;

  function renderSearchResults(q = '') {
    const query = q.trim().toLowerCase();
    const items = [
      ...state.tasks.map((t) => ({ group: 'Tasks', title: t.title, meta: t.done ? 'Completed' : 'Pending', type: 'task', id: t.id })),
      ...state.habits.map((h) => ({ group: 'Habits', title: h.title, meta: `${h.streak}d streak`, type: 'habit', id: h.id })),
      ...state.deadlines.map((d) => ({ group: 'Deadlines', title: d.title, meta: d.courseCode || 'Course', type: 'dl', id: d.id })),
      ...COURSES.map((c) => ({ group: 'Courses', title: `${c.code} – ${c.title}`, meta: `${c.room} (${c.slot})`, type: 'course', id: c.code })),
      { group: 'Actions', title: 'Ask Bunk Advisor', meta: 'Evaluate attendance & 48h deadlines', type: 'advisor', id: 'advisor' },
    ];
    const filtered = query
      ? items.filter((i) => i.title.toLowerCase().includes(query) || i.group.toLowerCase().includes(query) || i.meta.toLowerCase().includes(query))
      : items;

    const ul = document.getElementById('search-results');
    if (!filtered.length) {
      ul.innerHTML = `<li class="empty-note">No matches for &quot;${esc(q)}&quot;</li>`;
      return;
    }

    ul.innerHTML = filtered
      .map(
        (i) => `
      <li>
        <button type="button" class="search-item" data-stype="${i.type}" data-sid="${esc(i.id)}">
          <div>
            <div class="search-item-title">${esc(i.title)}</div>
            <div class="search-item-meta">${esc(i.meta)}</div>
          </div>
          <span class="search-tag">${i.group}</span>
        </button>
      </li>`
      )
      .join('');
  }

  function setSearchOpen(next) {
    searchOpen = next;
    modal.hidden = !next;
    if (next) {
      if (lenis) lenis.stop();
      const inp = document.getElementById('search-input');
      inp.value = '';
      renderSearchResults('');
      setTimeout(() => inp.focus(), 20);
    } else if (siteStarted && lenis) {
      lenis.start();
    }
  }

  // ---- Wire Interactive Events ----
  document.getElementById('btn-toggle-task-form').addEventListener('click', () => {
    state.addingTask = !state.addingTask;
    const form = document.getElementById('task-form');
    form.hidden = !state.addingTask;
    if (state.addingTask) document.getElementById('task-input').focus();
  });

  document.getElementById('task-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = document.getElementById('task-input');
    const title = inp.value.trim();
    if (!title) return;
    state.tasks.unshift({ id: `task-${Date.now()}`, title, done: false });
    writeStore(KEYS.tasks, state.tasks);
    inp.value = '';
    state.addingTask = false;
    e.target.hidden = true;
    renderTasks();
    renderBalance(true);
  });

  document.getElementById('btn-toggle-task-filter').addEventListener('click', () => {
    state.showDoneTasks = !state.showDoneTasks;
    renderTasks();
  });

  document.getElementById('task-list').addEventListener('click', (e) => {
    const toggle = e.target.closest('[data-action="toggle-task"]');
    if (toggle) {
      const id = toggle.dataset.id;
      state.tasks = state.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
      writeStore(KEYS.tasks, state.tasks);
      renderTasks();
      renderBalance(true);
      bounce(document.querySelector(`[data-task-id="${id}"] .check-circle`));
      return;
    }
    const del = e.target.closest('[data-action="delete-task"]');
    if (del) {
      state.tasks = state.tasks.filter((t) => t.id !== del.dataset.id);
      writeStore(KEYS.tasks, state.tasks);
      renderTasks();
      renderBalance(true);
    }
  });

  document.getElementById('habits-grid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action="toggle-habit"]');
    if (!btn) return;
    const id = btn.dataset.id;
    const tk = todayKey();
    state.habits = state.habits.map((h) => {
      if (h.id !== id) return h;
      if (h.doneToday) return { ...h, doneToday: false, streak: Math.max(0, h.streak - 1), lastCompletedDate: null };
      return { ...h, doneToday: true, streak: h.streak + 1, lastCompletedDate: tk };
    });
    writeStore(KEYS.habits, state.habits);
    renderHabits();
    renderBalance(true);
    bounce(document.querySelector(`[data-id="${id}"] .check-circle`));
  });

  document.getElementById('btn-toggle-habits-sub').addEventListener('click', () => {
    state.compactHabits = !state.compactHabits;
    renderHabits();
  });

  function markAttendance(status, btnEl) {
    const ac = getActiveClass();
    const key = `${todayKey()}_${ac.courseCode}`;
    const prev = state.attendanceLogs[key] || null;
    if (prev !== status) {
      state.attendanceLogs[key] = status;
      const cur = state.attendanceStats[ac.courseCode] || { attended: 0, total: 0 };
      if (!prev) {
        cur.total += 1;
        if (status === 'present') cur.attended += 1;
      } else if (prev === 'present' && status === 'bunk') {
        cur.attended = Math.max(0, cur.attended - 1);
      } else if (prev === 'bunk' && status === 'present') {
        cur.attended += 1;
      }
      state.attendanceStats[ac.courseCode] = cur;
      writeStore(KEYS.attendanceLogs, state.attendanceLogs);
      writeStore(KEYS.attendanceStats, state.attendanceStats);
      renderClass(false);
    }
    bounce(btnEl);
  }

  document.getElementById('btn-present').addEventListener('click', (e) => markAttendance('present', e.currentTarget));
  document.getElementById('btn-bunk').addEventListener('click', (e) => markAttendance('bunk', e.currentTarget));

  document.getElementById('btn-ask-advisor').addEventListener('click', () => {
    const tk = todayKey();
    if (state.advisor.date !== tk) state.advisor = { date: tk, callsUsed: 0, lastVerdict: null };
    if (state.advisor.callsUsed >= DAILY_LIMIT) return;
    state.advisor.callsUsed += 1;
    state.advisor.lastVerdict = evaluateBunkRisk(getActiveClass());
    writeStore(KEYS.advisor, state.advisor);
    renderAdvisor();
  });

  document.getElementById('btn-toggle-dl-form').addEventListener('click', () => {
    state.addingDeadline = !state.addingDeadline;
    document.getElementById('dl-form').hidden = !state.addingDeadline;
    if (state.addingDeadline) document.getElementById('dl-title-input').focus();
  });

  document.getElementById('dl-cancel').addEventListener('click', () => {
    state.addingDeadline = false;
    document.getElementById('dl-form').hidden = true;
  });

  document.getElementById('dl-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('dl-title-input').value.trim();
    const courseCode = document.getElementById('dl-course-input').value;
    const dueAt = document.getElementById('dl-date-input').value;
    if (!title || !dueAt) return;
    state.deadlines.unshift({ id: `dl-${Date.now()}`, title, courseCode, dueAt, completed: false });
    writeStore(KEYS.deadlines, state.deadlines);
    document.getElementById('dl-title-input').value = '';
    state.addingDeadline = false;
    e.target.hidden = true;
    renderDeadlines();
  });

  document.getElementById('btn-toggle-dl-all').addEventListener('click', () => {
    state.showAllDeadlines = !state.showAllDeadlines;
    renderDeadlines();
  });

  document.getElementById('dl-list').addEventListener('click', (e) => {
    const toggle = e.target.closest('[data-action="toggle-dl"]');
    if (toggle) {
      const id = toggle.dataset.id;
      state.deadlines = state.deadlines.map((d) => (d.id === id ? { ...d, completed: !d.completed } : d));
      writeStore(KEYS.deadlines, state.deadlines);
      renderDeadlines();
      return;
    }
    const del = e.target.closest('[data-action="delete-dl"]');
    if (del) {
      state.deadlines = state.deadlines.filter((d) => d.id !== del.dataset.id);
      writeStore(KEYS.deadlines, state.deadlines);
      renderDeadlines();
    }
  });

  // Search modal events
  document.getElementById('open-search').addEventListener('click', () => setSearchOpen(true));
  document.getElementById('search-close').addEventListener('click', () => setSearchOpen(false));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) setSearchOpen(false);
  });
  document.getElementById('search-input').addEventListener('input', (e) => renderSearchResults(e.target.value));
  document.getElementById('search-results').addEventListener('click', (e) => {
    const btn = e.target.closest('.search-item');
    if (!btn) return;
    const { stype, sid } = btn.dataset;
    setSearchOpen(false);
    if (stype === 'task') {
      state.tasks = state.tasks.map((t) => (t.id === sid ? { ...t, done: !t.done } : t));
      writeStore(KEYS.tasks, state.tasks);
      renderTasks();
      renderBalance(true);
      smoothScrollTo('#tasks');
    } else if (stype === 'habit') {
      const tk = todayKey();
      state.habits = state.habits.map((h) =>
        h.id === sid
          ? h.doneToday
            ? { ...h, doneToday: false, streak: Math.max(0, h.streak - 1), lastCompletedDate: null }
            : { ...h, doneToday: true, streak: h.streak + 1, lastCompletedDate: tk }
          : h
      );
      writeStore(KEYS.habits, state.habits);
      renderHabits();
      renderBalance(true);
      smoothScrollTo('#habits');
    } else if (stype === 'dl') {
      smoothScrollTo('#deadlines');
    } else if (stype === 'course') {
      smoothScrollTo('#card-class');
    } else if (stype === 'advisor') {
      document.getElementById('btn-ask-advisor').click();
      smoothScrollTo('#card-advisor');
    }
  });

  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && siteStarted) {
      e.preventDefault();
      setSearchOpen(!searchOpen);
    } else if (e.key === 'Escape' && searchOpen) {
      setSearchOpen(false);
    }
  });

  const replayBtn = document.getElementById('replay-intro');
  if (replayBtn) {
    replayBtn.addEventListener('click', () => {
      location.hash = '';
      location.reload();
    });
  }

  // ---- Initial Render ----
  updateGreeting();
  renderBalance(false);
  renderClass(false);
  renderAdvisor();
  renderTasks();
  renderHabits();
  renderDeadlines();
  setInterval(() => {
    updateGreeting();
    renderClass(false);
  }, 1000);

  // ---- Lenis + GSAP Sync ----
  let lenis = null;

  if (!reduceMotion && window.Lenis && window.gsap && window.ScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
    lenis = new window.Lenis({ lerp: 0.1 });
    lenis.on('scroll', window.ScrollTrigger.update);
    window.gsap.ticker.add((t) => lenis.raf(t * 1000));
    window.gsap.ticker.lagSmoothing(0);
    // Lock scrolling while #stage intro is showing
    lenis.stop();
  }

  function smoothScrollTo(target) {
    if (target === '#home') {
      if (lenis) lenis.scrollTo(0, { duration: 1.05 });
      else window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      return;
    }
    const el = document.querySelector(target);
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: -24, duration: 1.05 });
    else el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }

  // Nav & Explore links scroll with lenis.scrollTo() and preventDefault so URL stays #home
  document.querySelectorAll('[data-scroll]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      smoothScrollTo(link.getAttribute('data-scroll'));
    });
  });

  // ---- Entrance & Scroll Animations (triggered by goHome() or direct #home load) ----
  let animationsStarted = false;

  function initScrollAndEntrance() {
    if (animationsStarted) return;
    animationsStarted = true;
    siteStarted = true;

    const wallpaper = document.getElementById('wallpaper');
    if (wallpaper) wallpaper.classList.add('on');
    document.documentElement.classList.remove('stage-open');
    document.body.classList.remove('stage-open');

    if (lenis) {
      lenis.start();
    }

    if (reduceMotion || !window.gsap || !window.ScrollTrigger) {
      renderBalance(false);
      renderClass(false);
      return;
    }

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;

    // 1. Header fades down, then wordmark, greeting, and buttons rise in
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.from('.top', {
      y: -20,
      opacity: 0,
      duration: 0.65,
      clearProps: 'transform,opacity',
    }).from(
      '.hero .eyebrow, .hero h1, .hero .sub, .hero .cta',
      {
        y: 26,
        opacity: 0,
        duration: 0.72,
        stagger: 0.09,
        clearProps: 'transform,opacity',
      },
      '-=0.35'
    );

    // 2. Cards reveal on scroll with ScrollTrigger.batch, once only (animate card itself)
    const cards = gsap.utils.toArray('.anim-card');
    gsap.set(cards, { y: 34, opacity: 0 });
    ScrollTrigger.batch(cards, {
      once: true,
      start: 'top 90%',
      onEnter: (batch) => {
        gsap.to(batch, {
          y: 0,
          opacity: 1,
          duration: 0.72,
          stagger: 0.09,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
        if (batch.some((el) => el.id === 'card-balance')) renderBalance(true);
        if (batch.some((el) => el.id === 'card-class')) renderClass(true);
      },
    });

    // Subtle hover lift on cards (no CSS transform transition conflicts)
    cards.forEach((card) => {
      card.addEventListener('pointerenter', () => {
        gsap.to(card, { y: -4, duration: 0.25, ease: 'power2.out', overwrite: 'auto' });
      });
      card.addEventListener('pointerleave', () => {
        gsap.to(card, { y: 0, duration: 0.32, ease: 'power2.out', overwrite: 'auto' });
      });
    });

    // 3. Emblem and webs drift slightly on scroll
    gsap.to('.wallpaper .emb', {
      y: -70,
      ease: 'none',
      scrollTrigger: { trigger: '#site', start: 'top top', end: 'bottom bottom', scrub: 0.7 },
    });
    gsap.to('.wallpaper .webc.tl', {
      y: 44,
      x: -24,
      ease: 'none',
      scrollTrigger: { trigger: '#site', start: 'top top', end: 'bottom bottom', scrub: 0.7 },
    });
    gsap.to('.wallpaper .webc.br', {
      y: -44,
      x: 24,
      ease: 'none',
      scrollTrigger: { trigger: '#site', start: 'top top', end: 'bottom bottom', scrub: 0.7 },
    });

    // 4. Hanging spider's thread grows longer as you scroll (.hang keeps CSS sway!)
    const thread = document.querySelector('.wallpaper .thread');
    if (thread) {
      gsap.to(thread, {
        height: () => Math.round(Math.min(window.innerHeight * 0.62, 520)),
        ease: 'none',
        scrollTrigger: { trigger: '#site', start: 'top top', end: 'bottom bottom', scrub: 0.55 },
      });
    }

    ScrollTrigger.refresh();
  }

  window.ScholarDashboard = {
    start: initScrollAndEntrance,
    scrollTo: smoothScrollTo,
  };

  // If the page loaded directly at #home, start immediately
  if (location.hash === '#home') {
    initScrollAndEntrance();
  }
})();
