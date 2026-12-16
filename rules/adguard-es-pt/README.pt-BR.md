# AdGuard Espanhol/Português

[Español](README.md) · [English](README.en.md) · **Português (Brasil)**

O CapiGuard adapta o filtro Espanhol/Português desenvolvido pelo AdGuard e colaboradores. O conjunto regional é distribuído sob [GPL-3.0](LICENSE.txt). O [repositório do AdGuard](https://github.com/AdguardTeam/AdguardFilters) contém as fontes originais e a atribuição.

`source.txt` é a cópia do filtro do AdGuard para Chromium usada nesta compilação. O CapiGuard normaliza finais de linha e espaços no fim das linhas. `source.json` registra o endereço oficial, a versão, a data, a licença e o SHA-256 do texto normalizado. O ZIP inclui os dois arquivos, a licença e os scripts que geram os dados de filtragem.

`network.json` traduz o subconjunto compatível de bloqueios e exceções em regras declarativas do Chromium. `cosmetic.json` contém seletores CSS limitados por domínio e suas exceções. `scriptlets.js` contém os argumentos dos scriptlets por site que o motor próprio do CapiGuard suporta. O compilador ignora diretivas específicas do AdGuard, scriptlets `trusted-*` ou genéricos e regras que exigem código da lista. No CapiGuard, ative o filtro em **Configurações → Proteção**.

Para reproduzir a revisão incluída, execute os comandos na raiz do repositório ou do ZIP descompactado com Node.js 20 ou posterior.

~~~sh
node scripts/compile-regional.mjs
node scripts/compile-regional.mjs --check
~~~
