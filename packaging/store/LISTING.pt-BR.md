# Ficha e envio do CapiGuard 1.6.0 às lojas

[Español](LISTING.md) · [English](LISTING.en.md) · **Português (Brasil)**

Atualize as fichas existentes com `dist/capiguard-v1.6.0.zip`. Confira o arquivo com a soma em `dist/capiguard-v1.6.0-SHA256SUMS.txt`. Antes de enviar, confirme que a branch pública `main` contém a política de privacidade atualizada e os avisos de licença.

A versão 1.6.0 atualiza as listas de anúncios, rastreamento e phishing e adiciona relatórios voluntários de incompatibilidade. Você pode revisar o texto e escolher se quer incluir o domínio antes de compartilhá-lo.

No Edge, aplique as descrições revisadas depois que a certificação da versão 1.6.0 terminar. O pacote enviado já inclui os relatórios por site. Use a descrição de cada idioma e confira o nome, a política de privacidade e a prévia antes de enviar a alteração da página.

## Identificação e imagens

| Campo | Valor |
| --- | --- |
| Nome | CapiGuard |
| Idiomas da ficha | Espanhol (`es`, padrão), inglês (`en`) e português do Brasil (`pt_BR`) |
| Projeto | [Repositório no GitHub](https://github.com/fydearmas/CapiGuard) |
| Desenvolvedor | [Frank Yasel de Armas Mora](https://frankdearmas.dev/) |
| Suporte | [Issues no GitHub](https://github.com/fydearmas/CapiGuard/issues) |
| Política de privacidade | [Política pública e links dos idiomas](https://github.com/fydearmas/CapiGuard/blob/main/PROTECTION.md) |
| Filtro regional | [Fonte e licença](https://github.com/fydearmas/CapiGuard/tree/main/rules/adguard-es-pt) |

Use a captura de Configurações de 1280 × 800 em [espanhol](settings-es.png), [inglês](settings-en.png) ou [português do Brasil](settings-pt-BR.png). O ícone está em [icon128.png](../../icons/seasonal/casco-guerrero/navidad/icon128.png). [A imagem promocional](tile-440x280.png) é opcional.

As capturas mostram a faixa de Natal da versão 1.5.0. Em dezembro, use o [ícone oficial de Natal de 128 × 128](../../icons/seasonal/casco-guerrero/navidad/icon128.png) nos três idiomas da página.

[Painel da Chrome Web Store](https://chrome.google.com/webstore/devconsole/879ab13b-c40b-44f5-b219-31e9b5bbbade/ndpnnfnhkddkjjjoekljpjiomlppbcmh/edit) · [Microsoft Partner Center](https://partner.microsoft.com/en-us/dashboard/microsoftedge/f2224d70-5d0c-4332-8778-24f21c9ce910/packages/dashboard)

### Texto da ficha e finalidade única

As descrições curtas vêm do manifesto. Copie as descrições longas correspondentes em [texto da ficha nos três idiomas](LISTING.md).

Finalidade sugerida para o formulário de privacidade: proteger a privacidade na navegação por meio de bloqueio local de anúncios e rastreadores, gestão de cookies do site ativo e alertas de destinos denunciados por phishing.

O CapiGuard inclui filtros de caminhos genéricos, scriptlets por site, recursos neutros do pacote para redirecionamentos, o ID da instalação no diagnóstico local e elementos visuais sazonais.

O CapiGuard funciona sem conta e sem serviços de IA. A filtragem e o gerenciamento de cookies acontecem no dispositivo. Os valores dos cookies são descartados na consulta e não são armazenados, exibidos nem enviados.

Confira a prévia de cada idioma e substitua os ícones, as capturas e as imagens promocionais antigas. O nome da ficha e as imagens devem apresentar CapiGuard.

## Chrome Web Store

| Tela | O que atualizar ou conferir |
| --- | --- |
| **Package** | Na ficha existente, selecione **Upload New Package** e confira a versão 1.5.0. |
| **Store listing** | Selecione cada idioma e cole sua descrição longa. Confira a categoria **Privacy & Security**, os links e a captura no idioma correspondente. Envie o ícone e, opcionalmente, a imagem promocional. |
| **Privacy** | Preencha a finalidade única e as justificativas de permissões. Confira as declarações de dados com a política e o acesso local a cookies, atividade e conteúdo. Selecione **No** em código remoto e verifique o link público da política. |
| **Test instructions** | Use as instruções de teste abaixo. |
| **Distribution e envio** | Confira a visibilidade pública e as regiões. Selecione **Submit for review** e escolha publicação automática ou **Ready to publish**. Depois de publicar, abra a ficha pública e confira a versão. |

[Atualizar uma extensão](https://developer.chrome.com/docs/webstore/update) · [Campos de privacidade](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy/) · [Ficha e imagens](https://developer.chrome.com/docs/webstore/cws-dashboard-listing)

## Microsoft Edge Add-ons

| Tela | O que atualizar ou conferir |
| --- | --- |
| **Extension overview / Packages** | Inicie uma atualização para a extensão existente, troque o ZIP e confira se o painel indica 1.5.0. |
| **Availability e Properties** | Confira visibilidade pública, mercados, categoria e links. Mantenha a distribuição já escolhida na ficha. |
| **Privacy** | Atualize a finalidade e as justificativas. Selecione **No** em código remoto. Revise as declarações de dados e as certificações e confira o link público da política. |
| **Store listings → Edit details** | Cole cada descrição longa. A curta vem do manifesto. Use o ícone de pelo menos 128 × 128 e a captura no idioma certo. A imagem promocional é opcional. |
| **Notes for certification e Publish** | Indique que o teste dispensa credenciais e informações adicionais. Se houver notas opcionais, use os passos abaixo. **Publish** envia para certificação. Após aprovação, confira **In the Store** e a versão pública. |

[Atualizar no Partner Center](https://learn.microsoft.com/en-us/microsoft-edge/extensions/update/update-extension) · [Privacidade, ficha e certificação](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension)

## Justificativas das permissões

| Campo do manifesto | Texto sugerido |
| --- | --- |
| `host_permissions` em HTTP e HTTPS | Aplica filtros visuais nos sites visitados, avalia sinais de rastreamento e permite gerenciar cookies da aba ativa. |
| `cookies` | Consulta cookies aplicáveis ao site ativo, exibe metadados e exclui os cookies selecionados, incluindo particionados acessíveis. |
| `activeTab` | Consulta regras que se aplicaram à aba ativa quando o usuário abre o painel para exibir a atividade de filtragem. |
| `webNavigation` | Identifica o documento da aba, associa as métricas a ele e encerra pausas de diagnóstico e exceções de Rigorosa ao mudar de domínio. |
| `storage` | Guarda preferências, incluindo idioma da interface e nível de proteção, domínios em pausa e a atividade temporária por documento durante a sessão. |
| `declarativeNetRequest` | Aplica regras de anúncios, rastreamento e phishing do pacote e executa localmente a limpeza de links e as exceções do usuário. |
| `scripting` | Registra os scriptlets do pacote no mundo da página, apenas para os domínios com regras, e os retira ao pausar o site ou desativar a proteção. Não executa código remoto. |
| `alarms` | Programa a mudança do ícone da barra conforme a data local. |

O navegador fornece os cookies do site ativo, incluindo cookies de login. O CapiGuard descarta os valores assim que os recebe e usa apenas metadados para listar e excluir os cookies selecionados. Não solicita senhas, PINs nem chaves de API e não usa IA.

Mantenha **Informações de autenticação** no Chrome. A definição do Google inclui cookies de autenticação mesmo quando o processamento é local. Mantenha as declarações de histórico da Web, atividade e conteúdo pelo uso da URL, das métricas e dos filtros visuais. Esses dados são processados localmente. A [FAQ de dados do Google](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq#4-what-are-examples-of-user-data) explica essas categorias.

O processo de compilação baixa e compila as listas. O navegador aplica as regras do pacote. O ZIP inclui a fonte do filtro regional para reprodução. Revise as certificações de Uso Limitado das duas lojas com a [política de privacidade](../../PROTECTION.pt-BR.md).

## Instruções para revisão

Os mesmos testes em páginas públicas funcionam nos dois navegadores e dispensam credenciais.

1. Abra um site público e o painel pela barra de ferramentas. Confira domínio, estado da proteção, reputação e métricas. Pause o site e selecione **Retomar e recarregar**. Reabra o painel e confirme **Ativa**. Se desejar, teste a pausa temporária em **Este site não funciona**.
2. Em um perfil de testes, abra [SetCookie](https://www.setcookie.net/), crie um cookie de teste e exclua pelo painel.
3. Em **Configurações → Proteção**, confira se o filtro regional começa desativado. Ative, verifique a data do AdGuard em **Listas instaladas**, desative e recarregue a página para conferir as solicitações.
4. Selecione Moderada, Média e Rigorosa nas Configurações. Recarregue a página antes de medir cada nível. Em Média, abra [um endereço com parâmetro de rastreamento de teste](https://example.com/?utm_source=test) e confira a remoção. Em Rigorosa, confira o controle para liberar um recurso externo na aba atual.
5. Em **Idioma da interface**, selecione espanhol, inglês e português do Brasil. Abra o painel depois de cada alteração e volte para **Idioma do navegador**.
6. Consulte a [matriz de testes](../../TEST_PAGES.pt-BR.md) para reproduzir os testes de bloqueio, cookies particionados e phishing simulado em loopback.

Clique em **Recarregar página** no painel. A janela de atividade deve permanecer aberta, apresentar zero nos contadores da página e atualizar a contagem conforme chegam solicitações e elementos do novo documento. Os cookies anteriores devem continuar disponíveis.
