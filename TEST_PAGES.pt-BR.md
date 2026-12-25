# Páginas de teste do CapiGuard

[Español](TEST_PAGES.md) · [English](TEST_PAGES.en.md) · **Português (Brasil)**

Use perfis separados do Chrome e do Edge com o CapiGuard como único bloqueador. Mantenha as configurações do navegador iguais nas comparações. Registre a versão da extensão, o navegador, o sistema operacional e o resultado. Os testes locais têm resultados esperados fixos. Em sites públicos, compare a mesma página com a proteção ativa e em pausa.

## Páginas públicas

| Caso | Página | Passos e resultado esperado |
| --- | --- | --- |
| P01 · Anúncios e rastreamento | [Teste de bloqueio do d3ward](https://d3ward.com/adblock) | Compare solicitações de anúncios e rastreamento em **Rede** nas DevTools. Repita com a proteção em pausa e o cache desativado. As solicitações cobertas devem ser bloqueadas com a proteção ativa. Registre as solicitações específicas. A porcentagem do site inclui verificações simuladas. |
| P02 · Compatibilidade em página com anúncios | [The Guardian](https://www.theguardian.com/international) | Abra um artigo disponível e teste navegação, imagens e rolagem. Mantenha a mesma escolha de consentimento nos dois testes. O artigo deve continuar utilizável. Se anúncios carregarem no perfil de teste, compare as solicitações com a proteção em pausa. |
| P03 · YouTube | [Big Buck Bunny no YouTube](https://www.youtube.com/watch?v=aqz-KE-bpKQ) | Reproduza, pause, avance para outro momento e teste a tela cheia. Se aparecer uma sobreposição compatível, verifique se é ocultada. Se o player mostrar um botão ativo de **Pular anúncio**, verifique se funciona. Se o botão não aparecer, marque como **Não observado**. |
| P04 · Navegação legítima | [Wikipédia](https://es.wikipedia.org/wiki/Cookie_(inform%C3%A1tica)) | Abra o painel pelo teclado, siga dois links e verifique se o artigo continua visível e se as métricas são do documento atual. O aviso de site denunciado deve ficar ausente. |
| P05 · Cookies em HTTPS | [Cookies de teste do HTTPBin](https://httpbin.org/cookies) | Em um perfil de teste, crie `capiguard_qa=1` com `Path=/` em **Aplicativo → Cookies** nas DevTools. Encontre e exclua o cookie no CapiGuard. Recarregue `/cookies` e confirme a remoção. Repita com um cookie particionado de teste em HTTPS e verifique a coluna **Partition Key** antes de excluir. |

## Páginas locais e testes de regressão

O script usa o ZIP descompactado, um servidor em loopback e um perfil temporário. Monta as páginas de teste durante a execução e resolve os domínios para loopback. O teste de phishing usa um destino da lista incluída e confirma que o CapiGuard exibe o alerta antes que o servidor receba uma solicitação para esse destino.

| Caso | Página ou fluxo | Resultado esperado |
| --- | --- | --- |
| L01 · Bloqueio de rede e visual | Página inicial local `capiguard-smoke.test` | Bloqueia as duas solicitações simuladas de anúncios e rastreamento. O anúncio some, o conteúdo segue visível e o painel mostra as detecções. |
| L02 · Pausa por site | Mesma página | Pausar restaura o anúncio sem recarregar e permite uma nova solicitação de teste. Retomar volta a ocultar o anúncio. |
| L03 · Reputação | Página HTTP local e destino da lista em loopback | HTTP aparece como sinal informativo. A navegação ao domínio listado abre o alerta local de phishing. O destino de teste recebe zero solicitações. |
| L04 · Cookies | Página inicial local e `localhost/cookies` | Exclua um cookie de sessão. Na segunda página, diferencie pelo caminho cookies `HttpOnly` com o mesmo nome e identifique o cookie particionado. Excluir um caminho preserva o outro. A exclusão em massa limpa a partição HTTP e preserva o cookie de mesmo nome da partição HTTPS. |
| L05 · Configurações globais | Configurações do CapiGuard | Desativar a proteção exibe **Em pausa global** e desativa os conjuntos ativos. Reativar restaura os conjuntos básicos e a preferência regional. |
| L06 · Contagem de bloqueios | Página inicial local e duas páginas de controle | As duas correspondências permanecem ao reconstruir o registro do documento. Se a consulta do Chromium falhar, aparece **Última contagem**. Uma página nova sem correspondências mostra **0**. Uma consulta sem permissão temporária mostra **Sem dados**. |
| L07 · Listas e pausas | Configurações do CapiGuard | As datas correspondem aos metadados do ZIP. Retomar em um domínio preserva a outra pausa. |
| L08 · Diagnóstico temporário | Duas abas na mesma página inicial | Pausar e recarregar afeta só a aba escolhida. Retomar e recarregar restaura o bloqueio. Mudar de domínio encerra a pausa. Os alertas de phishing continuam ativos. |
| L09 · Filtro visual por domínio | Página local simulando domínio da EasyList | O elemento com a classe de anúncio é ocultado. O conteúdo e elementos equivalentes de outros sites continuam visíveis. |
| L10 · Filtro regional | Página local com domínio e recurso de teste do AdGuard | A lista começa desativada. Ativá-la aplica o seletor e bloqueia a solicitação de teste após recarregar. O painel atribui o bloqueio ao AdGuard. O controle global mantém a preferência. Desativar o filtro regional restaura o elemento. |
| L11 · Retomar e recarregar | Página inicial local com outra aba congelada | O painel confirma pausa e retomada no site. **Retomar e recarregar** recarrega a aba ativa com a filtragem ligada. |
| L12 · Caminhos do EasyPrivacy | Página local com caminhos de análise e controle | Solicitações da Shopify, Vercel e Cloudflare que correspondem aos caminhos de telemetria são bloqueadas. Caminhos parecidos e consultas com os mesmos textos continuam funcionando. |
| M01 · Isolamento | Wikipédia e HTTPBin em abas separadas | Pause só um site e confirme que o outro continua ativo. Crie um cookie de teste em cada site. Excluir um preserva o outro. Alterne as abas e confira se as métricas ficam separadas. |
| M02 · Atualização | Pause um site e ative o filtro regional na 1.3.2. Atualize para a 1.4.0 no mesmo perfil. | ID, pausa, filtro regional e classificação de cookies são preservados. **Moderada** é o nível inicial. Para uma versão descompactada, substitua os arquivos na mesma pasta e selecione **Recarregar**. |

### Executar os testes locais

Na raiz do projeto, use Node.js, Python e navegadores compatíveis com o protocolo de teste de extensões do Chromium.

~~~sh
npm test
npm run build
version=$(node -p "require('./manifest.json').version")
python3 -m zipfile -e "dist/capiguard-v$version.zip" "dist/qa-$version"
node tests/browser-smoke.mjs "$(command -v google-chrome)" "dist/qa-$version"
node tests/browser-smoke.mjs "$(command -v microsoft-edge)" "dist/qa-$version"
~~~

O teste do ZIP também confirma que o nome e o ícone do CapiGuard aparecem nas Configurações. O [teste de cookies](tests/site-cookies.test.mjs) verifica se os valores são descartados e se a exclusão respeita domínio, caminho, armazenamento e partição.

O caso L04 reproduziu um erro na 1.3.0. A correção da 1.3.1 foi verificada no Chrome 158 e no Edge 157. O script confirma que excluir o cookie de `http://localhost` preserva o cookie de mesmo nome na partição HTTPS.

Registre o caso, o navegador e sua versão, o resultado e a evidência. Em caso de falha, inclua os passos e o estado da proteção. Para publicidade variável, anote a URL e a solicitação ou o elemento específico.

## Níveis de proteção e idiomas na 1.4.0

| Caso | Resultado esperado |
| --- | --- |
| Moderada | Permite o CDN de controle e bloqueia o anúncio e o rastreador conhecido. |
| Média | Mantém os bloqueios de Moderada e bloqueia o destino adicional de telemetria. Limpa os parâmetros reconhecidos de uma consulta composta apenas por rastreamento. Preserva consultas mistas, assinaturas e caminhos de login e pagamento do teste. |
| Rigorosa | Mantém os bloqueios anteriores. Bloqueia o CDN de controle e permite recursos do próprio site. Uma exceção temporária libera o CDN exato na aba escolhida. Subdomínios, outras abas e rastreadores conhecidos continuam bloqueados. |
| Idiomas | Configurações, painel e alerta de phishing usam espanhol, inglês ou português do Brasil pelo navegador ou pelas Configurações. A escolha manual é mantida ao reabrir. **Idioma do navegador** restaura a seleção automática. |
| Autoria | As Configurações exibem Frank Yasel de Armas Mora e um link para o [site do desenvolvedor](https://frankdearmas.dev/). |

Execute os 135 casos do [d3ward](https://d3ward.com/adblock) em cada nível. O total da página inclui domínios, scripts simulados e elementos visuais. Compare com os bloqueios reais, pois a página pode contar erros de rede como bloqueios.

Medição com as listas de 22 de novembro de 2026 no Linux, em perfis temporários com o filtro regional desativado.

| Nível | d3ward no Chrome 158 | d3ward no Edge 158 | Domínios bloqueados nos dois |
| --- | ---: | ---: | ---: |
| Moderada | 87/135 | 87/135 | 84/131 |
| Média | 88/135 | 89/135 | 86/131 |
| Rigorosa | 132/135 | 132/135 | 131/131 |

No nível Rigorosa, os três casos restantes são dois scripts hospedados pelo site de teste e uma verificação visual.

## Comparação 1.4.4

Use um perfil novo por extensão com as mesmas opções do navegador. Compare CapiGuard 1.4.3 e 1.4.4, uBlock Origin Lite e AdGuard MV3 com os padrões primeiro. Repita com CapiGuard Média e Rigorosa e anote o nível de cada resultado.

Use [AdBlock Tester](https://adblock-tester.com/) para anúncios e análise, [ABP Test Pages](https://abptestpages.org/) para casos controlados de rede e ocultação, e [EFF Cover Your Tracks](https://coveryourtracks.eff.org/) para rastreamento e impressão digital. Confira reprodução e navegação no YouTube, Marca, CNN Brasil e The Guardian.

Execute `bash scripts/verify-extension.sh` para verificar que Moderada permite o novo destino de telemetria e Média o bloqueia, que o nível por site preserva o bloqueio básico e que as URLs de login, pagamento e URLs assinadas permanecem intactas. O diagnóstico omite o domínio até você selecioná-lo.

Registre versão, navegador, filtros ativos, solicitação bloqueada, elemento visível e se a função do site continua operando. Resultados externos variam por região, consentimento e mudanças na página.

Na comparação local de 5 de dezembro de 2026 (Chrome e Edge 158), o CapiGuard 1.4.3 em Média permitiu o novo destino de telemetria e manteve `utm_source` no link misto. O 1.4.4 em Média bloqueou a solicitação e preservou `variant=7`. O CapiGuard 1.4.4 em Moderada e o uBlock Origin Lite 2026.1204.2038 com configuração padrão bloquearam o anúncio de teste e permitiram o recurso legítimo da CDN. Esses testes medem diferenças específicas e servem de referência para a matriz de sites públicos.

A avaliação da [EasyList Cookie List](https://easylist.to/) gerou 17.620 entradas cosméticas por domínio com o compilador atual. A integração fica para depois porque ocultar o aviso pode deixar a escolha sem registro no gerenciador de consentimento.

O teste de navegador verifica o cancelamento com Esc, a seleção sem seguir o link e a restauração sem recarregar.

## Verificações de regressão da versão 1.4.5

1. Em **Atividade**, selecione um elemento com ID ou classe únicos para salvá-lo. Confira que ele permanece visível na prévia, confirme, recarregue e confira que foi ocultado. Em outro domínio ou subdomínio ele deve permanecer visível. Pause e retome para suspender e reaplicar a regra. Restaure apenas esse elemento.

2. Clique em **Recarregar página** no painel. A janela de atividade deve permanecer aberta, apresentar zero nos contadores da página e atualizar a contagem conforme chegam solicitações e elementos do novo documento. Os cookies anteriores devem continuar disponíveis.

3. Reproduza o vídeo local de teste e avance para o terceiro segundo nos níveis Moderada, Média e Rigorosa. A reprodução deve continuar. Abra o diagnóstico nos três idiomas e verifique as contagens, os sinais e o domínio opcional.

## CapiGuard 1.4.6

1. Em **Este site não funciona**, desative apenas o filtro visual. Confira que o elemento de teste reaparece, que as solicitações de rastreamento continuam bloqueadas após recarregar e que o mesmo menu permite reativar o filtro.
2. Recarregue duas vezes com Atividade aberta. Confira que cada recarga parte de zero e mostra as contagens da nova página. Ao esgotar a cota automática, confirme que a última contagem continua visível com o aviso.
3. Adicione um lote de 100 elementos a uma página dinâmica. Confira que as correspondências visuais aumentam e que o botão normal da página continua funcionando.

## CapiGuard 1.5.0

1. Em Moderada, abra a página inicial e uma notícia do [Marca](https://www.marca.com/), do [El País](https://elpais.com/) e do [g1](https://g1.globo.com/). Em **Rede**, confira o bloqueio de caminhos de medição do próprio site e que imagens, menus, vídeo e comentários continuam funcionando.
2. Abra o diagnóstico e confira que a primeira linha mostra a versão e o ID da instalação.
3. Com uma regra de caminho genérico bloqueando um recurso, abra **Este site não funciona → Pausar neste site** e confira que o recurso volta a carregar.
4. Ative o filtro regional e abra [20minutos](https://www.20minutos.es/), [El Mundo](https://www.elmundo.es/) e [Telecinco](https://www.telecinco.es/). Confira que a página, o vídeo e os menus funcionam e que **Este site não funciona → Pausar neste site** retira os scriptlets após recarregar.

### Faixa de Natal e ícones sazonais

Use um perfil limpo e descartável no Chrome e no Edge. Teste os três idiomas de 1 a 30 de dezembro pelo horário local. Para repetir fora da temporada, execute a suíte de navegador que simula dezembro e julho no processo de teste.

1. Em **Configurações**, escolha **Sazonal com capacete de guerreiro**. Confira o ícone de Natal na barra e as renas galopando na faixa. Alterne para **Sazonal com capuz hacker** e confira se o ícone muda.
2. Abra o painel pela barra. O trenó deve entrar mesmo que você tenha aberto Configurações antes. Feche e reabra o painel, depois use **Recarregar página** para abrir a janela flutuante. A entrada ocorre uma vez por sessão. As renas devem continuar galopando nas duas janelas e a faixa não deve ter botão de pausa.
3. Em Configurações, teste **Pausar animação** e **Retomar animação**. Feche Configurações durante a pausa e abra de novo. As renas devem voltar a galopar. Ative a preferência de movimento reduzido e confirme que a faixa fica estática nas duas janelas.
4. Selecione **Ícone padrão o ano todo**. Confira que o ícone padrão volta e a faixa some. Com um estilo sazonal fora de dezembro, a faixa de Natal também deve ficar oculta.

## Comparação por nível e testes adicionais

No d3ward, abra o mesmo site em um perfil limpo por navegador. Registre Moderada, Média e Severa com o filtro visual ativo e depois repita com apenas o filtro visual desativado. Mantenha a opção regional e registre separadamente rede, scripts e seletores. Confirme solicitações em **Rede**. Teste login, vídeo e compras antes de ampliar uma regra.

| Teste | O que verificar |
| --- | --- |
| [Marca](https://www.marca.com/) | Abra a capa e uma matéria. Teste imagens, menus e a recarga com o filtro visual desligado. |
| [TurtleCute AdBlock Test](https://adblock.turtlecute.org/) | Compare rede, scripts e ocultação com o d3ward. |
| [EFF Cover Your Tracks](https://coveryourtracks.eff.org/) | Confira o bloqueio de anúncios e rastreadores. Registre a impressão digital do navegador separadamente. |
| [uBlock Origin CSS tests](https://gorhill.github.io/uBlock/tests/) | Use os casos de seletores CSS compatíveis como referência para o teste visual local. |
| [BrowserLeaks WebRTC](https://browserleaks.com/webrtc) | Use como controle do navegador. O CapiGuard não altera IP nem WebRTC. |

## Fontes para ampliar a cobertura

Use estas fontes para encontrar candidatos e comparar a cobertura. Antes de incorporar uma regra, revise a licença, o tipo de solicitação e o alcance. Listas DNS podem bloquear um domínio inteiro e não expressam as mesmas exceções de filtros web.

- [AdGuard Tracking Protection](https://filters.adtidy.org/extension/chromium/filters/3.txt)
- [AdGuard DNS Filter](https://github.com/AdguardTeam/AdGuardSDNSFilter)
- [AdGuard Host Lists Registry](https://github.com/AdguardTeam/HostlistsRegistry)
- [HaGeZi Multi Normal / Pro](https://github.com/hagezi/dns-blocklists)
- [OISD Small / Big](https://oisd.nl/)
- [StevenBlack Unified Hosts](https://github.com/StevenBlack/hosts)

## Regras personalizadas por site

Bloqueie um caminho de script com consulta no site de teste. Confira que um nome parecido, o arquivo em um subdomínio e o mesmo script solicitado pelo site de controle continuam carregando. Use **Desfazer** e confirme que o script original volta a carregar ao recarregar.

## Teste comparativo

Na mesma máquina, use os mesmos binários do Chrome e do Edge e um bloqueador por perfil. Compare o navegador sem extensão com CapiGuard, uBlock Origin Lite e AdGuard MV3. Use pacotes oficiais com as configurações iniciais e registre as versões.

Depois de um aquecimento, são feitas quinze medições. O JSON registra o bloqueio de um anúncio e um rastreador, a ocultação de um banner, o carregamento de um recurso legítimo, um botão funcional e a mediana e o percentil 95 do tempo até o DOM estar pronto. O cache fica desativado e o tráfego do teste vai para o servidor local.

Repita nos dois navegadores. Em complemento, use os sites públicos desta página para verificar navegação, menus e vídeos. Apresente os resultados locais junto com eventuais falhas nos sites públicos.

Para verificar os relatórios, abra **Este site não funciona → Relatar este site**, escolha o motivo e confira se o domínio só aparece quando você o inclui. Confirme que o link abre um formulário no GitHub sem transferir o relatório.

```bash
npm run build
qa_dir=$(mktemp -d)
unzip -q dist/capiguard-v1.6.0.zip -d "$qa_dir/capiguard"

dbus-run-session -- node tests/browser-smoke.mjs /usr/bin/google-chrome "$qa_dir/capiguard" es benchmark none
dbus-run-session -- node tests/browser-smoke.mjs /usr/bin/google-chrome "$qa_dir/capiguard" es benchmark
dbus-run-session -- node tests/browser-smoke.mjs /usr/bin/google-chrome "$qa_dir/capiguard" es benchmark /path/to/competitor
```
