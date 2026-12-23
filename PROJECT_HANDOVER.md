# RKIVE — Complete Technical Handover & Audit (`PROJECT_HANDOVER.md`)

> **Project Name:** **RKIVE** (shifted from **ARKIVE**; source code currently still displays `ARKIVE` pending approved rebrand)
> **Approved Baseline:** Version `05.6` (extracted directly into `c:\xampp\htdocs\rkiv`)
> **Audit Date:** 2026-12-23
> **Audit Scope:** Full line-by-line inspection of all 30 files in the workspace.
> **Verification Status:** All 12 JavaScript files pass `node --check`. Live browser testing was **skipped per owner instruction** (`okay, you skip the browser test`).

---

## 1. Complete Actual Directory Tree

There are **zero subdirectories**, **no `.git` repository**, **no `package.json`**, and **no build step**. All 30 files reside flat in the workspace root:

```text
c:\xampp\htdocs\rkiv\
├── index.html               (1,184 bytes)  — Application entry point
├── config.js                (165 bytes)    — Client-side dev password configuration
├── app.js                   (16,180 bytes) — Core app state, storage, routing, CRUD, search page
├── theme.js                 (1,128 bytes)  — Light/dark mode toggle & persistence
├── transitions.js           (3,878 bytes)  — Symbol-based destination transfer overlay
├── uiverse-templates.js     (21,518 bytes) — Raw Uiverse HTML markup templates (incl. base64 PNGs)
├── uiverse-ui.js            (2,924 bytes)  — Uiverse DOM enhancer & input/heart wiring
├── home-search.js           (4,424 bytes)  — Home-only instant scored/fuzzy live search
├── studio.js                (7,969 bytes)  — Case study, project detail page, quick view, command palette, activity log
├── experience.js            (2,914 bytes)  — Textarea autosize, ochre marker sweep, recent log, archive map
├── telemetry.js             (1,914 bytes)  — Deterministic SVG drafting telemetry for opening reveal
├── flow.js                  (3,355 bytes)  — Opening reveal lifecycle, scroll reveals, back-to-top button
├── liquid.js                (1,873 bytes)  — Fine-pointer wheel smooth-scrolling interpolator
├── style.css                (12,137 bytes) — Core design tokens, editorial layout, gateway, 04.1/04.2 styles
├── uiverse.css              (19,865 bytes) — Scoped Uiverse component styles + quick search + nav focus blur
├── theme.css                (2,939 bytes)  — Theme switch styling, dark theme variables, scrollbar hiding, mobile CSS
├── polish.css               (11,482 bytes) — Light/dark polish, search UI, admin preview, 3D card hover tokens
├── studio.css               (3,227 bytes)  — Workspace strip, case study grid, quick-peek/view, command palette
├── experience.css           (4,972 bytes)  — Ochre selection marker, `.ark-intro` base, `.archive-map`
├── motion-v2.css            (3,988 bytes)  — Legacy `.ark-route-v2` + active `.ark-intro` grid/scan/progress
├── motion-v3.css            (3,737 bytes)  — Legacy `.ark-route-v3` + active `.ark-intro` dot/crosshair frame
├── technical.css            (3,942 bytes)  — Active `.ark-transfer` & `.intro-telemetry` SVG motion styles
├── flow.css                 (3,717 bytes)  — Base `.ark-backtop`, unused `.flow-reveal`/`.brand-letters`
├── motion54.css             (4,284 bytes)  — Centered `.ark-backtop`, active `.motion-reveal`, `.ark-delete` bin, unused `.ark-cinema`
├── liquid.css               (4,025 bytes)  — Active 05.5 motion layer: hover blur isolation, modal blur, custom save button, clip-path transfer exit
├── README.md                (1,743 bytes)  — Version 04.2 documentation
├── README-04.2.1.md         (989 bytes)    — Version 04.2.1 Uiverse integration notes
├── README-04.4.md           (803 bytes)    — Version 04.4 changelog
├── README-04.5.md           (571 bytes)    — Version 04.5 changelog
└── README-04.6.md           (427 bytes)    — Version 04.6 changelog
```

