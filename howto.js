/* The "how to get a key" player.
   Every frame is drawn in HTML/CSS — nothing here is a real screenshot, and no page is
   imitated closely enough to be mistaken for the real thing. It's a diagram that moves.
   Every step links out to the genuine page so the user goes there themselves. */

const $ = id => document.getElementById(id);

const BRAND = {
  claude: {
    name: 'Claude', org: 'Anthropic',
    host: 'console.anthropic.com', wrongHost: 'claude.ai',
    wrongName: 'Claude chat app', rightName: 'Claude Console',
    prefix: 'sk-ant-api03-', createLabel: 'Create Key',
    keysNav: 'API keys', accent: '#c96442'
  },
  openai: {
    name: 'OpenAI', org: 'OpenAI',
    host: 'platform.openai.com', wrongHost: 'chatgpt.com',
    wrongName: 'ChatGPT app', rightName: 'OpenAI Platform',
    prefix: 'sk-proj-', createLabel: 'Create new secret key',
    keysNav: 'API keys', accent: '#10a37f'
  },
  gemini: {
    name: 'Google', org: 'Google AI Studio',
    host: 'aistudio.google.com', wrongHost: 'gemini.google.com',
    wrongName: 'Gemini chat app', rightName: 'Google AI Studio',
    prefix: 'AIzaSy', createLabel: 'Create API key',
    keysNav: 'API keys', accent: '#4285f4'
  },
  openrouter: {
    name: 'OpenRouter', org: 'OpenRouter',
    host: 'openrouter.ai', wrongHost: '—',
    wrongName: '', rightName: 'OpenRouter',
    prefix: 'sk-or-v1-', createLabel: 'Create key',
    keysNav: 'Keys', accent: '#6467f2'
  }
};

