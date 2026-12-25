# CapiGuard

![CapiGuard](icons/icon128.png)

[Español](README.md) · **English** · [Português (Brasil)](README.pt-BR.md)

Desktop extension for **Chrome and Microsoft Edge** on Chromium 145 or later. CapiGuard blocks ads and trackers, shows activity on the current page, and warns you about destinations on its local phishing list.

CapiGuard reloads the page while keeping its activity visible in a separate window. Under **Activity**, hide an element until the next reload or save it for that domain with confirmation and individual restore. The local report shows per-list counts and detected signals.

If a site is missing a button or another element, open **This site isn’t working → Turn off visual filtering on this site**. Network blocking and phishing warnings stay active.

Adds script rules by origin and exact path, with an undo control for each block.

Version 1.5.0 also compiles the lists' generic path filters and, only on sites that have rules, applies in-house scriptlets that neutralize ad scripts and anti-adblock notices. When a list says so, it answers with an empty resource instead of blocking so the page does not break. Everything runs on the device and stops when the site is paused.

The toolbar icon changes with the season. At Christmas, an animated sleigh appears in the popup and Settings. You can pause the animation in Settings or choose the standard icon year-round.

EasyList, EasyPrivacy, PhishDestroy, and the AdGuard Tracking Protection selection use December 16, 2026 revisions. AdGuard Spanish/Portuguese uses the December 15 revision. See the [filter sources](DOCUMENTATION.en.md#rules-and-updates).

Version 1.6.0 adds voluntary site reports. Review the report and choose what to share. The [benchmark](TEST_PAGES.en.md#comparison-benchmark) measures blocking and compatibility.

## Install

[Chrome Web Store](https://chromewebstore.google.com/detail/capiguard/ndpnnfnhkddkjjjoekljpjiomlppbcmh) · [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/capiguard/jhlglppkjbmbibmigilmkgkbnhpijinp)

To test an unpacked build:

1. Extract the release ZIP, named `capiguard-v<version>.zip`, to a permanent folder.
2. Open `chrome://extensions/` in Chrome or `edge://extensions/` in Edge.
3. Turn on **Developer mode**, select **Load unpacked**, and choose the folder with `manifest.json`.
4. Open or reload a site to apply visual filters. Pin CapiGuard to open its popup from the toolbar.

To update an unpacked installation, replace the contents of the original folder and select **Reload** on the CapiGuard card. This keeps the extension ID.

## Protection and privacy

Choose a level in **Settings → Protection**. The popup shows your active level.

| Level | What it applies |
| --- | --- |
| **Moderate** (default) | Blocks ads and known trackers and shows phishing warnings. Updates keep existing preferences and pauses. |
| **Medium** | Adds rules for analytics, diagnostics, and session replay. Removes trackers from supported GET navigations while preserving sign-in and payment paths and queries with unknown keys. |
| **Strict** | Also blocks third-party resources, including fonts and embedded videos a site may require. The popup can allow an exact destination domain for the current tab. Revoke the permission at any time. The exception expires when you change domains or close the tab. Ad, tracker, and phishing rules keep their priority. |

In **Settings → Interface language**, choose Spanish, English, Brazilian Portuguese, or **Browser language**. Your selection is saved on the device and applies to Settings, the popup, and phishing warnings. Automatic selection uses Spanish as the fallback.

- **Ads and trackers.** CapiGuard uses Chromium rules, a compiled subset of EasyList and EasyPrivacy, and reversible visual filters. The popup shows blocked requests, detected trackers, and filtered elements. On YouTube, it can hide supported elements and attempt to click the skip button when the player displays it.
- **Regional filter.** Optionally enable AdGuard for Spanish and Portuguese sites under **Settings → Protection**. Check its revision date under **Installed lists**.
- **Pausing.** A site pause covers ads and trackers on that domain and its subdomains. You can resume and reload the current tab in one step. **This site isn’t working** pauses filtering in that tab and reloads it. Resume or leave the domain to end the temporary pause. Both pauses keep phishing warnings active. The global switch controls all filters and warnings.
- **Cookies.** Delete cookies for the current site, including available cookies in the page’s partition. Categories are estimates based on cookie names.
- **Reputation.** The device checks the included PhishDestroy list. The list is updated with extension releases. **No known threats** means the destination did not match an entry in the bundled list. Ad filtering covers supported requests and elements and has limited coverage of embedded advertising and identification techniques.
- **Data.** Counts and detections are held per tab for the browser session. Preferences and paused domains stay on the device. Filters and warnings run locally without sending browsing history.

[Privacy](PROTECTION.en.md) · [Browser test matrix](TEST_PAGES.en.md) · [Technical documentation](DOCUMENTATION.en.md) · [Build and verification](BUILD_README.en.md) · [Release notes](CHANGELOG.en.md) · [MIT license](LICENSE) · [Third-party notices](rules/THIRD_PARTY_NOTICES.en.md)
