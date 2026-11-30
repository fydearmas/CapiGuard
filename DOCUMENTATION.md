# CapiGuard · Documentación técnica

**Español** · [English](DOCUMENTATION.en.md) · [Português (Brasil)](DOCUMENTATION.pt-BR.md)

## Componentes

- **Manifest V3.** Chrome aplica los filtros de red estáticos. Los dominios en pausa se guardan como reglas dinámicas de excepción. La pausa de diagnóstico usa reglas de sesión limitadas a la pestaña y al dominio, y termina al navegar a otro dominio o cerrar la pestaña. Chrome 145 incorpora la condición por dominio de la página superior que permite que la pausa cubra también las solicitudes de sus iframes.
- **Service worker.** Valida los mensajes por remitente y documento. Al abrir o actualizar el popup, consulta las coincidencias de las reglas de bloqueo de anuncios y rastreo y guarda los totales por lista en el almacenamiento de sesión del documento. Si una consulta falla, el panel muestra el valor guardado con la etiqueta **Último recuento**. **Sin datos** indica que el documento aún carece de un recuento válido. **0** indica una consulta que confirmó cero bloqueos.
- **Scripts de página.** Reciben la política actual, aplican filtros CSS reversibles al documento principal y observan elementos dinámicos. Las detecciones de patrones se muestran por categoría y dominio observado. Al recuperar una pestaña congelada, consultan la política de nuevo. El popup confirma la pausa o reanudación sin esperar a las pestañas en segundo plano. **Reanudar y recargar** restaura el filtrado por sitio y recarga la pestaña actual.
- **Niveles.** `privacyLevel` se guarda en el dispositivo y toma el valor `moderate` si falta. Media activa `privacy_medium`. Severa mantiene ese conjunto y activa `privacy_severe`. La pausa global deshabilita los conjuntos y conserva la preferencia.
- **Excepciones Severa.** La regla general de terceros tiene prioridad 1. Una excepción limitada a pestaña, dominio del sitio y dominio exacto del recurso tiene prioridad 2. Los bloqueos de anuncios y rastreadores conocidos tienen prioridad 3 o 4, por encima de esta excepción. Las excepciones de compatibilidad de las listas y el aviso de reputación conservan su prioridad. Chromium calcula si un recurso es de terceros respecto del dominio que inició la solicitud. Las navegaciones de nivel superior se evalúan con sus propias reglas. [API de reglas declarativas](https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest)
- **Idiomas.** Con **Idioma del navegador**, Chromium elige el catálogo `es`, `en` o `pt_BR`. Ajustes puede guardar una selección explícita en `interfaceLanguage`. El panel, Ajustes y el aviso cargan el catálogo correspondiente desde `_locales`. Las pruebas cubren la selección del navegador y el cambio manual.
- **Filtro regional.** El conjunto `adguard_es_pt` viene empaquetado y desactivado. Ajustes conserva la preferencia con la protección en pausa y la reaplica al reanudar. El navegador evalúa las reglas de red y el worker entrega al script de página solo los selectores locales del dominio.
- **Cookies.** El worker obtiene el almacén y la partición de la pestaña, limita el alcance al host actual y sus dominios aplicables y descarta los valores de las cookies al recibirlas. El panel recibe únicamente metadatos. El borrado expira cookies por su identidad de dominio, ruta, almacén y partición, y verifica cuántas siguen presentes.
- **Reputación.** Las coincidencias de la lista local de PhishDestroy redirigen la navegación principal a un aviso con prioridad sobre la pausa por sitio. En páginas accesibles, la reputación y las señales de HTTPS, caracteres internacionales y similitud ortográfica con algunas marcas se pueden consultar en el panel. Las señales aisladas son informativas.

## Reglas y actualizaciones

Revisiones incluidas en CapiGuard 1.4.2. Los metadatos enlazados indican la revisión completa, la fuente y su SHA-256.