const STEPS = {
  claude: [
    { chapter: 'Right site', hold: 7000, scene: 'site',
      say: 'First — go to the right website.',
      tip: 'This is the part almost everyone gets wrong. claude.ai is the chat app. What you need is console.anthropic.com — the developer console. They look similar and use the same login, but only the console gives out keys.',
      link: { label: 'console.anthropic.com', url: 'https://console.anthropic.com' } },

    { chapter: 'Sign in', hold: 5600, scene: 'signin',
      say: 'Sign in with Google or your email.',
      tip: 'If you already have a Claude account, the same login works here. You do not need to create anything new.' },

    { chapter: 'Add $5', hold: 8200, scene: 'billing',
      say: 'Put $5 of credit on the account.',
      tip: 'Open Billing, add a card, and buy the smallest amount — $5. This is the step people skip: without credit, the key is created fine but every request fails. $5 marks hundreds of answers; a single marking costs well under one cent.',
      link: { label: 'Billing page', url: 'https://console.anthropic.com/settings/billing' } },

    { chapter: 'Create key', hold: 7000, scene: 'create',
      say: 'Open API keys and press Create Key.',
      tip: 'It asks for a name. The name is only for you — "IELTS practice" is fine. Press Create.',
      link: { label: 'API keys page', url: 'https://console.anthropic.com/settings/keys' } },

    { chapter: 'Copy it', hold: 8600, scene: 'copy',
      say: 'Copy the key now — you only get one chance.',
      tip: 'The key is shown once and never again. Press Copy immediately. If you close that box without copying, nothing is broken — just delete the key and make another one.' },

    { chapter: 'Paste here', hold: 7600, scene: 'paste',
      say: 'Come back here, paste it, press Save.',
      tip: 'That is everything. The key is saved in this browser only — it is never sent anywhere except to Claude when you ask for marking.' }
  ],

  /* OpenAI has three traps Claude doesn't: Plus ≠ credit, keys belong to a
     project, and the permissions dropdown silently breaks the key. Each gets
     its own step rather than a footnote. */
  openai: [
    { chapter: 'Right site', hold: 8600, scene: 'site',
      say: 'Go to platform.openai.com — not ChatGPT.',
      tip: 'Almost everyone gets this wrong. chatgpt.com is the chat app; platform.openai.com is the developer platform. They share a login but they are separate products with separate bills. Paying for ChatGPT Plus gives you NOTHING here — API credit is bought separately, and that catches people out constantly.',
      link: { label: 'platform.openai.com', url: 'https://platform.openai.com' } },

    { chapter: 'Sign in', hold: 5600, scene: 'signin',
      say: 'Sign in with the account you already have.',
      tip: 'If you use ChatGPT, that same login works. Do not create a second account. OpenAI may ask you to verify a phone number the first time — that is normal and it is free.' },

    { chapter: 'Add $5', hold: 9600, scene: 'billing-oai',
      say: 'Settings → Billing → add $5 of credit.',
      tip: 'The billing page is buried: press the gear icon (Settings), choose Billing, then "Add to credit balance". Add a card and buy $5 — the minimum. Leave auto-recharge OFF so you can never be charged unexpectedly. Skip this step and your key will be created perfectly and still fail on every request.',
      link: { label: 'Billing page', url: 'https://platform.openai.com/settings/organization/billing/overview' } },

    { chapter: 'Permissions', hold: 10600, scene: 'create-oai',
      say: 'Create the key — and set Permissions to "All".',
      tip: 'On the API keys page press "Create new secret key". Name it anything. Then the important bit: the Permissions dropdown defaults sensibly, but if you pick "Read Only" the key is created, looks completely normal, and then fails on every single request with a permissions error. Choose "All". Leave the project as it is.',
      link: { label: 'API keys page', url: 'https://platform.openai.com/api-keys' } },

    { chapter: 'Copy it', hold: 8600, scene: 'copy',
      say: 'Copy the key now — you only get one chance.',
      tip: 'The key is shown once and never again. Press Copy immediately. If you close that box without copying, nothing is broken — delete the key and make another one.' },

    { chapter: 'Paste here', hold: 7600, scene: 'paste',
      say: 'Come back here, paste it, press Save.',
      tip: 'That is everything. The key is saved in this browser only — it is never sent anywhere except to OpenAI when you ask for marking.' },

    { chapter: 'If it fails', hold: 11000, scene: 'trouble',
      say: 'If marking fails, it is almost always one of these three.',
      tip: 'These are the only things that realistically go wrong, in order of how often they happen. Work down the list and one of them will be it.' }
  ],

  /* Gemini is the easiest by a wide margin — free tier, no card. Start here if
     you have never done this before. */
  gemini: [
    { chapter: 'Free tier', hold: 8600, scene: 'gem-free',
      say: 'Gemini is the easy one — no card needed.',
      tip: 'Google gives Gemini away free up to a generous daily limit, and you do not have to enter a payment card at all. For practising IELTS a few times a day that free limit is plenty. If you have never done this before, start here.' },

    { chapter: 'AI Studio', hold: 7600, scene: 'site',
      say: 'Go to aistudio.google.com — not the Gemini app.',
      tip: 'gemini.google.com is the chat app. aistudio.google.com is where keys live. Sign in with any Google account — the one on your phone is fine.',
      link: { label: 'aistudio.google.com', url: 'https://aistudio.google.com/apikey' } },

    { chapter: 'Get key', hold: 8000, scene: 'gem-key',
      say: 'Press "Get API key", then "Create API key".',
      tip: 'The button is at the top of the left menu. It asks which Google Cloud project to use — if you have none, let it create one for you; the default is correct and still free.',
      link: { label: 'the API key page', url: 'https://aistudio.google.com/apikey' } },

    { chapter: 'Copy it', hold: 7600, scene: 'copy',
      say: 'Copy the key.',
      tip: 'Gemini keys begin with AIzaSy. Unlike the others, Google lets you come back and view this key again later — but copy it now anyway.' },

    { chapter: 'Paste here', hold: 7600, scene: 'paste',
      say: 'Come back here, paste it, press Save.',
      tip: 'Pick "Google Gemini" as the provider, paste, Save. If you later hit the daily free limit, wait until tomorrow or add billing in AI Studio.' }
  ],

  /* OpenRouter: one key, every model, and some models cost nothing. */
  openrouter: [
    { chapter: 'What it is', hold: 9000, scene: 'or-what',
      say: 'One key that reaches every model.',
      tip: 'OpenRouter sits in front of Claude, GPT, Gemini, Llama and hundreds more. You get one key and one bill, and you can switch model just by changing the model name in this app. Some models are free — their name ends in :free.' },

    { chapter: 'Sign in', hold: 5600, scene: 'signin',
      say: 'Sign in at openrouter.ai.',
      tip: 'Google or GitHub login works. No card is needed to sign up.',
      link: { label: 'openrouter.ai', url: 'https://openrouter.ai' } },

    { chapter: 'Credits', hold: 8600, scene: 'or-credit',
      say: 'Add a few dollars — or use a free model.',
      tip: 'For paid models, open Credits and add $5. If you would rather spend nothing, skip this and use a model whose name ends in :free — but free models are rate-limited and can be slow or busy.',
      link: { label: 'the Credits page', url: 'https://openrouter.ai/credits' } },

    { chapter: 'Create key', hold: 7600, scene: 'create',
      say: 'Open Keys and create one.',
      tip: 'Press Create Key, name it anything. You can set a spending limit on the key itself — a good idea. Leave it blank if you are unsure.',
      link: { label: 'the Keys page', url: 'https://openrouter.ai/settings/keys' } },

    { chapter: 'Copy it', hold: 7600, scene: 'copy',
      say: 'Copy the key — shown once.',
      tip: 'OpenRouter keys begin with sk-or-v1-. Copy it before closing the box.' },

    { chapter: 'Pick a model', hold: 9600, scene: 'or-model',
      say: 'Paste the key, then choose your model.',
      tip: 'This is the one extra step OpenRouter has: the Model box needs a full slug like anthropic/claude-sonnet-4.5 or openai/gpt-4o, not just a short name. Browse openrouter.ai/models, copy the slug from the model page, and paste it into the Model box here.',
      link: { label: 'the model list', url: 'https://openrouter.ai/models' } }
  ]
};

