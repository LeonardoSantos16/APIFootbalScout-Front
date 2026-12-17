---
name: scout-ui
description: Como construir telas, componentes, stories e mocks no front do APIFootballScout seguindo o design system Scout Vestiario, o contrato da API e a regra "recusa nao e erro". Use sempre que for criar ou alterar qualquer coisa em src/ que o olheiro ve (tela, rota, componente, hook de dados, CSS Module, story, handler MSW, texto da interface, formatacao de numero), mesmo que o pedido nao cite o design system, e tambem ao revisar uma tela ou implementar uma feature F1-F10.
---

# scout-ui

O olheiro le numeros e precisa saber **por que** um numero nao existe. Quase todo bug de interface neste projeto e um de tres: um estado tratado como erro quando e resultado, um tipo escrito a mao que divergiu da API, ou um valor visual que nao veio dos tokens. Este guia existe para evitar os tres.

## Antes de escrever

Leia so o que a tarefa toca:

- `GLOSSARY.md`: o termo certo para cada conceito. Vale para os textos da tela e para os nomes de dominio no codigo.
- `docs/fluxos-de-tela.md`: a secao da feature, com jornada, estados e regras de UX.
- `docs/erros.md`: os `code` que a feature pode receber e a mensagem de cada um.
- `docs/adr/`: decisoes que restringem a implementacao (recorte na URL, shortlist sem otimismo, refresh com fila, CSS Modules).
- `docs/design-system/README.md` e, se existir, `docs/design-system/components/<Componente>/README.md`: regras visuais e a referencia do componente.

## Dados

- Toda chamada passa por `$api` de `src/api/client.ts`: `$api.useQuery('get', '/api/...', { params })`, ou `fetchClient` fora de componente. Nunca `fetch` direto: e no cliente que ficam token, refresh e conversao de erro.
- Tipos da API vem de `src/api/schema.d.ts` (`components['schemas']['AtributoDto']`). Um tipo escrito a mao parece inofensivo ate o back-end mudar um campo e o compilador nao avisar.
- Os parametros de query do contrato estao em PascalCase (`CompeticaoId`, `TemporadaId`, `Contexto`). Escreva como o tipo pede.
- O recorte vem dos search params da rota (ADR 0003), nunca de estado local. Ele e derivado de `stats` do perfil, entao telas de analise carregam o perfil antes.
- O payload do SofaScore (`Players`, `Tournament`) muda conforme a fonte: leia so os campos que a tela usa e trate todos como possivelmente ausentes.

## Estados

Todo componente que mostra dado da API trata quatro situacoes, e as duas do meio sao as que se esquecem:

| Situacao | Como chega | Tela |
| --- | --- | --- |
| Carregando | sem `data`, ou `isError && isFetching` (nova tentativa em voo) | Skeleton em `surface-strong` no formato final; o layout nao pode pular quando o dado chega |
| Recusa ou indisponivel | `200 OK` com `resultado: 'Recusada'` ou `'Indisponivel'` e um `motivo` | O motivo, com os numeros, no lugar do valor; o rotulo continua. Nunca esconda a linha |
| Sucesso | `200 OK` | Valor formatado em pt-BR, com unidade |
| Erro | `ApiError` com `status` e `body` | Mensagem no proprio cartao com "Tentar de novo"; todo `502` oferece nova tentativa |

Resposta que nao fecha com a regra da tela (atributo faltando, calculada sem `valor`) e montada no `select` do `useQuery` e lanca um erro proprio (`IncompleteResponseError`): a consulta cai no estado de erro e a tela mostra o erro generico com "Tentar de novo".

Recusa e resultado de negocio, nao falha: nunca a renderize com o componente de erro e nunca a filtre da lista. A grade de metricas tem sete linhas fixas mesmo quando todas sao recusadas.

Os textos de cada motivo, rotulos e unidades estao em `references/textos.md`.

### Erros

