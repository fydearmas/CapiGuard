# CapiGuard release notes

[Español](CHANGELOG.md) · **English** · [Português (Brasil)](CHANGELOG.pt-BR.md)

## 1.6.0 · Unreleased

- Separates local diagnostics from voluntary site reports. Choose what went wrong, review the report, and optionally include the domain. Opening GitHub does not send the report.
- Adds a repeatable benchmark for blocking, compatibility, and load times in isolated browser profiles.
- Refreshes EasyList, EasyPrivacy, PhishDestroy, and AdGuard’s regional and tracking filters.
- Updates build and test tooling to Node.js 26.15.1 LTS.

## 1.5.0 · December 12, 2026

- Compiles EasyList and EasyPrivacy generic path filters, such as `/prebid.` or `/hit.xiti?`, alongside domain filters. EasyList grows from 2,692 to 4,106 rules and EasyPrivacy from 5,928 to 9,455. The regional filter now contains 989 network rules.
- Blocks trackers and ad scripts served from the site itself or from third-party paths, such as visit counters, measurement pixels and auction loaders.
- Generic fragments never block or allow top-level navigations, require at least five literal characters and keep the lists' exceptions. Reviewed EasyPrivacy paths keep their anchored rule.
- The local diagnostic shows the installation ID to tell apart unpacked copies from different folders.
- Adds bundled replacement resources (`noop.js`, AdSense, Google Publisher Tag and Chartbeat). The lists' `$redirect` rules answer with them instead of blocking, so the site neither detects the block nor breaks.
- Adds an in-house scriptlet engine that applies 404 site-specific rules from EasyPrivacy and the regional filter on the page: constants, aborting anti-adblock scripts, `fetch`, XHR, pop-ups, timers, JSON pruning and attributes. It is registered only for domains with rules and withdrawn when protection is off, the site is paused or a diagnostic pause is active. Requires the `scripting` permission.
- Updates EasyList, EasyPrivacy, PhishDestroy, and the AdGuard Tracking Protection selection to December 16 revisions. The regional AdGuard Spanish/Portuguese filter uses its December 15 revision.
- Changes the toolbar icon automatically for Christmas, New Year, Carnival, and Halloween. Settings offers a warrior helmet, a hacker hood, or the standard icon year-round.
- Shows a Christmas ribbon in the popup and Settings. The sleigh flies in once per browser session in the popup. The reindeer gallop while the popup or Settings are open. You can pause the effect in Settings. Both views respect the reduced-motion preference.

## 1.4.6 · December 11, 2026

- Adds an exact-host switch to turn visual filtering off and back on under **This site isn’t working**.
- Separates reload activity updates from cookie inventory and shares the automatic count budget across windows.
- Batches document changes, labels visual matches, and retries activity reports that are not acknowledged.
- Adds two Google ad hosts for third-party requests across all levels and 14 AdGuard Tracking Protection hosts for XHR and ping in Medium and Strict.
- Adds script rules by origin and exact path, with an undo control for each block.
- **Reload page** syncs saved rules before loading the site, and visual filtering retries if the first policy request fails.
- Lets you add a simple visual selector for the exact domain from **Activity**, with an option to restore the element.
- The activity window keeps its pinned site when you edit rules after switching tabs. Local diagnostics distinguish saved, registered, and applied rules.
- Save several paths and a visual selector for the displayed site together, with an option to reload after confirming the save.

## 1.4.5 · December 10, 2026

- Adds **Reload page**. A separate window stays open and starts a new count for blocked requests, detections, and filtered elements.
- Save a hidden element for an exact domain with preview, confirmation, and individual restore. An ambiguous selector leaves the elements visible.
- Expands the local report with counts by list, manually hidden elements, and detected signals. It distinguishes zero, last known count, and unavailable data. The domain is optional.
- Checks the ZIP in Chrome and Edge, including local video playback and seeking at all three protection levels. Store monitoring distinguishes drafts, review, and live versions and deduplicates notices.
- Updates EasyList and EasyPrivacy to `6dd3da5bfc71` and PhishDestroy to `0c71114d1280` from December 10. AdGuard Spanish/Portuguese moves to `2.0.36.66` from December 8.

## 1.4.4 · December 6, 2026

