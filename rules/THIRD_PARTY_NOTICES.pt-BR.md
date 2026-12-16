# Avisos de terceiros

[Español](THIRD_PARTY_NOTICES.md) · [English](THIRD_PARTY_NOTICES.en.md) · **Português (Brasil)**

## EasyList e EasyPrivacy

As regras de rede de `easylist.json` e `easyprivacy.json` e os seletores de `cosmetic-selectors.js` e os argumentos de scriptlets de `scriptlets-base.js` são adaptações de **The EasyList authors**. Os quatro arquivos são redistribuídos sob [Creative Commons Attribution-ShareAlike 3.0 Unported](https://creativecommons.org/licenses/by-sa/3.0/). O [aviso de licença da EasyList](https://easylist.to/pages/licence.html) permite essa licença para adaptações.

A revisão, o endereço do pacote-fonte e seu SHA-256 estão em [easylist.lock.json](easylist.lock.json). O [repositório oficial da EasyList](https://github.com/easylist/easylist) contém as regras e os modelos originais.

## Compilação e cobertura

`scripts/compile-filters.mjs` verifica o SHA-256 antes de extrair os modelos e compila as três adaptações de forma reproduzível. Baixe o arquivo indicado em `easylist.lock.json` e execute os comandos na raiz do repositório com Node.js 20 ou posterior e `tar`.

~~~sh
node scripts/compile-filters.mjs /caminho/para/easylist.tar.gz
node scripts/compile-filters.mjs --check /caminho/para/easylist.tar.gz
~~~

As regras de rede incluem condições de domínio e caminho, tipos de recursos, contexto próprio ou de terceiros e exceções com opções compatíveis. Bloqueios de domínios inteiros sem contexto explícito se aplicam apenas a solicitações de terceiros. As regras comuns atuam nos sub-recursos para evitar bloquear navegações. As exceções de compatibilidade têm prioridade sobre os bloqueios.

A compilação ignora a sintaxe fora do subconjunto compatível, incluindo expressões regulares, redirecionamentos, opções para outras extensões e padrões sem domínio de destino ancorado. Os filtros visuais empacotados usam classes, identificadores e atributos CSS compatíveis e mantêm as exceções por domínio permitidas. Os seletores gerados contêm dados de filtragem sem instruções executáveis da fonte.

Para atualizar, revise o commit de origem, calcule o SHA-256 do arquivo, atualize o arquivo de referência e gere as listas de novo. Verifique a cobertura e a compatibilidade no Chrome e no Edge antes de publicar. As versões da extensão entregam as regras empacotadas aos usuários.

## AdGuard Espanhol/Português

Consulte a [fonte, licença e instruções de compilação do filtro regional](adguard-es-pt/README.pt-BR.md).

## Seleção do AdGuard Tracking Protection

O [AdGuard](https://github.com/AdguardTeam/AdguardFilters) publica as regras originais sob a GPL-3.0. A seleção da versão 2.1.17.16 e os domínios gerados usam a mesma licença. O CapiGuard aplica os sete destinos somente a XHR e ping de terceiros nos níveis Média e Rigorosa. [Seleção](adguard-tracking/source.txt) · [Metadados](adguard-tracking/source.json) · [Licença](adguard-es-pt/LICENSE.txt) · [Compilador](../scripts/compile-tracking.mjs)
