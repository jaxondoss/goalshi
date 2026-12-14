# Handoff: Goalshi (repo: jaxondoss/goalshi, branch: dev)

You are taking over a working v1 web app and iterating it toward an App Store release that could
realistically reach 100k users. Read this whole file before changing anything.

## What exists today (v1)

A one-page "prediction market" for one question: **Will Jaxon hit $10,000 MRR by Jan 11, 2027?**
Sliders (price, niche, outreach, time, proof) feed a probability model; the page shows the odds as a
market: big "% chance", Yes/No bar and prices, price-history chart, strike ladder ($2.5k to $10k),
key stats, an Audit panel with the best single moves, and rules. Light and dark mode.

- Stack: Vite + React 19 + TypeScript, plain CSS with tokens (`light-dark()`), plain SVG chart, Vitest.
- Live preview (owner only for now): Claude artifact "Goalshi v1". Web deploy target: Vercel (`vercel.json`).

```bash
npm ci
npm run dev              # local site
npm test                 # 18 tests: model calibration, formatting, share links, no em dashes
npm run build            # web build -> dist/
npm run build:artifact   # sandboxed claude.ai build -> dist-artifact/ (relative paths, no URL state)
npm run preview & npm run screenshots   # Playwright desktop + phone screenshots -> screenshots/
```

## Map of the code

| File | What it holds |
|---|---|
| `src/model.ts` | The odds model. Pure functions: `computeOdds`, `poissonCdf`, `ladder`, `topLevers`, formatting. |
| `src/model.test.ts` | Calibration tests. **These numbers are the spec.** |
| `src/inputs.ts` | Every slider: range, step, default, label, "why this matters" text, audit phrasing. |
| `src/url.ts`, `src/storage.ts`, `src/env.ts` | Setup in the URL (web) or localStorage (artifact build). |
| `src/App.tsx` | State, price history (a point per settled change), layout areas. |
| `src/components/*` | MarketTop, PriceChart, StrikeLadder, Insights (stats, audit, rules), OrderPanel (sliders). |
| `src/styles.css` | Tokens first (light and dark), then layout; one column under 900px. |

## Rules from the owner (keep these)

1. Work on `dev`. Commit small and often. **Never push to `main` without asking the owner.**
2. Ask before anything big: pushing to main, deleting things, paid services, store submissions.
3. Prove it works: run `npm test` and show desktop + phone screenshots before calling anything done.
   If something fails, say so plainly.
4. No em dashes in any UI copy (a test enforces it). Plain words.
5. The model's calibration must keep passing: defaults under 1%, mid case about 2.6%, all-in case
   about 15% (see `model.test.ts`). Change the formulas only on purpose, and update tests with a reason.
6. Never use Kalshi's name, logo or trade dress. The look is "a prediction market", not a copy of one.
7. Explain each step in plain words, keep a checklist (done / working / blocked), use tables.

## Reality check before "100k users on the App Store"

Be honest with the owner about these; they decide the roadmap.

- **The audience today is one person.** Nobody else will download "Will Jaxon hit $10k MRR". To reach
  100k users the product must become: *anyone sets a goal and a deadline, answers a few questions,
  and gets live odds plus the moves that raise them.* Jaxon's market becomes the demo/template.
- **The model is specific to an agency's sales funnel.** Generalizing means goal templates
  (MRR/sales, fitness, savings, job search, launch a product), each with its own inputs and a model
  that is transparent and tested like this one. Do not fake precision: say the odds are an estimate.
- **Apple guideline 4.2 (minimum functionality)** rejects apps that are just a wrapped website.
  A Capacitor (or React Native) app needs real native value: local notifications for daily check-ins,
  home-screen widget with today's odds, offline storage, haptics, share sheet.
- **Guideline 5.3 / gambling optics:** no real money, no "bet" language, no payouts. Reword
  "Yes at 4¢ pays 25x" to something like "Odds of 25 to 1". Keep "practice, no real money" visible.
- **Store basics:** accounts or private local data, privacy policy, data deletion, age rating,
  App Store screenshots and copy, crash reporting, analytics with consent.
- **Growth:** shareable result cards (image of your odds), weekly progress updates that move the
  chart with real logged results (not just sliders), streaks. 100k is a growth target, not a code target.

## Suggested milestones (each ends with tests + screenshots + a commit on dev)

| # | Milestone | Done means |
|---|---|---|
| 1 | Polish v1 web | Lighthouse 95+ on mobile, a11y checks pass, Vercel deploy live |
| 2 | Generic goals | User creates a market: goal, target, deadline, template; Jaxon's market is a preset |
| 3 | Real progress | Log real results (closes, dollars, workouts); odds update from actuals + plan |
| 4 | Native shell | Capacitor iOS app: local storage, daily reminder notification, widget, haptics |
| 5 | Store-ready | Onboarding, privacy policy, data export/delete, App Store assets, TestFlight build |
| 6 | Growth loop | Share cards, weekly recap, referral link; measure activation and day-7 retention |

Ask the owner before Milestone 4 (Apple Developer account, $99/year) and before any store submission.