- Adds a temporary element picker with cancel and restore controls, and groups observed trackers by category.
- Set a protection level for a domain and its subdomains and restore it from Settings.
- Copy clean links and keep functional parameters when compatible navigations are cleaned automatically.
- Preview and copy a local diagnostic report. The site domain is optional.
- Medium and Strict cover seven reviewed AdGuard Tracking Protection `2.1.17.16` endpoints for third-party XHR and ping requests.
- Updates the base lists to EasyList and EasyPrivacy `90dc3cfa4a9f`, PhishDestroy `29434617d7bd`, and AdGuard Spanish/Portuguese `2.0.36.61`. [Bundled revisions](DOCUMENTATION.en.md#rules-and-updates)

## 1.4.3 · December 3, 2026

- Updated EasyList and EasyPrivacy to `05ad03387cb2`, PhishDestroy to `1b294e7dd3ea`, and the AdGuard Spanish/Portuguese filter to `2.0.36.60`. [Bundled revisions](DOCUMENTATION.en.md#rules-and-updates)
- Updated the store icon, descriptions, and artwork with the CapiGuard identity and 1.4.3 screenshots in Spanish, English, and Brazilian Portuguese.

## 1.4.2 · November 30, 2026

- CapiGuard introduces a new name, a warrior capybara icon, and a petrol-teal interface. Settings explains the new identity and confirms that preferences carry over. The privacy policy and listings describe local processing. The extension discards cookie values as soon as the browser returns them.
- Updated the lists on November 30, 2026. EasyList and EasyPrivacy use `3d42a7443676`, PhishDestroy uses `1592effe8d73`, and the AdGuard Spanish/Portuguese filter uses `2.0.36.58`. See the [revisions and source metadata](https://github.com/fydearmas/CapiGuard/blob/09ffa8f32e775c267d4b3a224e73a9e64da8eaa5/DOCUMENTATION.en.md#rules-and-updates).

## 1.4.1 · November 23, 2026

- Corrected the [developer website](https://frankdearmas.dev/) in Settings, the manifest, and the documentation. The Settings credit shows the developer’s name.
- Updated EasyList and EasyPrivacy to revision `953ba7ea46e6`, PhishDestroy to `c07de23ab187`, and the AdGuard Spanish/Portuguese filter to `2.0.36.54`.

## 1.4.0 · November 22, 2026

- Three cumulative protection levels. Moderate keeps the base filters. Medium expands coverage of analytics, diagnostics, and session replay, and removes tracking parameters from some links. Strict also blocks third-party resources.
- Strict can temporarily allow an exact resource domain for a specific tab. Known ad and tracker rules retain their priority. Phishing warnings are available at all three active levels.
- The popup, Settings, and phishing warning are available in Spanish, English, and Brazilian Portuguese. Choose an interface language in Settings or follow the browser. Settings displays the signature of Frank Yasel de Armas Mora and links to Franky Solutions.
- Chrome and Edge verification covers the three levels, all three languages, and manual language switching.
- Updated EasyList and EasyPrivacy to revision `9d6443fa1d17` and PhishDestroy to `f9bb10a6f9b2`. The regional AdGuard revision is unchanged. The network lists were rebuilt with the priorities used by the new levels.

| List | Added | Removed |
| --- | ---: | ---: |
| EasyList network rules | 1268 | 1 |
| EasyPrivacy network rules | 62 | 12 |
| Visual filters | 39 | 7 |
| PhishDestroy | 1209 | 1846 |

## Plans

Each minor version introduces a single risky change so any breakage can be traced. 1.5.x patch versions only refresh the lists, ideally weekly.

- **1.6.0 · Fresh lists, reports, local learning and video:** daily list updates without waiting for the store (filter data only, never code, validated before use, no browsing data in the request, bundled rules as fallback); a **Report this site** button where the user reviews and voluntarily sends the domain, level and applied rules, feeding an in-house quick-fix list; on-device behavioral tracker detection (a third-party domain that follows the user across several sites is blocked even if no list has it, with no telemetry), more replacement resources (IMA3, empty media), `$popup`, and scriptlets for YouTube and Twitch ads.
- **1.7.0 · Advanced visual filtering:** domain-scoped procedural cosmetic filters with exceptions, plus the attribute selectors and pseudo-classes skipped today.
- **2.0.0 · Cookies and benchmark:** automatic rejection of cookie banners and an in-house benchmark on top sites against uBlock Origin Lite and AdGuard.
- **Ruled out:** in-extension AI models and learning shared between users, which would require telemetry.

[Full release history in Spanish](CHANGELOG.md)