- Toda falha vira texto com `describeError(error, { plainText })` de `src/api/errors.ts`, que devolve `{ message, canRetry }` e registra o `instance` do erro desconhecido no console. `plainText: true` so nos endpoints que respondem texto puro (`Players`, `Tournament`). Nunca leia `detail`, `title` ou o corpo em texto para a tela.
- `MESSAGE_BY_CODE` ja tem a tabela inteira de `docs/erros.md`; mensagem nova entra la. Os textos por status estao em `references/textos.md`.
- Mostre o erro com `InlineError` e passe `onRetry` so quando `canRetry` for verdadeiro. A repeticao automatica do `502` (uma vez, 2 s) ja esta no `createQueryClient` de `src/api/queryClient.ts`.
- `401` nao e tratado na tela: o cliente renova a sessao ou leva ao login. As excecoes sao os formularios de conta (`signin`, `change-password`), onde o `401` e erro do campo.
- Formulario usa `useFormSubmit` (`src/hooks/`): valida so depois do primeiro envio e revalida a cada mudanca; `fail(error)` poe o erro do servidor no campo pelo `fieldForCode` e o resto num `InlineError` acima do botao. Regras e mensagens em `src/utils/accountValidation.ts`; limites do contrato em `src/config/account.ts`. Durante o envio, campos e botoes desabilitados e o botao principal no gerundio ("Entrando…").
- Validacao que o servidor faria (minimo de pontos do relatorio, moeda da shortlist) e checada antes, no formulario. O `422` e rede de seguranca, nao o feedback. A excecao e o limite de acompanhamentos: sem endpoint que diga o consumo, ele so aparece no `422`, num `Notice` abaixo do botao (item 6b em `docs/planejamento-base.md`).
- Um `404` que e estado da tela, e nao falha (`acompanhamento.dossie_nao_encontrado` = jogador nao acompanhado), vira `null` no `queryFn` do hook: assim fica no cache como dado e a pagina mostra o estado proprio, nunca o `InlineError`. Ver `src/pages/tracking/hooks/useTracking.ts`.
- Acao que muda o que uma consulta mostra (abrir acompanhamento) espera a consulta nova no proprio `mutationFn` (`await queryClient.invalidateQueries`): o botao fica no gerundio ate a tela poder mostrar o resultado, sem estado otimista (ADR 0004). Resposta de conflito que significa "ja feito" (`409 acompanhamento.jogador_ja_acompanhado`) e engolida ali e vira sucesso. Ver `src/pages/tracking/hooks/useOpenTracking.ts`.

- Escrita em recurso com versao (relatorio, shortlist; ADR 0006): o `If-Match` sai da `version` da ultima resposta (`"<version>"`), uma escrita em voo por vez, e a resposta entra no cache com `setQueryData`. No `412`, as edicoes locais ficam e a tela oferece "Carregar a versão atual" num `InlineError` com `actionLabel`; salvar fica desabilitado ate carregar. Salvar e explicito ("Salvar rascunho" e "Alterações não salvas"), sem salvamento automatico. Ver `src/pages/report/hooks/reportQueries.ts`.
- Lista com ordem do servidor (shortlist; ADR 0004): a lista nunca e reordenada localmente. Uma escrita por vez, com a linha afetada pendente ("Movendo para a prioridade 1…") e todas as acoes travadas; a resposta entra com `setQueryData` e as linhas deslizam pelo `animateLayoutChanges` do dnd-kit. Arrastar e `@dnd-kit/sortable` com `KeyboardSensor` e anuncios em pt-BR; abaixo de 720px a alca some e as acoes viram texto. No `412`, a pagina le de novo e avisa, sem repetir a escrita. Ver `src/pages/shortlist/components/TargetList/` e `hooks/useTargetWrite.ts`. Teste de arrasto pelo teclado no jsdom precisa de `getBoundingClientRect` simulado por linha (`ShortlistPage.test.tsx`).
- Dinheiro digitado usa o `MoneyField` (quantia em milhoes com o sufixo "M" e a moeda, que pode vir travada); a conversao para centavos e a validacao ficam numa funcao pura (`src/pages/shortlist/utils/cost.ts`), e a exibicao usa `formatMoney`.
- Recurso que so nasce com um primeiro envio (rascunho do relatorio) e editado localmente numa rota `novo`; o primeiro salvar cria e navega com `replace` e `ignoreBlocker`. Se a criacao passa e a gravacao seguinte falha, o erro `CreatedButNotCompletedError` leva as edicoes para a rota nova (`carriedEdits`). Saida com edicoes pendentes pergunta "Sair sem salvar?" pelo `useBlocker`, que fica num componente da pasta da rota (`-ReportEditorRoute.tsx`) para a pagina continuar rodando nas stories sem roteador.

