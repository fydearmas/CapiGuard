# Ghost Cookie 1.4.0 privacy and permissions

[Español](PROTECTION.md) · **English** · [Português (Brasil)](PROTECTION.pt-BR.md)

For earlier versions, see the policies for [Ghost Cookie 1.3.2](https://github.com/fydearmas/GhostCookie/blob/a4dc5d40a232ff7d6bb3c5fc98bd7066da43099c/PROTECTION.md), [Ghost Cookie 1.3.1](https://github.com/fydearmas/GhostCookie/blob/0fc7cd2c4fec3c91473e8ad298c451c49f02b699/PROTECTION.md), and [Ghost Cookie 1.3.0](https://github.com/fydearmas/GhostCookie/blob/aa3e82405c314c5ed69fe0b2b1c9e04f053cda91/PROTECTION.md).

Ghost Cookie can read the activity needed to apply filters and manage site cookies. The popup displays cookie metadata and the block count for the current page. If the browser limits queries, the extension keeps the last count per list for that document. Temporary document activity is discarded when you navigate to another document, close the tab, or end the browser session.

## Browser permissions

- **Access to HTTP and HTTPS pages.** Applies visual filters, redirects reported destinations to a local warning, and enables cookie management for visited sites.
- **Cookies.** Reads the site's cookies and deletes them at your request.
- **Active tab.** Queries rule matches when you interact with the toolbar icon.
- **Navigation and storage.** Distinguish documents within a tab, save preferences, and keep temporary activity for each document.
- **Declarative rules.** The browser processes blocks and exceptions using bundled network lists, including the regional filter if enabled.

## Local processing

Franky Solutions distributes Ghost Cookie. The extension applies ad, tracker, and reputation filters on the device. Activity events for each tab are kept for the browser session, and the popup calculates explanations locally. Filters update when you install a new store version. The extension processes the active document URL and signals from its content to apply filters. It reads site cookies to list their metadata and deletes them at your request. Cookie values stay in the browser. The report link opens an empty GitHub form. The regional filter and metrics work without transferring browsing data to third-party services.

The interface language, protection level, and paused domains are stored on the device. In Strict mode, external resource domains you allow are stored as session rules for that tab. They are removed when you change domains, close the tab, or exit the browser. Medium and Strict apply local rules to remove tracking parameters on certain navigations. The developer link in Settings opens the Franky Solutions site when you click it.

Use of information received through browser APIs adheres to the applicable Chrome Web Store Limited Use requirements. [Limited Use policy](https://developer.chrome.com/docs/webstore/program-policies/limited-use)

For privacy questions, use the official [Franky Solutions contact](https://frankysolutions.com.br/).
