# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

The marketing site for `applexium.com` — a Moldovan software company. It is a **static-generated React site**: Vite + React 19 + `vite-react-ssg` (route-level static rendering, no server at runtime), Vitest for tests, TypeScript throughout. No custom backend. Hosted on GitHub Pages, deployed via a GitHub Actions workflow (not a manual `git push`-and-wait like the old site).

- Repo: `github.com/NickGr24/applexium`
- Hosting: GitHub Pages with custom domain via `dist/CNAME` (copied from `public/CNAME` at build time) — `applexium.com`
- Deploy: `.github/workflows/deploy.yml` runs on every push to `main` — `npm ci && npm test && npm run build`, then uploads `dist/` as a Pages artifact. **GitHub → Settings → Pages → Source must be set to "GitHub Actions"**, not "Deploy from a branch" — the old static-site setup pointed at `main` directly, and that mode ignores this workflow entirely.
- **TEMPORARY (2026-08-09): Actions are locked by a GitHub billing issue**, so Pages currently deploys from the **`gh-pages` branch** (legacy mode), which holds a built `dist/` snapshot plus `.nojekyll`. Until billing is fixed: to deploy, run `npm run build`, copy `dist/` contents onto the `gh-pages` branch, commit, push. A push to `main` alone does NOT update the live site right now. Once billing is resolved: switch Pages → Source back to "GitHub Actions" and delete this paragraph and the `gh-pages` branch. Warning that caused an outage: in branch mode Pages needs `CNAME` at the published root — publishing raw `main` (where CNAME lives in `public/`) detached the applexium.com domain.
- **Cloudflare Pages is prepared but not yet live (2026-09-04):** `wrangler.jsonc` + `public/_headers` + `npm run deploy` (direct upload via wrangler) are in the repo. Going live needs the owner to move applexium.com's nameservers from Hostinger (`dns-parking.com`) to Cloudflare, run `npx wrangler login` once, create the `applexium` Pages project and attach the domain — a non-Cloudflare zone cannot CNAME to a Pages project (Cloudflare error 1001). Until then, the gh-pages flow above still deploys production.
- **TEMPORARY (2026-09-04): the working copy lives in `~/Desktop`, which iCloud Drive syncs and evicts.** Evicted ("dataless") files hang `vite build` in `fs.copyFileSync` and make `node_modules` reads return empty modules. `node_modules` is therefore a symlink to `~/.cache/applexium-deps/node_modules` (installed from the same lockfile); run `npm ci` **there**, not here, and check `find . -flags +dataless | wc -l` if a build stalls (`brctl download <path>` re-fetches). The real fix is moving the repo out of `~/Desktop`; delete this paragraph and the symlink when that happens. **Observed 2026-12-13:** switching branches here (`git checkout main` after a large commit) made iCloud re-create every file the checkout touched as an evicted duplicate named `<name> 2.<ext>` — 312 of them, untracked, and `dist/` picked up the same. Check `git status` after any checkout, delete duplicates whose original is tracked, and build for a deploy from the mirror in `~/.cache/applexium-build`, not from this folder's `dist/`. **Observed 2026-09-19:** the symlink was gone — `node_modules` was a real directory again with ~1.9k evicted files, `~/.cache/applexium-deps` was empty, and ~1000 loose objects under `.git` plus ~100 files under `src/`/`public/` were evicted too, so `git status` and `grep -r` hung as well. What worked: `find . -path ./node_modules -prune -o -flags +dataless -print0 | xargs -0 -n 1 brctl download` (one path per call; takes minutes, poll until the count is 0), and running `npm ci && npm test && npm run build` from an rsync mirror of the sources at `~/.cache/applexium-build` instead of here.
- This replaced an earlier plain-HTML/CSS/JS static site (Python-generated `/en/`, hand-written `style.css`/`script.js`). That version now lives only in git history (see the redesign's plan/spec under `docs/superpowers/`), not in this tree.

## Common workflows

```bash
npm install       # once, or after package.json changes
npm run dev        # Vite dev server with HMR
npm run build       # production build — see "What build does" below
npm test          # Vitest, single run (no watch)
npm run preview      # serve the built dist/ locally, close to production
```

There is no separate lint step; `tsc` type-checking happens implicitly through Vite/your editor, not as its own `npm` script — run `npx tsc --noEmit` by hand when you want a standalone check.

### What `npm run build` does

`vite-react-ssg build` is only the first of six steps chained in the `build` script:

```
vite-react-ssg build  →  scripts/fix-preload.mjs  →  scripts/inline-css.mjs  →  scripts/defer-entry.mjs  →  scripts/gen-sitemap.mjs  →  scripts/verify-dist.mjs
```

1. **`vite-react-ssg build`** renders every route in `src/routes.tsx` to static HTML under `dist/`, using `ssgOptions.dirStyle: 'flat'` (`vite.config.ts`) — RO pages land at `dist/<slug>.html`, EN pages at `dist/en/<slug>.html` (EN home is the exception: `dist/en.html`, no `en/` segment for an empty slug).
2. **`scripts/fix-preload.mjs`** rewrites the `<link rel="modulepreload">` / `<link rel="stylesheet">` tags vite-react-ssg emits. Its own file header explains why: vite-react-ssg's asset collector walks Rollup's `dynamicImports` (every `import()` call *syntactically present*, not just the ones that actually run for a given page), which over-preloads legal-page content chunks and the lazy WebGL scene chunks on pages that never touch them. Read that file before changing anything about `React.lazy()` boundaries — it silently stops working if a lazy import moves without this table being updated.
3. **`scripts/inline-css.mjs`** inlines each page's stylesheets into one `<style>` and drops the `<link rel="stylesheet">` tags (the `.css` files still ship: client-side navigation loads other routes' CSS through Vite's preload helper, and a one-line script adds `disabled` marker links so hydration doesn't re-download what is already inline). **This, together with `Seo.tsx` deliberately NOT preloading a font, is what holds mobile Lighthouse at 99–100 instead of 88–92** — read the header of that script before touching either half. The mechanism is counter-intuitive: Lighthouse/PSI record when the first paint was *observed* and charge every script evaluated before it to FCP and LCP; if the document can't render the instant its HTML arrives (a stylesheet one round trip away, or a font preload's short render hold), Lighthouse's Chrome skips that first frame and paints a full second later, after all the JS. Locally this never reproduces (assets arrive in ~2ms) — to measure, serve `dist/` with production latency (230ms HTML, 45ms assets, HTTP/2) and run Lighthouse 3–4 times; a single run proves nothing, the same build scored 89 and 100 back to back before the fix.
4. **`scripts/defer-entry.mjs`** (2026-12) makes every page paint first and load the app second: `<link rel="modulepreload">` becomes the inert `rel="modulepreload-after-paint"`, the module entry becomes `<script type="text/plain" data-entry data-src>`, and a small inline activator turns both live two animation frames after the document is on screen (immediately in a hidden tab, 1.5 s fallback). It is the same Lighthouse mechanism as step 3 from the other side: with the HTML and its inline CSS arriving together, the ~200 KB of app JS used to arrive ~50 ms later and get evaluated before Chrome had presented the first frame, so it was charged to FCP/LCP. The file header has the measurements. Nothing in the page may depend on the app having run for its first frame — the server HTML is the settled state (see "Design language").
5. **`scripts/gen-sitemap.mjs`** writes `dist/sitemap.xml` from `src/site/pages.json` and copies `dist/en.html` → `dist/en/index.html` (GitHub Pages needs a real `index.html` for the `/en/` directory URL).
6. **`scripts/verify-dist.mjs`** is the guard: it asserts a list of invariants across all rendered pages (no `<link rel="stylesheet">` and no font/style preload in any page, no live `modulepreload` or module entry — exactly one deferred entry and one activator, the CSS marker script matching the inlined files, hreflang completeness, JSON-LD present, canonical present, RO/EN stylesheet-link parity, no lazy scene chunk ever modulepreloaded, legal pages preload exactly their own content chunk, sitemap excludes `/projects`, `dist/en/index.html` byte-identical to `dist/en.html`, etc.) and **exits non-zero, printing every violation**, if any fail.

