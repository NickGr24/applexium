import {
  Children,
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Arch } from '../components/Arch'
import { Title } from '../components/Title'
import { t, useLang } from '../i18n'
import './legal.css'

type TocItem = { id: string; text: string }

// Diacritic-safe slug for a heading's own anchor id — "Angajamentul nostru"
// -> "angajamentul-nostru". Romanian/English text only, so a plain NFD strip
// is enough; no transliteration table needed.
function slugify(text: string, index: number): string {
  const base = text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return base || `section-${index}`
}

function textOf(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (isValidElement(node)) return textOf((node.props as { children?: ReactNode }).children)
  return ''
}

/** Returns `node` with an `id` on every `<tag>` heading in it, pushing each
 * one's `{ id, text }` to `found`. Everything else — every element, every
 * text node, their order — is passed through as it is. */
function anchored(node: ReactNode, tag: string, found: TocItem[]): ReactNode {
  if (Array.isArray(node)) return node.map((child) => anchored(child, tag, found))
  if (!isValidElement(node)) return node
  const el = node as ReactElement<{ children?: ReactNode }>
  if (el.type === tag) {
    const text = textOf(el.props.children).trim()
    let id = slugify(text, found.length)
    if (found.some((item) => item.id === id)) id = `${id}-${found.length + 1}`
    found.push({ id, text })
    return cloneElement(el as ReactElement<{ id?: string }>, { id })
  }
  const { children } = el.props
  if (children == null || typeof children === 'string' || typeof children === 'number') return el
  // Children go back in as positional arguments, the way JSX passed them, so
  // React treats them as the same static list (no keys needed).
  return cloneElement(el, undefined, ...Children.toArray(children).map((child) => anchored(child, tag, found)))
}

/**
 * The legal text with anchors, and its outline.
 *
 * `Content` is one of the twelve modules under `pages/legal/content/`: a
 * plain function returning static JSX (no hooks, no props), so it can be
 * called here like any function and its element tree read during render.
 * That is what lets the table of contents and the headings' ids be part of
 * the server-rendered HTML — they used to be added by an effect after
 * hydration, which left a no-JS visitor without a contents list and moved
 * the reading column sideways when the list appeared.
 *
 * The outline is the document's `<h2>`s; a document without any (ESG) is
 * outlined by its `<h3>`s. The text itself is never touched: the only thing
 * added to the tree is an `id` attribute on those headings.
 */
function outline(Content: () => ReactNode): { body: ReactNode; toc: TocItem[]; numbered: boolean } {
  for (const tag of ['h2', 'h3']) {
    const toc: TocItem[] = []
    const body = anchored(Content(), tag, toc)
    // Only the `<h2>` sections carry the documents' own numbers.
    if (toc.length > 0) return { body, toc, numbered: tag === 'h2' }
  }
  return { body: Content(), toc: [], numbered: false }
}

type LegalLayoutProps = {
  title: string
  /** One line under the title saying what the document covers. */
  subtitle: string
  /** "Version 2.0 · October 2026". */
  version: string
  /** The page's own content module (see `pages/legal/content/*`) — plain
   * `<h2>/<h3>/<p>/<ul>/<table>` markup, ported mechanically. Passed as the
   * component, not as an element: see `outline`. */
  Content: () => ReactNode
}

/**
 * Shared shell for the six legal pages: a reading room.
 *
 * A restrained top — the version in the margin, the title, one line of
 * subtitle, and a single niche of light in the wall — closed by the same
 * curve that separates rooms everywhere else on the site. Under it, a
 * reading column of about 72 characters with the contents as a sticky list
 * beside it; on a phone the contents fold into a `<details>` above the text
 * (native, so it works without JavaScript).
 *
 * Motion is the title's lettering and nothing else: no scene, no scroll
 * reveals over the text. The current section is marked in the contents list
 * as you read (an IntersectionObserver; without it the list is just links).
 * In-page links scroll through Lenis, which handles every `a[href^="#"]`.
 */
export function LegalLayout({ title, subtitle, version, Content }: LegalLayoutProps) {
  const lang = useLang()
  const { body, toc, numbered } = useMemo(() => outline(Content), [Content])
  const foldRef = useRef<HTMLDetailsElement>(null)
  const [current, setCurrent] = useState<string | null>(null)

  useEffect(() => {
    if (toc.length === 0 || typeof IntersectionObserver === 'undefined') return
    const seen = new Set<string>()
    // A heading is "current" from the moment it passes the upper part of
    // the screen until the next one does.
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) seen.add(e.target.id)
          else seen.delete(e.target.id)
        }
        const first = toc.find((item) => seen.has(item.id))
        if (first) setCurrent(first.id)
      },
      { rootMargin: '-12% 0px -72% 0px' },
    )
    for (const item of toc) {
      const h = document.getElementById(item.id)
      if (h) io.observe(h)
    }
    return () => io.disconnect()
  }, [toc])

  const tocLabel = t(lang, 'legal.toc')
  const list = (onPick?: () => void) => (
    <ol>
      {toc.map((item) => (
        <li key={item.id}>
          <a href={`#${item.id}`} aria-current={current === item.id ? 'location' : undefined} onClick={onPick}>
            {item.text}
          </a>
        </li>
      ))}
    </ol>
  )

  return (
    <article className="legal">
      <header className="legal__top">
        <Arch className="legal__niche" />
        <div className="wrap legal__top-grid">
          <p className="label label--quiet legal__version">{version}</p>
          <div className="legal__heading">
            <Title as="h1" className="legal__title" text={title} mode="rise" />
            <p className="lead legal__subtitle">{subtitle}</p>
          </div>
        </div>
      </header>

      <div
        className={`wrap legal__body${toc.length === 0 ? ' legal__body--plain' : ''}${numbered ? '' : ' legal__body--unnumbered'}`}
      >
        {toc.length > 0 && (
          <>
            <nav className="legal__toc" aria-label={tocLabel}>
              <p className="label label--quiet legal__toc-label">{tocLabel}</p>
              {list()}
            </nav>
            <nav className="legal__fold" aria-label={tocLabel}>
              <details ref={foldRef}>
                <summary>
                  <span>{tocLabel}</span>
                  <i className="legal__fold-mark" aria-hidden="true" />
                </summary>
                {list(() => {
                  // Closed before Lenis measures where to scroll to.
                  if (foldRef.current) foldRef.current.open = false
                })}
              </details>
            </nav>
          </>
        )}

        <div className="legal__text">{body}</div>
      </div>
    </article>
  )
}