## Estilo

- CSS Modules (`Componente.module.css`, ADR 0005) sobre as variaveis de `src/styles/tokens.css`: `var(--surface)`, `font: var(--text-stat-value)`, `var(--space-4)`. Nenhum valor literal de cor, fonte, espaco ou raio. Se faltar um token, crie-o em `docs/design-system/tokens.json` e rode `npm run gen:tokens`.
- A referencia visual de cada componente esta em `docs/design-system/components/<Nome>/` e em `bundle.css`. Porte o CSS e o comportamento; nao copie o `React.createElement` do `bundle.js`.
- Variantes viram classes combinadas. Valores so conhecidos em execucao, como a cor do clube, entram por custom property inline (`style={{ '--club': cor }}`).
- O Archivo carregado vai de 500 a 800: peso 400 na familia display vira 500. Para diferenciar dois valores pelo peso, use 500 contra 700 e reforce com a cor (`ink`, `ink-soft`, `ink-muted`).
- As regras que mais se erram: `pitch` so como acento (aba, foco, ponto ativo); numeros com `tabular-nums` na familia display; rotulo **embaixo** do valor, sem caixa alta; cartoes sem sombra; sem animacao de entrada; foco com anel de 2px em `pitch`.
- Icones so do Phosphor (`@phosphor-icons/react`, regular, `size={20}`, `currentColor`), importados com o sufixo `Icon` (`CaretDownIcon`, `SignOutIcon`), da lista em `docs/design-system/assets/Icons/`. Icone sozinho so em fechar e arrastar, com `aria-label`.
- Componentes globais ja prontos em `src/components/`: `AppShell` (topo das rotas protegidas, com o nome do app, "Shortlists", o nome do olheiro, "Sair" e o menu do celular; nas rotas ele vem pronto do `AuthenticatedShell` de `src/routes/`), `SkipLink` ("Pular para o conteúdo", ja dentro do `AppShell` e do `AuthShell`), `AuthShell` (topo so com a marca e o cartao central de `/entrar` e `/criar-conta`), `PageColumns` (corpo em duas colunas da pagina do jogador), `Card`, `ClubBand`, `Tabs`, `Select` (com `disabled` para travar durante um envio), `Button`, `TextField`, `PasswordField`, `Notice` (aviso neutro, `role="status"`), `ChangeChip` (variacao `up`/`down` com sinal e palavra), `Dialog` (Radix; `variant="sheet"` para tela cheia e `finalFocus` para devolver o foco a um botao que nao e `Dialog.Trigger`), `InlineError` (com `actionLabel` para uma acao que nao e "Tentar de novo"), `TextArea`, `DateField` (com leitura em texto), `SegmentedControl` (escolha unica em `fieldset`), `StatusBadge` (rascunho, finalizado, vigente), `MoneyField` (custo em milhoes com a moeda), `Skeleton`, `SearchField` (pilula de busca, padrao com "Buscar" ou compacta no topo), `PlayerPhoto` (foto com queda para as iniciais) e `RowList` (linhas separadas por `line`, com colunas que viram linha de apoio abaixo de 720px; o rotulo de cada celula fica visualmente oculto no desktop para o leitor de tela ler "24 jogos"). Link com cara de botao usa `linkButtonClassName` de `src/components/Button/buttonClassName.ts`. Reuse antes de criar.
- `Card` sem `title` nao tem espaco no topo: o conteudo poe o proprio `padding-top` (`var(--space-5)` num formulario, `var(--space-2)` numa lista cujas linhas ja tem espaco), em vez de mudar o `Card` de todas as telas.
- `Button` com icone precisa de `display: inline-flex` e `gap` numa classe local; so o link com cara de botao (`linkButtonClassName`) ja traz o espaco entre icone e texto.
- Acao de uma feature que aparece nas telas de outra ("Adicionar à shortlist" na faixa do jogador) fica na pasta da feature e entra pela rota como prop (`bandAction` do `PlayerLayout`), para uma pagina nao importar a pasta da outra.
- Telas do jogador ficam dentro do `PlayerLayout` (`src/pages/player/`), que carrega o perfil, mostra a faixa e as abas e trata o erro do perfil: a pagina filha nao repete isso. O perfil se le com `usePlayerProfile`, que vale 30 min no cache; nunca chame o endpoint do perfil por outro caminho.
- A sessao se le com `useSession()`; nunca leia o `localStorage` direto. Sair passa por `useLeaveSession` na rota, que limpa o cache e navega.

