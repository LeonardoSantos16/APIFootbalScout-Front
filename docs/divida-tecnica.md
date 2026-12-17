# Divida tecnica

Pendencias conhecidas que o front contorna hoje e que precisam de correcao em outro lugar. Cada item diz o contorno atual, para que ele seja removido quando a correcao chegar.

## API (back-end, `../APIFootbalScout`)

### Erros do `PlayersController` e do `TournamentController` sem `ProblemDetails`

- **Problema:** `GET /api/Players/{id}/profile` responde 404 com texto puro (`NotFound($"Player with ID {id} not found")`), e `GET /api/Players/search` responde 400 da mesma forma (`BadRequest("Name is required")`). Esses erros nao tem `code`, ao contrario do resto da API, que passa pelo `ExceptionHandlerGlobal`. O `TournamentController` segue o mesmo padrao. O 502 do SofaScore nao tem o problema: a excecao `FonteExternaIndisponivelException` sobe ate o handler global e sai como `ProblemDetails` com `code`.
- **Correcao esperada:** lancar `RecursoNaoEncontradoException` e `ValorInvalidoException` com codigos proprios (por exemplo `jogador.nao_encontrado` e `busca.termo_obrigatorio`) em vez de devolver `NotFound`/`BadRequest` com string, e acrescentar os codigos em `docs/frontend/erros.md`.
- **Contorno no front:** sem `code`, o erro dos endpoints de texto puro e tratado pelo status (404 = "Jogador nao encontrado.", 502 = "Nao foi possivel carregar o perfil agora.", demais = erro generico). Decidido no grilling da F9 (Q19).
- **Junto:** remover o `Console.WriteLine($"profileprofile")` que ficou em `GetProfile`.

### `contexto` ausente nos itens de `stats` do perfil

- **Problema:** `PlayerFullProfileDto.stats[]` nao informa se o recorte e de `Clube` ou `Selecao`, mas o `contexto` e obrigatorio em metricas, comparacao e acompanhamento.
- **Contorno no front:** o recorte e `Selecao` quando `stats[i].team.id` aparece em `nationalTeamStats[].team.id`; nos outros casos, `Clube` (grilling da F9, Q1 e Q16). Conferida com dados reais na change `sessao` (Neymar, 124712): os itens com o `team.id` da selecao (4748) sao exatamente Copa do Mundo, Eliminatorias, Copa America e amistosos.
- **Correcao esperada:** expor `contexto` em cada item de `stats`; enquanto isso, o contorno vale.

### Busca devolve lista vazia quando a fonte falha

- **Problema:** `SofascorePlayerReader.SearchPlayersAsync` devolve `response.Content ?? new SofaSearchResponse([])`. Quando o SofaScore falha, `GET /api/Players/search` responde `200` com `results` vazio, e o olheiro ve "Nenhum jogador encontrado…" em vez de um erro com nova tentativa.
- **Contorno no front:** nenhum possivel, porque a resposta e igual a uma busca sem resultado. A tela ja trata o `502` ("Não foi possível buscar agora." com "Tentar de novo") para quando o back-end for corrigido (grilling da Busca e perfil, Q5).
- **Correcao esperada:** conferir `IsSuccessStatusCode` da resposta e lancar `FonteExternaIndisponivelException`, que o `ExceptionHandlerGlobal` ja converte em `502` com `code`; acrescentar o codigo em `docs/frontend/erros.md`.

### Textos da fonte em ingles na busca e no perfil

- **Problema:** o SofaScore manda o nome do pais em ingles ("Brazil", "Colombia") na busca e em `nationalTeamStats`, e usa o texto "No team" como clube de jogador sem clube. Achado na conferencia da change `busca-e-perfil` contra a API real.
- **Contorno no front:** nenhum; os textos aparecem como a fonte manda ("Ataque, No team, Colombia", "Brazil, 130 jogos, 80 gols").
- **Correcao esperada:** decidir se o front traduz os paises (tabela por `alpha2`) e esconde "No team", ou se o back-end entrega os nomes ja traduzidos.

### Cores do clube ausentes no perfil

- **Problema:** o design system manda a `ClubBand` usar `team.teamColors` do perfil, mas o campo nao existe no contrato nem no back-end.
- **Contorno no front:** a `ClubBand` usa sempre o fallback `club` (grilling da F9, Q5).
- **Correcao esperada:** expor as cores do time em `details.team`. Reavaliado no item 4 (Busca e perfil, Q9): o contorno continua.

