# Empaquetar CapiGuard

**Español** · [English](BUILD_README.en.md) · [Português (Brasil)](BUILD_README.pt-BR.md)

Desde la raíz del repositorio, con Node.js 26.15.1 LTS, la misma versión que usa CI, y Python 3.10 o posterior:

~~~sh
npm run build
~~~

El comando empaqueta una copia del código y las listas compiladas. Genera el ZIP de la extensión y un archivo de sumas SHA-256 en **dist/**. Se pueden comparar ejecuciones consecutivas del build sin modificar los archivos fuente.

El ZIP se llama `capiguard-v<versión>.zip` y la suma `capiguard-v<versión>-SHA256SUMS.txt`. Para la 1.6.0, consulta las [revisiones incluidas](DOCUMENTATION.md#reglas-y-actualizaciones).

Para una instalación de desarrollo, extrae el ZIP y carga la carpeta en el navegador. Las tiendas reciben el ZIP completo. Conserva la suma SHA-256 junto con el ZIP. Las guías y el historial de cambios se consultan en el repositorio. El ZIP de la extensión incluye las licencias y los avisos de procedencia. El filtro regional incluye la copia de su fuente utilizada y los scripts para reproducirlo.

## Verificación

~~~sh
npm test
~~~

`npm test` ejecuta las pruebas unitarias y comprueba que el filtro regional se puede reproducir con la fuente incluida. En Linux, `bash scripts/verify-extension.sh` también empaqueta el ZIP y ejecuta las pruebas de navegador en perfiles temporales de Chrome y Edge. Estas cubren la pausa y la recarga, el último recuento disponible, el bloqueo de rutas de medición, la gestión de cookies y el aviso de phishing simulado, el registro de scriptlets por dominio, cada función del motor y las redirecciones a recursos neutros. También comprueban los tres niveles, la limpieza de enlaces, el alcance de las excepciones de Severa y los catálogos en español, inglés y portugués de Brasil y el cambio de idioma desde Ajustes.

La suite también verifica el icono de Navidad, el galope en ambas ventanas, la entrada única en el panel, la pausa en Ajustes y la preferencia de movimiento reducido. Los casos [están en la guía manual](TEST_PAGES.md#cinta-e-iconos-de-temporada).

La [matriz de páginas de prueba](TEST_PAGES.md) incluye casos públicos y comprobaciones locales reproducibles para Chrome y Edge.

Consulta [los avisos de terceros](rules/THIRD_PARTY_NOTICES.md) y [la documentación técnica](DOCUMENTATION.md) para regenerar o actualizar los datos.

Para preparar el envío a las tiendas, consulta [la ficha y los pasos de certificación](packaging/store/LISTING.md).

La suite comprueba niveles por sitio, limpieza de consultas mixtas, rutas de pago y autenticación, y el diagnóstico sin dominio por defecto.

La prueba usa [un vídeo WebM local](tests/fixtures/seek.webm) en Chrome y Edge. Comprueba reproducción y salto de tiempo en los tres niveles, guardado y restauración individual, recarga en una ventana persistente con recuentos reales y diagnóstico en los tres idiomas.
