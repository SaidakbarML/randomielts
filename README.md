# SaidakbaR*IELTS

Random real IELTS questions for Speaking and Writing practice, with optional AI marking.

## Run it

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>. (A server is needed rather than double-clicking
`index.html`, because the optional AI layer is an ES module.)

## What's inside

| File | What it is |
|---|---|
| `index.html`, `styles.css`, `app.js` | The site. No frameworks, no build step. Built for phones first. |
| `data/*.js` | 977 real IELTS questions, each with its source. |
| `data/answers.js` | How-to-answer guides + real published band-9 model answers. |
| `data/rubric.js` | **The marking prompt.** One fixed prompt used for every provider. |
| `ai.js` | Optional AI marking. Does nothing until you connect a key. |
| `howto.js` | The animated "how to get a key" player. |
| `logo.png` | Header logo and favicon. |

## Question bank

977 questions, all collected from published IELTS preparation sites — **none are
written by this app**. Each question shows its source, and each data file names
where its set came from.

| Section | Count | Source |
|---|---:|---|
| Speaking Part 1 | 215 | [IELTS Liz](https://ieltsliz.com/ielts-speaking-part-1-topics/) |
| Speaking Part 2 | 29 | [IELTS Liz](https://ieltsliz.com/ielts-speaking-part-2-topics/) |
| Speaking Part 3 | 202 | [IELTS Liz](https://ieltsliz.com/ielts-speaking-part-3-topics/) |
| Writing Task 1 Academic | 74 | [IELTS Mentor](https://www.ielts-mentor.com/writing-sample/academic-writing-task-1) |
| Writing Task 1 General | 19 | [My IELTS Classroom](https://blog.myieltsclassroom.com/recent-ielts-general-training-task-1-questions/) |
| Writing Task 2 | 438 | [IELTS Liz](https://ieltsliz.com/ielts-essay-topics-for-2026/), [IELTS buddy](https://www.ieltsbuddy.com/ielts-writing-questions.html), [IELTS Podcast](https://www.ieltspodcast.com/sample-ielts-task-2-questions/) |

Questions repeat only after every question in a section has been shown once.

## Optional AI marking

Click **Connect AI** and paste your own API key. Four providers are supported:

| Provider | Cost to start | Notes |
|---|---|---|
| **Google Gemini** | **Free** — no card | Easiest by far. Free daily allowance, sign in with any Google account. **Start here if you've never done this.** |
| **Claude** | $5 minimum | Best marking quality in testing. |
| **OpenAI** | $5 minimum | ChatGPT Plus does **not** include API credit — separate bill. |
| **OpenRouter** | $5, or free models | One key reaching Claude/GPT/Gemini/Llama. Model box needs a full slug like `anthropic/claude-sonnet-4.5`. |

Then you can:

- **Speaking** — record your answer, download the audio, get a live transcript,
  and be scored out of 10 with feedback.
- **Writing** — type your answer with a live word counter, and be scored out of 10.
- **Progress** — every score is saved in this browser, and recent scores are sent
  with each new request so the feedback can comment on whether you're improving.

Never used an API before? In the Connect box, press **"I don't have a key — show me
how"**. It plays a short animated walkthrough (about 30 seconds) with play/pause, one
step at a time, and a link to the real page at every step. There are separate versions
for Claude and OpenAI.

### The marking is identical on both providers

Everything about how answers are marked lives in one file, [`data/rubric.js`](data/rubric.js),
and both Claude and OpenAI receive **byte-identical instructions**: the same four IELTS
criteria, the same band anchors, the same hard rules, the same output template. So a
6.5 means the same thing whichever one you connect. Edit that one file to change marking
everywhere, and bump `version` when you do — old saved scores were produced under the
old wording.

Where the providers differ is only in what they allow: OpenAI requests are sent at
`temperature: 0` for repeatability, while Claude Opus 5 rejects `temperature` outright,
so there the levers are the rubric itself plus a fixed effort setting.

### Things to know

- **Your key is stored in this browser's `localStorage` and sent straight to the
  provider.** There is no server in between. Anyone with access to this browser can
  read it — use a key you can rotate, and don't do this on a shared computer.
  Claude calls go through the official `@anthropic-ai/sdk` with
  `dangerouslyAllowBrowser`, which is what browser-side calls require.
- **Speaking is marked from a transcript, not from your voice.** That means
  pronunciation and intonation genuinely cannot be assessed — the prompt tells the
  model to say so rather than guess. Fluency is judged from hesitation, repetition
  and speaking rate. Grammar, vocabulary and task response are marked normally.
- Live speech-to-text uses the browser's built-in recogniser (Chrome, Edge, Safari).
  With an OpenAI key it falls back to Whisper. In other browsers, type your transcript.
- Recording, download, the word counter and the exam timers all work with no key.

## Putting it online

There is no server, no build step and no secrets in the code, so this is a plain
static site — it goes anywhere that serves files.

> ⚠️ **It must be served over HTTPS.** Browsers block the microphone and
> speech-to-text on plain `http://` (except on `localhost`). Every free host below
> gives you HTTPS automatically; on your own VM, use the included `Caddyfile`.

### Push to GitHub → it deploys itself (recommended)

`.github/workflows/deploy.yml` is already in this folder. Set it up once:

```sh
git init
git add -A
git commit -m "IELTS practice site"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/YOUR-REPO.git
git push -u origin main
```

Then on GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

That's it. From now on every `git push` rebuilds and republishes automatically — no
build step, no config, no secrets. Watch it run under the **Actions** tab; the live
URL appears there and under Settings → Pages. You can also redeploy by hand from
Actions → Deploy site → Run workflow.

### Other free hosts

| Host | How |
|---|---|
| **Netlify** | Connect the same GitHub repo — it also redeploys on every push. Or drag the folder onto [app.netlify.com/drop](https://app.netlify.com/drop) for an instant one-off. |
| **Cloudflare Pages** | Connect the repo. Build command: *(leave empty)*. Output directory: `/`. Redeploys on push. |
| **Vercel** | Import the repo, or `npx vercel --prod`. No framework, no build command. Redeploys on push. |

### Your own VM (Oracle Cloud free tier, Hetzner, a Raspberry Pi, anything)

With Docker:

```sh
docker build -t ielts .
docker run -d -p 80:80 --restart unless-stopped ielts
```

With Caddy — recommended, because it gets you HTTPS automatically:

```sh
sudo mkdir -p /var/www/ielts && sudo cp -r . /var/www/ielts
# edit Caddyfile: replace example.com with your domain
caddy run --config Caddyfile
```

No domain? Point a free [DuckDNS](https://duckdns.org) subdomain at the VM's IP and
use that in the `Caddyfile`, or put a [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/)
in front and skip port-forwarding entirely.

### One thing to think about before sharing the link

Each person who uses your deployed site connects **their own** API key — the key never
leaves their browser, and you are never billed for their usage. There is nothing to
configure on the server and no key to put anywhere. That also means every user needs
their own key, which is what the animated walkthrough is for.

## Contact

[Instagram @saidakbar_usmonov1](https://instagram.com/saidakbar_usmonov1) ·
[Telegram @usmonovsaidakbar](https://t.me/usmonovsaidakbar)
