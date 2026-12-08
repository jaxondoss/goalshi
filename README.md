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
