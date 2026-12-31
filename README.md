# pol-menu

## Summary

This web part lets you embed your own HTML and CSS on SharePoint pages across the site collection. Place your local html file on the site, i.e. placed under SiteAssets. Copy the file's path and paste it in the web part property panel, see further down on this page for examples.


## Used SharePoint Framework Version

![version](https://img.shields.io/badge/version-1.24.2-green.svg)

## Applies to

- [SharePoint Framework](https://aka.ms/spfx)
- [Microsoft 365 tenant](https://docs.microsoft.com/en-us/sharepoint/dev/spfx/set-up-your-developer-tenant)

## Prerequisites

SharePoint Administrator for app catalog deployment. Normally, I'd recommend that site owners add the extention manually per site.

Use Node.js 26.13.1 (`nvm use`). SPFx 1.24 also supports Node 22.14+ within 22.x and Node 24.x.

Checked 2026-11-26: SPFx 1.24.2 is the latest stable npm release. See the [Microsoft release notes](https://github.com/SharePoint/sp-dev-docs/blob/main/docs/spfx/release-1.24.2.md) and [compatibility table](https://learn.microsoft.com/en-us/sharepoint/dev/spfx/compatibility). This project uses React/React DOM 18.3.1, TypeScript 5.8.3 and the Heft 1.3.2 build rig.

Because this web part renders author-supplied markup, its manifest sets `requiresCustomScript: true`. It is therefore hidden from the toolbox on site collections where custom script is disabled. To use it there, an administrator must enable custom script for that site collection.

## Solution

| Solution    | Author(s)                                               |
| ----------- | ------------------------------------------------------- |
| pol-menu    | Pål Olav Loftesnes (www.paalolav.no)                    |

## Version history

| Version | Date             | Comments        |
| ------- | ---------------- | --------------- |
| 1.0     | Febryar 6, 2025  | Initial release |
| 1.1     | August 12, 2026  | Sanitize embedded HTML, restrict content sources, upgrade to SPFx 1.23.2 on the Heft toolchain |

## Disclaimer

**THIS CODE IS PROVIDED _AS IS_ WITHOUT WARRANTY OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING ANY IMPLIED WARRANTIES OF FITNESS FOR A PARTICULAR PURPOSE, MERCHANTABILITY, OR NON-INFRINGEMENT.**

---

## Minimal Path to Awesome

- Clone this repository
- Ensure that you are at the solution folder
- in the command-line run:

```bash
nvm use
npm ci
```

```bash
npm test
npm run build
```

# Watching the code
```bash
npm start
```

This solution uses the [Heft](https://heft.rushstack.io/) toolchain, which is the default for SPFx 1.24. The underlying commands are `heft build --production`, `heft package-solution --production` and `heft start`; `npm run build` runs clean production compilation, lint, regression tests, and packaging. Tests run in jsdom; they do not certify SharePoint or browser behavior.

## Features

Web part that enables you to add HTML and CSS styling to any SharePoint site.
Ideal for creating CSS-driven menus from trusted HTML files; scripts and embedded frames are removed.

## Configuration

| Property | Purpose |
| -------- | ------- |
| HTML File URL | Path to the HTML file, e.g. `/SiteAssets/menu.html`. Must resolve to this site, or to a host listed under *Allowed external hosts*. |
| Title | Optional heading rendered above the content. |
| Allowed external hosts | Comma-separated hosts outside this site that may serve content, e.g. `cdn.contoso.com`. Empty means this site only. |

## Content handling

The fetched markup is sanitized before it is rendered:

- HTML and CSS are preserved: tags, `class`, inline `style` attributes and `<style>` blocks all survive.
- Script is not: `<script>`, `<iframe>`, `<object>`, `<embed>`, `<base>`, `<form>`, all `on*` event handler attributes, and `javascript:`/`vbscript:` URLs are removed. Legacy script-bearing CSS (`expression()`, `behavior:`, `-moz-binding`) is stripped as well.
- Only HTTPS sources without credentials are accepted. Backslashes, control characters and malformed scheme forms are rejected. Allowed external hosts must be bare hosts (optional port) or HTTPS origins, without credentials, paths, queries or fragments.
- The final response URL must also be HTTPS and on the allow list before its body is rendered. Redirects are followed by the browser before this check: it is a rendering boundary, not a guarantee that no off-list request occurs. Cross-origin fetches require CORS; credentials use `same-origin`.
- Changing the source, origin or allow list cancels pending work and clears old markup/styles while loading. HTTP and network failures render an error; late responses cannot overwrite newer content.

This means interactive menus must be driven by CSS rather than by inline event handlers. Inline `<script>` never executed in this web part anyway, since markup injected through `innerHTML` does not run scripts.

Sanitizing limits what an embedded file can do; it is not a substitute for controlling who can edit pages. Anyone who can edit the page can change these properties.

## Security and maintenance boundaries

The source allow list applies to the fetched HTML document, not to CSS `@import`, CSS
`url()`, images, links, redirects along the way, or other resource requests made by
that document. Preserved styles can affect the entire SharePoint page, obscure UI,
and request external resources. DOMPurify sanitizes HTML; the legacy CSS pattern
filter is not a CSS sanitizer or isolation boundary. Stylesheet/resource failures
are browser-managed and do not produce the HTML-fetch error message. Restrict
page editing and source-file permissions to trusted authors, and review their CSS
and resources before deployment. Tenant permission checks and real-browser smoke
tests remain required; see [tasklist.md](tasklist.md).

The primary build dependencies follow the official 1.24.2 generator: React is exactly 18.3.1;
TypeScript stays on supported 5.8; Heft 1.3.2, ESLint 9.37.0 and hooks plugin 5.2.0
match the rig/config. Newer major versions are not implicitly compatible. React
types use the latest 18.x versions. The old Heft override and ineffective npm
`resolutions` entry were removed. The `qs`, `serialize-javascript` and `uuid`
overrides come from Microsoft's 1.24.2 generator metadata, not audit-force guesses.
Additional scoped security overrides replace minimatch with 11.0.9 only for
API Extractor and typescript-estree, modern glob with 14.0.6 for Jest, and
sass-embedded with 1.108.2 for the Heft Sass plugin. These are custom, locally
verified replacements, not Microsoft's generator pins. Legacy glob/minimatch
remain unchanged: minimatch 11 removes APIs required by glob 10. The retained
consumer APIs are exercised by `npm run test:build-deps`, also run by `npm test`
and `npm run build`. Reassess these overrides when upgrading the rig; see the
dated compatibility and security evidence in [tasklist.md](tasklist.md).
Solution, feature, component IDs and release/package versions are unchanged.

## Optional local browser smoke test

After `npm run build`, test the actual bundle and localization extracted from the
production `.sppkg` in installed Google Chrome:

```bash
npm install --prefix /tmp/pol-menu-browser playwright-core@1.65.1 --ignore-scripts --no-audit --no-fund
POL_MENU_PLAYWRIGHT_MODULE=/tmp/pol-menu-browser/node_modules/playwright-core node scripts/browser-smoke.cjs
```

The helper needs `openssl` and `unzip`. Set `POL_MENU_CHROME` if Chrome is outside
its standard macOS application path. Playwright is an optional test tool, installed
separately from the solution's dependencies. The test creates two loopback HTTPS
servers, an ephemeral certificate and an isolated browser context; it closes them
and removes the certificate on completion. It does not use an existing browser
profile, tenant, credentials or certificate store. Fixture certificate verification
is disabled. Page requests are restricted to the two local fixture origins.

These checks use real React and the packaged application, with a small SPFx host
stub. They cover rendering, root reuse/disposal, cancellation, URL/property validation,
sanitization, redirects and CSS resource behavior. They do not replace a tenant test
of SharePoint's loader, permissions, workbench or supported Teams hosts.
