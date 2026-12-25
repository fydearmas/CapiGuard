# CapiGuard

![CapiGuard](icons/icon128.png)

[Español](README.md) · [English](README.en.md) · **Português (Brasil)**

Extensão para **Chrome e Microsoft Edge** em computadores com Chromium 145 ou posterior. O CapiGuard bloqueia anúncios e rastreadores, mostra a atividade da página atual e alerta sobre destinos que constam na lista local de phishing.

O CapiGuard recarrega a página mantendo a atividade visível em uma janela. Em **Atividade**, oculte um elemento até a próxima recarga ou salve-o para o domínio com confirmação e restauração individual. O diagnóstico local mostra contagens por lista e sinais detectados.

Se algum botão ou elemento sumir, abra **Este site não funciona → Desativar apenas o filtro visual neste site**. O bloqueio de rede e os avisos de phishing continuam ativos.

Adiciona regras de scripts por origem e caminho exato, com opção de desfazer cada bloqueio.

A 1.5.0 também compila os filtros de caminho genérico das listas e aplica, apenas nos sites que têm regras, scriptlets próprios que neutralizam scripts de anúncios e avisos antibloqueio. Quando uma lista indica, responde com um recurso vazio em vez de bloquear para que a página não quebre. Tudo é executado no dispositivo e para ao pausar o site.

O ícone da barra muda com a temporada. No Natal, um trenó animado aparece no painel e nas Configurações. Você pode pausar a animação nas Configurações ou usar o ícone padrão o ano todo.

EasyList, EasyPrivacy, PhishDestroy e a seleção do AdGuard Tracking Protection usam revisões de 16 de dezembro de 2026. O AdGuard Espanhol/Português usa a revisão de 15 de dezembro. Confira as [fontes dos filtros](DOCUMENTATION.pt-BR.md#regras-e-atualizações).

A versão 1.6.0 adiciona relatórios voluntários por site. Revise o relatório e escolha o que compartilhar. O [teste comparativo](TEST_PAGES.pt-BR.md#teste-comparativo) mede bloqueio e compatibilidade.

## Instalação

[Chrome Web Store](https://chromewebstore.google.com/detail/capiguard/ndpnnfnhkddkjjjoekljpjiomlppbcmh) · [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/capiguard/jhlglppkjbmbibmigilmkgkbnhpijinp)

Para testar uma compilação descompactada:

1. Extraia o ZIP da versão, com nome `capiguard-v<versão>.zip`, em uma pasta fixa.
2. Abra `chrome://extensions/` no Chrome ou `edge://extensions/` no Edge.
3. Ative o **Modo de desenvolvedor**, selecione **Carregar sem compactação** e escolha a pasta com o arquivo `manifest.json`.
4. Abra ou recarregue um site para aplicar os filtros visuais. Fixe o CapiGuard para abrir o painel pela barra de ferramentas.

Para atualizar uma instalação descompactada, substitua o conteúdo da pasta original e selecione **Recarregar** no cartão do CapiGuard. Isso preserva o ID da extensão.

## Proteção e privacidade

Escolha um nível em **Configurações → Proteção**. O painel mostra o nível ativo.

| Nível | O que se aplica |
| --- | --- |
| **Moderada** (padrão) | Bloqueia anúncios e rastreadores conhecidos e exibe alertas de phishing. As atualizações mantêm as preferências e pausas existentes. |
| **Média** | Adiciona regras para análise, diagnósticos e gravação de sessões. Remove rastreadores de navegações GET compatíveis e preserva rotas de login, pagamentos e consultas com chaves desconhecidas. |
| **Rigorosa** | Também bloqueia recursos de terceiros, inclusive fontes e vídeos incorporados de que o site pode precisar. No painel, você pode liberar o domínio exato do recurso na aba atual e revogar a permissão a qualquer momento. A exceção termina ao mudar de domínio ou fechar a aba. As regras de anúncios, rastreadores e phishing mantêm sua prioridade. |

Em **Configurações → Idioma da interface**, escolha espanhol, inglês, português do Brasil ou **Idioma do navegador**. A escolha fica salva no dispositivo e vale para as configurações, o painel e os alertas de phishing. No modo automático, o espanhol é o idioma de reserva.

- **Anúncios e rastreadores.** O CapiGuard usa regras do Chromium, um subconjunto compilado de EasyList e EasyPrivacy e filtros visuais reversíveis. O painel mostra solicitações bloqueadas, rastreadores detectados e elementos filtrados. No YouTube, pode ocultar elementos compatíveis e tentar acionar o botão de pular anúncio quando o player o exibe.
- **Filtro regional.** Opcionalmente, ative o AdGuard para sites em espanhol e português em **Configurações → Proteção**. A data da revisão aparece em **Listas instaladas**.
- **Pausa.** A pausa por site abrange anúncios e rastreadores no domínio e nos subdomínios. É possível retomar e recarregar a aba atual em um só passo. **Este site não funciona** pausa a filtragem na aba e recarrega a página. Retome a filtragem ou saia do domínio para encerrar a pausa temporária. Os alertas de phishing ficam ativos nas duas pausas. O controle global gerencia todos os filtros e alertas.
- **Cookies.** Exclua cookies do site atual, incluindo os disponíveis na partição da página. As categorias são estimadas pelo nome do cookie.
- **Reputação.** O dispositivo consulta a lista do PhishDestroy, atualizada com as versões da extensão. **Nenhuma ameaça conhecida** indica que o destino não consta na lista incluída. A filtragem de anúncios abrange as solicitações e elementos compatíveis e tem cobertura limitada de publicidade incorporada e técnicas de identificação.
- **Dados.** Contagens e detecções ficam armazenadas por aba durante a sessão do navegador. Preferências e domínios em pausa ficam no dispositivo. Filtros e alertas funcionam localmente, sem enviar o histórico de navegação.

[Privacidade](PROTECTION.pt-BR.md) · [Matriz de testes](TEST_PAGES.pt-BR.md) · [Documentação técnica](DOCUMENTATION.pt-BR.md) · [Compilação e verificação](BUILD_README.pt-BR.md) · [Notas de versão](CHANGELOG.pt-BR.md) · [Licença MIT](LICENSE) · [Avisos de terceiros](rules/THIRD_PARTY_NOTICES.pt-BR.md)
