# CapiGuard 1.6.0

![CapiGuard](icons/icon128.png)

**Español** · [English](README.en.md) · [Português (Brasil)](README.pt-BR.md)

Extensión de escritorio para **Chrome y Microsoft Edge** con soporte para las reglas de Manifest V3 de Chromium 145 o posterior. Bloquea anuncios y rastreadores, muestra la actividad de la página y advierte sobre sitios que coinciden con la lista local de reputación.

CapiGuard permite recargar la página y ver la actividad en una ventana de CapiGuard que permanece abierta. En **Actividad** puedes ocultar un elemento hasta la próxima recarga o guardarlo para ese dominio con confirmación y restauración individual. El diagnóstico local explica los recuentos por lista y las señales detectadas.

Si falta un botón o algún elemento de un sitio, abre **Este sitio no funciona → Desactivar solo el filtro visual en este sitio**. El bloqueo de red y los avisos de phishing siguen activos.

Añade reglas de scripts por origen y ruta exacta, con opción de deshacer cada bloqueo.

La 1.5.0 compila también los filtros de ruta genérica de las listas y aplica, solo en los sitios que tienen reglas, scriptlets propios que neutralizan scripts de anuncios y avisos antibloqueo. Cuando una lista lo indica, responde con un recurso vacío en lugar de bloquear para que la página no se rompa. Todo se ejecuta en el dispositivo y se desactiva al pausar el sitio.

El icono de la barra cambia con la temporada y en Navidad verás un trineo animado en el panel y en Ajustes. Puedes pausar la animación en Ajustes o elegir el icono habitual para todo el año.

EasyList, EasyPrivacy, PhishDestroy y la selección de AdGuard Tracking Protection incluyen revisiones del 16 de diciembre de 2026. AdGuard Español/Portugués incluye la del 15. Consulta las [fuentes de las listas](DOCUMENTATION.md#reglas-y-actualizaciones).

La 1.6.0 añade un flujo para reportar problemas por sitio. El usuario revisa el informe y decide qué compartir. Los resultados de filtrado y compatibilidad se pueden medir con el [banco de pruebas](TEST_PAGES.md#banco-de-pruebas-comparativo).

## Instalar

[Chrome Web Store](https://chromewebstore.google.com/detail/capiguard/ndpnnfnhkddkjjjoekljpjiomlppbcmh) · [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/capiguard/jhlglppkjbmbibmigilmkgkbnhpijinp)

Las versiones distribuidas en tiendas se instalan desde la ficha de cada navegador. Para una instalación descomprimida de desarrollo:

1. Extrae **capiguard-v1.6.0.zip** en una carpeta fija.
2. Abre la página de extensiones de Chrome en **chrome://extensions/**.
3. Activa **Modo de desarrollador**, pulsa **Cargar descomprimida** y elige la carpeta que contiene **manifest.json**.
4. Abre una página nueva o recarga la pestaña donde quieras usar el filtro visual. Fija el icono de CapiGuard si quieres abrir el panel desde la barra.

Si ya usabas una instalación descomprimida, actualiza su carpeta original y pulsa **Recargar** en la tarjeta de CapiGuard para conservar el ID de la extensión.

## Protección y privacidad

En **Ajustes → Protección** puedes elegir un nivel. El panel muestra el nivel activo.

| Nivel | Qué aplica |
| --- | --- |
| **Moderada** (predeterminado) | Filtros de anuncios y rastreadores conocidos y avisos de phishing. Las actualizaciones conservan las preferencias y pausas existentes. |
| **Media** | Añade reglas de analítica, diagnósticos y grabaciones de sesión. Quita rastreo de algunas navegaciones GET y conserva rutas de autenticación, pagos y consultas con parámetros desconocidos. |
| **Severa** | Añade el bloqueo de recursos de terceros solicitado por las páginas, incluidas fuentes, videos incrustados y otros recursos que el sitio puede necesitar. Desde el panel puedes permitir un dominio de destino exacto para la pestaña y revocar el permiso. Ese permiso termina al cambiar de dominio o cerrar la pestaña. Los filtros de anuncios, rastreo y phishing conservan su prioridad. |

En **Ajustes → Idioma de la interfaz**, elige español, inglés, portugués de Brasil o **Idioma del navegador**. La elección se guarda en el dispositivo y se aplica al panel, Ajustes y el aviso de phishing. En el modo automático, el español actúa como respaldo.

- **Anuncios y rastreadores.** CapiGuard usa reglas de Chrome, un subconjunto compilado de EasyList y EasyPrivacy y filtros visuales reversibles. El panel muestra solicitudes bloqueadas, rastreadores detectados y elementos filtrados. En YouTube, el filtro puede ocultar elementos e intentar pulsar el botón de salto cuando el reproductor lo muestra.
- **Filtro regional.** En **Ajustes → Protección**, activa el filtro de AdGuard para sitios en español y portugués. Es opcional. La fecha de su revisión aparece en **Listas instaladas**.
- **Pausa.** La pausa por sitio cubre su dominio y subdominios para anuncios y rastreo. Puedes reanudar el sitio y recargar la pestaña actual en un paso. **Este sitio no funciona** pausa el filtrado de la pestaña y recarga la página. Esa pausa termina al reanudar o salir del dominio. Los avisos de reputación siguen activos durante ambas pausas. El interruptor general de Ajustes controla todos los filtros y avisos.
- **Cookies.** El panel permite borrar las cookies del sitio actual, incluidas las disponibles en la partición de esa página. Las categorías son estimaciones basadas en el nombre de la cookie.
- **Reputación.** La lista de PhishDestroy se consulta en el equipo y se actualiza con las versiones de la extensión. **Sin amenazas conocidas** significa que la lista incluida carece de una coincidencia. El filtro de anuncios tampoco puede abarcar todo rastreo, publicidad integrada en el contenido o técnicas de identificación.
- **Datos.** Los recuentos y detecciones se guardan durante la sesión por pestaña. La extensión conserva las preferencias y los dominios que pongas en pausa. Los filtros y avisos funcionan sin enviar el historial de navegación.

[Privacidad](PROTECTION.md) · [Páginas de prueba](TEST_PAGES.md) · [Documentación técnica](DOCUMENTATION.md) · [Empaquetado y verificación](BUILD_README.md) · [Cambios de la versión](CHANGELOG.md) · [Licencia MIT del código de CapiGuard](LICENSE) · [Avisos de terceros](rules/THIRD_PARTY_NOTICES.md)
