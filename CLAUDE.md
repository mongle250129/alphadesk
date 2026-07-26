# CLAUDE.md — AlphaDesk

Guidance for AI assistants (and humans) working in this repo.

## What this is

AlphaDesk is a **static, front-end-only** fintech portfolio app: an AI multi-agent
investment research desk plus a market dashboard, stock analysis, portfolio/risk view,
and a strategy backtester. **No backend.** It deploys to GitHub Pages.

Primary language of the UI is **Korean** (with English subtitles). Keep that convention
in any new user-facing copy.

## Commands

```bash
npm install
npm run dev        # vite dev server
npm run build      # `tsc --noEmit` (strict typecheck) then `vite build`
npm run preview    # serve dist/ (at /alphadesk/ because of the Pages base path)
```

Always run `npm run build` before committing — the typecheck is the main correctness gate
(there is no test suite). It must pass with **zero** errors (strict, `noUnusedLocals`/
`noUnusedParameters` are on, so remove unused imports).

## Architecture (where things live)

- `src/data/` — **simulated** market data, generated deterministically at module load.
  - `stocks.ts` — the stock universe (`STOCKS`) + `genBars()` OHLC generator. `bySymbol`,
    `closes`, `dayChange`, `windowChange` helpers.
  - `market.ts` — indices, sector performance, breadth, movers, `marketReturns` (for beta).
  - `portfolio.ts` — `HOLDINGS` model portfolio + `positions()` (KRW-based valuation, USD legs × `USDKRW`).
- `src/lib/`
  - `indicators.ts` — pure quant functions (SMA/EMA/RSI/vol/Sharpe/MDD/beta/correlation).
  - `backtest.ts` — `smaCrossover()` long-only backtest engine.
  - `format.ts` — currency/percent/cap formatting; `deltaClass()` for up/down/flat.
  - `rng.ts` — `mulberry32` seeded PRNG + `gauss` + `hashSeed`.
  - `ai/agents.ts` — agent personas, `demoTranscript()` (deterministic script), `computeVerdict()`,
    and `buildSystemPrompt()` / `buildUserPrompt()` for live mode.
  - `ai/client.ts` — provider-agnostic **streaming** (`streamChat`) for Anthropic & OpenAI,
    called **directly from the browser**; localStorage settings load/save.
- `src/components/`
  - `charts.tsx` — **all charts are hand-built SVG.** `Sparkline`, `AreaChart`, `CandleChart`,
    `Donut`, `BarsH`, `Gauge`, `Heatmap`. They size themselves via a `useMeasure` ResizeObserver.
  - `ui.tsx` — `Card`, `Delta`, `StatTile`, `Sidebar`, `Topbar`, `ApiKeyModal`.
  - `icons.tsx` — single `Icon` component (name→path) + `Logo`.
- `src/pages/` — one file per view.
- `src/store.tsx` — app context: **hash-based routing** (`#/stock/AAPL`, `#/desk/005930`, …),
  AI settings, and the API-key modal toggle. `useApp()` is the accessor.
- `src/index.css` — the whole design system (dark "terminal" theme) as CSS custom properties.

## Conventions & gotchas

- **No chart libraries.** If you need a new visualization, add it to `charts.tsx` as SVG.
  Keep marks thin (2px lines), grid recessive, and add a hover tooltip.
- **Charts must be responsive.** Never hard-code an SVG pixel width that a grid child can’t
  shrink below — use `useMeasure` (area/candle) or the `full` prop (Sparkline). A fixed wide
  SVG will force horizontal page overflow. `.grid > *` and `.card` carry `min-width: 0` as a guard.
- **Colors come from CSS variables** in `index.css` (e.g. `--up`, `--down`, `--c-blue`…). The
  categorical palette is a validated data-viz palette (dark steps). Up = green, down = red.
- **All market data is simulated** and must be labeled as such in the UI. Do not present it as
  real quotes. Data is deterministic (seeded) — do not introduce `Math.random()`/`Date.now()`
  into the data layer or renders will differ each load.
- **AI live mode is BYOK.** The key lives only in `localStorage`; requests go browser→provider.
  Anthropic calls require the `anthropic-dangerous-direct-browser-access: true` header (already set).
  Default to demo mode when no key is present; never auto-run live mode (it spends the user's key).
- **Currencies:** KRW stocks vs USD stocks. Use `fmtPrice(value, stock.currency)` and convert
  USD→KRW with `USDKRW` when aggregating into the portfolio's KRW base.
- When adding a Claude model or AI code, prefer the latest Claude models
  (see the model list in `src/lib/ai/client.ts` → `DEFAULT_MODELS`).

## Deployment

- Published to **GitHub Pages via the `gh-pages` branch**: build locally (`npm run build`),
  then publish the contents of `dist/` to the `gh-pages` branch (add an empty `.nojekyll`).
  Live at `https://mongle250129.github.io/alphadesk/`.
- `vite.config.ts` sets `base: "/alphadesk/"` (overridable via `BASE_PATH`). If the repo is
  renamed, update that base or the deployed assets 404.
- Routing is hash-based specifically so GitHub Pages needs no SPA fallback.
- A GitHub Actions workflow (build → `actions/deploy-pages`) is an alternative once the
  pushing token has the `workflow` scope; the `gh-pages` branch method needs no extra scope.

## Adding a stock

Add an entry to `META` in `src/data/stocks.ts` (symbol, market, sector, current `price`,
`driftA`/`volA`, fundamentals, `consensus`). Bars, 52w high/low, and every downstream view
(watchlist, portfolio if held, backtest option, AI desk) pick it up automatically.
