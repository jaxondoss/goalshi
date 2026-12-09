# Break Odds

A one-page market for one question: **Will Jaxon hit $10,000 MRR by Jan 11, 2027?**
Move the sliders on the right and the YES/NO odds update live.

```bash
npm install
npm run dev        # local site
npm test           # model + copy tests
npm run screenshots  # desktop + phone screenshots into ./screenshots (needs a running preview)
```

- The model lives in `src/model.ts` (pure functions, unit tested in `src/model.test.ts`).
- Slider ranges, defaults and help text live in `src/inputs.ts`.
- Slider state is kept in the URL, so a setup can be shared as a link.

## Design note

Styled after a prediction-market page. The live Kalshi brand kit could not be fetched from the build
environment, so **the colours and font are approximations**: YES green `#00B386`, NO red `#E5484D`,
white page, near-black ink `#0B0D0E`, greys `#5F6B76` / `#9AA4AD`, Inter. No Kalshi logo or name is used.

## Deploy (Vercel)

Import the repo at vercel.com and pick the branch to deploy. `vercel.json` sets the rest:
install with `npm ci`, build with `npm run build`, serve `dist`. Built assets are cached for a year
(their file names change on every build, so updates still show up right away).

## Sharing a setup

"Copy link" in the slider panel copies a link with your current slider values. Opening it loads
that exact setup. Only values that differ from the defaults go in the link.

## Artifact build (claude.ai page)

`npm run build:artifact` builds a copy for a sandboxed claude.ai artifact into `dist-artifact/`
(relative paths). Links there can't carry slider values, so in that build sliders are remembered in
your browser and the button is "Copy setup", which copies a text summary instead of a link.
