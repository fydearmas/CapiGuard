# Historial de Cambios - CapiGuard

**Español** · [English](CHANGELOG.en.md) · [Português (Brasil)](CHANGELOG.pt-BR.md)

Todos los cambios notables en este proyecto serán documentados en este archivo.

---

## [1.6.0] - Sin publicar

- Separa el diagnóstico local del reporte público de sitios. El reporte permite elegir qué falló, revisar el texto y añadir el dominio de forma opcional. GitHub se abre sin los datos del reporte.
- Añade un banco de pruebas repetible para comparar bloqueo, compatibilidad y tiempo de carga con perfiles aislados.
- Actualiza EasyList, EasyPrivacy, PhishDestroy y los filtros regional y de rastreo de AdGuard.
- Actualiza la compilación y las pruebas a Node.js 26.15.1 LTS.

## [1.5.0] - 2026-12-12

- Compila los filtros de ruta genérica de EasyList y EasyPrivacy, como `/prebid.` o `/hit.xiti?`, además de los filtros por dominio. EasyList pasa de 2.692 a 4.106 reglas y EasyPrivacy de 5.928 a 9.455. El filtro regional pasa a 989 reglas de red.
- Bloquea rastreadores y scripts publicitarios servidos desde el propio sitio o desde rutas de terceros, como contadores de visitas, píxeles de medición y cargadores de subastas.
- Los fragmentos genéricos no bloquean ni permiten navegaciones principales, exigen al menos cinco caracteres literales y conservan las excepciones de las listas. Las rutas revisadas de EasyPrivacy mantienen su regla anclada.
- El diagnóstico local muestra el ID de la instalación para distinguir copias desempaquetadas de carpetas distintas.
- Añade recursos de sustitución propios (`noop.js`, AdSense, Google Publisher Tag y Chartbeat). Las reglas `$redirect` de las listas responden con ellos en lugar de bloquear, para que el sitio no detecte el bloqueo ni se rompa.
- Añade un motor propio de scriptlets que aplica en la página 404 reglas por sitio de EasyPrivacy y del filtro regional: constantes, interrupción de scripts antibloqueo, `fetch`, XHR, ventanas emergentes, temporizadores, poda de JSON y atributos. Solo se registra para los dominios con reglas y se retira con la protección desactivada, el sitio en pausa o una pausa de diagnóstico. Requiere el permiso `scripting`.
- Actualiza EasyList, EasyPrivacy, PhishDestroy y la selección de AdGuard Tracking Protection al 16 de diciembre. El filtro regional AdGuard Español/Portugués pasa a la revisión del 15 de diciembre.
- Cambia automáticamente el icono de la barra en Navidad, Año Nuevo, Carnaval y Halloween. En Ajustes puedes elegir casco de guerrero, gorro hacker o el icono normal todo el año.
- Muestra una cinta navideña en el panel y en Ajustes. El trineo entra una vez por sesión en el panel. Los renos galopan mientras el panel o Ajustes están abiertos. En Ajustes puedes pausar el efecto. Ambas vistas respetan la preferencia de movimiento reducido.

## [1.4.6] - 2026-12-11

- Permite desactivar y reactivar solo el filtro visual para un dominio desde **Este sitio no funciona**.
- Separa las consultas de actividad durante la recarga del inventario de cookies y comparte la cuota del recuento automático entre ventanas.
- Procesa los cambios del documento por lotes, muestra las coincidencias visuales y reintenta los informes de actividad que no se confirman.
- Amplía la cobertura de anuncios con dos destinos de Google para solicitudes de terceros en los tres niveles. Añade 14 destinos de AdGuard Tracking Protection para XHR y ping en Media y Severa.
- Añade reglas de scripts por origen y ruta exacta, con opción de deshacer cada bloqueo.
- **Recargar página** sincroniza las reglas guardadas antes de cargar el sitio y el filtro visual reintenta aplicar la configuración si falla la primera consulta.
- Permite guardar manualmente un selector visual simple por dominio exacto desde **Actividad**, con opción de restaurar el elemento.
- La ventana de actividad conserva el sitio fijado al editar sus reglas aunque cambie la pestaña activa. El diagnóstico local distingue las reglas guardadas, registradas y aplicadas.
- Guarda varias rutas y un selector visual para el sitio mostrado en una sola operación, con opción de recargar después de verificar el guardado.

