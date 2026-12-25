# CapiGuard test pages

[Español](TEST_PAGES.md) · **English** · [Português (Brasil)](TEST_PAGES.pt-BR.md)

Use separate Chrome and Edge profiles with CapiGuard as the only blocker. Keep the browser’s own settings consistent. Record the extension version, browser, operating system, and outcome. Local tests have fixed expected results. On public sites, compare the same page with protection active and paused.

## Public pages

| Case | Page | Steps and expected result |
| --- | --- | --- |
| P01 · Ads and tracking | [d3ward Ad Block Test](https://d3ward.com/adblock) | Compare ad and tracker requests in DevTools **Network**. Repeat with protection paused and the cache disabled. Covered requests should be blocked when protection is active. Record individual requests. The site's percentage includes simulated checks. |
| P02 · Compatibility on an ad-supported page | [The Guardian](https://www.theguardian.com/international) | Open an available article and check navigation, images, and scrolling. Keep the same consent choice for both passes. The article should remain usable. If ads load in the test profile, compare the requests while paused. |
| P03 · YouTube | [Big Buck Bunny on YouTube](https://www.youtube.com/watch?v=aqz-KE-bpKQ) | Play, pause, seek, and check fullscreen. If supported overlays appear, verify they are hidden. If the player displays an enabled **Skip ad** button, check that it skips. Mark the scenario **Not observed** if the button does not appear. |
| P04 · Legitimate browsing | [Wikipedia](https://es.wikipedia.org/wiki/Cookie_(inform%C3%A1tica)) | Open the popup using the keyboard, follow two links, and check that the article remains visible and the metrics match the current document. Expect no reported-site warning. |
| P05 · HTTPS cookies | [HTTPBin test cookies](https://httpbin.org/cookies) | In a test profile, set `capiguard_qa=1` with `Path=/` in DevTools **Application → Cookies**. Find and delete it in CapiGuard. Reload `/cookies` and confirm removal. Repeat with a test partitioned cookie over HTTPS, checking **Partition Key** before deletion. |

## Local pages and regression checks

The script uses the unpacked ZIP, a loopback server, and a temporary profile. It builds the test pages at runtime and resolves their hostnames to loopback. The phishing test uses a match from the bundled list and confirms that CapiGuard warns before the server receives a request for the destination.

| Case | Page or flow | Expected result |
| --- | --- | --- |
| L01 · Network and cosmetic filtering | Local `capiguard-smoke.test` home page | Two simulated ad and tracker requests are blocked. The test ad is hidden, the content remains visible, and the popup shows tracker detections. |
| L02 · Site pause | Same home page | Pausing reveals the ad without reloading and allows a new test request. Resuming hides it again. |
| L03 · Reputation | Local HTTP home page and loopback destination from the list | HTTP appears as an informational signal. Browsing to the listed domain opens the local phishing warning. The test destination receives zero requests. |
| L04 · Cookies | Local home page and `localhost/cookies` | Delete a session cookie. On the second page, distinguish same-name `HttpOnly` cookies by path and identify the partitioned cookie. Deleting one path preserves the other. Bulk deletion clears the HTTP partition and preserves the same-name HTTPS cookie. |
| L05 · Global settings | CapiGuard Settings | Turning off protection shows **Paused everywhere** and disables the active rulesets. Re-enabling restores the base rulesets and the regional preference. |
| L06 · Block count | Local home page and two control pages | Both matches remain when the document record is rebuilt. A failed Chromium query shows **Last count**. A new page with no matches shows **0**, and a query without temporary access shows **No data**. |
| L07 · Lists and pauses | CapiGuard Settings | Dates match the ZIP metadata. Resuming one domain preserves the other pause. |
| L08 · Temporary diagnostics | Two tabs on the same local home page | Pause and reload only affects the selected tab. Resume and reload brings back blocking. Visiting a different domain ends the pause. Phishing warnings stay active. |
| L09 · Domain-specific cosmetic filter | Local page simulating an EasyList domain | The element with the ad class is hidden. The page content and equivalent elements on other sites remain visible. |
| L10 · Regional filter | Local page with an AdGuard test domain and resource | The list starts disabled. Enabling it applies the selector and blocks the test request after a reload. The popup attributes the block to AdGuard. The global toggle preserves the preference. Disabling the regional list restores the element. |
| L11 · Resume and reload | Local home page with another tab frozen | The popup confirms site pause and resume. **Resume and reload** reloads the active tab with filtering on. |
| L12 · EasyPrivacy paths | Local page with analytics and control paths | Matching Shopify, Vercel, and Cloudflare requests are blocked. Similar paths and queries that contain those strings still work. |
| M01 · Isolation | Wikipedia and HTTPBin in separate tabs | Pause only one site and confirm filtering is active on the other. Set a test cookie on both. Deleting one leaves the other. Switch tabs and confirm the metrics stay separate. |
| M02 · Upgrade | Pause a site and enable the regional filter in 1.3.2. Upgrade to 1.4.0 in the same profile. | The ID, pause, regional filter, and cookie classification preferences carry over. **Moderate** is the initial level. For an unpacked build, replace the files in the same folder and select **Reload**. |

### Run local tests

From the project root, use Node.js, Python, and browsers that support Chromium’s extension-test protocol.

~~~sh
npm test
npm run build
version=$(node -p "require('./manifest.json').version")
python3 -m zipfile -e "dist/capiguard-v$version.zip" "dist/qa-$version"
node tests/browser-smoke.mjs "$(command -v google-chrome)" "dist/qa-$version"
node tests/browser-smoke.mjs "$(command -v microsoft-edge)" "dist/qa-$version"
~~~

The ZIP test also checks that the CapiGuard name and icon load in Settings. The [cookie test](tests/site-cookies.test.mjs) verifies that values are discarded and deletion preserves the domain, path, store, and partition.

Case L04 reproduced a bug in 1.3.0. The 1.3.1 fix was verified on Chrome 158 and Edge 157. The script checks that deletion in the `http://localhost` partition preserves the same-name cookie in the HTTPS partition.

Record the case, browser and version, outcome, and evidence. For a failure, include the steps and the protection state. For variable advertising, record the URL and the specific request or element.

## Protection levels and languages in 1.4.0

| Case | Expected result |
| --- | --- |
| Moderate | Allows the control CDN and blocks the known ad and tracker. |
| Medium | Keeps Moderate’s blocks and blocks the additional telemetry destination. Strips recognized parameters from a tracking-only query. Keeps mixed queries, signatures, and the test login and checkout paths. |
| Strict | Keeps earlier blocks. Blocks the control CDN and allows same-site resources. A temporary exception restores the exact CDN in the selected tab. Subdomains, other tabs, and known trackers remain blocked. |
| Languages | Settings, the popup, and phishing warnings follow Spanish, English, or Brazilian Portuguese from either the browser or Settings. The manual choice persists when reopened. **Browser language** restores automatic selection. |
| Developer credit | Settings displays Frank Yasel de Armas Mora and links to the [developer’s website](https://frankdearmas.dev/). |

Run all 135 [d3ward](https://d3ward.com/adblock) cases for each level. The page total includes hosts, simulated scripts, and cosmetic elements. Compare it with actual browser request blocks because the page can count network errors as blocks.

The following results use the November 22, 2026 lists on Linux, with temporary profiles and the regional filter off.

| Level | d3ward on Chrome 158 | d3ward on Edge 158 | Hosts blocked in both browsers |
| --- | ---: | ---: | ---: |
| Moderate | 87/135 | 87/135 | 84/131 |
| Medium | 88/135 | 89/135 | 86/131 |
| Strict | 132/135 | 132/135 | 131/131 |

In Strict, the remaining cases are two scripts hosted by the test page and one cosmetic check.

## 1.4.4 comparison

Use a fresh profile for each extension with identical browser settings. Compare CapiGuard 1.4.3 and 1.4.4, uBlock Origin Lite, and AdGuard MV3 with their defaults first. Repeat with CapiGuard Medium and Strict and record the level for each result.

Use [AdBlock Tester](https://adblock-tester.com/) for ads and analytics, [ABP Test Pages](https://abptestpages.org/) for controlled network and element hiding cases, and [EFF Cover Your Tracks](https://coveryourtracks.eff.org/) for tracking and fingerprinting. Check playback and navigation on YouTube, Marca, CNN Brasil, and The Guardian.

Run `bash scripts/verify-extension.sh` to verify that Moderate allows the new telemetry endpoint while Medium blocks it, a site override preserves base blocking, and sign-in, payment, and signed URLs remain intact. The diagnostic report omits the domain until you select it.

Record the extension version, browser, enabled filters, blocked request, visible element, and whether the site function still works. Third-party results vary by region, consent, and site changes.

In the December 5, 2026 local comparison (Chrome and Edge 158), CapiGuard 1.4.3 in Medium allowed the new telemetry endpoint and kept `utm_source` in the mixed URL. Version 1.4.4 in Medium blocked the request and preserved `variant=7`. CapiGuard 1.4.4 in Moderate and uBlock Origin Lite 2026.1204.2038 at its defaults blocked the ad fixture and allowed the legitimate CDN resource. These controlled cases measure specific differences and provide a baseline for the public-site matrix.

The [EasyList Cookie List](https://easylist.to/) evaluation yielded 17,620 site-scoped cosmetic entries with the current compiler. Inclusion is deferred because hiding a banner can leave the consent manager without a recorded choice.

The browser test checks Escape cancellation, selection without following the underlying link, and restoration without a reload.

## Version 1.4.5 regression checks

1. Under **Activity**, pick an element with a unique ID or class and save it. Check that it stays visible during preview, confirm, reload, and verify that it is hidden. It should stay visible on another domain or subdomain. Pause and resume to suspend and reapply the rule. Restore the individual selection.

2. Use **Reload page** in the popup. The activity window stays open, shows zero for the page counters, and updates as the new document receives requests and elements. Check that existing cookies remain available afterwards.

3. Play and seek to 3 seconds in the local video fixture at Moderate, Medium, and Strict. Playback should continue. Open the report in all three languages and check counts, signals, and the optional domain.

## CapiGuard 1.4.6

1. Under **This site isn’t working**, turn off visual filtering. Check that the test element reappears, tracking requests remain blocked after reload, and the same menu can restore visual filtering.
2. Reload twice with Activity open. Each reload starts at zero and displays the new document's counts. When the automatic quota is reached, check that the last count stays visible and is labelled accordingly.
3. Insert a batch of 100 elements into a dynamic page. Check that visual matches increase and the page's regular button still works.

## CapiGuard 1.5.0

1. In Moderate, open the home page and an article on [Marca](https://www.marca.com/), [El País](https://elpais.com/) and [g1](https://g1.globo.com/). Under **Network**, check that first-party measurement paths are blocked and that images, menus, video and comments keep working.
2. Open the diagnostic and check that the first line shows the version and the installation ID.
3. With a generic path rule blocking a resource, open **This site isn’t working → Pause on this site** and check that the resource loads again.
4. Turn on the regional filter and open [20minutos](https://www.20minutos.es/), [El Mundo](https://www.elmundo.es/) and [Telecinco](https://www.telecinco.es/). Check that the page, video and menus work, and that **This site isn’t working → Pause on this site** withdraws the scriptlets after reloading.

### Christmas banner and seasonal icons

Use a clean, disposable profile in Chrome and Edge. Test all three languages from December 1 through 30 in local time. To repeat outside the season, run the browser suite, which simulates December and July inside the test process.

1. In **Settings**, select **Seasonal warrior helmet**. Check that the Christmas toolbar icon appears and the reindeer gallop in the banner. Switch to **Seasonal hacker hood** and verify that the icon changes.
2. Open the popup from the toolbar. The sleigh should make its entrance even if you opened Settings first. Close and reopen the popup, then use **Reload page** to open the floating window. The entrance plays once per session. The reindeer should keep galloping in both views and the banner should have no pause button.
3. In Settings, test **Pause animation** and **Resume animation**. Close Settings while paused and reopen it. The reindeer should start galloping again. Turn on reduced motion and verify that the banner stays still in both views.
4. Choose **Standard icon year-round** and check that the default toolbar icon returns and the banner is hidden. The Christmas banner should also stay hidden with either seasonal style outside December.

## Comparison by protection level and additional tests

In d3ward, open the same site in a clean profile per browser. Record Moderate, Medium and Strict with visual filtering on, then repeat with only visual filtering off. Keep the regional setting fixed and log network, script and selector results separately. Confirm specific requests in **Network**. Check sign-in, video and checkout before broadening a rule.

| Test | What to check |
| --- | --- |
| [Marca](https://www.marca.com/) | Open the home page and a story. Check images, menus and reload with visual filtering off. |
| [TurtleCute AdBlock Test](https://adblock.turtlecute.org/) | Compare network, script and hiding results with d3ward. |
| [EFF Cover Your Tracks](https://coveryourtracks.eff.org/) | Check ad and beacon blocking. Record browser fingerprinting separately. |
| [uBlock Origin CSS tests](https://gorhill.github.io/uBlock/tests/) | Use supported CSS selector cases as a reference for the local visual fixture. |
| [BrowserLeaks WebRTC](https://browserleaks.com/webrtc) | Use as a browser control. CapiGuard does not alter IP or WebRTC. |

## Sources for broader coverage

Use these sources to find candidates and compare coverage. Before importing a rule, review its license, request type and scope. DNS lists may block an entire domain and cannot express the same exceptions as web filters.

- [AdGuard Tracking Protection](https://filters.adtidy.org/extension/chromium/filters/3.txt)
- [AdGuard DNS Filter](https://github.com/AdguardTeam/AdGuardSDNSFilter)
- [AdGuard Host Lists Registry](https://github.com/AdguardTeam/HostlistsRegistry)
- [HaGeZi Multi Normal / Pro](https://github.com/hagezi/dns-blocklists)
- [OISD Small / Big](https://oisd.nl/)
- [StevenBlack Unified Hosts](https://github.com/StevenBlack/hosts)

## Custom site rules

Block a script path with a query on the test site. Check a similar filename, the file on a subdomain, and the same script requested from the control site still load. Select **Undo** and verify the original script loads after reload.

## Comparison benchmark

On one machine, use the same Chrome and Edge binaries and one blocker per profile. Compare the unprotected browser with CapiGuard, uBlock Origin Lite, and AdGuard MV3. Use official builds with initial settings and record extension and browser versions.

After one warm-up, the fixture takes fifteen samples. It produces JSON for an ad and a tracker blocked, a hidden banner, a legitimate resource loaded, a working button, and the median and 95th percentile of DOM readiness time. The cache is off and fixture traffic goes to the local server.

Repeat in both browsers. Complement the controlled run with the public sites above and check navigation, menus, and video playback. Present fixture results alongside any breakage observed on public sites.

To verify site reports, go to **This site isn’t working → Report this site**. Select a reason, check that the domain is included only when you choose it, and confirm that the GitHub link opens a form without transferring the report.

```bash
npm run build
qa_dir=$(mktemp -d)
unzip -q dist/capiguard-v1.6.0.zip -d "$qa_dir/capiguard"

dbus-run-session -- node tests/browser-smoke.mjs /usr/bin/google-chrome "$qa_dir/capiguard" es benchmark none
dbus-run-session -- node tests/browser-smoke.mjs /usr/bin/google-chrome "$qa_dir/capiguard" es benchmark
dbus-run-session -- node tests/browser-smoke.mjs /usr/bin/google-chrome "$qa_dir/capiguard" es benchmark /path/to/competitor
```
