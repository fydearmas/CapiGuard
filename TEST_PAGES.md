# Páginas de prueba de CapiGuard

**Español** · [English](TEST_PAGES.en.md) · [Português (Brasil)](TEST_PAGES.pt-BR.md)

Usa perfiles separados de Chrome y Edge con CapiGuard como único bloqueador. Mantén los ajustes propios del navegador iguales entre comparaciones. Registra la versión de CapiGuard, el navegador, el sistema operativo y el resultado de cada caso. Las pruebas locales tienen resultados esperados fijos. En sitios públicos, compara la misma página con la protección activa y en pausa.

## Páginas públicas

| Caso | Página | Pasos y resultado esperado |
| --- | --- | --- |
| P01 · Anuncios y rastreo | [Test Ad Block de d3ward](https://d3ward.com/adblock) | Compara las solicitudes de anuncios y rastreo en **Red** de DevTools. Repite en pausa con la caché desactivada. Las solicitudes cubiertas por las reglas deben quedar bloqueadas con la protección activa. Registra solicitudes concretas. El porcentaje del sitio incluye filtros propios de su prueba y sirve como referencia. |
| P02 · Compatibilidad en una página con publicidad | [The Guardian](https://www.theguardian.com/international) | Abre un artículo disponible y prueba navegación, imágenes y desplazamiento. Conserva la misma elección de consentimiento en las dos pasadas. El contenido principal debe ser usable con la protección activa. Si se carga publicidad en el perfil de prueba, compara las solicitudes con la protección en pausa. |
| P03 · YouTube | [Big Buck Bunny en YouTube](https://www.youtube.com/watch?v=aqz-KE-bpKQ) | Reproduce, pausa, salta a otro minuto y prueba pantalla completa. Si aparece una superposición compatible, verifica que se oculta. Si el reproductor muestra un botón visible y habilitado de **Saltar anuncio**, verifica el salto. Si no aparece ese escenario, márcalo como **No observado**. |
| P04 · Navegación legítima | [Wikipedia](https://es.wikipedia.org/wiki/Cookie_(inform%C3%A1tica)) | Abre y despliega el popup con el teclado, sigue dos enlaces y comprueba que el artículo sigue visible y que las métricas corresponden al documento actual. No debe aparecer el aviso de sitio reportado. |
| P05 · Cookies en HTTPS | [HTTPBin, cookies de prueba](https://httpbin.org/cookies) | En un perfil de pruebas, crea `capiguard_qa=1` con `Path=/` desde **Aplicación → Cookies** de DevTools. Comprueba que aparece en CapiGuard, bórrala individualmente y recarga `/cookies`. La cookie de prueba debe desaparecer. Repite con una cookie particionada de prueba en HTTPS y verifica la columna **Partition Key** de DevTools antes de borrarla. |

## Páginas locales y controles de regresión

El script usa el ZIP descomprimido, un servidor en loopback y un perfil temporal. Construye los escenarios en cada ejecución y dirige los nombres de las pruebas a ese servidor. Para el caso de phishing toma una coincidencia de la lista empaquetada y comprueba que el navegador muestra el aviso de CapiGuard antes de que el servidor reciba una petición para ese destino.

| Caso | Página o flujo | Resultado esperado |
| --- | --- | --- |
| L01 · Bloqueo y filtro visual | Portada local `capiguard-smoke.test` | Se bloquean las dos solicitudes simuladas de anuncios y rastreo. Se oculta el anuncio de prueba y el contenido principal sigue visible. El popup recoge los rastreadores detectados. |
| L02 · Pausa del sitio | Misma portada | Pausar restaura el anuncio visual sin recargar y deja pasar una solicitud de prueba nueva. Reanudar oculta de nuevo el anuncio. |
| L03 · Reputación | Portada HTTP y destino de la lista simulado en loopback | HTTP aparece como señal informativa. Navegar a una coincidencia de la lista abre el aviso local de phishing, con cero peticiones al destino de prueba. |
| L04 · Cookies | Portada local y `localhost/cookies` | El popup borra una cookie de sesión. En la segunda página distingue cookies `HttpOnly` del mismo nombre por ruta y etiqueta la cookie particionada. Borrar una ruta conserva la otra. El borrado total elimina las cookies de la partición HTTP y conserva una cookie del mismo nombre en la partición HTTPS. |
| L05 · Ajustes globales | Ajustes de CapiGuard | Desactivar protección muestra **En pausa global** y deshabilita todos los conjuntos activos. Reactivarla restaura las listas base y la preferencia regional. |
| L06 · Contador de bloqueos | Portada local y dos páginas de control | Las dos coincidencias siguen en el contador al reconstruir el registro del documento. Si falla la consulta de Chromium, el popup muestra el valor guardado con **Último recuento**. Una navegación nueva sin coincidencias muestra **0** y la consulta sin permiso temporal muestra **Sin datos**. |
| L07 · Listas y pausas | Ajustes de CapiGuard | Las fechas coinciden con los metadatos en el ZIP. Reanudar un dominio deja la otra pausa en vigor. |
| L08 · Diagnóstico temporal | Dos pestañas en la misma portada local | Pausar y recargar afecta solo a la pestaña elegida. Reanudar y recargar restaura el bloqueo. Visitar otro dominio termina la pausa y el aviso de phishing sigue activo. |
| L09 · Filtro visual por dominio | Página local con un dominio de EasyList simulado | Se oculta el elemento con la clase de anuncio. El contenido principal y los elementos equivalentes de otros sitios permanecen visibles. |
| L10 · Filtro regional | Página local con un dominio y un recurso de prueba de AdGuard | La lista comienza desactivada. Al activarla se aplica el selector y se bloquea la solicitud de prueba tras recargar. El popup atribuye la coincidencia a AdGuard. Cambiar la protección global conserva la preferencia. Desactivar el filtro regional restaura el elemento. |
| L11 · Reanudación y recarga | Portada local con otra pestaña congelada | El popup confirma la pausa y la reanudación por sitio. **Reanudar y recargar** vuelve a cargar la pestaña activa con el filtro aplicado. |
| L12 · Rutas de EasyPrivacy | Página local con rutas de medición y de control | Las solicitudes de Shopify, Vercel y Cloudflare se bloquean al coincidir con las rutas de medición. Las rutas parecidas y las búsquedas que incluyen esos textos siguen funcionando. |
| M01 · Aislamiento | Wikipedia y HTTPBin en pestañas distintas | Pausa solo un sitio y confirma que el otro sigue activo. Crea una cookie ficticia en cada sitio de prueba y comprueba que borrarla en uno deja la del otro. Cambia de pestaña y verifica que no se mezclan las métricas. |
| M02 · Actualización | Pausa un sitio y activa el filtro regional en 1.3.2. Actualiza a 1.4.0 en el mismo perfil. | Se conservan el ID, la pausa y las preferencias del filtro regional y de clasificación de cookies. El nivel inicial es **Moderada**. Para paquetes descomprimidos, reemplaza el contenido en la misma carpeta y pulsa **Recargar**. |

### Ejecutar las pruebas locales

Desde la raíz del proyecto, con Node.js, Python y navegadores que admitan el protocolo de pruebas de extensiones de Chromium. Estos comandos usan los binarios habituales en Linux.

```sh
npm test
npm run build
version=$(node -p "require('./manifest.json').version")
python3 -m zipfile -e "dist/capiguard-v$version.zip" "dist/qa-$version"
node tests/browser-smoke.mjs "$(command -v google-chrome)" "dist/qa-$version"
node tests/browser-smoke.mjs "$(command -v microsoft-edge)" "dist/qa-$version"
```

La prueba del ZIP también comprueba que el nombre CapiGuard y su icono se cargan en Ajustes. La [prueba de cookies](tests/site-cookies.test.mjs) verifica que se descartan sus valores y que el borrado conserva el alcance de dominio, ruta, almacén y partición.

### Regresión corregida en la 1.3.1

El fallo se reprodujo en el caso L04 con la 1.3.0. La corrección se verificó en Chrome 158 y Edge 157. El script comprueba tanto el borrado de la cookie particionada en `http://localhost` como la conservación de la cookie del mismo nombre en la partición HTTPS.

Registra cada ejecución con **Caso**, **Navegador y versión**, **Resultado** y **Evidencia**. Para un fallo, anota los pasos y el estado de la protección. Para publicidad variable, anota la URL y la solicitud o elemento observado.

## Niveles y localización de la 1.4.0

| Caso | Resultado esperado |
| --- | --- |
| Moderada | Permite un CDN de control y bloquea el anuncio y el rastreador conocido. |
| Media | Conserva los bloqueos de Moderada y bloquea el destino de telemetría adicional. Elimina parámetros reconocidos de un enlace de seguimiento puro. Conserva las consultas mixtas, las firmas y las rutas de inicio de sesión y pago del caso de prueba. |
| Severa | Conserva los bloqueos de los niveles previos. Bloquea el CDN de control y permite los recursos del sitio. Un permiso puntual recupera el CDN exacto en la pestaña actual. Sus subdominios, otra pestaña y los rastreadores cubiertos por las listas conservan el bloqueo. |
| Idiomas | Ajustes, popup y aviso de phishing aparecen en español, inglés y portugués de Brasil cuando el idioma viene del navegador o se selecciona en Ajustes. La elección persiste al reabrir y **Idioma del navegador** restaura la selección automática. |
| Autoría | Ajustes muestra a Frank Yasel de Armas Mora y enlaza al [sitio web del desarrollador](https://frankdearmas.dev/). |

Para comparar [d3ward](https://d3ward.com/adblock), repite la medición completa de 135 casos con cada nivel. El total de la página incluye dominios, scripts simulados y elementos visuales. Revisa también las solicitudes realmente bloqueadas por el navegador, ya que la página puede interpretar un fallo de red como un bloqueo.

Medición del ZIP 1.4.0 con las listas del 22 de noviembre de 2026, filtro regional desactivado y perfiles temporales en Linux.

| Nivel | d3ward en Chrome 158 | d3ward en Edge 158 | Destinos de red bloqueados en ambos |
| --- | ---: | ---: | ---: |
| Moderada | 87/135 | 87/135 | 84/131 |
| Media | 88/135 | 89/135 | 86/131 |
| Severa | 132/135 | 132/135 | 131/131 |

En Severa, los tres casos restantes corresponden a dos scripts alojados en el mismo sitio de la prueba y un caso de filtrado visual.

## Comparación 1.4.4

Usa un perfil nuevo por extensión, con las mismas opciones del navegador. Compara CapiGuard 1.4.3 y 1.4.4, uBlock Origin Lite y AdGuard MV3, primero con los valores predeterminados. Repite CapiGuard en Media y Severa y registra el nivel en cada resultado.

Usa [AdBlock Tester](https://adblock-tester.com/) para publicidad y analítica, [ABP Test Pages](https://abptestpages.org/) para casos de red y ocultación controlados, y [EFF Cover Your Tracks](https://coveryourtracks.eff.org/) para rastreo y huella. Confirma reproducción y navegación en YouTube, Marca, CNN Brasil y The Guardian.

En el ZIP, ejecuta `bash scripts/verify-extension.sh` para comprobar que el nuevo destino de telemetría pasa en Moderada y se bloquea en Media, que el nivel del sitio conserva el bloqueo base y que las URLs de autenticación, pago y firmas quedan intactas. El resultado del diagnóstico excluye el dominio hasta que lo marques.

Registra versión, navegador, filtros activos, solicitud bloqueada, elemento visible y si la función del sitio sigue operativa. Los resultados de terceros dependen de la región, el consentimiento y los cambios del sitio.

En la comparación local del 5 de diciembre de 2026 (Chrome y Edge 158), CapiGuard 1.4.3 en Media permitió el destino nuevo de telemetría y conservó `utm_source` en el enlace mixto. La 1.4.4 en Media bloqueó la solicitud y dejó `variant=7`. CapiGuard 1.4.4 en Moderada y uBlock Origin Lite 2026.1204.2038 con valores predeterminados bloquearon el anuncio de control y permitieron el recurso legítimo del CDN. Estos casos controlados miden diferencias concretas y sirven como referencia para la matriz de sitios públicos.

La evaluación de [EasyList Cookie List](https://easylist.to/) produjo 17.620 entradas visuales acotadas por dominio con el compilador actual. Se aplaza su integración porque el filtrado visual puede ocultar un aviso sin registrar una elección en el gestor de consentimiento.

La prueba de navegador comprueba la cancelación con Esc, la selección sin activar el enlace subyacente y la restauración sin recargar.

## Regresiones de la 1.4.5

1. En **Actividad**, guarda un elemento que tenga un ID o clase únicos. Comprueba que sigue visible en la vista previa, confirma, recarga y verifica que se oculta. En otro dominio o subdominio debe seguir visible. Pausa y reanuda para verificar que la regla se suspende y vuelve a aplicarse. Restaura solo esa selección.

2. Abre **Recargar página** desde el panel. La ventana de actividad debe seguir abierta, mostrar cero en los recuentos de la página y actualizarse al llegar las solicitudes y elementos del nuevo documento. Comprueba que las cookies previas siguen disponibles cuando termina.

3. Reproduce el vídeo local de la prueba automatizada y salta al segundo 3 con Moderada, Media y Severa. Verifica que la reproducción continúa. Abre el diagnóstico en los tres idiomas y comprueba recuentos, señales y dominio opcional.

## CapiGuard 1.4.6

1. En **Este sitio no funciona**, desactiva solo el filtro visual. Comprueba que reaparece el elemento de prueba, que las solicitudes de rastreo siguen bloqueadas tras recargar y que se puede reactivar el filtro desde el mismo menú.
2. Recarga dos veces con el panel de actividad abierto. Comprueba que cada recarga parte de cero, muestra las cifras del documento nuevo y conserva el último recuento con su aviso al agotar la cuota automática.
3. Inserta un lote de 100 elementos en una página dinámica. Verifica que suben las coincidencias visuales y sigue funcionando el botón legítimo de la página.

## CapiGuard 1.5.0

1. En Moderada, abre la portada y un artículo de [Marca](https://www.marca.com/), [El País](https://elpais.com/) y [g1](https://g1.globo.com/). En **Red**, comprueba bloqueos de rutas de medición del propio sitio y que imágenes, menús, vídeo y comentarios siguen funcionando.
2. Abre el diagnóstico y comprueba que la primera línea muestra la versión y el ID de la instalación.
3. Con una regla de ruta genérica bloqueando un recurso, abre **Este sitio no funciona → Pausar en este sitio** y comprueba que el recurso vuelve a cargar.
4. Activa el filtro regional y abre [20minutos](https://www.20minutos.es/), [El Mundo](https://www.elmundo.es/) y [Telecinco](https://www.telecinco.es/). Comprueba que la página, el vídeo y los menús funcionan, y que **Este sitio no funciona → Pausar en este sitio** retira los scriptlets tras recargar.

### Cinta e iconos de temporada

Usa un perfil limpio y desechable de Chrome y Edge. En diciembre, del 1 al 30 según la fecha local, prueba los tres idiomas. Para repetir fuera de temporada, ejecuta la suite de navegador, que simula diciembre y julio dentro del proceso de prueba.

1. Abre **Ajustes** y elige **Temporada con casco de guerrero**. Comprueba que el icono navideño aparece en la barra y que los renos galopan en la cinta. Cambia a **Temporada con gorro hacker** y comprueba que cambia el icono.
2. Abre el panel desde la barra. El trineo debe hacer su entrada aunque hayas abierto Ajustes antes. Cierra y vuelve a abrir el panel y después usa **Recargar página** para abrir la ventana flotante. La entrada ocurre una vez por sesión. Los renos deben seguir galopando en ambas aperturas y la cinta no debe tener botón de pausa.
3. En Ajustes, pulsa **Pausar animación** y **Reanudar animación**. Cierra Ajustes mientras está en pausa y vuelve a abrirlo. El galope debe comenzar de nuevo. Activa la preferencia de movimiento reducido y confirma que la cinta queda estática tanto en el panel como en Ajustes.
4. Selecciona **Icono normal todo el año** y comprueba que vuelve el icono habitual y se oculta la cinta. Con uno de los estilos estacionales fuera de diciembre, la cinta navideña también debe quedar oculta.

## Comparación por nivel y pruebas adicionales

En d3ward, abre el mismo sitio en un perfil limpio por navegador. Registra Moderada, Media y Severa con el filtro visual activo, después repite con solo el filtro visual desactivado. Mantén el mismo ajuste regional y registra por separado los resultados de red, scripts y selectores. Confirma destinos concretos en **Red**. Revisa login, vídeo y compras antes de ampliar una regla.

| Prueba | Qué comprobar |
| --- | --- |
| [Marca](https://www.marca.com/) | Abre la portada y un artículo. Prueba imágenes, menús y recarga con solo el filtro visual apagado. |
| [TurtleCute AdBlock Test](https://adblock.turtlecute.org/) | Contrasta los resultados de red, scripts y ocultación con los de d3ward. |
| [EFF Cover Your Tracks](https://coveryourtracks.eff.org/) | Comprueba bloqueo de anuncios y balizas de rastreo. Registra la huella del navegador como una métrica aparte. |
| [uBlock Origin CSS tests](https://gorhill.github.io/uBlock/tests/) | Usa los casos de selectores CSS compatibles como referencia para la prueba visual local. |
| [BrowserLeaks WebRTC](https://browserleaks.com/webrtc) | Úsalo como control del navegador. CapiGuard no modifica IP ni WebRTC. |

## Fuentes para ampliar la cobertura

Usa estas listas para encontrar candidatos y comparar su cobertura. Antes de incorporar una regla, revisa la licencia, el tipo de solicitud y el alcance. Las listas DNS pueden bloquear un dominio completo y no expresan las mismas excepciones que un filtro web.

- [AdGuard Tracking Protection](https://filters.adtidy.org/extension/chromium/filters/3.txt)
- [AdGuard DNS Filter](https://github.com/AdguardTeam/AdGuardSDNSFilter)
- [AdGuard Host Lists Registry](https://github.com/AdguardTeam/HostlistsRegistry)
- [HaGeZi Multi Normal / Pro](https://github.com/hagezi/dns-blocklists)
- [OISD Small / Big](https://oisd.nl/)
- [StevenBlack Unified Hosts](https://github.com/StevenBlack/hosts)

## Reglas personalizadas por sitio

Bloquea una ruta de script con query en el sitio de prueba. Comprueba que un nombre parecido, el archivo en un subdominio y la carga desde el sitio de control siguen funcionando. Usa **Deshacer** y verifica que el archivo original se carga tras recargar.

## Banco de pruebas comparativo

En una misma máquina y con los mismos binarios de Chrome y Edge, ejecuta el escenario local con un solo bloqueador por perfil. Compara el navegador sin extensión con CapiGuard, uBlock Origin Lite y AdGuard MV3. Usa sus paquetes oficiales con la configuración inicial y registra las versiones y el navegador.

El escenario hace quince mediciones tras un calentamiento. Devuelve JSON con el bloqueo de un anuncio y un rastreador, la ocultación visual, la carga de un recurso legítimo, el funcionamiento de un botón y la mediana y percentil 95 del tiempo hasta DOM listo. La caché está desactivada. Los recursos de prueba apuntan al servidor local.

Repite con ambos navegadores. Para complementar la prueba controlada, usa los sitios públicos de esta guía y registra si funcionan los menús, la navegación y el vídeo. Los resultados locales cubren el escenario descrito y deben presentarse junto con las incidencias observadas en sitios reales.

Para verificar el reporte de sitios, abre **Este sitio no funciona → Reportar este sitio**, selecciona un motivo y confirma que el dominio aparece solo al incluirlo. Comprueba que el enlace a GitHub abre un formulario sin transferir el contenido del informe.

```bash
npm run build
qa_dir=$(mktemp -d)
unzip -q dist/capiguard-v1.6.0.zip -d "$qa_dir/capiguard"

dbus-run-session -- node tests/browser-smoke.mjs /usr/bin/google-chrome "$qa_dir/capiguard" es benchmark none
dbus-run-session -- node tests/browser-smoke.mjs /usr/bin/google-chrome "$qa_dir/capiguard" es benchmark
dbus-run-session -- node tests/browser-smoke.mjs /usr/bin/google-chrome "$qa_dir/capiguard" es benchmark /path/to/competitor
```
