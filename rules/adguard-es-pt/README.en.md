# AdGuard Spanish/Portuguese

[Español](README.md) · **English** · [Português (Brasil)](README.pt-BR.md)

CapiGuard adapts the Spanish/Portuguese filter developed by AdGuard and contributors. The regional ruleset is distributed under [GPL-3.0](LICENSE.txt). The [AdGuard repository](https://github.com/AdguardTeam/AdguardFilters) contains the original source and attribution.

`source.txt` is the copy of AdGuard’s Chromium filter used for this build. CapiGuard normalizes line endings and trailing whitespace. `source.json` records the official URL, version, date, license, and SHA-256 of the normalized text. The ZIP includes both files, the license, and the scripts that generate the filter data.

`network.json` translates the supported subset of blocks and exceptions into Chromium declarative rules. `cosmetic.json` contains domain-scoped CSS selectors and exceptions. `scriptlets.js` holds the arguments of the site-specific scriptlets that CapiGuard's own engine supports. The compiler skips AdGuard-specific directives, `trusted-*` or generic scriptlets and rules that require list code. In CapiGuard, enable the filter under **Settings → Protection**.

To reproduce the bundled revision, run the commands from the repository root or unpacked ZIP with Node.js 20 or later.

~~~sh
node scripts/compile-regional.mjs
node scripts/compile-regional.mjs --check
~~~
