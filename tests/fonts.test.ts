import { readdirSync, readFileSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const DIR = 'public/fonts'
// Boska (italic 200, display only) and Switzer (400/500) from Fontshare, cut to Latin +
// Romanian by scripts/subset-fonts.sh: 13–20 KB each. Unsubset, a Fontshare
// face runs 25–45 KB and a full-glyph family far more.
const BUDGET_BYTES = 40 * 1024

const woff2Files = () => readdirSync(DIR).filter((f) => f.endsWith('.woff2')).sort()

describe('self-hosted fonts', () => {
  it('every woff2 stays under the 40 KB budget (fonts must be subset)', () => {
    for (const f of woff2Files()) {
      const size = statSync(`${DIR}/${f}`).size
      expect(size, `${f} is ${Math.round(size / 1024)} KB`).toBeLessThanOrEqual(BUDGET_BYTES)
    }
  })

  it('fonts.css references exactly the files that ship in public/fonts', () => {
    const css = readFileSync('src/styles/fonts.css', 'utf8')
    const referenced = [...new Set([...css.matchAll(/\/fonts\/([^'")]+\.woff2)/g)].map((m) => m[1]))].sort()
    expect(referenced).toEqual(woff2Files())
  })
})
