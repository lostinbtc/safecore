# APK prereleases

Before installing, read the [wallet risks and liability disclaimer](../RISK_NOTICE.md).
Funds may be permanently lost. New release descriptions include the full notice;
this does not retroactively modify existing published releases.

Download an APK only from this repository's Releases page. Compare its SHA-256
with the release checksum and inspect its signing-certificate fingerprint with
Android's `apksigner verify --print-certs`. Hashes detect changed bytes; they are
not an independent security audit or proof that source is safe.

## Test.25

- Overview, Send, Receive and Activity share a compact phone layout. Tap the
  wallet name to switch wallets or the eye to hide balances. Unit prices
  have their own space beside totals on narrow screens.
- **Activity** opens to **Recent**. Pending transactions come first. Confirmed
  payments are grouped by local date using reported block times. For one
  asset’s history, open **By coin**.
- Recent shows received amounts, payments sent outside the wallet, self
  transfers and net changes when transaction details are available. Tap a
  row for the ID, confirmations and any known network fee. Sent amounts
  exclude change and fees. USDT estimates use the displayed quote at
  viewing time. Older quotes carry a **Last known** label.
- Recent requests public transaction details and block times from each
  coin’s existing server. The server can see the transaction IDs and block
  heights requested. SafeCore reuses results in memory and clears them on
  lock or wallet switch. IDs and confirmation status remain accessible
  when amounts or dates are unavailable.
- Receive keeps the QR code steady during quiet updates. Routine balance
  checks skip redundant fee requests. Send still requires fresh checks
  before spending.

Android versionCode 25 / versionName `0.1.0-test.25`. Debugging is disabled.
This development prerelease uses the existing test signing identity. Back up
before updating in place. Keep the app installed and preserve its data.
Test.24 remains available. SafeCore has not been independently audited.

## Test.24

- **Add coins** now controls which assets SafeCore checks. Opening a wallet,
  resuming the app, automatic refreshes and **Rescan** follow that wallet's
  list. Removing an asset stops its checks and preserves its keys and saved
  data. Adding it back checks that asset alone. After a new restore, select
  the assets you expect to find.
- The total, sync status and Send picker follow the same list. Activity still
  shows unresolved local sends. Add a removed asset back to check its history
  and confirmations.
- A blue ring marks an active check. A green check shrinks after three seconds
  and stays visible while the balance is current. A small red **Not synced**
  warning marks failed or stale checks. Each asset screen also shows status.
  Rescan shows which asset is being checked and its position in the list.
- The status line stays under the wallet value. The price footnote appears only
  when a listed asset lacks a usable quote. Saved quotes retain their age.
- Android retries interrupted wallet storage startup when the app resumes.
  A persistent error offers **Try again**. Keep app data intact if this occurs.
