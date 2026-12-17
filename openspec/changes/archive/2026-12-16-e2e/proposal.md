# Proposal

## Why

Every feature (items 2 to 9) is covered by unit and screen tests that run the real router in jsdom. Nothing proves that the journeys still work in a real browser: MSW in a service worker, the real `localStorage`, the token renewal across many calls, focus and scroll, and the 375px layout. Item 10 of `docs/planejamento-base.md` (testes e2e, no back-end identifier) adds Playwright against `dev:mock` and runs it in the CI. It also absorbs item 1 (CI), which never had a grilling: what the CI lacked to be the safety net of the flow was exactly the e2e job. The decisions are in `docs/grilling/e2e.md` (Q1 to Q11).

## What Changes

- Playwright, Chromium only, against `vite --mode mock` on port 5174 started by Playwright's `webServer`, reusing a running server outside the CI. Two projects: desktop for every journey and a 375px phone viewport for the journeys tagged `@mobile`.
- Eight journeys, one file each, on the happy path: sessão (sair, open a protected route, entrar and land on it; criar conta), busca -> perfil -> métricas with a recorte change that survives a reload, comparação, acompanhamento, relatório (rascunho to correção), shortlist (create, add from the profile, reprioritize by keyboard, remove), navegação (phone menu, "Página não encontrada.", home with the shortlists) and token renewal past the mock's 20 calls. Plus one `502` case with "Tentar de novo".
- The `dev:mock` seeds Ana's session only once per browser, marked in `localStorage`, so that "Sair" followed by a reload stays signed out. Clearing `localStorage` returns to the factory state. Each Playwright test starts in a fresh context, still signed in.
- A CI job `e2e` that needs `verify`, installs only Chromium and uploads the HTML report and traces when it fails, with two retries in the CI and none locally.
- Item 1 (CI) is marked as done by this change in `docs/planejamento-base.md`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. The change sets `skip_specs: true`: the e2e journeys check the scenarios the feature specs already state, and the mock seeding is development infrastructure, not app behavior.

## Impact

- **Code:** new `e2e/` folder (`playwright.config.ts`, journeys, `support/` helpers, own `tsconfig`), referenced by the root `tsconfig.json` so `tsc -b` checks it; `src/mocks/browser.ts` (seed once); `.github/workflows/ci.yml` (new job); `.gitignore` (`test-results/`, `playwright-report/`); `package.json` (`e2e` script).
- **API:** none; everything runs against MSW.
- **Architecture:** no ADR applies or changes.
- **Dependencies:** `@playwright/test` (dev).
- **Docs:** `CLAUDE.md` (the `dev:mock` signs in only on the first visit, the `e2e` command, Playwright in place); `docs/planejamento-base.md`.
- **Depends on:** items 2 to 9, whose journeys it walks through, especially item 9 (Navegação: the final shell).
- **Unblocks:** item 11 (deploy), which deploys from `main` with a green CI.

### Out of scope

- Visual regression over the stories (recorded in `docs/divida-tecnica.md`).
- Automated accessibility checks (axe).
- Firefox and WebKit.
- Rejected and error states of each page beyond the single `502` case: they stay in the unit tests.
- Running the e2e against the real API.