let provider = 'claude';
let step = 0;
let playing = false;
let timer = null, raf = null, stepStart = 0, elapsedInStep = 0;

/* ── Scene builders ────────────────────────────────────────────────────── */
/* `d` = seconds into the step at which a beat fires. */
const cursor = (x, y, d, from = '34px, 30px') =>
  `<span class="cur" style="left:${x};top:${y};--d:${d}s;--from:${from}"></span>`;
const callout = (x, y, d, text, dir = 'up') =>
  `<span class="callout ${dir}" style="left:${x};top:${y};--d:${d}s">${text}</span>`;

function frame(b, inner, url = b.host) {
  return `<div class="br">
    <div class="br-bar">
      <i></i><i></i><i></i>
      <span class="br-url"><svg class="lock" viewBox="0 0 24 24"><path d="M7 10V7a5 5 0 0110 0v3M5 10h14v10H5z"/></svg>${url}</span>
    </div>
    <div class="br-body">${inner}</div>
  </div>`;
}

function nav(b, active) {
  return `<nav class="nv">
    <span class="nv-org">${b.org}</span>
    ${['Dashboard', 'Billing', b.keysNav, 'Usage', 'Settings'].map(m =>
      `<span class="${m === active ? 'on' : ''}">${m}</span>`).join('')}
  </nav>`;
}

