# CapiGuard 1.6.0 store listing and submission

[Español](LISTING.md) · **English** · [Português (Brasil)](LISTING.pt-BR.md)

Update the existing listings using `dist/capiguard-v1.6.0.zip`. Verify the archive against `dist/capiguard-v1.6.0-SHA256SUMS.txt`. Confirm that public `main` contains the current privacy policy and license notices before submitting.

Version 1.6.0 updates the ad, tracking, and phishing lists and adds voluntary compatibility reports. Users can review the report and choose whether to include the domain before sharing it.

For Edge, apply the revised descriptions after certification of version 1.6.0 ends. The submitted package already includes site reports. Use the matching description for each language and check the name, privacy policy, and preview before submitting the listing change.

## Identity and assets

| Field | Value |
| --- | --- |
| Name | CapiGuard |
| Listing languages | Spanish (`es`, default), English (`en`), Brazilian Portuguese (`pt_BR`) |
| Project | [GitHub repository](https://github.com/fydearmas/CapiGuard) |
| Developer | [Frank Yasel de Armas Mora](https://frankdearmas.dev/) |
| Support | [GitHub issues](https://github.com/fydearmas/CapiGuard/issues) |
| Privacy policy | [Public policy and language links](https://github.com/fydearmas/CapiGuard/blob/main/PROTECTION.md) |
| Regional filter | [Source and license](https://github.com/fydearmas/CapiGuard/tree/main/rules/adguard-es-pt) |

Use the matching [Spanish](settings-es.png), [English](settings-en.png), or [Brazilian Portuguese](settings-pt-BR.png) Settings screenshot at 1280 × 800. The icon is [icon128.png](../../icons/seasonal/casco-guerrero/navidad/icon128.png). [The promo tile](tile-440x280.png) is optional.

These screenshots show the Christmas banner in version 1.5.0. In December, use the [official 128 × 128 Christmas icon](../../icons/seasonal/casco-guerrero/navidad/icon128.png) for all three listing languages.

[Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole/879ab13b-c40b-44f5-b219-31e9b5bbbade/ndpnnfnhkddkjjjoekljpjiomlppbcmh/edit) · [Microsoft Partner Center](https://partner.microsoft.com/en-us/dashboard/microsoftedge/f2224d70-5d0c-4332-8778-24f21c9ce910/packages/dashboard)

### Listing copy and single purpose

The short descriptions come from the manifest. Copy the matching long descriptions from the [store listing text in all three languages](LISTING.md).

Suggested single purpose for the privacy form: protect browsing privacy through local ad and tracker blocking, cookie management for the active site, and warnings about reported phishing destinations.

CapiGuard includes generic path filters, site-specific scriptlets, bundled substitutes for list redirects, an installation ID in local diagnostics, and seasonal visuals.

CapiGuard works without an account or AI services. Filtering and cookie management happen on your device. Cookie values are discarded when cookies are read and are never stored, displayed, or sent.

Preview each language and replace any older icons, screenshots, and promotional images. The listing title and artwork should display CapiGuard.

## Chrome Web Store

| Screen | What to update or verify |
| --- | --- |
| **Package** | Select **Upload New Package** in the existing listing. Verify version 1.5.0. |
| **Store listing** | Select each supported language and paste its long description. Check **Privacy & Security**, links, and the screenshot for that language. Supply the icon and optional promo tile. |
| **Privacy** | Provide the single purpose and permission justifications. Review data declarations against the policy and the extension's local access to cookies, activity, and content. Select **No** for remote code and verify the public policy link. |
| **Test instructions** | Use the public-site reviewer instructions below. |
| **Distribution and submission** | Check public visibility and regions. Select **Submit for review** and choose automatic release or **Ready to publish**. After release, open the public listing to check the version. |

[Updating an extension](https://developer.chrome.com/docs/webstore/update) · [Privacy fields](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy/) · [Listing and graphic assets](https://developer.chrome.com/docs/webstore/cws-dashboard-listing)

## Microsoft Edge Add-ons

| Screen | What to update or verify |
| --- | --- |
| **Extension overview / Packages** | Start an update for the existing extension, replace the ZIP, and check that the dashboard reads 1.5.0. |
| **Availability and Properties** | Check public visibility, markets, category, and links. Keep the existing distribution selection. |
| **Privacy** | Update the single purpose and permission justifications. Select **No** for remote code. Review the data disclosures and certifications, and check the public policy link. |
| **Store listings → Edit details** | Paste each long description. The short description comes from the manifest. Provide the icon, at least 128 × 128, and the matching Settings screenshot. The promo tile is optional. |
| **Notes for certification and Publish** | Indicate that reviewers need no credentials or other information. If optional notes are available, use the steps below. **Publish** submits for certification. Check for **In the Store** and confirm the public version after approval. |

[Updating in Partner Center](https://learn.microsoft.com/en-us/microsoft-edge/extensions/update/update-extension) · [Privacy, listings, and certification](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension)

## Permission justifications

| Manifest field | Suggested explanation |
| --- | --- |
| HTTP and HTTPS `host_permissions` | Applies visual filters on visited sites, checks tracker signals, and enables cookie management for the active tab. |
| `cookies` | Reads applicable cookies for the active site, shows metadata, and deletes selected cookies, including accessible partitioned cookies. |
| `activeTab` | Queries matches for the active tab when the user opens the popup to display filtering activity. |
| `webNavigation` | Identifies each tab document, associates metrics with it, and ends diagnostic pauses and Strict exceptions when the domain changes. |
| `storage` | Stores preferences such as interface language and protection level, paused domains, and temporary per-document activity during the session. |
| `declarativeNetRequest` | Applies the bundled ad, tracker, and phishing rules and handles link cleanup and user-enabled exceptions locally. |
| `scripting` | Registers the bundled scriptlets in the page's world, only for domains with rules, and withdraws them when the site is paused or protection is off. Runs no remote code. |
| `alarms` | Schedules toolbar icon changes based on the local date. |

The browser returns cookies for the active site, including sign-in cookies. CapiGuard discards values on receipt and uses only metadata to list and delete selected cookies. It does not ask for passwords, PINs, or API keys and uses no AI.

Keep **Authentication information** selected in Chrome. Google's definition includes authentication cookies even when processed on the device. Keep the web history, activity, and website content disclosures for URL use, metrics, and cosmetic filtering. These data are processed locally. See the [Google data FAQ](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq#4-what-are-examples-of-user-data) for the category definitions.

The build downloads and compiles lists. The browser applies the packaged rules. The ZIP carries the regional filter source for reproducibility. Review both stores’ Limited Use certifications against the [privacy policy](../../PROTECTION.en.md).

## Reviewer instructions

The same public-page tests work in both browsers and require no credentials.

1. Open a public site and the toolbar popup. Check the domain, protection status, reputation, and metrics. Pause the site and select **Resume and reload**. Reopen the popup to verify **Active**. Optionally test the temporary pause under **This site isn’t working**.
2. In a test profile, open [SetCookie](https://www.setcookie.net/), create a test cookie, and delete it through the popup.
3. In **Settings → Protection**, verify that the regional filter starts disabled. Enable it, check the AdGuard date under **Installed lists**, disable it again, and reload the site to check network requests.
4. Select Moderate, Medium, and Strict in Settings, then reload the test page before measuring each level. In Medium, open [a URL with a test tracking parameter](https://example.com/?utm_source=test) and check that the parameter is removed. In Strict, check the control for allowing an external resource in the current tab.
5. Under **Interface language**, select Spanish, English, and Brazilian Portuguese. Reopen the popup after each change and return to **Browser language**.
6. See the [test matrix](../../TEST_PAGES.en.md) for reproducible blocking, partitioned cookies, and simulated phishing on loopback.

Use **Reload page** in the popup. The activity window stays open, shows zero for the page counters, and updates as the new document receives requests and elements. Check that existing cookies remain available afterwards.
