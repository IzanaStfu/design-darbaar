# Design Darbaar — AI Poster & Menu Cover Studio

[![Made with pollinations.ai](badge-made-with.svg)](https://pollinations.ai)

Generate menu covers, restaurant posters, logos, Instagram posts, wedding
invitation art and product shots with [Pollinations](https://pollinations.ai)
AI models — from your browser, spending **your own Pollen** via
[Pollinations Pay (Bring Your Own Pollen)](https://github.com/pollinations/pollinations/blob/main/BRING_YOUR_OWN_POLLEN.md).

![Design Darbaar screenshot](screenshot.png)

## Features

- **6 design presets** — Menu Cover, Restaurant Poster, Logo, Instagram Post,
  Wedding Invite Art, Product Shot — each with a tuned prompt template and
  sensible size options (portrait, square, story, banner).
- **Style directions** — Awadhi luxury (maroon & gold), heritage parchment,
  minimal modern, bold & vivid, dark candlelight, bright pastel.
- **Prompt enhancer** — rewrites your prompt with a Pollinations text model
  (`openai/gpt-5.4-nano`) before generating.
- **Selectable image models** — FLUX.1 Schnell by default (cheapest,
  ~0.002 Pollen/image), plus Z-Image Turbo, FLUX.2 Klein 4B and FLUX.1.1 Pro.
- **Download PNG**, one-click variations, and a browser-local history gallery.
- **No backend, no build step** — plain `index.html` + `app.js` + `style.css`.

## How Pollinations Pay works here

1. You click **Connect with Pollinations** and approve access on
   enter.pollinations.ai, choosing your own budget and expiry.
2. The app receives a scoped key (`sk_...`) via the OAuth authorization-code
   flow with PKCE (S256). The key is kept in the tab's `sessionStorage` only
   and is sent only to `gen.pollinations.ai`.
3. Every generation is billed to **your** Pollen balance. You can revoke the
   key anytime from your Pollinations dashboard. The app never sees or stores
   your password, and no secret key ships in this code.

## Setup (for the app owner)

1. Deploy the app (see below) and note its exact public URL,
   e.g. `https://your-username.github.io/design-darbaar/`.
2. Go to [enter.pollinations.ai/keys](https://enter.pollinations.ai/keys),
   open the **App** tab → **Create**. Name it `Design Darbaar` and add the
   deployed URL as a **Redirect URI** (exact match, including trailing slash).
3. Copy the publishable App Key (`pk_...`) into `config.js` as `APP_KEY`.
   This key is publishable — it is safe in client code. Never put an `sk_`
   secret key in this repo.
4. Redeploy. The consent screen now shows the app name, and usage is
   attributed to your account.

Without an App Key the app still works: sign-in succeeds and the consent
screen shows the site hostname instead of the app name.

## Deploy

Any static host works. GitHub Pages:

1. Push this folder to a public GitHub repository.
2. Repo **Settings → Pages → Build and deployment**: source `main` branch,
   root folder.
3. Your app goes live at `https://<username>.github.io/<repo>/`.

Netlify / Vercel / Cloudflare Pages: drag-and-drop or connect the repo, no
build command, publish directory = repo root.

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

For local OAuth testing, register `http://localhost:8000/` as a Redirect URI
on your App Key (loopback matches any port).

## Tech notes

- Image generation: `GET https://gen.pollinations.ai/image/{prompt}` with
  `model`, `width`, `height`, `seed` and `Authorization: Bearer <user key>`.
- Prompt enhancing: `POST https://gen.pollinations.ai/v1/chat/completions`.
- Auth: `https://enter.pollinations.ai/authorize` (code + PKCE) →
  `POST https://enter.pollinations.ai/api/oauth/token`. The legacy
  `#api_key=` fragment callback is also handled.

Built by Talib Tariq, Lucknow — designer & video editor.
