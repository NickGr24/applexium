// Postbuild step, run after inline-css.mjs and before gen-sitemap.mjs.
//
// Makes every page paint first and load the app second: the entry
// <script type="module"> and the <link rel="modulepreload"> tags are written
// as inert markup, and a small inline script turns them live right after the
// first frame has been produced.
//
// # Why
//
// inline-css.mjs explains how Lighthouse / PageSpeed score a page: they
// record when the first paint was *observed* and charge every script that
// had been downloaded and evaluated by then to FCP and LCP. Inlined CSS and
// no font preload made the old site's first frame land before the scripts.
// The Colonadă pages are heavier to paint (a 3D colonnade, WebGL posters,
// product windows), and on the 2026-12-13 measurements (local HTTP/2 server,
// 230ms HTML, 45ms assets, Lighthouse mobile, 3 runs each) the first frame
// landed 60–110ms after the HTML while the scripts arrived after 55ms:
//
//                         perf     FCP    LCP    TTI
//   scripts in the HTML   96 96 96  2.0s   2.2s   3.2s
//   scripts after paint   99 99 97  1.25s  1.5s   1.5s
//
// So instead of racing the scripts, the page no longer starts them until it
// has painted. The static HTML is complete without them (that is the whole
// point of the SSG build); what waits one frame is hydration.
//
// # What it writes
//
//   <link rel="modulepreload" …>          →  <link rel="modulepreload-after-paint" …>
//   <script type="module" src="…">        →  <script type="text/plain" data-entry data-src="…">
//                                            + the activator below
//
// An unknown `rel` and a non-script `type` are ignored by the parser and by
// the preload scanner, so nothing is fetched early. The activator waits for
// two animation frames (the first frame is committed after the first
// callback and presented by the second), then flips the links to
// `modulepreload` and appends the real module script. A hidden tab never
// gets an animation frame, so it starts at once; a 1.5s timer covers a
// browser that throttles frames for any other reason.
//
// verify-dist.mjs reads the same markup: its "what does this page preload"
// checks look at `modulepreload-after-paint`, and it fails any page that
// still carries a live modulepreload or module entry.
//
// If a Content-Security-Policy is ever added (public/_headers has none
// today) the activator needs a hash in script-src, like inline-css.mjs's
// marker script.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const DIST = 'dist'

const ACTIVATOR =
  '<script data-entry-activator>(function(){var d=document,done=0,go=function(){if(done)return;done=1;' +
  "d.querySelectorAll('link[rel=\"modulepreload-after-paint\"]').forEach(function(l){l.rel='modulepreload'});" +
  "var s=d.querySelector('script[data-entry]'),n=d.createElement('script');n.type='module';n.crossOrigin='';" +
  "n.src=s.getAttribute('data-src');d.head.appendChild(n)};" +
  "if(d.visibilityState==='hidden')go();else{requestAnimationFrame(function(){requestAnimationFrame(go)});setTimeout(go,1500)}" +
  '})()</script>'

const ENTRY_RE = /<script type="module"([^>]*?) src="([^"]+)"><\/script>/g
const PRELOAD_RE = /<link rel="modulepreload"/g

const htmlFiles = []
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full)
    else if (name.endsWith('.html')) htmlFiles.push(full)
  }
}
walk(DIST)

let changed = 0
for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8')
  const entries = [...html.matchAll(ENTRY_RE)]
  if (entries.length === 0) {
    // Already processed (a second run over the same dist) — leave it.
    if (html.includes('data-entry-activator')) continue
    throw new Error(`defer-entry: no <script type="module" src> entry in ${file}`)
  }
  if (entries.length > 1) throw new Error(`defer-entry: ${entries.length} module entries in ${file}, expected one`)
  const [tag, , src] = entries[0]
  const next = html
    .replace(tag, `<script type="text/plain" data-entry data-src="${src}"></script>${ACTIVATOR}`)
    .replace(PRELOAD_RE, '<link rel="modulepreload-after-paint"')
  writeFileSync(file, next)
  changed++
}

console.log(`defer-entry: ${changed} page(s) now paint before they load the app`)