function scene(kind) {
  const b = BRAND[provider];

  switch (kind) {

    /* 1 — the wrong site vs the right site */
    case 'site':
      return `<div class="pick">
        <div class="pick-card wrong" style="--d:.2s">
          <span class="pick-tag no">✕</span>
          <span class="pick-host">${b.wrongHost}</span>
          <span class="pick-what">${b.wrongName}</span>
          <span class="pick-note">chatting only — no keys here</span>
        </div>
        <div class="pick-card right" style="--d:.9s">
          <span class="pick-tag yes">✓</span>
          <span class="pick-host">${b.host}</span>
          <span class="pick-what">${b.rightName}</span>
          <span class="pick-note">this is the one you want</span>
        </div>
        ${cursor('68%', '78%', 1.6)}
        ${callout('50%', '4%', 2.6, 'Same login, different website', 'down')}
      </div>`;

    /* 2 — signing in */
    case 'signin':
      return frame(b, `
        <div class="pg center">
          <span class="mark" style="background:${b.accent}">${b.name[0]}</span>
          <p class="pg-h">Sign in to ${b.rightName}</p>
          <div class="btn goog" style="--d:.3s">
            <span class="g">G</span> Continue with Google
          </div>
          <div class="or">or</div>
          <div class="inp" style="--d:.5s">you@email.com</div>
        </div>
        ${cursor('50%', '55%', 1.3)}
        <span class="press" style="left:50%;top:52%;--d:2.05s"></span>`);

    /* 3 — billing: the step people skip */
    case 'billing':
      return frame(b, `
        ${nav(b, 'Billing')}
        <div class="pg">
          <p class="pg-h">Billing</p>
          <div class="bal">
            <span class="bal-l">Credit balance</span>
            <span class="bal-v zero">$0.00</span>
            <span class="bal-v five">$5.00</span>
          </div>
          <div class="warnbar" style="--d:.4s">Requests will fail until you add credit</div>
          <div class="btn" style="--d:1.1s">Add credit</div>
          <div class="amts" style="--d:2.6s">
            <span class="amt sel">$5</span><span class="amt">$20</span><span class="amt">$50</span>
          </div>
        </div>
        ${cursor('27%', '74%', 1.5)}
        <span class="press" style="left:27%;top:71%;--d:2.25s"></span>
        ${callout('64%', '30%', 4.2, '$5 = hundreds of markings')}`);

    /* 4 — create the key */
    case 'create':
      return frame(b, `
        ${nav(b, b.keysNav)}
        <div class="pg">
          <p class="pg-h">${b.keysNav}</p>
          <div class="none">You have no keys yet</div>
          <div class="btn" style="--d:.4s">${b.createLabel}</div>
          <div class="modal" style="--d:2.2s">
            <span class="modal-h">Name your key</span>
            <span class="inp sm"><span class="tw">IELTS practice</span><span class="car"></span></span>
            <span class="btn xs">Create</span>
          </div>
        </div>
        ${cursor('30%', '62%', 1)}
        <span class="press" style="left:30%;top:59%;--d:1.75s"></span>`);

    /* 5 — copy it, you get one chance */
    case 'copy':
      return frame(b, `
        <div class="pg center">
          <div class="danger" style="--d:.2s">
            <span class="danger-i">!</span> Save this key now. You will not be able to see it again.
          </div>
          <div class="keyrow" style="--d:.5s">
            <code class="kv">${b.prefix}<span class="mask">A7f2QmXk9Lp4RtWz</span></code>
            <span class="btn xs cp">Copy</span>
          </div>
          <div class="done" style="--d:3s">✓ Copied to clipboard</div>
          <div class="gone" style="--d:4.6s">
            <code class="kv">${b.prefix}••••••••••••••••</code>
            <span class="gone-t">hidden from now on</span>
          </div>
        </div>
        ${cursor('79%', '46%', 1.5)}
        <span class="press" style="left:79%;top:43%;--d:2.25s"></span>
        ${callout('50%', '84%', 5.4, 'Lost it? Just delete it and make another', 'up')}`);

    /* OpenAI — billing is buried behind the gear */
    case 'billing-oai':
      return frame(b, `
        ${nav(b, 'Billing')}
        <div class="pg">
          <p class="pg-h">Billing · credit balance</p>
          <div class="bal">
            <span class="bal-l">Available</span>
            <span class="bal-v zero">$0.00</span>
            <span class="bal-v five">$5.00</span>
          </div>
          <div class="warnbar" style="--d:.4s">ChatGPT Plus does not count — this is a separate balance</div>
          <div class="btn" style="--d:1.1s">Add to credit balance</div>
          <div class="amts" style="--d:2.6s">
            <span class="amt sel">$5</span><span class="amt">$10</span><span class="amt">$25</span>
          </div>
          <div class="toggle" style="--d:3.9s">
            <span class="tg"><i></i></span> Auto-recharge — leave OFF
          </div>
        </div>
        ${cursor('34%', '66%', 1.5)}
        <span class="press" style="left:34%;top:63%;--d:2.25s"></span>
        ${callout('68%', '26%', 5, 'Separate wallet from ChatGPT')}`);

    /* OpenAI — the permissions trap */
    case 'create-oai':
      return frame(b, `
        ${nav(b, b.keysNav)}
        <div class="pg">
          <p class="pg-h">${b.keysNav}</p>
          <div class="modal wide" style="--d:.3s">
            <span class="modal-h">Create new secret key</span>
            <label class="ff"><span>Name</span>
              <span class="inp sm"><span class="tw">IELTS practice</span><span class="car"></span></span></label>
            <label class="ff"><span>Project</span><span class="inp sm">Default project</span></label>
            <label class="ff"><span>Permissions</span>
              <span class="perm">
                <span class="opt bad" style="--d:2.6s">Read Only <b>← breaks it</b></span>
                <span class="opt bad" style="--d:2.9s">Restricted</span>
                <span class="opt good" style="--d:3.2s">All <b>← pick this</b></span>
              </span></label>
          </div>
        </div>
        ${cursor('62%', '80%', 3.6)}
        <span class="press" style="left:62%;top:77%;--d:4.35s"></span>`);

    /* OpenAI — what to check when it fails */
    case 'trouble':
      return `<div class="tro">
        <div class="tro-row" style="--d:.3s"><span class="tro-n">1</span>
          <span><b>"You exceeded your current quota"</b> — no credit on the account.
          Go back to Billing and add $5. This is by far the most common one.</span></div>
        <div class="tro-row" style="--d:1.4s"><span class="tro-n">2</span>
          <span><b>"Insufficient permissions"</b> — the key was made Read Only.
          Delete it and make a new one with permissions set to All.</span></div>
        <div class="tro-row" style="--d:2.5s"><span class="tro-n">3</span>
          <span><b>"Model not found"</b> — your account cannot use that model yet.
          Change the Model box to <code>gpt-4o-mini</code> and try again.</span></div>
      </div>`;

    /* Gemini — the free-tier pitch */
    case 'gem-free':
      return `<div class="sell">
        <div class="sell-badge" style="--d:.2s">FREE</div>
        <p class="sell-h" style="--d:.5s">No payment card required</p>
        <div class="sell-rows">
          <span style="--d:.9s">✓ Free daily allowance, no card</span>
          <span style="--d:1.3s">✓ Enough for normal IELTS practice</span>
          <span style="--d:1.7s">✓ Sign in with any Google account</span>
          <span class="dim" style="--d:2.3s">— slows down if you go over the daily limit</span>
        </div>
        ${callout('50%', '86%', 3.2, 'Easiest place to start', 'up')}
      </div>`;

    /* Gemini — get the key */
    case 'gem-key':
      return frame(b, `
        <nav class="nv">
          <span class="nv-org">AI Studio</span>
          <span class="on">Get API key</span><span>Chat</span><span>Tune</span><span>History</span>
        </nav>
        <div class="pg">
          <p class="pg-h">API keys</p>
          <div class="none">No keys in this project yet</div>
          <div class="btn" style="--d:.5s">Create API key</div>
          <div class="modal" style="--d:2.3s">
            <span class="modal-h">Choose a project</span>
            <span class="inp sm">My First Project</span>
            <span class="hintline">a project is made for you — the default is fine</span>
            <span class="btn xs">Create key in project</span>
          </div>
        </div>
        ${cursor('34%', '58%', 1.1)}
        <span class="press" style="left:34%;top:55%;--d:1.85s"></span>`);

    /* OpenRouter — what it is */
    case 'or-what':
      return `<div class="hub">
        <div class="hub-key" style="--d:.2s">one key</div>
        <div class="hub-fan">
          <span style="--d:.9s">Claude</span>
          <span style="--d:1.1s">GPT</span>
          <span style="--d:1.3s">Gemini</span>
          <span style="--d:1.5s">Llama</span>
          <span class="freepill" style="--d:1.9s">…and some :free</span>
        </div>
        ${callout('50%', '86%', 2.7, 'Swap model without swapping key', 'up')}
      </div>`;

    /* OpenRouter — credits */
    case 'or-credit':
      return frame(b, `
        ${nav(b, 'Credits')}
        <div class="pg">
          <p class="pg-h">Credits</p>
          <div class="bal">
            <span class="bal-l">Balance</span>
            <span class="bal-v zero">$0.00</span>
            <span class="bal-v five">$5.00</span>
          </div>
          <div class="btn" style="--d:.9s">Add credits</div>
          <div class="orfree" style="--d:3.4s">
            or skip this — use a model ending in <code>:free</code>
          </div>
        </div>
        ${cursor('26%', '55%', 1.3)}
        <span class="press" style="left:26%;top:52%;--d:2.05s"></span>`);

    /* OpenRouter — the model slug step */
    case 'or-model':
      return `<div class="br ours">
        <div class="br-bar"><i></i><i></i><i></i>
          <span class="br-url">your SaidakbaR*IELTS page</span></div>
        <div class="br-body"><div class="pg">
          <p class="pg-h">Connect an AI</p>
          <label class="ff"><span>API key</span><span class="inp sm">sk-or-v1-••••••••</span></label>
          <label class="ff"><span>Model — paste the full slug</span>
            <span class="inp sm"><span class="tw slow">anthropic/claude-sonnet-4.5</span><span class="car"></span></span></label>
          <div class="slugnote" style="--d:3.4s">
            <b>openai/gpt-4o</b> · <b>google/gemini-2.0-flash</b> · <b>…:free</b>
          </div>
        </div></div>
        ${callout('50%', '4%', 4.2, 'Copy the slug from openrouter.ai/models', 'down')}
      </div>`;

    /* 6 — paste it here */
    case 'paste':
      return `<div class="br ours">
        <div class="br-bar"><i></i><i></i><i></i>
          <span class="br-url"><svg class="lock" viewBox="0 0 24 24"><path d="M7 10V7a5 5 0 0110 0v3M5 10h14v10H5z"/></svg>your SaidakbaR*IELTS page</span>
        </div>
        <div class="br-body">
          <div class="pg">
            <p class="pg-h">Connect an AI</p>
            <label class="ff"><span>Provider</span><span class="inp sm">${provider === 'claude' ? 'Claude (Anthropic)' : 'OpenAI'}</span></label>
            <label class="ff"><span>API key</span>
              <span class="inp sm"><span class="tw slow">${b.prefix}A7f2QmXk9Lp4RtWz</span><span class="car"></span></span>
            </label>
            <div class="btn save" style="--d:3.1s">Save</div>
            <div class="done big" style="--d:4.3s">✓ Connected — you're ready</div>
          </div>
        </div>
        ${cursor('22%', '77%', 3.3)}
        <span class="press" style="left:22%;top:74%;--d:4.05s"></span>
      </div>`;
  }
  return '';
}

