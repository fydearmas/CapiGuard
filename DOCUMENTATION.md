# CapiGuard · Documentación técnica

**Español** · [English](DOCUMENTATION.en.md) · [Português (Brasil)](DOCUMENTATION.pt-BR.md)

## Componentes

- **Manifest V3.** Chrome aplica los filtros de red estáticos. Los dominios en pausa se guardan como reglas dinámicas de excepción. La pausa de diagnóstico usa reglas de sesión limitadas a la pestaña y al dominio, y termina al navegar a otro dominio o cerrar la pestaña. Chrome 145 incorpora la condición por dominio de la página superior que permite que la pausa cubra también las solicitudes de sus iframes.
- **Service worker.** Valida los mensajes por remitente y documento. Al abrir o actualizar el popup, consulta las coincidencias de las reglas de bloqueo de anuncios y rastreo y guarda los totales por lista en el almacenamiento de sesión del documento. Si una consulta falla, el panel muestra el valor guardado con la etiqueta **Último recuento**. **Sin datos** indica que el documento aún carece de un recuento válido. **0** indica una consulta que confirmó cero bloqueos.
- **Scripts de página.** Reciben la política actual, aplican filtros CSS reversibles al documento principal y observan elementos dinámicos. Las detecciones de patrones se muestran por categoría y dominio observado. Al recuperar una pestaña congelada, consultan la política de nuevo. El popup confirma la pausa o reanudación sin esperar a las pestañas en segundo plano. **Reanudar y recargar** restaura el filtrado por sitio y recarga la pestaña actual.
- **Niveles.** El nivel global se guarda en `privacyLevel` y los niveles por dominio en `siteLevels`. Se aplica el dominio más específico. Las reglas de Media y Severa se instalan como reglas dinámicas. Los subrecursos se acotan al dominio superior y la limpieza de URL al destino de la navegación. La pausa global retira las reglas y conserva las preferencias.
- **Excepciones Severa.** La regla general de terceros tiene prioridad 1. Una excepción limitada a pestaña, dominio del sitio y dominio exacto del recurso tiene prioridad 2. Los bloqueos de anuncios y rastreadores conocidos tienen prioridad 3 o 4, por encima de esta excepción. Las excepciones de compatibilidad de las listas y el aviso de reputación conservan su prioridad. Chromium calcula si un recurso es de terceros respecto del dominio que inició la solicitud. Las navegaciones de nivel superior se evalúan con sus propias reglas. [API de reglas declarativas](https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest)
- **Idiomas.** Con **Idioma del navegador**, Chromium elige el catálogo `es`, `en` o `pt_BR`. Ajustes puede guardar una selección explícita en `interfaceLanguage`. El panel, Ajustes y el aviso cargan el catálogo correspondiente desde `_locales`. Las pruebas cubren la selección del navegador y el cambio manual.
- **Filtro regional.** El conjunto `adguard_es_pt` viene empaquetado y desactivado. Ajustes conserva la preferencia con la protección en pausa y la reaplica al reanudar. El navegador evalúa las reglas de red y el worker entrega al script de página solo los selectores locales del dominio.
- **Cookies.** El worker obtiene el almacén y la partición de la pestaña, limita el alcance al host actual y sus dominios aplicables y descarta los valores de las cookies al recibirlas. El panel recibe únicamente metadatos. El borrado expira cookies por su identidad de dominio, ruta, almacén y partición, y verifica cuántas siguen presentes.
- **Reputación.** Las coincidencias de la lista local de PhishDestroy redirigen la navegación principal a un aviso con prioridad sobre la pausa por sitio. En páginas accesibles, la reputación y las señales de HTTPS, caracteres internacionales y similitud ortográfica con algunas marcas se pueden consultar en el panel. Las señales aisladas son informativas.
- **Recarga desde el panel.** Abre una ventana de actividad independiente, vinculada a la pestaña original. Reinicia la presentación de bloqueos, detecciones y elementos filtrados. El worker devuelve datos del documento nuevo y limita las consultas de coincidencias durante la recarga. Los recuentos se actualizan con muestras reales. Si Chromium limita la consulta, se conserva la última muestra válida del documento y se identifica como tal. La recarga conserva las cookies y muestra su inventario actual cuando está disponible.
- **Elementos guardados.** El selector temporal sigue disponible. La opción permanente guarda en `storage.local` un selector acotado por etiqueta e ID o clase y por dominio exacto. Comprueba que haya una coincidencia válida y única antes de aplicarla. La pausa suspende estas reglas. Se pueden restaurar por separado desde Actividad.

## Filtro visual por sitio

Si falta un botón o algún elemento de un sitio, abre **Este sitio no funciona → Desactivar solo el filtro visual en este sitio**. El bloqueo de red y los avisos de phishing siguen activos. El ajuste afecta solo al dominio mostrado. Se guarda en este navegador y se aplica en las pestañas de ese dominio. Al reactivar el filtro se restauran las reglas visuales de las listas y las selecciones guardadas. Las coincidencias visuales indican cuántos elementos coinciden con selectores, incluso si el sitio ya los ocultó.

## Reglas personalizadas por sitio

Abre **Reglas de scripts para este sitio** e introduce la ruta exacta de un archivo del origen mostrado, por ejemplo `/js/archivo.js`. Pulsa **Bloquear** y recarga la página. Pulsa **Deshacer** al lado de la ruta y recarga para restaurar el script. En **Actividad → Guardar elemento oculto** puedes guardar un selector visual con vista previa y quitarlo individualmente.

