# Notas de versão do CapiGuard

[Español](CHANGELOG.md) · [English](CHANGELOG.en.md) · **Português (Brasil)**

## 1.6.0 · Ainda não publicada

- Separa o diagnóstico local do relatório voluntário por site. Escolha o problema, revise o relatório e inclua o domínio se quiser. Abrir o GitHub não envia o relatório.
- Adiciona um teste comparativo reproduzível de bloqueio, compatibilidade e carregamento em perfis isolados.
- Atualiza EasyList, EasyPrivacy, PhishDestroy e os filtros regional e de rastreamento do AdGuard.
- Atualiza a compilação e os testes para Node.js 26.15.1 LTS.

## 1.5.0 · 12 de dezembro de 2026

- Compila os filtros de caminho genérico do EasyList e do EasyPrivacy, como `/prebid.` ou `/hit.xiti?`, além dos filtros por domínio. O EasyList passa de 2.692 para 4.106 regras e o EasyPrivacy de 5.928 para 9.455. O filtro regional passa a ter 989 regras de rede.
- Bloqueia rastreadores e scripts de publicidade servidos pelo próprio site ou por caminhos de terceiros, como contadores de visitas, pixels de medição e carregadores de leilão.
- Os fragmentos genéricos não bloqueiam nem liberam navegações principais, exigem pelo menos cinco caracteres literais e mantêm as exceções das listas. Os caminhos revisados do EasyPrivacy mantêm sua regra ancorada.
- O diagnóstico local mostra o ID da instalação para distinguir cópias descompactadas de pastas diferentes.
- Adiciona recursos de substituição próprios (`noop.js`, AdSense, Google Publisher Tag e Chartbeat). As regras `$redirect` das listas respondem com eles em vez de bloquear, para que o site não detecte o bloqueio nem quebre.
- Adiciona um motor próprio de scriptlets que aplica na página 404 regras por site do EasyPrivacy e do filtro regional: constantes, interrupção de scripts antibloqueio, `fetch`, XHR, janelas pop-up, temporizadores, poda de JSON e atributos. É registrado apenas para os domínios com regras e retirado com a proteção desativada, o site em pausa ou uma pausa de diagnóstico. Requer a permissão `scripting`.
- Atualiza EasyList, EasyPrivacy, PhishDestroy e a seleção do AdGuard Tracking Protection para as revisões de 16 de dezembro. O filtro regional AdGuard Espanhol/Português usa a revisão de 15 de dezembro.
- Muda automaticamente o ícone da barra no Natal, Ano-Novo, Carnaval e Halloween. Nas Configurações, escolha capacete de guerreiro, capuz hacker ou o ícone padrão o ano todo.
- Mostra uma faixa de Natal no painel e nas Configurações. O trenó entra uma vez por sessão no painel. As renas galopam enquanto o painel ou as Configurações estão abertos. Você pode pausar o efeito nas Configurações. As duas telas respeitam a preferência de movimento reduzido.

## 1.4.6 · 11 de dezembro de 2026

- Permite desativar e reativar apenas o filtro visual para um domínio em **Este site não funciona**.
- Separa a atividade durante a recarga do inventário de cookies e compartilha a cota de contagem automática entre as janelas.
- Processa mudanças do documento em lotes, mostra as correspondências visuais e tenta reenviar relatórios de atividade sem confirmação.
- Adiciona dois destinos de publicidade do Google para solicitações de terceiros em todos os níveis e 14 destinos do AdGuard Tracking Protection para XHR e ping em Média e Severa.
- Adiciona regras de scripts por origem e caminho exato, com opção de desfazer cada bloqueio.
- **Recarregar página** sincroniza as regras salvas antes de carregar o site, e o filtro visual tenta novamente se a primeira consulta à configuração falhar.
- Permite adicionar manualmente um seletor visual simples para o domínio exato em **Atividade**, com opção de restaurar o elemento.
- A janela de atividade mantém o site fixado ao editar regras depois de trocar de aba. O diagnóstico local distingue regras salvas, registradas e aplicadas.
- Salva vários caminhos e um seletor visual para o site exibido em uma única operação, com opção de recarregar após confirmar o salvamento.

## 1.4.5 · 10 de dezembro de 2026

- Adiciona **Recarregar página**. Uma janela de atividade fica aberta e reinicia os contadores de bloqueios, detecções e elementos filtrados para a nova página.
- Salve um elemento oculto por domínio exato com prévia, confirmação e restauração individual. Uma seleção ambígua mantém os elementos visíveis.
- O diagnóstico local exibe contagens por lista, elementos ocultados manualmente e sinais detectados. Distingue zero, última contagem e dados indisponíveis. O domínio é opcional.
- Verifica o ZIP no Chrome e no Edge com reprodução e salto de tempo em um vídeo local nos três níveis. O acompanhamento das lojas diferencia rascunho, análise e publicação e evita avisos repetidos.
- Atualiza EasyList e EasyPrivacy para `6dd3da5bfc71` e PhishDestroy para `0c71114d1280`, de 10 de dezembro. O AdGuard Espanhol/Português passa para `2.0.36.66`, de 8 de dezembro.

## 1.4.4 · 6 de dezembro de 2026

