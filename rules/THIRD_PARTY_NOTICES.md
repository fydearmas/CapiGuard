# Avisos de terceros

**Español** · [English](THIRD_PARTY_NOTICES.en.md) · [Português (Brasil)](THIRD_PARTY_NOTICES.pt-BR.md)

## EasyList y EasyPrivacy

Las reglas de red de `easylist.json` y `easyprivacy.json` y los selectores de
`cosmetic-selectors.js` y los argumentos de scriptlets de `scriptlets-base.js` son adaptaciones de
**The EasyList authors** ([easylist.to](https://easylist.to/)). Estos cuatro archivos se redistribuyen bajo
[Creative Commons Attribution-ShareAlike 3.0 Unported](https://creativecommons.org/licenses/by-sa/3.0/).
El [aviso de licencia de EasyList](https://easylist.to/pages/licence.html)
permite elegir esa licencia para las adaptaciones.

La revisión, el enlace al archivo fuente y su SHA-256 están en [easylist.lock.json](easylist.lock.json).
El [repositorio oficial de EasyList](https://github.com/easylist/easylist) incluye las reglas originales y las plantillas.

## Compilación y cobertura

`scripts/compile-filters.mjs` verifica el SHA-256 del archivo antes de extraer
sus plantillas y compila las tres adaptaciones de forma determinista. Descarga
el archivo indicado en `easylist.lock.json` y ejecuta el comando desde la raíz
del repositorio con Node.js 20 o superior y `tar`.

```sh
node scripts/compile-filters.mjs /ruta/al/easylist.tar.gz
node scripts/compile-filters.mjs --check /ruta/al/easylist.tar.gz
```

Las reglas de red incluyen condiciones por dominio y ruta, tipos de recurso,
contexto de primera o tercera parte y excepciones con opciones compatibles.
Los bloqueos de dominios completos sin contexto explícito se limitan a tercera
parte. Las reglas ordinarias se aplican a subrecursos para evitar bloquear
navegaciones. Las excepciones de compatibilidad preceden a los bloqueos.

La compilación omite sintaxis sin traducción segura en este subconjunto,
incluidas expresiones regulares, redirecciones, opciones para otras
extensiones y patrones sin un dominio de destino anclado. Los selectores empaquetados son filtros visuales acotados de clases, identificadores y determinados atributos CSS. Se respetan las excepciones admitidas
por dominio. El archivo generado contiene datos de selección y se empaqueta
sin instrucciones ejecutables de la lista original.

Para actualizar, revisa el nuevo commit de origen, calcula el SHA-256 de su
archivo, actualiza el archivo de bloqueo y regenera las listas. Comprueba la
cobertura y la compatibilidad en Chrome y Edge antes de publicar.
La extensión usa las reglas empaquetadas, con actualizaciones junto a cada
lanzamiento.

## AdGuard Español/Portugués

Consulta [la procedencia, licencia y compilación del filtro regional](adguard-es-pt/README.md).

## Selección de AdGuard Tracking Protection

[AdGuard](https://github.com/AdguardTeam/AdguardFilters) publica las reglas originales bajo GPL-3.0. La selección de la versión 2.1.17.65 y los dominios generados usan esa licencia. CapiGuard aplica los 21 destinos solo a XHR y ping de terceros en Media y Severa. [Selección](adguard-tracking/source.txt) · [Metadatos](adguard-tracking/source.json) · [Texto de licencia](adguard-es-pt/LICENSE.txt) · [Compilador](../scripts/compile-tracking.mjs)

## Selección de AdGuard DNS

[AdGuard DNS filter](https://github.com/AdguardTeam/AdGuardSDNSFilter) cubre `adservice.google.com` y `afs.googlesyndication.com`. CapiGuard usa esos dos destinos solo para recursos de terceros y conserva las navegaciones principales. La [fuente](https://adguardteam.github.io/AdGuardSDNSFilter/Filters/filter.txt) se consultó el 11 de diciembre de 2026 (São Paulo). SHA-256 de la fuente `7bbaac1caaf20b8aa589ff2118d895a16e62a24ee55ca0fe06f8ec1ea442f9d1`. [Licencia GPL-3.0](https://github.com/AdguardTeam/AdGuardSDNSFilter/blob/master/LICENSE).
