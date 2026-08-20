/* Optional AI layer — everything here is off unless the user connects their own key.
   The key lives in this browser only and goes straight to the provider.

   Claude calls go through the official @anthropic-ai/sdk, loaded on demand from a CDN
   (there is no build step in this project) with dangerouslyAllowBrowser — which is what
   direct browser access requires, and why the dialog warns about key exposure.
   OpenAI calls use fetch, since the Anthropic SDK does not speak to OpenAI. */

const PROVIDERS = {
  claude:     { label: 'Claude (Anthropic)', model: 'claude-opus-5' },
  gemini:     { label: 'Google Gemini',      model: 'gemini-2.0-flash' },
  openai:     { label: 'OpenAI',             model: 'gpt-4o' },
  openrouter: { label: 'OpenRouter',         model: 'openai/gpt-latest' }
};
const DEFAULT_MODEL = Object.fromEntries(
  Object.entries(PROVIDERS).map(([k, v]) => [k, v.model]));
const SDK_URL = 'https://esm.sh/@anthropic-ai/sdk@0.70.0';

const $ = id => document.getElementById(id);
const store = {
  get cfg()  { try { return JSON.parse(localStorage.getItem('ielts-ai') || 'null'); } catch { return null; } },
  set cfg(v) { v ? localStorage.setItem('ielts-ai', JSON.stringify(v)) : localStorage.removeItem('ielts-ai'); },
  get log()  { try { return JSON.parse(localStorage.getItem('ielts-log') || '[]'); } catch { return []; } },
  set log(v) { localStorage.setItem('ielts-log', JSON.stringify(v.slice(-200))); },
  get notes()  { try { return JSON.parse(localStorage.getItem('ielts-notes') || '[]'); } catch { return []; } },
  set notes(v) { localStorage.setItem('ielts-notes', JSON.stringify(v.slice(-60))); }
};

let cfg = store.cfg;

/* ── Provider adapters ─────────────────────────────────────────────────── */
let anthropic = null;

async function ask(system, user) {
  if (!cfg) throw new Error('No AI connected.');

  if (cfg.provider === 'claude') {
    if (!anthropic) {
      const { default: Anthropic } = await import(SDK_URL);
      anthropic = new Anthropic({ apiKey: cfg.key, dangerouslyAllowBrowser: true });
    }
    const res = await anthropic.messages.create({
      model: cfg.model,
      max_tokens: 8000,
      system,
      output_config: { effort: 'low' },   // keep feedback fast; thinking stays on
      messages: [{ role: 'user', content: user }]
    });
    if (res.stop_reason === 'refusal') throw new Error('The model declined this request.');
    return res.content.filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
  }

  if (cfg.provider === 'gemini') {
    // Gemini takes the key as a query parameter and uses its own body shape.
    const url = `https://generativelanguage.googleapis.com/v1beta/models/`
              + `${encodeURIComponent(cfg.model)}:generateContent?key=${encodeURIComponent(cfg.key)}`;
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { temperature: 0, maxOutputTokens: 4096 }
      })
    });
    if (!r.ok) throw new Error(`Gemini ${r.status}: ${(await r.text()).slice(0, 200)}`);
    const j = await r.json();
    const text = j.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '';
    if (!text) throw new Error('Gemini returned nothing — the answer may have been blocked.');
    return text.trim();
  }

  // OpenAI and OpenRouter share one shape — OpenRouter is OpenAI-compatible.
  const base = cfg.provider === 'openrouter'
    ? 'https://openrouter.ai/api/v1/chat/completions'
    : 'https://api.openai.com/v1/chat/completions';
  const r = await fetch(base, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${cfg.key}` },
    body: JSON.stringify({
      model: cfg.model,
      temperature: 0,               // keep marking as repeatable as the provider allows
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }]
    })
  });
  const who = cfg.provider === 'openrouter' ? 'OpenRouter' : 'OpenAI';
  if (!r.ok) throw new Error(`${who} ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = await r.json();
  const text = j.choices?.[0]?.message?.content;
  if (!text) throw new Error(`${who} returned no text.`);
  return text.trim();
}