Las reglas de script guardan localmente el origen y la ruta. Solo bloquean solicitudes de tipo script al origen y ruta indicados desde el sitio o sus subdominios. Se aplican con cualquier parámetro de consulta. Las pausas de protección suspenden estas reglas.

## Reglas y actualizaciones

Revisiones incluidas en CapiGuard 1.6.0. Los metadatos enlazados indican la revisión completa, la fuente y su SHA-256.

| Fuente | Revisión | Fecha de origen (UTC) |
| --- | --- | --- |
| EasyList + EasyPrivacy | [`f6f8ac1a2ff7`](rules/easylist.lock.json) | 2026-12-25 |
| PhishDestroy | [`4e6226bbd4be`](reputation/source.json) | 2026-12-25 |
| AdGuard Tracking Protection | [`2.1.18.83`](rules/adguard-tracking/source.json) | 2026-12-25 |
| AdGuard Español/Portugués | [`2.0.36.94`](rules/adguard-es-pt/source.json) | 2026-12-25 |

Además de los filtros por dominio, CapiGuard compila los filtros de ruta genérica de EasyList, EasyPrivacy y el filtro regional, por ejemplo `/prebid.` o `/hit.xiti?`. Estos fragmentos se aplican a recursos de cualquier sitio, nunca a la navegación principal, y necesitan al menos cinco caracteres literales. Las expresiones regulares de las listas no se incluyen.

Las reglas `$redirect` de las listas responden con recursos neutros incluidos en el paquete (`redirects/`) cuando el filtro indica el tipo de recurso. Los scriptlets de las listas se compilan solo si están limitados a sitios concretos y usan funciones que implementa `content/scriptlets.js`. Se excluyen las funciones `trusted-*`, los scriptlets genéricos y los dominios comodín. El service worker los registra en el mundo de la página únicamente para esos dominios, y los retira al desactivar la protección, pausar el sitio o iniciar una pausa de diagnóstico.

Amplía la cobertura de anuncios con dos destinos de Google para solicitudes de terceros en los tres niveles. Añade 14 destinos de AdGuard Tracking Protection para XHR y ping en Media y Severa.

El [filtro regional](rules/adguard-es-pt/README.md) se compila desde el texto oficial de AdGuard fijado con versión, fecha y SHA-256. El ZIP contiene la fuente, sus avisos y los scripts que permiten reproducir esa adaptación.

[EasyList y EasyPrivacy](rules/THIRD_PARTY_NOTICES.md) se compilan desde una revisión fijada. La lista de reputación usa la [fuente primaria con contenido verificado de PhishDestroy](https://github.com/phishdestroy/destroylist#content-verified-feeds), con revisión y SHA-256 en [reputation/source.json](reputation/source.json). El archivo de reglas resultante incluye el [aviso del proveedor](reputation/PHISHDESTROY-LICENSE.txt).

El conversor de EasyPrivacy admite un conjunto revisado de rutas de medición de Shopify, Vercel y Cloudflare. Las reglas se generan si aparecen en la fuente fijada, se aplican a tipos de solicitud específicos y comprueban la ruta. Esto permite que se carguen páginas cuyas cadenas de consulta solo contienen el texto de una de esas rutas.

Media añade una selección de AdGuard Tracking Protection para solicitudes de telemetría de terceros tipo XHR o ping. La selección se fija y revisa por separado. La limpieza automática de enlaces conserva parámetros habituales como `lang`, `page` y `variant`. Se omiten rutas sensibles, consultas con claves desconocidas y métodos distintos de GET. **Copiar enlace limpio** también puede conservar parámetros desconocidos como parte del enlace, excepto si identifica una URL sensible o firmada.

El flujo de actualización (`refresh-filter-lists.yml`) del repositorio de desarrollo privado consulta las revisiones a diario y prepara una actualización completa cada cinco días o cuando se ejecuta manualmente en modo completo. Fija la revisión o versión y el SHA-256 de EasyList, EasyPrivacy, PhishDestroy y el filtro regional de AdGuard, reutiliza los compiladores y prueba el ZIP en Chrome y Edge. Si las pruebas pasan y hay una revisión nueva, propone los cambios en un PR para revisión humana. Los recuentos están en el PR y las reglas añadidas y retiradas en el archivo `changes.json` de la ejecución de Actions. Si ya hay un PR de listas abierto, publica el informe en Actions y conserva esa propuesta para revisión.

El check **Verify ZIP in Chrome and Edge** prueba el ZIP de cada PR contra `main`. El flujo de listas lo activa el Bot de Soporte o se ejecuta de forma manual y abre un PR cuando encuentra cambios. Las propuestas se revisan en el repositorio de desarrollo. Cuando se integra una propuesta en su rama principal, el código aprobado se replica en el repositorio público. La actualización publicada en las tiendas entrega a cada usuario las listas nuevas. Ajustes muestra la fecha de cada copia instalada.

Para preparar las listas localmente, ejecuta `node scripts/update-lists.mjs` en una rama limpia. El informe se guarda en `dist/list-update`. Revisa los cambios generados antes de integrarlos. Si falla la descarga, la compilación o la comparación, el script conserva los archivos instalados.

[Distribución](BUILD_README.md)
