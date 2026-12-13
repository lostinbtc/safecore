# Verification

## Current source

Pull requests and pushes to `main` or `ci/**` run the wallet and Android
workflows. The wallet workflow also runs **ElectrumX runtime and offline tests**
as a separate job. Branch checks do not publish an APK.

- Run `bash scripts/test-electrumx.sh` from the repository root with Docker.
  It builds the pinned runtime, checks each installed version against
  `services/electrumx/requirements-runtime.txt`, then runs
  `services/electrumx-tests` against the installed package. The test container
  has no network, uses temporary writable storage and mounts no node data.
- Run `npm test` and `npm run test:browser` after installing the locked
  dependencies and Playwright Chromium. The Overview fixtures cover missing
  and dated prices, stable row positions, quiet polls, partial discovery,
  reduced motion, check size, stalled checks, disconnects and recovery after a
  fresh scan. The asset screen tests cover all 18 assets and verify that the
  status fits between the name and balance as the connection changes.
- The phone layout tests exercise Overview, Receive and Send with six listed
  coins at widths down to 320 pixels. They also check balance masking and
  explicit selection. Send tests insert and remove earlier funded rows while
  another button has focus. Receive tests advance the clock past the freshness
  window, verify no extra scans and check that a quiet poll preserves the QR.
- Activity tests cover cross-chain block dates, incoming payments, change,
  fees, self transfers, mixed inputs, malformed transaction data, privacy and
  delayed responses after a wallet change. The phone fixture expands receipts,
  checks both themes and ensures quiet polls reuse details. Recent retains
  submission warnings when loading more rows. By coin tests check pagination,
  history changes, explorer destinations and focused page inputs.
- Asset selection tests cover cold start, Android resume, wallet switching,
  manual Rescan, automatic checks and an empty list. They remove a coin while
  discovery is in progress, reject late results, verify socket closure and
  confirm that adding a coin starts discovery only for that asset.
