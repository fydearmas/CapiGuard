# Privacidade e permissões do Ghost Cookie 1.4.0

[Español](PROTECTION.md) · [English](PROTECTION.en.md) · **Português (Brasil)**

Para versões anteriores, consulte as políticas do [Ghost Cookie 1.3.2](https://github.com/fydearmas/GhostCookie/blob/a4dc5d40a232ff7d6bb3c5fc98bd7066da43099c/PROTECTION.md), [Ghost Cookie 1.3.1](https://github.com/fydearmas/GhostCookie/blob/0fc7cd2c4fec3c91473e8ad298c451c49f02b699/PROTECTION.md) e [Ghost Cookie 1.3.0](https://github.com/fydearmas/GhostCookie/blob/aa3e82405c314c5ed69fe0b2b1c9e04f053cda91/PROTECTION.md).

O Ghost Cookie pode ler a atividade necessária para aplicar filtros e gerenciar cookies do site. O painel exibe metadados de cookies e a contagem de bloqueios da página atual. Se o navegador limitar as consultas, a extensão mantém a última contagem por lista daquele documento. A atividade temporária é descartada ao navegar para outro documento, fechar a aba ou encerrar a sessão do navegador.

## Permissões do navegador

- **Acesso a páginas HTTP e HTTPS.** Aplica filtros visuais, redireciona destinos denunciados para um alerta local e permite gerenciar cookies dos sites visitados.
- **Cookies.** Consulta os cookies do site e os exclui quando você solicita.
- **Aba ativa.** Consulta as regras que se aplicaram à página quando você interage com o ícone da extensão.
- **Navegação e armazenamento.** Distinguem documentos de uma mesma aba, salvam preferências e mantêm temporariamente a atividade de cada documento.
- **Regras declarativas.** O navegador processa bloqueios e exceções com as listas incluídas, inclusive o filtro regional se estiver ativado.

## Processamento local

A Franky Solutions distribui o Ghost Cookie. A extensão aplica filtros de publicidade, rastreamento e reputação no dispositivo. Os eventos de atividade de cada aba ficam armazenados durante a sessão do navegador. O painel calcula suas explicações localmente. Os filtros são atualizados com a instalação de uma nova versão pela loja. A extensão processa o endereço do documento ativo e sinais do conteúdo para aplicar os filtros. Consulta os cookies do site para listar seus metadados e os exclui a seu pedido. Os valores dos cookies ficam no navegador. O link para relatar problemas abre um formulário vazio no GitHub. O filtro regional e as métricas funcionam sem transferir dados de navegação para serviços externos.

O idioma da interface, o nível de proteção e os domínios em pausa ficam armazenados no dispositivo. No modo Rigoroso, os domínios de recursos externos que você libera são armazenados como regras de sessão da aba. Eles são removidos ao mudar de domínio, fechar a aba ou sair do navegador. Os níveis Média e Rigorosa aplicam regras locais para remover parâmetros de rastreamento em certas navegações. O link do desenvolvedor nas Configurações abre o site da Franky Solutions quando clicado.

O uso de informações obtidas pelas APIs do navegador segue os requisitos de Uso Limitado aplicáveis da Chrome Web Store. [Política de Uso Limitado](https://developer.chrome.com/docs/webstore/program-policies/limited-use)

Para dúvidas sobre privacidade, use o [contato oficial da Franky Solutions](https://frankysolutions.com.br/).
