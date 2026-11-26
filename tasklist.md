# Tasklist — tryggleik og opprydding

## Final status — 2026-11-26

- [x] SPFx **1.24.2** maintenance and dependency fixes completed and pushed to `main`.
- [x] Production build and packaging passed locally and in GitHub Actions.
  Package: [`sharepoint/solution/pol-menu.sppkg`](sharepoint/solution/pol-menu.sppkg).
  SHA-256: `3aace03be9db198419f60cec9fa9e0ea9945b8b3a07718ddb775bd47aefcbbee`.
- [x] 46 automated tests and 13 local Chrome checks passed; packaged bundle and
  localization verified. Application assets unchanged by the dependency follow-up.
- [x] Both npm audits and the metadata-only security scan returned zero findings.
- [x] GitHub reports zero open Dependabot alerts; rechecked for this status update.
- [x] Fix commit `27a96f9` and evidence commit `0eb8d8e` pushed.
  [Latest completed CI run](https://github.com/paalolav/pol-menu/actions/runs/45899559220)
  passed on `0eb8d8eefff50d1b77d979fdf9797dd3034efadb`.
- [ ] Run SharePoint tenant smoke tests, including the custom-script permission gate.
- [ ] Review administrator/source-file permissions and authored CSS/resources before deployment.
- [ ] Reassess the documented custom build-tool overrides during the next rig upgrade.

**SHIP for the verified maintenance fix; REVIEW before tenant deployment.**
No SharePoint deployment or tenant validation has been performed. Earlier sections
are dated historical evidence; this summary records the final verified status.


## Dependabot remediation follow-up — 2026-11-26

This section supersedes the residual dependency findings in the maintenance review
below. The user explicitly authorized committing and pushing to `main` in this
session. Baseline: `b53f84fb5e4fae25c631b27c8678c35d8c8c338f`, initially clean.
That revision passed GitHub Actions run 45890522753. GitHub subsequently closed the
35 stale alerts automatically; one current alert remained: #122, minimatch,
GHSA-g3hv-75wg-m249 (moderate, development dependency).

### Scoped replacements and compatibility evidence

- API Extractor and typescript-estree now resolve minimatch **11.0.9**. Inspected
  their installed callers: both use the retained named `minimatch()` function,
  with default options or `{dot: true}`. A blanket override would be unsafe:
  [minimatch 11's changelog](https://github.com/isaacs/minimatch/blob/main/changelog.md)
  removes internals used by glob 10. Legacy minimatch 3 remains untouched.
- Modern glob (>=9 and <14.0.2) resolves to **14.0.6**, which declares minimatch 11
  itself. Jest uses `glob.glob.sync`; regression contracts exercise that exact
  API, nested discovery, and aborted traversal. Legacy glob 7 remains untouched.
  This also removes [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4).
- Heft Sass resolves sass-embedded **1.108.2**, replacing the bundled Dart 3.7.0
  finding CVE-2026-27704. The plugin uses the documented
  [initAsyncCompiler/compileStringAsync/dispose API](https://sass-lang.com/documentation/js-api/functions/initasynccompiler/).
  The contract exercises Sass modules, compilation and compiler disposal.
- These are custom, tested build-tool overrides, **not Microsoft generator pins
  or a claim of official Microsoft certification**. Primary SPFx, React,
  TypeScript, Heft and ESLint versions remain aligned with the official rig.
  Existing generator-provided qs, serialize-javascript and uuid overrides remain.
  Checked npm stable metadata and upstream documentation on 2026-11-26.
- Added six Node contract tests to `npm test` and `npm run build`. Before changing
  dependencies, both pattern-expansion budget regressions failed (4 passed,
  2 failed); after replacement all six pass. They reproduce the bounded failure
  underlying [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249)
  without allocating an unbounded attack payload.

### Verification of this working tree

Node 26.13.1 / npm 11.20.0. Commands were run against the baseline plus this
follow-up diff; release versions, IDs and application source are unchanged.

| Command/check | Exit | Result |
| --- | --- | --- |
| npm ci | 0 | Fresh lockfile installation |
| npm test | 0 | 6 dependency contracts + 40 Jest tests |
| npm run build | 0 | Same 46 tests; production packaging successful |
| npm run lint; npm ls --depth=0 | 0 each | Clean lint and resolved dependency tree |
| npm audit --json | 0 | Zero findings, including development dependencies |
| npm audit --omit=dev --json | 0 | Zero production findings |
| scan-repo --json . | 0 | Zero findings; no secret/SAST/CVE findings; no applicable C#/IaC/Docker inputs |
| Chrome packaged-bundle smoke test | 0 | All 13 checks; Chrome 158.0.8127.88; no tenant access |
| Production asset comparison | 0 | All six ClientSideAssets entries byte-identical to baseline, including JS and localization |
| npm start -- --nobrowser | Interrupted after verification | HTTPS server compiled; temporary SCSS edit compiled and appeared in served bundle |
| Watch cleanup | 0 / expected curl 7 | SCSS restored byte-for-byte; server shut down; port 4321 closed |
| actionlint; git diff --check | 0 each | Passed |

Production package SHA-256: `3aace03be9db198419f60cec9fa9e0ea9945b8b3a07718ddb775bd47aefcbbee`.
An initial `npm ls` and scanner attempt overlapped `npm ci` removing node_modules
(exit 1 and 2 respectively); those incomplete checks were discarded and repeated
successfully after installation. Immediate watch probes initially read the previous
bundle; a later request confirmed the rebuilt CSS. The restoration probe preceded
its rebuild; no successful served-restoration claim is made for this follow-up.

Remaining actions:

1. Completed: pushed `27a96f90f653097f4bb65d587e8b8df273ccd377` to main.
   [GitHub Actions run 45899397471](https://github.com/paalolav/pol-menu/actions/runs/45899397471)
   passed all steps. GitHub marked alert #122 fixed at 2026-11-26 21:37:48 UTC;
   a subsequent API query returned **zero open Dependabot alerts**. This confirms
   default-branch processing separately from the local audits.
2. Keep these contract tests when updating the rig; remove custom overrides once
   upstream dependencies provide compatible patched versions.
3. Complete tenant smoke tests and administrator permission/CSS-content reviews
   before deployment. No tenant validation or deployment was performed.

Verdict: **SHIP for the locally verified dependency fix; REVIEW for deployment**
until tenant and author/CSS permission checks are completed.


## Maintenance review — 2026-11-26

Local maintenance supersedes the historical status below. No commit, push, deployment,
source/report upload, credential access, or tenant validation was authorized or performed.

### Scope and baseline

- Started at `42793d4bfb5b7c75ed525426ae41385fa746ae0b`, clean working tree.
- Reviewed all application sources, manifest, localization, packaging/build configuration,
  README, lockfile and this historical task list. No project AGENTS.md or CI workflows
  exist in this checkout; session instructions and `~/infra/TOOLS.md` apply.
- This solution is a React web part, not an application customizer. Placeholder disposal,
  placeholder event subscriptions and a standalone CSS-loader lifecycle are not applicable.
  Reviewed React root ownership, property rerenders, request cancellation and unmount instead.
- Read code-review, security-review (JavaScript/XSS/supply-chain/logging), scan skill and
  metadata-only scanner runbook. No Sonar upload or cloud fallback.
- Initial tools: Node 22.23.4, npm 10.9.9; final toolchain: Node 26.13.1, npm 11.20.0,
  TypeScript 5.8.3, Heft 1.3.2, ESLint 9.37.0.
- Scanner 1.2.1; Gitleaks 8.30.1; TruffleHog 3.100.1; Syft 1.57.2; Grype 0.122.1;
  Checkov 3.3.29 and Hadolint 2.15.1 available (no applicable IaC/Docker files).
  Opengrep installation path identifies 1.33.1; standalone version probe failed because
  its default log location is sandbox-protected. The wrapper uses temporary state and ran.

### Changes and compatibility evidence

- All Microsoft SPFx packages aligned to **1.24.2**. Checked npm public `latest` tags for
  generator-sharepoint and sp-core-library on 2026-11-26; both return 1.24.2.
  [Microsoft release notes](https://github.com/SharePoint/sp-dev-docs/blob/main/docs/spfx/release-1.24.2.md)
  confirm the November 20 maintenance release and unchanged 1.24 platform requirements.
  [Compatibility](https://learn.microsoft.com/en-us/sharepoint/dev/spfx/compatibility) and
  [1.24 release notes](https://learn.microsoft.com/en-us/sharepoint/dev/spfx/release-1.24.0)
  support Node 22/24/26, TypeScript through 5.8 and exact React 18.3.1. The compatibility
  table still names 1.24.1; the newer release notes explicitly retain those requirements.
- Inspected the published `@microsoft/generator-sharepoint@1.24.2` tarball, including
  `lib/common/dependencies.json`, Heft package scripts, React root template and tsconfig.
  Adopted its React root creation/disposal pattern and watch exclusions. Updated `.yo-rc.json`
  and `.nvmrc`; solution/component/feature IDs and all release/package versions preserved.
- Updated DOMPurify 3.4.13 → 3.5.0, tslib 2.3.1 → 2.9.1, css-loader to 7.1.5, webpack
  environment types to 1.18.8, React types to 18.3.32/18.3.7, and compatible transitives
  through `npm update`. React/React DOM remain exactly 18.3.1, below latest 19.3.1;
  TypeScript 5.8.3 remains below 7.0.2 per Microsoft compatibility. Heft 1.3.2 (latest 1.3.5),
  ESLint 9.37.0 (latest 10.15.0; latest 9.x 9.39.5), hooks plugin 5.2.0 (latest 7.1.1)
  retain the official rig/config versions. No compatibility claim is made for independent
  upgrades of those coupled build packages. React types stay on major 18, not latest 19.
- Removed the obsolete Heft override and npm-ineffective `resolutions`. Adopted only
  Microsoft generator overrides: qs >=6.15.2, serialize-javascript ^7.1.3, uuid >=11.1.1.
  No audit-force upgrade, unsupported major override or SPFx downgrade.
- Added persistent Jest/jsdom tests and configuration. Regression tests first reproduced
  16 URL validation failures, then stale CSS during source-policy changes, then three
  additional ambiguous URL forms. Fixed credential/HTTP response validation, allow-list
  entries with paths/query/fragment/userinfo, repaired URL forms, and malformed-URL error
  text that echoed query secrets. Clearing old markup/styles now happens immediately on
  source/policy changes. Abort guards already correctly ignored late responses and unmount.
- `npm run build` now follows the generator: clean production build/lint/tests plus package.
  Added `npm start`; retained existing serve/build:ship/package aliases.

### Security triage

Initial `npm audit --json`: exit 1, **48 packages** (2 critical, 10 high, 32 moderate, 4 low).
Initial `npm audit --omit=dev --json`: exit 1, DOMPurify (low) and fast-uri (high).
Historical zero-runtime and nine-total results below are not current evidence.

After compatible refresh: full audit exit 1, **23 moderate packages**, representing
**two underlying advisories**; production-only audit exit 0, zero findings.
The removed critical/high paths included proxy-addr, shell-quote, body-parser, brace-expansion,
compression, fast-uri, follow-redirects, js-yaml, launch-editor, node-forge, source-map-js and
svgo. DOMPurify is bundled runtime code; update removes its five low advisories even though
several concerned options this application does not enable (IN_PLACE/XHTML/SAFE_FOR_TEMPLATES).
fast-uri was reachable in the dependency graph through SPFx module interfaces / AJV schema
validation; the application itself uses the browser URL API. It is now 3.1.9.

| Residual | Path/exposure | Assessment and action |
| --- | --- | --- |
| [glob GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4), moderate | SPFx rig → Heft Jest → Jest reporters/config/runtime → glob 10.5.0 | Cancellation can leave filesystem traversal running. No production glob API or untrusted request-to-pattern path here. Fix 14.0.2 is outside parents' ranges; await supported upstream update. |
| [minimatch GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249), moderate | API Extractor and TypeScript ESLint → 10.2.3; Jest glob → 9.0.9 | Attacker-supplied patterns can amplify CPU/memory. Local build/test config controls patterns; hostile source/config still requires an isolated build environment. Fix 11.0.1 is outside parent ranges; no global major override. |
| [Dart CVE-2026-27704 / GHSA-q739-79rh-vmvp](https://github.com/dart-lang/sdk/security/advisories/GHSA-q739-79rh-vmvp) | Rig → heft-sass-plugin 1.5.0 → sass-embedded ~1.85.1 → Darwin ARM64 Dart 3.7.0 | Grype rates high; vendor rates low. Advisory is `dart pub` archive extraction, fixed in SDK 3.11.0. This build launches Dart with `sass.snapshot`, not pub, and does not extract pub packages. No demonstrated exploit path here; retain metadata finding and track a supported Sass plugin update. Not shipped in the web-part bundle. |

Initial `scan-repo --json .`: exit 1, 16 findings (6 high, 3 medium, 7 low): Dart,
fast-uri and DOMPurify. No Opengrep/Gitleaks findings; TruffleHog verified counts 0
for both history and worktree. Raw secret reports were never opened.

Code review found no confirmed arbitrary script execution after HTML sanitization.
The URL check gates the initial request and final rendered response, not intermediate
redirect requests, CSS contents/imports/resources, or administrator permissions. External
HTML remains explicitly supported via allowedHosts and CORS; same-origin fetch credentials
are retained. Preserved CSS has global scope and can obscure UI or request resources.
This is a trusted-author feature, not a CSS sandbox. No application logging exists;
validation no longer echoes malformed source URLs. CSS/resource load errors are browser
behavior, not covered by the HTML fetch error state.

### Verification and remaining actions

Tested state: starting revision plus the local maintenance diff and three new test files
and Jest config; no unrelated work existed or was changed. Lockfile SHA-256:
`2ce5a44fbc042becd2ebae37cf151e98a5b20747c72d31ec2dab7bfc2bfc700c`.
[Node distribution metadata](https://nodejs.org/dist/index.json) also confirms 26.13.1
as the latest supported 26.x LTS patch on the date checked.

Commands used Node 26.13.1/npm 11.20.0 after the baseline. npm used
`npm_config_cache=/tmp/pol-menu-npm-cache`: initial metadata requests failed with EPERM
on the sandbox-protected default cache and were successfully retried with this temporary
cache. No ownership/permission changes were made. Logs are local temporary files
`/tmp/pol-menu-*.log` and safe audit JSON summaries `/tmp/pol-menu-*.json`.

| Command/check | Exit | Result |
| --- | --- | --- |
| npm view generator/SPFx dist-tags; generator npm pack | 0 | Stable 1.24.2 and official template inspected; no global install |
| npm outdated --json | 1 | Expected outdated report; held versions and rationale recorded above |
| npm install; npm update | 0 each | Manifest upgrade and compatible transitive refresh; no force |
| npm test before fixes | 1 | 16 URL regressions; subsequent lifecycle test reproduced stale CSS; three additional URL cases also failed before fix |
| npm ci | 0 | Fresh lockfile install; optional fsevents install-script warning under npm 11, no approval exception added; watch worked |
| npm test | 0 | 34/34 tests in three suites; compilation and lint clean |
| npm run build | 0 | Clean production compile/lint, 34/34 tests, and production packaging |
| npm ls --depth=0 | 0 | All direct dependencies valid and aligned |
| npm audit --json, repeated after npm ci | 1 | 23 moderate affected packages, two underlying dev-tool advisories; zero high/critical |
| npm audit --omit=dev --json, repeated after npm ci | 0 | Zero findings |
| scan-repo --json ., repeated after changes/install | 1 | One high metadata finding: bundled Dart CVE above. No Gitleaks/Opengrep findings; zero TruffleHog verified history/worktree hits. Not a clean overall scan |
| Python ZIP/package assertions | 0 | ZIP integrity; component ID and custom-script gate; DOMPurify-containing web-part bundle; English localization; tests excluded from bundle |
| npm start -- --nobrowser | Intentional interrupt, 1 | HTTPS dev server compiled successfully on localhost:4321. No browser launched; tenant placeholder warning expected |
| Local HTTPS GET + source edit/revert | 0 | Manifest served correct component ID. Temporary rendered-class marker caused webpack rebuild and appeared in served bundle; restoring source rebuilt and removed marker |
| Server shutdown check | Expected curl 7 | Graceful shutdown logged; no listener remained on 4321. Started verification processes stopped |
| git diff --check | 0 | No whitespace errors |

Production artifact: `sharepoint/solution/pol-menu.sppkg`, SHA-256
`381f69d6bb4497b8c963d59956cd815188abff2fa7684cecb5958f1e6bccf594`.
Contains `pol-menu-web-part_c20bc6f2905e99508ffd.js` (42,242 bytes) and
`PolMenuWebPartStrings_en-us_42e138b82df68e54c49c0acc959383cf.js` (658 bytes).
There is no customizer bundle because the manifest declares a WebPart.
`ReturnIfCustomScriptDisabled="false"` remains present in packaged WebPart XML.
The watch probe was restored byte-for-byte; it did not change the production package.

There are no repository CI workflows to run actionlint against. At this initial verification,
no live CI, real-browser, SharePoint workbench, tenant deployment, Teams-host or permission
validation was performed. The browser follow-up below supersedes the local-browser gap only.
Jest uses jsdom, mocked fetch and a mocked SPFx host; React mounting is real within jsdom.
Local HTTPS checks used curl with certificate verification disabled, not browser trust validation.
Historical GitHub alerts are not a current default-branch audit; no authenticated GitHub
or tenant access was used. Scanner and npm results cover this local tree only.

- [ ] Run tenant smoke tests in SharePoint and supported Teams hosts, including
      repeated navigation, property changes, removal/re-addition and React 18 lifecycle.
- [ ] Verify page/source-file permissions and the custom-script gate in the target tenant;
      review preserved CSS, imports, resource URLs and redirect behavior with trusted authors.
- [ ] Track supported Microsoft/Rush Stack updates for glob, minimatch and bundled Dart;
      keep build inputs trusted and do not apply unsupported global major overrides.
- [ ] After separately authorized publication, compare current GitHub default-branch alerts
      with this local evidence and rerun CI. Deployment remains separately authorized work.

### Browser follow-up — 2026-11-26

User requested continuation. Added `scripts/browser-smoke.cjs` and README instructions
for an optional local browser test. Application sources, dependencies, lockfile and the
production package are unchanged from the verified state above.

- Used installed Google Chrome **158.0.8127.88**, Playwright Core **1.65.1** installed only
  under `/tmp/pol-menu-browser`, and Node **26.13.1** for the final run.
- Tested the **actual production bundle and localization extracted from the `.sppkg`**,
  SHA-256 `381f69d6bb4497b8c963d59956cd815188abff2fa7684cecb5958f1e6bccf594`.
  React 18.3.1 runs in the browser; SPFx host/context and property pane controls are stubbed.
- Two ephemeral loopback HTTPS servers supply HTML/CSS/resource fixtures. Only their
  origins are allowed through the browser test routing. A newly generated fixture-only
  certificate is used with browser certificate verification disabled. No existing browser
  profile, certificate store or credentials are accessed. Browser and servers close in
  `finally`; the temporary certificate/key directory is removed.
- `POL_MENU_PLAYWRIGHT_MODULE=/tmp/pol-menu-browser/node_modules/playwright-core node
  scripts/browser-smoke.cjs`: **exit 0, 13/13 checks passed**, no page exceptions.
  The first run exited 1 because the test used textContent (which includes style text)
  instead of visible innerText for a stylesheet-failure assertion; the harness was corrected.
  No application defect was found in this follow-up.

Verified in real Chrome:

1. A leading stylesheet survives sanitization, renders the menu and affects computed CSS.
2. Repeated render reuses the root without refetching; title markup is escaped.
3. Source changes immediately remove old global CSS.
4. Late responses cannot replace newer content.
5. Disposal during an observed pending request and subsequent re-mount work.
6. HTTP 404 displays an error without injecting the error body.
7. Credential-bearing URLs are rejected before a request.
8. Script, event-handler, SVG-handler, frame/object/embed/form and legacy CSS payloads
   are removed or inert; clicking the sanitized javascript link executes no payload.
9. The browser **does request** an off-list redirect target, but its body is not rendered.
10. Explicit allowed external origins work with CORS; revoking the allow list clears content.
11. CSS imports and background-image requests **do reach off-list resource origins**.
12. A failed imported stylesheet leaves the HTML visible and does not trigger the HTML
    fetch error state. This is documented behavior, not a successful stylesheet load.
13. Property-pane validation callbacks reject the malformed URL and host examples.

`scan-repo --quick --json .` after adding the helper: **exit 0**, no code-pattern or
secret findings; zero verified history/worktree secrets. Quick mode skips dependency
CVE scanning, so it does not supersede the full-scan Dart finding or the npm advisories
above. `node --check scripts/browser-smoke.cjs` and `git diff --check`: **exit 0**.

These results narrow the browser uncertainty; they do not validate SharePoint
loader integration, actual navigation, tenant permissions or Teams hosts. The original
tenant checklist remains open. The confirmed redirect/resource behavior reinforces
the need for trusted page/source-file authors and explicit CSS-content review.

**Verdict: REVIEW.** Local build, unit tests, packaging, serving and 13 real-browser checks
pass. Residual build-tool findings and unperformed tenant/permission checks prevent a
production SHIP claim. No commit, push, deployment or authenticated service access occurred.

### Publication integration — 2026-11-26

User explicitly authorized committing and pushing to `main`, and checking live
Dependabot alerts. The first ordinary push was rejected because origin/main had
advanced to `b6b38da` (including security baseline `1a30ffe`). Fetched and rebased
the unpublished maintenance commit; no force push or remote-history rewrite.

The incoming sanitizer fix rejects protocol-relative embedded resource/link URLs.
It is preserved alongside this session's URL/credential validation. The six incoming
regression tests are retained; their old path-bearing allowed-host example was
updated to assert the new strict origin-only policy. Duplicate ignore entries removed.
The fetched branch also supplies Dependabot configuration and a Security workflow,
which were absent from the original local revision. CI now reads Node from `.nvmrc`
and uses `npm run build`. Existing SHA-pinned actions, read-only permissions and
secret-scan behavior are retained. `actionlint`: exit 0.

Post-resolution `npm run build` and `npm test`: exit 0, **40/40 tests**, clean
TypeScript/lint, production package built. Browser smoke: exit 0, **13/13 checks**,
including the retained protocol-relative URL rejection. ZIP/package assertions pass.
New production package SHA-256: `10991e32ff45f14e8c15a01446c937b6ce50f027e29b0b5b954afb750eb00a0e`.
The earlier package hashes describe the pre-rebase evidence, not this artifact.

Live GitHub Dependabot before the successful push: **35 open alerts** (1 critical,
13 high, 12 medium, 9 low). Compared every vulnerable range against every matching
package version in the new lockfile: **none remains affected**. This predicts closures;
it is not a claim that GitHub has already processed the push. The separate npm
glob/minimatch and bundled-Dart findings remain as documented above.

## Historical evidence — August 2026

Status 2026-08-30: tryggleikskampanjen er squash-merga via PR #11 til `main`
(`1a30ffe`). SPFx 1.23.2 / React 17 / TypeScript 5.8 /
Node 22 / Heft, seks repository-testar, produksjonsaudit 0 og GitHub Actions er grøne.
Protokollrelative URL-ar er no avviste i tillegg til dei tidlegare sanitizer- og
redirect-kontrollane.

Kjeldekoden er merga, men `.sppkg` er ikkje tenant-kvalifisert eller produksjonssett.
**Utrulling og testing i tenant står att** — sjå sjekklista nedst.

## Gjort

| # | Oppgåve | Resultat |
|---|---------|----------|
| 1 | `requiresCustomScript: true` | Web parten er gated til site-samlingar der custom script er på |
| 2 | `components/htmlSource.ts` (ny) | Kjeldevalidering + DOMPurify-sanitering |
| 3 | `PolMenu.tsx` livssyklus | `componentDidUpdate`, `AbortController`, `response.ok`, feilmelding i UI |
| 4 | `allowedHosts`-property | Nytt felt med `onGetErrorMessage`-validering, `dataVersion` 1.1 |
| 5 | Daudkode fjerna | Ubrukte props, `onInit`, `_getEnvironmentMessage`, daude SCSS-klasser, `@fluentui/react` |
| 6 | SPFx 1.20.0 → 1.23.2 | TypeScript 5.8, Node 22 |
| 7 | Gulp → **Heft** | Heile den sårbare byggekjeda fjerna |

Utover planen: redirect-omgåing tetta (`assertAllowedResponseOrigin`) — ein same-origin URL som
redirecta ut av tenanten slapp forbi allow-lista, sidan valideringa berre såg adressa før redirect.

## Målt effekt (historisk migreringsbaseline)

| Byggeveg | Totalt | Kritiske | Høge |
|---|---|---|---|
| Opphavleg repo (SPFx 1.20 + rush-stack-compiler-4.7) | 131 | 7 | 36 |
| Første forsøk (SPFx 1.23.2 + gulp) | 75 | 2 | 26 |
| **No (SPFx 1.23.2 + heft)** | **9** | **0** | **0** |

`npm audit --omit=dev`: **0**. Dei 9 som står att er alle moderate og kjem frå
`webpack-dev-server`-stacken til den lokale serve-kommandoen. Ingen av dei har runtime-scope.

Stadfesta mot Dependabot etter push (ikkje berre `npm audit` lokalt):

| Dependabot | Før | Etter gulp-commiten | No |
|---|---|---|---|
| Opne varsel | 32 | 32 (26 av dei nye) | **2** |
| Kritiske | 1 | 1 | **0** |
| Høge | 10 | 7 nye | **0** |
| Runtime-scope | 0 | 0 | **0** |

66 varsel vart automatisk lukka. Dei to som står att er moderate og dev-only (`qs`, `uuid`).

### Rettelse frå første runde

Første forsøk valde gulp-vegen fordi repoet allereie brukte gulp. Det var feil: SPFx 1.23.2 har to
offisielle byggevegar (`useHeft` og `useGulp` i generatorens `lib/common/dependencies.json`), og
**heft er standarden** — generatoren lagar ikkje lenger nokon `gulpfile.js`.

Gulp-vegen drog inn `rush-stack-compiler-5.3` (v0.1.0), som igjen drog inn `api-extractor` 7.15.2
frå 2021. Dependabot opna 26 nye varsel på den commiten, av dei 7 høge og 1 kritisk. At dei var
`scope=development` gjer dei ikkje harmlause: ein kompromittert byggeavhengigheit kan injisere kode
i bundlen. Heft fjernar heile kjeda (gulp, express, request, node-forge, form-data).

## Verifisert på tryggleiksbranchen

- 6/6 repository-testar i `src/webparts/polMenu/components/__tests__/htmlSource.test.ts`
  dekker farlege og protokollrelative URL-ar, allowlist og sanitizer-grensa.
- `heft build --production` og `heft package-solution --production`: reint, `.sppkg` bygd.
- `requiresCustomScript` når fram til pakka: A/B-bygg viser at `false` utelet attributtet heilt,
  `true` gir `ReturnIfCustomScriptDisabled="false"` i WebPart-XML-en.
- Bundle: 36.9 KB, DOMPurify inne, `@fluentui/react` ute.
- Byggeoppsettet er samanlikna mot eit ekte scaffold frå `@microsoft/generator-sharepoint@1.23.2`;
  `config/rig.json`, `config/sass.json`, `config/typescript.json` og `tsconfig.json` er identiske.

To fallgruver som vart fanga undervegs:

1. DOMPurify droppa `<style>` — men berre når fila *startar* med den, fordi HTML-parsaren løftar ein
   leiande `<style>` opp i `<head>`, som DOMPurify kastar. Menyfiler startar rutinemessig med
   stilarket, så dette ville brote reelle menyar og samtidig passert ein naiv test. Løyst ved å
   parse inne i ein wrapper som blir pakka ut igjen.
2. `FORBID_CONTENTS` trong **ikkje** overstyrast; måling viste at `<style>` etter innhald overlever
   med standardkonfigurasjonen.

## Ikkje verifisert — krev tenant

Testinga er køyrd i Node med jsdom mot den kompilerte modulen. **jsdom er ikkje ein nettlesar**, og
ingenting er rulla ut.

- [ ] `heft start` → workbench: at legitim meny (HTML + CSS) rendrar som før
- [ ] At XSS-payloadane er inerte i ein ekte nettlesar, ikkje berre i jsdom
- [ ] At endring av URL i property-panelet oppdaterer innhaldet utan sidelasting
- [ ] At property-panelet viser feilmeldingane som venta
- [ ] Rull `.sppkg` i app-katalogen og stadfest at web parten **ikkje** dukkar opp i verktøykassa
      på ei site-samling der custom script er avslått

## Merknader

- Krev Node 22.14+ (`.nvmrc`). Byggekommandoar: `npm run build:ship`, `npm run package`,
  `npm run serve`.
- ESLint er flytta til flat config (`eslint.config.js`) mot `@microsoft/eslint-config-spfx`
  sin `flat-profiles/react`. `.eslintrc.js` og `gulpfile.js` er sletta.
- `@microsoft/sp-*` er med i `package.json` sjølv om dei ikkje blir importerte direkte — dei blir
  lasta av SharePoint sin runtime-loader og kostar null bytes i bundlen.
- Gulp la att `src/**/*.module.scss.ts`. Filene er gitignorerte, så dei dukka ikkje opp i
  `git status`, men heft kompilerte dei og bygget brast. Slett dei om bygget klagar på
  `Can't resolve './*.module.css'`.
- Tryggleikstestsuiten er versjonert i repoet og køyrer i GitHub Actions før merge.
