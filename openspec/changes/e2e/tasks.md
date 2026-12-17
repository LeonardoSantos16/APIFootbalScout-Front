# Tasks

## 1. Playwright setup

- [x] 1.1 Add `@playwright/test` as a dev dependency and install Chromium locally (`npx playwright install chromium`); verify `npx playwright --version` prints the installed version
- [x] 1.2 `e2e/playwright.config.ts` with the server, projects, retries, trace and reporters from design.md, and the `e2e` script in `package.json`; verify `npm run e2e -- --list` starts without errors and lists no tests
- [x] 1.3 `e2e/tsconfig.json` referenced by the root `tsconfig.json`; `test-results/` and `playwright-report/` in `.gitignore` and in the `ignorePatterns` of `.oxlintrc.json`; verify `npm run typecheck` and `npm run lint` pass. Group 1 goes in one `chore:` commit

## 2. Seed the mock session once

- [x] 2.1 Unit tests (`test:` red): seeding the `dev:mock` session saves Ana's session and the `scout.mock.seeded` mark on an empty `localStorage`; keeps an existing session untouched; does not seed again when the mark is there and the session was cleared by "Sair"
- [x] 2.2 Green in one `fix:` commit: extract the seeding from `src/mocks/browser.ts` into a tested function inside `src/mocks/`; verify with `npm test` and, in `npm run dev:mock`, "Sair" followed by a reload stays on "Entrar"

## 3. Journeys

Each journey goes in its own `test:` commit, after it passes locally in both projects that run it. A failure that points at app code becomes a separate `fix:` commit with its unit test.

- [x] 3.1 `e2e/support/` helpers (`signOut`, `searchFromTopBar`, `apiRequests`) together with `navegacao.spec.ts`: home with "Olá, Ana." and the four shortlists; `/xyz` and `/jogadores/abc` show "Página não encontrada."; at 375px "Menu" opens, "Shortlists" navigates with `aria-current="page"` and the menu closes; verify with `npm run e2e -- navegacao`
- [x] 3.2 `sessao.spec.ts`: "Sair", open `/shortlists`, sign in as Ana and land on `/shortlists`; "Criar conta" with a new e-mail lands signed in with the new name; verify with `npm run e2e -- sessao`
- [x] 3.3 `busca-e-metricas.spec.ts` (`@mobile`): search "rafael" from the top bar, open 1001, "Métricas", change the recorte, the URL carries it and a reload keeps it with the seven lines; verify with `npm run e2e -- busca-e-metricas` in both projects
- [x] 3.4 `comparacao.spec.ts`: from 1001, pick 1006 through the search and see both players side by side; with 1003 the rejection shows its reason; verify with `npm run e2e -- comparacao`
- [x] 3.5 `acompanhamento.spec.ts`: 1008 "Acompanhar" opens the panel with the baseline window and the three aferições; verify with `npm run e2e -- acompanhamento`
- [x] 3.6 `relatorio.spec.ts`: on 1003, create a rascunho, fill it, finalize it, create a correção and see the chain in the timeline; verify with `npm run e2e -- relatorio`
- [x] 3.7 `shortlist.spec.ts` (`@mobile`): create a shortlist, add 1001 and 1006 from the player band, move one up with "Subir" by keyboard and see the priorities swap, remove one; verify with `npm run e2e -- shortlist` in both projects
- [x] 3.8 `renovacao.spec.ts`: more than 20 API calls across the tabs of three players, the last page still loads and the URL never passed through `/entrar`; verify with `npm run e2e -- renovacao`
- [x] 3.9 `erro.spec.ts`: search "erro" shows "Não foi possível buscar agora." and "Tentar de novo" sends a new search request; verify with `npm run e2e -- erro`

## 4. CI

- [ ] 4.1 Job `e2e` in `.github/workflows/ci.yml` (`needs: verify`, Chromium with `--with-deps`, report and traces uploaded on failure) in a `ci:` commit; verify on the pull request that the job runs after `verify` and is green

## 5. Documentation

- [ ] 5.1 `CLAUDE.md`: the `npm run e2e` command, the `dev:mock` signing in only on the first visit (clear site data to reset), Playwright in place and the `e2e/` folder in the architecture; `docs/planejamento-base.md` with item 1 done; verify the commands as documented

## 6. Verification

- [ ] 6.1 `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` and `npm run e2e` pass locally; the HTML report shows every journey in `desktop` and the `@mobile` ones in `mobile`, with no flaky retries

## 7. Retrospective

- [ ] 7.1 Retrospective: what the grilling and the design did not foresee, adjustments to `CLAUDE.md`, the `scout-ui` skill and `docs/planejamento-base.md` (item 11 inherits the CI), before `/openspec-archive-change`

## Workflow follow-up

- Make the `e2e` job required on `develop` and `main` in the GitHub branch protection after the PR is green.
- Archive the change with `/openspec-archive-change`.
