# CapiGuard 1.6.0 privacy and permissions

[Español](PROTECTION.md) · **English** · [Português (Brasil)](PROTECTION.pt-BR.md)

For earlier versions, see the policies for [1.4.1](https://github.com/fydearmas/CapiGuard/blob/7a4a59ebee4dc03ed5fbdc0977cdbfa741452528/PROTECTION.en.md), [1.3.2](https://github.com/fydearmas/CapiGuard/blob/a4dc5d40a232ff7d6bb3c5fc98bd7066da43099c/PROTECTION.md), [1.3.1](https://github.com/fydearmas/CapiGuard/blob/0fc7cd2c4fec3c91473e8ad298c451c49f02b699/PROTECTION.md), and [1.3.0](https://github.com/fydearmas/CapiGuard/blob/aa3e82405c314c5ed69fe0b2b1c9e04f053cda91/PROTECTION.md).

CapiGuard can read the activity needed to apply filters and manage site cookies. The popup displays cookie metadata and the block count for the current page. If the browser limits queries, the extension keeps the last count per list for that document. Temporary document activity is discarded when you navigate to another document, close the tab, or end the browser session.

**Site reporting.** The draft is prepared locally. It contains the version, issue type, protection level and state, aggregate counts, and list dates. The domain is optional. The report excludes paths, queries, history, cookies, and the extension ID. Opening GitHub does not transfer the draft. The user chooses whether to paste and publish it in the public repository.

## Cookies and authentication data

CapiGuard works without an account and does not ask for passwords, PINs, or API keys. The current version has no AI services. When you open the popup or manage cookies, the browser returns the cookies applicable to the active site. These can include sign-in cookies, and the browser API includes their values. CapiGuard discards cookie values when reading cookies. It does not store, display, or transmit them. The popup displays metadata such as the name, domain, and path, and can delete cookies at your request. Deleting a session cookie can sign you out.

## Browser permissions

- **Access to HTTP and HTTPS pages.** Applies visual filters, redirects reported destinations to a local warning, and enables cookie management for visited sites.
- **Cookies.** Reads the site's cookies and deletes them at your request.
- **Active tab.** Queries rule matches when you interact with the toolbar icon.
- **Navigation and storage.** Distinguish documents within a tab, save preferences, and keep temporary activity for each document.
- **Declarative rules.** The browser processes blocks and exceptions using bundled network lists, including the regional filter if enabled.
- **Page scripts.** Registers the bundled scriptlets only on sites that have rules. They neutralize ad and anti-adblock scripts on the device and send no data.
- **Alarms.** Schedules toolbar icon updates when the local date changes.

## Local processing

Frank Yasel de Armas Mora distributes CapiGuard. The extension processes the active page URL, content signals, and filtering activity on the device to apply filters, check phishing destinations, and display metrics. Lists update when you install a new store version. CapiGuard does not send browsing data, page content, or cookies to external services.

The interface language, protection level, and paused domains are stored on the device. In Strict mode, external resource domains you allow are stored as session rules for that tab. They are removed when you change domains, close the tab, or exit the browser. Medium and Strict apply local rules to remove tracking parameters on certain navigations. The developer link in Settings opens the developer’s website when you click it.

Use of information received through browser APIs adheres to the applicable Chrome Web Store Limited Use requirements. [Limited Use policy](https://developer.chrome.com/docs/webstore/program-policies/limited-use)

For privacy questions, contact the developer through his [website](https://frankdearmas.dev/).

The local report previews the version, protection level and status, counts by list, manually hidden elements, detected signals, and filter dates. The domain is included only when you check the box. The report contains no cookies, browsing history, or full URLs. GitHub opens a blank form. **Copy clean link** writes the cleaned link to your clipboard only when you ask it to.

The picker works in the main document. Temporary hiding ends on reload. If you confirm a saved selection, CapiGuard keeps the exact domain and a tag-and-ID or tag-and-class selector on your device. Remove each saved selection from Activity.

The visual-filter exception stores the exact host in local extension storage. It does not send that host or change network and phishing rules.

Script rules store the origin and path locally. They block only script requests to the specified origin and path from the site or its subdomains. They apply regardless of the query string. Pausing protection suspends these rules.
