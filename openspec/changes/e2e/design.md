# Design

## Context

`npm run dev:mock` is `vite --mode mock`; `.env.mock` sets `VITE_API_MOCK=true`, and `src/main.tsx` then starts the MSW worker (`onUnhandledRequest: 'bypass'`) before the router. `src/mocks/browser.ts` runs on every page load: it resets the `authStore` with the access token expiring every 20 uses and, when `readSession()` finds nothing, saves `seedSession()` (Ana). The other mock stores (acompanhamento, relatório, shortlist) also start from their fixtures on every load. Mock tokens (`mock-access:<version>:<email>`) are parsed without state, so a reload with a stored session stays signed in, but accounts created through "Criar conta" are gone after a reload.

`tsconfig.json` references `tsconfig.app.json` (src) and `tsconfig.node.json` (`vite.config.ts`). `oxlint` runs on the whole repo with `.oxlintrc.json`. Vitest only includes `src/**/*.test.{ts,tsx}`, so files under `e2e/` never reach it. `.github/workflows/ci.yml` has one job, `verify`, on push to `main` and on pull requests.

Decisions are in `docs/grilling/e2e.md` (Q1 to Q11). No screen, so no wireframe. No ADR applies; none changes.

## Goals / Non-Goals

**Goals:**
- Each journey runs alone, in any order and in parallel, starting from a fresh browser context with the mock's factory state.
- Selectors are the accessible role and the pt-BR text of the page, so a test fails when the text or the role drifts from the specs.
- A failure in the CI can be diagnosed from the uploaded report and trace, without reproducing it locally.

**Non-Goals:**
- Replacing unit tests: per-state checks (rejected, empty, each `code`) stay in `src/`.
- Intercepting requests with `page.route`: requests answered by the MSW service worker never reach Playwright's routing, and blocking service workers would remove the mock.

## Decisions

### Server and projects

`e2e/playwright.config.ts`:

| Setting | Value | Why |
| --- | --- | --- |
| `webServer.command` | `npx vite --mode mock --port 5174 --strictPort` | separate port from a manual `dev:mock` on 5173; `--strictPort` fails instead of silently moving |
| `webServer.reuseExistingServer` | `!process.env.CI` | a running e2e server is reused locally |
| `use.baseURL` | `http://localhost:5174` | |
| `use.trace` | `retain-on-failure` | the trace of a failed attempt goes into the report |
| `retries` | `process.env.CI ? 2 : 0` | |
| `forbidOnly` | `!!process.env.CI` | |
| `reporter` | `html` (`open: 'never'`) plus `list` locally, `github` in the CI | |
| projects | `desktop` (Desktop Chrome) runs everything; `mobile` (Chromium, 375x812, `isMobile`, `hasTouch`) runs `grep: /@mobile/` | Q5 |

A `globalSetup` (`e2e/support/warmup.ts`) opens each page once before the suite and ends signed out on "Entrar": a cold Vite compiles every module on its first request, and with four workers the first wave of tests waited more than 10 s for `me` and the route chunks. Warming in the test setup keeps `vite.config.ts` untouched.

The config lives in `e2e/` with `testDir: '.'` and `outputDir`/report folders at the repo root (`test-results/`, `playwright-report/`), both git-ignored. The script is `"e2e": "playwright test -c e2e"`.

Alternative rejected: `vite build --mode mock` + `vite preview` (closer to production, but a build with MSW that item 11 wants out of the build, and a second build per CI run).

### Starting signed out (mock change)

`src/mocks/browser.ts` seeds only when `readSession()` is empty **and** `localStorage` has no `scout.mock.seeded`; after seeding it sets the mark. "Sair" clears `scout.session` but not the mark, so a reload stays signed out. A fresh Playwright context has an empty `localStorage`, so every test starts signed in as Ana. The key stays inside `src/mocks/` (it is mock infrastructure, not the session module of ADR 0001). Behavior for a manual `dev:mock` user: signed in on the first visit; after "Sair", signed out until signing in again with Ana's credentials or clearing site data.

Alternatives rejected: a URL flag read by the mock (test-only switch in the running app); testing the kept destination only through a refused refresh (does not cover opening a protected URL signed out).

### Journeys

One file per journey in `e2e/`, `test.describe` named in pt-BR, tests in pt-BR. Mock data from `CLAUDE.md`.