### `name` ausente em `GET /api/Auth/me`

- **Problema:** `UsuarioAutenticadoDto` traz `userId`, `email` e `roles`, sem o nome, que o header mostra. O nome so chega no `AuthResponseDto`.
- **Contorno no front:** `name` e `email` ficam guardados junto do par de tokens e sao atualizados a cada `AuthResponseDto` (grilling da Sessao, Q5).
- **Correcao esperada:** incluir `name` em `UsuarioAutenticadoDto` (claim no token ou leitura do usuario).

### `sec_stamp` do access token nao e conferido

- **Problema:** `change-password` e `signout-all` trocam o `SecurityStamp` e revogam os refresh tokens, mas a validacao do JWT nao compara o `sec_stamp`. As outras sessoes seguem com acesso ate o access token vencer (ate 15 min).
- **Contorno no front:** os avisos dizem "As outras sessões encerram em até 15 minutos." (grilling da Sessao, Q10 e Q11).
- **Correcao esperada:** conferir o `sec_stamp` no `OnTokenValidated`; depois disso, o aviso pode dizer que as outras sessoes ja foram encerradas.

### Status de `usuario.*` divergente em `docs/frontend/erros.md`

- **Problema:** o doc do back-end diz que `usuario.senha_atual_invalida` responde 401 e `usuario.nao_encontrado` 404. O codigo responde 400 (`ValorInvalidoException`) e, em `change-password`, 401 (`NaoAutenticadoException`).
- **Contorno no front:** a copia local de `erros.md` ja traz os status reais.
- **Correcao esperada:** corrigir a tabela em `docs/frontend/erros.md` do back-end.

### Recusa da comparacao por amostra nao diz de quem e a falta

- **Problema:** `GET /api/Analise/comparacao` recusada por `AmostraInsuficiente` traz em `jogadores` so nome e posicao, sem os minutos. O front nao sabe qual dos dois jogadores ficou abaixo de 450 min nem quantos minutos ele tem.
- **Contorno no front:** os minutos do jogador da pagina vem de `stats[].statistics.minutesPlayed` do perfil, no recorte. Abaixo de 450, a falta e dele ("<Nome A> tem 312 de 450 min…"); senao, e do outro, sem o numero (grilling da F10, Q6).
- **Correcao esperada:** expor `amostraEmMinutos` por jogador em `JogadorNaComparacaoDto`; o texto passa a ter os minutos dos dois.

### Jogador fora do recorte responde 500 em vez de 404

- **Problema:** `GET /api/Analise/comparacao` e `GET /api/Analise/{jogadorId}/metricas-por-90` com um jogador que nao jogou a competicao e temporada pedidas respondem `500` sem `code` ("An unexpected error occurred while processing the request."), e nao o `404` `jogador.estatisticas_nao_encontradas` que o `ComparacaoDiretaUseCase` e o `FonteDeDadosSofascore` preveem. Achado na conferencia da change `f10-comparacao-direta` contra a API real: Bruno Guimaraes (866469) contra Neymar (124712) na Premier League 25/26 (`CompeticaoId=17`, `TemporadaId=76986`). A fonte provavelmente responde algo diferente de `404` para o jogador fora do torneio, e a excecao nao e mapeada.
- **Contorno no front:** nenhum; a tela mostra o erro generico ("Não foi possível concluir agora.") com "Tentar de novo" e "Trocar jogador". O estado "<Nome> não tem estatísticas em <competição> · <temporada>." ja existe e passa a aparecer quando o back-end devolver o `404` (grilling da F10, Q4).
- **Correcao esperada:** tratar a resposta da fonte para jogador fora do torneio como `null` em `ObterEstatisticas` e `ObterPerfilDoJogador`, para que o use case lance `RecursoNaoEncontradoException` com `jogador.estatisticas_nao_encontradas`.

### Comparacao lenta na primeira chamada

- **Problema:** contra a API real, a primeira comparacao de um par leva cerca de um minuto (dois perfis e duas leituras de estatisticas no SofaScore), e a busca de jogadores de 20 a 40 s.
- **Contorno no front:** a tabela fica em skeleton no formato final enquanto isso; a comparacao fica 5 min no cache do front.
- **Correcao esperada:** cache das leituras da fonte no back-end, ou leituras em paralelo no `ComparacaoDiretaUseCase`.