### Folder Purpose
- **Root directory (`c:\xampp\htdocs\rkiv\`):** Contains 100% of application markup, scripts, stylesheets, and historical README notes. There are **no subfolders** (`src/`, `public/`, `assets/`, `images/`, `icons/`, `symbols/`, `services/`, etc. do **not** exist in baseline 05.6).

---

## 2. Purpose of Every Source File

### HTML & Configuration
| File | Purpose |
| :--- | :--- |
| [index.html](file:///c:/xampp/htdocs/rkiv/index.html) | Single-page HTML shell (`<div id="app"></div>`). Loads CSS and JS in explicit global order. Sets `<title>ARKIVE — Digital archive</title>` and `<meta name="theme-color" content="#f1eee7">`. |
| [config.js](file:///c:/xampp/htdocs/rkiv/config.js) | Defines `window.ARKIVE_CONFIG` with the local development password (`password: 'arkive'`). Contains explicit comment warning that client-side passwords are not secure for public deployment. |

### JavaScript Modules (Exact Load Order in `index.html`)
| Order | File | Purpose |
| :---: | :--- | :--- |
| 1 | [theme.js](file:///c:/xampp/htdocs/rkiv/theme.js) | Loaded inside `<head>` to prevent theme flash. Reads `localStorage['arkive-theme-v1']`, applies `data-theme="light"\|"dark"` on `<html>`, updates `<meta name="theme-color">`, and exposes `window.mountThemeSwitch(root)`. |
| 2 | [config.js](file:///c:/xampp/htdocs/rkiv/config.js) | Exposes `window.ARKIVE_CONFIG`. |
| 3 | [transitions.js](file:///c:/xampp/htdocs/rkiv/transitions.js) | Defines `routeIcons` (10 inline SVG paths), `transitionTo(p, commit)`, and `instrumentArt()` (72 ticks, 12 traces/nodes, dashed arcs, crosshairs). |
| 4 | [uiverse-templates.js](file:///c:/xampp/htdocs/rkiv/uiverse-templates.js) | Defines global `uvTemplates` object containing raw HTML strings for `heart`, `loader`, `menu`, `card`, `input`, and `send`. |
| 5 | [uiverse-ui.js](file:///c:/xampp/htdocs/rkiv/uiverse-ui.js) | Defines `enhanceUI(root)`. Replaces `button[data-fav]` with `uvTemplates.heart`, binds `.quick-search` via `bindHomeSearch`, attaches nav wheel/pointer focus helpers, and wraps `#password` and `#editform` fields with staggered floating labels. |
| 6 | [home-search.js](file:///c:/xampp/htdocs/rkiv/home-search.js) | Home-only instant search (`bindHomeSearch`, `scoreEntry`, `paintHomeSearch`). Supports multi-term scoring, NFKD normalization, single-edit Levenshtein typo tolerance on title words (length ≥ 4), category filter pills with hover preview, and live reordering/dimming of home project cards. |
| 7 | [app.js](file:///c:/xampp/htdocs/rkiv/app.js) | Core app controller: `sections`, `seed` (4 projects), `validate()`, `loadLocal()`, `boot()`, `activate()`, `esc()`, `save()`, `loading()`, `persist()`, `safeUrl()`, `link()`, `btn()`, `nav()`, `foot()`, `hero()`, `cover()`, `favorites()`, `cards()`, `overview()`, `homeCollections()`, `renderBase()`, `go()`, `modal()`, `editor()`, `searchPage()`, `updateSearch()`, `bindSearchPage()`, `exportDb()`, `importFile()`, global click/keydown handlers, `render()`, and initial `boot()` call. |
| 8 | [studio.js](file:///c:/xampp/htdocs/rkiv/studio.js) | Defines `caseStudy(p)`, `readLocal()`/`writeLocal()`, wraps `persist()` (writes `arkive-recovery-v1` + `arkive-activity-v1`), defines unused `recordDeletion()` and unused `dashboard()`, defines `quickView()`, `palette()` (overrides `Ctrl+K`/`Cmd+K` in capture phase), wraps `render()` (injects `.quick-peek` buttons), attaches `.selection-glint` listener, defines `projectPage(p, i)`, and calls `render()`. |
| 9 | [experience.js](file:///c:/xampp/htdocs/rkiv/experience.js) | Uses `MutationObserver` to autosize `#editform textarea[name="description"]`, attaches ochre `.marker-sweep` text-selection highlight listener, logs clicked items to `arkive-recent-v1`, wraps `render()` to append `.archive-map` (explicit `db.files` → `db.projects` links) on Home, and calls `render()`. |
| 10 | [telemetry.js](file:///c:/xampp/htdocs/rkiv/telemetry.js) | Exposes `window.mountIntroTelemetry()` which prepends `.intro-telemetry` SVG (40×40 grid pattern, edge ticks, corner brackets, 12 traced paths, pulsing nodes, linear-gradient scan sweep) into `.ark-intro`. |
| 11 | [flow.js](file:///c:/xampp/htdocs/rkiv/flow.js) | Creates and appends centered `.ark-backtop` button, manages `IntersectionObserver` `.motion-reveal` / `.motion-visible` animations, wraps `render()`, defines `intro()` (2.8s opening reveal with `000%`–`100%` counter), calls `render()` then `intro()` on every document load. |
| 12 | [liquid.js](file:///c:/xampp/htdocs/rkiv/liquid.js) | Smooth wheel-scrolling interpolator using exponential damping (`1 - Math.exp(-dt/75)`) on fine-pointer desktops only; skips native touch, keyboard, overlays, intro, form controls, and nested scrollable containers. Cancels on navigation, `keydown`, `pointerdown`, `touchstart`, `popstate`, `resize`, and `visibilitychange`. |

### CSS Stylesheets (Exact Cascade Order in `index.html`)
| Order | Location | File | Role & Active Status |
| :---: | :---: | :--- | :--- |
| 1 | `<head>` | [style.css](file:///c:/xampp/htdocs/rkiv/style.css) | Base `:root` tokens (`--paper`, `--ink`, `--muted`, `--line`, `--ease`), layout grid, gateway, cards, modal, 04.1/04.2 styles. Contains legacy unused `.route-curtain`, `.transition`, `.orbit-loader`, `.heart`. |
| 2 | `<head>` | [uiverse.css](file:///c:/xampp/htdocs/rkiv/uiverse.css) | MIT-attributed Uiverse CSS for `.uv-heart`, `.uv-loader`, `.uv-menu` (unused), `.uv-card` (unused), `.uv-input`, `.uv-send` (unused), plus `.quick-search` and `.nav` hover blur rules. |
| 3 | `<head>` | [theme.css](file:///c:/xampp/htdocs/rkiv/theme.css) | MIT-attributed `.arkive-theme-switch`, dark mode variables (`:root[data-theme=dark]`), global scrollbar hiding (`*{scrollbar-width:none}`), `overflow-x: clip`, and responsive mobile rules (`≤700px`, `≤380px`). |
| 4 | `<head>` | [polish.css](file:///c:/xampp/htdocs/rkiv/polish.css) | Header flex order, blurred `.overlay`, `.search-page` and `.live-search` UI, `.admin-preview` tooltip, dark-mode overrides for Uiverse controls, 3D tilt hover CSS (referencing unset `--tilt-x`/`--tilt-y`/`--par-x`/`--par-y`), `.collection-grid`. |
| 5 | `<head>` | [studio.css](file:///c:/xampp/htdocs/rkiv/studio.css) | `.selection-glint` (hidden later by `experience.css`), `.workspace-strip`, `.case-grid`, `.quick-peek`, `.quick-view` side drawer, `.palette` modal. |
| 6 | `<head>` | [experience.css](file:///c:/xampp/htdocs/rkiv/experience.css) | Ochre selection (`--marker: #d8a54b`), `.marker-sweep`, base `.ark-intro` layout & keyframes, `.career-board`/`.archive-map`, hides `.selection-glint` (`display:none!important`). |
| 7 | `<head>` | [motion-v2.css](file:///c:/xampp/htdocs/rkiv/motion-v2.css) | Legacy unused `.ark-route-v2` + **active** `.ark-intro` overrides (`.intro-grid-v2`, `.intro-scan-v2`, `.intro-progress`, `.intro-percent`, corner brackets, hides `.intro-orbit`). |
| 8 | `<head>` | [motion-v3.css](file:///c:/xampp/htdocs/rkiv/motion-v3.css) | Legacy unused `.ark-route-v3` + **active** `.ark-intro` dot/crosshair grid, `.ark-intro:after` inset border frame, `.intro-word` lock. |
| 9 | `<head>` | [technical.css](file:///c:/xampp/htdocs/rkiv/technical.css) | **Active** `.ark-transfer` instrument transition styles + **active** `.intro-telemetry` SVG draw/sweep/pulse animations & `word-lock` / `progress-lock`. |
| 10 | `<body>` | [flow.css](file:///c:/xampp/htdocs/rkiv/flow.css) | Base `.ark-backtop` (`afraid-falcon-17`), unused `.brand-letters`/`.flow-reveal`/`.ark-intro-progress`/`.ark-cursor`, card hover overrides. |
| 11 | `<body>` | [motion54.css](file:///c:/xampp/htdocs/rkiv/motion54.css) | **Active** centered `.ark-backtop` override (`left: 50%`), **active** `.motion-reveal`/`.motion-visible`, unused `.ark-cinema`, **active** `.ark-delete` trash button (`light-cobra-86`). |
| 12 | `<body>` | [liquid.css](file:///c:/xampp/htdocs/rkiv/liquid.css) | **Active 05.5 final layer:** `html{scroll-behavior:auto!important}`, focus blur isolation on sibling cards, liquid modal backdrop/dialog animations, custom `#editform .savebtn` sweep, `.ark-intro{pointer-events:auto}`, `.ark-transfer.transfer-exit` clip-path reveal. |

### Historical Documentation Files
- [README.md](file:///c:/xampp/htdocs/rkiv/README.md) — 04.2 local edition overview.
- [README-04.2.1.md](file:///c:/xampp/htdocs/rkiv/README-04.2.1.md) — Uiverse integration notes (partially outdated; see Known Bugs/Discrepancies).
- [README-04.4.md](file:///c:/xampp/htdocs/rkiv/README-04.4.md) — 04.4 changelog.
- [README-04.5.md](file:///c:/xampp/htdocs/rkiv/README-04.5.md) — 04.5 changelog.
- [README-04.6.md](file:///c:/xampp/htdocs/rkiv/README-04.6.md) — 04.6 monochrome technical motion changelog.
- Note: No README exists for versions `05.4`, `05.5`, or `05.6`.

---

## 3. Application Entry Point & Initialization Chain

Entry point: **[index.html](file:///c:/xampp/htdocs/rkiv/index.html)** → mounts everything into `<div id="app"></div>`.

### Exact Boot Sequence (4× `render()` Calls)
Because `studio.js`, `experience.js`, and `flow.js` progressively monkey-patch the global `render()` function and each immediately calls `render()` at script bottom:

1. `theme.js` runs in `<head>`: applies `document.documentElement.dataset.theme` immediately.
2. `app.js` runs `boot()`: loads `localStorage['arkive-archive-v1']`, reads `sessionStorage['arkive-unlocked-v1']`, calls `render()` (**#1**).
3. `studio.js` wraps `render()` (`baseRender`) and calls `render()` (**#2**).
4. `experience.js` wraps `render()` (`priorRender`) and calls `render()` (**#3**).
5. `flow.js` wraps `render()` (`oldRender`), calls `render()` (**#4**), then calls **`intro()`** unconditionally on every page load/refresh.

`render()` executes:
```text
flow.js:    oldRender() -> if (!unlocked) cleanup intro/observer else reveals() -> updateTop()
  └─ experience.js: priorRender() -> if (unlocked && page === 'home') append .archive-map
       └─ studio.js: baseRender() -> if (unlocked) inject .quick-peek buttons
            └─ app.js: renderBase() -> enhanceUI(#app) -> window.mountThemeSwitch(#app) -> bindSearchPage()
```

---

## 4. Framework & Dependency List

- **Framework:** **None** (100% Vanilla HTML5 + CSS3 + ES6+ JavaScript).
- **Package Manager / Build Tool:** **None** (no `package.json`, no bundler, no transpiler).
- **External npm / CDN Dependencies:** **None** (zero external network requests; works completely offline).
- **Browser APIs Used:** `localStorage`, `sessionStorage`, `structuredClone`, `matchMedia`, `IntersectionObserver`, `MutationObserver`, `requestAnimationFrame`, `performance.now`, `URL`, `Blob`, `URL.createObjectURL`, `File.text()`, `Selection` / `Range.getClientRects()`, `scrollIntoView`.

---

## 5. Routing Architecture

All routing is handled by a **single in-memory global string variable** `page` in [app.js](file:///c:/xampp/htdocs/rkiv/app.js#L7) (`let page = 'home'`).

- **Navigation trigger:** `go(p, after)` in [app.js](file:///c:/xampp/htdocs/rkiv/app.js#L37) removes any open `.overlay`, then calls `transitionTo(p, () => { page = p; render(); window.scrollTo(0, 0); if (after) after(); })`.
- **URL / History API:** **Not implemented.** Neither `window.location.hash` nor `history.pushState` / `popstate` is used for routes. Refreshing always resets `page` to `'home'`. Browser Back/Forward leaves the application.
- **Defined Routes:**
  - `home` — Hero, expandable `<details class="archive-card">`, 4 selected project cards, non-empty collection grids, and `.archive-map` connection graph.
  - `projects` — Full grid of project cards.
  - `project:<index>` — Dedicated full project detail page (`projectPage(p, i)` in `studio.js`) showing hero, metadata, case study fields, external URL, repository URL, and linked `db.files`.
  - `files`, `timeline`, `achievements` (labeled "Certifications" in transitions), `notes` — List view (`#entry-<i>`) of entries in that section.
  - `favorites` — Filtered project cards matching `localStorage['arkive-favorites']`.
  - `admin` — Visible only when `isAdmin === true`; Export/Import/Restore toolbar + CRUD rows for all 5 sections.
  - `search` — Full search page exists (`searchPage()` / `bindSearchPage()`), though **no nav link points to it** (only reachable programmatically via `go('search')`).

---

## 6. Opening Animation Implementation

Implemented across [flow.js](file:///c:/xampp/htdocs/rkiv/flow.js#L17-L25), [telemetry.js](file:///c:/xampp/htdocs/rkiv/telemetry.js), [experience.css](file:///c:/xampp/htdocs/rkiv/experience.css#L8-L13), [motion-v2.css](file:///c:/xampp/htdocs/rkiv/motion-v2.css#L3-L6), [motion-v3.css](file:///c:/xampp/htdocs/rkiv/motion-v3.css#L4-L25), [technical.css](file:///c:/xampp/htdocs/rkiv/technical.css#L15-L25), and [liquid.css](file:///c:/xampp/htdocs/rkiv/liquid.css#L27-L32).

- **Trigger:** Called at the bottom of `flow.js` (`intro()`) on **every document load and refresh** (whether signed in or locked).
- **Reduced Motion:** Skips entirely when `matchMedia('(prefers-reduced-motion: reduce)').matches` is `true`.
- **DOM Structure (`.ark-intro`):**
  - `.intro-telemetry` (prepended by `window.mountIntroTelemetry()`): 40×40 SVG grid pattern, 60 edge ticks, corner crosshairs/brackets, 12 circuit traces with pulsing nodes, and vertical scan-line gradient sweep (`.telemetry-sweep`).
  - `.intro-grid-v2` (dot + crosshair radial-masked background grid).
  - `.intro-scan-v2` (subtle vertical scan band).
  - `.intro-meta` (`ARKIVE / SYSTEM` · `PRIVATE ARCHIVE`).
  - `.intro-core` (`.intro-orbit` hidden by `motion-v2.css`/`motion-v3.css`, `.intro-word` `ARKIVE<span>.</span>` with ochre dot settling to `-0.095em` tracking, `.intro-caption` `PERSONAL DIGITAL ARCHIVE`).
  - `.intro-foot` (`INITIALIZING`, `.intro-progress > b`, `.intro-percent` `000%`–`100%`).
- **Exact Timing:**
  - Percentage counter (`requestAnimationFrame`): `000%` → `100%` linearly over **`2100ms`**.
  - CSS progress bar (`progress-lock` in `technical.css`): `0%` → `95%` (at 70%) → `100%` over **`2350ms`**.
  - Exit class `.intro-out` applied at **`2100ms`** (`opacity: 0; clip-path: inset(0 0 100% 0)` over `0.65s`).
  - DOM removal (`clean()`): **`2800ms`**.
  - Pointer blocking: `liquid.css` sets `.ark-intro { pointer-events: auto }` so the overlay owns the viewport until removed.

---

## 7. Sign-In Implementation

Implemented in [config.js](file:///c:/xampp/htdocs/rkiv/config.js), [app.js](file:///c:/xampp/htdocs/rkiv/app.js#L4-L11), [app.js](file:///c:/xampp/htdocs/rkiv/app.js#L28), and [uiverse-ui.js](file:///c:/xampp/htdocs/rkiv/uiverse-ui.js#L34-L48).

- **Password source:** `window.ARKIVE_CONFIG.password` (default fallback `'arkive'` in `app.js`).
- **UI:** Editorial gateway displaying giant wordmark `ARKIVE.`, eyebrow `Access / 001`, tagline, and password form `#unlock` with `.send-btn` (`→`).
- **Unlock flow:** Exact plaintext equality check (`input.value === (cfg.password || 'arkive')`). On match, `activate()` sets `unlocked = true`, `isAdmin = true`, writes `sessionStorage.setItem('arkive-unlocked-v1', 'yes')`, sets `page = 'home'`, renders, and scrolls to top. On mismatch, shows `Incorrect password. Try again.` and selects the input.
- **Lock flow:** Clicking `Lock` removes `sessionStorage['arkive-unlocked-v1']`, sets `unlocked = false` and `isAdmin = false`, and transitions to `'home'` (which renders the gateway).
- **Security status:** Explicitly documented in `config.js`, `app.js`, and READMEs as a **local development convenience gate only**, not real authentication.

---

## 8. Page Transition Implementation

Implemented in [transitions.js](file:///c:/xampp/htdocs/rkiv/transitions.js), styled by [technical.css](file:///c:/xampp/htdocs/rkiv/technical.css#L1-L14) and [liquid.css](file:///c:/xampp/htdocs/rkiv/liquid.css#L28-L32).

- **Overlay element:** `.ark-transfer` (`z-index: 95000`, `position: fixed; inset: 0`).
- **Destination-specific symbols (`routeIcons`):** Custom inline SVG glyphs for `home`, `projects`, `project` (3D cube), `files`, `timeline`, `achievements`, `notes`, `favorites`, `admin`, and `search`.
- **Instrument artwork (`instrumentArt()`):** 600×600 SVG with 72 radial dial ticks, 12 traced spokes + endpoint nodes, segmented dashed concentric arcs, and outer crosshairs.
- **Exact Lifecycle & Timings:**
  - `0ms`: Previous pending route (if any) is committed immediately, timers cleared, previous curtain removed; new `.ark-transfer` appended (`tx-in` fade `0.18s`).
  - `750ms`: `commit()` runs (renders new route underneath the opaque curtain and runs optional post-route callback).
  - `1500ms`: Adds `.transfer-exit` (`ark-transfer-reveal` in `liquid.css`: `clip-path: inset(0)` → `inset(0 0 100% 0)` over `0.5s`).
  - `2000ms`: Ensures `commit()` ran, removes `.ark-transfer` from DOM.
  - Reduced motion: Calls `commit()` immediately with no overlay.
- **Error safety:** `commit()` is wrapped in `try/catch`, and stale timers are guarded by `routeMotion` token increment.

---

## 9. Project Data Structure

Defined in [app.js](file:///c:/xampp/htdocs/rkiv/app.js#L2-L3) and [app.js](file:///c:/xampp/htdocs/rkiv/app.js#L8).

```javascript
const sections = ['projects', 'files', 'timeline', 'achievements', 'notes'];
const seed = {
  projects: [
    { title: 'LIFELINE',   type: 'News aggregator',   description: 'A newsletter-style news archive bringing local, national and international stories together.', year: '2026' },
    { title: 'Pockety',    type: 'Finance workspace', description: 'A personal expense tracking and budgeting workspace.', year: '2026' },
    { title: 'DHISHAN',    type: 'Event registration',description: 'A college event registration and ticketing platform.', year: '2026' },
    { title: 'Gaming Hub', type: 'Business system',   description: 'A gaming café management and billing concept.', year: '2026' }
  ],
  files: [], timeline: [], achievements: [], notes: []
};
```

### Schema Validation Constraint
```javascript
function validate(d) {
  return d && sections.every(s =>
    Array.isArray(d[s]) && d[s].every(r =>
      r && typeof r.title === 'string' && Object.values(r).every(v => typeof v === 'string')
    )
  );
}
```
> **Critical for future Discovery System:** `validate()` currently **rejects any record containing non-string values** (booleans, numbers, arrays, nested objects). It must be updated before adding structured discovery metadata (e.g., `sources[]`, `manualOverrides[]`, `status`, timestamps, or draft/approval objects).

### Fields Actually Referenced Across Files
| Field | `editor()` form (`app.js`) | `caseStudy()` (`studio.js`) | `projectPage()` (`studio.js`) | Notes |
| :--- | :---: | :---: | :---: | :--- |
| `title` | Yes (required) | — | Yes | Also used as foreign key for `files[].project` and `favorites`. |
| `type` | Yes | — | Yes | Category label. |
| `year` | Yes | — | Yes | Year / date string. |
| `description` | Yes (textarea) | — | Yes | Autosized to content height by `experience.js`. |
| `problem` | Yes (projects) | Yes | Via `caseStudy` | Case study field. |
| `stack` | Yes (projects) | Yes | Via `caseStudy` | Case study field. |
| `challenges` | Yes (projects) | Yes | Via `caseStudy` | Case study field. |
| `milestones` | Yes (projects) | Yes | Via `caseStudy` | Case study field. |
| `repository` | Yes (projects) | **No** | Yes (`Repository ↗`) | Validated by `safeUrl()`. |
| `url` | Yes | — | Yes (`linkLabel ↗`) | External deployment/link URL; validated by `safeUrl()`. |
| `linkLabel` | Yes | — | Yes | Display label for `url`. |
| `project` | Yes (`files` only) | — | Filter match | Exact string match against `projects[].title`. |
| `solution` | **Missing** | **Yes** | Via `caseStudy` | Displayed if imported, **silently wiped on edit**. |
| `github` | **Missing** | **Yes** | Via `caseStudy` | Displayed if imported, **silently wiped on edit**. |

---

## 10. Storage Mechanism

100% browser-side Web Storage (no backend, no database, no IndexedDB, no cloud sync):

| Store | Key | Written By | Contents |
| :--- | :--- | :--- | :--- |
| `localStorage` | `arkive-archive-v1` | `app.js` `save()` | Full serialized `db` object (`projects`, `files`, `timeline`, `achievements`, `notes`). |
| `localStorage` | `arkive-recovery-v1` | `app.js` `save()` & `studio.js` `persist()` | Previous snapshot of `db` for one-step recovery (`Restore previous save`). |
| `localStorage` | `arkive-favorites` | `app.js` & `uiverse-ui.js` | JSON array of favorited project **titles** (not included in JSON export backup). |
| `localStorage` | `arkive-theme-v1` | `theme.js` | `'light'` or `'dark'`. |
| `localStorage` | `arkive-activity-v1` | `studio.js` `persist()` | Last 20 save events (`{ label, time }`). Written, **never displayed** because `dashboard()` is unused. |
| `localStorage` | `arkive-undo-v1` | `studio.js` `recordDeletion()` | Last deleted item `{ s, i, r }`. **Never written** because `recordDeletion()` is never called. |
| `localStorage` | `arkive-recent-v1` | `experience.js` | Last 8 opened keys (`projects:0`, `files:1`, etc.). Written, **never displayed**. |
| `sessionStorage` | `arkive-unlocked-v1` | `app.js` `activate()` | `'yes'` when unlocked (tab-scoped). |

Backup / Restore: `exportDb()` downloads `arkive-backup.json` (only `db`, excludes favorites/activity/theme); `importFile()` validates with the all-string schema check and replaces `db`.

---

## 11. Reusable Components & Uiverse Integration Status

### Built-in HTML Builders / Controls
- `nav()`, `foot()`, `hero()`, `cover()`, `cards()`, `overview()`, `homeCollections()`, `link()`, `btn()`, `modal()`, `editor()`, `loading()` in [app.js](file:///c:/xampp/htdocs/rkiv/app.js).
- `caseStudy()`, `quickView()`, `palette()`, `projectPage()` in [studio.js](file:///c:/xampp/htdocs/rkiv/studio.js).
- `.archive-map` connection rows in [experience.js](file:///c:/xampp/htdocs/rkiv/experience.js).
- `.ark-backtop` floating button in [flow.js](file:///c:/xampp/htdocs/rkiv/flow.js).

### Uiverse Component Audit (Actual Status in Baseline 05.6)
| Component | Creator / MIT Source | Template & CSS Present? | Actually Mounted in 05.6? |
| :--- | :--- | :---: | :--- |
| Heart interaction (`popular-puma-87`) | Priyanshu02020 | Yes (`uvTemplates.heart`, `.uv-heart`) | **Yes** — replaces `button[data-fav]` on project cards (`uiverse-ui.js`). |
| Animated loader (`ugly-skunk-66`) | Nawsome | Yes (`uvTemplates.loader`, `.uv-loader`) | **Yes** — mounted inside `#sync-indicator` during `persist()`. |
| Floating label input (`warm-eel-62`) | liyaxu123 | Yes (`uvTemplates.input`, `.uv-input`) | **Yes** — wraps `#password` and `#editform` inputs/textareas (`uiverse-ui.js`). |
| Theme toggle switch (`gentle-goat-72`) | cuzpq | Yes (`.arkive-theme-switch` in `theme.css`) | **Yes** — mounted in header by `theme.js`. |
| Back-to-top button (`afraid-falcon-17`) | vinodjangid07 | Yes (`.ark-backtop` in `flow.css` / `motion54.css`) | **Yes** — mounted globally by `flow.js`, centered bottom. |
| Delete bin button (`light-cobra-86`) | vinodjangid07 | Yes (`.ark-delete` in `motion54.css`) | **Yes** — shown in `#editform` when editing existing projects. |
| Hamburger checkbox (`unlucky-termite-68`) | Ali-Tahmazi99 | Yes (`uvTemplates.menu`, `.uv-menu`) | **No (unused)** — header uses custom `<button class="menu-toggle"><i><i><i></button>`. |
| Expandable card (`old-dingo-81`) | Praashoo7 | Yes (`uvTemplates.card`, `.uv-card`, weather PNGs) | **No (unused)** — Home uses native `<details class="archive-card">`. |
| Clean dark button (`pretty-fox-61`) | marcelodolza / mahiatlinux | Yes (`uvTemplates.send`, `.uv-send`) | **No (unused)** — editor uses custom `#editform .savebtn` sweep from `liquid.css`. |

---

## 12. Animation & Motion System

- **Palette & Tokens:** Warm paper `#f1eee7` / charcoal `#232323` (`data-theme="dark"` inverts them), archival ochre selection/accent `--marker: #d8a54b` / `--save-active: #c9a05a`.
- **Shared Easing:** `--ease: cubic-bezier(.22,1,.36,1)`, `--motion-ease` / `--motion-spring` / `--liquid-ease: cubic-bezier(.16,1,.3,1)`.
- **Major Motion:**
  - Opening reveal `.ark-intro` (`2800ms`, `flow.js` + `telemetry.js` + `technical.css` + `liquid.css`).
  - Destination transfer `.ark-transfer` (`2000ms`, `transitions.js` + `technical.css` + `liquid.css`).
- **Medium Motion:**
  - Scroll reveals `.motion-reveal` / `.motion-visible` via `IntersectionObserver` (`flow.js` + `motion54.css`).
  - Blurred modal backdrop & rising dialog (`liquid.css`).
  - Quick-view side drawer slide-in (`studio.css`).
  - Sibling-card focus blur isolation on hover (`liquid.css` overrides `motion54.css` & `flow.css`).
- **Micro-interactions:**
  - Liquid smooth wheel scrolling (`liquid.js`, damping `dt/75`, fine-pointer only).
  - Ochre text-selection `.marker-sweep` (`experience.js` + `experience.css`).
  - Nav dropdown blur isolation on hover/wheel (`uiverse.css` + `uiverse-ui.js`).
  - Floating per-letter input labels (`uiverse-ui.js` + `uiverse.css`).
  - `#editform .savebtn` horizontal ochre fill sweep (`liquid.css`).
- **Reduced Motion:** Checked in CSS (`@media (prefers-reduced-motion: reduce)`) and in JS (`flow.js`, `transitions.js`, `liquid.js`, `experience.js`, `studio.js`, `telemetry.js`).

---

## 13. Asset Organization

- **No external image, font, icon, or symbol directories exist.**
- **Fonts:** System fonts only (`Arial, Helvetica, sans-serif` and `ui-monospace, SFMono-Regular, Consolas, monospace`).
- **Icons & Graphics:** 100% inline SVG generated in JS (`transitions.js`, `telemetry.js`, `app.js`, `flow.js`, `uiverse-ui.js`).
- **Embedded Raster Images:** Base64-encoded weather PNGs exist inside the **unused** `uvTemplates.card` string in `uiverse-templates.js` (contributing most of that file's 21.5 KB size).

---

## 14. Local Development & Deployment Instructions

### Local Development
No build or install required. Use any of:
1. **Python HTTP server (recommended):**
   ```powershell
   python -m http.server 8765 --directory "c:\xampp\htdocs\rkiv"
   ```
   Open `http://localhost:8765/`.
2. **XAMPP Apache:** Start Apache in XAMPP Control Panel and open `http://localhost/rkiv/`. (Apache was **stopped** during this audit.)
3. **Direct `file://`:** Opening `index.html` directly works, but `localStorage` behavior differs across browsers and origins. Always export a backup JSON before moving origins/folders.

### Deployment
- As baseline 05.6 is purely static, it can be deployed as-is to any static host (Vercel static, Netlify, GitHub Pages, Apache/Nginx).
- **Important:** Do **not** deploy publicly with real/private data until client-side authentication (`config.js` plaintext password) and browser-only `localStorage` are replaced with proper server-side auth and storage.

---

## 15. Known Bugs (Verified in Source Code)

> Note: Browser testing was skipped per user request; these defects were confirmed directly through static inspection of the source files.

1. **Duplicate password label on gateway (`app.js:28` + `uiverse-ui.js:34-48`):** `app.js` renders `<label class="mono" for="password">Private access / Password</label>` above `input#password`, and `enhanceUI()` wraps that same input in `.uv-input` with a second floating label `"Password"`.
2. **Silent data loss on project edit (`app.js:39`, `studio.js:3-4`):** `editor()` saves `db[s][i] = v` where `v` contains only form fields, overwriting the entire object. Fields like `solution` and `github` (read by `caseStudy()`) or any future imported/discovery metadata are wiped on save.
3. **Favorites break on project rename/delete (`app.js:24-25`, `app.js:31`, `app.js:39`):**
   - `favKey(p)` uses `p.title`. Renaming a project updates `db.files`, but **never updates `arkive-favorites`**.
   - On `page === 'favorites'`, `favorites().length ? cards(true) : ...` checks raw localStorage array length rather than matching projects — if favorited projects were renamed or deleted, it renders an empty grid instead of `"No favorites yet."`.
4. **Opening progress bar & percentage desync (`flow.js:22-23` vs `technical.css:24-25`):** JS counter runs linearly `000%`–`100%` over `2100ms`, while CSS `progress-lock` scales `0→0.95→1` over `2350ms`.
5. **Four `render()` calls on initial load (`app.js:53`, `studio.js:45`, `experience.js:15`, `flow.js:28`):** Each module wraps `render()` and immediately invokes it again.
6. **Dual `selectionchange` handlers with wasted DOM work (`studio.js:43` + `experience.js:9`):** `studio.js` still queries `getClientRects()` and appends `.selection-glint` elements on every text selection even though `experience.css:20` hides `.selection-glint` with `display:none!important`.
7. **Unused dead functions & storage writes (`studio.js:19-24`, `experience.js:12`):** `recordDeletion()` and `dashboard()` are never called (`arkive-undo-v1` never populated; `arkive-activity-v1` and `arkive-recent-v1` written but never shown).
8. **Out-of-head stylesheets (`index.html`):** `flow.css`, `motion54.css`, and `liquid.css` are placed inside `<body>` after `<script>` tags rather than in `<head>`, risking brief FOUC.
9. **3D tilt CSS vars never populated (`polish.css:67-68`):** References `--tilt-x`, `--tilt-y`, `--par-x`, `--par-y`, which have no JS setter in 05.6.
10. **Inconsistent version & brand strings:** Handover baseline is `RKIVE 05.6`, while code still displays `ARKIVE`, footer says `Phase 04.3 · Local edition`, READMEs stop at `04.6`, `flow.js:1` says `05.4`, and `liquid.css:1` says `05.5`.
11. **`repository` vs `github` field split (`app.js:39` vs `studio.js:4`):** Editor saves `repository`; `caseStudy()` checks `p.github`; `projectPage()` renders `p.repository`.

---

## 16. Existing Limitations

- **No backend / API / database / cloud sync.** All state lives in one browser's `localStorage`.
- **No real security boundary.** Password lives in plaintext in `config.js` and `app.js` fallback.
- **No History API / URL routing.** Refresh resets to `home`; Back/Forward exits the app.
- **`validate()` restricts all record values to `string`.** Blocks nested arrays/objects/booleans needed for discovery metadata.
- **Stacked CSS override architecture** across 12 stylesheets with heavy `!important` usage and unused legacy transition classes (`.route-curtain`, `.ark-route-v2`, `.ark-route-v3`, `.ark-cinema`).
- **No version control (`.git`)** initialized in `c:\xampp\htdocs\rkiv`.
- **No automated test suite or live browser verification** (skipped for this baseline audit).
- **Hidden scrollbars globally** (`*{scrollbar-width:none}` in `theme.css`) reduce discoverability inside scrollable modals/menus.

---

## 17. Features Already Implemented (Verified in Source)

- Architectural opening reveal on **every** load & refresh (`flow.js` + `telemetry.js`), with grid, scanning sweep, drafting telemetry SVG, wordmark lock, progress bar, and percentage counter.
- Client-side password gateway (`config.js` + `app.js`) with tab-scoped `sessionStorage` unlock and Lock action.
- Symbol-based 2-second destination transitions with radial instrument SVG (`transitions.js`).
- Light / dark monochrome + archival ochre theme switcher persisted in `localStorage` (`theme.js` + `theme.css`).
- Smooth damped wheel scrolling on fine-pointer desktops (`liquid.js`).
- Scroll-triggered reveal animations via `IntersectionObserver` (`flow.js` + `motion54.css`).
- Sibling-card focus blur isolation on hover (`liquid.css`).
- Home expandable Archive Overview (`<details class="archive-card">`).
- 5 archive sections (`projects`, `files`, `timeline`, `achievements`, `notes`) with full local CRUD via Admin Studio modal editor.
- Project detail page (`projectPage()`) with case study fields, links, and associated `files` list.
- Favorites heart control (Uiverse `popular-puma-87`) & Favorites filter view.
- Quick-view side drawer (`quickView()`) via `↗` button on cards/rows.
- Command palette (`Ctrl+K` / `Cmd+K`, `studio.js`).
- Instant home search with multi-term scoring, NFKD normalization, single-edit typo tolerance, filter chips, and live project card reordering (`home-search.js`).
- Archive connections graph on Home (`experience.js` `.archive-map`).
- Ochre text-selection marker sweep (`experience.js`).
- Centered expandable back-to-top button (`flow.js` + `motion54.css`).
- JSON backup export, validated import, and one-step previous-save recovery (`app.js`).
- Safe URL protocol validation (`safeUrl()`) and HTML escaping (`esc()`).
- Reduced-motion support across CSS and JS.

---

## 18. Features Discussed But Not Yet Implemented

- **Rebrand from `ARKIVE` → `RKIVE`** (titles, wordmarks, intro copy, transition labels, config/storage keys, footer, backup filename).
- **Project Discovery System** (GitHub, Vercel, Google Drive separate discovery providers).
- **Automatic metadata extraction & draft profile generation.**
- **Approval Inbox** (review, edit, approve/publish, reject drafts before appearing in main archive).
- **Manual-edit preservation** (separate imported metadata from owner-edited fields so re-syncs never overwrite manual changes).
- **Duplicate prevention / multi-source association** (link GitHub repo + Vercel deployment + Drive docs to one project record).
- **Server-side authentication & persistent backend storage** (replace plaintext `config.js` gate and browser-only `localStorage`).
- **URL hash / History API routing** (enable browser Back/Forward and deep links).
- **Unused Uiverse integrations** (`unlucky-termite-68` menu checkbox, `old-dingo-81` adapted card, `pretty-fox-61` dark button) if desired.
- **Git repository initialization** & clean baseline commit.
- **Full browser verification** across desktop and mobile viewports.

---

## 19. Post-Baseline Changelog (Git Managed)

Following commit `33bae38` (`baseline: ARKIVE 05.6 untouched + PROJECT_HANDOVER.md`), the following approved changes were implemented while preserving the exact `05.6` visual identity, opening reveal, symbol-based transitions, card hover blur isolation, and liquid scrolling:

### A. Brand Shift: `ARKIVE` → `RKIV`
- Updated `<title>`, `.brand` (`RKIV.`), gateway wordmark (`RKIV.`), opening reveal (`RKIV / SYSTEM`, `RKIV.`), transition header (`RKIV / TRANSFER`), footer (`RKIV / Personal digital archive · Phase 05.6 · RKIV edition`), backup export filename (`rkiv-backup.json`), and validation alerts.
- Added transparent `localStorage`/`sessionStorage` migration from legacy `arkive-*` keys to `rkiv-*` keys (`migrateStorageKey()`) so existing browser data is never lost.
- Preserved the existing development password in `config.js` (`window.RKIV_CONFIG`, fallback `'arkive'`) per handover guidance.

### B. Baseline Bug Fixes
1. Removed duplicate password label on the sign-in screen ([app.js](file:///c:/xampp/htdocs/rkiv/app.js), [uiverse-ui.js](file:///c:/xampp/htdocs/rkiv/uiverse-ui.js)).
2. Changed `editor()` to merge `{ ...r, ...v }` instead of overwriting records, preserving `solution`, `github`, `sources`, `imported`, `manualFields`, and future metadata.
3. Added `solution` to the project editor and reconciled `repository` / `github` display in [studio.js](file:///c:/xampp/htdocs/rkiv/studio.js).
4. Assigned stable `id` values to all projects (`ensureProjectIds()`) and migrated favorites to key by `p.id` instead of `p.title`, fixing rename/delete regressions and empty favorites grid rendering.
5. Synchronized the opening progress bar (`technical.css` `2.1s`) with `flow.js`'s percentage counter using the exact `0→95%→100%` piecewise curve.
6. Eliminated 3 redundant boot `render()` calls (`flow.js` now triggers the single final `render()` + `intro()`).
7. Removed dead `.selection-glint` `selectionchange` DOM churn in [studio.js](file:///c:/xampp/htdocs/rkiv/studio.js) (ochre `.marker-sweep` remains active).
8. Wired `recordDeletion()` into project and section deletes and exposed `Undo last deletion ↶` in Admin Studio toolbar.
9. Moved `flow.css`, `motion54.css`, and `liquid.css` into `<head>` in [index.html](file:///c:/xampp/htdocs/rkiv/index.html) (preserving exact cascade order) to prevent FOUC.

### C. Project Discovery System & Approval Inbox ([discovery.js](file:///c:/xampp/htdocs/rkiv/discovery.js), [discovery.css](file:///c:/xampp/htdocs/rkiv/discovery.css))
- **Separate Discovery Providers:** GitHub (public username or optional read-only token, fetches languages/topics/README), Vercel (deployments, live URLs, frameworks, linked repo), Google Drive (API v3 with `drive.readonly` OAuth token), plus offline **JSON manifest import**.
- **Security:** API tokens live strictly in `sessionStorage` only — never hardcoded, never logged, never stored in `localStorage`, never exported in JSON backups, and automatically cleared on **Lock**.
- **Draft / Approval Workflow:** New discoveries enter `db.projects` with `status: 'draft'` and appear only in the new **Inbox** route (with `inbox` transition symbol in [transitions.js](file:///c:/xampp/htdocs/rkiv/transitions.js)). Main archive views (`home`, `projects`, `favorites`, `archive-map`, search, command palette) show only `approved` entries.
- **Duplicate Prevention & Multi-Source Association:** Matches candidates by `(provider, externalId)` → normalized GitHub `repoKey` → normalized URL → title slug, merging multiple sources (e.g., GitHub + Vercel) into a single project record's `sources[]`.
- **Manual-Edit Preservation:** Any field edited by the owner in `editor()` is recorded in `manualFields[]`; future syncs and single-project metadata refreshes update the separate `imported` snapshot without ever overwriting owner-edited fields.
- **Rejection Suppression:** Rejecting a draft records its source signatures in `db.rejected` so it does not reappear on future syncs; owners can allow items again from the **Rejected** tab.
- **Missing Metadata Honesty:** Unextracted fields stay empty and are surfaced in `needsReview[]`; nothing is invented.
- **Backward-Compatible Validation:** `validate()` continues to accept legacy pure-string `05.6` backups while validating the new structured project fields (`sources[]`, `imported{}`, `manualFields[]`, `needsReview[]`, `languages[]`, `frameworks[]`, `topics[]`, `rejected[]`).

### D. Phase 05.6 Extensions (Timeline History, Share Target, Public Split & Server Proxy)
- **In-App Project Timelines & Changelog Feed ([app.js](file:///c:/xampp/htdocs/rkiv/app.js), [studio.js](file:///c:/xampp/htdocs/rkiv/studio.js), [discovery.js](file:///c:/xampp/htdocs/rkiv/discovery.js)):**
  - `timeline` entries now accept a `project` field (cascading on project rename) and render chronologically alongside synced GitHub commits & releases under **Development history** on each project detail page (`Sync GitHub history ↻`).
- **Quick Capture & Android PWA `share_target` ([manifest.json](file:///c:/xampp/htdocs/rkiv/manifest.json), [sw.js](file:///c:/xampp/htdocs/rkiv/sw.js), [discovery.js](file:///c:/xampp/htdocs/rkiv/discovery.js)):**
  - Registered `share_target` (`GET /?share-target=1`) so links shared from mobile Chrome auto-classify (GitHub / Vercel / Drive) and land in the Approval Inbox as drafts (queuing safely across sign-in if locked), plus an inline Quick Capture URL bar in Inbox.
- **Public Showcase vs. Private Archive Split ([app.js](file:///c:/xampp/htdocs/rkiv/app.js), [studio.js](file:///c:/xampp/htdocs/rkiv/studio.js), [discovery.css](file:///c:/xampp/htdocs/rkiv/discovery.css)):**
  - Added per-project `visibility: 'private' | 'public'` (default `'private'`), one-click visibility toggles in Admin Studio, `Preview public` mode, and read-only Public Showcase rendering at `/` when any project is marked `public`.
- **30-Day Persistent Auth & Mobile Back-Swipe Guard ([app.js](file:///c:/xampp/htdocs/rkiv/app.js), [theme.css](file:///c:/xampp/htdocs/rkiv/theme.css)):**
  - Sliding 30-day session persistence (`rkiv-auth-v1`) paired with History API routing (`#home`, `#projects`, `#project:<id>`, etc.), modal back-close, and double-swipe exit guard on Home.
- **Server-Side Discovery Proxy ([api/](file:///c:/xampp/htdocs/rkiv/api)) & Vercel Env Vars:**
  - Added zero-dependency Node.js Serverless Functions: `/api/auth`, `/api/discover/status`, `/api/discover/github`, `/api/discover/github-history`, `/api/discover/vercel`, and `/api/discover/drive` protected by HMAC-signed 30-day `HttpOnly` session cookies.
  - **Recommended Vercel Environment Variables:**
    - `RKIV_PASSWORD` — Authorizes server-side sign-in and all `/api/discover/*` endpoints (overrides `config.js` when set on Vercel).
    - `RKIV_SESSION_SECRET` — Optional HMAC secret for signing session cookies (defaults to `RKIV_PASSWORD`).
    - `GITHUB_TOKEN`, `GITHUB_USERNAME` — Enables one-tap GitHub repo & commit/release history sync.
    - `VERCEL_TOKEN`, `VERCEL_TEAM_ID` — Enables one-tap Vercel deployment sync.
    - `GOOGLE_DRIVE_TOKEN` (or `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET` + `GOOGLE_REFRESH_TOKEN`), `GOOGLE_DRIVE_FOLDER_ID` — Enables one-tap Google Drive sync.