- Toda pagina poe o titulo da aba com `useDocumentTitle(documentTitle(PAGE_TITLE, name))`; nunca escreva `document.title` direto. O nome do app entra sozinho no fim.
- O `h1` da pagina fica dentro do `main`: e para ele que o foco vai na troca de pagina (`usePageFocus`). Pagina que precisa do foco em outro lugar (o campo da busca) foca o elemento no proprio `main`, e o hook respeita.
- Algo que uma segunda tela precisa da pasta de outra (as shortlists na pagina inicial) vai para as pastas globais: `useShortlists` em `src/hooks/`, `sortByName`, `targetsLabel` e `formatCost` em `src/utils/shortlists.ts`.

## Texto e numeros

- pt-BR, so a primeira letra maiuscula, tratando o olheiro por "voce", sem emoji e sem pedir desculpas.
- Formate com `Intl.NumberFormat('pt-BR')`: `2,10`, `1.284 min`, `86,4%`, `€12,5M`. Toda metrica diz a unidade.
- Botoes dizem a acao ("Acompanhar", "Finalizar relatorio"), sem seta.
- Estado vazio: uma frase do que vai aparecer ali e o botao que preenche a tela, dentro do cartao. Os textos aprovados estao no README do design system.

## Onde cada coisa fica

- Usado por mais de uma tela: `src/components/`, `src/hooks/`, `src/utils/` (funcoes puras) e `src/interfaces/` (tipos).
- Usado por uma tela so: `src/pages/<tela>/components/`, `hooks/`, `utils/` e `interfaces/`, com a pagina na raiz da pasta (`src/pages/metrics/MetricsPage.tsx`).
- O arquivo em `src/routes/` so declara a rota (`validateSearch`) e renderiza a pagina, passando por props o que vem do roteador (`playerId`, `search`, `onSliceChange`), inclusive os links: a pagina recebe `renderLink`/`renderTabLink` e a rota devolve um `Link` do TanStack com as props recebidas. A pagina nao importa a rota, entao as stories da tela rodam sem roteador, dentro de `StoryShell` ou `PlayerStoryShell` (`src/test/StoryShell.tsx`). Aba que e rota usa `activeOptions: { exact: true, includeSearch: false }`, senao o `Link` marca a aba pai como atual.
- `new Date()` e outras funcoes impuras nao rodam durante a renderizacao (o lint acusa): fixe com `useState(() => new Date())` e passe a data para as funcoes puras.
- Quando uma segunda tela precisar de algo que esta na pasta de outra, mova para a pasta global em vez de importar de `pages/<outra-tela>/`.
- Search param que precisa sumir da URL quando e invalido (como o `com` da comparacao) e conferido pelo valor cru de `useRouterState({ select: (s) => s.location.search })`, nao pelo `Route.useSearch()`: logo depois de navegar, a URL ja mudou e a busca validada da rota ainda nao, e a correcao apagaria o valor novo.
- Tipo de objeto e `interface`; uniao e apelido do contrato (`components['schemas'][...]`) sao `type`.
- Arquivo `.tsx` de componente so exporta componentes (o oxlint acusa `only-export-components`): funcao ou constante compartilhada vai num `.ts` ao lado (`buttonClassName.ts`) e um segundo componente, como um skeleton, vai no proprio arquivo (`ReportTimelineSkeleton.tsx`).
- Nao use a `version` do recurso como `key` de um componente que dispara mutacoes: uma escrita intermediaria (salvar antes de finalizar) muda a versao, remonta o componente e os callbacks do `mutate` se perdem com o erro que viria depois. Atualize o estado no `onSuccess` e remonte so quando o olheiro pede a versao atual.

## Nomes