- Adiciona um seletor temporário com controles para cancelar e restaurar e agrupa os rastreadores observados por categoria.
- Escolha um nível de proteção por domínio e seus subdomínios e restaure-o pelas Configurações.
- Copie links limpos e preserve parâmetros úteis durante a limpeza automática de navegações compatíveis.
- Revise e copie um diagnóstico local. O domínio do site é opcional.
- Média e Rigorosa cobrem sete destinos revisados do AdGuard Tracking Protection `2.1.17.16` em solicitações XHR e ping de terceiros.
- Atualiza as listas base para EasyList e EasyPrivacy `90dc3cfa4a9f`, PhishDestroy `29434617d7bd` e AdGuard Espanhol/Português `2.0.36.61`. [Revisões incluídas](DOCUMENTATION.pt-BR.md#regras-e-atualizações)

## 1.4.3 · 3 de dezembro de 2026

- Atualizadas EasyList e EasyPrivacy para `05ad03387cb2`, PhishDestroy para `1b294e7dd3ea` e o filtro AdGuard Espanhol/Português para `2.0.36.60`. [Revisões incluídas](DOCUMENTATION.pt-BR.md#regras-e-atualizações)
- Atualizados o ícone, as descrições e as imagens das fichas com a identidade do CapiGuard e capturas da versão 1.4.3 em espanhol, inglês e português do Brasil.

## 1.4.2 · 30 de novembro de 2026

- O CapiGuard estreia com novo nome, ícone da capivara guerreira e interface em verde-petróleo. As Configurações explicam a nova identidade e confirmam que as preferências são mantidas. A política e as fichas explicam o processamento local. A extensão descarta os valores dos cookies ao recebê-los do navegador.
- Listas atualizadas em 30 de novembro de 2026. EasyList e EasyPrivacy usam `3d42a7443676`, PhishDestroy usa `1592effe8d73` e o filtro AdGuard Espanhol/Português usa `2.0.36.58`. Consulte as [revisões e fontes](https://github.com/fydearmas/CapiGuard/blob/09ffa8f32e775c267d4b3a224e73a9e64da8eaa5/DOCUMENTATION.pt-BR.md#regras-e-atualizações).

## 1.4.1 · 23 de novembro de 2026

- Corrigido o [site do desenvolvedor](https://frankdearmas.dev/) nas Configurações, no manifesto e na documentação. A autoria nas Configurações exibe o nome do desenvolvedor.
- Atualizadas EasyList e EasyPrivacy para a revisão `953ba7ea46e6`, PhishDestroy para `c07de23ab187` e o filtro AdGuard Espanhol/Português para a versão `2.0.36.54`.

## 1.4.0 · 22 de novembro de 2026

- Três níveis cumulativos de proteção. Moderada mantém os filtros básicos. Média amplia a cobertura de análise, diagnóstico e gravação de sessões e remove parâmetros de rastreamento de alguns links. Rigorosa também bloqueia recursos de terceiros.
- O nível Rigorosa permite liberar temporariamente o domínio exato de um recurso em uma aba específica. As regras de anúncios e rastreadores conhecidos mantêm sua prioridade. Os alertas de phishing funcionam nos três níveis ativos.
- Painel, Configurações e alerta de phishing em espanhol, inglês e português do Brasil. Escolha o idioma nas Configurações ou siga o navegador. As Configurações mostram a assinatura de Frank Yasel de Armas Mora e o link da Franky Solutions.
- A verificação no Chrome e no Edge cobre os três níveis, os três idiomas e a troca manual de idioma.
- EasyList e EasyPrivacy atualizadas para a revisão `9d6443fa1d17` e PhishDestroy para `f9bb10a6f9b2`. A revisão do filtro regional do AdGuard permanece a mesma. As listas de rede foram recompiladas com as prioridades dos novos níveis.

| Lista | Adições | Remoções |
| --- | ---: | ---: |
| Regras de rede de EasyList | 1268 | 1 |
| Regras de rede de EasyPrivacy | 62 | 12 |
| Filtros visuais | 39 | 7 |
| PhishDestroy | 1209 | 1846 |

## Planos

Cada versão menor introduz uma única mudança de risco para que qualquer quebra possa ser localizada. As versões de correção 1.5.x apenas atualizam as listas, idealmente toda semana.

- **1.6.0 · Listas atualizadas, relatos, aprendizado local e vídeo:** atualização diária das listas sem esperar a loja (apenas dados de filtros, nunca código, validados antes do uso, sem dados de navegação na solicitação, com as regras do pacote como reserva); um botão **Relatar este site** em que o usuário revisa e envia voluntariamente o domínio, o nível e as regras aplicadas, alimentando uma lista própria de correções rápidas; detecção de rastreadores por comportamento no próprio dispositivo (um domínio de terceiros que segue o usuário em vários sites é bloqueado mesmo sem estar em nenhuma lista, sem telemetria), mais recursos de substituição (IMA3, mídia vazia), `$popup` e scriptlets para os anúncios do YouTube e da Twitch.
- **1.7.0 · Filtragem visual avançada:** filtros cosméticos procedurais por domínio com exceções, além dos seletores de atributos e pseudoclasses ignorados hoje.
- **2.0.0 · Cookies e comparativo:** rejeição automática dos avisos de cookies e um banco de testes próprio nos sites mais visitados frente ao uBlock Origin Lite e ao AdGuard.
- **Descartado:** modelos de IA na extensão e aprendizado compartilhado entre usuários, que exigiriam telemetria.

[Histórico completo de versões em espanhol](CHANGELOG.md)