/** OpenAI Whisper — only used when the user connected OpenAI and the browser
    has no speech recognition (or it produced nothing). */
async function transcribeViaWhisper(blob) {
  const fd = new FormData();
  fd.append('file', blob, 'answer.webm');
  fd.append('model', 'whisper-1');
  const r = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST', headers: { authorization: `Bearer ${cfg.key}` }, body: fd
  });
  if (!r.ok) throw new Error(`Whisper ${r.status}`);
  return (await r.json()).text;
}

/* ── Connect dialog ────────────────────────────────────────────────────── */
const dlg = $('aiDialog');

const SHORT = { claude: 'Claude', gemini: 'Gemini', openai: 'OpenAI', openrouter: 'OpenRouter' };

function paintConnected() {
  $('aiBtn').textContent = cfg ? `AI · ${SHORT[cfg.provider] || cfg.provider}` : 'Connect AI';
  $('aiBtn').classList.toggle('on', !!cfg);
  $('progressBtn').hidden = store.log.length === 0;
}

$('aiBtn').addEventListener('click', () => {
  $('aiProvider').value = cfg?.provider || 'claude';
  $('aiKey').value = cfg?.key || '';
  $('aiModel').value = cfg?.model || DEFAULT_MODEL[$('aiProvider').value];
  $('aiErr').textContent = '';
  dlg.showModal();
});
$('aiProvider').addEventListener('change', e => {
  $('aiModel').value = DEFAULT_MODEL[e.target.value];
});
$('aiCancel').addEventListener('click', () => dlg.close());
$('aiDisconnect').addEventListener('click', () => {
  cfg = null; store.cfg = null; anthropic = null;
  paintConnected(); renderPractice(); dlg.close();
});
$('aiSave').addEventListener('click', () => {
  const key = $('aiKey').value.trim();
  if (!key) { $('aiErr').textContent = 'Paste an API key first.'; return; }
  cfg = { provider: $('aiProvider').value, key, model: $('aiModel').value.trim() || DEFAULT_MODEL[$('aiProvider').value] };
  store.cfg = cfg; anthropic = null;
  paintConnected(); renderPractice(); dlg.close();
});

/* ── What's on screen right now ────────────────────────────────────────── */
const currentSection = () => location.hash.slice(1);
const isSpeaking = () => currentSection().startsWith('speaking');
const currentQuestion = () => {
  const q = $('cardQuestion').textContent || '';
  const b = [...$('cardBullets').querySelectorAll('li')].map(li => li.textContent).join('\n');
  return b ? `${q}\n${b}` : q;
};
const SECTION_NAME = {
  speaking1: 'IELTS Speaking Part 1', speaking2: 'IELTS Speaking Part 2 (cue card)',
  speaking3: 'IELTS Speaking Part 3', writingT1A: 'IELTS Academic Writing Task 1',
  writingT1G: 'IELTS General Training Writing Task 1 (letter)', writingT2: 'IELTS Writing Task 2 (essay)'
};