### Acompanhamentos sem lista, sem consumo do limite e sem encerramento

- **Problema:** o `AcompanhamentoController` so abre e le. Nao ha endpoint que liste os acompanhamentos ativos, devolva o consumo do limite ("7 de 10") ou encerre um acompanhamento, embora o dominio tenha `Dossie.Encerrar` e o contador de ativos.
- **Contorno no front:** a change `f1-f2-acompanhamento` entrega so abrir e ler. O limite aparece quando o `POST` responde `422 acompanhamento.limite_atingido` ("Limite de 10 acompanhamentos atingido.", sem sugerir encerrar), em vez de o botao ser desabilitado antes, como pede o `fluxos-de-tela.md` (grilling da F1/F2, Q3 e Q11).
- **Correcao esperada:** `GET /api/Acompanhamento` com os ativos e o consumo do limite, e um endpoint de encerramento. Entram no item 6b do planejamento.

### Relatorios sem lista do olheiro

- **Problema:** `GET /api/Relatorio/jogador/{jogadorId}` lista os relatorios de um jogador, mas nao ha endpoint com todos os relatorios do olheiro. O topo nao tem para onde levar "Relatórios".
- **Contorno no front:** a change `navegacao` tira "Relatórios" do topo (grilling da navegacao, Q2); os relatorios continuam na aba "Relatórios" de cada jogador.
- **Correcao esperada:** `GET /api/Relatorio` com os relatorios do olheiro, paginado e com o jogador de cada um; o link volta ao topo quando existir.

### Leitura do acompanhamento sem o recorte

- **Problema:** `POST /api/Acompanhamento` recebe o recorte, mas `GET /api/Acompanhamento/{jogadorId}` nao o devolve. O painel nao consegue dizer de qual competicao e temporada e a minutagem.
- **Contorno no front:** a aba acompanhada nao mostra recorte nem seletor (grilling da F1/F2, Q5).
- **Correcao esperada:** devolver `recorte` em `ConsultarMudancaAcompanhamentoResponseDto`.

### Aferição sem mudança relevante sem os valores

- **Problema:** `GET /api/Acompanhamento/{jogadorId}` responde `SemMudancaRelevante` só com o `resultado`, sem `anterior` nem `atual`: o value object `SemMudancaRelevante` do domínio não carrega valores, e o `ConsultarMudancaAcompanhamentoResponseDtoMapper` não tem o que mapear. Achado na conferência da change `f1-f2-acompanhamento` contra a API real (Neymar, 124712).
- **Contorno no front:** o cartão mostra só "Sem mudança relevante", sem o valor atual atenuado que o grilling pediu (Q8 e W1). O caminho com o valor já existe e é exercitado no `dev:mock` (1002).
- **Correção esperada:** levar o valor atual (e o anterior) para `SemMudancaRelevante` no domínio e no mapper; o front passa a mostrar o valor sem mudança nenhuma.

### Mongo do Aspire sem volume de dados

- **Problema:** o `AppHost.cs` cria o Mongo com `builder.AddMongoDB("mongodb")`, sem `.WithDataVolume()` nem `.WithLifetime(ContainerLifetime.Persistent)`. Cada execução do AppHost sobe um container novo, com um volume anônimo novo em `/data/db`, e as contas, acompanhamentos, relatórios e shortlists da execução anterior somem (havia 21 volumes anônimos órfãos no Docker). Achado na conferência da change `f1-f2-acompanhamento`: uma conta criada antes não entrava mais depois de reiniciar a API.
- **Contorno no front:** nenhum; dentro de uma mesma execução a conta e os acompanhamentos persistem.
- **Correção esperada:** `.WithDataVolume()` no Mongo (e, se quiser o container vivo entre execuções, `.WithLifetime(ContainerLifetime.Persistent)`); o mesmo vale para o Redis se o cache precisar sobreviver.

### Rascunho de relatorio sem exclusao

- **Problema:** o `RelatorioController` nao tem `DELETE`. Um rascunho aberto por engano ou abandonado fica para sempre na linha do tempo do jogador.
- **Contorno no front:** nenhum; o rascunho aparece com "Rascunho" e "Continuar" (grilling da F5, Q14). Como o rascunho so nasce no primeiro salvar (Q3), o editor nao cria rascunho vazio.
- **Correcao esperada:** `DELETE /api/Relatorio/{id}` so para rascunho, com `409 relatorio.ja_finalizado` no finalizado.