/* ── Render ────────────────────────────────────────────────────────────── */
function render() {
  const steps = STEPS[provider];
  const s = steps[step];

  const el = $('scene');
  el.innerHTML = `<div class="stage-in">${scene(s.scene)}</div>
    <p class="sub">${s.say}</p>`;
  el.classList.remove('run', 'still', 'paused');
  void el.offsetWidth;                      // restart every CSS animation
  // Playing → animate. Paused (e.g. the user jumped to a step) → show the
  // finished frame, otherwise the stage would sit blank at opacity 0.
  el.classList.add(playing ? 'run' : 'still');

  $('howStep').textContent = `Step ${step + 1} of ${steps.length} — ${s.say}`;

  const tip = $('howTip');
  tip.textContent = s.tip + ' ';
  if (s.link) {
    const a = document.createElement('a');
    a.href = s.link.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.textContent = `Open ${s.link.label} →`;
    tip.appendChild(a);
  }

  $('howDots').innerHTML = '';
  $('howPrev').disabled = step === 0;
  $('howNext').textContent = step === steps.length - 1 ? 'Done' : 'Next';

  document.querySelectorAll('.how-tab').forEach(t =>
    t.classList.toggle('on', t.dataset.p === provider));

  buildTrack();
}

/* ── Transport ─────────────────────────────────────────────────────────── */
function holds() { return STEPS[provider].map(s => s.hold); }