/* ── "How to answer" panel ─────────────────────────────────────────────── */
function renderApproach() {
  const key = currentSection();
  const A = window.IELTS_DATA?.answers;
  const body = $('approachBody');
  if (!A || !A.guides[key]) { $('approachPanel').hidden = true; return; }
  $('approachPanel').hidden = false;
  $('approachPanel').open = false;
  body.innerHTML = '';

  const ul = document.createElement('ul');
  ul.className = 'guide';
  A.guides[key].forEach(t => { const li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
  body.appendChild(ul);

  const ex = A.examples.filter(e => e.for === key);
  if (ex.length) {
    const wrap = document.createElement('div');
    wrap.className = 'examples';
    const h = document.createElement('p');
    h.className = 'examples-head';
    h.textContent = 'Real band-9 answers (each shown with its own question, not the one above):';
    wrap.appendChild(h);
    ex.forEach(e => {
      const d = document.createElement('details');
      const s = document.createElement('summary');
      s.textContent = e.type;
      const q = document.createElement('p'); q.className = 'ex-q'; q.textContent = e.question;
      const a = document.createElement('p'); a.className = 'ex-a'; a.textContent = e.answer;
      const src = document.createElement('p'); src.className = 'source';
      const link = document.createElement('a');
      link.href = e.source.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
      link.textContent = e.source.name;
      src.append('Source: ', link);
      d.append(s, q, a, src);
      wrap.appendChild(d);
    });
    body.appendChild(wrap);
  }

  const more = A.more[key];
  if (more) {
    const p = document.createElement('p');
    p.className = 'source';
    const a = document.createElement('a');
    a.href = more.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.textContent = more.name;
    p.append('More model answers: ', a);
    body.appendChild(p);
  }
}

/* ── Practice panel ────────────────────────────────────────────────────── */
const practice = $('practice');
let rec = null, chunks = [], audioURL = null, started = 0, liveText = '', recogniser = null;

function renderPractice() {
  practice.innerHTML = '';
  stopEverything();
  const key = currentSection();
  if (!SECTION_NAME[key]) { practice.hidden = true; return; }
  practice.hidden = false;

  const h = document.createElement('h3');
  h.className = 'panel-h';
  h.textContent = isSpeaking() ? 'Practise: record your answer' : 'Practise: write your answer';
  practice.appendChild(h);

  if (!cfg) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.append('Recording, the word counter and the timer all work as they are. Connect an AI to also get a score out of 10 and feedback. ');
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'link-btn'; b.textContent = 'Connect AI';
    b.addEventListener('click', () => $('aiBtn').click());
    p.appendChild(b);
    practice.appendChild(p);
  }

  practice.appendChild(isSpeaking() ? recorderUI() : writerUI());
  const out = document.createElement('div');
  out.className = 'result'; out.id = 'aiResult';
  practice.appendChild(out);
}

/* Recording — works with or without an AI connected (download is always available) */
function recorderUI() {
  const box = document.createElement('div');
  box.innerHTML = `
    <div class="rec-row">
      <button type="button" class="btn-rec" id="recBtn">Record</button>
      <span class="rec-time" id="recTime">0:00</span>
      <span class="hint" id="recHint">Mic stays in your browser.</span>
    </div>
    <audio id="recAudio" controls hidden></audio>
    <a id="recDl" class="dl-link" download="ielts-answer.webm" hidden>Download audio</a>
    <label class="fld"><span>Transcript (edit if the speech-to-text got it wrong)</span>
      <textarea id="recText" rows="5" placeholder="Your words appear here as you speak…"></textarea>
    </label>`;
  box.querySelector('#recBtn').addEventListener('click', toggleRecord);
  if (cfg) box.appendChild(scoreButton('Score my speaking'));
  return box;
}

function writerUI() {
  const box = document.createElement('div');
  const min = currentSection() === 'writingT2' ? 250 : 150;
  box.innerHTML = `
    <label class="fld"><span>Your answer</span>
      <textarea id="writeText" rows="12" placeholder="Type or paste your answer…"></textarea>
    </label>
    <p class="hint"><span id="wc">0</span> words · minimum ${min}</p>`;
  const ta = box.querySelector('#writeText');
  ta.addEventListener('input', () => {
    const n = ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0;
    box.querySelector('#wc').textContent = n;
    box.querySelector('#wc').className = n < min ? 'under' : 'ok';
  });
  if (cfg) box.appendChild(scoreButton('Score my writing'));
  return box;
}

function scoreButton(label) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'btn-primary score-btn'; b.textContent = label;
  b.addEventListener('click', () => score(b));
  return b;
}

/* ── Recording ─────────────────────────────────────────────────────────── */
function stopEverything() {
  try { rec?.state === 'recording' && rec.stop(); } catch {}
  try { recogniser?.stop(); } catch {}
  rec = null; recogniser = null;
  if (audioURL) { URL.revokeObjectURL(audioURL); audioURL = null; }
}

