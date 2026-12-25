# Documentação técnica do CapiGuard

[Español](DOCUMENTATION.md) · [English](DOCUMENTATION.en.md) · **Português (Brasil)**

## Componentes

- **Manifest V3.** O Chromium aplica filtros de rede estáticos. Os domínios em pausa permanente são armazenados como regras dinâmicas de exceção. A pausa de diagnóstico usa regras de sessão restritas à aba e ao domínio. Termina ao mudar de domínio ou fechar a aba. O Chromium 145 oferece uma condição pelo domínio da página principal que também abrange solicitações dos iframes dessa página.
- **Service worker.** Valida mensagens pelo remetente e pelo documento. Ao abrir ou atualizar o painel, consulta as regras de anúncios e rastreadores que se aplicaram à página e guarda os totais por lista no armazenamento de sessão do documento. Se a consulta falhar, o painel exibe o valor salvo como **Última contagem**. **Sem dados** significa que o documento ainda não tem uma contagem válida. **0** indica que uma consulta confirmou zero bloqueios.
- **Scripts de conteúdo.** Consultam a política atual, aplicam filtros CSS reversíveis ao documento principal e observam elementos dinâmicos. As detecções mostram a categoria e o domínio quando disponíveis. A aba volta a consultar a política ao descongelar. O painel confirma alterações sem esperar pelas abas em segundo plano. **Retomar e recarregar** volta a filtrar o site e recarrega a aba ativa.
- **Níveis de proteção.** A preferência global fica em `privacyLevel` e os níveis por domínio em `siteLevels`. Aplica-se o domínio mais específico. Média e Rigorosa usam regras dinâmicas, limitadas ao domínio da página para sub-recursos e ao destino para a limpeza de URLs. A pausa global remove essas regras e preserva as preferências.
- **Exceções do nível Rigorosa.** O bloqueio geral de terceiros tem prioridade 1. Uma exceção limitada à aba, ao domínio do site e ao domínio exato do recurso tem prioridade 2. As regras de anúncios e rastreadores conhecidos têm prioridade 3 ou 4. As exceções de compatibilidade e os alertas de phishing mantêm suas prioridades. O Chromium identifica um recurso de terceiros em relação ao domínio que iniciou a solicitação. Navegações de nível superior seguem regras próprias. [API Declarative Net Request](https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest)
- **Idiomas da interface.** No modo **Idioma do navegador**, o Chromium seleciona o catálogo `es`, `en` ou `pt_BR`. As Configurações podem guardar uma escolha explícita em `interfaceLanguage`. O painel, as Configurações e o alerta usam o catálogo correspondente em `_locales`. Os testes cobrem a detecção do idioma do navegador e a troca manual.
- **Filtro regional.** O conjunto `adguard_es_pt` vem desativado. A extensão guarda a preferência durante a pausa e a reaplica ao retomar a proteção. O Chromium avalia as regras de rede. O worker fornece ao script de conteúdo os seletores visuais do domínio.
- **Cookies.** O worker identifica o armazenamento e a partição da aba, limita o acesso ao host atual e aos domínios superiores aplicáveis e descarta os valores dos cookies assim que os recebe. O painel recebe apenas metadados. Ao excluir, expira os cookies por domínio, caminho, armazenamento e partição e verifica quantos restaram.
- **Reputação.** Uma correspondência na lista local do PhishDestroy redireciona a navegação principal para um alerta com prioridade sobre a pausa por site. O painel exibe a avaliação de reputação e sinais sobre HTTPS, caracteres internacionais e domínios semelhantes aos de marcas. Sinais isolados são informativos.
- **Recarga pelo painel.** Abre uma janela de atividade separada vinculada à aba original. Reinicia a exibição dos contadores de bloqueios, detecções e elementos filtrados. O worker responde com dados do novo documento e limita as consultas durante a recarga. As contagens usam amostras reais. Se o Chromium limitar a consulta, o painel identifica a última contagem disponível para o documento. Os cookies são preservados e o painel mostra o inventário assim que estiver disponível.
- **Elementos salvos.** A seleção temporária continua disponível. A opção de salvar mantém um seletor restrito por tag e ID ou classe em `storage.local` para o domínio exato. A regra é aplicada somente quando há uma correspondência válida e única. A pausa suspende essas regras. Restaure-as individualmente em Atividade.

## Filtro visual por site

Se algum botão ou elemento sumir, abra **Este site não funciona → Desativar apenas o filtro visual neste site**. O bloqueio de rede e os avisos de phishing continuam ativos. A opção vale para o domínio exato exibido e é salva neste navegador. Ao reativar, os seletores das listas e as seleções salvas voltam a ser aplicados. Correspondências visuais contam elementos que correspondem aos seletores, incluindo os que o próprio site já ocultava.

## Regras personalizadas por site

