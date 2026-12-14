# Goalshi

Goalshi estimates the chance of reaching $10,000 in monthly recurring revenue by Jan 11, 2027.
Adjust price, outreach, time and proof to compare scenarios. This is a practice estimate based on assumptions.

Use Node 24 and run the following commands from the repository root.

```bash
npm ci
npm test           # model + copy tests
npm run dev        # local site
npm run build      # type check and build the web app
```

- The model lives in `src/model.ts` (pure functions, unit tested in `src/model.test.ts`).
- The [parameter audit](docs/parameter-audit.md) explains all 12 inputs, the sales assumptions and the checks in `src/audit.test.ts`.
- Slider ranges, defaults and help text live in `src/inputs.ts`.
- Slider state is kept in the URL, so a setup can be shared as a link.

## Design

Goalshi uses its own step mark, deep teal controls and warm coral for the opposite outcome.
The header, chart and plan controls support light and dark mode. The practice notice stays visible on phones.

## Browser checks

The dev workflow tests the production build with Chrome. Screenshots stay on the runner.
To repeat the checks locally, install the separate test tools once and start the preview.

```bash
npm install --prefix scripts --no-package-lock --ignore-scripts
npm run preview -- --host 127.0.0.1 --strictPort
```

In a second terminal set `CHROME_PATH` to the installed Chrome executable, or run
`npx --prefix scripts playwright install chromium` for the screenshots and use a system Chrome for Lighthouse.

```bash
npm run screenshots
npm run lighthouse --prefix scripts
```

The browser tests check keyboard and touch controls, shared links, reset, accessible names,
contrast and horizontal overflow. The phone sizes use Chrome emulation. Real iOS testing is separate.
Look in `screenshots/` for PNGs and the mobile Lighthouse report. The minimum scores are 95 for
performance, best practices and SEO, and 100 for accessibility.

## Deploy (Vercel)

The preview is private for now. The dev checks do not deploy. Confirm access protection before enabling a hosted preview. Keep private previews owner-only and exclude them from indexing. The release build asks search engines to skip shared query URLs. Search settings do not control access.

`vercel.json` configures the web build to install with `npm ci`, build with `npm run build`, and serve `dist`. Built assets are cached for a year
(their file names change on every build, so updates still show up right away).

## Sharing a setup

"Copy link" in the header copies a link with your current slider values. Opening it loads
that exact setup. Only values that differ from the defaults go in the link.

## Artifact build (claude.ai page)

`npm run build:artifact` builds a copy for a sandboxed claude.ai artifact into `dist-artifact/`
(relative paths). Links there can't carry slider values, so in that build sliders are remembered in
your browser and the button is "Copy setup", which copies a text summary instead of a link.