**If `verify-dist` fails the build, that is a real regression — do not weaken or delete its checks to make the build pass.** It exists specifically because these are the classes of bug that are invisible by eyeballing one page (an EN/RO asymmetry, a missing hreflang tag, an accidentally-eager WebGL scene chunk) and only show up in production analytics or Lighthouse weeks later. If a check legitimately needs to change — a new page type, a new legal id — update the check's logic to match the new *intended* invariant, and say so in the commit; don't just remove the assertion.

CI (`.github/workflows/deploy.yml`) runs `npm test` before `npm run build`, so a broken test or a broken invariant both block deploy.

## Site structure (`src/`)

```
src/
  routes.tsx           Builds RouteRecord[] for vite-react-ssg from site/pages.json,
                        once per language prefix ('' for RO, 'en' for EN)
  main.tsx              Client entry (hydration)
  site/
    pages.json          The page manifest — id, slug, inSitemap. Single source of
                         truth for routing, sitemap generation, and verify-dist.
                         Add a page here first, then wire routes.tsx + pageMeta.
    meta.ts              Per-page <title>/<meta description>, both languages, keyed
                         by pages.json's `id`. tests/meta.test.ts enforces every
                         page has both languages, descriptions of 100–128 chars
                         (SERP snippet ~920px) and titles of 25–60 chars.
    jsonld.ts            JSON-LD factories (Organization, WebSite, SoftwareApplication,
                          Person, ContactPage, WebPage, BreadcrumbList, LegalPage's own type)
  i18n/
    index.ts             t(lang, key), useLang() (reads /en prefix from the route),
                          localePath(lang, slug). Duplicated (by necessity, see below)
                          in scripts/gen-sitemap.mjs and scripts/verify-dist.mjs.
    ro.json / en.json     Flat-nested string dictionaries. tests/i18n.test.ts enforces
                          identical key sets and no empty strings — CI fails otherwise.
  components/            Seo, Nav, Footer, CookieNotice, EmmiWidget, Cursor, SoundToggle,
                          and the design system's primitives: Title, Room, Pill, Arch,
                          Corridor, Faq, StatCount, RevealText
  motion/                gsap.ts (the ONLY place GSAP/ScrollTrigger are imported from),
                          ease.ts, LenisProvider, PageTransition, firstLoad.ts, stage.ts, sound.ts,
                          hooks: useReducedMotion, useScrollVar, usePointerVars,
                          useMagnetic, useLean, useNearViewport, useMedia
  scenes/                graphicsTier, SceneSlot, and four OGL scenes as
                          *Background/*Band + lazy *Canvas pairs
  styles/                tokens.css (palette, type scale, the one easing curve),
                          global.css, fonts.css, components.css, layout.css
  layouts/                SiteLayout (nav/footer/Lenis/transitions/cursor/sound shell),
                          LegalLayout (legal-page chrome with a server-rendered contents list)
  pages/                  One file/folder per route: Home (+ home/*), Team, Projects,
                          Contacts, Trust (incredere), NotFound (404), cases/CasePage
                          (three case studies, parameterised by id like the legal
                          pages; SiteWindow shows a client site's real captures),
                          product/{legalia,precedentia,emmi} over a shared ProductPage,
                          profile/{...} over a shared Profile, legal/
  site/media.ts           Typed access to public/media/manifest.json — the real product
                          and client-site captures. `mediaImg(item, sizes)` gives an
                          <img> its small (`-sm.webp`) and full variants; use it for
                          every capture.
  site/cases.ts           Case-study facts (year, link, logo) and the parts that must
                          never be invented: `metrics` and `testimonial` stay empty
                          until the client supplies them; CasePage hides those
                          sections while empty. Copy lives in i18n under cases.*.
  site/testimonials.ts    Home-page testimonials, empty until real quotes exist.
  site/company.ts         Legal identity (SCALELAW SOLUTIONS SRL, IDNO) shown in the
                          footer of every page; verify-dist asserts the IDNO.
```

