# Third-party notices

[Español](THIRD_PARTY_NOTICES.md) · **English** · [Português (Brasil)](THIRD_PARTY_NOTICES.pt-BR.md)

## EasyList and EasyPrivacy

The network rules in `easylist.json` and `easyprivacy.json` and the selectors in `cosmetic-selectors.js` and the scriptlet arguments in `scriptlets-base.js` are adapted from **The EasyList authors**. These four files are redistributed under [Creative Commons Attribution-ShareAlike 3.0 Unported](https://creativecommons.org/licenses/by-sa/3.0/). The [EasyList license notice](https://easylist.to/pages/licence.html) permits that license for adaptations.

The revision, source archive URL, and SHA-256 are in [easylist.lock.json](easylist.lock.json). The [official EasyList repository](https://github.com/easylist/easylist) contains the original rules and templates.

## Compilation and coverage

`scripts/compile-filters.mjs` verifies the archive’s SHA-256 before extracting its templates and compiling the three adaptations reproducibly. Download the archive specified in `easylist.lock.json` and run the commands from the repository root with Node.js 20 or newer and `tar`.

~~~sh
node scripts/compile-filters.mjs /path/to/easylist.tar.gz
node scripts/compile-filters.mjs --check /path/to/easylist.tar.gz
~~~

Network rules include domain and path conditions, resource types, first-party or third-party context, and exceptions with supported options. Whole-domain blocks with no explicit context apply only to third-party requests. Ordinary rules apply to subresources to avoid blocking navigation. Compatibility exceptions take priority over blocks.

Compilation skips syntax outside the supported subset, including regular expressions, redirects, options for other extensions, and patterns without an anchored destination domain. Packaged visual filters use supported classes, IDs, and CSS attributes, and preserve supported domain exceptions. The generated selectors contain filter data without executable instructions from upstream.

To update, review the upstream commit, calculate the archive’s SHA-256, update the lock file, and regenerate the lists. Verify coverage and compatibility in Chrome and Edge before publishing. Extension releases deliver the packaged rules to users.

## AdGuard Spanish/Portuguese

See the [regional filter’s source, license, and compilation instructions](adguard-es-pt/README.en.md).

## AdGuard Tracking Protection selection

[AdGuard](https://github.com/AdguardTeam/AdguardFilters) publishes the original rules under GPL-3.0. The version 2.1.17.16 selection and generated domains use that license. CapiGuard applies the seven destinations to third-party XHR and ping in Medium and Strict. [Selection](adguard-tracking/source.txt) · [Metadata](adguard-tracking/source.json) · [License text](adguard-es-pt/LICENSE.txt) · [Compiler](../scripts/compile-tracking.mjs)