async function toggleRecord() {
  const btn = $('recBtn');
  if (rec?.state === 'recording') {
    rec.stop(); try { recogniser?.stop(); } catch {}
    btn.textContent = 'Record'; btn.classList.remove('live');
    return;
  }
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    $('recHint').textContent = 'Microphone blocked. Allow mic access, or type your answer above.';
    return;
  }

  chunks = []; liveText = ''; started = Date.now();
  rec = new MediaRecorder(stream);
  rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  rec.onstop = () => {
    stream.getTracks().forEach(t => t.stop());
    const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
    if (audioURL) URL.revokeObjectURL(audioURL);
    audioURL = URL.createObjectURL(blob);
    const a = $('recAudio'), dl = $('recDl');
    a.src = audioURL; a.hidden = false;
    dl.href = audioURL; dl.hidden = false;
    practice.dataset.blob = '1';
    practice._blob = blob;
    if (liveText.trim()) $('recText').value = liveText.trim();
    else $('recHint').textContent = cfg?.provider === 'openai'
      ? 'No live transcript in this browser — Whisper will transcribe when you score.'
      : 'No speech-to-text in this browser. Type what you said above, then score.';
  };
  rec.start();

  btn.textContent = 'Stop'; btn.classList.add('live');
  tick();

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SR) {
    recogniser = new SR();
    recogniser.lang = 'en-GB';
    recogniser.continuous = true;
    recogniser.interimResults = true;
    recogniser.onresult = e => {
      let done = '', interim = '';
      for (let i = 0; i < e.results.length; i++) {
        (e.results[i].isFinal ? done += e.results[i][0].transcript + ' ' : interim = e.results[i][0].transcript);
      }
      liveText = done;
      $('recText').value = (done + interim).trim();
    };
    recogniser.onerror = () => {};
    try { recogniser.start(); } catch {}
  }
}

function tick() {
  if (!rec || rec.state !== 'recording') return;
  const s = Math.floor((Date.now() - started) / 1000);
  const el = $('recTime');
  if (el) el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  setTimeout(tick, 250);
}

/* ── Scoring ───────────────────────────────────────────────────────────── */
/* The prompt lives in data/rubric.js so Claude and OpenAI get identical
   instructions — see that file to change how marking works. */
const RUBRIC = window.IELTS_DATA.rubric;

function history(key) {
  const rows = store.log.filter(r => r.section === key).slice(-5);
  if (!rows.length) return 'None yet.';
  return rows.map(r => `${r.date} — ${r.score}/10 (band ${r.band}) on: ${r.topic}`).join('\n');
}

async function score(btn) {
  const key = currentSection();
  const out = $('aiResult');
  const label = btn.textContent;
  btn.disabled = true; btn.textContent = 'Marking…';
  out.textContent = '';
  practice.querySelector('.fb')?.remove();      // clear last round's feedback box

  try {
    let answer, meta;
    if (isSpeaking()) {
      answer = $('recText').value.trim();
      if (!answer && practice._blob && cfg.provider === 'openai') {
        out.textContent = 'Transcribing…';
        answer = await transcribeViaWhisper(practice._blob);
        $('recText').value = answer;
      }
      if (!answer) throw new Error('Record an answer (or type your transcript) first.');
      const secs = Math.round((Date.now() - started) / 1000);
      const words = answer.split(/\s+/).length;
      meta = `This is a TRANSCRIPT of speech — you cannot hear the candidate. ` +
             `Spoken for about ${secs} seconds; ${words} words; ` +
             `about ${Math.round(words / Math.max(secs, 1) * 60)} words per minute.`;
    } else {
      answer = $('writeText').value.trim();
      if (!answer) throw new Error('Write an answer first.');
      meta = `Written answer. Word count: ${answer.split(/\s+/).length}.`;
    }

    const user = RUBRIC.buildUser({
      taskName: SECTION_NAME[key],
      question: currentQuestion(),
      answer, meta,
      past: history(key)
    });

    out.textContent = 'Marking…';
    const text = await ask(RUBRIC.system + calibration(key), user);
    out.textContent = text;

    const m = text.match(/SCORE:\s*([\d.]+)/i);
    const b = text.match(/BAND:\s*([\d.]+)/i);
    let entry = null;
    if (m) {
      const log = store.log;
      entry = {
        id: Date.now(),
        date: new Date().toISOString().slice(0, 10),
        section: key, sectionName: SECTION_NAME[key],
        topic: ($('cardTopic').textContent || '').slice(0, 60) || 'Untitled',
        score: Number(m[1]), band: b ? Number(b[1]) : null,
        rubric: RUBRIC.version, by: cfg.provider
      };
      log.push(entry);
      store.log = log;
      paintConnected();
    }
    practice.appendChild(feedbackUI(entry, { key, question: currentQuestion(), answer, meta, text }));
  } catch (e) {
    out.textContent = `Couldn't mark that: ${e.message}`;
  } finally {
    btn.disabled = false; btn.textContent = label;
  }
}