### Routing model — `pages.json` is the manifest, not `routes.tsx`

`src/site/pages.json` is the **single list of pages**: `{ id, slug, inSitemap }`. `routes.tsx`, `scripts/gen-sitemap.mjs`, and `scripts/verify-dist.mjs` all read it and derive their own view (route table, sitemap entries, per-page dist file paths) instead of hand-listing pages three times. **Adding a page means adding it to `pages.json` first**, then:
- a component in `componentFor` (routes.tsx) — or, for a legal page, adding the id to `LEGAL_IDS` and a `content/<id>.ro.tsx` / `content/<id>.en.tsx` pair
- an entry in `pageMeta` (`site/meta.ts`) for both languages (tests/meta.test.ts will fail otherwise)
- an `ENTRY_FOR_ID` mapping in `scripts/fix-preload.mjs` pointing at that page's route module

`localePath(lang, slug)` in `src/i18n/index.ts` is the canonical URL-shape function (`/`, `/en`, `/team`, `/en/team`, ...). It is **duplicated, not imported**, inside `scripts/gen-sitemap.mjs` and `scripts/verify-dist.mjs` — those run under plain Node outside Vite's module graph, so they can't import a `.ts` file that itself imports `react-router-dom`. If you ever change `localePath`'s logic, update all three copies; nothing enforces they stay in sync except discipline and `verify-dist`'s own end-to-end checks.

### i18n — Romanian and English, both hand-maintained

Unlike the old site (RO source + generated `/en/`), **both `src/i18n/ro.json` and `src/i18n/en.json` are hand-written dictionaries**, and every product/legal/profile page's copy comes from `t(lang, 'some.key')` calls, not from `data-en` attributes. **Adding any new user-facing string means adding it to both files** — `tests/i18n.test.ts` asserts the two files have identical (sorted) flattened key sets and fails the whole test suite (and therefore CI) if they diverge. There is no partial-translation fallback at runtime: `t()` throws if a key is missing for the requested language.

