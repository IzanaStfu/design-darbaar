# Pollinations App Submission — Design Darbaar

Draft for the APP-SUBMISSION issue form on
https://github.com/pollinations/pollinations/issues/new/choose
(fill the three blanks, attach `screenshot.png`, then submit).

| Field | Value |
|---|---|
| App name | Design Darbaar — AI Poster & Menu Cover Studio |
| App URL | _[BLANK: live deployed URL, e.g. https://USERNAME.github.io/design-darbaar/]_ |
| Repository URL | _[BLANK: https://github.com/USERNAME/design-darbaar]_ |
| GitHub username | _[BLANK: USERNAME]_ |
| Description | Generate menu covers, restaurant posters, logos, Instagram posts, wedding invite art and product shots with Pollinations image models. Six design presets with tuned prompt templates and sizes, a text-model prompt enhancer, selectable FLUX/Z-Image models, PNG download and local history. Users connect with Pollinations Pay (BYOP OAuth + PKCE) and spend their own Pollen. |
| Category | image |
| Platform | web |
| Language | en |
| Screenshot | `screenshot.png` (1280×720, attach to the issue) |
| Made-with badge | Yes — official badge on the app page footer and in the repo README |
| BYOP | Yes — OAuth authorization-code flow with PKCE; users approve their own budget/expiry and pay from their own balance |

## Notes for reviewers

- Static single-page app, no backend, no build step.
- Default image model `black-forest-labs/flux.1-schnell`; also offers
  `tongyi-mai/z-image-turbo`, `black-forest-labs/flux.2-klein-4b`,
  `black-forest-labs/flux.1.1-pro`. Prompt enhancer uses
  `openai/gpt-5.4-nano` via `/v1/chat/completions`.
- The user's scoped key is kept in `sessionStorage` only and sent only to
  `gen.pollinations.ai`. No secret key is shipped in the code; the publishable
  App Key (`pk_...`) lives in `config.js`.
