/* Random IELTS — picks a real exam question at random.
   No question in this app is generated; every item comes from the banks in /data. */

(() => {
  'use strict';

  const D = window.IELTS_DATA || {};

  /* ── Where each bank came from ─────────────────────────────────────── */
  const SRC = {
    lizP1:  { name: 'IELTS Liz',          url: 'https://ieltsliz.com/ielts-speaking-part-1-topics/' },
    lizP2:  { name: 'IELTS Liz',          url: 'https://ieltsliz.com/ielts-speaking-part-2-topics/' },
    lizP3:  { name: 'IELTS Liz',          url: 'https://ieltsliz.com/ielts-speaking-part-3-topics/' },
    liz:    { name: 'IELTS Liz',          url: 'https://ieltsliz.com/ielts-essay-topics-for-2026/' },
    buddy:  { name: 'IELTS buddy',        url: 'https://www.ieltsbuddy.com/ielts-writing-questions.html' },
    podcast:{ name: 'IELTS Podcast',      url: 'https://www.ieltspodcast.com/sample-ielts-task-2-questions/' },
    mentor: { name: 'IELTS Mentor',       url: 'https://www.ielts-mentor.com/writing-sample/academic-writing-task-1' },
    classrm:{ name: 'My IELTS Classroom', url: 'https://blog.myieltsclassroom.com/recent-ielts-general-training-task-1-questions/' }
  };
  const byKey = { ieltsliz: SRC.liz, ieltsbuddy: SRC.buddy, ieltspodcast: SRC.podcast };

  /* ── Build the pools ───────────────────────────────────────────────── */
  const fromGroups = (bank, src) =>
    (bank?.groups || []).flatMap(g =>
      g.questions.map(q => ({ topic: g.topic, question: q, source: src })));

  const pools = {
    speaking1: fromGroups(D.speakingPart1, SRC.lizP1),
    speaking3: fromGroups(D.speakingPart3, SRC.lizP3),

    speaking2: (D.speakingPart2?.cards || []).map(c => ({
      topic: `${c.topic} · ${c.kind}`,
      question: c.prompt,
      bullets: ['You should say:', ...c.bullets, `and ${c.explain}`],
      source: SRC.lizP2
    })),

    writingT1A: (D.writingTask1Academic?.tasks || []).map(t => ({
      topic: t.type,
      question: t.prompt,
      note: `${D.writingTask1Academic.instruction} Write at least 150 words in about 20 minutes.\nThe real task shows a visual — plan your overview and key comparisons from the description.`,
      source: SRC.mentor
    })),

    writingT1G: (D.writingTask1General?.letters || []).map(l => ({
      topic: `${l.tone} letter`,
      question: l.prompt,
      bullets: ['In your letter:', ...l.bullets],
      note: `${D.writingTask1General.instruction} Spend about 20 minutes on this task.`,
      source: SRC.classrm
    })),

    writingT2: (D.writingTask2?.groups || []).flatMap(g =>
      g.questions.map(q => ({
        topic: g.period ? `${g.category} · ${g.period}` : g.category,
        question: q,
        note: `${D.writingTask2.instruction} Spend about 40 minutes on this task.`,
        source: byKey[g.source] || SRC.liz
      })))
  };

  /* ── Section definitions ───────────────────────────────────────────── */
  const SECTIONS = {
    speaking1:  { module: 'speaking', name: 'Speaking Part 1', badge: 'Speaking · Part 1',
                  meta: 'Familiar topics — short questions about you' },
    speaking2:  { module: 'speaking', name: 'Speaking Part 2', badge: 'Speaking · Part 2',
                  meta: 'Cue card — 1 min to prepare, up to 2 min to talk',
                  timer: [{ label: 'Prepare', secs: 60 }, { label: 'Speak', secs: 120 }] },
    speaking3:  { module: 'speaking', name: 'Speaking Part 3', badge: 'Speaking · Part 3',
                  meta: 'Discussion — abstract follow-up questions' },
    writingT1A: { module: 'writing',  name: 'Task 1 — Academic', badge: 'Writing · Task 1 Academic',
                  meta: 'Describe a graph, chart, map or process',
                  timer: [{ label: 'Write', secs: 20 * 60 }] },
    writingT1G: { module: 'writing',  name: 'Task 1 — General', badge: 'Writing · Task 1 General',
                  meta: 'Write a letter — formal, semi-formal or informal',
                  timer: [{ label: 'Write', secs: 20 * 60 }] },
    writingT2:  { module: 'writing',  name: 'Task 2 — Essay', badge: 'Writing · Task 2',
                  meta: 'Essay — same task for Academic and General',
                  timer: [{ label: 'Write', secs: 40 * 60 }] }
  };

  /* ── Elements ──────────────────────────────────────────────────────── */
  const $ = id => document.getElementById(id);
  const el = {
    picker: $('picker'), stage: $('stage'),
    speakingOptions: $('speakingOptions'), writingOptions: $('writingOptions'),
    partBadge: $('partBadge'), backBtn: $('backBtn'),
    card: $('card'), topic: $('cardTopic'), question: $('cardQuestion'),
    bullets: $('cardBullets'), note: $('cardNote'), source: $('cardSource'),
    nextBtn: $('nextBtn'), timer: $('timer'), timerBtn: $('timerBtn'),
    timerPhase: $('timerPhase'), timerClock: $('timerClock'),
    themeToggle: $('themeToggle'), sourcesLink: $('sourcesLink'), sources: $('sources')
  };

  /* ── Theme ─────────────────────────────────────────────────────────── */
  const applyTheme = t => {
    document.documentElement.dataset.theme = t;
    el.themeToggle.setAttribute('aria-label',
      t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  };
  const stored = localStorage.getItem('ielts-theme');
  applyTheme(stored || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));

  el.themeToggle.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    localStorage.setItem('ielts-theme', next);
  });

  /* ── Shuffle bag: every question appears once before any repeats ───── */
  const bags = {};
  let lastShown = null;

  function draw(key) {
    const pool = pools[key];
    if (!pool.length) return null;
    if (!bags[key] || !bags[key].length) {
      const order = pool.map((_, i) => i);
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      // Avoid showing the same item twice across a reshuffle.
      if (pool.length > 1 && order[order.length - 1] === lastShown) {
        [order[0], order[order.length - 1]] = [order[order.length - 1], order[0]];
      }
      bags[key] = order;
    }
    const i = bags[key].pop();
    lastShown = i;
    return pool[i];
  }

  /* ── Render ────────────────────────────────────────────────────────── */
  let current = null;

  function show(key) {
    const item = draw(key);
    if (!item) return;

    el.topic.textContent = item.topic || '';
    el.question.textContent = item.question;
    el.note.textContent = item.note || '';

    el.bullets.innerHTML = '';
    (item.bullets || []).forEach((b, i) => {
      const li = document.createElement('li');
      li.textContent = b;
      if (i === 0) li.className = 'lead';
      el.bullets.appendChild(li);
    });

    el.source.innerHTML = '';
    el.source.append('Source: ');
    const a = document.createElement('a');
    a.href = item.source.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = item.source.name;
    el.source.append(a, ` — ${bags[key].length} left in this round`);

    el.card.style.animation = 'none';       // restart the entrance animation
    void el.card.offsetWidth;
    el.card.style.animation = '';
  }

  /* ── Timer ─────────────────────────────────────────────────────────── */
  const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  let tick = null, phases = null, phase = 0, left = 0, running = false;

  function paintTimer() {
    if (!phases) return;
    el.timerPhase.textContent = phases[phase].label;
    el.timerClock.textContent = clock(left);
    el.timerClock.className = 'timer-clock' +
      (left === 0 ? ' done' : running ? ' running' : '');
    el.timerBtn.textContent = running ? 'Pause' : left === phases[phase].secs ? 'Start' : 'Resume';
  }

  function resetTimer(section) {
    clearInterval(tick); tick = null; running = false;
    phases = section?.timer || null;
    phase = 0;
    if (!phases) { el.timer.hidden = true; return; }
    el.timer.hidden = false;
    left = phases[0].secs;
    paintTimer();
  }

  function toggleTimer() {
    if (!phases) return;
    if (running) { clearInterval(tick); running = false; paintTimer(); return; }
    if (left === 0) {                                    // finished → start over
      phase = 0; left = phases[0].secs;
    }
    running = true;
    paintTimer();
    tick = setInterval(() => {
      left--;
      if (left <= 0) {
        if (phase < phases.length - 1) {                 // prep → speak
          phase++;
          left = phases[phase].secs;
        } else {
          left = 0; clearInterval(tick); running = false;
        }
      }
      paintTimer();
    }, 1000);
  }

  el.timerBtn.addEventListener('click', toggleTimer);

  /* ── Navigation — the hash is the single source of truth ───────────── */
  function open(key, focus) {
    current = key;
    el.partBadge.textContent = SECTIONS[key].badge;
    el.picker.hidden = true;
    el.stage.hidden = false;
    resetTimer(SECTIONS[key]);
    show(key);
    if (focus) el.nextBtn.focus();
  }

  function showPicker() {
    current = null;
    resetTimer(null);
    el.stage.hidden = true;
    el.picker.hidden = false;
  }

  function route(focus) {
    const key = location.hash.slice(1);
    if (SECTIONS[key] && pools[key]?.length) open(key, focus);
    else showPicker();
  }

  function goTo(key) {                       // pushState keeps Back/Forward working
    history.pushState(null, '', '#' + key);
    route(true);
  }

  function goHome() {
    if (location.hash) history.pushState(null, '', location.pathname + location.search);
    showPicker();
  }

  addEventListener('popstate', () => route(false));
  addEventListener('hashchange', () => route(false));

  el.nextBtn.addEventListener('click', () => current && show(current));
  el.backBtn.addEventListener('click', goHome);

  document.addEventListener('keydown', e => {
    if (e.target.matches('input, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (el.stage.hidden) return;
    if (e.code === 'Space' || e.key === 'n' || e.key === 'N') {
      e.preventDefault(); show(current);
    } else if (e.key === 'Escape') {
      goHome();
    }
  });

  /* ── Build the picker ──────────────────────────────────────────────── */
  Object.entries(SECTIONS).forEach(([key, s]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'option';
    b.innerHTML =
      `<span class="option-body">
         <span class="option-name"></span>
         <span class="option-meta"></span>
       </span>
       <span class="option-count"></span>`;
    b.querySelector('.option-name').textContent = s.name;
    b.querySelector('.option-meta').textContent = s.meta;
    b.querySelector('.option-count').textContent = pools[key].length;
    b.addEventListener('click', () => goTo(key));
    (s.module === 'speaking' ? el.speakingOptions : el.writingOptions).appendChild(b);
  });

  /* ── Sources list in the footer ────────────────────────────────────── */
  const list = document.createElement('ul');
  [...new Map(Object.values(SRC).map(s => [s.url, s])).values()].forEach(s => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = s.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.textContent = s.name;
    li.append(a, ' — ', s.url.replace(/^https?:\/\//, ''));
    list.appendChild(li);
  });
  el.sources.appendChild(list);

  el.sourcesLink.addEventListener('click', e => {
    e.preventDefault();
    el.sources.classList.toggle('open');
  });

  /* ── Deep link (#speaking2 etc.) ───────────────────────────────────── */
  route(false);
})();
