# Ficha y envío de CapiGuard 1.6.0

**Español** · [English](LISTING.en.md) · [Português (Brasil)](LISTING.pt-BR.md)

La actualización se carga en las fichas existentes. Usa `dist/capiguard-v1.6.0.zip` en ambas tiendas y comprueba su suma con `dist/capiguard-v1.6.0-SHA256SUMS.txt`. Verifica que la réplica de `main` ya incluye la política y los avisos de licencia antes de enviar los formularios.

La 1.6.0 actualiza las listas de anuncios, rastreo y phishing y añade un reporte voluntario de incompatibilidades. El usuario puede revisar el texto y decidir si quiere incluir el dominio antes de compartirlo.

Para Edge, aplica las descripciones revisadas cuando termine la certificación de la 1.6.0. El paquete enviado ya incluye la función de reportes. Usa la descripción correspondiente a cada idioma y verifica el nombre, la política y la vista previa antes de enviar el cambio de ficha.

## Identidad y enlaces

| Campo | Valor |
| --- | --- |
| Nombre | CapiGuard |
| Idiomas del paquete y de la ficha | Español (`es`, predeterminado), inglés (`en`) y portugués de Brasil (`pt_BR`) |
| Versión del paquete | `1.6.0` |
| Página del proyecto | [Repositorio público](https://github.com/fydearmas/CapiGuard) |
| Sitio del desarrollador | `https://frankdearmas.dev/` |
| Soporte | [Incidencias](https://github.com/fydearmas/CapiGuard/issues) |
| Política de privacidad | [Política con enlaces en los tres idiomas](https://github.com/fydearmas/CapiGuard/blob/main/PROTECTION.md) |
| Código y licencia del filtro regional | [Fuente y licencia](https://github.com/fydearmas/CapiGuard/tree/main/rules/adguard-es-pt) |

[Chrome Web Store Developer Dashboard de CapiGuard](https://chrome.google.com/webstore/devconsole/879ab13b-c40b-44f5-b219-31e9b5bbbade/ndpnnfnhkddkjjjoekljpjiomlppbcmh/edit) · [Microsoft Partner Center de CapiGuard](https://partner.microsoft.com/en-us/dashboard/microsoftedge/f2224d70-5d0c-4332-8778-24f21c9ce910/packages/dashboard)

Las capturas de Ajustes de 1280 × 800 están en [español](settings-es.png), [inglés](settings-en.png) y [portugués de Brasil](settings-pt-BR.png).

Las capturas muestran la cinta navideña de la 1.5.0. En diciembre, usa el [icono navideño oficial de 128 × 128](../../icons/seasonal/casco-guerrero/navidad/icon128.png) como icono de la ficha en los tres idiomas.

## Texto de la ficha

### Descripción corta del manifiesto

Bloquea anuncios y rastreadores, gestiona cookies y recibe avisos locales de phishing.

### Descripción larga en español

CapiGuard bloquea anuncios y rastreadores en Chrome y Microsoft Edge y te avisa si un destino está en la lista local de phishing de PhishDestroy. El navegador aplica las listas en tu equipo.

- **Moderada** (predeterminada) bloquea anuncios y rastreadores conocidos con EasyList, EasyPrivacy y reglas de CapiGuard. Puedes añadir el filtro regional AdGuard Español/Portugués.
- **Media** amplía el bloqueo de analítica, diagnósticos y grabaciones de sesión. Quita parámetros de rastreo de algunos enlaces.
- **Severa** bloquea además recursos externos de terceros. Si un recurso es necesario, puedes permitir su dominio para la pestaña actual.

El panel separa los bloqueos de red, las detecciones y los elementos ocultos. También te permite eliminar las cookies del sitio. Puedes pausar el filtrado por sitio o por pestaña sin perder los avisos de phishing. En «Este sitio no funciona» puedes cambiar el nivel para el dominio. También puedes copiar un enlace limpio o revisar un diagnóstico local antes de compartirlo. Ajustes incluye las fechas de las listas instaladas. El panel, los ajustes y los avisos están disponibles en español, inglés y portugués de Brasil. Puedes elegir el idioma en Ajustes o usar el del navegador. CapiGuard funciona sin cuenta y sin servicios de IA. Todo el filtrado y la gestión de cookies se realizan en tu dispositivo. Los valores de cookies se descartan tras consultarlas y no se guardan, muestran ni envían. El panel agrupa los rastreadores observados por categoría. Recarga la página y sigue los recuentos de la nueva carga en una ventana de CapiGuard que permanece abierta. En Actividad, oculta un elemento temporalmente o guárdalo para ese dominio con vista previa, confirmación y restauración individual.

CapiGuard también bloquea anuncios y rastreadores servidos desde el propio sitio. En sitios con reglas específicas, neutraliza scripts de anuncios y avisos antibloqueo. También incorpora iconos de temporada y una cinta animada en Navidad.

En «Este sitio no funciona → Reportar este sitio», elige qué falló y revisa el informe. El dominio es opcional. Tú decides si copias el texto y lo publicas en GitHub. El informe excluye las cookies, el historial y la URL completa.

### Descripción larga en inglés

CapiGuard blocks ads and trackers in Chrome and Microsoft Edge and warns you when a destination matches the local PhishDestroy phishing list. Your browser applies the lists on your device.

- **Moderate** (default) blocks ads and known trackers with EasyList, EasyPrivacy, and CapiGuard rules. You can add AdGuard's Spanish and Portuguese regional filter.
- **Medium** expands blocking for analytics, diagnostics, and session replay. It removes tracking parameters from some links.
- **Strict** also blocks third-party resources. You can allow a required resource's domain in the current tab.

The popup separates network blocks, tracker detections, and hidden elements. You can also delete the site's cookies. You can pause filtering for a site or tab and still receive phishing warnings. Use troubleshooting to choose a level for the domain. You can copy a clean link or preview a local diagnostic report before sharing it. Settings shows the dates of the installed lists. The popup, settings, and warnings are available in Spanish, English, and Brazilian Portuguese. Choose an interface language in Settings or follow your browser language. CapiGuard works without an account or AI services. Filtering and cookie management happen on your device. Cookie values are discarded when cookies are read and are never stored, displayed, or sent. The popup groups observed trackers by category. Reload the page and follow the new page’s counts in a window that stays open. Under Activity, hide an element temporarily or save it for that domain with preview, confirmation, and individual restore.

CapiGuard also blocks ads and trackers served from the site itself. On sites with specific rules, it neutralizes ad scripts and anti-adblock notices. It also adds seasonal icons and an animated Christmas banner.

Under “This site isn’t working → Report this site,” choose what went wrong and review the report. Including the domain is optional. You decide whether to copy the text and publish it on GitHub. The report excludes cookies, browsing history, and the full URL.

### Descripción larga en portugués de Brasil

O CapiGuard bloqueia anúncios e rastreadores no Chrome e no Microsoft Edge e avisa quando um destino consta na lista local de phishing do PhishDestroy. O navegador aplica as listas no seu dispositivo.

- **Moderada** (padrão) bloqueia anúncios e rastreadores conhecidos com EasyList, EasyPrivacy e regras do CapiGuard. Você pode adicionar o filtro regional do AdGuard para espanhol e português.
- **Média** amplia o bloqueio de análise, diagnósticos e gravações de sessão. Remove parâmetros de rastreamento de alguns links.
- **Rigorosa** também bloqueia recursos de terceiros. Você pode liberar o domínio de um recurso necessário na aba atual.

O painel separa os bloqueios de rede, os rastreadores detectados e os elementos ocultos. Você também pode excluir os cookies do site. É possível pausar a filtragem por site ou aba e continuar recebendo alertas de phishing. Na solução de problemas, escolha o nível do domínio. Você pode copiar um link limpo ou revisar um diagnóstico local antes de compartilhar. As configurações exibem as datas das listas instaladas. O painel, as configurações e os alertas estão disponíveis em espanhol, inglês e português do Brasil. Você pode escolher o idioma nas Configurações ou usar o idioma do navegador. O CapiGuard funciona sem conta e sem serviços de IA. A filtragem e o gerenciamento de cookies acontecem no dispositivo. Os valores dos cookies são descartados na consulta e não são armazenados, exibidos nem enviados. O painel agrupa os rastreadores observados por categoria. Recarregue a página e acompanhe as novas contagens em uma janela que permanece aberta. Em Atividade, oculte um elemento temporariamente ou salve-o para o domínio com prévia, confirmação e restauração individual.

O CapiGuard também bloqueia anúncios e rastreadores servidos pelo próprio site. Em sites com regras específicas, neutraliza scripts de anúncios e avisos antibloqueio. Também inclui ícones sazonais e uma faixa animada de Natal.

Em “Este site não funciona → Relatar este site”, escolha o que falhou e revise o relatório. Incluir o domínio é opcional. Você decide se quer copiar o texto e publicá-lo no GitHub. O relatório não inclui cookies, histórico de navegação nem a URL completa.

### Procesamiento de datos

CapiGuard funciona sin cuenta y sin servicios de IA. Todo el filtrado y la gestión de cookies se realizan en tu dispositivo. Los valores de cookies se descartan tras consultarlas y no se guardan, muestran ni envían.

### Finalidad única para Privacidad

Proteger la privacidad al navegar mediante el bloqueo local de anuncios y rastreadores, la gestión de cookies del sitio activo y avisos de destinos reportados por phishing.

### Cambios de filtrado incorporados en la 1.5.0

Amplía el bloqueo con los filtros de ruta genérica de EasyList, EasyPrivacy y el filtro regional. Detiene contadores de visitas, píxeles de medición y cargadores de anuncios servidos desde el propio sitio, sin bloquear la navegación principal. Neutraliza scripts de anuncios y antibloqueo en sitios concretos con scriptlets propios y responde a las redirecciones de las listas con recursos vacíos. El diagnóstico local muestra el ID de la instalación.

Revisa cada idioma en la vista previa y sustituye los iconos, capturas e imágenes promocionales anteriores. El nombre de la ficha y las imágenes deben mostrar CapiGuard.

## Chrome Web Store

| Pantalla | Qué revisar o actualizar |
| --- | --- |
| **Package** | Usa **Upload New Package** en la ficha existente y verifica la versión 1.5.0. |
| **Store listing** | Selecciona español, inglés y portugués de Brasil en el selector de idiomas. Pega la descripción larga correspondiente, revisa la categoría **Privacy & Security** y comprueba los enlaces. Usa la captura de Ajustes en el idioma correspondiente. El icono requerido está en `icons/seasonal/casco-guerrero/navidad/icon128.png`. La imagen promocional está en `tile-440x280.png`. |
| **Privacy** | Usa la finalidad única y las justificaciones de abajo. Revisa las declaraciones de datos frente a la política y al acceso local a cookies, actividad y contenido. Indica **No** a código remoto. Comprueba el enlace público de privacidad. |
| **Test instructions** | Pega el texto breve de Chrome de esta guía. Las pruebas se pueden hacer en páginas públicas. |
| **Distribution y envío** | Verifica visibilidad pública y regiones. Pulsa **Submit for review** y elige si se publica al aprobarse o si queda en **Ready to publish**. Tras publicar, abre la ficha pública y comprueba la versión. |

[Actualizar una extensión](https://developer.chrome.com/docs/webstore/update) · [Datos, permisos y privacidad](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy/) · [Descripción y materiales gráficos](https://developer.chrome.com/docs/webstore/cws-dashboard-listing)

## Microsoft Edge Add-ons

| Pantalla | Qué revisar o actualizar |
| --- | --- |
| **Extension overview / Packages** | Abre la extensión existente, inicia la actualización y sustituye el ZIP. Comprueba que el manifiesto se reconoce como 1.6.0. |
| **Availability y Properties** | Revisa visibilidad pública, mercados, categoría y enlaces. Conserva la distribución elegida en la ficha. |
| **Privacy** | Actualiza la finalidad y las justificaciones según el manifiesto nuevo. Indica **No** a código remoto. Revisa las casillas de datos y las certificaciones frente al apartado siguiente. Comprueba el enlace público de privacidad. |
| **Store listings → Edit details** | Completa español, inglés y portugués de Brasil. Pega la descripción larga en cada idioma. La descripción corta sale del manifiesto. Usa el icono de **128 × 128** como mínimo y la captura de Ajustes en el idioma correspondiente. `tile-440x280.png` es opcional. |
| **Notes for certification y Publish** | Selecciona que se puede probar sin credenciales ni información adicional. Si el formulario permite notas opcionales, usa los pasos de certificación de abajo. **Publish** envía a certificación. Comprueba **In the Store** y la versión que muestra la ficha pública tras aprobarse. |

[Actualizar una extensión en Partner Center](https://learn.microsoft.com/en-us/microsoft-edge/extensions/update/update-extension) · [Campos de privacidad, ficha y certificación](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension)

## Justificaciones de permisos

| Campo del manifiesto | Texto sugerido |
| --- | --- |
| `host_permissions` en HTTP y HTTPS | Aplica filtros visuales a los sitios visitados, evalúa señales de rastreo y permite gestionar las cookies de la pestaña activa. |
| `cookies` | Consulta las cookies aplicables al sitio activo, muestra sus metadatos y elimina las seleccionadas por el usuario, incluidas las particionadas disponibles. |
| `activeTab` | Al pulsar el icono, consulta las coincidencias de bloqueo de la pestaña activa para el panel de actividad. |
| `webNavigation` | Identifica el documento de la pestaña, mantiene las métricas asociadas a la página y retira la pausa de diagnóstico y las excepciones de Severa al cambiar de dominio. |
| `storage` | Guarda en el navegador las preferencias y las pausas por dominio. Conserva la actividad de cada documento durante la sesión y guarda el nivel y el idioma seleccionados. |
| `declarativeNetRequest` | Aplica las reglas empaquetadas para anuncios, rastreo y phishing, y ejecuta localmente la limpieza de enlaces y las excepciones que el usuario activa. |
| `scripting` | Registra los scriptlets empaquetados en el mundo de la página, solo para los dominios con reglas, y los retira al pausar el sitio o desactivar la protección. No ejecuta código remoto. |
| `alarms` | Programa el cambio del icono de la barra según la fecha local. |

El navegador devuelve las cookies del sitio activo, incluidas las de inicio de sesión. CapiGuard descarta sus valores al recibirlos y solo usa metadatos para mostrarlas y borrar las seleccionadas. No solicita contraseñas, PIN ni claves de API y no usa IA.

En Chrome, conserva **Información de autenticación**. La definición de Google incluye las cookies de autenticación, incluso con procesamiento local. Conserva las declaraciones de historial web, actividad y contenido según el uso de la URL, de las métricas y del filtrado visual. No hay transferencia externa de estos datos. La [FAQ de datos de Google](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq#4-what-are-examples-of-user-data) explica el alcance de esas categorías.

Las listas se descargan y compilan en el proceso de desarrollo. El ZIP incluye los datos ya compilados y la fuente del filtro regional para que se pueda reproducir. El navegador carga los conjuntos empaquetados. Revisa las certificaciones de uso limitado en ambas tiendas con la [política de la versión](../../PROTECTION.md) visible antes de enviar.

## Instrucciones breves para Chrome

```text
No account is required. In Settings, choose English under Interface language. Open https://d3ward.com/adblock and the CapiGuard popup. Choose "Pause on this site", then "Resume and reload". Reopen the popup and verify "Active". In a test profile, open https://www.setcookie.net/, create a test cookie, and delete it in the popup. Open Settings to select Moderate, Medium, or Strict and check the level in the popup. On a public site, compare coverage after reloading with each level. Test an ordinary link such as https://example.com/?utm_source=test in Medium to see the query removed. In Settings, use Interface language to switch among Spanish, English, and Brazilian Portuguese or return to the browser language. Open the popup again to verify the selection. Use Reload page and watch the new counters in the activity window, which stays open during reload. Under Activity, preview and save an element, reload, and restore the saved selection.
```

## Pasos de certificación para Edge

CapiGuard 1.5.0 se puede probar con sitios públicos y con cookies de un perfil de pruebas, sin credenciales.

1. Entra en cualquier página HTTP o HTTPS y abre CapiGuard desde la barra de extensiones. Comprueba el dominio, el estado, la reputación y las métricas de la página.
2. Abre **Ajustes → Protección**. Comprueba que **Filtro adicional para sitios en español y portugués** empieza desactivado en un perfil nuevo. Actívalo, verifica la fecha de AdGuard en **Listas instaladas** y vuelve a desactivarlo para comprobar el control. Recarga la página para volver a medir las peticiones de red.
3. En el panel, pulsa **Pausar en este sitio** y verifica **En pausa en este sitio**. Pulsa **Reanudar y recargar** y vuelve a abrir el panel para confirmar **Activa**. También puedes probar la pausa temporal desde **Este sitio no funciona**.
4. Abre **Cookies** en un sitio con una cookie de prueba y elimina la cookie seleccionada. Confirma que desaparece del panel.
5. Cambia de Moderada a Media y Severa en Ajustes. Recarga después de cada cambio. Verifica el nivel en el panel y, en Severa, el control para permitir un recurso externo de la pestaña.
6. En **Ajustes → Idioma de la interfaz**, cambia de idioma. Vuelve a abrir el panel para comprobar la selección y después elige **Idioma del navegador** para regresar al modo automático.
7. Para pruebas reproducibles de bloqueo, reversión de filtros, cookies particionadas y phishing simulado en loopback, consulta la [matriz de pruebas de CapiGuard](https://github.com/fydearmas/CapiGuard/blob/main/TEST_PAGES.md).

Abre **Recargar página** desde el panel. La ventana de actividad debe seguir abierta, mostrar cero en los recuentos de la página y actualizarse al llegar las solicitudes y elementos del nuevo documento. Comprueba que las cookies previas siguen disponibles cuando termina.
