# Grilling: Testes e2e

Decisoes fechadas no grilling do item 10 de [planejamento-base.md](../planejamento-base.md), que absorve o item 1 (CI). Sao a entrada da change `e2e` no OpenSpec. Sem tela, o item pula o wireframe. Pendencias em [divida-tecnica.md](../divida-tecnica.md).

## Fatos do codigo

Conferidos antes e durante o grilling, mudam as respostas abaixo:

- `src/mocks/browser.ts` roda a cada carregamento de pagina: zera o `authStore` (com o access token vencendo a cada 20 chamadas) e, se nao ha sessao no `localStorage`, grava uma nova da Ana. "Sair" seguido de recarregar entra de novo.
- O mesmo reset apaga as contas criadas no `dev:mock`; os stores de acompanhamento, relatorio e shortlist tambem voltam ao estado inicial a cada carregamento.
- Os tokens do mock (`mock-access:<versao>:<e-mail>`) sao conferidos sem estado: recarregar com sessao continua logado.
- O MSW sobe no navegador com `onUnhandledRequest: 'bypass'`.
- A CI (`.github/workflows/ci.yml`) tem um job so, `verify`, em push na `main` e em pull request: `gen:*` com `git diff --exit-code`, `lint`, `typecheck`, `test`, `build` e `build-storybook`.
- 76 arquivos de teste de unidade, 50 stories e 11 capabilities em `openspec/specs/`. Os testes de tela usam `renderRoute` com o roteador real no jsdom.

## Nome e escopo

- **Q1.** Change `e2e`, com `skip_specs: true`, na branch `chore/e2e`. Absorve o item 1 (CI), que nunca teve grilling: o que faltava para a CI servir de rede de seguranca era o e2e. O item 1 fica concluido no plano, apontando para esta change.

## Servidor e sessao

- **Q2. Servidor:** `vite --mode mock` na porta 5174, subido pelo `webServer` do Playwright, com `reuseExistingServer` fora da CI. Um `globalSetup` abre cada pagina uma vez antes da suite (decidido na implementacao: com o Vite frio, a primeira leva em paralelo passava dos 10 s de espera). Sem build com o MSW, que o item 11 quer fora do build.
- **Q3. Comecar deslogado:** pela interface, com "Sair". Nada no codigo de producao existe so para o teste.
- **Q11. Rota protegida sem sessao:** o mock cria a sessao uma vez so por navegador, marcada em `scout.mock.seeded` no `localStorage`. Depois de "Sair", recarregar continua deslogado, como esperaria quem usa o `dev:mock` a mao; limpar o `localStorage` volta ao estado de fabrica. Cada teste comeca num contexto novo do Playwright, portanto logado. Entra como `fix:` do mock, com o `CLAUDE.md` atualizado. "Criar conta" segue navegando pela SPA, sem recarregar, ate usar a conta nova.

## Cobertura

- **Q4. Jornadas:** o e2e cobre o que atravessa telas e o que o jsdom nao prova (MSW no navegador, `localStorage` real, renovacao do token, foco e rolagem, 375px). Os estados de recusa e erro de cada tela continuam nos testes de unidade. Uma jornada por arquivo, no caminho feliz:
  1. Sessao: sair, abrir uma rota protegida, entrar e cair no destino; criar conta.
  2. Busca -> perfil -> metricas com troca de recorte; o recorte na URL sobrevive ao recarregar.
  3. Comparacao: escolher o segundo jogador pela busca, ver a realizada e uma recusada.
  4. Acompanhamento: abrir o do 1008 e ler o painel.
  5. Relatorio: criar rascunho, preencher, finalizar, criar correcao e ver a linha do tempo.
  6. Shortlist: criar, adicionar pelo perfil, repriorizar por teclado em "Subir" (a alca de arrastar nao aparece em 375px), remover.
  7. Navegacao: menu do celular em 375px, pagina nao encontrada, inicio com as shortlists.
  8. Renovacao: uma jornada que passa das 20 chamadas sem derrubar a sessao, sem recarregar a pagina, porque recarregar zera a contagem do mock.

  Mais um caso de `502` com "Tentar de novo".
- **Q5. Navegadores:** Chromium em desktop para todas as jornadas e um projeto em 375px (Chromium com viewport de celular) que roda so as marcadas `@mobile`: navegacao, busca -> perfil -> abas e shortlist. Firefox e WebKit ficam de fora.
- **Q6. Regressao visual:** fora deste item, registrada em `divida-tecnica.md`. As baselines mudam entre Windows e Linux e teriam de sair da imagem Docker do Playwright para as 50 stories; com um olheiro como usuario, o custo de manter ainda nao se paga.
- **Q7. Acessibilidade automatica:** sem `@axe-core/playwright`.

## CI

- **Q8.** Job `e2e` com `needs: verify`, so o Chromium (`npx playwright install --with-deps chromium`) e o cache do npm. O relatorio HTML e os traces sobem como artefato so quando o job falha. `retries: 2` na CI e 0 local.

## Codigo

- **Q9.** `e2e/` na raiz, com `playwright.config.ts` e `tsconfig` proprio incluido no `tsc -b` e no oxlint. Seletores so por papel e texto em pt-BR (`getByRole('link', { name: 'Shortlists' })`), sem `data-testid`. Sem page objects: fixtures e helpers pequenos em `e2e/support/`. Script `npm run e2e`; `test-results/` e `playwright-report/` no `.gitignore`.

## Fluxo

- **Q10.** A change tem `proposal`, `design` e `tasks`, sem specs delta. Sem red/green: o e2e roda contra telas que ja funcionam. Um grupo de tasks por jornada, cada uma num commit `test: e2e de <jornada>`; infraestrutura (config, CI, `.gitignore`) em `chore:`; falha que o e2e achar vira um `fix:` separado. A conferencia e o relatorio do Playwright local e o job verde no PR.
