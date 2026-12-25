# Privacidad y permisos de CapiGuard 1.6.0

**Español** · [English](PROTECTION.en.md) · [Português (Brasil)](PROTECTION.pt-BR.md)

Para versiones anteriores, consulta las políticas de [1.4.1](https://github.com/fydearmas/CapiGuard/blob/7a4a59ebee4dc03ed5fbdc0977cdbfa741452528/PROTECTION.md), [1.3.2](https://github.com/fydearmas/CapiGuard/blob/a4dc5d40a232ff7d6bb3c5fc98bd7066da43099c/PROTECTION.md), [1.3.1](https://github.com/fydearmas/CapiGuard/blob/0fc7cd2c4fec3c91473e8ad298c451c49f02b699/PROTECTION.md) y [1.3.0](https://github.com/fydearmas/CapiGuard/blob/aa3e82405c314c5ed69fe0b2b1c9e04f053cda91/PROTECTION.md).

CapiGuard puede leer la actividad necesaria para aplicar filtros y gestionar cookies del sitio. Al abrir el popup, muestra los metadatos de cookies y el recuento de bloqueos de la página actual. Si el navegador limita las consultas, la extensión conserva el último recuento por lista de ese documento. La actividad temporal del documento se descarta al navegar a otro documento, cerrar la pestaña o terminar la sesión del navegador.

**Reporte de sitios.** El borrador se genera localmente. Incluye la versión, el tipo de problema, el nivel, el estado de protección, los recuentos agregados y las fechas de las listas. Solo añade el dominio si el usuario lo selecciona. No adjunta rutas, consultas, historial, cookies ni el ID de la extensión. Abrir GitHub no transmite el borrador. El usuario decide si lo pega y publica en el repositorio público.

## Cookies y datos de autenticación

CapiGuard funciona sin cuenta y no solicita contraseñas, PIN ni claves de API. La versión actual no incluye servicios de IA. Al abrir el panel o gestionar cookies, el navegador proporciona las cookies aplicables al sitio activo. Entre ellas puede haber cookies de inicio de sesión, y la API del navegador incluye sus valores. CapiGuard descarta esos valores al consultar las cookies y no los guarda, muestra ni envía. El panel muestra metadatos como el nombre, el dominio y la ruta, y la extensión puede borrar cookies cuando se lo pides. Eliminar una cookie de sesión puede cerrar tu sesión.

## Permisos de Chrome

- **Acceso a páginas HTTP y HTTPS.** Permite aplicar filtros visuales, redirigir destinos reportados a una advertencia local y gestionar cookies de sitios visitados.
- **Cookies.** Consulta las cookies del sitio y las elimina cuando lo solicitas.
- **Pestaña activa.** Permite consultar coincidencias de reglas cuando interactúas con el icono.
- **Navegación y almacenamiento.** Distinguen documentos de una misma pestaña, guardan preferencias y conservan temporalmente la actividad de cada documento.
- **Reglas declarativas.** Chrome procesa los bloqueos y las excepciones. El filtro de red usa las listas empaquetadas, incluido el filtro regional si lo activas.
- **Scripts en la página.** Registra los scriptlets empaquetados solo en los sitios que tienen reglas. Neutralizan scripts de anuncios y antibloqueo en el propio dispositivo y no envían datos.
- **Alarmas.** Programa la actualización del icono de la barra al cambiar la fecha local.

## Procesamiento local

Frank Yasel de Armas Mora distribuye CapiGuard. La extensión procesa la URL de la página activa, señales del contenido y actividad de filtrado en el dispositivo para aplicar los filtros, comprobar destinos de phishing y mostrar métricas. Las listas se actualizan al instalar una nueva versión desde la tienda. CapiGuard no envía datos de navegación, contenido ni cookies a servicios externos.

El idioma, los niveles de protección y las pausas por dominio se guardan en el dispositivo. En Severa, los dominios de recursos externos que permitas se guardan como reglas de sesión de la pestaña. Se retiran al cambiar de dominio, cerrar la pestaña o salir del navegador. Los niveles Media y Severa aplican reglas locales que eliminan parámetros de seguimiento en ciertas navegaciones. El enlace de autoría en Ajustes abre el sitio web del desarrollador cuando lo pulsas.

El uso de información obtenido mediante las APIs del navegador sigue los requisitos de Uso Limitado aplicables de Chrome Web Store. [Política de Uso Limitado](https://developer.chrome.com/docs/webstore/program-policies/limited-use)

Para consultas sobre privacidad, contacta con el desarrollador a través de su [sitio web](https://frankdearmas.dev/).

El diagnóstico genera una vista previa local con la versión, el nivel, el estado de protección, recuentos por lista, elementos ocultados manualmente, señales detectadas y fechas de los filtros. El dominio se añade solo al marcar la casilla. El informe no contiene cookies, historial ni URLs completas. Abrir GitHub muestra un formulario vacío. **Copiar enlace limpio** escribe el enlace en el portapapeles solo cuando lo solicitas.

El selector funciona en el documento principal. La ocultación temporal se pierde al recargar. Si confirmas que quieres guardar una selección, CapiGuard conserva en el dispositivo el dominio exacto y un selector de etiqueta e ID o clase. Puedes quitar cada selección desde Actividad.

La excepción del filtro visual guarda el dominio exacto en el almacenamiento local de la extensión. No envía ese dominio ni cambia las reglas de red o de phishing.

Las reglas de script guardan localmente el origen y la ruta. Solo bloquean solicitudes de tipo script al origen y ruta indicados desde el sitio o sus subdominios. Se aplican con cualquier parámetro de consulta. Las pausas de protección suspenden estas reglas.
