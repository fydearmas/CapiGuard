# Build CapiGuard

[Español](BUILD_README.md) · **English** · [Português (Brasil)](BUILD_README.pt-BR.md)

From the repository root, with Node.js 26.15.1 LTS, the same version used by CI, and Python 3.10 or later:

~~~sh
npm run build
~~~

The command bundles the code and compiled lists. It creates a ZIP and SHA-256 checksum file in **dist/**. Build output is reproducible without modifying the source.

The archive is named `capiguard-v<version>.zip` and the checksum file is named `capiguard-v<version>-SHA256SUMS.txt`. See the [revisions bundled with 1.6.0](DOCUMENTATION.en.md#rules-and-updates).

To install a development build, extract the ZIP and load the unpacked directory. Distribute the complete ZIP to the stores and keep the checksum with it. The package includes licenses and attribution. It also contains the regional filter source and the scripts needed to reproduce that adaptation.

## Verification

~~~sh
npm test
~~~

This runs unit tests and checks that the regional filter can be rebuilt from the included source. On Linux, `bash scripts/verify-extension.sh` also builds the ZIP and tests it in temporary Chrome and Edge profiles. The suite covers pausing and reloading, the last available block count, analytics paths, cookies, simulated phishing, the three protection levels, link cleanup, Strict exceptions, and all three interface languages. It also checks switching languages from Settings. They also check per-domain scriptlet registration, each engine function and redirects to neutral resources.

The suite also checks the Christmas icon, galloping in both views, the one-time popup entrance, pausing in Settings, and reduced motion. See the [manual cases](TEST_PAGES.en.md#christmas-banner-and-seasonal-icons).

See the [test matrix](TEST_PAGES.en.md), [third-party notices](rules/THIRD_PARTY_NOTICES.en.md), [technical documentation](DOCUMENTATION.en.md), and [store submission guide](packaging/store/LISTING.en.md).

The browser suite also verifies per-site levels, mixed-query cleaning, payment and sign-in paths, and reports with the domain omitted by default.

The browser suite uses a [local WebM video](tests/fixtures/seek.webm) in Chrome and Edge. It checks playback and seeking at all three levels, saved elements and individual restore, reload in a persistent window with real counts, and the local report in all three languages.