Abra **Regras de scripts para este site** e informe o caminho exato de um arquivo da origem exibida, como `/js/arquivo.js`. Selecione **Bloquear** e recarregue a página. Selecione **Desfazer** junto ao caminho e recarregue para restaurar o script. Em **Atividade → Salvar elemento oculto**, confira a prévia, salve o seletor visual ou remova-o individualmente.

As regras de script armazenam localmente a origem e o caminho. Bloqueiam apenas solicitações do tipo script para a origem e o caminho indicados, feitas pelo site ou seus subdomínios. A regra vale independentemente dos parâmetros da consulta. Pausar a proteção suspende essas regras.

## Regras e atualizações

Revisões incluídas no CapiGuard 1.6.0. Os metadados nos links registram a revisão completa, a fonte e seu SHA-256.

| Fonte | Revisão | Data da fonte (UTC) |
| --- | --- | --- |
| EasyList + EasyPrivacy | [`f6f8ac1a2ff7`](rules/easylist.lock.json) | 2026-12-25 |
| PhishDestroy | [`4e6226bbd4be`](reputation/source.json) | 2026-12-25 |
| AdGuard Tracking Protection | [`2.1.18.83`](rules/adguard-tracking/source.json) | 2026-12-25 |
| AdGuard Espanhol/Português | [`2.0.36.94`](rules/adguard-es-pt/source.json) | 2026-12-25 |

Além dos filtros por domínio, o CapiGuard compila os filtros de caminho genérico do EasyList, do EasyPrivacy e do filtro regional, por exemplo `/prebid.` ou `/hit.xiti?`. Esses fragmentos se aplicam a recursos de qualquer site, nunca à navegação principal, e exigem pelo menos cinco caracteres literais. As expressões regulares das listas não são incluídas.

As regras `$redirect` das listas respondem com recursos neutros incluídos no pacote (`redirects/`) quando o filtro indica o tipo de recurso. Os scriptlets das listas são compilados apenas se estiverem limitados a sites específicos e usarem funções implementadas por `content/scriptlets.js`. Ficam de fora as funções `trusted-*`, os scriptlets genéricos e os domínios curinga. O service worker os registra no mundo da página somente para esses domínios e os retira ao desativar a proteção, pausar o site ou iniciar uma pausa de diagnóstico.

Adiciona dois destinos de publicidade do Google para solicitações de terceiros em todos os níveis e 14 destinos do AdGuard Tracking Protection para XHR e ping em Média e Severa.

O [filtro regional](rules/adguard-es-pt/README.pt-BR.md) é compilado a partir do texto oficial do AdGuard, fixado por versão, data e SHA-256. O ZIP contém a fonte, os avisos e os scripts de compilação reproduzível.

[EasyList e EasyPrivacy](rules/THIRD_PARTY_NOTICES.pt-BR.md) vêm de uma revisão fixada. A lista de reputação usa a [fonte de conteúdo verificado do PhishDestroy](https://github.com/phishdestroy/destroylist#content-verified-feeds). A revisão e o SHA-256 ficam em [reputation/source.json](reputation/source.json), com o [aviso de licença](reputation/PHISHDESTROY-LICENSE.txt) junto às regras.

O conversor do EasyPrivacy aceita caminhos de telemetria validados de Shopify, Vercel e Cloudflare. Gera as regras quando elas aparecem na fonte fixada. As regras verificam tipos de solicitação e caminhos específicos. Uma página que apenas contém o texto de um caminho na consulta continua podendo carregar.

Média acrescenta uma seleção do AdGuard Tracking Protection para solicitações de terceiros dos tipos XHR e ping. A seleção é fixada e revisada separadamente. A limpeza automática preserva parâmetros comuns como `lang`, `page` e `variant`. Rotas sensíveis, chaves desconhecidas e métodos diferentes de GET ficam de fora. **Copiar link limpo** pode preservar chaves desconhecidas no link copiado e ignora URLs sensíveis ou assinadas.

O fluxo privado de atualização (`refresh-filter-lists.yml`) consulta as revisões diariamente e faz uma atualização completa a cada cinco dias ou quando acionado manualmente. Fixa as revisões e os hashes das fontes, reutiliza os compiladores e testa o ZIP nos dois navegadores. Uma execução bem-sucedida com mudanças abre um pull request para revisão. O PR traz os totais, e o relatório no Actions inclui as alterações individuais em `changes.json`. Quando já existe um PR de listas aberto, o relatório é salvo e a proposta existente é preservada.

**Verify ZIP in Chrome and Edge** testa cada PR contra `main`. Após a integração no repositório privado, o código aprovado é replicado para o público. A versão publicada nas lojas entrega as listas novas. As Configurações mostram as datas das revisões instaladas.

Para preparar as listas localmente, execute `node scripts/update-lists.mjs` em uma branch limpa e revise `dist/list-update`. Se o download, a compilação ou a comparação falhar, os arquivos instalados são preservados.

[Compilação e distribuição](BUILD_README.pt-BR.md)