| Fuente | Revisión | Fecha de origen (UTC) |
| --- | --- | --- |
| EasyList + EasyPrivacy | [`3d42a7443676`](rules/easylist.lock.json) | 2026-11-30 |
| PhishDestroy | [`1592effe8d73`](reputation/source.json) | 2026-11-30 |
| AdGuard Español/Portugués | [`2.0.36.58`](rules/adguard-es-pt/source.json) | 2026-11-30 |

El [filtro regional](rules/adguard-es-pt/README.md) se compila desde el texto oficial de AdGuard fijado con versión, fecha y SHA-256. El ZIP contiene la fuente, sus avisos y los scripts que permiten reproducir esa adaptación.

[EasyList y EasyPrivacy](rules/THIRD_PARTY_NOTICES.md) se compilan desde una revisión fijada. La lista de reputación usa la [fuente primaria con contenido verificado de PhishDestroy](https://github.com/phishdestroy/destroylist#content-verified-feeds), con revisión y SHA-256 en [reputation/source.json](reputation/source.json). El archivo de reglas resultante incluye el [aviso del proveedor](reputation/PHISHDESTROY-LICENSE.txt).

El conversor de EasyPrivacy admite un conjunto revisado de rutas de medición de Shopify, Vercel y Cloudflare. Las reglas se generan si aparecen en la fuente fijada, se aplican a tipos de solicitud específicos y comprueban la ruta. Esto permite que se carguen páginas cuyas cadenas de consulta solo contienen el texto de una de esas rutas.

El nivel Media añade una selección mantenida en [privacy-medium.json](rules/privacy-medium.json). Las reglas apuntan a dominios dedicados de analítica, diagnóstico y captura de sesiones. La limpieza de URL se limita a navegaciones GET cuyo query consta íntegramente de parámetros de seguimiento reconocidos. Las rutas habituales de autenticación, retorno y pago quedan excluidas de la limpieza. [Dominios de Datadog RUM](https://docs.datadoghq.com/real_user_monitoring/guide/browser-sdk-upgrade/) · [Dominios de Fullstory](https://help.fullstory.com/hc/en-us/articles/360020622854-Can-I-use-Content-Security-Policy-CSP-with-Fullstory) · [Etiqueta de Yandex Metrica](https://www.yandex.com/support/metrica/es/code/install-counter-csp)

El flujo de actualización (`refresh-filter-lists.yml`) del repositorio de desarrollo privado consulta las revisiones a diario y prepara una actualización completa cada cinco días o cuando se ejecuta manualmente en modo completo. Fija la revisión o versión y el SHA-256 de EasyList, EasyPrivacy, PhishDestroy y el filtro regional de AdGuard, reutiliza los compiladores y prueba el ZIP en Chrome y Edge. Si las pruebas pasan y hay una revisión nueva, propone los cambios en un PR para revisión humana. Los recuentos están en el PR y las reglas añadidas y retiradas en el archivo `changes.json` de la ejecución de Actions. Si ya hay un PR de listas abierto, publica el informe en Actions y conserva esa propuesta para revisión.

El check **Verify ZIP in Chrome and Edge** prueba el ZIP de cada PR contra `main`. El flujo de listas lo activa el Bot de Soporte o se ejecuta de forma manual y abre un PR cuando encuentra cambios. Las propuestas se revisan en el repositorio de desarrollo. Cuando se integra una propuesta en su rama principal, el código aprobado se replica en el repositorio público. La actualización publicada en las tiendas entrega a cada usuario las listas nuevas. Ajustes muestra la fecha de cada copia instalada.

Para preparar las listas localmente, ejecuta `node scripts/update-lists.mjs` en una rama limpia. El informe se guarda en `dist/list-update`. Revisa los cambios generados antes de integrarlos. Si falla la descarga, la compilación o la comparación, el script conserva los archivos instalados.

[Distribución](BUILD_README.md)