/* ── Feedback on the marking itself ────────────────────────────────────── */
/* Two different things, deliberately separated:
     • "Was this fair?" — rates the MARKING. Saved so you can see whether the
       examiner is drifting, and used to nudge the next request.
     • "Ask a follow-up" — a real conversation about your own answer. */
function feedbackUI(entry, ctx) {
  const box = document.createElement('div');
  box.className = 'fb';
  box.innerHTML = `
    <div class="fb-rate">
      <span class="fb-q">Was this marking fair?</span>
      <div class="fb-btns">
        <button type="button" class="fb-b" data-v="harsh">Too harsh</button>
        <button type="button" class="fb-b" data-v="fair">About right</button>
        <button type="button" class="fb-b" data-v="soft">Too easy</button>
      </div>
    </div>
    <div class="fb-ask">
      <label class="fld"><span>Don't agree, or don't understand something? Ask the examiner.</span>
        <textarea class="fb-in" rows="2" placeholder="e.g. why did I only get 6 for grammar?"></textarea>
      </label>
      <button type="button" class="btn-ghost fb-send">Ask</button>
      <div class="result fb-out"></div>
    </div>`;

  box.querySelectorAll('.fb-b').forEach(b => b.addEventListener('click', () => {
    box.querySelectorAll('.fb-b').forEach(x => x.classList.remove('on'));
    b.classList.add('on');
    const notes = store.notes;
    notes.push({ id: entry?.id || Date.now(), section: ctx.key, verdict: b.dataset.v,
                 date: new Date().toISOString().slice(0, 10) });
    store.notes = notes;
    box.querySelector('.fb-q').textContent =
      b.dataset.v === 'fair' ? 'Thanks — noted.'
                             : 'Noted. The next marking will take this into account.';
  }));

  const send = box.querySelector('.fb-send');
  send.addEventListener('click', async () => {
    const q = box.querySelector('.fb-in').value.trim();
    if (!q) return;
    const out = box.querySelector('.fb-out');
    send.disabled = true; send.textContent = 'Asking…';
    out.textContent = 'Thinking…';
    try {
      out.textContent = await ask(
        `You are the same IELTS examiner who just marked this answer. The candidate is asking about your marking. Answer their question directly and concretely, quoting their own words. Keep it under 150 words. If they are right that you were unfair, say so plainly and correct yourself. Do not re-issue the full mark sheet.`,
        `THE TASK: ${SECTION_NAME[ctx.key]}\n\nTHE QUESTION:\n${ctx.question}\n\n` +
        `THEIR ANSWER:\n"""\n${ctx.answer}\n"""\n\n${ctx.meta}\n\n` +
        `THE MARKING YOU GAVE:\n${ctx.text}\n\nTHEIR QUESTION:\n${q}`
      );
    } catch (e) {
      out.textContent = `Couldn't answer that: ${e.message}`;
    } finally {
      send.disabled = false; send.textContent = 'Ask';
    }
  });

  return box;
}