`useLang()` derives the active language purely from the URL (`/en` or `/en/...` prefix) — there is no `localStorage` toggle, no client-side re-render of Romanian into English. Switching language is a real navigation to a different route (see `Nav.tsx`'s language switcher), which is what lets `vite-react-ssg` pre-render each language's page independently at build time.

### SEO — one `<Seo>` per page

Every route component renders `<Seo page="<pages.json id>" lang={lang} jsonLd={[...]} />` near the top of its JSX. `Seo.tsx` looks up `pageMeta[page][lang]` and emits `<title>`, description, canonical, the full `ro`/`en`/`x-default` hreflang set, OG/Twitter tags, and the JSON-LD scripts passed in — via `vite-react-ssg`'s `<Head>`, which is what actually gets baked into the static HTML `<head>`. **A new page without a `<Seo>` call will still build, but `verify-dist` will fail it** (missing hreflang/canonical/JSON-LD checks run against every page in `pages.json`, regardless of whether the route renders `<Seo>`).

`/projects` is in the sitemap (it is the portfolio index, linked from the nav and the home page) and `verify-dist.mjs` asserts it is there; the only page with `inSitemap: false` is the 404, which `verify-dist` asserts is absent.

## Design language — Colonadă in the Noapte palette (2026-12 redesign)

The whole site is one world: a colonnade of arches at night. `src/styles/tokens.css` is the single palette ("Noapte": a deep navy wall lit by the brand's blue; no light scheme, no palette switch), type scale and easing curve. Read its header before adding a colour — role names keep the role, not the lightness (`--ink` is the LIGHT text colour).

- **Primitives before page CSS.** `Title` (a heading that enters once, by `mode`), `Room` (a section), `Pill` (+ `Arrow`/`ArrowSwap`), `Arch`/`ArchWindow`/`Sill` (the arch shape, as a window onto a scene or a capture), `Corridor` (the home hero's CSS-3D walk through the arches), `Faq`, `StatCount`, `RevealText`. Each has a doc comment with its props. Page stylesheets only lay these out.
- **The settled state is the default; motion is added by script.** Server HTML, no-JS visitors and reduced motion all get the finished, in-flow page. React adds `.is-armed` (or a GSAP start state) only when motion is allowed. This is also what lets `scripts/defer-entry.mjs` paint before the app loads, and why the dev server is not a test of first paint — it serves no SSR HTML; check still/no-JS states on a build. `motion/firstLoad.ts` decides whether something the visitor is already looking at at hydration may animate (it may not).
- **Type: one sentence, one typeface.** Switzer (400/500) sets every heading, title, label and paragraph. Boska ExtraLight Italic (`.display-serif`) is only ever a WHOLE standalone element: a product name set giant, a person's name on their profile, a large numeral. Never one word of a sentence in the serif, never a coloured or italic last word. This is an explicit owner rule against stock "AI-made" design devices; the same rule excludes tracked-uppercase eyebrows over headings, gradient text, sparkle icons, emoji, a pill badge above the hero, rows of identical icon cards, and copy built on dash asides, "not just X but Y", rule-of-three filler or question headings (FAQ excepted).
- **Real product pictures, not illustrations.** Product and client-site visuals are real captures listed in `public/media/manifest.json` and read through `src/site/media.ts` (`mediaImg` supplies the small variant for phones). Emmi dashboard captures come from the demo organisation only and never show conversations, leads, calls or settings. Figures in copy are the verified ones (see `concepts/research/REPORT.md`, an internal fact-check that is gitignored because this repository is public — it exists only in the owner's working copy); do not round them up.
- **Sound is opt-in and synthesised.** `components/SoundToggle.tsx` + `motion/sound.ts`: a Web Audio ambience, no audio file, nothing created before the visitor's first press (`tests/sound.test.tsx`), its chunk never preloaded (`verify-dist`).

### WebGL scenes — `SceneSlot`, `graphicsTier`, always with a poster

`src/scenes/graphicsTier.ts` picks `'static' | 'lite' | 'high'` once per mount, based on `prefers-reduced-motion`, WebGL2 support, pointer coarseness, core count, and `navigator.deviceMemory` where available. Every scene mounts through `SceneSlot.tsx` (read its doc comment): a `*Background`/`*Band` wrapper that is statically imported and SSR-safe, plus a `*Canvas` it `React.lazy()`-imports only once the `'static'` tier is ruled out, the slot is near the viewport, **and** `window.load` plus an idle moment have passed. The slot unmounts the canvas again when it leaves the viewport margin, so only the scene being looked at holds a GL context (two during a hand-over) — pinned by `tests/scenes.test.tsx` and `tests/windows.test.tsx`. The wrapper always renders `poster` (a CSS sky, `.sky sky--*`) as a permanently-mounted base layer under the canvas. **Every scene call site must supply a `poster`** — it is the entire visual for SSR, reduced-motion visitors, no-WebGL2 devices, and the gap before the first WebGL frame.

All four scenes are OGL, a few KB each: `IridescenceCanvas` (Legalia's sky, the home hero and final room), `ThreadsCanvas` (Emmi), `GalaxyRBCanvas` (Precedentia), `CircularGalleryCanvas` (the bending portfolio band on the home page). three.js / R3F are no longer dependencies; don't bring them back for one effect. `SceneSlot`'s `lite` prop decides what phones and low-end machines get: a cheaper canvas (default) or the poster only.

One pitfall the 2026-09 perf audit found is still guarded: **OGL scene effect dependencies rebuild the WebGL context.** The `*Canvas` main effect (ported from React Bits) lists every prop, including `dpr`, as a dependency. A default array prop written inline (`focal = [0.5, 0.5]`) or a `dpr` that changes per render tears the context down on every re-render, including the `paused` toggles the wrapper sends on scroll. Defaults live in module constants (colours in `src/site/palette.ts`); never vary a mounted canvas's props from a parent.

### Legal pages — `docs/*.docx` is the source of truth, content is ported mechanically

`src/pages/legal/content/<id>.{ro,en}.tsx` (12 files, one per legal id × language) hold the actual legal text as JSX, ported **mechanically** from the old site's HTML (`class`→`className`, tags closed, inline `style` strings turned into objects) — the text itself is verbatim from the `docs/*.docx` files, not reworded. **Do not edit legal copy directly in the `.tsx` files.** To change legal content: edit the relevant `docs/*.docx`, then re-port the changed text into both the `.ro.tsx` and (translated) `.en.tsx` files by hand, keeping the same mechanical-conversion discipline. `LegalPage.tsx` is the one shared shell (hero, version stamp, icon) all six ids render through — see its own doc comment for why the content is resolved as a single route-level `React.lazy()` per `(id, lang)` (`routes.tsx`'s `legalComponent`) rather than a nested `Suspense` inside `LegalPage` itself: the nested version silently dropped legal text from the static, no-JS HTML output on 5 of 6 pages.

## Motion conventions

- **One easing curve everywhere.** `--ease: cubic-bezier(0.22, 1, 0.36, 1)` (`tokens.css`) for CSS transitions; `src/motion/ease.ts`'s `easeOut` is the same curve as a GSAP-compatible `(t) => number` function, sampled from the identical bezier control points. Every GSAP tween in this app should use it — don't hand-roll a different curve for a "just this once" animation. Import GSAP and ScrollTrigger only from `src/motion/gsap.ts`.
- **Scroll-driven motion is a CSS variable, not a tween per element.** `useScrollVar('--p', { start, end })` writes a 0..1 progress onto a section; the stylesheet does the rest with `calc()`. `usePointerVars` does the same for the pointer. Prefer these to new ScrollTrigger instances.
- **No GSAP `pin` on full-viewport stages — use CSS `position: sticky`.** The home corridor, the home product windows and Precedentia's search sequence are sticky stages under a tall track, driven by scroll progress without `pin`. A GSAP pin toggles `position: fixed` at both ends of the track and Chrome's layout-instability API counts each toggle as a full-viewport shift: the 2026-09 audit measured CLS ≈ 2.0 on the home page from one pin alone, invisible to Lighthouse (it never scrolls) but not to real visitors. Sticky is exempt from that accounting.
- **`prefers-reduced-motion` gates are mandatory, not a nice-to-have.** `src/motion/useReducedMotion.ts` (SSR-safe: defaults to `true` on the server and first client render, then re-syncs) backs every motion primitive — `Title`, `Corridor`, `RevealText`, `StatCount`, `useMagnetic`, `useLean`, the scenes via `graphicsTier()`. A new animated component must check `useReducedMotion()` (or `graphicsTier()` for anything WebGL) and fall back to the static/settled state, not just a shorter animation. This isn't a style preference — it's an accessibility requirement the existing components already all honor; don't add the one that doesn't.
- **No shader-based image distortion on photos.** This was tried during the first redesign (a `DistortImage`-style WebGL warp effect) and deliberately dropped — an explicit owner decision, not an oversight. Portraits get a calm treatment only (`tests/people.test.tsx` pins it); don't reintroduce a distortion/liquid shader over photographic content without raising it first.
- **Nothing loops by itself.** ScrollTrigger keeps a `requestAnimationFrame` alive for the whole visit (its internal `_rafBugFix`, on top of the GSAP ticker that drives Lenis), so the browser produces a main frame every vsync and re-ticks every *running* CSS animation in each one — including "compositor-only" transforms, including elements inside a `content-visibility`-skipped section. The 2026-09-19 weak-device pass measured the old client marquee that way (phone profile, CPU ×6, idle, strip 1500px off screen): 120 style recalcs/s and 13.6% of the main thread. Since the 2026-12 redesign the client logo rows are drawn past each other by the page's own scroll and the home stylesheet contains no infinite animation at all (`tests/clients.test.tsx` pins that). The one infinite CSS animation on the site is the sound switch's level meter, which runs only while the visitor has sound on. Any new looping animation must be gated on visibility or on an explicit visitor action in the same way.
- **No `mask-image` over animating content.** A mask over a perpetually-moving child is re-composited through an offscreen surface every frame; use static gradient overlays in the ground colour instead.
- **A corridor wall is flat rectangles, every part `preserve-3d`, and smoothness is measured in real Chrome.** The 2026-12-13 pass started from the owner seeing stutter in the home hero that every headless frame-timing check had passed: the bottleneck was the GPU process, which headless rAF timing cannot see. Three things, all in `corridor.css` with the numbers: (1) the stone around an arch is plain rectangles (`.cor__stone`, the floor) and not one big `box-shadow` spread — Chrome skips the texture only for tiles it can prove are one flat colour, and a rounded shadow never qualifies, so each wall used to be several screens of texture and every scroll began with 33ms frames; (2) the wall and each of its parts carry `transform-style: preserve-3d` — a flat element inside the 3D scene is drawn into an offscreen pass of its own first (11–14 passes a frame before, 4 now); (3) `--wall` is only as large as what can be seen. To check a change, drive the page in a headed Chrome with a CDP trace and read the intervals between `DrawFrame` events, the render passes per frame and the layer tree's memory — not `requestAnimationFrame` deltas in headless.
- **Work that stalls the main thread waits for the arrival.** `motion/stage.ts`: `Corridor` holds the stage while its arrival plays and `SceneSlot` starts a WebGL context only when it is free (creating one is a 30–80ms task; `requestIdleCallback` alone let it land mid-move). `tests/scenes.test.tsx` pins it.
- **Safari is measured with a page that drives itself.** Safari's remote automation is off on the owner's machine and is not ours to switch on, so the 2026-12-13 pass served a build with a probe script injected (one timestamp per animation frame through load, arrival, pointer tilt, scroll down and up; synthetic `pointermove`/`wheel` events; a log of DOM mutations around every long frame; results POSTed back) and opened it with `open -a Safari`. The screen must be unlocked and Safari in front, or the page is suspended and reports nothing. A screen recording of a per-frame colour marker confirmed that long `requestAnimationFrame` intervals are what reaches the screen; the recording itself drops about one frame in ten, so it only resolves stalls, not single frames. Three stalls were found, each fixed in the place named: (1) the arrival tween started in the frame in which arming turns the flat still into 3D layers, a 48–73ms frame, so the camera began with a jump — `Corridor` now starts it two frames after arming; (2) the first pointer move took the world from `transform: none` to a rotation, which Safari answers with a layout and a layer rebuild (36–98ms) — the armed world always carries a rotation, zero included; (3) the hero's logo strip was blended as a group (`mix-blend-mode: screen`) and hiding that layer as the walk begins cost 40–65ms — the strip has no blend mode now and every mark in `public/logos/hero/` has a transparent ground instead.
- **A wall of the corridor must never cross in front of the headline.** `Corridor`'s arrival moves only the walls behind the first one; the type and the nearest arch are life-size and still from the first paint (the server-rendered still is drawn flat, as a 2D `scale(1/d)` about the vanishing point, so it coincides with the armed 3D picture). See the comments in `components/Corridor.tsx` and `corridor.css` before changing either.
- **Motion vocabulary already in place**, reuse before inventing new: Lenis smooth-scroll (`motion/LenisProvider.tsx`, wraps the whole site in `SiteLayout`), route-level curtain transitions (`motion/PageTransition.tsx`), a custom cursor that can carry a word (`components/Cursor.tsx`, `data-cursor`), magnetic pills and leaning plates (`useMagnetic`, `useLean`, fine pointers only), word/character heading entrances (`components/Title.tsx`), scroll-triggered reveals (`components/RevealText.tsx`), counting numerals (`components/StatCount.tsx`).

## Emmi live widget — site-wide since the 2026-09 audit

`src/components/EmmiWidget.tsx` mounts the Emmi live widget on **every** page (rendered once from `SiteLayout`, which persists across route changes), injected client-side as a `<script>` tag only after `window.load` plus a 300 ms delay so it never sits on the LCP critical path:

```ts
export const WIDGET_SRC = 'https://app.emmi-agent.com/widget.js?v=2026062301'
export const WIDGET_AGENT_ID = '06da5340-328a-4a41-a307-f52c3ce6c5de'
```

`tests/emmi-widget.test.tsx` pins both the "not before load" timing and the teardown. `src/pages/product/emmi.tsx` no longer injects anything; its two CTAs just trigger the FAB via `useEmmiWidgetTrigger`. The agent's knowledge base is configured in the Emmi dashboard, not here — if the widget is to answer questions about Applexium's services and prices on the home page, that content has to be added to the `emmi-demo` agent's documents.

- The widget script is hosted by the Emmi backend on `app.emmi-agent.com`, **not in this repo**. To change the loader's own behaviour, edit the `voiceagent_v2` repo and redeploy that frontend.
- **Bump the `?v=` query whenever the widget loader's behaviour changes** — phones cache `widget.js` aggressively otherwise, and there's no other cache-bust mechanism.
- The agent UUID `06da5340-…` is the `emmi-demo` agent in the Applexium organisation, production. Don't change it without coordinating with the Emmi backend.
- The loader appends one `#voiceagent-widget-root` div to `<body>` (closed shadow root inside); `EmmiWidget`'s cleanup removes both the `<script>` tag and that div, which only matters if `SiteLayout` ever unmounts, but keeps the component testable.
- The two CTAs on `/emmi` ("Try Emmi Live"/hero, "Open the Live Widget"/final section) call `useEmmiWidgetTrigger`, which looks for `#voiceagent-widget-root`; if it's not there yet (widget still loading), it falls back to navigating to `/contacts` instead of scrolling to nothing.

## Brand assets — `public/brand/`

`public/brand/*.png` (applexium-{horizontal,vertical,short,symbol}, legalia-{horizontal,short,vertical}) are **monochrome black** PNGs. The whole site is dark now, so every placement (nav, footer, the transition curtain's symbol, the role logos on Mircea's profile) applies `filter: invert(1)` in CSS rather than shipping a second white asset — see `layout.css` and `pages/profile/mircea-ursu.css`. If you add a new brand mark, follow the same pattern: one black PNG in `public/brand/`, `invert(1)` wherever it needs to render white, instead of exporting light/dark pairs.

## Constraints to keep in mind

- **No server, no API routes.** This is a static build; anything that needs a backend (form submission, the Emmi agent) calls an external service directly from the client.
- **`localePath`/page-manifest triplication is intentional, not an oversight** (see "Routing model" above) — `scripts/*.mjs` run outside Vite's module graph and can't import `.ts` sources that pull in `react-router-dom`. Keep the three copies in sync by hand.
- **Don't hand-edit `dist/`.** It's fully regenerated (and gitignored) by `npm run build`; anything that looks wrong there is a bug upstream in `src/` or `scripts/`.
- **`docs/*.docx` are the source of truth for legal content** (see above) — a PR that only changes `src/pages/legal/content/*.tsx` legal text without a matching docx change should be treated as suspicious.
- **Mobile-first sanity check.** Every page is expected to be presentable on iPhone-class viewports; `Nav.tsx` owns the mobile menu toggle.
- **The font swap must not move anything in the first viewport.** No font is preloaded (see `inline-css.mjs`), so every page is first painted in the metric-matched fallback faces and then swaps. Three things keep that swap still, all found by measurement on 2026-12-13: (1) text measures are written `calc(N * var(--ch))`, never `Nch` — a real `ch` is the current font's zero and changes at the swap, re-wrapping the paragraph; (2) a first-viewport line that sits at the edge of wrapping is broken deterministically (the phone hero headline's cap in `home.css`, the Emmi hero's channel grid in `emmi.css`) instead of being left to whichever face is showing; (3) one fallback `@font-face` per shipped weight in `fonts.css`. To check a change: load the built page on a phone profile with the `.woff2` requests delayed ~1s and read `layout-shift` entries from a `PerformanceObserver` — all pages measured 0–0.004.
- **A phone's first screen is what the browser bars leave, not the screen.** 550–670px tall on most phones (360×585 on the owner's Samsung, 390×664 in iPhone Safari), not the 780–850 of a device profile; the published redesign was checked at 390×844 and on a real phone the headline ran under the menu and the product windows' call to action was cut off. Three rules, all from the 2026-12-13 pass: (1) `tokens.css` defines `--svh` and `--lvh`; a sticky full-screen stage (`.cor__stage`, `.portal__stage`) is `100 * var(--lvh)` tall, or a strip of the page shows under it when the bars hide, and what stands on it is laid out in `100 * var(--svh)`, or its foot sits behind the bars; (2) what must give way on a short screen (the hero's client marks, a window's three facts) is switched by a length — `clamp(0px, calc((100 * var(--svh) - N) * 999), max)` used as a `max-height` — never by a height media query, so nothing changes when the bars hide; (3) to check, set the viewport to the LARGE height and inject `:root{--svh:<small>px}`, which is what a phone with its bars showing computes. The bottom 5.3rem of a phone screen belong to the sound switch and the Emmi button.
- **A product window's wall is drawn over its sky, not clipped out of it.** `home.css` `.portal__wall`: an opening whose shadow fills the corners, plus three plain blocks, over an unclipped sky, with the real copy on top and a silent double under the wall that shows only the screens. The first version clipped the sky with a rounded `clip-path`; on the owner's Samsung (Chrome) the corners outside the arch filled with noise. Not reproducible on a desktop, so the structure was changed to the one the hero already uses, which that phone draws correctly — confirm on the device after any change here.
- **Nothing may widen the page on a phone.** `html` and `body` both carry `overflow-x: clip` (`global.css` explains why both): elements waiting in an animation's start state legitimately stick out sideways, and without the real clip a phone lays the page out wider than the screen and zooms out. `checkall`-style checks at 390px missed this; check `scrollWidth` at 320, 360 and 412px too.
- **Reduced-motion and low-tier device paths are real product surface, not edge cases** — a meaningful fraction of "does this work" review should be "does this still work with `prefers-reduced-motion` on, or WebGL2 unavailable," not just the default desktop-Chrome path.

## Common tasks for future Claude instances

- **Editing page copy** → find the `t(lang, '...')` key in the page component, edit the same key in **both** `src/i18n/ro.json` and `src/i18n/en.json`.
- **Editing legal-page copy** → update the source `docs/*.docx` first, then hand-port the changed section into `src/pages/legal/content/<id>.ro.tsx` and `<id>.en.tsx`.
- **Adding a new page** → `src/site/pages.json` entry, `routes.tsx` component wiring, `site/meta.ts` RO+EN entries, `scripts/fix-preload.mjs`'s `ENTRY_FOR_ID`, then `npm run build` (verify-dist will catch anything missed). Build the page from the primitives in `src/components/` and the tokens; see "Design language".
- **Adding a client logo / portfolio project** → a logo is two right-sized files, never the original artwork: a row variant at 2× the chip's displayed size under `public/logos/marquee/` (84px tall for wordmarks, capped at 480px wide; 128px for square `tall` marks) and, if it also appears under the home hero, a small one under `public/logos/hero/`; list it in `src/site/clients.ts` with its real `srcW`/`srcH`. `tests/clients.test.tsx` fails if a file is over budget or its pixel size disagrees with those attributes. A `/projects` entry needs real captures of the client's site in `public/media/` + `manifest.json` (shown through `cases/SiteWindow`) and `projects.cases.<key>.{name,text,tag}` in both dictionaries. Full case studies are a separate, bigger thing (`site/cases.ts`, a route, `tests/cases.test.ts` pins exactly three); `metrics` and `testimonial` there stay empty until the client supplies them.
- **Bumping the Emmi widget cache-bust** → update the `?v=YYYYMMDDxx` query in `src/components/EmmiWidget.tsx`'s `WIDGET_SRC` only. The script content lives in `voiceagent_v2`.
- **Refreshing the self-hosted fonts** → `scripts/fetch-fonts.sh` (needs `pip install fonttools brotli`); it re-downloads Switzer 400/500 and Boska 200 italic from Fontshare and then runs `scripts/subset-fonts.sh` (Latin + Romanian). `tests/fonts.test.ts` fails the suite if any woff2 exceeds 40KB or `fonts.css` and `public/fonts/` disagree. If the files change, re-measure the metric-matched fallback faces at the bottom of `src/styles/fonts.css` (one per weight; the comment there says how and why) — a fallback that is narrower than the real face re-wraps the hero at the swap and shows up as CLS and a late LCP.
- **Publishing a change** → `git push origin main`; GitHub Actions runs tests + build and deploys automatically. There is no manual "wait 2 minutes" step to remember — check the Actions tab for the run instead.
- **A build fails on `verify-dist`** → read the printed violation(s) first; treat it as a real bug in the page/route/asset wiring, not a check to relax.