function buildTrack() {
  $('howTrack').innerHTML = STEPS[provider].map((s, i) =>
    `<button type="button" class="seg${i === step ? ' now' : ''}" data-i="${i}"
             aria-label="Step ${i + 1}: ${s.chapter}">
       <span class="seg-bar"><span class="seg-fill" style="width:${i < step ? 100 : 0}%"></span></span>
       <span class="seg-name">${s.chapter}</span>
     </button>`).join('');
  $('howTrack').querySelectorAll('.seg').forEach(btn =>
    btn.addEventListener('click', () => goTo(Number(btn.dataset.i))));
}

const totalMs   = () => holds().reduce((a, b) => a + b, 0);
const elapsedMs = () => holds().slice(0, step).reduce((a, b) => a + b, 0) + elapsedInStep;
const mmss = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

function paintProgress() {
  const fill = $('howTrack').querySelector(`.seg[data-i="${step}"] .seg-fill`);
  if (fill) fill.style.width = `${Math.min(elapsedInStep / holds()[step], 1) * 100}%`;
  $('howClock').textContent = `${mmss(elapsedMs())} / ${mmss(totalMs())}`;
}

function loop() {
  if (!playing) return;
  elapsedInStep = Date.now() - stepStart;
  paintProgress();
  raf = requestAnimationFrame(loop);
}

