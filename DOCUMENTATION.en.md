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
- **Reload from the popup.** Opens a separate activity window tied to the original tab. It resets the displayed counts for blocks, detections, and filtered elements. The worker reports on the new document and limits matched-rule queries during the reload. Counts use actual samples. If Chromium limits queries, the popup identifies the last available count for that document. Reload preserves cookies and shows the current inventory when it becomes available.
- **Saved elements.** Temporary selection remains available. Saving stores a restricted tag-and-ID or tag-and-class selector in `storage.local` for the exact domain. A saved rule applies only to a valid, unique match. Pausing suspends these rules. Restore each one from Activity.

## Visual filtering per site

If a site is missing a button or another element, open **This site isn’t working → Turn off visual filtering on this site**. Network blocking and phishing warnings stay active. The setting applies to the exact host displayed and is stored in this browser. Turning visual filtering back on restores list selectors and saved selections. Visual matches count elements matching selectors, including those already hidden by the site.

## Custom site rules

Open **Script rules for this site** and enter the exact path of a file on the displayed origin, such as `/js/file.js`. Select **Block** and reload the page. Select **Undo** next to a path and reload to restore the script. Under **Activity → Save hidden element**, preview and save a visual selector or remove it individually.

Script rules store the origin and path locally. They block only script requests to the specified origin and path from the site or its subdomains. They apply regardless of the query string. Pausing protection suspends these rules.

## Rules and updates

Revisions bundled with CapiGuard 1.6.0. The linked metadata records the full revision, the source, and its SHA-256.

| Source | Revision | Source date (UTC) |
| --- | --- | --- |
| EasyList + EasyPrivacy | [`f6f8ac1a2ff7`](rules/easylist.lock.json) | 2026-12-25 |
| PhishDestroy | [`4e6226bbd4be`](reputation/source.json) | 2026-12-25 |
| AdGuard Tracking Protection | [`2.1.18.83`](rules/adguard-tracking/source.json) | 2026-12-25 |
| AdGuard Spanish/Portuguese | [`2.0.36.94`](rules/adguard-es-pt/source.json) | 2026-12-25 |

Besides domain filters, CapiGuard compiles the generic path filters of EasyList, EasyPrivacy and the regional filter, for example `/prebid.` or `/hit.xiti?`. These fragments apply to resources on any site, never to the top-level navigation, and need at least five literal characters. Regular expressions from the lists are not included.

The lists' `$redirect` rules answer with neutral resources bundled in the package (`redirects/`) when the filter names the resource type. List scriptlets are compiled only when they are scoped to specific sites and use functions implemented by `content/scriptlets.js`. `trusted-*` functions, generic scriptlets and wildcard domains are excluded. The service worker registers them in the page's world only for those domains and withdraws them when protection is turned off, the site is paused or a diagnostic pause starts.

Adds two Google ad hosts for third-party requests across all levels and 14 AdGuard Tracking Protection hosts for XHR and ping in Medium and Strict.

The [regional filter](rules/adguard-es-pt/README.en.md) is compiled from the official AdGuard text pinned by version, date, and SHA-256. The ZIP includes the source, notices, and reproducible build scripts.

[EasyList and EasyPrivacy](rules/THIRD_PARTY_NOTICES.en.md) come from a pinned revision. The reputation list uses the [content-verified PhishDestroy feed](https://github.com/phishdestroy/destroylist#content-verified-feeds). The revision and SHA-256 are in [reputation/source.json](reputation/source.json), with the [provider’s license notice](reputation/PHISHDESTROY-LICENSE.txt) alongside the rules.

The EasyPrivacy converter supports reviewed Shopify, Vercel, and Cloudflare telemetry paths. It generates those rules when they appear in the pinned source. The rules match specific request types and paths. A page that merely includes the text of a path in its query can still load.

Medium adds selected AdGuard Tracking Protection endpoints for third-party XHR or ping requests. The selection is pinned and reviewed separately. Automatic URL cleaning keeps common parameters such as `lang`, `page`, and `variant`. Sensitive paths, unknown query keys, and non-GET methods are excluded. **Copy clean link** can retain unknown keys in the copied URL and skips sensitive or signed URLs.

The private list update workflow (`refresh-filter-lists.yml`) checks revisions daily and performs a full update every five days or on manual request. It pins the source revisions and hashes, uses the same compilers, and tests the ZIP in both browsers. A successful run with effective rule changes opens a pull request for review. The PR gives counts, and the Actions report contains individual changes in `changes.json`. If a list PR is already open, the workflow saves the report without replacing that proposal.

**Verify ZIP in Chrome and Edge** tests each PR against `main`. Approved code is copied to the public repository after integration in the private repository. A published store update delivers the new lists to users. Settings shows the installed revision dates.

To prepare lists locally, run `node scripts/update-lists.mjs` in a clean branch and review `dist/list-update`. A failed download, compile, or comparison leaves the installed files in place.

[Build and distribution](BUILD_README.en.md)