/** Recent "too harsh / too easy" verdicts, folded into the next marking request. */
function calibration(key) {
  const recent = store.notes.filter(n => n.section === key).slice(-4);
  if (!recent.length) return '';
  const harsh = recent.filter(n => n.verdict === 'harsh').length;
  const soft  = recent.filter(n => n.verdict === 'soft').length;
  if (harsh >= 2 && harsh > soft)
    return `\n\nNOTE: this candidate has recently flagged your marking as too harsh. Do not inflate the score — but make sure every criterion score is justified by evidence you can quote, and that your FIX FIRST points are genuinely the highest-impact ones.`;
  if (soft >= 2 && soft > harsh)
    return `\n\nNOTE: this candidate has recently flagged your marking as too generous. Apply the band descriptors strictly and do not round upwards.`;
  return '';
}

/* ── Progress ──────────────────────────────────────────────────────────── */
$('progressBtn').addEventListener('click', () => {
  const log = store.log;
  const body = $('progressBody');
  body.innerHTML = '';

  if (!log.length) {
    body.innerHTML = '<p class="hint">No scored attempts yet.</p>';
  } else {
    const bySec = {};
    log.forEach(r => (bySec[r.sectionName] ||= []).push(r));
    Object.entries(bySec).forEach(([name, rows]) => {
      const avg = (rows.reduce((n, r) => n + r.score, 0) / rows.length).toFixed(1);
      const first = rows[0].score, last = rows[rows.length - 1].score;
      const trend = rows.length < 2 ? '' : last > first ? ` · up ${(last - first).toFixed(1)}`
                  : last < first ? ` · down ${(first - last).toFixed(1)}` : ' · flat';
      const card = document.createElement('div');
      card.className = 'card prog-card';
      card.innerHTML = `<p class="card-topic">${name}</p>
        <p class="prog-stat"><strong>${avg}</strong>/10 average · ${rows.length} attempt${rows.length > 1 ? 's' : ''}${trend}</p>`;
      const bars = document.createElement('div');
      bars.className = 'bars';
      rows.slice(-12).forEach(r => {
        const bar = document.createElement('span');
        bar.className = 'bar';
        bar.style.height = `${Math.max(r.score, 0.4) * 9}%`;
        bar.title = `${r.date} — ${r.score}/10 — ${r.topic}`;
        bars.appendChild(bar);
      });
      card.appendChild(bars);
      body.appendChild(card);
    });

    const clear = document.createElement('button');
    clear.type = 'button'; clear.className = 'btn-ghost';
    clear.textContent = 'Clear history';
    clear.addEventListener('click', () => {
      if (!confirm('Delete all saved scores from this browser?')) return;
      localStorage.removeItem('ielts-log');
      $('progressBtn').click(); paintConnected();
    });
    body.appendChild(clear);
  }

  $('picker').hidden = true; $('stage').hidden = true; $('progressView').hidden = false;
});
$('progressBack').addEventListener('click', () => {
  $('progressView').hidden = true;
  location.hash ? ($('stage').hidden = false) : ($('picker').hidden = false);
});

/* ── Keep in sync with the question on screen ──────────────────────────── */
function sync() {
  $('progressView').hidden = true;
  if ($('stage').hidden) { practice.hidden = true; $('approachPanel').hidden = true; return; }
  renderApproach();
  renderPractice();
}
addEventListener('hashchange', sync);
$('nextBtn').addEventListener('click', sync);
$('backBtn').addEventListener('click', () => { practice.hidden = true; $('approachPanel').hidden = true; });
document.addEventListener('keydown', e => {
  if (!$('stage').hidden && (e.code === 'Space' || e.key === 'n' || e.key === 'N') &&
      !e.target.matches('input, textarea')) setTimeout(sync, 0);
});

paintConnected();
sync();
