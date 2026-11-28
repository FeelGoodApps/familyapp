/* FamilyApp PWA v3.1.0 — Full Kids & Parents UI Controller */
(function () {
  const S = window.FamilyStore;
  let data = S.loadData();

  const state = {
    viewMode: 'kids', // 'kids' | 'parents'
    kidsTab: 'routine', // 'routine' | 'schedule' | 'diary' | 'health' | 'rewards'
    parentsTab: 'activities', // 'activities' | 'dashboard' | 'grocery' | 'schedule' | 'health' | 'settings'
    weather: { city: data.weatherCity || 'Local', temp: 12, emoji: '🌤️', label: 'Mild', advice: '🧥 Tap weather to update for your location!' },

    // Routine timer
    routineType: 'weekday', // 'weekday' | 'weekend' | 'evening'
    runActive: false,
    runTasks: [],
    runIndex: 0,
    runRemainingSec: 0,
    runPaused: false,
    runTimerId: null,

    // Schedule
    schedView: 'day', // 'day' | 'week' | 'month'
    schedDate: S.todayKey(),
    schedFilter: 'All',

    // Diary
    diaryDate: S.todayKey(),

    // Parent Activities (Chores)
    choreDate: S.todayKey(),
    choreSearch: '',
    choreEditPts: false,

    // Parent Dashboard
    dashMonth: S.todayKey().slice(0, 7), // YYYY-MM
    dashBreakdownScope: 'month', // 'month' | 'all'

    // Grocery & Family Hub sub-views
    grocerySubTab: 'list', // 'list' | 'meals' | 'packing' | 'school'
    groceryFilterStore: 'All',
    grocerySearch: '',

    // Routine task editor
    editTasksMode: false,

    // Google Drive OAuth token (in-memory only)
    googleAccessToken: '',

    // Mom Menstrual Cycle Lock
    cycleUnlocked: false,
    cycleSelectedDate: S.todayKey(),
    cycleCalMonth: S.todayKey().slice(0, 7)
  };

  function persist() {
    S.saveData(data);
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtPts(v) {
    const n = Number(v) || 0;
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  function speak(text) {
    try {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.98;
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  function applyThemeAndFont() {
    document.body.className = '';
    if (data.theme && data.theme !== 'sunshine') {
      document.body.classList.add('theme-' + data.theme);
    }
    document.documentElement.style.setProperty('--font-scale', String(data.fontScale || 1));
  }

  function openModal(html) {
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="modal-sheet">${html}</div>`;
    root.classList.remove('hidden');
    root.onclick = (e) => {
      if (e.target === root) closeModal();
    };
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    root.classList.add('hidden');
    root.innerHTML = '';
  }

  // ---------- iOS Install Banner ----------
  function renderIosBanner() {
    const banner = document.getElementById('ios-install-banner');
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    if (isIos && !isStandalone && !sessionStorage.getItem('hide_ios_banner')) {
      banner.classList.remove('hidden');
      banner.innerHTML = `
        <div><strong>Install on iPhone:</strong> Tap Safari's <strong>Share (⬆️)</strong> button → <strong>Add to Home Screen</strong></div>
        <button class="btn btn-xs btn-soft" id="dismiss-ios-banner">✕</button>
      `;
      document.getElementById('dismiss-ios-banner').onclick = () => {
        sessionStorage.setItem('hide_ios_banner', '1');
        banner.classList.add('hidden');
      };
    } else {
      banner.classList.add('hidden');
    }
  }

  // ---------- Top Bar & Bottom Nav ----------
  function renderTopBar() {
    const topBar = document.getElementById('top-bar');
    const p1 = data.parentSync.parent1Name || 'Dad';
    const p2 = data.parentSync.parent2Name || 'Mom';
    const activeParentKey = data.parentSync.activeParentKey || 'p1';

    let subRow = '';
    if (state.viewMode === 'kids') {
      const chips = data.children.map((c) => `
        <button class="chip ${c.id === data.selectedChildId ? 'active' : ''}" data-select-kid="${esc(c.id)}">
          <span>${esc(c.avatarEmoji || '👦')}</span>
          <span>${esc(c.name)} (${S.calcAge(c.birthYear)})</span>
        </button>
      `).join('');
      subRow = `
        <div class="sub-bar">
          <div class="chip-row">${chips}</div>
          <button class="weather-pill" id="refresh-weather" title="Refresh weather">
            <span>${state.weather.emoji}</span>
            <span>${state.weather.temp}°C</span>
          </button>
        </div>
      `;
    } else {
      subRow = `
        <div class="sub-bar">
          <div class="chip-row">
            <button class="chip dad ${activeParentKey === 'p1' ? 'active' : ''}" data-select-parent="p1">👨 ${esc(p1)}</button>
            <button class="chip mom ${activeParentKey === 'p2' ? 'active' : ''}" data-select-parent="p2">👩 ${esc(p2)}</button>
          </div>
          <button class="weather-pill" id="refresh-weather">
            <span>${state.weather.emoji}</span>
            <span>${state.weather.temp}°C · ${esc(state.weather.city)}</span>
          </button>
        </div>
      `;
    }

    topBar.innerHTML = `
      <div class="top-bar-row">
        <div class="brand-pill">
          <span class="brand-badge">🏠</span>
          <span>FamilyApp</span>
          <button class="btn btn-xs btn-soft" id="btn-privacy-info" title="100% Private — No data saved on this website" style="padding:3px 7px;font-size:.7rem;">🔒 Private</button>
        </div>
        <div class="mode-toggle">
          <button class="mode-btn ${state.viewMode === 'kids' ? 'active' : ''}" data-mode="kids">👦 Kids</button>
          <button class="mode-btn ${state.viewMode === 'parents' ? 'active' : ''}" data-mode="parents">👨‍👩‍👧 Parents</button>
        </div>
      </div>
      ${subRow}
    `;

    document.getElementById('btn-privacy-info').onclick = openPrivacyModal;

    topBar.querySelectorAll('[data-mode]').forEach((b) => {
      b.onclick = () => {
        state.viewMode = b.dataset.mode;
        render();
      };
    });
    topBar.querySelectorAll('[data-select-kid]').forEach((b) => {
      b.onclick = () => {
        data.selectedChildId = b.dataset.selectKid;
        persist();
        render();
      };
    });
    topBar.querySelectorAll('[data-select-parent]').forEach((b) => {
      b.onclick = () => {
        data.parentSync.activeParentKey = b.dataset.selectParent;
        state.cycleUnlocked = false;
        persist();
        render();
      };
    });
    const wBtn = document.getElementById('refresh-weather');
    if (wBtn) {
      wBtn.onclick = () => refreshWeather(true);
    }
  }

  function renderBottomNav() {
    const nav = document.getElementById('bottom-nav');
    const tabs = state.viewMode === 'kids'
      ? [
          { id: 'routine', icon: '☀️', label: 'Routine' },
          { id: 'dashboard', icon: '📊', label: 'Dashboard' },
          { id: 'schedule', icon: '📅', label: 'Schedule' },
          { id: 'diary', icon: '📖', label: 'Diary' },
          { id: 'health', icon: '❤️', label: 'Health' },
          { id: 'rewards', icon: '⭐', label: 'Rewards' }
        ]
      : [
          { id: 'activities', icon: '🧹', label: 'Activities' },
          { id: 'dashboard', icon: '📊', label: 'Dashboard' },
          { id: 'grocery', icon: '🛒', label: 'Grocery+' },
          { id: 'schedule', icon: '📅', label: 'Schedule' },
          { id: 'health', icon: '❤️', label: 'Health' },
          { id: 'settings', icon: '⚙️', label: 'Settings' }
        ];

    const activeTab = state.viewMode === 'kids' ? state.kidsTab : state.parentsTab;
    nav.innerHTML = tabs.map((t) => `
      <button class="nav-item ${t.id === activeTab ? 'active' : ''}" data-tab="${t.id}">
        <span class="nav-icon">${t.icon}</span>
        <span>${t.label}</span>
      </button>
    `).join('');

    nav.querySelectorAll('[data-tab]').forEach((b) => {
      b.onclick = () => {
        if (state.viewMode === 'kids') state.kidsTab = b.dataset.tab;
        else state.parentsTab = b.dataset.tab;
        render();
        window.scrollTo({ top: 0, behavior: 'instant' });
      };
    });
  }

  // =========================================================================
  // 1. KIDS ROUTINE TAB
  // =========================================================================
  function renderKidsRoutine(el) {
    const kid = S.getActiveChild(data);
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const dateStr = now.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });

    const avatarHtml = kid.photo
      ? `<img class="avatar-lg" src="${kid.photo}" alt="${esc(kid.name)}" />`
      : `<div class="avatar-lg">${esc(kid.avatarEmoji || '👦')}</div>`;

    if (state.runActive) {
      const task = state.runTasks[state.runIndex];
      const mins = Math.floor(state.runRemainingSec / 60);
      const secs = String(state.runRemainingSec % 60).padStart(2, '0');
      const pct = Math.round(((state.runIndex) / Math.max(1, state.runTasks.length)) * 100);

      el.innerHTML = `
        <div class="timer-card">
          <div class="small" style="opacity:.9;">Step ${state.runIndex + 1} of ${state.runTasks.length} · ${esc(kid.name)}</div>
          <div style="font-size:2.4rem;margin-top:6px;">${esc(task.emoji || '⭐')}</div>
          <div style="font-size:1.3rem;font-weight:800;margin-top:4px;">${esc(task.name)}</div>
          <div class="timer-big">${mins}:${secs}</div>
          <div class="row" style="justify-content:center;margin-top:12px;">
            <button class="btn" id="run-pause">${state.runPaused ? '▶️ Resume' : '⏸️ Pause'}</button>
            <button class="btn btn-green" id="run-next">✅ Done!</button>
            <button class="btn btn-danger" id="run-stop">✕ Stop</button>
          </div>
        </div>
        <div class="card">
          <div class="row-between small muted" style="margin-bottom:6px;">
            <span>Routine Progress</span><span>${pct}%</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>
        <div class="card-soft small">
          <strong>${state.weather.emoji} ${state.weather.temp}°C:</strong> ${esc(state.weather.advice)}
        </div>
      `;

      document.getElementById('run-pause').onclick = () => {
        state.runPaused = !state.runPaused;
        render();
      };
      document.getElementById('run-next').onclick = () => advanceRoutineStep();
      document.getElementById('run-stop').onclick = () => stopRoutine();
      return;
    }

    const tasks = state.routineType === 'weekday' ? kid.weekdayTasks
      : state.routineType === 'weekend' ? kid.weekendTasks : kid.eveningTasks;

    if (kid.eveningDateKey !== S.todayKey()) {
      kid.eveningDateKey = S.todayKey();
      kid.eveningDoneIds = [];
    }

    el.innerHTML = `
      <div class="card">
        <div class="row" style="align-items:center;gap:14px;">
          ${avatarHtml}
          <div class="flex-1">
            <div class="hero-clock">${timeStr}</div>
            <div class="muted">${dateStr}</div>
            ${kid.photo ? '' : `<div class="bold" style="margin-top:2px;">${esc(kid.name)} · ⭐ ${fmtPts(kid.pointsBalance)} pts</div>`}
            ${kid.photo ? `<div class="badge badge-amber" style="margin-top:4px;">⭐ ${fmtPts(kid.pointsBalance)} pts</div>` : ''}
          </div>
        </div>
        <div class="card-soft small" style="margin-top:12px;">
          <strong>${state.weather.emoji} ${state.weather.temp}°C (${esc(state.weather.label)}):</strong> ${esc(state.weather.advice)}
        </div>
      </div>

      <div class="card">
        <div class="row-between" style="margin-bottom:10px;">
          <div class="chip-row">
            <button class="chip ${state.routineType === 'weekday' ? 'active' : ''}" data-rtype="weekday">🌅 Morning</button>
            <button class="chip ${state.routineType === 'weekend' ? 'active' : ''}" data-rtype="weekend">🌈 Weekend</button>
            <button class="chip ${state.routineType === 'evening' ? 'active' : ''}" data-rtype="evening">🌙 Evening</button>
          </div>
          <button class="btn btn-xs ${state.editTasksMode ? 'btn-primary' : 'btn-soft'}" id="toggle-edit-tasks">✏️ ${state.editTasksMode ? 'Done' : 'Edit'}</button>
        </div>

        <div class="row-between small muted" style="margin-bottom:10px;">
          <span>⏰ Wake: <strong>${esc(kid.weekdayWake || '07:00')}</strong> · Leave: <strong>${esc(kid.weekdayLeave || '08:00')}</strong> · Bed: <strong>${esc(kid.eveningBedtime || '20:30')}</strong></span>
        </div>

        ${state.editTasksMode ? `
          <div class="row" style="margin-bottom:10px;">
            <button class="btn btn-sm btn-primary flex-1" id="btn-add-rtask">+ Add Task</button>
            <button class="btn btn-sm btn-soft" id="btn-edit-times">⏰ Edit Times</button>
          </div>
        ` : (state.routineType !== 'evening' ? `
          <button class="btn btn-primary btn-full" id="start-routine-btn" style="margin-bottom:12px;padding:12px;">
            🚀 Start ${state.routineType === 'weekday' ? 'Morning' : 'Weekend'} Routine (+10 ⭐)
          </button>
        ` : `<div class="muted small" style="margin-bottom:8px;">Tap each evening task to check it off (+2 ⭐ each)</div>`)}

        <div class="col">
          ${tasks.map((t, idx) => {
            const done = state.routineType === 'evening' && kid.eveningDoneIds.includes(t.id);
            return `
              <div class="list-item" style="${done ? 'opacity:.65;' : ''}">
                <div class="row flex-1">
                  <span style="font-size:1.25rem;">${esc(t.emoji || '⭐')}</span>
                  <div>
                    <div class="bold" style="${done ? 'text-decoration:line-through;' : ''}">${esc(t.name)}</div>
                    <div class="muted small">${t.minutes} min</div>
                  </div>
                </div>
                ${state.editTasksMode ? `
                  <div class="row">
                    ${idx > 0 ? `<button class="btn btn-xs btn-soft" data-rt-move="${idx}" data-dir="-1">↑</button>` : ''}
                    ${idx < tasks.length - 1 ? `<button class="btn btn-xs btn-soft" data-rt-move="${idx}" data-dir="1">↓</button>` : ''}
                    <button class="btn btn-xs btn-soft" data-rt-edit="${idx}">✏️</button>
                    <button class="btn btn-xs btn-danger" data-rt-del="${idx}">✕</button>
                  </div>
                ` : (state.routineType === 'evening' ? `
                  <button class="btn btn-sm ${done ? 'btn-green' : 'btn-soft'}" data-ev-toggle="${t.id}">
                    ${done ? '✅ Done' : 'Check'}
                  </button>
                ` : '')}
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    el.querySelectorAll('[data-rtype]').forEach((b) => {
      b.onclick = () => { state.routineType = b.dataset.rtype; render(); };
    });

    document.getElementById('toggle-edit-tasks').onclick = () => {
      state.editTasksMode = !state.editTasksMode;
      render();
    };

    const addTaskBtn = document.getElementById('btn-add-rtask');
    if (addTaskBtn) addTaskBtn.onclick = () => openRoutineTaskModal(kid, tasks, -1);
    const editTimesBtn = document.getElementById('btn-edit-times');
    if (editTimesBtn) editTimesBtn.onclick = () => openRoutineTimesModal(kid);

    el.querySelectorAll('[data-rt-move]').forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.rtMove), d = Number(b.dataset.dir);
        const tmp = tasks[i]; tasks[i] = tasks[i + d]; tasks[i + d] = tmp;
        persist(); render();
      };
    });
    el.querySelectorAll('[data-rt-edit]').forEach((b) => {
      b.onclick = () => openRoutineTaskModal(kid, tasks, Number(b.dataset.rtEdit));
    });
    el.querySelectorAll('[data-rt-del]').forEach((b) => {
      b.onclick = () => {
        tasks.splice(Number(b.dataset.rtDel), 1);
        persist(); render(); showToast('Task deleted');
      };
    });

    const startBtn = document.getElementById('start-routine-btn');
    if (startBtn) {
      startBtn.onclick = () => startRoutine(tasks);
    }

    el.querySelectorAll('[data-ev-toggle]').forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.evToggle;
        const idx = kid.eveningDoneIds.indexOf(id);
        const tk = S.todayKey();
        if (!kid.days) kid.days = {};
        if (!kid.days[tk]) kid.days[tk] = { points: 0, completed: false };
        if (idx >= 0) {
          kid.eveningDoneIds.splice(idx, 1);
          kid.pointsBalance = Math.max(0, (kid.pointsBalance || 0) - 2);
          kid.days[tk].points = Math.max(0, (kid.days[tk].points || 0) - 2);
        } else {
          kid.eveningDoneIds.push(id);
          kid.pointsBalance = (kid.pointsBalance || 0) + 2;
          kid.days[tk].points = (kid.days[tk].points || 0) + 2;
          showToast('+2 ⭐ Evening task done!');
        }
        persist();
        render();
      };
    });
  }

  function openRoutineTaskModal(kid, tasks, idx) {
    const existing = idx >= 0 ? tasks[idx] : null;
    openModal(`
      <div class="row-between" style="margin-bottom:10px;">
        <h3 style="margin:0;">${existing ? '✏️ Edit Task' : '+ Add Routine Task'}</h3>
        <button class="btn btn-xs btn-soft" id="rtm-close">✕</button>
      </div>
      <div class="col">
        <input class="input" id="rtm-name" placeholder="Task name (e.g. Brush teeth)" value="${esc(existing ? existing.name : '')}" />
        <div class="grid-2">
          <div>
            <div class="small muted">Minutes</div>
            <input type="number" class="input" id="rtm-min" value="${existing ? existing.minutes : 5}" />
          </div>
          <div>
            <div class="small muted">Emoji</div>
            <input class="input" id="rtm-emoji" value="${esc(existing ? existing.emoji : '⭐')}" />
          </div>
        </div>
        <button class="btn btn-primary btn-full" id="rtm-save">💾 Save Task</button>
      </div>
    `);
    document.getElementById('rtm-close').onclick = closeModal;
    document.getElementById('rtm-save').onclick = () => {
      const name = document.getElementById('rtm-name').value.trim();
      if (!name) return showToast('Enter a task name');
      const obj = {
        id: existing ? existing.id : S.uid('rt'),
        name,
        minutes: Math.max(1, parseInt(document.getElementById('rtm-min').value, 10) || 5),
        emoji: document.getElementById('rtm-emoji').value.trim() || '⭐',
        timed: state.routineType === 'weekday'
      };
      if (idx >= 0) tasks[idx] = obj;
      else tasks.push(obj);
      persist(); closeModal(); render();
      showToast(existing ? 'Task updated!' : 'Task added!');
    };
  }

  function openRoutineTimesModal(kid) {
    openModal(`
      <div class="row-between" style="margin-bottom:10px;">
        <h3 style="margin:0;">⏰ Routine Schedule Times</h3>
        <button class="btn btn-xs btn-soft" id="rtt-close">✕</button>
      </div>
      <div class="col">
        <div><div class="small muted">Weekday Wake-Up</div><input type="time" class="input" id="rtt-wake" value="${esc(kid.weekdayWake || '07:00')}" /></div>
        <div><div class="small muted">Leave for School</div><input type="time" class="input" id="rtt-leave" value="${esc(kid.weekdayLeave || '08:00')}" /></div>
        <div><div class="small muted">Evening Bedtime</div><input type="time" class="input" id="rtt-bed" value="${esc(kid.eveningBedtime || '20:30')}" /></div>
        <button class="btn btn-primary btn-full" id="rtt-save">💾 Save Times</button>
      </div>
    `);
    document.getElementById('rtt-close').onclick = closeModal;
    document.getElementById('rtt-save').onclick = () => {
      kid.weekdayWake = document.getElementById('rtt-wake').value || '07:00';
      kid.weekdayLeave = document.getElementById('rtt-leave').value || '08:00';
      kid.eveningBedtime = document.getElementById('rtt-bed').value || '20:30';
      persist(); closeModal(); render(); showToast('Schedule times saved!');
    };
  }

  // =========================================================================
  // 1B. KIDS DASHBOARD TAB (Streak, 7-Day Points Chart & Monthly Calendar)
  // =========================================================================
  function renderKidsDashboard(el) {
    const kid = S.getActiveChild(data);
    const daysMap = kid.days || {};
    const today = S.todayKey();

    // Calculate current streak
    let streak = 0;
    for (let i = 0; i < 60; i++) {
      const dk = S.addDays(today, -i);
      const rec = daysMap[dk];
      if (rec && (rec.completed || rec.points > 0)) streak++;
      else if (i > 0) break;
    }

    // Last 7 days bar chart data
    const last7 = [];
    let weekPts = 0;
    for (let i = 6; i >= 0; i--) {
      const dk = S.addDays(today, -i);
      const dObj = S.parseDateKey(dk);
      const lbl = dObj.toLocaleDateString([], { weekday: 'short' }).slice(0, 2);
      const pts = (daysMap[dk] && daysMap[dk].points) || 0;
      weekPts += pts;
      last7.push({ dk, lbl, pts });
    }
    const max7 = Math.max(10, ...last7.map((x) => x.pts));

    // Current month calendar
    const now = new Date();
    const y = now.getFullYear(), m = now.getMonth();
    const first = new Date(y, m, 1);
    const pad = (first.getDay() + 6) % 7;
    const dim = new Date(y, m + 1, 0).getDate();
    let monthCompleted = 0;
    const cells = [];
    for (let i = 0; i < pad; i++) cells.push('<div></div>');
    for (let d = 1; d <= dim; d++) {
      const dk = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const rec = daysMap[dk];
      const hasPts = rec && rec.points > 0;
      if (hasPts) monthCompleted++;
      const isToday = dk === today;
      cells.push(`
        <div class="cal-cell ${isToday ? 'today' : ''}" style="${hasPts ? 'background:var(--green-soft);border-color:var(--green);color:var(--green);' : ''}">
          <span>${d}</span>
          ${hasPts ? `<span style="font-size:.6rem;">⭐${fmtPts(rec.points)}</span>` : ''}
        </div>
      `);
    }

    el.innerHTML = `
      <div class="card">
        <div class="row-between" style="margin-bottom:10px;">
          <h3 class="card-title" style="margin:0;">📊 ${esc(kid.name)}'s Dashboard</h3>
          <span class="badge badge-amber">⭐ ${fmtPts(kid.pointsBalance || 0)} Balance</span>
        </div>
        <div class="grid-3">
          <div class="card-soft" style="text-align:center;">
            <div style="font-size:1.4rem;font-weight:900;color:var(--primary);">🔥 ${streak}</div>
            <div class="small muted">Day Streak</div>
          </div>
          <div class="card-soft" style="text-align:center;">
            <div style="font-size:1.4rem;font-weight:900;color:var(--green);">⭐ ${fmtPts(weekPts)}</div>
            <div class="small muted">Last 7 Days</div>
          </div>
          <div class="card-soft" style="text-align:center;">
            <div style="font-size:1.4rem;font-weight:900;color:var(--secondary);">✅ ${monthCompleted}</div>
            <div class="small muted">This Month</div>
          </div>
        </div>
      </div>

      <div class="card">
        <h3 class="card-title">📈 7-Day Stars Earned</h3>
        <svg class="chart-svg" viewBox="0 0 320 120">
          ${last7.map((d, i) => {
            const colW = 320 / 7;
            const cx = i * colW + colW / 2;
            const bh = (d.pts / max7) * 74;
            const by = 96 - bh;
            return `
              <rect x="${cx - 12}" y="${by}" width="24" height="${Math.max(3, bh)}" rx="5" fill="${d.pts > 0 ? 'var(--primary)' : 'var(--surface-3)'}" />
              ${d.pts > 0 ? `<text x="${cx}" y="${by - 5}" text-anchor="middle" font-size="10" font-weight="700" fill="var(--text)">${fmtPts(d.pts)}</text>` : ''}
              <text x="${cx}" y="112" text-anchor="middle" font-size="10" font-weight="700" fill="var(--text-muted)">${d.lbl}</text>
            `;
          }).join('')}
        </svg>
      </div>

      <div class="card">
        <h3 class="card-title">📅 ${first.toLocaleDateString([], { month: 'long', year: 'numeric' })} Routine Log</h3>
        <div class="cal-grid">
          ${['M','T','W','T','F','S','S'].map((h) => `<div class="cal-head">${h}</div>`).join('')}
          ${cells.join('')}
        </div>
      </div>

      <div class="card">
        <div class="row-between" style="margin-bottom:8px;">
          <h3 class="card-title" style="margin:0;">⚡ Quick Star Actions</h3>
        </div>
        <div class="row">
          <button class="btn btn-sm btn-green flex-1" id="kd-bonus">+5 ⭐ Bonus</button>
          <button class="btn btn-sm btn-primary flex-1" id="kd-mark-today">✅ Mark Today (+10 ⭐)</button>
        </div>
      </div>
    `;

    document.getElementById('kd-bonus').onclick = () => {
      const tk = S.todayKey();
      kid.pointsBalance = (kid.pointsBalance || 0) + 5;
      if (!kid.days) kid.days = {};
      kid.days[tk] = { points: ((kid.days[tk] && kid.days[tk].points) || 0) + 5, completed: true };
      persist(); render(); showToast('+5 ⭐ Bonus added!');
    };
    document.getElementById('kd-mark-today').onclick = () => {
      const tk = S.todayKey();
      kid.pointsBalance = (kid.pointsBalance || 0) + 10;
      if (!kid.days) kid.days = {};
      kid.days[tk] = { points: ((kid.days[tk] && kid.days[tk].points) || 0) + 10, completed: true };
      persist(); render(); showToast('✅ Today marked complete (+10 ⭐)!');
    };
  }

  function startRoutine(tasks) {
    if (!tasks || !tasks.length) return;
    state.runActive = true;
    state.runTasks = tasks;
    state.runIndex = 0;
    state.runRemainingSec = (tasks[0].minutes || 5) * 60;
    state.runPaused = false;
    speak(`Good morning! Today it is ${state.weather.temp} degrees. ${state.weather.advice}. First task: ${tasks[0].name}.`);
    clearInterval(state.runTimerId);
    state.runTimerId = setInterval(() => {
      if (!state.runActive || state.runPaused) return;
      if (state.runRemainingSec > 0) {
        state.runRemainingSec--;
        render();
      }
    }, 1000);
    render();
  }

  function advanceRoutineStep() {
    if (state.runIndex + 1 < state.runTasks.length) {
      state.runIndex++;
      const t = state.runTasks[state.runIndex];
      state.runRemainingSec = (t.minutes || 5) * 60;
      speak(`Great job! Next task: ${t.name}.`);
      render();
    } else {
      const kid = S.getActiveChild(data);
      const tk = S.todayKey();
      kid.pointsBalance = (kid.pointsBalance || 0) + 10;
      if (!kid.days) kid.days = {};
      kid.days[tk] = { points: ((kid.days[tk] && kid.days[tk].points) || 0) + 10, completed: true };
      persist();
      speak(`Awesome job ${kid.name}! You finished all tasks and earned 10 stars! Remember: ${state.weather.advice}`);
      stopRoutine();
      showToast(`🎉 Routine complete! +10 ⭐ added for ${kid.name}`);
    }
  }

  function stopRoutine() {
    clearInterval(state.runTimerId);
    state.runActive = false;
    render();
  }

  // =========================================================================
  // 2. UNIFIED FAMILY SCHEDULE TAB (Kids & Parents)
  // =========================================================================
  function getScheduleItemsForDate(dateKey, filterMember) {
    const iso = S.isoDayOfWeek(dateKey);
    return data.scheduleItems.filter((item) => {
      if (filterMember !== 'All' && (item.assignedTo || 'All Family') !== filterMember && item.assignedTo !== 'All Family') {
        return false;
      }
      if (item.isOneTime) return item.appointmentDate === dateKey;
      return Array.isArray(item.daysOfWeek) && item.daysOfWeek.includes(iso);
    }).sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
  }

  function getNextUpcomingItem(filterMember) {
    const today = S.todayKey();
    for (let offset = 0; offset < 14; offset++) {
      const dk = S.addDays(today, offset);
      const list = getScheduleItemsForDate(dk, filterMember);
      if (list.length) return { dateKey: dk, item: list[0], offset };
    }
    return null;
  }

  function renderScheduleTab(el) {
    const p1 = data.parentSync.parent1Name || 'Dad';
    const p2 = data.parentSync.parent2Name || 'Mom';
    const members = ['All', ...data.children.map((c) => c.name), p1, p2];
    const nextUp = getNextUpcomingItem(state.schedFilter);

    let calendarHtml = '';
    if (state.schedView === 'day') {
      const items = getScheduleItemsForDate(state.schedDate, state.schedFilter);
      calendarHtml = `
        <div class="row-between" style="margin-bottom:10px;">
          <button class="btn btn-sm btn-soft" id="sched-prev">◀</button>
          <input type="date" class="input" id="sched-date-input" value="${state.schedDate}" style="max-width:170px;padding:6px 10px;text-align:center;" />
          <button class="btn btn-sm btn-soft" id="sched-next">▶</button>
        </div>
        <div class="col">
          ${items.length ? items.map((it) => renderScheduleRow(it)).join('') : `<div class="muted" style="text-align:center;padding:18px 0;">No events on ${state.schedDate}</div>`}
        </div>
      `;
    } else if (state.schedView === 'week') {
      const startIso = S.isoDayOfWeek(state.schedDate);
      const monday = S.addDays(state.schedDate, -(startIso - 1));
      const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      calendarHtml = `<div class="col">` + dayNames.map((dn, idx) => {
        const dk = S.addDays(monday, idx);
        const items = getScheduleItemsForDate(dk, state.schedFilter);
        return `
          <div class="card-soft">
            <div class="row-between" style="margin-bottom:4px;">
              <strong>${dn} · ${dk}</strong>
              <span class="badge">${items.length}</span>
            </div>
            ${items.length ? items.map((it) => `
              <div class="row-between small" style="padding:3px 0;">
                <span>${it.isOneTime ? '' : '🔁 '}${esc(it.icon || '📅')} <strong>${esc(it.startTime)}</strong> ${esc(it.name)} <span class="muted">(${esc(it.assignedTo || 'All')})</span></span>
                <button class="btn btn-xs btn-soft" data-edit-sched="${it.id}">✏️</button>
              </div>
            `).join('') : `<div class="muted small">Free day</div>`}
          </div>
        `;
      }).join('') + `</div>`;
    } else {
      // Month view
      const d = S.parseDateKey(state.schedDate);
      const y = d.getFullYear(), m = d.getMonth();
      const firstDay = new Date(y, m, 1);
      const startPad = (firstDay.getDay() + 6) % 7; // Mon=0
      const daysInMonth = new Date(y, m + 1, 0).getDate();
      const monthLabel = firstDay.toLocaleDateString([], { month: 'long', year: 'numeric' });
      const cells = [];
      for (let i = 0; i < startPad; i++) cells.push('<div></div>');
      for (let day = 1; day <= daysInMonth; day++) {
        const dk = `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const count = getScheduleItemsForDate(dk, state.schedFilter).length;
        const isToday = dk === S.todayKey();
        const isSel = dk === state.schedDate;
        cells.push(`
          <div class="cal-cell ${isToday ? 'today' : ''} ${isSel ? 'selected' : ''}" data-cal-pick="${dk}">
            <span>${day}</span>
            ${count ? '<span class="cal-dot"></span>' : ''}
          </div>
        `);
      }
      const selItems = getScheduleItemsForDate(state.schedDate, state.schedFilter);
      calendarHtml = `
        <div class="row-between" style="margin-bottom:8px;">
          <button class="btn btn-sm btn-soft" id="sched-prev-m">◀</button>
          <strong>${monthLabel}</strong>
          <button class="btn btn-sm btn-soft" id="sched-next-m">▶</button>
        </div>
        <div class="cal-grid" style="margin-bottom:10px;">
          ${['M','T','W','T','F','S','S'].map((h) => `<div class="cal-head">${h}</div>`).join('')}
          ${cells.join('')}
        </div>
        <div class="section-label">Events on ${state.schedDate}</div>
        <div class="col">
          ${selItems.length ? selItems.map((it) => renderScheduleRow(it)).join('') : `<div class="muted small">No events selected.</div>`}
        </div>
      `;
    }

    el.innerHTML = `
      ${nextUp ? `
        <div class="card" style="background:var(--primary-soft);border-color:var(--primary);">
          <div class="section-label" style="color:var(--primary-dark);margin-top:0;">⏭️ Next Upcoming</div>
          <div class="row-between">
            <div>
              <div class="bold">${nextUp.item.isOneTime ? '' : '🔁 '}${esc(nextUp.item.icon || '📅')} ${esc(nextUp.item.name)}</div>
              <div class="small muted">${nextUp.offset === 0 ? 'Today' : nextUp.offset === 1 ? 'Tomorrow' : nextUp.dateKey} at ${esc(nextUp.item.startTime)} · ${esc(nextUp.item.assignedTo || 'All Family')}</div>
            </div>
            <button class="btn btn-xs btn-soft" data-edit-sched="${nextUp.item.id}">✏️ Edit</button>
          </div>
        </div>
      ` : ''}

      <div class="card">
        <div class="row-between" style="margin-bottom:10px;">
          <h3 class="card-title" style="margin:0;">📅 Family Schedule</h3>
          <div class="row">
            <button class="btn btn-sm btn-primary" id="btn-add-meeting">+ Meeting</button>
            <button class="btn btn-sm btn-soft" id="btn-add-recurring">+ 🔁 Schedule</button>
          </div>
        </div>

        <div class="chip-row" style="margin-bottom:8px;">
          ${members.map((m) => `<button class="chip ${state.schedFilter === m ? 'active' : ''}" data-sfilter="${esc(m)}">${esc(m)}</button>`).join('')}
        </div>

        <div class="chip-row" style="margin-bottom:12px;">
          <button class="chip ${state.schedView === 'day' ? 'active' : ''}" data-sview="day">Day</button>
          <button class="chip ${state.schedView === 'week' ? 'active' : ''}" data-sview="week">Week</button>
          <button class="chip ${state.schedView === 'month' ? 'active' : ''}" data-sview="month">Month</button>
        </div>

        ${calendarHtml}
      </div>
    `;

    el.querySelectorAll('[data-sfilter]').forEach((b) => { b.onclick = () => { state.schedFilter = b.dataset.sfilter; render(); }; });
    el.querySelectorAll('[data-sview]').forEach((b) => { b.onclick = () => { state.schedView = b.dataset.sview; render(); }; });
    el.querySelectorAll('[data-edit-sched]').forEach((b) => {
      b.onclick = () => {
        const it = data.scheduleItems.find((x) => x.id === b.dataset.editSched);
        if (it) openScheduleModal(it.isOneTime, it);
      };
    });
    el.querySelectorAll('[data-del-sched]').forEach((b) => {
      b.onclick = () => {
        data.scheduleItems = data.scheduleItems.filter((x) => x.id !== b.dataset.delSched);
        persist();
        render();
        showToast('Schedule item removed');
      };
    });
    el.querySelectorAll('[data-cal-pick]').forEach((c) => {
      c.onclick = () => { state.schedDate = c.dataset.calPick; render(); };
    });

    const pBtn = document.getElementById('sched-prev');
    const nBtn = document.getElementById('sched-next');
    const dIn = document.getElementById('sched-date-input');
    if (pBtn) pBtn.onclick = () => { state.schedDate = S.addDays(state.schedDate, -1); render(); };
    if (nBtn) nBtn.onclick = () => { state.schedDate = S.addDays(state.schedDate, 1); render(); };
    if (dIn) dIn.onchange = () => { if (dIn.value) { state.schedDate = dIn.value; render(); } };

    const pm = document.getElementById('sched-prev-m');
    const nm = document.getElementById('sched-next-m');
    if (pm) pm.onclick = () => {
      const d = S.parseDateKey(state.schedDate); d.setMonth(d.getMonth() - 1);
      state.schedDate = S.formatDateKey(d); render();
    };
    if (nm) nm.onclick = () => {
      const d = S.parseDateKey(state.schedDate); d.setMonth(d.getMonth() + 1);
      state.schedDate = S.formatDateKey(d); render();
    };

    document.getElementById('btn-add-meeting').onclick = () => openScheduleModal(true, null);
    document.getElementById('btn-add-recurring').onclick = () => openScheduleModal(false, null);
  }

  function renderScheduleRow(it) {
    return `
      <div class="list-item">
        <div class="flex-1">
          <div class="bold">${it.isOneTime ? '' : '🔁 '}${esc(it.icon || '📅')} ${esc(it.name)}</div>
          <div class="small muted">⏰ ${esc(it.startTime)} · 👤 ${esc(it.assignedTo || 'All Family')}${it.location ? ' · 📍 ' + esc(it.location) : ''}</div>
          ${it.notes ? `<div class="small" style="margin-top:2px;">${esc(it.notes)}</div>` : ''}
        </div>
        <div class="row">
          <button class="btn btn-xs btn-soft" data-edit-sched="${it.id}">✏️</button>
          <button class="btn btn-xs btn-danger" data-del-sched="${it.id}">✕</button>
        </div>
      </div>
    `;
  }

  function openScheduleModal(isOneTime, existing) {
    const p1 = data.parentSync.parent1Name || 'Dad';
    const p2 = data.parentSync.parent2Name || 'Mom';
    const assignees = ['All Family', ...data.children.map((c) => c.name), p1, p2];
    const daysSel = new Set(existing ? existing.daysOfWeek || [] : [1, 3, 5]);

    openModal(`
      <div class="row-between" style="margin-bottom:10px;">
        <h3 style="margin:0;">${existing ? '✏️ Edit' : (isOneTime ? '+ Add Meeting' : '+ 🔁 Add Schedule')}</h3>
        <button class="btn btn-xs btn-soft" id="m-close">✕</button>
      </div>
      ${isOneTime && !existing ? `
        <div class="card-soft" style="margin-bottom:10px;">
          <div class="small bold" style="margin-bottom:4px;">📋 Quick Paste SMS / Email</div>
          <textarea class="textarea" id="m-paste" placeholder="Paste appointment, school celebration, or club message..."></textarea>
          <div class="row" style="margin-top:6px;">
            <button class="btn btn-xs btn-primary" id="m-parse">✨ Auto-Fill</button>
            <button class="btn btn-xs btn-soft" id="m-clear">Clear</button>
          </div>
        </div>
      ` : ''}
      <div class="col">
        <input class="input" id="m-name" placeholder="Title (e.g. School Celebration, Taekwondo)" value="${esc(existing ? existing.name : '')}" list="saved-titles" />
        <datalist id="saved-titles">${data.savedEventTitles.map((t) => `<option value="${esc(t)}">`).join('')}</datalist>
        <div class="grid-2">
          <div>
            <div class="small muted">Time</div>
            <input type="time" class="input" id="m-time" value="${esc(existing ? existing.startTime : '17:00')}" />
          </div>
          <div>
            <div class="small muted">For</div>
            <select class="select" id="m-assigned">
              ${assignees.map((a) => `<option value="${esc(a)}" ${(existing ? existing.assignedTo : assignees[0]) === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}
            </select>
          </div>
        </div>
        ${isOneTime ? `
          <div>
            <div class="small muted">Date</div>
            <input type="date" class="input" id="m-date" value="${esc(existing ? existing.appointmentDate : state.schedDate)}" />
          </div>
        ` : `
          <div>
            <div class="small muted" style="margin-bottom:4px;">Repeat Days</div>
            <div class="row-wrap" id="m-days">
              ${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((d, i) => `
                <button type="button" class="chip ${daysSel.has(i + 1) ? 'active' : ''}" data-day="${i + 1}">${d}</button>
              `).join('')}
            </div>
          </div>
        `}
        <input class="input" id="m-loc" placeholder="Location (optional)" value="${esc(existing ? existing.location : '')}" />
        <input class="input" id="m-notes" placeholder="Notes / gear (optional)" value="${esc(existing ? existing.notes : '')}" />
        <button class="btn btn-primary btn-full" id="m-save">💾 Save</button>
      </div>
    `);

    document.getElementById('m-close').onclick = closeModal;
    document.querySelectorAll('#m-days [data-day]').forEach((b) => {
      b.onclick = () => {
        const d = Number(b.dataset.day);
        if (daysSel.has(d)) daysSel.delete(d); else daysSel.add(d);
        b.classList.toggle('active');
      };
    });

    const parseBtn = document.getElementById('m-parse');
    if (parseBtn) {
      parseBtn.onclick = () => {
        const txt = document.getElementById('m-paste').value.trim();
        if (!txt) return;
        const dateM = txt.match(/(\d{4}-\d{2}-\d{2})/);
        const timeM = txt.match(/(\d{1,2}[:.]\d{2})/);
        if (dateM) document.getElementById('m-date').value = dateM[1];
        if (timeM) document.getElementById('m-time').value = timeM[1].replace('.', ':').padStart(5, '0');
        const firstLine = txt.split('\n')[0].slice(0, 48);
        if (!document.getElementById('m-name').value) document.getElementById('m-name').value = firstLine;
        document.getElementById('m-notes').value = txt.slice(0, 140);
        showToast('Parsed text into fields');
      };
      document.getElementById('m-clear').onclick = () => {
        document.getElementById('m-paste').value = '';
        document.getElementById('m-name').value = '';
        document.getElementById('m-loc').value = '';
        document.getElementById('m-notes').value = '';
      };
    }

    document.getElementById('m-save').onclick = () => {
      const name = document.getElementById('m-name').value.trim();
      if (!name) return showToast('Please enter a title');
      const item = {
        id: existing ? existing.id : S.uid('ac'),
        name,
        icon: isOneTime ? '📌' : '🔁',
        category: isOneTime ? 'appointment' : 'activity',
        isOneTime,
        appointmentDate: isOneTime ? document.getElementById('m-date').value : '',
        daysOfWeek: isOneTime ? [] : Array.from(daysSel),
        startTime: document.getElementById('m-time').value || '17:00',
        location: document.getElementById('m-loc').value.trim(),
        notes: document.getElementById('m-notes').value.trim(),
        assignedTo: document.getElementById('m-assigned').value
      };
      if (existing) {
        const idx = data.scheduleItems.findIndex((x) => x.id === existing.id);
        if (idx >= 0) data.scheduleItems[idx] = item;
      } else {
        data.scheduleItems.push(item);
      }
      if (!data.savedEventTitles.includes(name)) data.savedEventTitles.unshift(name);
      persist();
      closeModal();
      render();
      showToast('Saved to Family Schedule');
    };
  }

  // =========================================================================
  // 3. KIDS DIARY TAB
  // =========================================================================
  function renderDiaryTab(el) {
    const kid = S.getActiveChild(data);
    let entry = kid.diaryEntries.find((d) => d.dateKey === state.diaryDate);
    if (!entry) {
      entry = {
        id: S.uid('d'),
        dateKey: state.diaryDate,
        mood: '😊',
        schoolNote: '',
        kidFeedback: '',
        answers: {}
      };
    }
    const moods = ['😊', '🥳', '😌', '😴', '😕', '😢'];
    const qs = S.defaultDiaryQuestions();

    el.innerHTML = `
      <div class="card">
        <div class="row-between" style="margin-bottom:10px;">
          <button class="btn btn-sm btn-soft" id="d-prev">◀ Prev</button>
          <button class="btn btn-sm btn-primary" id="d-today">Today</button>
          <button class="btn btn-sm btn-soft" id="d-next">Next ▶</button>
        </div>
        <div class="row-between" style="margin-bottom:10px;">
          <strong>📖 ${esc(kid.name)}'s Diary</strong>
          <input type="date" class="input" id="d-date" value="${state.diaryDate}" style="max-width:155px;padding:5px 8px;" />
        </div>

        <div class="section-label">Mood</div>
        <div class="row-wrap" style="margin-bottom:12px;">
          ${moods.map((m) => `<button class="chip ${entry.mood === m ? 'active' : ''}" data-dmood="${m}" style="font-size:1.15rem;">${m}</button>`).join('')}
        </div>

        <div class="section-label">School / Parent Note</div>
        <textarea class="textarea" id="d-school" placeholder="Teacher note or highlights...">${esc(entry.schoolNote)}</textarea>

        <div class="section-label" style="margin-top:10px;">Daily Questions</div>
        <div class="col">
          ${qs.map((q, i) => `
            <div>
              <div class="small bold" style="margin-bottom:3px;">${esc(q)}</div>
              <input class="input" data-dq="${i}" value="${esc((entry.answers && entry.answers[i]) || '')}" placeholder="Answer..." />
            </div>
          `).join('')}
        </div>

        <div class="section-label" style="margin-top:10px;">Kid's Thoughts</div>
        <textarea class="textarea" id="d-kid" placeholder="How was your day?">${esc(entry.kidFeedback)}</textarea>

        <button class="btn btn-primary btn-full" id="d-save" style="margin-top:12px;">💾 Save Diary Page</button>
      </div>
    `;

    document.getElementById('d-prev').onclick = () => { state.diaryDate = S.addDays(state.diaryDate, -1); render(); };
    document.getElementById('d-today').onclick = () => { state.diaryDate = S.todayKey(); render(); };
    document.getElementById('d-next').onclick = () => { state.diaryDate = S.addDays(state.diaryDate, 1); render(); };
    document.getElementById('d-date').onchange = (e) => { if (e.target.value) { state.diaryDate = e.target.value; render(); } };
    el.querySelectorAll('[data-dmood]').forEach((b) => {
      b.onclick = () => { entry.mood = b.dataset.dmood; saveDiaryEntry(kid, entry); render(); };
    });
    document.getElementById('d-save').onclick = () => {
      entry.schoolNote = document.getElementById('d-school').value;
      entry.kidFeedback = document.getElementById('d-kid').value;
      entry.answers = {};
      el.querySelectorAll('[data-dq]').forEach((inp) => { entry.answers[inp.dataset.dq] = inp.value; });
      saveDiaryEntry(kid, entry);
      showToast('Diary page saved!');
    };
  }

  function saveDiaryEntry(kid, entry) {
    const idx = kid.diaryEntries.findIndex((d) => d.dateKey === entry.dateKey);
    if (idx >= 0) kid.diaryEntries[idx] = entry;
    else kid.diaryEntries.push(entry);
    persist();
  }

  // =========================================================================
  // 4. KIDS HEALTH TAB (Graph on top!)
  // =========================================================================
  function renderKidsHealth(el) {
    const kid = S.getActiveChild(data);
    if (!kid.dailyHealth || kid.dailyHealth.dateKey !== S.todayKey()) {
      kid.dailyHealth = { dateKey: S.todayKey(), water: 0, washroom: 0, potty: 0, sleep: 9.5, fruits: 0, activeMin: 30, mood: '😊' };
    }
    const dh = kid.dailyHealth;

    el.innerHTML = `
      <div class="card">
        <h3 class="card-title">📈 ${esc(kid.name)}'s Health Trend</h3>
        ${renderWeightChartSvg(kid.healthRecords)}
      </div>

      <div class="card">
        <h3 class="card-title">❤️ Today's Check-In</h3>
        <div class="grid-2">
          ${counterCard('💧 Water', dh.water + ' cups', 'water')}
          ${counterCard('🥗 Fruit/Veg', dh.fruits + ' srv', 'fruits')}
          ${counterCard('🚽 Washroom', dh.washroom, 'washroom')}
          ${counterCard('💩 Potty', dh.potty, 'potty')}
          ${counterCard('😴 Sleep', dh.sleep + ' h', 'sleep')}
          ${counterCard('🏃 Play', dh.activeMin + ' m', 'activeMin')}
        </div>
      </div>

      <div class="card">
        <h3 class="card-title">⚖️ Log Weight & Height</h3>
        <div class="grid-2">
          <input type="number" step="0.1" class="input" id="kh-weight" placeholder="Weight (kg)" />
          <input type="number" step="0.5" class="input" id="kh-height" placeholder="Height (cm)" />
        </div>
        <button class="btn btn-primary btn-full" id="kh-save" style="margin-top:8px;">+ Save Measurement</button>
      </div>
    `;

    el.querySelectorAll('[data-hinc]').forEach((b) => {
      b.onclick = () => {
        const k = b.dataset.hinc;
        const delta = Number(b.dataset.delta);
        dh[k] = Math.max(0, Number(((dh[k] || 0) + delta).toFixed(1)));
        persist();
        render();
      };
    });

    document.getElementById('kh-save').onclick = () => {
      const w = parseFloat(document.getElementById('kh-weight').value);
      const h = parseFloat(document.getElementById('kh-height').value);
      if (!w) return showToast('Enter weight in kg');
      kid.healthRecords.push({ dateKey: S.todayKey(), weightKg: w, heightCm: h || null });
      persist();
      render();
      showToast('Measurement saved!');
    };
  }

  function counterCard(title, valStr, key) {
    const step = key === 'sleep' ? 0.5 : (key === 'activeMin' ? 10 : 1);
    return `
      <div class="card-soft">
        <div class="small muted">${title}</div>
        <div class="bold" style="font-size:1.1rem;margin:3px 0 6px;">${valStr}</div>
        <div class="row">
          <button class="btn btn-xs btn-soft flex-1" data-hinc="${key}" data-delta="${-step}">−</button>
          <button class="btn btn-xs btn-primary flex-1" data-hinc="${key}" data-delta="${step}">+</button>
        </div>
      </div>
    `;
  }

  function renderWeightChartSvg(records) {
    if (!records || records.length === 0) {
      return `<div class="muted small" style="padding:14px 0;text-align:center;">Log a weight measurement below to see your trend graph.</div>`;
    }
    const pts = records.slice(-8);
    const vals = pts.map((r) => r.weightKg);
    const minV = Math.min(...vals) - 1;
    const maxV = Math.max(...vals) + 1;
    const w = 320, h = 110, pad = 22;
    const coords = pts.map((r, i) => {
      const x = pts.length === 1 ? w / 2 : pad + (i / (pts.length - 1)) * (w - pad * 2);
      const y = h - pad - ((r.weightKg - minV) / Math.max(0.5, maxV - minV)) * (h - pad * 2);
      return { x, y, r };
    });
    const poly = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    return `
      <svg class="chart-svg" viewBox="0 0 ${w} ${h}">
        <polyline fill="none" stroke="var(--primary)" stroke-width="3" stroke-linecap="round" points="${poly}" />
        ${coords.map((c) => `
          <circle cx="${c.x}" cy="${c.y}" r="4.5" fill="var(--primary)" />
          <text x="${c.x}" y="${c.y - 8}" text-anchor="middle" font-size="10" font-weight="700" fill="var(--text)">${c.r.weightKg}kg</text>
          <text x="${c.x}" y="${h - 4}" text-anchor="middle" font-size="9" fill="var(--text-muted)">${c.r.dateKey.slice(5)}</text>
        `).join('')}
      </svg>
    `;
  }

  // =========================================================================
  // 5. KIDS REWARDS TAB
  // =========================================================================
  function renderKidsRewards(el) {
    const kid = S.getActiveChild(data);
    const bal = kid.pointsBalance || 0;
    el.innerHTML = `
      <div class="card" style="text-align:center;">
        <div class="muted small">${esc(kid.name)}'s Star Wallet</div>
        <div style="font-size:2.4rem;font-weight:900;color:var(--primary);margin:4px 0;">⭐ ${fmtPts(bal)}</div>
        <div class="row" style="justify-content:center;">
          <button class="btn btn-sm btn-green" id="rw-add5">+5 ⭐ Bonus</button>
        </div>
      </div>

      <div class="card">
        <div class="row-between" style="margin-bottom:8px;">
          <h3 class="card-title" style="margin:0;">🎁 Wish List Shop</h3>
          <button class="btn btn-xs btn-primary" id="rw-add-new">+ Add Reward</button>
        </div>
        <div class="col">
          ${data.rewardShopItems.map((rw) => {
            const pct = Math.min(100, Math.round((bal / rw.pointsCost) * 100));
            const canBuy = bal >= rw.pointsCost;
            return `
              <div class="card-soft">
                <div class="row-between">
                  <div class="bold">${esc(rw.emoji)} ${esc(rw.title)}</div>
                  <div class="row">
                    <button class="btn btn-xs ${canBuy ? 'btn-primary' : 'btn-soft'}" data-redeem="${rw.id}" ${canBuy ? '' : 'disabled'}>
                      ${rw.pointsCost} ⭐
                    </button>
                    <button class="btn btn-xs btn-soft" data-del-rw="${rw.id}">✕</button>
                  </div>
                </div>
                <div class="progress-track" style="margin-top:6px;"><div class="progress-fill" style="width:${pct}%"></div></div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    document.getElementById('rw-add-new').onclick = () => {
      openModal(`
        <div class="row-between" style="margin-bottom:10px;">
          <h3 style="margin:0;">+ Add Reward Item</h3>
          <button class="btn btn-xs btn-soft" id="rwa-close">✕</button>
        </div>
        <div class="col">
          <input class="input" id="rwa-title" placeholder="Reward title (e.g. Ice Cream Trip)" />
          <div class="grid-2">
            <input class="input" id="rwa-emoji" value="🎁" placeholder="Emoji" />
            <input type="number" class="input" id="rwa-cost" value="40" placeholder="Star cost" />
          </div>
          <button class="btn btn-primary btn-full" id="rwa-save">Save Reward</button>
        </div>
      `);
      document.getElementById('rwa-close').onclick = closeModal;
      document.getElementById('rwa-save').onclick = () => {
        const title = document.getElementById('rwa-title').value.trim();
        if (!title) return;
        data.rewardShopItems.push({
          id: S.uid('rw'),
          title,
          emoji: document.getElementById('rwa-emoji').value.trim() || '🎁',
          pointsCost: Math.max(5, parseInt(document.getElementById('rwa-cost').value, 10) || 40)
        });
        persist(); closeModal(); render(); showToast('Reward added!');
      };
    };
    el.querySelectorAll('[data-del-rw]').forEach((b) => {
      b.onclick = () => {
        data.rewardShopItems = data.rewardShopItems.filter((x) => x.id !== b.dataset.delRw);
        persist(); render(); showToast('Reward removed');
      };
    });

    document.getElementById('rw-add5').onclick = () => {
      kid.pointsBalance = bal + 5;
      persist();
      render();
      showToast('+5 ⭐ Bonus added!');
    };
    el.querySelectorAll('[data-redeem]').forEach((b) => {
      b.onclick = () => {
        const rw = data.rewardShopItems.find((x) => x.id === b.dataset.redeem);
        if (!rw || bal < rw.pointsCost) return;
        kid.pointsBalance = bal - rw.pointsCost;
        kid.redeems = kid.redeems || [];
        kid.redeems.unshift({ dateKey: S.todayKey(), title: rw.title, cost: rw.pointsCost });
        persist();
        render();
        showToast(`🎉 Redeemed ${rw.title}!`);
      };
    });
  }

  // =========================================================================
  // 6. PARENTS ACTIVITIES TAB (Household Chores Tracker)
  // =========================================================================
  function renderParentsActivities(el) {
    const p1 = data.parentSync.parent1Name || 'Dad';
    const p2 = data.parentSync.parent2Name || 'Mom';
    const activeKey = data.parentSync.activeParentKey || 'p1';
    const activeName = activeKey === 'p2' ? p2 : p1;

    const q = state.choreSearch.trim().toLowerCase();
    const filtered = data.parentChoreCatalog.filter((c) =>
      !q || c.name.toLowerCase().includes(q) || c.category.toLowerCase().includes(q)
    );

    const dayLogs = data.parentChoreLogs.filter((l) => l.dateKey === state.choreDate);
    const dadLogs = dayLogs.filter((l) => l.parentKey === 'p1');
    const momLogs = dayLogs.filter((l) => l.parentKey === 'p2');
    const dadPts = dadLogs.reduce((s, l) => s + l.pointsEarned, 0);
    const momPts = momLogs.reduce((s, l) => s + l.pointsEarned, 0);

    el.innerHTML = `
      <div class="card">
        <div class="row-between" style="margin-bottom:8px;">
          <h3 class="card-title" style="margin:0;">🧹 Household Activities</h3>
          <span class="badge ${activeKey === 'p2' ? 'badge-mom' : 'badge-dad'}">Logging as ${esc(activeName)}</span>
        </div>

        <!-- Native Popup Calendar Date Picker (no manual text typing) -->
        <div class="row-between" style="margin-bottom:10px;gap:6px;">
          <button class="btn btn-sm btn-soft" id="ch-prev-day">◀</button>
          <input type="date" class="input" id="ch-date" value="${state.choreDate}" style="flex:1;text-align:center;font-weight:700;" />
          <button class="btn btn-sm btn-soft" id="ch-today">Today</button>
          <button class="btn btn-sm btn-soft" id="ch-next-day">▶</button>
        </div>

        <!-- Searchable Long List (No Dropdowns!) -->
        <div class="row" style="margin-bottom:8px;">
          <input class="input flex-1" id="ch-search" placeholder="🔍 Search chores (cook, clothes, dishes, vacuum, kids...)" value="${esc(state.choreSearch)}" />
          ${state.choreSearch ? `<button class="btn btn-sm btn-soft" id="ch-clear-search">✕</button>` : ''}
        </div>

        <div class="row-between">
          <button class="btn btn-xs ${state.choreEditPts ? 'btn-primary' : 'btn-soft'}" id="ch-toggle-pts">⚖️ ${state.choreEditPts ? 'Done Editing Pts' : 'Edit Pts'}</button>
          <button class="btn btn-xs btn-soft" id="ch-add-custom">+ Add Custom</button>
        </div>
      </div>

      <!-- Side-by-Side Done Queues for Selected Date -->
      <div class="card">
        <div class="row-between" style="margin-bottom:8px;">
          <h3 class="card-title" style="margin:0;">✅ Done Queue · ${state.choreDate}</h3>
        </div>
        <div class="grid-2">
          <div class="card-soft" style="border-color:color-mix(in srgb, var(--dad) 35%, var(--border));">
            <div class="row-between" style="margin-bottom:6px;">
              <strong style="color:var(--dad);">👨 ${esc(p1)}</strong>
              <span class="badge badge-dad">${fmtPts(dadPts)} pts</span>
            </div>
            ${dadLogs.length ? dadLogs.map((l) => renderDoneQueueItem(l)).join('') : `<div class="muted small">None yet</div>`}
          </div>
          <div class="card-soft" style="border-color:color-mix(in srgb, var(--mom) 35%, var(--border));">
            <div class="row-between" style="margin-bottom:6px;">
              <strong style="color:var(--mom);">👩 ${esc(p2)}</strong>
              <span class="badge badge-mom">${fmtPts(momPts)} pts</span>
            </div>
            ${momLogs.length ? momLogs.map((l) => renderDoneQueueItem(l)).join('') : `<div class="muted small">None yet</div>`}
          </div>
        </div>
      </div>

      <!-- Long Searchable Catalog -->
      <div class="col">
        ${filtered.map((ch) => `
          <div class="chore-card">
            <div class="row-between">
              <div class="row flex-1">
                <span style="font-size:1.3rem;">${esc(ch.emoji)}</span>
                <div class="flex-1">
                  <div class="bold">${esc(ch.name)}</div>
                  <div class="muted small">${esc(ch.category)} · <strong>${fmtPts(ch.points)} pts</strong></div>
                </div>
              </div>
              ${state.choreEditPts ? `
                <div class="row">
                  <button class="btn btn-xs btn-soft" data-ch-pts="${ch.id}" data-delta="-0.5">−</button>
                  <span class="bold small">${fmtPts(ch.points)}</span>
                  <button class="btn btn-xs btn-soft" data-ch-pts="${ch.id}" data-delta="0.5">+</button>
                </div>
              ` : ''}
            </div>
            <div class="row-wrap">
              <button class="btn btn-xs ${activeKey === 'p2' ? 'btn-mom' : 'btn-dad'} flex-1" data-log-chore="${ch.id}" data-mode="full">
                ✅ Done (${fmtPts(ch.points)})
              </button>
              <button class="btn btn-xs btn-soft flex-1" data-log-chore="${ch.id}" data-mode="helped">
                🤝 Helped (${fmtPts(ch.points / 2)} ea)
              </button>
              <button class="btn btn-xs btn-soft flex-1" data-log-chore="${ch.id}" data-mode="kids_only">
                👦 Kids (${fmtPts(ch.points / 2)})
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    document.getElementById('ch-prev-day').onclick = () => { state.choreDate = S.addDays(state.choreDate, -1); render(); };
    document.getElementById('ch-today').onclick = () => { state.choreDate = S.todayKey(); render(); };
    document.getElementById('ch-next-day').onclick = () => { state.choreDate = S.addDays(state.choreDate, 1); render(); };
    document.getElementById('ch-date').onchange = (e) => { if (e.target.value) { state.choreDate = e.target.value; render(); } };

    const sInp = document.getElementById('ch-search');
    sInp.oninput = () => {
      state.choreSearch = sInp.value;
      const pos = sInp.selectionStart;
      render();
      const again = document.getElementById('ch-search');
      if (again) { again.focus(); again.setSelectionRange(pos, pos); }
    };
    const clr = document.getElementById('ch-clear-search');
    if (clr) clr.onclick = () => { state.choreSearch = ''; render(); };

    document.getElementById('ch-toggle-pts').onclick = () => { state.choreEditPts = !state.choreEditPts; render(); };
    document.getElementById('ch-add-custom').onclick = openAddCustomChoreModal;

    el.querySelectorAll('[data-ch-pts]').forEach((b) => {
      b.onclick = () => {
        const ch = data.parentChoreCatalog.find((x) => x.id === b.dataset.chPts);
        if (!ch) return;
        ch.points = Math.max(0.5, Number((ch.points + Number(b.dataset.delta)).toFixed(1)));
        persist();
        render();
      };
    });

    el.querySelectorAll('[data-log-chore]').forEach((b) => {
      b.onclick = () => {
        const ch = data.parentChoreCatalog.find((x) => x.id === b.dataset.logChore);
        if (!ch) return;
        const mode = b.dataset.mode;
        if (mode === 'helped') {
          const half = Number((ch.points / 2).toFixed(2));
          data.parentChoreLogs.unshift(
            { id: S.uid('cl'), choreId: ch.id, choreName: ch.name, choreEmoji: ch.emoji, category: ch.category, dateKey: state.choreDate, parentKey: 'p1', pointsEarned: half, shareMode: 'helped', timestamp: Date.now() },
            { id: S.uid('cl'), choreId: ch.id, choreName: ch.name, choreEmoji: ch.emoji, category: ch.category, dateKey: state.choreDate, parentKey: 'p2', pointsEarned: half, shareMode: 'helped', timestamp: Date.now() }
          );
          showToast(`🤝 Split ${fmtPts(half)} pts each for ${ch.name}`);
        } else {
          const pts = mode === 'kids_only' ? Number((ch.points / 2).toFixed(2)) : ch.points;
          data.parentChoreLogs.unshift({
            id: S.uid('cl'), choreId: ch.id, choreName: ch.name, choreEmoji: ch.emoji, category: ch.category,
            dateKey: state.choreDate, parentKey: activeKey, pointsEarned: pts, shareMode: mode, timestamp: Date.now()
          });
          showToast(`✅ +${fmtPts(pts)} pts to ${activeName} (${ch.name})`);
        }
        persist();
        render();
      };
    });

    el.querySelectorAll('[data-del-log]').forEach((b) => {
      b.onclick = () => {
        data.parentChoreLogs = data.parentChoreLogs.filter((l) => l.id !== b.dataset.delLog);
        persist();
        render();
        showToast('Removed from Done Queue');
      };
    });
  }

  function renderDoneQueueItem(l) {
    const tag = l.shareMode === 'helped' ? '🤝' : (l.shareMode === 'kids_only' ? '👦' : '');
    return `
      <div class="row-between small" style="padding:4px 0;border-bottom:1px solid var(--border);">
        <span class="flex-1">${esc(l.choreEmoji)} ${esc(l.choreName)} ${tag} <strong>+${fmtPts(l.pointsEarned)}</strong></span>
        <button class="btn btn-xs btn-soft" data-del-log="${l.id}" style="padding:2px 6px;">✕</button>
      </div>
    `;
  }

  function openAddCustomChoreModal() {
    openModal(`
      <div class="row-between" style="margin-bottom:10px;">
        <h3 style="margin:0;">+ Add Custom Activity</h3>
        <button class="btn btn-xs btn-soft" id="mc-close">✕</button>
      </div>
      <div class="col">
        <input class="input" id="mc-name" placeholder="Activity name (e.g. Water Plants)" />
        <div class="grid-2">
          <input class="input" id="mc-emoji" value="✨" placeholder="Emoji" />
          <input type="number" step="0.5" class="input" id="mc-pts" value="3" placeholder="Points" />
        </div>
        <select class="select" id="mc-cat">
          <option>Meals & Kitchen</option>
          <option>Clothes & Laundry</option>
          <option>Cleaning & Home</option>
          <option>Kids & School</option>
          <option>Grocery & Errands</option>
        </select>
        <button class="btn btn-primary btn-full" id="mc-save">Save Activity</button>
      </div>
    `);
    document.getElementById('mc-close').onclick = closeModal;
    document.getElementById('mc-save').onclick = () => {
      const name = document.getElementById('mc-name').value.trim();
      if (!name) return showToast('Enter an activity name');
      data.parentChoreCatalog.unshift({
        id: S.uid('ch'),
        name,
        emoji: document.getElementById('mc-emoji').value.trim() || '✨',
        category: document.getElementById('mc-cat').value,
        points: Math.max(0.5, parseFloat(document.getElementById('mc-pts').value) || 3),
        isCustom: true
      });
      persist();
      closeModal();
      render();
      showToast('Custom activity added!');
    };
  }

  // =========================================================================
  // 7. PARENTS DASHBOARD TAB (Productivity Analytics & Monthly Winner)
  // =========================================================================
  function renderParentsDashboard(el) {
    const p1 = data.parentSync.parent1Name || 'Dad';
    const p2 = data.parentSync.parent2Name || 'Mom';

    const monthLogs = data.parentChoreLogs.filter((l) => l.dateKey.startsWith(state.dashMonth));
    const p1Pts = monthLogs.filter((l) => l.parentKey === 'p1').reduce((s, l) => s + l.pointsEarned, 0);
    const p2Pts = monthLogs.filter((l) => l.parentKey === 'p2').reduce((s, l) => s + l.pointsEarned, 0);
    const totalPts = p1Pts + p2Pts;
    const p1Pct = totalPts > 0 ? Math.round((p1Pts / totalPts) * 100) : 50;
    const p2Pct = totalPts > 0 ? 100 - p1Pct : 50;

    let winnerText = 'No activities logged this month yet';
    if (totalPts > 0) {
      if (p1Pts > p2Pts) winnerText = `🏆 Winner: ${p1} (${p1Pct}% · ${fmtPts(p1Pts)} pts)`;
      else if (p2Pts > p1Pts) winnerText = `🏆 Winner: ${p2} (${p2Pct}% · ${fmtPts(p2Pts)} pts)`;
      else winnerText = `🤝 It's a Tie! (50% / 50% · ${fmtPts(p1Pts)} pts each)`;
    }

    // 6-Month History
    const [yr, mo] = state.dashMonth.split('-').map(Number);
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(yr, mo - 1 - i, 1);
      const mk = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const lbl = d.toLocaleDateString([], { month: 'short' });
      const mls = data.parentChoreLogs.filter((l) => l.dateKey.startsWith(mk));
      const d1 = mls.filter((l) => l.parentKey === 'p1').reduce((s, l) => s + l.pointsEarned, 0);
      const d2 = mls.filter((l) => l.parentKey === 'p2').reduce((s, l) => s + l.pointsEarned, 0);
      const tot = d1 + d2;
      months.push({
        mk, lbl, d1, d2, tot,
        pct1: tot > 0 ? Math.round((d1 / tot) * 100) : 0,
        pct2: tot > 0 ? Math.round((d2 / tot) * 100) : 0
      });
    }

    // Activity-by-Activity Breakdown
    const scopeLogs = state.dashBreakdownScope === 'month' ? monthLogs : data.parentChoreLogs;
    const byChore = {};
    scopeLogs.forEach((l) => {
      if (!byChore[l.choreId]) byChore[l.choreId] = { name: l.choreName, emoji: l.choreEmoji, p1: 0, p2: 0 };
      if (l.parentKey === 'p1') byChore[l.choreId].p1 += l.pointsEarned;
      else byChore[l.choreId].p2 += l.pointsEarned;
    });
    const breakdownList = Object.values(byChore).sort((a, b) => (b.p1 + b.p2) - (a.p1 + a.p2));
    const focusDad = breakdownList.filter((x) => x.p1 < x.p2).sort((a, b) => (b.p2 - b.p1) - (a.p2 - a.p1)).slice(0, 3);
    const focusMom = breakdownList.filter((x) => x.p2 < x.p1).sort((a, b) => (b.p1 - b.p2) - (a.p1 - a.p2)).slice(0, 3);

    el.innerHTML = `
      <div class="card">
        <div class="row-between" style="margin-bottom:10px;">
          <button class="btn btn-sm btn-soft" id="dm-prev">◀</button>
          <input type="month" class="input" id="dm-pick" value="${state.dashMonth}" style="max-width:170px;text-align:center;font-weight:700;" />
          <button class="btn btn-sm btn-soft" id="dm-next">▶</button>
        </div>

        <div class="card-soft" style="text-align:center;margin-bottom:10px;background:var(--amber-soft);border-color:#FCD34D;">
          <div class="bold" style="font-size:1.05rem;">${esc(winnerText)}</div>
          <div class="small muted" style="margin-top:2px;">Total Home Effort: ${fmtPts(totalPts)} pts</div>
        </div>

        <div class="row-between small bold" style="margin-bottom:4px;">
          <span style="color:var(--dad);">👨 ${esc(p1)}: ${p1Pct}% (${fmtPts(p1Pts)} pts)</span>
          <span style="color:var(--mom);">👩 ${esc(p2)}: ${p2Pct}% (${fmtPts(p2Pts)} pts)</span>
        </div>
        <div class="split-bar">
          <div class="split-dad" style="width:${p1Pct}%"></div>
          <div class="split-mom" style="width:${p2Pct}%"></div>
        </div>
      </div>

      <!-- 6-Month Unified % Bar Chart -->
      <div class="card">
        <h3 class="card-title">📈 Month-Wise Work Completed %</h3>
        <div class="chart-box">
          ${renderSixMonthChartSvg(months, p1, p2)}
        </div>
      </div>

      <!-- Focus Areas -->
      <div class="grid-2">
        <div class="card">
          <div class="bold small" style="color:var(--dad);margin-bottom:6px;">🎯 Focus for ${esc(p1)} (Done Less)</div>
          ${focusDad.length ? focusDad.map((f) => `<div class="small" style="margin-bottom:4px;">${esc(f.emoji)} ${esc(f.name)} <span class="muted">(${fmtPts(f.p1)} vs ${fmtPts(f.p2)})</span></div>`).join('') : `<div class="muted small">All balanced!</div>`}
        </div>
        <div class="card">
          <div class="bold small" style="color:var(--mom);margin-bottom:6px;">🎯 Focus for ${esc(p2)} (Done Less)</div>
          ${focusMom.length ? focusMom.map((f) => `<div class="small" style="margin-bottom:4px;">${esc(f.emoji)} ${esc(f.name)} <span class="muted">(${fmtPts(f.p2)} vs ${fmtPts(f.p1)})</span></div>`).join('') : `<div class="muted small">All balanced!</div>`}
        </div>
      </div>

      <!-- Activity-by-Activity Breakdown -->
      <div class="card">
        <div class="row-between" style="margin-bottom:10px;">
          <h3 class="card-title" style="margin:0;">⚖️ Activity Breakdown</h3>
          <div class="row">
            <button class="chip ${state.dashBreakdownScope === 'month' ? 'active' : ''}" data-bscope="month">This Month</button>
            <button class="chip ${state.dashBreakdownScope === 'all' ? 'active' : ''}" data-bscope="all">All Time</button>
          </div>
        </div>
        <div class="col">
          ${breakdownList.length ? breakdownList.map((b) => {
            const tot = b.p1 + b.p2;
            const w1 = Math.round((b.p1 / tot) * 100);
            const w2 = 100 - w1;
            return `
              <div>
                <div class="row-between small" style="margin-bottom:3px;">
                  <span class="bold">${esc(b.emoji)} ${esc(b.name)}</span>
                  <span class="muted">${esc(p1)} ${fmtPts(b.p1)} · ${esc(p2)} ${fmtPts(b.p2)}</span>
                </div>
                <div class="split-bar" style="height:10px;">
                  <div class="split-dad" style="width:${w1}%"></div>
                  <div class="split-mom" style="width:${w2}%"></div>
                </div>
              </div>
            `;
          }).join('') : `<div class="muted small" style="text-align:center;padding:12px;">Log chores in the Activities tab to see who does which activity more!</div>`}
        </div>
      </div>
    `;

    document.getElementById('dm-prev').onclick = () => shiftDashMonth(-1);
    document.getElementById('dm-next').onclick = () => shiftDashMonth(1);
    document.getElementById('dm-pick').onchange = (e) => { if (e.target.value) { state.dashMonth = e.target.value; render(); } };
    el.querySelectorAll('[data-bscope]').forEach((b) => { b.onclick = () => { state.dashBreakdownScope = b.dataset.bscope; render(); }; });
  }

  function shiftDashMonth(delta) {
    const [y, m] = state.dashMonth.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    state.dashMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    render();
  }

  function renderSixMonthChartSvg(months, p1, p2) {
    const w = 340, h = 150, topPad = 24, botPad = 26, barW = 16;
    const usableH = h - topPad - botPad;
    const colW = w / months.length;
    return `
      <svg class="chart-svg" viewBox="0 0 ${w} ${h}">
        ${months.map((m, i) => {
          const cx = i * colW + colW / 2;
          const h1 = (m.pct1 / 100) * usableH;
          const h2 = (m.pct2 / 100) * usableH;
          const y1 = h - botPad - h1;
          const y2 = h - botPad - h2;
          const crown = m.tot > 0 ? (m.d1 > m.d2 ? '👑' : (m.d2 > m.d1 ? '👑' : '🤝')) : '';
          const crownX = m.d1 > m.d2 ? cx - barW / 2 - 2 : (m.d2 > m.d1 ? cx + barW / 2 + 2 : cx);
          return `
            <rect x="${cx - barW - 2}" y="${y1}" width="${barW}" height="${Math.max(2, h1)}" rx="4" fill="var(--dad)" />
            <rect x="${cx + 2}" y="${y2}" width="${barW}" height="${Math.max(2, h2)}" rx="4" fill="var(--mom)" />
            ${crown ? `<text x="${crownX}" y="${Math.min(y1, y2) - 6}" text-anchor="middle" font-size="11">${crown}</text>` : ''}
            <text x="${cx}" y="${h - 8}" text-anchor="middle" font-size="10" font-weight="700" fill="var(--text-muted)">${m.lbl}</text>
          `;
        }).join('')}
      </svg>
      <div class="row" style="justify-content:center;gap:16px;margin-top:4px;font-size:.78rem;">
        <span style="color:var(--dad);font-weight:700;">■ ${esc(p1)}</span>
        <span style="color:var(--mom);font-weight:700;">■ ${esc(p2)}</span>
      </div>
    `;
  }

  // =========================================================================
  // 8. GROCERY+ & FAMILY HUB TAB (Grocery | Meal Plan | School Pickups | Packing)
  // =========================================================================
  function renderGroceryTab(el) {
    const subNav = `
      <div class="chip-row" style="margin-bottom:2px;">
        <button class="chip ${state.grocerySubTab === 'list' ? 'active' : ''}" data-gsub="list">🛒 Grocery</button>
        <button class="chip ${state.grocerySubTab === 'meals' ? 'active' : ''}" data-gsub="meals">🍽️ Meal Plan</button>
        <button class="chip ${state.grocerySubTab === 'school' ? 'active' : ''}" data-gsub="school">🏫 Pickups</button>
        <button class="chip ${state.grocerySubTab === 'packing' ? 'active' : ''}" data-gsub="packing">🧳 Packing</button>
      </div>
    `;

    if (state.grocerySubTab === 'meals') {
      renderMealPlanSubTab(el, subNav);
      return;
    }
    if (state.grocerySubTab === 'school') {
      renderSchoolHubSubTab(el, subNav);
      return;
    }
    if (state.grocerySubTab === 'packing') {
      renderPackingSubTab(el, subNav);
      return;
    }

    const stores = ['All', 'Supermarket', 'Fresh Market', 'Specialty Store', 'Pharmacy'];
    const q = state.grocerySearch.trim().toLowerCase();
    const matches = (it) =>
      (state.groceryFilterStore === 'All' || it.storeName === state.groceryFilterStore) &&
      (!q || it.name.toLowerCase().includes(q) || it.category.toLowerCase().includes(q));

    const toBuy = data.groceryItems.filter((it) => it.inBuyList && matches(it));
    const common = data.groceryItems.filter((it) => !it.inBuyList && matches(it));
    const boughtCount = data.groceryItems.filter((it) => it.inBuyList && it.isBought).length;

    el.innerHTML = `
      ${subNav}
      <div class="card">
        <div class="row-between" style="margin-bottom:8px;">
          <h3 class="card-title" style="margin:0;">🛒 Grocery List</h3>
          <button class="btn btn-xs btn-primary" id="gr-add">+ Add Item</button>
        </div>
        <input class="input" id="gr-search" placeholder="🔍 Search groceries..." value="${esc(state.grocerySearch)}" style="margin-bottom:8px;" />
        <div class="chip-row">
          ${stores.map((s) => `<button class="chip ${state.groceryFilterStore === s ? 'active' : ''}" data-gstore="${s}">${s}</button>`).join('')}
        </div>
      </div>

      <div class="card">
        <div class="row-between" style="margin-bottom:8px;">
          <h3 class="card-title" style="margin:0;">🛍️ To-Buy List (${toBuy.length})</h3>
          ${boughtCount ? `<button class="btn btn-xs btn-danger" id="gr-clear-bought">Clear Bought (${boughtCount})</button>` : ''}
        </div>
        <div class="col">
          ${toBuy.length ? toBuy.map((it) => `
            <div class="list-item" style="${it.isBought ? 'opacity:.55;' : ''}">
              <label class="row flex-1" style="cursor:pointer;">
                <input type="checkbox" ${it.isBought ? 'checked' : ''} data-gr-bought="${it.id}" />
                <span style="${it.isBought ? 'text-decoration:line-through;' : ''}">${esc(it.emoji)} <strong>${esc(it.name)}</strong> <span class="muted small">(${esc(it.quantity)} · ${esc(it.storeName)})</span></span>
              </label>
              <button class="btn btn-xs btn-soft" data-gr-unbuy="${it.id}">↩</button>
            </div>
          `).join('') : `<div class="muted small">Your shopping cart is empty. Check items from the Common List below!</div>`}
        </div>
      </div>

      <div class="card">
        <h3 class="card-title">📋 Common Household Staples (${common.length})</h3>
        <div class="muted small" style="margin-bottom:8px;">Check any item to move it straight to your To-Buy List</div>
        <div class="col">
          ${common.map((it) => `
            <div class="list-item">
              <label class="row flex-1" style="cursor:pointer;">
                <input type="checkbox" data-gr-move="${it.id}" />
                <span>${esc(it.emoji)} ${esc(it.name)} <span class="muted small">· ${esc(it.storeName)}</span></span>
              </label>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    el.querySelectorAll('[data-gsub]').forEach((b) => { b.onclick = () => { state.grocerySubTab = b.dataset.gsub; render(); }; });
    const gs = document.getElementById('gr-search');
    gs.oninput = () => {
      state.grocerySearch = gs.value;
      const pos = gs.selectionStart;
      render();
      const ag = document.getElementById('gr-search');
      if (ag) { ag.focus(); ag.setSelectionRange(pos, pos); }
    };
    el.querySelectorAll('[data-gstore]').forEach((b) => { b.onclick = () => { state.groceryFilterStore = b.dataset.gstore; render(); }; });
    el.querySelectorAll('[data-gr-move]').forEach((cb) => {
      cb.onchange = () => {
        const it = data.groceryItems.find((x) => x.id === cb.dataset.grMove);
        if (it) { it.inBuyList = true; it.isBought = false; persist(); render(); }
      };
    });
    el.querySelectorAll('[data-gr-bought]').forEach((cb) => {
      cb.onchange = () => {
        const it = data.groceryItems.find((x) => x.id === cb.dataset.grBought);
        if (it) { it.isBought = cb.checked; persist(); render(); }
      };
    });
    el.querySelectorAll('[data-gr-unbuy]').forEach((b) => {
      b.onclick = () => {
        const it = data.groceryItems.find((x) => x.id === b.dataset.grUnbuy);
        if (it) { it.inBuyList = false; it.isBought = false; persist(); render(); }
      };
    });
    const clrB = document.getElementById('gr-clear-bought');
    if (clrB) {
      clrB.onclick = () => {
        data.groceryItems.forEach((it) => { if (it.isBought) { it.inBuyList = false; it.isBought = false; } });
        persist();
        render();
        showToast('Cleared bought items!');
      };
    }
    document.getElementById('gr-add').onclick = openAddGroceryModal;
  }

  function renderMealPlanSubTab(el, subNav) {
    el.innerHTML = `
      ${subNav}
      <div class="card">
        <h3 class="card-title">🍽️ Weekly Family Meal Planner</h3>
        <div class="muted small" style="margin-bottom:10px;">Tap any meal to edit, or push ingredients directly to your Grocery To-Buy list.</div>
        <div class="col">
          ${data.weeklyMealPlan.map((mp, idx) => `
            <div class="card-soft">
              <div class="row-between" style="margin-bottom:6px;">
                <strong>${esc(mp.day)}</strong>
                <div class="row">
                  <button class="btn btn-xs btn-soft" data-mp-edit="${idx}">✏️ Edit</button>
                  <button class="btn btn-xs btn-primary" data-mp-push="${idx}">🛒 +Groceries</button>
                </div>
              </div>
              <div class="small">🌅 <strong>Breakfast:</strong> ${esc(mp.breakfast)}</div>
              <div class="small">☀️ <strong>Lunch:</strong> ${esc(mp.lunch)}</div>
              <div class="small">🌙 <strong>Dinner:</strong> ${esc(mp.dinner)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
    el.querySelectorAll('[data-gsub]').forEach((b) => { b.onclick = () => { state.grocerySubTab = b.dataset.gsub; render(); }; });
    el.querySelectorAll('[data-mp-push]').forEach((b) => {
      b.onclick = () => {
        const mp = data.weeklyMealPlan[Number(b.dataset.mpPush)];
        let added = 0;
        (mp.ingredients || []).forEach((kw) => {
          const match = data.groceryItems.find((g) => g.name.toLowerCase().includes(kw.toLowerCase()));
          if (match) { match.inBuyList = true; match.isBought = false; added++; }
        });
        persist();
        showToast(`🛒 Added ${added} items for ${mp.day} to To-Buy List!`);
      };
    });
    el.querySelectorAll('[data-mp-edit]').forEach((b) => {
      b.onclick = () => {
        const idx = Number(b.dataset.mpEdit);
        const mp = data.weeklyMealPlan[idx];
        openModal(`
          <div class="row-between" style="margin-bottom:10px;">
            <h3 style="margin:0;">✏️ ${esc(mp.day)} Meals</h3>
            <button class="btn btn-xs btn-soft" id="mpm-close">✕</button>
          </div>
          <div class="col">
            <input class="input" id="mpm-b" value="${esc(mp.breakfast)}" placeholder="Breakfast" />
            <input class="input" id="mpm-l" value="${esc(mp.lunch)}" placeholder="Lunch" />
            <input class="input" id="mpm-d" value="${esc(mp.dinner)}" placeholder="Dinner" />
            <button class="btn btn-primary btn-full" id="mpm-save">Save Meals</button>
          </div>
        `);
        document.getElementById('mpm-close').onclick = closeModal;
        document.getElementById('mpm-save').onclick = () => {
          mp.breakfast = document.getElementById('mpm-b').value.trim();
          mp.lunch = document.getElementById('mpm-l').value.trim();
          mp.dinner = document.getElementById('mpm-d').value.trim();
          persist(); closeModal(); render(); showToast('Meal plan saved!');
        };
      };
    });
  }

  function renderSchoolHubSubTab(el, subNav) {
    const sh = data.schoolHub;
    const p1 = data.parentSync.parent1Name || 'Dad';
    const p2 = data.parentSync.parent2Name || 'Mom';
    el.innerHTML = `
      ${subNav}
      <div class="card">
        <h3 class="card-title">🏫 Weekly School Pickup Plan</h3>
        <div class="col">
          ${sh.pickups.map((pk, idx) => `
            <div class="list-item">
              <strong style="width:42px;">${esc(pk.day)}</strong>
              <input type="time" class="input" data-pk-time="${idx}" value="${esc(pk.time)}" style="max-width:110px;padding:5px 8px;" />
              <select class="select" data-pk-by="${idx}" style="max-width:115px;padding:5px 8px;">
                <option value="${esc(p1)}" ${pk.by === p1 || pk.by === 'Dad' ? 'selected' : ''}>${esc(p1)}</option>
                <option value="${esc(p2)}" ${pk.by === p2 || pk.by === 'Mom' ? 'selected' : ''}>${esc(p2)}</option>
                <option value="Other" ${pk.by === 'Other' ? 'selected' : ''}>Other</option>
              </select>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <div class="row-between" style="margin-bottom:8px;">
          <h3 class="card-title" style="margin:0;">🎒 Excursion / Field Trip Checklist</h3>
          <button class="btn btn-xs btn-soft" id="ex-reset">Reset</button>
        </div>
        <div class="col">
          ${sh.excursionItems.map((item) => {
            const chk = (sh.checkedExcursion || []).includes(item);
            return `
              <label class="list-item" style="cursor:pointer;">
                <span class="row"><input type="checkbox" ${chk ? 'checked' : ''} data-ex-item="${esc(item)}" />
                <span style="${chk ? 'text-decoration:line-through;opacity:.6;' : ''}">${esc(item)}</span></span>
              </label>
            `;
          }).join('')}
        </div>
      </div>
    `;
    el.querySelectorAll('[data-gsub]').forEach((b) => { b.onclick = () => { state.grocerySubTab = b.dataset.gsub; render(); }; });
    el.querySelectorAll('[data-pk-time]').forEach((inp) => {
      inp.onchange = () => { sh.pickups[Number(inp.dataset.pkTime)].time = inp.value; persist(); };
    });
    el.querySelectorAll('[data-pk-by]').forEach((sel) => {
      sel.onchange = () => { sh.pickups[Number(sel.dataset.pkBy)].by = sel.value; persist(); };
    });
    el.querySelectorAll('[data-ex-item]').forEach((cb) => {
      cb.onchange = () => {
        const it = cb.dataset.exItem;
        sh.checkedExcursion = sh.checkedExcursion || [];
        if (cb.checked) { if (!sh.checkedExcursion.includes(it)) sh.checkedExcursion.push(it); }
        else sh.checkedExcursion = sh.checkedExcursion.filter((x) => x !== it);
        persist(); render();
      };
    });
    document.getElementById('ex-reset').onclick = () => { sh.checkedExcursion = []; persist(); render(); };
  }

  function renderPackingSubTab(el, subNav) {
    el.innerHTML = `
      ${subNav}
      ${data.packingChecklists.map((list, lIdx) => `
        <div class="card">
          <div class="row-between" style="margin-bottom:8px;">
            <h3 class="card-title" style="margin:0;">${esc(list.emoji)} ${esc(list.title)}</h3>
            <div class="row">
              <button class="btn btn-xs btn-primary" data-pk-add="${lIdx}">+ Item</button>
              <button class="btn btn-xs btn-soft" data-pk-reset="${lIdx}">Reset</button>
            </div>
          </div>
          <div class="col">
            ${list.items.map((item) => {
              const chk = (list.checked || []).includes(item);
              return `
                <label class="list-item" style="cursor:pointer;">
                  <span class="row"><input type="checkbox" ${chk ? 'checked' : ''} data-pkl="${lIdx}" data-pki="${esc(item)}" />
                  <span style="${chk ? 'text-decoration:line-through;opacity:.6;' : ''}">${esc(item)}</span></span>
                </label>
              `;
            }).join('')}
          </div>
        </div>
      `).join('')}
    `;
    el.querySelectorAll('[data-gsub]').forEach((b) => { b.onclick = () => { state.grocerySubTab = b.dataset.gsub; render(); }; });
    el.querySelectorAll('[data-pkl]').forEach((cb) => {
      cb.onchange = () => {
        const list = data.packingChecklists[Number(cb.dataset.pkl)];
        const item = cb.dataset.pki;
        list.checked = list.checked || [];
        if (cb.checked) { if (!list.checked.includes(item)) list.checked.push(item); }
        else list.checked = list.checked.filter((x) => x !== item);
        persist(); render();
      };
    });
    el.querySelectorAll('[data-pk-reset]').forEach((b) => {
      b.onclick = () => { data.packingChecklists[Number(b.dataset.pkReset)].checked = []; persist(); render(); };
    });
    el.querySelectorAll('[data-pk-add]').forEach((b) => {
      b.onclick = () => {
        const list = data.packingChecklists[Number(b.dataset.pkAdd)];
        const val = prompt('Add item to ' + list.title + ':');
        if (val && val.trim()) { list.items.push(val.trim()); persist(); render(); }
      };
    });
  }

  function openAddGroceryModal() {
    openModal(`
      <div class="row-between" style="margin-bottom:10px;">
        <h3 style="margin:0;">+ Add Grocery Item</h3>
        <button class="btn btn-xs btn-soft" id="mg-close">✕</button>
      </div>
      <div class="col">
        <input class="input" id="mg-name" placeholder="Item name" />
        <div class="grid-2">
          <input class="input" id="mg-qty" value="1" placeholder="Quantity" />
          <select class="select" id="mg-store">
            <option>Supermarket</option><option>Fresh Market</option><option>Specialty Store</option><option>Pharmacy</option>
          </select>
        </div>
        <button class="btn btn-primary btn-full" id="mg-save">Add to Buy List</button>
      </div>
    `);
    document.getElementById('mg-close').onclick = closeModal;
    document.getElementById('mg-save').onclick = () => {
      const name = document.getElementById('mg-name').value.trim();
      if (!name) return;
      data.groceryItems.unshift({
        id: S.uid('gr'),
        name,
        emoji: '🛒',
        category: 'Custom',
        quantity: document.getElementById('mg-qty').value.trim() || '1',
        storeName: document.getElementById('mg-store').value,
        inBuyList: true,
        isBought: false
      });
      persist();
      closeModal();
      render();
      showToast('Added to To-Buy List');
    };
  }

  // =========================================================================
  // 9. PARENTS HEALTH TAB (Separate Dad & Mom + PIN-Locked Mom Cycle Tracker)
  // =========================================================================
  function renderParentsHealth(el) {
    const isMom = data.parentSync.activeParentKey === 'p2';
    const name = isMom ? (data.parentSync.parent2Name || 'Mom') : (data.parentSync.parent1Name || 'Dad');
    const age = S.calcAge(isMom ? data.parentSync.parent2BirthYear : data.parentSync.parent1BirthYear, 35);
    const store = isMom ? data.parent2Health : data.parent1Health;

    if (!store.daily || store.daily.dateKey !== S.todayKey()) {
      store.daily = { dateKey: S.todayKey(), water: 0, sleep: 7.5, activeMin: 30, mood: '😊' };
    }
    const d = store.daily;

    let cycleSection = '';
    if (isMom) {
      if (!state.cycleUnlocked) {
        cycleSection = `
          <div class="card" style="border-color:var(--mom);">
            <h3 class="card-title" style="color:var(--mom);">🔒 ${esc(name)}'s Cycle Tracker (Private)</h3>
            <p class="muted small" style="margin-top:0;">Enter parent PIN to unlock menstrual cycle predictions & logs (default PIN: 1234).</p>
            <div class="row">
              <input type="password" inputmode="numeric" class="input flex-1" id="cyc-pin" placeholder="Enter PIN" />
              <button class="btn btn-mom" id="cyc-unlock">Unlock</button>
            </div>
          </div>
        `;
      } else {
        cycleSection = renderMomCycleHtml(name);
      }
    }

    el.innerHTML = `
      <div class="card">
        <h3 class="card-title">📈 ${esc(name)}'s Weight Trend (${age} yrs)</h3>
        ${renderWeightChartSvg(store.records)}
      </div>

      <div class="card">
        <h3 class="card-title">❤️ ${esc(name)}'s Daily Vitals</h3>
        <div class="grid-3">
          ${counterCard('💧 Water', d.water + ' cups', 'water')}
          ${counterCard('😴 Sleep', d.sleep + ' h', 'sleep')}
          ${counterCard('🏃 Active', d.activeMin + ' m', 'activeMin')}
        </div>
        <div class="row" style="margin-top:10px;">
          <input type="number" step="0.1" class="input flex-1" id="ph-weight" placeholder="Log Weight (kg)" />
          <button class="btn btn-primary" id="ph-save">Save</button>
        </div>
      </div>

      ${cycleSection}
    `;

    el.querySelectorAll('[data-hinc]').forEach((b) => {
      b.onclick = () => {
        const k = b.dataset.hinc;
        d[k] = Math.max(0, Number(((d[k] || 0) + Number(b.dataset.delta)).toFixed(1)));
        persist();
        render();
      };
    });

    document.getElementById('ph-save').onclick = () => {
      const w = parseFloat(document.getElementById('ph-weight').value);
      if (!w) return showToast('Enter weight in kg');
      store.records.push({ dateKey: S.todayKey(), weightKg: w });
      persist();
      render();
      showToast(`${name}'s weight saved!`);
    };

    if (isMom && !state.cycleUnlocked) {
      document.getElementById('cyc-unlock').onclick = () => {
        const pin = document.getElementById('cyc-pin').value.trim();
        if (pin === (data.parentsPin || '1234')) {
          state.cycleUnlocked = true;
          render();
        } else {
          showToast('Incorrect PIN');
        }
      };
    } else if (isMom && state.cycleUnlocked) {
      bindMomCycleEvents(el);
    }
  }

  function renderMomCycleHtml(name) {
    const cfg = data.menstrualConfig;
    const cycleLen = cfg.averageCycleLengthDays || 28;
    const periodLen = cfg.averagePeriodLengthDays || 5;
    let phaseInfo = 'Set your last period start date below for cycle & fertile window predictions.';
    let nextPeriodDate = '';
    if (cfg.lastPeriodStartDate) {
      const diff = Math.floor((S.parseDateKey(S.todayKey()) - S.parseDateKey(cfg.lastPeriodStartDate)) / 86400000);
      const dayInCycle = ((diff % cycleLen) + cycleLen) % cycleLen + 1;
      const daysUntilNext = cycleLen - dayInCycle + 1;
      nextPeriodDate = S.addDays(S.todayKey(), daysUntilNext);
      const phase = dayInCycle <= periodLen ? '🩸 Menstrual Phase'
        : dayInCycle <= Math.max(10, cycleLen - 16) ? '🌱 Follicular Phase'
        : dayInCycle <= cycleLen - 12 ? '💜 Fertile / Ovulation Window'
        : '🌙 Luteal Phase';
      phaseInfo = `<strong>Day ${dayInCycle}</strong> · ${phase} · Next predicted period: <strong>${nextPeriodDate}</strong>`;
    }

    const log = cfg.dayLogs.find((x) => x.dateKey === state.cycleSelectedDate) || { dateKey: state.cycleSelectedDate, flow: 0, symptoms: [] };
    const symptomsList = ['Cramps', 'Headache', 'Fatigue', 'Bloating', 'Mood Swings', 'Backache'];

    return `
      <div class="card" style="border-color:var(--mom);">
        <div class="row-between" style="margin-bottom:8px;">
          <h3 class="card-title" style="margin:0;color:var(--mom);">🌸 ${esc(name)}'s Cycle Tracking</h3>
          <button class="btn btn-xs btn-soft" id="cyc-lock">🔒 Lock</button>
        </div>
        <div class="card-soft small" style="background:var(--mom-soft);margin-bottom:10px;">${phaseInfo}</div>

        <div class="grid-3" style="margin-bottom:10px;">
          <div>
            <div class="small muted">Last Start</div>
            <input type="date" class="input" id="cyc-last" value="${esc(cfg.lastPeriodStartDate)}" style="padding:6px;" />
          </div>
          <div>
            <div class="small muted">Cycle Days</div>
            <input type="number" class="input" id="cyc-len" value="${cycleLen}" style="padding:6px;" />
          </div>
          <div>
            <div class="small muted">Period Days</div>
            <input type="number" class="input" id="cyc-plen" value="${periodLen}" style="padding:6px;" />
          </div>
        </div>

        <div class="section-label">Daily Log · ${state.cycleSelectedDate}</div>
        <input type="date" class="input" id="cyc-log-date" value="${state.cycleSelectedDate}" style="margin-bottom:8px;" />
        <div class="chip-row" style="margin-bottom:8px;">
          ${['None','Spotting','Light','Medium','Heavy'].map((lbl, idx) => `
            <button class="chip mom ${log.flow === idx ? 'active' : ''}" data-cflow="${idx}">${lbl}</button>
          `).join('')}
        </div>
        <div class="row-wrap">
          ${symptomsList.map((sym) => `
            <button class="chip ${log.symptoms.includes(sym) ? 'active' : ''}" data-csym="${sym}">${sym}</button>
          `).join('')}
        </div>
      </div>
    `;
  }

  function bindMomCycleEvents(el) {
    const cfg = data.menstrualConfig;
    document.getElementById('cyc-lock').onclick = () => { state.cycleUnlocked = false; render(); };
    document.getElementById('cyc-last').onchange = (e) => { cfg.lastPeriodStartDate = e.target.value; persist(); render(); };
    document.getElementById('cyc-len').onchange = (e) => { cfg.averageCycleLengthDays = Math.max(20, Number(e.target.value) || 28); persist(); render(); };
    document.getElementById('cyc-plen').onchange = (e) => { cfg.averagePeriodLengthDays = Math.max(2, Number(e.target.value) || 5); persist(); render(); };
    document.getElementById('cyc-log-date').onchange = (e) => { if (e.target.value) { state.cycleSelectedDate = e.target.value; render(); } };

    function upsertLog(fn) {
      let l = cfg.dayLogs.find((x) => x.dateKey === state.cycleSelectedDate);
      if (!l) { l = { dateKey: state.cycleSelectedDate, flow: 0, symptoms: [] }; cfg.dayLogs.push(l); }
      fn(l);
      persist();
      render();
    }
    el.querySelectorAll('[data-cflow]').forEach((b) => {
      b.onclick = () => upsertLog((l) => { l.flow = Number(b.dataset.cflow); });
    });
    el.querySelectorAll('[data-csym]').forEach((b) => {
      b.onclick = () => upsertLog((l) => {
        const s = b.dataset.csym;
        const i = l.symptoms.indexOf(s);
        if (i >= 0) l.symptoms.splice(i, 1); else l.symptoms.push(s);
      });
    });
  }

  // =========================================================================
  // 10. PARENTS SETTINGS & SYNC TAB
  // =========================================================================
  function renderParentsSettings(el) {
    const ps = data.parentSync;
    el.innerHTML = `
      <div class="card">
        <h3 class="card-title">👨‍👩‍👧 Parents & Birth Years</h3>
        <div class="grid-2">
          <div>
            <div class="small muted">Parent 1 Name</div>
            <input class="input" id="set-p1" value="${esc(ps.parent1Name)}" />
          </div>
          <div>
            <div class="small muted">Birth Year (${S.calcAge(ps.parent1BirthYear)} yrs)</div>
            <input type="number" class="input" id="set-p1y" value="${ps.parent1BirthYear}" />
          </div>
          <div>
            <div class="small muted">Parent 2 Name</div>
            <input class="input" id="set-p2" value="${esc(ps.parent2Name)}" />
          </div>
          <div>
            <div class="small muted">Birth Year (${S.calcAge(ps.parent2BirthYear)} yrs)</div>
            <input type="number" class="input" id="set-p2y" value="${ps.parent2BirthYear}" />
          </div>
        </div>
        <div style="margin-top:8px;">
          <div class="small muted">Private Cycle Tracker PIN</div>
          <input class="input" id="set-pin" value="${esc(data.parentsPin || '1234')}" style="max-width:160px;" />
        </div>
        <button class="btn btn-primary btn-full" id="set-save-parents" style="margin-top:10px;">💾 Save Parents</button>
      </div>

      <div class="card">
        <div class="row-between" style="margin-bottom:8px;">
          <h3 class="card-title" style="margin:0;">👦 Kids Profiles & Routine Tasks</h3>
          <button class="btn btn-xs btn-primary" id="set-add-kid">+ Add Kid</button>
        </div>
        <div class="col">
          ${data.children.map((c) => `
            <div class="list-item">
              <div class="row">
                ${c.photo ? `<img class="avatar-sm" src="${c.photo}" />` : `<div class="avatar-sm">${esc(c.avatarEmoji)}</div>`}
                <div>
                  <div class="bold">${esc(c.name)}</div>
                  <div class="muted small">Born ${c.birthYear} (${S.calcAge(c.birthYear)} yrs)</div>
                </div>
              </div>
              <div class="row">
                <button class="btn btn-xs btn-primary" data-kid-edit-tasks="${c.id}">✏️ Tasks</button>
                <label class="btn btn-xs btn-soft" style="cursor:pointer;">
                  📷
                  <input type="file" accept="image/*" data-kid-photo="${c.id}" style="display:none;" />
                </label>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <h3 class="card-title">🎨 Appearance & Font Size</h3>
        <div class="chip-row" style="margin-bottom:10px;">
          ${[['sunshine','☀️ Sunshine'],['ocean','🌊 Ocean'],['forest','🌿 Forest'],['dark','🌙 Dark']].map(([id, lbl]) => `
            <button class="chip ${data.theme === id ? 'active' : ''}" data-theme="${id}">${lbl}</button>
          `).join('')}
        </div>
        <div class="row-between small">
          <span>Font Size: ${Math.round((data.fontScale || 1) * 100)}%</span>
          <div class="row">
            <button class="btn btn-xs btn-soft" id="font-dec">A−</button>
            <button class="btn btn-xs btn-soft" id="font-inc">A+</button>
          </div>
        </div>
      </div>

      <div class="card" style="border-color:var(--green);">
        <h3 class="card-title" style="color:var(--green);">🔒 Privacy & Your Personal Cloud Drive</h3>
        <div class="card-soft small" style="background:var(--green-soft);margin-bottom:10px;">
          <strong>100% Private — Zero Data Saved on This Website:</strong><br/>
          This website has <strong>no server database</strong> and never collects or stores your family's data. Everything stays on your device unless you choose to save/sync it to your own Google Drive, OneDrive, or iPhone storage.
        </div>

        <!-- Personal Drive Folder Shortcuts (stored only on your device) -->
        <div class="col" style="margin-bottom:10px;">
          <div>
            <div class="small bold">📂 Your Google Drive Folder Link (Optional)</div>
            <div class="row" style="margin-top:4px;">
              <input class="input flex-1" id="set-gdrive-url" placeholder="https://drive.google.com/drive/folders/..." value="${esc((data.cloudLinks && data.cloudLinks.googleDriveUrl) || '')}" />
              <button class="btn btn-sm btn-soft" id="set-save-links">Save</button>
            </div>
          </div>
          <div>
            <div class="small bold">☁️ Your OneDrive Folder Link (Optional)</div>
            <input class="input" id="set-onedrive-url" placeholder="https://onedrive.live.com/..." value="${esc((data.cloudLinks && data.cloudLinks.oneDriveUrl) || '')}" style="margin-top:4px;" />
          </div>
          ${(data.cloudLinks && (data.cloudLinks.googleDriveUrl || data.cloudLinks.oneDriveUrl)) ? `
            <div class="row-wrap">
              ${data.cloudLinks.googleDriveUrl ? `<a class="btn btn-sm btn-primary flex-1" href="${esc(data.cloudLinks.googleDriveUrl)}" target="_blank" rel="noopener" style="text-decoration:none;">📂 Open My Google Drive</a>` : ''}
              ${data.cloudLinks.oneDriveUrl ? `<a class="btn btn-sm btn-dad flex-1" href="${esc(data.cloudLinks.oneDriveUrl)}" target="_blank" rel="noopener" style="text-decoration:none;">☁️ Open My OneDrive</a>` : ''}
            </div>
          ` : ''}
        </div>

        <div class="grid-2" style="margin-bottom:8px;">
          <button class="btn btn-primary" id="sync-export">📤 Export / Save Backup</button>
          <button class="btn btn-soft" id="sync-import-btn">📥 Import File (.json)</button>
        </div>
        <input type="file" accept=".json,application/json,text/plain" id="sync-import" style="display:none;" />
        <button class="btn btn-xs btn-soft btn-full" id="sync-paste-btn" style="margin-bottom:10px;">📋 Or Paste Backup JSON Text (Fast — No File Picker)</button>

        <!-- Direct Google Drive Auto-Sync (Optional) -->
        <div class="card-soft small" style="margin-bottom:10px;">
          <div class="bold" style="margin-bottom:4px;">⚡ Direct 1-Tap Google Drive Auto-Sync (Optional)</div>
          <div class="muted" style="margin-bottom:6px;">Connect directly from your browser to a private <code>FamilyApp_Sync.json</code> file in your Google Drive (no server involved). Paste your free Google OAuth Client ID:</div>
          <div class="row" style="margin-bottom:6px;">
            <input class="input flex-1" id="set-gclient-id" placeholder="xxxx.apps.googleusercontent.com" value="${esc((data.cloudLinks && data.cloudLinks.googleClientId) || '')}" />
            <button class="btn btn-sm btn-green" id="btn-gdrive-sync">🔄 Sync Now</button>
          </div>
          ${data.cloudLinks && data.cloudLinks.lastSyncedAt ? `<div class="muted">Last synced: ${new Date(data.cloudLinks.lastSyncedAt).toLocaleString()}</div>` : ''}
        </div>

        <div class="card-soft small" style="line-height:1.5;">
          <div class="bold" style="margin-bottom:4px;">☁️ How to Save & Sync in Your Own Cloud:</div>
          <div>• <strong>Google Drive:</strong> Tap <em>Export / Save Backup</em> → save to your Google Drive folder (or paste your Drive link above for 1-tap access). On the other parent's phone, tap <em>Import & Merge</em> and pick that file from Google Drive.</div>
          <div style="margin-top:4px;">• <strong>Microsoft OneDrive:</strong> Tap <em>Export / Save Backup</em> → <em>Save to Files → OneDrive</em>, then <em>Import & Merge</em> on the other phone.</div>
          <div style="margin-top:4px;">• <strong>iPhone / iCloud Storage:</strong> Data is already saved locally on your iPhone; export to <em>On My iPhone</em> or <em>iCloud Drive</em> anytime.</div>
        </div>
      </div>
    `;

    document.getElementById('set-save-parents').onclick = () => {
      ps.parent1Name = document.getElementById('set-p1').value.trim() || 'Dad';
      ps.parent2Name = document.getElementById('set-p2').value.trim() || 'Mom';
      ps.parent1BirthYear = parseInt(document.getElementById('set-p1y').value, 10) || 1988;
      ps.parent2BirthYear = parseInt(document.getElementById('set-p2y').value, 10) || 1990;
      data.parentsPin = document.getElementById('set-pin').value.trim() || '1234';
      persist();
      render();
      showToast('Parents saved!');
    };

    document.getElementById('set-add-kid').onclick = () => {
      openModal(`
        <div class="row-between" style="margin-bottom:10px;">
          <h3 style="margin:0;">+ Add Kid</h3>
          <button class="btn btn-xs btn-soft" id="mk-close">✕</button>
        </div>
        <div class="col">
          <input class="input" id="mk-name" placeholder="Child's Name" />
          <input type="number" class="input" id="mk-year" value="${S.currentYear() - 5}" placeholder="Birth Year" />
          <input class="input" id="mk-emoji" value="👧" placeholder="Avatar Emoji" />
          <button class="btn btn-primary btn-full" id="mk-save">Add Child</button>
        </div>
      `);
      document.getElementById('mk-close').onclick = closeModal;
      document.getElementById('mk-save').onclick = () => {
        const name = document.getElementById('mk-name').value.trim();
        if (!name) return;
        const c = {
          id: S.uid('kid'),
          name,
          birthYear: parseInt(document.getElementById('mk-year').value, 10) || (S.currentYear() - 5),
          avatarEmoji: document.getElementById('mk-emoji').value.trim() || '👧',
          photo: '',
          weekdayTasks: S.defaultWeekdayTasks(),
          weekendTasks: S.defaultWeekendTasks(),
          eveningTasks: S.defaultEveningTasks(),
          eveningDoneIds: [],
          eveningDateKey: '',
          pointsBalance: 0,
          redeems: [],
          healthRecords: [],
          dailyHealth: { dateKey: S.todayKey(), water: 0, washroom: 0, potty: 0, sleep: 9.5, fruits: 0, activeMin: 30, mood: '😊' },
          diaryEntries: []
        };
        data.children.push(c);
        data.selectedChildId = c.id;
        persist();
        closeModal();
        render();
        showToast(`Added ${name}!`);
      };
    };

    el.querySelectorAll('[data-kid-edit-tasks]').forEach((b) => {
      b.onclick = () => {
        data.selectedChildId = b.dataset.kidEditTasks;
        state.viewMode = 'kids';
        state.kidsTab = 'routine';
        state.editTasksMode = true;
        persist();
        render();
        showToast('Editing routine tasks — tap + Add Task or ✏️');
      };
    });

    el.querySelectorAll('[data-kid-photo]').forEach((inp) => {
      inp.onchange = async () => {
        const file = inp.files && inp.files[0];
        if (!file) return;
        const kid = data.children.find((c) => c.id === inp.dataset.kidPhoto);
        if (!kid) return;
        kid.photo = await S.resizeImageToDataUrl(file, 240);
        persist();
        render();
        showToast('Profile photo updated!');
      };
    });

    el.querySelectorAll('[data-theme]').forEach((b) => {
      b.onclick = () => { data.theme = b.dataset.theme; persist(); applyThemeAndFont(); render(); };
    });
    document.getElementById('font-dec').onclick = () => { data.fontScale = Math.max(0.85, Number(((data.fontScale || 1) - 0.05).toFixed(2))); persist(); applyThemeAndFont(); render(); };
    document.getElementById('font-inc').onclick = () => { data.fontScale = Math.min(1.25, Number(((data.fontScale || 1) + 0.05).toFixed(2))); persist(); applyThemeAndFont(); render(); };

    document.getElementById('set-save-links').onclick = () => {
      data.cloudLinks = data.cloudLinks || {};
      data.cloudLinks.googleDriveUrl = document.getElementById('set-gdrive-url').value.trim();
      data.cloudLinks.oneDriveUrl = document.getElementById('set-onedrive-url').value.trim();
      data.cloudLinks.googleClientId = document.getElementById('set-gclient-id').value.trim();
      persist();
      render();
      showToast('Cloud links saved locally!');
    };

    document.getElementById('btn-gdrive-sync').onclick = () => {
      data.cloudLinks = data.cloudLinks || {};
      const cid = document.getElementById('set-gclient-id').value.trim();
      data.cloudLinks.googleClientId = cid;
      persist();
      if (!cid) return showToast('Enter your Google OAuth Client ID first');
      syncWithGoogleDrive(cid);
    };

    document.getElementById('sync-export').onclick = async () => {
      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const fname = `FamilyApp_Backup_${S.todayKey()}.json`;
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [new File([blob], fname, { type: 'application/json' })] })) {
        try {
          await navigator.share({ title: 'FamilyApp Backup', files: [new File([blob], fname, { type: 'application/json' })] });
          return;
        } catch (_) {}
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = fname;
      a.click();
      showToast('Backup downloaded!');
    };

    const impInput = document.getElementById('sync-import');
    document.getElementById('sync-import-btn').onclick = () => {
      impInput.value = '';
      impInput.click();
    };

    document.getElementById('sync-paste-btn').onclick = () => {
      openModal(`
        <div class="row-between" style="margin-bottom:10px;">
          <h3 style="margin:0;">📋 Paste Backup JSON</h3>
          <button class="btn btn-xs btn-soft" id="sp-close">✕</button>
        </div>
        <div class="col">
          <div class="small muted">Open your backup .json file in Google Drive / OneDrive, copy the text, and paste it here:</div>
          <textarea class="textarea" id="sp-text" rows="6" placeholder='{"version":"3.2.0", ...}'></textarea>
          <button class="btn btn-primary btn-full" id="sp-apply">📥 Import & Merge</button>
        </div>
      `);
      document.getElementById('sp-close').onclick = closeModal;
      document.getElementById('sp-apply').onclick = () => {
        try {
          const parsed = JSON.parse(document.getElementById('sp-text').value.trim());
          data = S.mergeBackups(data, parsed);
          persist();
          applyThemeAndFont();
          closeModal();
          render();
          showToast('✅ Backup imported & merged!');
        } catch (_) {
          showToast('Invalid JSON text — please check the copied backup');
        }
      };
    };

    impInput.onchange = async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (file.size > 8 * 1024 * 1024) {
        e.target.value = '';
        return showToast('File is too large (>8 MB). Please select a FamilyApp .json backup.');
      }
      showToast('⏳ Reading backup file...');
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (!parsed || typeof parsed !== 'object') throw new Error('bad');
        data = S.mergeBackups(data, parsed);
        persist();
        applyThemeAndFont();
        e.target.value = '';
        render();
        showToast('✅ Backup imported & merged!');
      } catch (err) {
        e.target.value = '';
        showToast('Could not read backup — make sure it is a valid .json file (downloaded locally if on OneDrive)');
      }
    };
  }

  function openPrivacyModal() {
    openModal(`
      <div class="row-between" style="margin-bottom:10px;">
        <h3 style="margin:0;color:var(--green);">🔒 100% Private — Your Data Stays Yours</h3>
        <button class="btn btn-xs btn-soft" id="priv-close">✕</button>
      </div>
      <div class="col small" style="line-height:1.55;">
        <div class="card-soft" style="background:var(--green-soft);border-color:var(--green);">
          <strong>No data is saved on this website.</strong><br/>
          FamilyApp runs entirely inside your own browser/phone. No names, schedules, health logs, chores, or cycle records are ever uploaded to any website server.
        </div>
        <div class="bold" style="margin-top:4px;">Choose where YOU keep your backups:</div>
        <div>• <strong>Google Drive:</strong> Go to <em>Parents → ⚙️ Settings → Export / Save Backup</em> and save directly to your own Google Drive folder to share between Mom's and Dad's phones.</div>
        <div>• <strong>Microsoft OneDrive:</strong> Save your backup file directly to your own OneDrive via your phone's Files / Share sheet.</div>
        <div>• <strong>Personal iPhone / iCloud / Device Storage:</strong> Everything is already stored privately on your phone, and you can also save offline backup copies to <em>On My iPhone</em> or <em>iCloud Drive</em>.</div>
        <button class="btn btn-primary btn-full" id="priv-ok" style="margin-top:6px;">Got It</button>
      </div>
    `);
    document.getElementById('priv-close').onclick = closeModal;
    document.getElementById('priv-ok').onclick = closeModal;
  }

  // ---------- Weather ----------
  async function refreshWeather(requestGeo = false) {
    if (requestGeo && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          data.weatherLat = pos.coords.latitude;
          data.weatherLon = pos.coords.longitude;
          data.weatherCity = 'Local';
          persist();
          state.weather = await S.fetchWeather(data.weatherLat, data.weatherLon, 'Local');
          render();
          showToast('Weather updated for your location');
        },
        async () => {
          if (data.weatherLat && data.weatherLon) {
            state.weather = await S.fetchWeather(data.weatherLat, data.weatherLon, data.weatherCity);
            render();
          } else {
            showToast('Enable location access to fetch local weather');
          }
        }
      );
    } else if (data.weatherLat && data.weatherLon) {
      state.weather = await S.fetchWeather(data.weatherLat, data.weatherLon, data.weatherCity);
      render();
    }
  }

  // ---------- Direct Browser-to-Google-Drive Sync (drive.file scope) ----------
  async function syncWithGoogleDrive(clientId) {
    if (!window.google || !window.google.accounts || !window.google.accounts.oauth2) {
      return showToast('Google Sign-In script still loading — check internet and retry');
    }
    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: 'https://www.googleapis.com/auth/drive.file',
      callback: async (resp) => {
        if (resp.error || !resp.access_token) {
          return showToast('Google Sign-In cancelled or failed');
        }
        state.googleAccessToken = resp.access_token;
        try {
          showToast('🔄 Syncing with Google Drive...');
          const headers = { Authorization: 'Bearer ' + state.googleAccessToken };
          // 1. Find existing FamilyApp_Sync.json
          const searchRes = await fetch(
            "https://www.googleapis.com/drive/v3/files?q=name='FamilyApp_Sync.json' and trashed=false&fields=files(id,name)",
            { headers }
          );
          const searchJson = await searchRes.json();
          let fileId = searchJson.files && searchJson.files[0] && searchJson.files[0].id;

          // 2. If found, download & merge
          if (fileId) {
            const dlRes = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, { headers });
            if (dlRes.ok) {
              const remoteData = await dlRes.json();
              data = S.mergeBackups(data, remoteData);
            }
          }

          // 3. Upload merged JSON back to Google Drive
          data.cloudLinks = data.cloudLinks || {};
          data.cloudLinks.lastSyncedAt = Date.now();
          persist();
          const bodyJson = JSON.stringify(data);
          if (fileId) {
            await fetch(`https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`, {
              method: 'PATCH',
              headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
              body: bodyJson
            });
          } else {
            const meta = { name: 'FamilyApp_Sync.json', mimeType: 'application/json' };
            const form = new FormData();
            form.append('metadata', new Blob([JSON.stringify(meta)], { type: 'application/json' }));
            form.append('file', new Blob([bodyJson], { type: 'application/json' }));
            await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
              method: 'POST',
              headers,
              body: form
            });
          }
          render();
          showToast('✅ Synced with Google Drive!');
        } catch (err) {
          showToast('Google Drive sync failed — check Client ID & authorized origin');
        }
      }
    });
    tokenClient.requestAccessToken({ prompt: '' });
  }

  // ---------- Master Render ----------
  function render() {
    applyThemeAndFont();
    renderTopBar();
    renderIosBanner();
    renderBottomNav();

    const main = document.getElementById('main-content');
    if (state.viewMode === 'kids') {
      if (state.kidsTab === 'routine') renderKidsRoutine(main);
      else if (state.kidsTab === 'dashboard') renderKidsDashboard(main);
      else if (state.kidsTab === 'schedule') renderScheduleTab(main);
      else if (state.kidsTab === 'diary') renderDiaryTab(main);
      else if (state.kidsTab === 'health') renderKidsHealth(main);
      else renderKidsRewards(main);
    } else {
      if (state.parentsTab === 'activities') renderParentsActivities(main);
      else if (state.parentsTab === 'dashboard') renderParentsDashboard(main);
      else if (state.parentsTab === 'grocery') renderGroceryTab(main);
      else if (state.parentsTab === 'schedule') renderScheduleTab(main);
      else if (state.parentsTab === 'health') renderParentsHealth(main);
      else renderParentsSettings(main);
    }
  }

  render();
  refreshWeather(false);
})();