| File | Journey | Tags |
| --- | --- | --- |
| `sessao.spec.ts` | "Sair" -> open `/shortlists` -> `/entrar?redirecionar=` -> sign in as Ana -> lands on `/shortlists`; from `/entrar`, "Criar conta" with a new e-mail lands signed in with the new name in the top bar | |
| `busca-e-metricas.spec.ts` | search "rafael" from the top bar -> profile of 1001 -> "Métricas" tab -> change the recorte -> URL carries it -> reload keeps the same recorte and the seven lines | `@mobile` |
| `comparacao.spec.ts` | 1001 "Comparação" -> pick 1006 through the search -> table with both names; change `com` to 1003 -> the rejection with its reason | |
| `acompanhamento.spec.ts` | 1008 "Acompanhamento" -> "Acompanhar" -> the panel with the baseline window and the three aferições | |
| `relatorio.spec.ts` | 1003 "Relatórios" (no relatório) -> new rascunho -> fill nota, parecer and the lists -> finalize -> create a correção -> the timeline shows the chain | |
| `shortlist.spec.ts` | "Shortlists" -> create one -> through the top search, "Adicionar à shortlist" from the bands of 1001 and 1006 -> "Ver shortlist" -> "Subir" by keyboard (the drag handle is hidden at 375px; dragging by keyboard stays in the unit tests) -> priorities swap -> remove one | `@mobile` |
| `navegacao.spec.ts` | home shows "Olá, Ana." and the four shortlists; `/xyz` and `/jogadores/abc` show "Página não encontrada."; at 375px "Menu" opens, navigates to "Shortlists" with `aria-current` and closes | `@mobile` (the menu test only) |
| `renovacao.spec.ts` | open five players through the top search and walk through their tabs, without reloading (a reload resets the mock's token uses), until more than 20 API calls were made (counted with `page.on('request')` on `/api/`); a refresh happened, a page still loads and the URL never passed through `/entrar` | |
| `erro.spec.ts` | search "erro" -> "Não foi possível buscar agora." with "Tentar de novo"; clicking it sends a new search request and keeps the message | |

Exact strings come from the feature specs in `openspec/specs/` while writing each file; where the table paraphrases a label, the spec text wins.

### Support

`e2e/support/` holds small helpers, no page objects: `signOut(page)` (clicks "Sair" in the top bar or in the phone menu), `searchFromTopBar(page, term)`, `apiRequests(page)` (counter for the renewal journey). Selectors: `getByRole` with `name`, `getByLabel`, `getByText` only for plain text; never CSS classes (CSS Modules hash them) nor `data-testid`.

### TypeScript and lint

`e2e/tsconfig.json` (node types, `module: esnext` with `moduleResolution: bundler` so imports need no extension, `noEmit`, strict, same unused checks as `tsconfig.node.json`) added to the `references` of `tsconfig.json`, so `npm run typecheck` covers it. oxlint already covers the folder; `test-results/` and `playwright-report/` go into `.gitignore` and `ignorePatterns`.

### CI

New job in `.github/workflows/ci.yml`:

```yaml
e2e:
  needs: verify
  runs-on: ubuntu-latest
  steps:
    - checkout, setup-node 24 with npm cache, npm ci
    - npx playwright install --with-deps chromium
    - npm run e2e
    - upload-artifact playwright-report/ and test-results/ when failure(), 7 days
```

`verify` keeps its steps. The Playwright browser is not cached: `--with-deps chromium` takes about a minute and the cache keyed by the Playwright version saves little for one browser.

## Risks / Trade-offs

- [Dev server cold start, Vite compiling routes on first hit] → `webServer.timeout` of 120 s, the `expect` timeout raised to 10 s and the warm-up `globalSetup`; without the warm-up the first parallel wave failed on every cold run.
- [MSW worker not ready when the test acts] → `main.tsx` awaits `worker.start` before rendering, so waiting for the first heading is enough; no extra wait.
- [The 20-call expiry makes any long journey exercise renewal, so a renewal bug fails unrelated journeys] → accepted; `renovacao.spec.ts` fails with the clearest message and the trace shows the `401` and the refresh.
- [Created data (account, shortlist, relatório) is lost on reload] → journeys that create data stay inside the SPA until they assert on it.
- [Flaky tests hidden by retries] → retries only in the CI, and the `github` reporter marks flaky tests in the run summary.
- [Seed-once changes the manual `dev:mock`] → documented in `CLAUDE.md`; clearing site data restores the old behavior.

## Migration Plan

No deploy. The `e2e` job becomes required on `develop` and `main` in the branch protection only after it is green on this change's PR (a manual GitHub setting, outside this change).
