# Privacidade e permissões do CapiGuard 1.6.0

[Español](PROTECTION.md) · [English](PROTECTION.en.md) · **Português (Brasil)**

Para versões anteriores, consulte as políticas do [1.4.1](https://github.com/fydearmas/CapiGuard/blob/7a4a59ebee4dc03ed5fbdc0977cdbfa741452528/PROTECTION.pt-BR.md), [1.3.2](https://github.com/fydearmas/CapiGuard/blob/a4dc5d40a232ff7d6bb3c5fc98bd7066da43099c/PROTECTION.md), [1.3.1](https://github.com/fydearmas/CapiGuard/blob/0fc7cd2c4fec3c91473e8ad298c451c49f02b699/PROTECTION.md) e [1.3.0](https://github.com/fydearmas/CapiGuard/blob/aa3e82405c314c5ed69fe0b2b1c9e04f053cda91/PROTECTION.md).

O CapiGuard pode ler a atividade necessária para aplicar filtros e gerenciar cookies do site. O painel exibe metadados de cookies e a contagem de bloqueios da página atual. Se o navegador limitar as consultas, a extensão mantém a última contagem por lista daquele documento. A atividade temporária é descartada ao navegar para outro documento, fechar a aba ou encerrar a sessão do navegador.

**Relatório por site.** O rascunho é criado localmente e contém a versão, o tipo de problema, o nível e o estado da proteção, contagens agregadas e datas das listas. Incluir o domínio é opcional. O relatório não inclui caminhos, consultas, histórico, cookies nem o ID da extensão. Abrir o GitHub não transfere o rascunho. O usuário decide se quer colar e publicar no repositório público.

## Cookies e dados de autenticação

O CapiGuard funciona sem conta e não solicita senhas, PINs nem chaves de API. A versão atual não inclui serviços de IA. Ao abrir o painel ou gerenciar cookies, o navegador fornece os cookies aplicáveis ao site ativo. Eles podem incluir cookies de login, e a API do navegador inclui seus valores. O CapiGuard descarta os valores na consulta e não os armazena, exibe ou envia. O painel apresenta metadados como nome, domínio e caminho e permite excluir cookies quando você solicita. Excluir um cookie de sessão pode desconectar você do site.

## Permissões do navegador

- **Acesso a páginas HTTP e HTTPS.** Aplica filtros visuais, redireciona destinos denunciados para um alerta local e permite gerenciar cookies dos sites visitados.
- **Cookies.** Consulta os cookies do site e os exclui quando você solicita.
- **Aba ativa.** Consulta as regras que se aplicaram à página quando você interage com o ícone da extensão.
- **Navegação e armazenamento.** Distinguem documentos de uma mesma aba, salvam preferências e mantêm temporariamente a atividade de cada documento.
- **Regras declarativas.** O navegador processa bloqueios e exceções com as listas incluídas, inclusive o filtro regional se estiver ativado.
- **Scripts na página.** Registra os scriptlets do pacote apenas nos sites que têm regras. Eles neutralizam scripts de anúncios e antibloqueio no próprio dispositivo e não enviam dados.
- **Alarmes.** Programa a atualização do ícone da barra quando a data local muda.

## Processamento local

Frank Yasel de Armas Mora distribui o CapiGuard. A extensão processa o endereço da página ativa, sinais do conteúdo e a atividade de filtragem no dispositivo para aplicar os filtros, verificar destinos de phishing e exibir métricas. As listas são atualizadas com uma nova versão pela loja. O CapiGuard não envia dados de navegação, conteúdo de sites nem cookies a serviços externos.

O idioma da interface, os níveis de proteção e os domínios em pausa ficam armazenados no dispositivo. No modo Rigoroso, os domínios de recursos externos que você libera são armazenados como regras de sessão da aba. Eles são removidos ao mudar de domínio, fechar a aba ou sair do navegador. Os níveis Média e Rigorosa aplicam regras locais para remover parâmetros de rastreamento em certas navegações. O link nas Configurações abre o site do desenvolvedor quando clicado.

O uso de informações obtidas pelas APIs do navegador segue os requisitos de Uso Limitado aplicáveis da Chrome Web Store. [Política de Uso Limitado](https://developer.chrome.com/docs/webstore/program-policies/limited-use)

Para dúvidas sobre privacidade, entre em contato com o desenvolvedor pelo [site](https://frankdearmas.dev/).

O diagnóstico exibe localmente a versão, o nível, o estado da proteção, as contagens por lista, os elementos ocultados manualmente, os sinais detectados e as datas dos filtros. O domínio só é incluído ao marcar a caixa. O relatório não contém cookies, histórico nem URLs completas. O GitHub abre um formulário vazio. **Copiar link limpo** grava o link na área de transferência somente quando você solicita.

O seletor funciona no documento principal. A ocultação temporária termina ao recarregar. Se você confirmar a seleção, o CapiGuard guarda no dispositivo o domínio exato e um seletor de tag e ID ou classe. Restaure cada seleção em Atividade.

A exceção do filtro visual salva o domínio exato no armazenamento local da extensão. Ela não envia esse domínio nem altera as regras de rede e phishing.

As regras de script armazenam localmente a origem e o caminho. Bloqueiam apenas solicitações do tipo script para a origem e o caminho indicados, feitas pelo site ou seus subdomínios. A regra vale independentemente dos parâmetros da consulta. Pausar a proteção suspende essas regras.