## [1.4.5] - 2026-12-10

- Añade **Recargar página** al panel. La actividad se abre en una ventana que permanece visible. Los recuentos de bloqueos, detecciones y elementos filtrados se reinician para la nueva página.
- Permite guardar un elemento oculto por dominio exacto, con vista previa, confirmación y restauración individual. Si el selector coincide con varios elementos, todos quedan visibles.
- Amplía el diagnóstico local con recuentos por lista, elementos ocultos manualmente y señales detectadas. Distingue cero, último recuento y datos pendientes. El dominio es opcional.
- Verifica el ZIP en Chrome y Edge, con vídeo local y salto de tiempo en los tres niveles. El seguimiento de tiendas distingue borrador, revisión y versión pública y evita avisos repetidos.
- Actualiza EasyList y EasyPrivacy a `6dd3da5bfc71` y PhishDestroy a `0c71114d1280` del 10 de diciembre. AdGuard Español/Portugués pasa a `2.0.36.66` del 8 de diciembre.

## [1.4.4] - 2026-12-06

- Añade un selector de elementos temporal con cancelación y restauración, y agrupa los rastreadores observados por categoría.
- Elige un nivel de protección para un dominio y sus subdominios con opción de restaurarlo desde Ajustes.
- Copia enlaces limpios y conserva parámetros útiles en la limpieza automática de navegaciones compatibles.
- Revisa y copia un diagnóstico local. El dominio es opcional.
- Media y Severa añaden siete destinos revisados de AdGuard Tracking Protection `2.1.17.16` a las solicitudes XHR y ping de terceros.
- Actualiza las listas base a EasyList y EasyPrivacy `90dc3cfa4a9f`, PhishDestroy `29434617d7bd` y AdGuard Español/Portugués `2.0.36.61`. [Revisiones instaladas](DOCUMENTATION.md#reglas-y-actualizaciones)

## [1.4.3] - 2026-12-03

- Actualizados el icono, las descripciones y las imágenes de las fichas con la identidad de CapiGuard y capturas de la versión 1.4.3 en español, inglés y portugués de Brasil.
- Listas de filtros actualizadas:
  - EasyList y EasyPrivacy: revisión `05ad03387cb2` del 2026-12-03.
  - PhishDestroy: revisión `1b294e7dd3ea` del 2026-12-03.
  - AdGuard Español/Portugués: versión 2.0.36.60 del 2026-12-02.
- Reglas: EasyList (red) +1100 / −2 · EasyPrivacy (red) +24 / −0 · Filtros visuales +8 / −0 · PhishDestroy +998 / −1553 · AdGuard Español/Portugués (red) +0 / −8 · AdGuard Español/Portugués (visual) +1 / −0.

## [1.4.2] - 2026-11-30

- CapiGuard estrena nombre, icono de la capibara guerrera e interfaz en verde petróleo. Ajustes explica el cambio de identidad y la continuidad de las preferencias. La política y las fichas explican el procesamiento local. La extensión descarta el valor de las cookies al recibirlas del navegador.
- Listas actualizadas al 30 de noviembre de 2026. EasyList y EasyPrivacy en `3d42a7443676`, PhishDestroy en `1592effe8d73` y el filtro AdGuard Español/Portugués en `2.0.36.58`. Consulta las [revisiones y la procedencia](https://github.com/fydearmas/CapiGuard/blob/09ffa8f32e775c267d4b3a224e73a9e64da8eaa5/DOCUMENTATION.md#reglas-y-actualizaciones).

## [1.4.1] - 2026-11-23

- Corregido el enlace al [sitio del desarrollador](https://frankdearmas.dev/) en Ajustes, el manifiesto y la documentación. La firma de Ajustes muestra el nombre del desarrollador.
- Listas actualizadas. EasyList y EasyPrivacy usan la revisión `953ba7ea46e6`, PhishDestroy usa `c07de23ab187` y el filtro AdGuard Español/Portugués usa la versión `2.0.36.54`.

## [1.4.0] - 2026-11-22

- Tres niveles acumulativos de protección. Moderada conserva los filtros de base. Media añade bloqueo de analítica, diagnósticos y grabaciones de sesión, y elimina parámetros de rastreo de algunos enlaces. Severa añade el bloqueo de recursos de terceros.
- Excepciones temporales para un dominio de destino exacto en Severa. Están limitadas a la pestaña y mantienen los filtros de anuncios y rastreadores conocidos. Los avisos de phishing se aplican en los tres niveles activos.
- Panel, Ajustes y aviso de phishing disponibles en español, inglés y portugués de Brasil. Ajustes permite elegir el idioma o seguir el del navegador e incluye la firma de Frank Yasel de Armas Mora y el enlace a Franky Solutions.
- Verificación del ZIP para los tres idiomas y niveles en Chrome y Edge.
- Listas de filtros actualizadas. EasyList y EasyPrivacy usan la revisión `9d6443fa1d17` y PhishDestroy usa la revisión `f9bb10a6f9b2`.
  - EasyList (red) +1268 / −1, EasyPrivacy (red) +62 / −12, filtros visuales +39 / −7 y PhishDestroy +1209 / −1846.
  - Las listas de red se recompilaron con las prioridades de los tres niveles.

## [1.3.2]

- Corregida la pausa por sitio cuando hay pestañas congeladas. Añadido **Reanudar y recargar** para la pestaña actual.
- El popup conserva el último recuento válido del documento cuando Chromium limita la consulta.
- EasyPrivacy incluye rutas específicas de medición de Shopify, Vercel y Cloudflare.

## [1.3.1]

- Añadido el filtro opcional AdGuard Español/Portugués para anuncios y elementos visuales regionales.
- Los PR ejecutan su propia validación del ZIP en Chrome y Edge. El flujo programado sigue preparando propuestas de listas.

- Retirada la integración externa de análisis y su permiso. El panel explica localmente los bloqueos, las detecciones y las señales de reputación.
- Añadida la pausa de diagnóstico por pestaña con recarga y reanudación. Los avisos de phishing siguen activos durante la pausa.
- Ampliado el filtro visual con selectores de atributos limitados a los dominios definidos por EasyList y EasyPrivacy.

- Retirados del repositorio el ZIP de la 1.0.0, la caché de Chrome y archivos de desarrollo en desuso.
- El ZIP de la extensión incluye los archivos de ejecución y los avisos de licencias y de procedencia. Las guías se consultan en GitHub.
- Corregido el borrado de cookies particionadas en páginas HTTP locales como `localhost`.
- GitHub Actions prepara cada semana nuevas revisiones de EasyList, EasyPrivacy, PhishDestroy y AdGuard Español/Portugués y propone los cambios validados en un PR.
- El contador del popup usa las coincidencias del documento activo y distingue **0** de **Sin datos**.
- El popup resalta el estado de protección. Ajustes muestra las fechas de las listas instaladas y permite reanudar cada dominio.

## [1.3.0] - 2026-11-18

- Preparación de la primera publicación en Chrome Web Store y Microsoft Edge Add-ons.

## [1.2.0] - 2026-11-18

- Protección por sitio y global, con filtros visuales reversibles y confirmación de reglas activas.
- EasyList y EasyPrivacy compiladas y lista de reputación local de PhishDestroy con aviso de navegación.
- Nuevo popup con métricas independientes, estado de reputación y controles accesibles.
- Gestión de cookies particionadas y verificación del borrado.
- Chrome 145 como versión mínima.

## [1.1.0] - 2025-12-16

### 🎉 Nueva Funcionalidad: Bloqueo de Anuncios de YouTube

#### ✨ Características Añadidas

**Bloqueo de Anuncios de YouTube**

- Bloqueo automático de anuncios pre-roll (antes del video)
- Bloqueo de anuncios mid-roll (durante el video)
- Bloqueo de anuncios post-roll (después del video)
- Eliminación de banners publicitarios en la página
- Eliminación de overlays en los videos
- Auto-skip de anuncios cuando sea posible
- Aceleración de anuncios no saltables

**Content Script Específico para YouTube**

- Nuevo archivo `content/youtube-adblocker.js`
- Detección y eliminación de elementos de anuncios del DOM
- MutationObserver para detectar anuncios dinámicos
- Monitoreo del estado del player de video
- Inyección de CSS para ocultar elementos publicitarios

**Reglas de Red Actualizadas**

- 10 nuevas reglas en `tracker_rules.json` (IDs 31-40)
- Bloqueo de dominios de anuncios de YouTube:
  - `youtube.com/api/stats/ads`
  - `youtube.com/pagead/`
  - `youtube.com/ptracking`
  - `youtube.com/get_midroll_info`
  - `s.ytimg.com/yts/jsbin/www-pagead`
  - Y más...

**Interfaz de Usuario Mejorada**

- Indicador especial cuando se está en YouTube
- Estadísticas específicas de anuncios de YouTube bloqueados
- Icono 📺 para identificar YouTube
- Contador de anuncios bloqueados en tiempo real

**Service Worker Actualizado**

- Nuevos patrones de detección para YouTube Ads
- Categorización especial para anuncios de YouTube
- Monitoreo de requests relacionados con publicidad

#### 🔧 Cambios Técnicos

- Actualizado `manifest.json` con content script específico para YouTube
- Añadidos 5 nuevos patrones de tracker en `service-worker.js`
- Mejorado `popup.js` con función `showYouTubeIndicator()`
- Añadidos estilos CSS para el indicador de YouTube en `popup.css`

#### 📁 Archivos Modificados

```
plugin_browser/
├── manifest.json                 # Añadido content script para YouTube
├── content/
│   └── youtube-adblocker.js     # NUEVO - Bloqueador específico de YouTube
├── background/
│   └── service-worker.js        # Añadidos patrones de YouTube
├── popup/
│   ├── popup.js                 # Añadida función showYouTubeIndicator()
│   └── popup.css                # Añadidos estilos para indicador de YouTube
└── rules/
    └── tracker_rules.json       # Añadidas 10 reglas para YouTube (31-40)
```

#### 📝 Notas

- El bloqueo de YouTube es automático y no requiere configuración
- YouTube puede detectar el bloqueador en algunos casos
- La funcionalidad de rastreadores existente no se ve afectada
- Incremento de ~5-10KB en el tamaño del plugin

---

## [1.0.0] - 2025-12-09

### 🎉 Lanzamiento Inicial

Primera versión de la extensión con todas las funcionalidades principales.

### ✨ Características Añadidas

#### Bloqueo de Trackers

- Implementado sistema de bloqueo con `declarativeNetRequest`
- Base de datos de 50+ trackers conocidos
- Detección en tiempo real con `webRequest`
- Detección de trackers inline con content script
- Badge dinámico mostrando trackers bloqueados

#### Gestión de Cookies

- Visualización de todas las cookies del sitio actual
- Clasificación automática en 4 categorías:
  - 🔒 Esencial
  - ⚙️ Funcional
  - 📊 Tracking
  - 📢 Publicidad
- Eliminación individual de cookies
- Botón "Eliminar Todas" con confirmación visual
- Animaciones de eliminación

#### Score de Privacidad

- Cálculo automático basado en:
  - Número de trackers bloqueados
  - Cantidad de cookies
  - Tipos de cookies detectadas
- Escala de 0-100 con 4 niveles:
  - 🛡️ Excelente (80-100)
  - ✅ Bueno (60-79)
  - ⚠️ Moderado (40-59)
  - 🚨 Bajo (0-39)
- Barra de progreso visual con colores dinámicos

#### Interfaz de Usuario

- Popup principal con diseño premium
- Tema oscuro con gradientes y glassmorphism
- Sistema de pestañas (Trackers / Cookies)
- Auto-refresh cada 2 segundos
- Animaciones y transiciones suaves
- Toggle de protección ON/OFF
- Botón de configuración (⚙️) en header

#### Página de Opciones

- Configuración de funciones:
  - Mostrar/ocultar score de privacidad
  - Activar/desactivar clasificación de cookies
- Gestión de datos:
  - Botón para borrar todos los datos
- Diseño consistente con el popup

#### Clasificador Inteligente

- Sistema de reglas sin IA para clasificación de cookies
- Base de datos de cookies conocidas con explicaciones
- Patrones de detección para categorización automática
- Función de cálculo de privacy score

#### Content Script

- Escaneo de scripts inline
- Detección de scripts externos
- Identificación de píxeles de tracking
- Observer para contenido dinámico
- Comunicación con service worker

### 🎨 Diseño

#### Iconos

- Icono personalizado: Fantasma comiendo cookie 👻🍪
- 4 tamaños: 16x16, 32x32, 48x48, 128x128
- Formato PNG optimizado

#### Colores

- Tema oscuro principal
- Gradientes violeta/púrpura para acentos
- Código de colores para categorías:
  - Verde: Esencial
  - Azul: Funcional
  - Naranja: Tracking
  - Rojo: Publicidad/Bloqueado

#### Tipografía

- Fuente: Segoe UI (sistema)
- Tamaños jerárquicos
- Uso de gradientes en títulos

### 🔧 Técnico

#### Arquitectura

- Manifest V3
- Service Worker como background script
- ES6 Modules
- Comunicación con `chrome.runtime.sendMessage()`
- Storage local para persistencia

#### APIs Utilizadas

- `declarativeNetRequest`: Bloqueo de trackers
- `webRequest`: Monitoreo de red
- `cookies`: Gestión de cookies
- `storage`: Configuración y estadísticas
- `tabs`: Información de pestañas
- `action`: Badge y popup

#### Permisos

- `cookies`: Leer y eliminar cookies
- `storage`: Guardar datos localmente
- `activeTab`: Acceder a pestaña activa
- `tabs`: Info de pestañas
- `webRequest`: Monitorear requests
- `declarativeNetRequest`: Bloquear trackers
- `<all_urls>`: Funcionar en todos los sitios

### 📁 Archivos Creados

```
plugin_browser/
├── manifest.json
├── README.md
├── DOCUMENTATION.md
├── CHANGELOG.md
├── icons/
│   ├── icon16.png
│   ├── icon32.png
│   ├── icon48.png
│   └── icon128.png
├── popup/
│   ├── popup.html
│   ├── popup.css
│   └── popup.js
├── background/
│   ├── service-worker.js
│   └── tracker-list.js
├── content/
│   └── content.js
├── options/
│   ├── options.html
│   ├── options.css
│   └── options.js
├── utils/
│   └── cookie-classifier.js
└── rules/
    └── tracker_rules.json
```

### 🐛 Bugs Conocidos

Ninguno reportado en esta versión.

### 📝 Notas

- Todos los datos se guardan localmente
- No se envía información a servidores externos
- Compatible con Chrome 88+

---

## Planes

Cada versión menor introduce un solo cambio de riesgo para poder localizar cualquier rotura. Las versiones de parche 1.5.x solo actualizan las listas, idealmente cada semana.

### Próximas mejoras · Listas al día, aprendizaje local y vídeo

- [ ] Actualización diaria de las listas sin esperar a la tienda. Solo se descargan datos de filtros, nunca código, y se comprueban antes de aplicarlos. La petición no incluye datos de navegación. Las reglas empaquetadas siguen como respaldo.
- [ ] Detección de rastreadores por comportamiento en el propio dispositivo: un dominio de terceros que sigue al usuario en varios sitios se bloquea aunque no figure en ninguna lista. Sin telemetría ni servidores.
- [ ] Más recursos de sustitución (IMA3 para reproductores de vídeo y medios vacíos) y soporte de `$popup`.
- [ ] Scriptlets específicos para los anuncios de YouTube y Twitch. Twitch inserta el anuncio en el propio directo, así que el bloqueo de red no basta.

### 1.7.0 · Filtrado visual avanzado

- [ ] Filtros cosméticos procedurales por dominio (`:has-text`, `:upward`, `:remove`) con sus excepciones.
- [ ] Selectores de atributos y pseudoclases que hoy se descartan.

### 2.0.0 · Cookies y comparativa

- [ ] Rechazo automático de los avisos de cookies.
- [ ] Banco de pruebas propio sobre los sitios más visitados frente a uBlock Origin Lite y AdGuard.

### Descartado

- Modelos de IA dentro de la extensión y aprendizaje compartido entre usuarios: exigirían telemetría y contradicen el procesamiento local.

---

## Formato

Este changelog sigue el formato de [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/).

### Tipos de Cambios

- **Añadido**: Para nuevas características
- **Cambiado**: Para cambios en funcionalidades existentes
- **Obsoleto**: Para características que serán eliminadas
- **Eliminado**: Para características eliminadas
- **Corregido**: Para corrección de bugs
- **Seguridad**: Para vulnerabilidades

---

**Equipo del proyecto** - 2025