### Texto vazio do relatorio responde `400` sem `code`

- **Problema:** em `POST /api/Relatorio` e `POST /api/Relatorio/{id}/correcoes`, o `texto` vazio e barrado pelo `[Required]` do DTO, que responde `ValidationProblemDetails` sem `code`; so o `PUT` lanca `relatorio.texto_obrigatorio`.
- **Contorno no front:** o editor nao envia relato vazio ou so com espacos ("Escreva o relato.", grilling da F5, Q6); o `400` sem `code` cai no erro generico.
- **Correcao esperada:** validar o texto no dominio tambem na abertura e na correcao, com `relatorio.texto_obrigatorio`.

### Shortlist sem renomear, excluir nem editar o custo

- **Problema:** o `ShortlistController` so cria, lista e le shortlists e adiciona, reprioriza e remove alvos. Nao ha como renomear ou excluir uma shortlist, nem mudar o custo estimado de um alvo.
- **Contorno no front:** nenhum para renomear e excluir; para mudar o custo, o olheiro remove o alvo e adiciona de novo (grilling da F7, Q1).
- **Correcao esperada:** `PATCH /api/Shortlist/{id}` (nome), `DELETE /api/Shortlist/{id}` e `PUT /api/Shortlist/{id}/alvos/{jogadorId}/custo`, todos com `If-Match`.

### `Dinheiro` sem validacao de quantia e moeda

- **Problema:** `Dinheiro(QuantiaEmCentavos, Moeda)` aceita quantia zero ou negativa e qualquer texto como moeda; so a moeda divergente do primeiro alvo e barrada (`shortlist.moeda_divergente`).
- **Contorno no front:** o campo de custo aceita so quantia maior que zero e moeda de uma lista fechada (EUR, BRL, USD, GBP) (grilling da F7, Q6).
- **Correcao esperada:** validar no value object (quantia positiva, moeda ISO 4217) com codigos proprios em `docs/frontend/erros.md`.

### Nome vazio da shortlist responde `400` sem `code`

- **Problema:** `POST /api/Shortlist` barra o `nome` vazio pelo `[Required]` do DTO, com `ValidationProblemDetails` sem `code`; nome so com espacos passa.
- **Contorno no front:** o formulario nao envia nome vazio ou so com espacos e manda o nome com trim ("Dê um nome à shortlist.", grilling da F7, Q3).
- **Correcao esperada:** validar o nome no agregado, com `shortlist.nome_obrigatorio`.

### Lista de shortlists sem ordem

- **Problema:** `GET /api/Shortlist` devolve as shortlists na ordem do Mongo, sem ordenacao e sem data de criacao no DTO.
- **Contorno no front:** ordem alfabetica pelo nome (grilling da F7, Q4).
- **Correcao esperada:** expor `criadaEm` e ordenar no servidor, se a ordem de criacao for a desejada.

### Concorrencia otimista fora dos docs do front do back-end

- **Problema:** `docs/frontend/erros.md` e `docs/frontend/fluxos-de-tela.md` do back-end nao citam o `If-Match`, o `412 relatorio.alterado_por_outra_requisicao` (nem o equivalente da shortlist) e o `428`, que o ADR 0005 do back-end introduziu.
- **Contorno no front:** a copia local de `erros.md` ja traz os dois status e o codigo do relatorio; o tratamento esta no ADR 0006 do front.
- **Correcao esperada:** acrescentar os codigos e uma secao de concorrencia nos docs do back-end.

## Front

### Sem regressao visual

- **Problema:** nenhum teste compara a aparencia das telas; uma mudanca de token ou de CSS Module que quebre o layout so aparece na conferencia manual.
- **Motivo de ter ficado de fora:** screenshots do Playwright mudam entre Windows e Linux pela renderizacao de fonte, entao as baselines das 50 stories teriam de ser geradas e atualizadas na imagem Docker do Playwright; com um olheiro como usuario, o custo ainda nao se paga (grilling dos testes e2e, Q6).
- **Correcao esperada:** Playwright sobre o `storybook-static` com baselines geradas em Docker, ou Chromatic, quando a interface tiver mais de uma pessoa mexendo nela.