- Adds five verified fallback servers for BTC, BCH, DINGO and PEP. Custom
  connections stay pinned. See [server checks](VERIFICATION.md#public-wallet-connections).
- Adds offline container dependency and ElectrumX tests to CI, caches Gradle
  downloads and retries rate-limited Maven requests.

Android versionCode 24 / versionName `0.1.0-test.24`. Debugging is disabled.
This development prerelease uses the existing test signing identity. Back up
before updating in place. Keep the app installed and preserve its data.
Recovery paths, address derivation, backups, fees and signing are unchanged.
Test.23 remains available. SafeCore has not been independently audited.

## Test.23

- Places **Recovery keys** directly above **Information** at the bottom of Settings,
  using the same compact controls. Existing authentication requirements remain.
- Clears displayed recovery keys immediately when leaving the screen, including
  Settings and wallet navigation. Returning requires authorization again.
- Fixes recovery UI test timing: wallet creation and restoration have bounded
  waits that tolerate slower devices. Adds a deliberately busy-renderer test
  and verifies that timeouts still fail rather than silently passing.
- Adds safe failure categories to CI diagnostics without logging wallet data.
- Blocks APK publication until both wallet/packaging and native Android security
  jobs pass on the exact tagged source commit after merging to `main`. PR-only,
  missing, skipped, failed, cancelled or pending checks do not authorize release.

Retains test.22's protected recovery-key lists for all 18 coins. Existing addresses,
backups, derivation, fees and transaction signing are unchanged. Local verification
includes the full disposable Android security suite and targeted browser tests;
GitHub checks must pass before publication. This is not an independent audit.

Android versionCode 23 / versionName `0.1.0-test.23`, debugging disabled, using
the existing development signing identity. Update in place; never uninstall or
clear wallet data to bypass an installation error. Test.22 remains available.

## Test.22

- Adds **Settings → Recovery keys** for the currently selected wallet, covering
  all 18 supported coins, including disabled legacy assets.
- Lists 200 address keys per coin, ten at a time. Copy an address, compressed
  public key, individual private key (WIF), or all 200 private keys for one coin.
- Requires an explicit privacy acknowledgment and the existing wallet-password
  and enabled device-authentication checks before showing keys.
- Hides keys after two minutes, navigation, locking or backgrounding. Derived
  private-key lists are not saved to storage or sent to a server.
- Marks Android recovery clipboard copies as sensitive and attempts to clear
  its own copy after one minute without clearing newer unrelated clipboard data.
  Other apps and clipboard history may retain copies; keep them private.
- Adds disposable-wallet tests for all 200 keys on all 18 coins, independent
  derivation checks, offline-tool compatibility, wallet isolation, copy controls,
  password/authentication gates, expiry and compact layouts.

Existing addresses, derivation paths, backups, fees and transaction logic remain
unchanged. This list covers SafeCore-derived keys, not separate legacy Komodo
sweep keys; retain your recovery phrase and JSON backup for full recovery.

Android versionCode 22 / versionName `0.1.0-test.22`, debugging disabled, with
the existing development signing identity. Test.21 remains available. Update in
place without uninstalling or clearing app data. This remains an unaudited
development prerelease; required CI checks and merge precede publication.

## Test.21

### New coins and recovery

- Expands support from six to eighteen coins. Adds Bellscoin, Bitcoin Cash,
  Bonkcoin, Catcoin, Dash, DigiByte, Dingocoin, Flopcoin, Junkcoin, Luckycoin,
  Ravencoin and TrumPOW.
- Adds offline recovery and compatible JSON/key exports for every supported coin.
- Adds **Settings → Legacy assets** for Bonkcoin, Catcoin, Flopcoin, Junkcoin and
  Luckycoin. These stay hidden until enabled and connected to a user-supplied,
  tested secure Electrum server; no default server is provided.
- Adds the Bellscoin HTTPS adapter, chain-specific connection checks, and
  verified default/fallback servers where available. Custom connections stay pinned.

### Fees and balance updates

- Extends the **$5 fee warning / $100 fee block** to every coin. Notices stay
  hidden below the thresholds; known fees above $100 cannot be overridden.
- Adds a separate, unchecked acknowledgment only when a fresh USD price is
  unavailable. It applies to one transaction and waives only the dollar check,
  never network-fee validation or coin-denominated caps.
- Adds read-only, size-based fees for the new assets, using each chain's fee,
  dust and maturity rules. PEP/DOGE/SHIC/WHT keep their existing fixed-fee controls.
- Reduces unnecessary screen rebuilds and cache writes while retaining live
  deposit notifications, four-second fallback polling and fresh-observation checks.
- Refreshes prices before expiry and preserves coin/USDT quotes independently
  through outages. After five minutes, historical display prices show a persistent
  **Last known** age in minutes, hours, days or months, including after restarts.
  Saved display prices never bypass the fresh-price requirement for fee checks.

### Interface and documentation

- Adds an asset screen when tapping a coin on Overview: a larger, raised logo
  and asset name above a centered number-only balance and estimated value, with
  direct Receive and Send controls. It respects Hide balances and wallet locking,
  and keeps balance and price updates active.
- Receive hides the other coins after selection to prevent accidental switching.
  A left-aligned Overview link exits the screen while the selected asset stays
  centered. The QR appears above Previous / Address number / Next; compact spacing
  avoids unnecessary scrolling without shrinking the QR or clipping long screens.
- Lists coins alphabetically throughout the wallet and recovery tool.
- Activity lists only coins with recorded transactions or submitted/uncertain
  sends, even when the balance is zero. Loading and refresh failures remain
  distinct from an empty history; new transactions appear automatically. Status
  text stays at the lower right above navigation, outside the transaction list.
- Removes redundant Overview footer and control spacing; scrolling remains
  available whenever content exceeds the screen height.
- Unifies Create/Restore submission buttons, Information, recovery utilities and
  sweep review controls with the borderless glow style. Validation is unchanged;
  final transaction approvals and destructive actions retain distinct styling.
- Adds coin logos, live pricing where verified, and supported activity explorer links.
- Updates the splash tagline to **Your Keys. Your Coins.**
- Updates the README, chain-specific validation notes, artwork/license notices,
  and automated tests for recovery, signing, fees, connection isolation and Android.
- Extends the wallet/packaging CI timeout to 45 minutes for the expanded suite.
- Adds all-18-asset screen regression tests and fixes the Send-picker test's
  paused-clock timing after reload without weakening its balance assertions.

### Compatibility and verification

Existing recovery paths, backups and wallet selections remain compatible. New
wallets still start with no assets selected; Komodo recovery remains PEP/SHIC only.
Android versionCode 21 / versionName `0.1.0-test.21`, debugging disabled, using
the existing development signing identity. The updated APK passed local build,
lint, signature and bundled-source checks, plus targeted browser regressions.
The release PR must pass the wallet/packaging and Android security checks before
merging and publication. Funded send/receive testing remains pending
for the newest assets. This is not an independent security audit.

Keep separate recovery backups. Test.20 remains available; update in place and
never uninstall or clear wallet data to bypass a signing error.

## Test.20

Adds Bitcoin and Dogecoin, bringing the wallet and offline recovery tool to six
coins: Pepecoin, Dogecoin, Litecoin, Shibacoin, Whippet and Bitcoin. Legacy Komodo
recovery supports PEP/SHIC only. New wallets start with no coins selected;
existing wallets keep their selections.

BTC/LTC fees are automatic and read-only, based on estimated transaction size
(inputs, outputs and overhead). The network rate is held for up to five minutes,
not the total fee; reviews expire after 90 seconds. A fresh USD quote is required:
fees above $5 require a warning and above $100 are blocked without an override.
PEP/DOGE/SHIC/WHT retain the default 0.01-coin fee within size limits, with an
optional 1-coin total fee for larger input sets. Every send requires review.

Adds verified server failover where available, authenticated public-address
caching, and optional password-encrypted local recovery copies. Recovery copies
must be restored manually and do not replace a separate backup. Wallets with
many outputs can send within the existing per-transaction input limits.

Refreshes branding, the 2.3-second splash screen, compact asset lists, Send and
Receive controls, light mode, activity pagination and explorer links. Documentation
now explains the fee and recovery limits with a shorter getting-started section.

Android versionCode 20 / versionName `0.1.0-test.20`, debugging disabled, using
the existing development signing identity. The underlying update passed local
unit/browser suites, all 25 Android test executions, and independent Bitcoin Core
regtest checks with disposable coins. This remains an unaudited development
prerelease; Bitcoin testing did not use real BTC.

Keep separate recovery backups. Test.19 remains available; update in place and
never uninstall or clear wallet data to bypass a signing error.

## Test.19

Adds Litecoin (LTC) receiving, sending, private-key sweeps, live price estimates
and offline JSON/WIF/TXT/CSV recovery. Coin lists consistently show Pepecoin,
Litecoin, Shibacoin, then Whippet. Existing backups, coin addresses and protection
settings are preserved. LTC uses its own size-based fees, dust limits and maturity
rules, not the other coins' flat fee.

LTC receiving uses legacy BIP44 addresses. Sending accepts standard legacy,
SegWit and Taproot destinations; MWEB privacy addresses and other wallets'
BIP49/BIP84 account discovery are not supported. Two external WSS endpoints
passed read-only chain checks, but share an operator; this is not an uptime
guarantee. Price requests contain no wallet identifiers and cannot authorize sends.

Android versionCode 19 / versionName `0.1.0-test.19`, with debugging disabled
and the existing development signing identity. Independent derivation/signature
tests, disposable JSON recovery, browser regressions and all 14 Android security
test executions passed locally. Real LTC receive/send testing remains pending;
this is a development prerelease, not an independent audit.

Keep separate recovery backups. Test.18 remains available; never uninstall or
clear wallet data to bypass a signing or installation error.

## Test.18

Adds Shibacoin (SHIC) receiving, sending, private-key sweeps and offline recovery.
Coin lists now show Pepecoin, Shibacoin, then Whippet. SHIC price estimates from
CoinGecko are included in the USDT wallet value; stale or unavailable quotes do
not affect coin balances or sending. The offline recovery tool remains offline.

Existing PEP/WHT addresses, backups, storage protection and authentication choices
are preserved. Old SafeCore backups also derive SHIC addresses without migration.
SHIC uses an external Electrum server with chain-identity verification. The public
price request contains no wallet addresses or balances.

Android versionCode 18 / versionName `0.1.0-test.18`, with debugging disabled and
the existing development signing identity for in-place updates. Local testing
includes disposable backup round trips, independent address/signature checks,
browser regressions and Android security tests. The tester also reported confirmed
incoming and outgoing SHIC transfers. These checks are not an independent audit.

Keep a separate recovery backup before updating. Test.17 remains available;
do not uninstall or clear wallet data to bypass installation errors.

## Test.17

Android versionCode 17 / versionName `0.1.0-test.17`, using the same development
signing identity for in-place updates. This release adds device-encrypted Android
wallet storage, installation-wide device authentication with first-wallet defaults,
and offline recovery for both Pepecoin and Whippet. Existing authentication choices
are preserved. The Settings control sits below Appearance. Release checks now
verify the actual APK signature, approved certificate and manifest safety settings.
Temporary storage diagnostics are removed; app/WebView debugging stays disabled.

Keep independent recovery backups. Device-bound storage cannot be copied between
phones; recovery phrases and exported JSON remain portable. Removing the phone's
screen lock can invalidate an authentication-protected key: disable that setting
first. This is still a development prerelease, not independently audited.

## Test.16

This update uses Android versionCode 16 and versionName `0.1.0-test.16`, promoting
the locally tested `test.16-local.6` iteration without skipping a release number.
The verified APK is published separately through the tagged-release workflow;
a source pull request alone does not make a new APK available.

This iteration adds compact wallet/navigation screens, collapsible wallet controls,
streamlined restore entry, system-theme defaults with a manual override, balance
privacy, local screenshot controls and custom secure Electrum connections. Address
discovery publishes verified batches, and large Whippet amounts retain exact integer
precision. Komodo recovery remains Pepecoin-only. See the wallet guide for current
behavior and the security notes before using live funds.

## Previously published prereleases

The test.15 prerelease is SafeCore 0.1.0-test.15, Android 8.0+ (API 26), with
`safeCoreDebugTools=false`. USB/WebView debugging and screenshots are disabled.
It starts without saved wallets on a fresh installation. It contains no desktop
database, recovery material, RPC credentials or signing private key.

Version 0.1.0-test.15 adds opt-in legacy Komodo recovery for Pepecoin only.
Enable it per wallet in Security, then use Receive → Pepecoin → Sweep private
key → Komodo Sweep. The destination wallet's backup must be verified first;
the old phrase is processed locally and is never saved. Legacy derivation is
isolated from SafeCore HD recovery. Review the derived source address, receiving
address and fee before confirming. This sweeps the reviewed spendable PEP from
one derived legacy address, not other assets or HD accounts. Do not reuse the old
seed; retain its backup until any other assets are recovered. See the wallet
guide for exact supported phrase formats and expiry/cleanup behavior.

Activity now reconciles send attempts against all fetched address history before
limiting the displayed history to 30 entries, so older confirmed sends do not
reappear as outstanding after a refresh or reload. Existing test.14 send-refresh
behavior, ordinary-send limits, wallet storage and signing identity are unchanged.
Earlier prereleases remain available from this public repository's Releases page.

Version 0.1.0-test.14 tracks new ordinary sends until their first confirmation,
then freshly checks the input addresses, wallet change address and any wallet-owned
recipient. A focused refresh supersedes slower scans without allowing their late
results to overwrite it. Changed balances still require a fresh matching read
after four seconds. Public tracking metadata survives restart; background/lock
stops checks, and reopening first completes normal discovery. No transaction is
automatically rebroadcast. Older send records without this metadata continue to
use normal wallet refresh. The test.13 APK remains available as a separate release.

Version 0.1.0-test.13 adds full 200-address discovery on wallet load/unlock and
manual Rescan, sliding-window monitoring, Electrum status notifications, and the
blue lower-right Overview Rescan control. Receive now supports one-key WIF sweeps
with QR scanning, complete source-input validation, per-byte fees with a 25%
cushion, explicit fee review, staged submission progress and a first-confirmation
receipt screen. Pinned receiving-address preferences continue to select index 0.
Sweeps otherwise use the next verified unused receiving address.

Ordinary-send fees and limits are unchanged. Sweeps must fit one standard
transaction; oversized sources are rejected, never partially swept. Full Rescan
can delay balance publication and Send readiness while it completes. Discovery
does not extend beyond receiving index 199. See the wallet guide for these limits.

Version 0.1.0-test.12 includes polling optimization and Android URL
guards from PR #1. Each scan checks Electrum address status and reuses unchanged
live rows; restored disk-cache rows still require live fetches. Previous
transactions needed for spending are fetched concurrently. Polling and balance
stabilization remain 4 seconds. Wallet storage, derivation and debugging settings
are unchanged.

Version 0.1.0-test.11 fixes recovery-word keyboard focus: a delayed caret-selection
event no longer removes the suggestion selected with ArrowDown. Tests force that
event order and exercise repeated ArrowDown/Enter selections. The 4-second polling
and stability settings from test.10 are unchanged, as are wallet storage,
derivation, phrase validation and the debug setting.

Version 0.1.0-test.10 reduces foreground polling from 20 to 4 seconds and the
changed-balance stability wait from 25 to 4 seconds, retaining a fresh matching
server query before publication. Initial restore balances remain immediate.
Changed balances normally appear within roughly 8 seconds of server visibility,
plus request time, when reports stay consistent. The original base APK remains
available under 0.1.0-test.9.

This sideload APK uses the existing local development signing identity. It is
not production release signing. Android requires a matching package/signature
for an in-place update; never uninstall a funded wallet to bypass a mismatch.
Your own build generally has a different signing key. Back up first.

## Maintainer publication process

1. Build from the reviewed source tree with debugging disabled; run wallet tests,
   Android lint and `python3 whippet/tests/android_bundle.py` on that exact APK.
2. Run `python3 scripts/verify-apk.py PATH_TO_APK` with `ANDROID_HOME` set.
   It checks the actual signature, pinned certificate, package/version, SDK range,
   Android debugging/test-only flags, disabled backups/cleartext, and SHA-256.
   Signing keys stay outside Git and GitHub Actions.
3. Store the APK in an isolated `release-artifacts/<tag>` branch, not the `main`
   source history. Record the immutable artifact commit and hash in
   `release/manifest.json`. That transport branch contains only the deliberately
   distributable APK. It is not wallet storage and is not used to run code.
4. Submit source plus manifest through a pull request targeting protected `main`.
   After PR checks pass and the PR is merged, wait for both `tests.yml` and
   `android-security.yml` **push-to-main** checks to pass on that exact merged
   commit, then tag it. The publisher verifies the latest run and required job
   in each workflow; earlier PR results are insufficient. Missing/pending checks
   fail closed. If a tag was created too early, rerun its publication workflow
   only after both post-merge checks pass; do not move the tag.
   The release workflow fetches the pinned artifact commit, verifies hash and exact bundled
   source, independently verifies the signed APK against `release/signing-policy.json`,
   and attaches APK/checksum to a GitHub prerelease using its short-lived
   repository token. It never receives the signing key.
5. Verify the published download hash independently. Source archives correspond
   to the tagged source commit. Do not overwrite a published version's APK;
   increment the application version and create a new tag for changed builds.

The artifact transport branch makes locally signed publication possible without
putting a personal GitHub API token or Android signing key on the runner.
Checkout uses the short-lived repository token without persisting credentials.
The publisher authenticates its separate artifact fetch with the same token,
scoped to that GitHub HTTPS subprocess. Both public and private repositories are
supported; private release downloads require repository access.
The workflow has repository-content write permission only for release publication;
the ordinary test workflow is read-only. Neither workflow deploys servers or
installs the app on a phone. Review workflow changes like any privileged code.

If Actions is disabled, enable it for this repository or upload the verified APK
and checksum manually through the Releases interface. An upload is not complete
until the release asset is visible and its downloaded checksum matches.

## Signing-key custody and migration

The approved certificate is pinned separately from per-release metadata in
`release/signing-policy.json`. Its current channel is **development**, not
production. The file contains only public certificate metadata, never a private
key or password. Changing this trust pin is a security decision, not a routine
version bump. Never change it just to get a failed build through verification.

The verifier requires Android build-tools **35.0.1** and fails closed if they are
missing. The workflow installs that version and does not receive signing keys.
Local iteration builds can be checked without falsely claiming publication approval:

```sh
python3 scripts/verify-apk.py whippet/android/app/build/outputs/apk/liveTest/app-liveTest.apk --local
```

`--local` permits a local suffix and skips matching the already-published APK's
hash; all signer, package, version-code and manifest safety checks still apply.
The publisher never passes this option. App/WebView remote debugging is not
permitted in published builds. An unsigned release build,
QA package, unexpected signer, tampered APK or debugging-enabled APK must not ship.
The asset audit remains a separate mandatory check. These checks do not prove
that the signed native code was reproducibly built or that it is vulnerability-free.

Before creating or adopting a production signing identity:

1. Choose key custody deliberately: an offline signing machine/removable encrypted
   storage, or a managed signing service. Keep the private key out of the source
   tree, artifact branches, shell history, chat, logs and general-purpose CI.
2. Use a dedicated, strong, unique keystore password; keep it separately. Restrict
   filesystem access and keep at least two encrypted offline backups in separate
   places. Test recovery using a copy on an isolated machine. Never paste the key
   or password into a request for assistance.
3. Record and independently verify the **public certificate fingerprint** before
   adopting the key. Preserve the current development identity securely until
   the migration and compatibility plan is proven; do not delete or overwrite it.
4. Test upgrades with unfunded fixture wallets across the supported Android range,
   including encrypted wallet storage, device authentication and JSON recovery.
   A different signer is not automatically an in-place upgrade. Android key
   rotation support varies by version; Android 8 requires particular care.
5. Approve the package identity, signing lineage or explicit backup/restore
   migration, and user instructions before changing policy or publishing.
   Never instruct users to uninstall a funded wallet to bypass a signature error.

No production key is generated, copied, uploaded or rotated by the verification
scripts. The phone's current signing identity is unchanged. Android's official
[app-signing guide](https://developer.android.com/studio/publish/app-signing) and
[apksigner reference](https://developer.android.com/tools/apksigner) describe
certificate continuity and version-dependent rotation options.

Verification tests (no GitHub requests or phone access):

```sh
python3 -m unittest discover -s scripts/tests -v
SAFECORE_APK_INTEGRATION=1 python3 -m unittest scripts.tests.test_apk_security_integration -v
```

The opt-in integration suite needs the SDK tools above, Android 35's platform
and Java `keytool`. It generates and discards its own temporary signing key and
unsigned/signed/tampered APK fixtures; it never uses an operator's signing key.
