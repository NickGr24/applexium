import type { ComponentType, ReactNode } from 'react'
import { LegalLayout } from '../../layouts/LegalLayout'
import { Seo } from '../../components/Seo'
import { t, useLang } from '../../i18n'
import { legalPageJsonLd, type LegalId } from '../../site/jsonld'

export type { LegalId }

// Version 1.0 (April 2026) on all six documents, except the two policies
// rewritten for Law 195/2024 (consent rollout, version key `POLICY_VERSION`
// = 2026-10 in site/consent.ts). The strings are `legal.version.*`.
const VERSION: Record<LegalId, 'v1' | 'v2'> = {
  accessibility: 'v1',
  'ai-ethics': 'v1',
  'cookie-policy': 'v2',
  esg: 'v1',
  'privacy-policy': 'v2',
  'terms-and-conditions': 'v1',
}

/**
 * Shared route component for all six legal pages. The shell's own words —
 * the title, one line of subtitle, the version — are `legal.pages.<id>.*`
 * and `legal.version.*` in the dictionaries; the legal text is `Content`.
 *
 * `Content` (one of the twelve modules under `./content/`) is resolved by
 * `routes.tsx` *before* this component is ever rendered — not looked up
 * here behind its own `React.lazy`+`<Suspense>`, which is what this used to
 * do. That nested runtime Suspense looked equivalent but wasn't:
 * `vite-react-ssg`'s static build renders each page with
 * `renderToPipeableStream`, and a component that genuinely suspends
 * mid-render doesn't come back as inlined HTML — React commits to its
 * streaming "swap" format (a `<template id="B:0">` placeholder plus a `$RC`
 * script that moves the real markup over), which only ever runs once client
 * JS hydrates. Prerendered output that depends on that script had the
 * actual legal text missing entirely with JS off — confirmed on 5 of the 6
 * legal pages in this build, reproducibly. The *route-level* `React.lazy`
 * in `routes.tsx` (the same mechanism every other page already uses)
 * doesn't have this problem: `vite-react-ssg` resolves route modules during
 * route matching, before rendering starts, so nothing suspends inside the
 * render tree at all. See `legalComponent` in `routes.tsx`.
 */
export function LegalPage({ id, Content }: { id: LegalId; Content: ComponentType }) {
  const lang = useLang()

  return (
    <>
      <Seo page={id} lang={lang} jsonLd={[legalPageJsonLd(id, lang)]} />

      <LegalLayout
        title={t(lang, `legal.pages.${id}.title`)}
        subtitle={t(lang, `legal.pages.${id}.subtitle`)}
        version={t(lang, `legal.version.${VERSION[id]}`)}
        // Every content module is a plain function of no props returning
        // static JSX; LegalLayout reads its headings (see `outline` there).
        Content={Content as () => ReactNode}
      />
    </>
  )
}