- The [Android QA runner](../whippet/README.md#testing-and-troubleshooting)
  exercises an interrupted startup in a disposable emulator. It checks that
  the same native store revision and wallet count survive the next resume.
  The browser bridge fixture also checks persistent failures and retry after
  a failed write. The Android 35 splash test observes the first resume
  before the main thread can process dismissal. It checks the full logo and
  accessibility state and measures the actual removal against the 2.3-second
  minimum, including when WebView startup delays the test thread.

### Android dependency downloads

The Android workflow caches the Gradle distribution and downloaded modules
under a key derived from the Gradle build files, wrapper configuration,
runner platform and JDK version. Signing keys, application data and built
APKs are excluded. The QA build limits Gradle to two workers. When Maven
Central replies to a dependency request with HTTP 429, it retries after 30
and 90 seconds. Any other build failure stops the job. Run
`python3 -m unittest scripts.tests.test_android_build` to exercise those paths
without contacting a repository. From `whippet/android`, run
`bash ../../scripts/build-android-qa.sh` with Java 17 to reproduce the build.

### Public wallet connections

On 12 December 2026, the existing 23 services responded to individual
read-only checks. Five additional secure WebSocket services passed the wallet
identity checks, header, fee and empty script-hash queries. The following
fallbacks were appended after the existing services. Each new service returned
the same block header as an existing service at the height shown.

| Chain | Added fallback | Header height | Publication |
| --- | --- | ---: | --- |
| BCH | `bch.soul-dev.com:50004` | 981400 | [Komodo BCH](https://github.com/KomodoPlatform/coins/blob/519e6a345c1e99542b705dd2489364ef3d4f767f/electrums/BCH) |
| BCH | `electroncash.dk:50004` | 981400 | [Operator](https://electroncash.dk/) |
| BTC | `bitcoinserver.nl:50004` | 979820 | [Operator](https://bitcoinserver.nl/) |
| DINGO | `elecx1.dingocoin.com:3341` | 2874570 | [Komodo DINGO](https://github.com/KomodoPlatform/coins/blob/519e6a345c1e99542b705dd2489364ef3d4f767f/electrums/DINGO) |
| PEP | `electrum.pepe.tips:50004` | 1331790 | [Komodo PEP](https://github.com/KomodoPlatform/coins/blob/519e6a345c1e99542b705dd2489364ef3d4f767f/electrums/PEP) |

[Bonkcoin](https://github.com/KomodoPlatform/coins/blob/519e6a345c1e99542b705dd2489364ef3d4f767f/electrums/BONC)
and both [Flopcoin](https://github.com/KomodoPlatform/coins/blob/519e6a345c1e99542b705dd2489364ef3d4f767f/electrums/FLOP)
WSS handshakes failed. The published [Junkcoin](https://github.com/KomodoPlatform/coins/blob/519e6a345c1e99542b705dd2489364ef3d4f767f/electrums/JKC)
WSS service timed out. [Electrum-CAT](https://github.com/CatcoinCore/electrum-cat/blob/703c3fffb84ed2232e675f1db74c4c04b92b6e9c/electrum_cat/chains/servers.json)
lists raw TLS connections. No verified Luckycoin revival-chain WSS publication
was found. All five remain available through Legacy assets with a tested custom
connection.

Run `node whippet/tests/public_endpoints.cjs --all-servers` from the repository
root with Playwright Chromium installed. This optional live check isolates each
configured transport so a fallback cannot mask a broken service. It uses an
all-zero script hash and never broadcasts. Each operator sees the test machine's
IP address. The checks establish point-in-time compatibility. Multiple services
can share an operator, and matching headers do not prove chainwork, reliable
balances or continued availability. Automated CI uses offline network fixtures.

The sections below describe earlier releases.

## 0.1.0-test.15: opt-in legacy Komodo Pepecoin recovery

Fourteen core suites and twenty isolated browser suites pass. The legacy
derivation is checked independently with
Node/OpenSSL SHA256 and secp256k1 against disposable public fixtures, including
case, internal spacing, Unicode, outer trimming and 12/24-word inputs. Current
wallet backup verification covers plaintext and encrypted vaults, extra BIP39
passphrases, wrong credentials and refusal to reuse the old seed. Standard
SafeCore mnemonic validation remains separate from legacy Komodo word entry.

Recovery browser fixtures cover default-off and per-wallet opt-in, PEP-only
controls and route guards, backup verification, cancellation, backgrounding,
verification/review expiry, disabled recovery at submission, pinned/next-empty
destinations, fees, first confirmation and absence of the old phrase in storage.
No live recovery phrase or mainnet broadcast is used by these tests.
The nine Komodo UI scenarios include a reload that preserves the second selected
wallet, proving that enabling recovery does not opt other wallets in.

The Android QA and test.15 liveTest builds and lint pass (zero errors, six existing warnings).
The exact bundled-asset audit includes `komodo.js` and excludes wallet databases,
backups and signing keys. The version code is 15, app debugging is disabled, and
the signing certificate matches test.14. The artifact's hash and immutable
transport commit are recorded in `release/manifest.json`. Changed/new source
secret scans pass. These checks are not an independent security audit or a
real-funds Komodo recovery.

The Activity regression checks full fetched history before truncating display,
including reload, old confirmed attempts, retained uncertain attempts and scoped
wallet state. Eight release-tool tests pass, including the private-repository
artifact fetch: authentication is scoped to GitHub HTTPS in a subprocess
environment, never stored in Git config or command arguments. Both workflows
use a pinned checkout action without persisted credentials. Live GitHub checks
and release publication must still complete after the source PR is opened and
merged; local fixtures do not prove a particular account's Actions permissions.

## 0.1.0-test.14 confirmed-send balance refresh

Thirteen core suites, nineteen isolated browser suites, recovery compatibility
and seven release-tool tests pass. Android build/lint pass with zero errors and
six existing warnings. Exact bundled assets, signature, version and disabled
debugging are verified; staged-source secret and publication checks pass.

Focused-refresh fixtures cover both coins, input/change address selection,
deduplication, retention of unrelated balances, forced fresh rereads and rejection
of restored disk caches, invalid indices and inconsistent responses. Browser
fixtures cover pending and offline checks, persisted tracking across reload,
background cancellation, stale in-flight scan suppression and no rebroadcast.
The ordinary-send fixture verifies that public refresh indices are recorded.
Wallet vault format, derivation and signing identity remain unchanged;
no private wallet data is part of these tests or the APK.

## 0.1.0-test.13 discovery and sweeping

The test.13 build includes discovery, rescan and private-key sweeping changes.
Twelve core suites and eighteen isolated
browser suites pass, plus seven release-tool tests. Additional sweep UI cases
cover expiry and app backgrounding. Automated tests do not broadcast mainnet
transactions. Separately, a user-operated six-input PEP sweep was observed to
receive its first confirmation with the source balance reduced to zero and the
reviewed fee preserved. No private key was accessed by the diagnostic tools.

Discovery fixtures cover a late deposit to address #5, lookahead growth in tens,
the 200-address boundary, old-cache migration, full Rescan, notification-driven
updates outside the current window, reconnect, periodic probing and failed scans.
Initial-discovery UI fixtures check full 200-address scans for both coins on
load/unlock, cached startup, non-overview routes, failed-scan retries, wallet
switching and re-unlock. Routine polling does not repeat the full scan; Rescan does.
Fetched history must match its announced status before it can become reusable.
Private-key fixtures cover both coins, compressed/uncompressed WIF, and independent
Bitcore verification of every generated sweep signature, including 121-input
compressed/uncompressed sweeps and the 253-input CompactSize boundary. Fees
are proportional to bytes with a single 25% cushion, not whole-kilobyte rounded.
Fixtures check fractional-base-unit rounding, 999/1000/1001-byte continuity,
both network tickers, higher live rates, full-source conservation, one-output/no-change behavior,
size-limit refusal and unchanged ordinary-send limits are checked. Network
fixtures cover 121 outputs, long source history, deduplicated/bounded raw fetches,
and rejection of pending/immature outputs and malformed previous transactions. UI tests cover
QR decoding from generated frames, first-address/next-empty destinations,
password confirmation, cancellation, source changes, uncertain broadcasts, full
address pools, large sweeps, fee rises inside/beyond the cushion, and absence of
WIF data in storage. Receive picker state survives
background refreshes.
Sweep receipt fixtures cover pending-to-one-confirmation transitions on both
coins, offline/indexing retries without rebroadcast, staged submission progress,
duplicate-click prevention and navigation during an in-flight confirmation check.
Overview Rescan placement is checked at narrow mobile and desktop widths.

Android build/lint pass with zero errors and six existing warnings. Debugging is
off and the exact bundled-asset audit passes. This is not a physical-camera test
or an independent security audit. Test sweeps use public disposable keys only;
the single-standard-transaction sweep boundary and 200-address discovery cap are explicit.

## 0.1.0-test.12 polling optimization

Includes Chromatic's reviewed PR #1, merged into main at `8356cfe`. Network
fixtures verify that unchanged live address-status fingerprints reuse rows,
changed statuses trigger fresh balance/history/UTXO requests, decoded disk caches
cannot authorize reuse, and inconsistent totals remain rejected. Four-second
polling and changed-balance stabilization remain unchanged.

The core wallet and isolated browser suites pass, including send review, input
rechecks, recovery focus, cache isolation and reporting timing. Android liveTest
build and lint pass (zero errors, six existing warnings). The exact asset audit,
APK signature and non-debuggable manifest are verified with the existing signing
certificate. Tests use fixtures and do not broadcast mainnet transactions; no
wallet database, recovery material or signing private key is packaged.

## 0.1.0-test.11 recovery-focus fix

The CI recovery failure was reproduced as a real event-ordering bug: ArrowDown
focused a suggestion, then a queued textarea `select` event refreshed the list
and removed that focused button. A deterministic test forces this ordering and
fails on test.10. The handler now processes selection updates only while the
textarea is focused; validation, genuine input updates and blur cleanup remain
unchanged. The regression passes, along with 20 real ArrowDown/Enter selections
and checks for cleanup after focus leaves the field or the app backgrounds.

## 0.1.0-test.10 timing update

Foreground polling and changed-balance stabilization both use 4 seconds. Tests
check no periodic query at 3,999 ms, a query at 4,000 ms, and no publication of a
changed total until another fresh matching query 4 seconds later. Initial restore
balances remain immediate. The candidate-reset, stale-result, cache-isolation and
in-flight scan guards are unchanged; wallet storage and derivation are unchanged.

Core wallet tests and the reporting, send-picker and activity browser regressions
pass. Android liveTest build/lint and the exact bundled-source audit pass with
debugging/screenshots disabled and the existing signing certificate retained.

## Initial publication

Checks performed against the standalone source tree for 0.1.0-test.9:

- Nine core wallet suites, including independent Bitcore derivation, recovery,
  signing, transaction limits, network consistency, cache isolation, first-address
  pinning, QR parsing and the 25-second balance reporting gate.
- Sixteen isolated browser suites covering desktop/mobile layouts, creation,
  recovery, backup, deletion, asset selection, scanner lifecycle, Max, activity,
  reporting, cached/offline state and local reset. Mocked sends did not broadcast
  on either mainnet.
- Real browser-generated signatures accepted and mined by both Core binaries on
  disconnected temporary regtest chains, with zero network peers.
- Android liveTest build and lint: zero errors, six warnings; signed APK verified;
  manifest non-debuggable; exact allowlisted source/assets matched; no saved wallet
  or private signing material packaged. Existing dependency/deprecation warnings
  remain maintenance work, not evidence of a security audit.
- ElectrumX container build plus ten Whippet/history-compaction regression tests.
- Blockbook's complete native/RocksDB container build, including its PEP adapter.
- Compose syntax validation using placeholder configuration, not production values.
- Seven offline release-publisher tests: tag/hash/debug guards, draft publication,
  no overwriting published assets and no token forwarding to an untrusted host.
- Staged-source path/content guard and Gitleaks scan, with reviewed narrowly scoped
  public-fixture exceptions.

The generic multi-service deployment has not been brought up against newly synced
mainnet nodes as part of publication. Operators must perform the documented
readiness, TLS and firewall checks. A unit test, successful build or clean secret
scan does not establish production security or consensus compatibility.

GitHub's fresh browser environment exposed test assertions that read the previous
screen immediately after hash navigation. The affected wallet-list, receive,
deletion and icon tests now wait for rendered state, not an arbitrary delay.
The wallet's runtime behavior and released APK are unchanged by those test fixes.

The initial Blockbook Dockerfile used obsolete Debian Bullseye package URLs that
failed during this check. The standalone build uses Bookworm, removes unnecessary
container-host packages, bounds RocksDB compile parallelism and stops on dependency
download errors. It retains the imported Go 1.21 / RocksDB 7.7.2 compatibility
baseline; dependency/toolchain upgrades and vulnerability review remain necessary
before treating the explorer deployment as production-hardened.
