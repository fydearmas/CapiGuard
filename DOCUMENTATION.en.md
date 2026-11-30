# CapiGuard technical documentation

[Español](DOCUMENTATION.md) · **English** · [Português (Brasil)](DOCUMENTATION.pt-BR.md)

## Components

- **Manifest V3.** Chromium applies static network filters. Permanently paused domains are stored as dynamic exception rules. Diagnostic pauses use session rules scoped to a tab and domain. They end when the tab changes domains or closes. Chromium 145 supports a top-level domain condition that also covers requests made by the page’s iframes.
- **Service worker.** Validates messages by sender and document. When the popup opens or refreshes, it queries ad and tracker rule matches and stores totals per list for the document in session storage. If a query fails, the popup shows the stored value as **Last count**. **No data** means the document has no valid count yet, and **0** means a successful query found no blocks.
- **Content scripts.** Read the current policy, apply reversible CSS filters in the main document, and observe dynamic elements. Tracker detections identify the category and domain when available. A tab checks the policy again when it unfreezes. The popup confirms changes without waiting for background tabs. **Resume and reload** restores site filtering and reloads the active tab.
- **Protection levels.** The device stores `privacyLevel`, with `moderate` as the default. Medium enables `privacy_medium`. Strict keeps that ruleset and also enables `privacy_severe`. Pausing globally disables the rulesets and keeps the preferences.
- **Strict exceptions.** The general third-party block has priority 1. An exception scoped to the tab, site domain, and exact resource domain has priority 2. Known ad and tracker rules have priority 3 or 4. Bundled compatibility exceptions and phishing warnings retain their priorities. Chromium determines whether requests are third-party relative to the initiating domain. Top-level navigations have separate rules. [Declarative Net Request API](https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest)
- **Interface languages.** In **Browser language** mode, Chromium selects the catalog `es`, `en`, or `pt_BR`. Settings can save an explicit choice in `interfaceLanguage`. The popup, Settings, and the warning use the matching catalog from `_locales`. Tests cover browser language detection and manual switching.
- **Regional filter.** The bundled `adguard_es_pt` ruleset starts disabled. The extension stores the preference while protection is paused and reapplies it on resume. Chromium evaluates the network rules. The worker sends the content script the visual selectors for that domain.
- **Cookies.** The worker finds the tab’s store and partition, limits access to the current host and applicable parent domains, and discards cookie values on receipt. The popup receives metadata only. Deletion expires cookies by domain, path, store, and partition, then checks how many remain.
- **Reputation.** A match in the local PhishDestroy list redirects top-level navigation to a warning with priority over a site pause. The popup shows the reputation assessment along with HTTPS, internationalized domain, and lookalike-domain signals. Individual signals are informational.

## Rules and updates

Revisions bundled with CapiGuard 1.4.2. The linked metadata records the full revision, the source, and its SHA-256.

| Source | Revision | Source date (UTC) |
| --- | --- | --- |
| EasyList + EasyPrivacy | [`3d42a7443676`](rules/easylist.lock.json) | 2026-11-30 |
| PhishDestroy | [`1592effe8d73`](reputation/source.json) | 2026-11-30 |
| AdGuard Spanish/Portuguese | [`2.0.36.58`](rules/adguard-es-pt/source.json) | 2026-11-30 |

The [regional filter](rules/adguard-es-pt/README.en.md) is compiled from the official AdGuard text pinned by version, date, and SHA-256. The ZIP includes the source, notices, and reproducible build scripts.

[EasyList and EasyPrivacy](rules/THIRD_PARTY_NOTICES.en.md) come from a pinned revision. The reputation list uses the [content-verified PhishDestroy feed](https://github.com/phishdestroy/destroylist#content-verified-feeds). The revision and SHA-256 are in [reputation/source.json](reputation/source.json), with the [provider’s license notice](reputation/PHISHDESTROY-LICENSE.txt) alongside the rules.

The EasyPrivacy converter supports reviewed Shopify, Vercel, and Cloudflare telemetry paths. It generates those rules when they appear in the pinned source. The rules match specific request types and paths. A page that merely includes the text of a path in its query can still load.

Medium includes dedicated analytics, diagnostic, and session capture domains maintained in [privacy-medium.json](rules/privacy-medium.json). URL cleanup applies to GET navigations whose queries consist entirely of recognized tracking parameters. Common authentication, callback, and payment paths are excluded. [Datadog RUM domains](https://docs.datadoghq.com/real_user_monitoring/guide/browser-sdk-upgrade/) · [Fullstory domains](https://help.fullstory.com/hc/en-us/articles/360020622854-Can-I-use-Content-Security-Policy-CSP-with-Fullstory) · [Yandex Metrica tags](https://www.yandex.com/support/metrica/en/code/install-counter-csp)

The private list update workflow (`refresh-filter-lists.yml`) checks revisions daily and performs a full update every five days or on manual request. It pins the source revisions and hashes, uses the same compilers, and tests the ZIP in both browsers. A successful run with effective rule changes opens a pull request for review. The PR gives counts, and the Actions report contains individual changes in `changes.json`. If a list PR is already open, the workflow saves the report without replacing that proposal.

**Verify ZIP in Chrome and Edge** tests each PR against `main`. Approved code is copied to the public repository after integration in the private repository. A published store update delivers the new lists to users. Settings shows the installed revision dates.

To prepare lists locally, run `node scripts/update-lists.mjs` in a clean branch and review `dist/list-update`. A failed download, compile, or comparison leaves the installed files in place.

[Build and distribution](BUILD_README.en.md)