Todo identificador em ingles, inclusive os do dominio, com o nome de codigo da tabela "Nomes no codigo" do `GLOSSARY.md`: `Slice` (recorte), `SliceSelect`, `MetricsGrid`, `isRefused`, `formatMoney`. Termo novo entra primeiro na tabela do glossario. Ficam em portugues os campos e enums do contrato (`amostraEmMinutos`, `FonteNaoAtribuiu`), os caminhos e search params da URL e os textos da tela.

## Mocks e stories

- Handlers usam o `http` de `src/mocks/http.ts` (`openapi-msw`), tipado pelo contrato: rota, parametros e corpo errados nao compilam.
- Cada handler representa um estado de negocio e tem um nome que o diz (`insufficientSampleMetrics`, `profileSourceDown`). Dado aleatorio nao exercita estado nenhum.
- Handlers nomeados ficam em `src/mocks/handlers/<area>.ts`, fixtures em `src/mocks/fixtures/` (`buildFullProfile`, listas de atributos) e corpos de erro em `src/mocks/responses.ts` (`problem`, `plainText`). `src/mocks/handlers.ts` responde o `dev:mock` por `jogadorId` e tambem e o padrao dos testes; os handlers padrao de dados protegidos passam por `withAuth` (`401` sem token valido). A sessao do mock fica em `src/mocks/authStore.ts`; no `dev:mock`, recarregar a pagina zera o que foi criado nela (contas novas, senha trocada), mas depois de "Sair" continua deslogado.
- Uma story por estado do componente, incluindo carregando, recusa e erro, usando os mesmos handlers aplicados com `beforeEach({ msw }) { msw.use(...) }` (o `parameters.msw` esta obsoleto no addon). A story nao tem handler padrao: declare todos os que a tela chama. Carregamento parado e um handler com `await delay('infinite')`. A story e a especificacao visual da tela.
- Teste de tela vai pela rota: `renderRoute(url)` de `src/test/renderRoute.tsx` monta o roteador com historico em memoria e `retryDelay: 0` e ja comeca logado (`{ session: 'signed-out' }` ou um par pronto mudam isso); espere o conteudo da pagina antes de pegar o topo, que troca o skeleton pelo cabecalho real; confira a URL em `router.state.location.search` e o historico em `router.history.length`. Para fixar a data, `vi.useFakeTimers({ toFake: ['Date'] })`, que nao trava o MSW. Para trocar um handler no meio do teste, `server.use(...)`; `server.resetHandlers(x)` troca os handlers iniciais e quebra os testes seguintes do arquivo. Nas telas do jogador a `ClubBand` tambem e um `<header>` e o Testing Library a conta como `banner`: o topo e `screen.getAllByRole('banner')[0]`. Skeleton de tabela tambem e uma `table`: espere o `status` de carregamento sumir antes de ler as celulas. O `findBy` espera ate 3 s (`configure` em `src/test/setup.ts`), porque a suite inteira em paralelo deixa a primeira renderizacao lenta. Teste que passa por duas telas ou digita muito pode passar dos 5 s do Vitest com a suite cheia: de um timeout maior so a ele (terceiro argumento do `it`) em vez de encurtar o fluxo; textos digitados curtos tambem ajudam.

## E2e

- Jornada que atravessa telas ganha ou estende um arquivo de `e2e/` (`npm run e2e -- <arquivo>`), com `@mobile` quando o celular muda o caminho; estado de uma tela so fica no teste de unidade. Tela nova com rota propria entra na lista `PAGES` de `e2e/support/warmup.ts`.
- Seletor por papel e nome em pt-BR. As abas do jogador saem de `playerTab`, porque "Relatórios" tambem casa com "Voltar aos relatórios". Radio de `SegmentedControl` e visualmente escondido: clique no texto da opcao e confira o radio.
- Depois de navegar, espere o `h1` (e o foco, em campo com foco automatico) antes de digitar: texto digitado antes de a pagina montar se perde.

## Antes de concluir

- `npm run lint`, `npm run typecheck` e `npm test` passam.
- Cada estado da tabela acima tem story ou teste.
- Nenhuma cor, fonte ou espaco literal no CSS; nenhum tipo da API escrito a mao; nenhuma linha recusada escondida; nenhum enum cru (`FonteNaoAtribuiu`) na tela.
- Se a tarefa revelou uma regra que este guia nao cobre, avise o usuario: a skill e atualizada na retrospectiva de cada feature.
