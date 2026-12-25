# Compile o CapiGuard

[Español](BUILD_README.md) · [English](BUILD_README.en.md) · **Português (Brasil)**

Na raiz do repositório, com o Node.js 26.15.1 LTS, a mesma versão usada na CI, e Python 3.10 ou posterior:

~~~sh
npm run build
~~~

O comando reúne o código e as listas compiladas. Gera o ZIP da extensão e o arquivo com a soma SHA-256 em **dist/**. A compilação é reproduzível e mantém os arquivos-fonte intactos.

O ZIP se chama `capiguard-v<versão>.zip` e a soma está em `capiguard-v<versão>-SHA256SUMS.txt`. Consulte as [revisões da versão 1.6.0](DOCUMENTATION.pt-BR.md#regras-e-atualizações).

Para instalar uma versão de desenvolvimento, extraia o ZIP e carregue a pasta descompactada. Envie o ZIP completo às lojas e mantenha a soma de verificação junto dele. O pacote inclui as licenças e os avisos de autoria. Também inclui a fonte do filtro regional e os scripts necessários para reproduzir a adaptação.

## Verificação

~~~sh
npm test
~~~

O comando executa os testes unitários e verifica se é possível recompilar o filtro regional com a fonte incluída. No Linux, `bash scripts/verify-extension.sh` também gera o ZIP e testa em perfis temporários do Chrome e do Edge. Os testes cobrem pausa e recarga, última contagem disponível, caminhos de análise, cookies, phishing simulado, os três níveis de proteção, limpeza de links, exceções do modo Rigorosa e os três idiomas da interface. Também verificam a troca de idioma nas Configurações. Também verificam o registro de scriptlets por domínio, cada função do motor e os redirecionamentos para recursos neutros.

A suíte também verifica o ícone de Natal, o galope nas duas janelas, a entrada única no painel, a pausa nas Configurações e o movimento reduzido. Consulte os [casos manuais](TEST_PAGES.pt-BR.md#faixa-de-natal-e-ícones-sazonais).

Consulte a [matriz de testes](TEST_PAGES.pt-BR.md), os [avisos de terceiros](rules/THIRD_PARTY_NOTICES.pt-BR.md), a [documentação técnica](DOCUMENTATION.pt-BR.md) e o [guia de envio às lojas](packaging/store/LISTING.pt-BR.md).

A suíte também verifica níveis por site, limpeza de URLs mistas, rotas de pagamentos e login, e diagnósticos sem o domínio por padrão.

A suíte de navegador usa um [vídeo WebM local](tests/fixtures/seek.webm) no Chrome e no Edge. Verifica reprodução e salto de tempo nos três níveis, elementos salvos e restauração individual, recarga em uma janela persistente com contagens reais e o diagnóstico nos três idiomas.