function play() {
  const el = $('scene');
  // Coming out of a jump-while-paused: the frame is static, so replay it.
  if (el.classList.contains('still')) {
    el.classList.remove('still');
    void el.offsetWidth;
    el.classList.add('run');
    elapsedInStep = 0;
  }
  playing = true;
  $('howPlay').classList.add('on');
  $('howPlay').setAttribute('aria-label', 'Pause');
  el.classList.remove('paused');
  stepStart = Date.now() - elapsedInStep;
  cancelAnimationFrame(raf); loop();
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (step < STEPS[provider].length - 1) { step++; elapsedInStep = 0; render(); play(); }
    else { pause(); elapsedInStep = holds()[step]; paintProgress(); }
  }, holds()[step] - elapsedInStep);
}

function pause() {
  playing = false;
  $('howPlay').classList.remove('on');
  $('howPlay').setAttribute('aria-label', 'Play');
  $('scene').classList.add('paused');       // freezes the CSS animations mid-beat
  clearTimeout(timer); cancelAnimationFrame(raf);
}

function goTo(i) {
  step = Math.max(0, Math.min(i, STEPS[provider].length - 1));
  elapsedInStep = 0;
  render();
  playing ? play() : paintProgress();
}

/* ── Wiring ────────────────────────────────────────────────────────────── */
function close() { pause(); $('howDialog').close(); }

$('howBtn').addEventListener('click', () => {
  provider = $('aiProvider').value || 'claude';
  step = 0; elapsedInStep = 0;
  render();
  $('howDialog').showModal();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) paintProgress();
  else play();
});
$('howClose').addEventListener('click', close);
$('howDialog').addEventListener('click', e => { if (e.target === $('howDialog')) close(); });
$('howDialog').addEventListener('cancel', pause);
$('howPlay').addEventListener('click', () => (playing ? pause() : play()));
$('howPrev').addEventListener('click', () => goTo(step - 1));
$('howNext').addEventListener('click', () => {
  if (step < STEPS[provider].length - 1) goTo(step + 1);
  else { close(); $('aiKey').focus(); }
});
document.querySelectorAll('.how-tab').forEach(t =>
  t.addEventListener('click', () => {
    provider = t.dataset.p;
    $('aiProvider').value = provider;
    $('aiProvider').dispatchEvent(new Event('change'));
    goTo(0);
  }));
$('howDialog').addEventListener('keydown', e => {
  if (e.key === 'ArrowRight') { e.preventDefault(); goTo(step + 1); }
  if (e.key === 'ArrowLeft')  { e.preventDefault(); goTo(step - 1); }
  if (e.code === 'Space')     { e.preventDefault(); playing ? pause() : play(); }
});
