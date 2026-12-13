/**
 * Palettes for the Atrium forks, and the switch that lets the owner try any of
 * them on any fork (the first Atrium's colours were the one thing they did not
 * like, so colour is deliberately decoupled from layout and motion here).
 *
 * A palette is one object: CSS custom properties for the stylesheet and RGB
 * triples for the shaders. Every fork builds ALL of its colour from these —
 * a hex literal in a fork's CSS is a bug, because it will not follow the
 * switch.
 *
 * Four are light walls (`scheme: 'light'`), the ground the arches, grain and
 * two-register type were first designed for. Two are dark blue walls
 * (`scheme: 'dark'`), added when the owner asked for something darker because
 * the company's colour is blue. In a dark scheme --ink is the LIGHT colour and
 * --paper the dark one (they keep their roles: text, and what sits under text
 * on an ink surface), and a fork must give logos, fog and lit edges their own
 * treatment under `:root[data-scheme='dark']`. Only Colonadă does; the dark
 * palettes are offered there alone (see `keys` on PaletteSwitch).
 */
import { useEffect, useState } from 'react'

export type Rgb = readonly [number, number, number]

export type PaletteKey = 'noapte' | 'cobalt' | 'perla' | 'azur' | 'salvie' | 'roz'

/** What is behind a window: a CSS poster and the tints for an Iridescence-type
 * shader. `tone` says what reads on it: 'ink' = the palette's own --ink (dark
 * on a light sky in a light scheme, light on a deep sky in a dark scheme),
 * 'light' = the opposite of the wall's ink is needed (--paper). */
export type Sky = {
  tone: 'ink' | 'light'
  /** CSS background, the whole visual without WebGL. */
  poster: string
  /** Shader tint and the colour it washes toward. */
  color: Rgb
  base: Rgb
}

export type Palette = {
  key: PaletteKey
  /** Shown in the switch. */
  name: string
  scheme: 'light' | 'dark'
  /** Swatch for the switch: wall and accent. */
  swatch: [string, string]
  css: {
    /** The wall. */
    '--ground': string
    /** Second wall tone: fields, bands, the shadowed side of an arch. */
    '--haze': string
    /** The colour of the light itself: sun shafts, pools, warm rims. */
    '--light': string
    '--ink': string
    /** Body-size secondary text; ≥ 4.5:1 on --ground. */
    '--ink-2': string
    '--ink-3': string
    '--line': string
    /** Light surface for pills and plates. */
    '--paper': string
    /** Focus rings and the one active mark. */
    '--accent': string
    /** Footer field. */
    '--footer': string
    /** Vignette tint, with alpha. */
    '--vignette': string
    /** A plate that stands off the wall (gallery plates). */
    '--card': string
    /** The dark plate under a logo that is drawn in white. */
    '--plate-dark': string
  }
  /** Hero atmosphere. */
  air: Sky
  /** What each product's window opens onto. Product-coloured, not wall-coloured. */
  skies: Record<'legalia' | 'precedentia' | 'emmi', Sky>
  /** The last scene. */
  sun: Sky
}

const NIGHT_NAVY: Sky = {
  tone: 'light',
  poster: 'linear-gradient(180deg, #0c1030 0%, #1b2254 48%, #3b4182 84%, #7a76b4 100%)',
  color: [0.3, 0.36, 0.78],
  base: [0.09, 0.11, 0.26],
}

export const PALETTES: Record<PaletteKey, Palette> = {
  /* Night blue. A deep navy wall lit by the brand's blue: the far end of the
     colonnade glows, the windows are the brightest things in the room. */
  noapte: {
    key: 'noapte',
    name: 'Noapte',
    scheme: 'dark',
    swatch: ['#0b1230', '#245efe'],
    css: {
      '--ground': '#0b1230',
      '--haze': '#131c48',
      '--light': '#9db9ff',
      '--ink': '#eef2ff',
      '--ink-2': '#aab4d8',
      '--ink-3': '#cfd6ef',
      '--line': 'rgba(238, 242, 255, 0.17)',
      '--paper': '#0a0f28',
      '--accent': '#7ea2ff',
      '--footer': '#070b1e',
      '--vignette': 'rgba(2, 4, 16, 0.42)',
      '--card': '#141d49',
      '--plate-dark': '#070b1e',
    },
    air: {
      tone: 'ink',
      poster:
        'radial-gradient(60% 60% at 50% 46%, rgba(36, 94, 254, 0.55), transparent 72%), radial-gradient(70% 60% at 18% 88%, rgba(60, 90, 220, 0.3), transparent 70%), #0b1230',
      color: [0.42, 0.6, 1.0],
      base: [0.07, 0.13, 0.36],
    },
    skies: {
      legalia: {
        tone: 'ink',
        poster: 'linear-gradient(180deg, #24176a 0%, #4a31b4 52%, #8068e2 100%)',
        color: [0.62, 0.5, 1.0],
        base: [0.2, 0.13, 0.5],
      },
      precedentia: {
        tone: 'ink',
        poster: 'linear-gradient(180deg, #03040f 0%, #0a1038 48%, #232c86 84%, #5961c6 100%)',
        color: [0.3, 0.36, 0.78],
        base: [0.03, 0.04, 0.12],
      },
      emmi: {
        tone: 'ink',
        poster: 'linear-gradient(180deg, #0f2fb4 0%, #2058f0 52%, #4f86ff 100%)',
        color: [0.36, 0.6, 1.0],
        base: [0.1, 0.27, 0.86],
      },
    },
    sun: {
      tone: 'ink',
      poster: 'linear-gradient(180deg, #0d1a5c 0%, #2440c0 46%, #6c74e0 80%, #c79ad6 100%)',
      color: [0.56, 0.62, 1.0],
      base: [0.1, 0.16, 0.5],
    },
  },

  /* The brand's blue as the wall itself, white type on it. */
  cobalt: {
    key: 'cobalt',
    name: 'Cobalt',
    scheme: 'dark',
    swatch: ['#1c4be0', '#ffffff'],
    css: {
      '--ground': '#1c4be0',
      '--haze': '#173fc4',
      '--light': '#cfe0ff',
      '--ink': '#ffffff',
      '--ink-2': '#d9e3ff',
      '--ink-3': '#ecf1ff',
      '--line': 'rgba(255, 255, 255, 0.24)',
      '--paper': '#0b1c66',
      '--accent': '#ffffff',
      '--footer': '#0b1a5e',
      '--vignette': 'rgba(4, 12, 70, 0.34)',
      '--card': '#2456ea',
      '--plate-dark': '#0b1a5e',
    },
    air: {
      tone: 'ink',
      poster:
        'radial-gradient(60% 60% at 50% 46%, rgba(150, 190, 255, 0.6), transparent 72%), radial-gradient(70% 60% at 18% 88%, rgba(11, 28, 102, 0.5), transparent 70%), #1c4be0',
      color: [0.6, 0.78, 1.0],
      base: [0.16, 0.36, 0.92],
    },
    skies: {
      legalia: {
        tone: 'ink',
        poster: 'linear-gradient(180deg, #2a1a78 0%, #5136be 52%, #8a72e8 100%)',
        color: [0.64, 0.52, 1.0],
        base: [0.22, 0.14, 0.54],
      },
      precedentia: {
        tone: 'ink',
        poster: 'linear-gradient(180deg, #04061a 0%, #0a1140 50%, #1c2878 86%, #4650b4 100%)',
        color: [0.3, 0.36, 0.78],
        base: [0.03, 0.04, 0.14],
      },
      emmi: {
        tone: 'ink',
        poster: 'linear-gradient(180deg, #061f50 0%, #0b4f96 52%, #1a86c2 100%)',
        color: [0.3, 0.72, 1.0],
        base: [0.04, 0.24, 0.5],
      },
    },
    sun: {
      tone: 'ink',
      poster: 'linear-gradient(180deg, #08154e 0%, #142a8c 50%, #4a54c8 82%, #b890d6 100%)',
      color: [0.5, 0.56, 1.0],
      base: [0.06, 0.12, 0.42],
    },
  },

  /* Pearl and graphite. The wall is neutral; colour lives only inside the
     windows, the way unseen.co's project index keeps its room silver. */
  perla: {
    key: 'perla',
    scheme: 'light',
    name: 'Perla',
    swatch: ['#e9e8ea', '#17171c'],
    css: {
      '--ground': '#e9e8ea',
      '--haze': '#d9dae2',
      '--light': '#fff6ea',
      '--ink': '#17171c',
      '--ink-2': '#55555f',
      '--ink-3': '#3a3a44',
      '--line': 'rgba(23, 23, 28, 0.16)',
      '--paper': '#fbfbfc',
      '--accent': '#4353e6',
      '--footer': '#17171c',
      '--vignette': 'rgba(40, 40, 60, 0.14)',
      '--card': '#fbfbfc',
      '--plate-dark': '#17171c',
    },
    air: {
      tone: 'ink',
      poster:
        'radial-gradient(60% 55% at 78% 18%, rgba(217, 218, 226, 0.95), transparent 70%), radial-gradient(55% 60% at 12% 82%, rgba(255, 246, 234, 0.8), transparent 70%), #e9e8ea',
      color: [0.9, 0.91, 0.98],
      base: [0.914, 0.91, 0.918],
    },
    skies: {
      legalia: {
        tone: 'ink',
        poster: 'linear-gradient(180deg, #c5bdf8 0%, #d8d1f7 55%, #ebe6f6 100%)',
        color: [0.8, 0.75, 1.0],
        base: [0.84, 0.81, 0.98],
      },
      precedentia: NIGHT_NAVY,
      emmi: {
        tone: 'ink',
        poster: 'linear-gradient(180deg, #b6d6ff 0%, #c9e2fb 52%, #e4eff9 100%)',
        color: [0.6, 0.82, 1.0],
        base: [0.77, 0.88, 0.99],
      },
    },
    sun: {
      tone: 'ink',
      poster: 'linear-gradient(180deg, #f6ecdf 0%, #f3dcc4 55%, #edc8ae 100%)',
      color: [1.0, 0.9, 0.78],
      base: [0.96, 0.9, 0.84],
    },
  },

  /* Porcelain blue wall, navy ink, the brand's own blue as the accent, and
     warm sunlight against it. */
  azur: {
    key: 'azur',
    scheme: 'light',
    name: 'Azur',
    swatch: ['#e3eaf6', '#245efe'],
    css: {
      '--ground': '#e3eaf6',
      '--haze': '#c9d7f1',
      '--light': '#ffecd6',
      '--ink': '#0e1538',
      '--ink-2': '#4a5478',
      '--ink-3': '#2a3358',
      '--line': 'rgba(14, 21, 56, 0.16)',
      '--paper': '#f8faff',
      '--accent': '#245efe',
      '--footer': '#0e1538',
      '--vignette': 'rgba(20, 40, 110, 0.14)',
      '--card': '#f8faff',
      '--plate-dark': '#0e1538',
    },
    air: {
      tone: 'ink',
      poster:
        'radial-gradient(60% 55% at 78% 18%, rgba(201, 215, 241, 0.95), transparent 70%), radial-gradient(55% 60% at 12% 82%, rgba(255, 236, 214, 0.85), transparent 70%), #e3eaf6',
      color: [0.7, 0.83, 1.0],
      base: [0.89, 0.918, 0.965],
    },
    skies: {
      legalia: {
        tone: 'ink',
        poster: 'linear-gradient(180deg, #bcb2f6 0%, #d2caf6 55%, #e8e2f6 100%)',
        color: [0.76, 0.7, 1.0],
        base: [0.82, 0.78, 0.97],
      },
      precedentia: NIGHT_NAVY,
      emmi: {
        tone: 'ink',
        poster: 'linear-gradient(180deg, #ffe3cd 0%, #ffcfae 50%, #fbb493 100%)',
        color: [1.0, 0.8, 0.66],
        base: [1.0, 0.86, 0.75],
      },
    },
    sun: {
      tone: 'ink',
      poster: 'linear-gradient(180deg, #ffe9d2 0%, #ffd3b2 55%, #f7b99c 100%)',
      color: [1.0, 0.84, 0.7],
      base: [1.0, 0.89, 0.78],
    },
  },

  /* Sage wall, deep green ink, apricot light. */
  salvie: {
    key: 'salvie',
    scheme: 'light',
    name: 'Salvie',
    swatch: ['#dfe5da', '#2f6b4f'],
    css: {
      '--ground': '#dfe5da',
      '--haze': '#c8d5c3',
      '--light': '#ffdcbc',
      '--ink': '#14211a',
      '--ink-2': '#4c5b50',
      '--ink-3': '#2c3b31',
      '--line': 'rgba(20, 33, 26, 0.16)',
      '--paper': '#f7f9f4',
      '--accent': '#2f6b4f',
      '--footer': '#14211a',
      '--vignette': 'rgba(30, 60, 40, 0.14)',
      '--card': '#f7f9f4',
      '--plate-dark': '#14211a',
    },
    air: {
      tone: 'ink',
      poster:
        'radial-gradient(60% 55% at 78% 18%, rgba(200, 213, 195, 0.95), transparent 70%), radial-gradient(55% 60% at 12% 82%, rgba(255, 220, 188, 0.85), transparent 70%), #dfe5da',
      color: [0.84, 0.95, 0.82],
      base: [0.875, 0.898, 0.855],
    },
    skies: {
      legalia: {
        tone: 'ink',
        poster: 'linear-gradient(180deg, #c8bff5 0%, #d9d2f4 55%, #eae6f2 100%)',
        color: [0.8, 0.75, 1.0],
        base: [0.85, 0.82, 0.96],
      },
      precedentia: {
        tone: 'light',
        poster: 'linear-gradient(180deg, #0b1a16 0%, #153228 48%, #2b5a48 84%, #6f9a84 100%)',
        color: [0.3, 0.62, 0.5],
        base: [0.06, 0.14, 0.11],
      },
      emmi: {
        tone: 'ink',
        poster: 'linear-gradient(180deg, #ffe6cf 0%, #ffd2b0 50%, #f9b996 100%)',
        color: [1.0, 0.82, 0.68],
        base: [1.0, 0.87, 0.76],
      },
    },
    sun: {
      tone: 'ink',
      poster: 'linear-gradient(180deg, #ffe8cf 0%, #ffd4b0 55%, #f6bb98 100%)',
      color: [1.0, 0.84, 0.68],
      base: [0.99, 0.88, 0.76],
    },
  },

  /* The first Atrium's blush, lilac and peach — kept for comparison. */
  roz: {
    key: 'roz',
    scheme: 'light',
    name: 'Roz',
    swatch: ['#f1e2e4', '#6f7ff0'],
    css: {
      '--ground': '#f1e2e4',
      '--haze': '#d8d2f2',
      '--light': '#ffd2b8',
      '--ink': '#1e1a24',
      '--ink-2': '#5d5566',
      '--ink-3': '#3c3544',
      '--line': 'rgba(30, 26, 36, 0.16)',
      '--paper': '#fbf3f4',
      '--accent': '#4f5ddc',
      '--footer': '#1e1a24',
      '--vignette': 'rgba(84, 46, 92, 0.13)',
      '--card': '#fbf3f4',
      '--plate-dark': '#1e1a24',
    },
    air: {
      tone: 'ink',
      poster:
        'radial-gradient(60% 55% at 78% 18%, rgba(216, 210, 242, 0.95), transparent 70%), radial-gradient(55% 60% at 12% 82%, rgba(255, 210, 184, 0.85), transparent 70%), #f1e2e4',
      color: [1.0, 0.84, 0.95],
      base: [0.945, 0.886, 0.894],
    },
    skies: {
      legalia: {
        tone: 'ink',
        poster: 'linear-gradient(180deg, #b9c4fa 0%, #cfcff6 55%, #e9dbf1 100%)',
        color: [0.76, 0.82, 1.0],
        base: [0.8, 0.8, 0.97],
      },
      precedentia: {
        tone: 'light',
        poster: 'linear-gradient(180deg, #17112f 0%, #2c1f57 50%, #54397a 84%, #96668e 100%)',
        color: [0.5, 0.36, 0.78],
        base: [0.1, 0.07, 0.2],
      },
      emmi: {
        tone: 'ink',
        poster: 'linear-gradient(180deg, #efcbdc 0%, #ffc2a8 46%, #f8a48f 100%)',
        color: [1.0, 0.77, 0.7],
        base: [1.0, 0.8, 0.72],
      },
    },
    sun: {
      tone: 'ink',
      poster: 'linear-gradient(180deg, #ffd9c2 0%, #ffc3a6 55%, #f8aea3 100%)',
      color: [1.0, 0.77, 0.76],
      base: [1.0, 0.824, 0.722],
    },
  },
}

/** The light four, offered on every fork. */
export const PALETTE_ORDER: PaletteKey[] = ['perla', 'azur', 'salvie', 'roz']
/** Every palette, dark ones first — for a fork that styles `data-scheme='dark'`. */
export const PALETTE_ALL: PaletteKey[] = ['noapte', 'cobalt', 'perla', 'azur', 'salvie', 'roz']

function apply(p: Palette) {
  const root = document.documentElement
  root.dataset.palette = p.key
  root.dataset.scheme = p.scheme
  for (const [name, value] of Object.entries(p.css)) root.style.setProperty(name, value)
  root.style.setProperty('--sky-air', p.air.poster)
  root.style.setProperty('--sky-legalia', p.skies.legalia.poster)
  root.style.setProperty('--sky-precedentia', p.skies.precedentia.poster)
  root.style.setProperty('--sky-emmi', p.skies.emmi.poster)
  root.style.setProperty('--sky-sun', p.sun.poster)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', p.css['--ground'])
}

function initial(fallback: PaletteKey): PaletteKey {
  if (typeof window === 'undefined') return fallback
  const fromUrl = new URLSearchParams(location.search).get('p')
  return fromUrl && fromUrl in PALETTES ? (fromUrl as PaletteKey) : fallback
}

/**
 * The active palette. `fallback` is the fork's own default; `?p=azur` in the
 * URL overrides it, so a palette can be linked and screenshotted. The returned
 * object is one of the module-level constants above, so its RGB arrays are
 * stable references — safe to hand to an OGL canvas as props.
 */
export function usePalette(fallback: PaletteKey): [Palette, (key: PaletteKey) => void] {
  const [key, setKey] = useState<PaletteKey>(() => initial(fallback))
  // Applied before first paint of the effect pass; the fork's stylesheet also
  // carries its default palette's values in :root so there is no flash.
  useEffect(() => {
    apply(PALETTES[key])
  }, [key])
  const set = (next: PaletteKey) => {
    setKey(next)
    const url = new URL(location.href)
    url.searchParams.set('p', next)
    history.replaceState(null, '', url)
  }
  return [PALETTES[key], set]
}

/**
 * Prototype control, not part of the design: four swatches stacked on the right
 * edge, mid-height (in the top bar on phones) — the one place none of the forks puts content (the bottom
 * corners carry client logos and scroll cues). Styled inline so no fork has to
 * carry CSS for it.
 */
export function PaletteSwitch({
  value,
  onChange,
  keys = PALETTE_ORDER,
}: {
  value: PaletteKey
  onChange: (key: PaletteKey) => void
  /** Which palettes to offer; pass PALETTE_ALL only where the dark scheme is styled. */
  keys?: PaletteKey[]
}) {
  // On a phone the right edge is body copy, so the swatches go into the top
  // bar instead, between the logo and the menu button.
  const [narrow, setNarrow] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 700px)')
    const sync = () => setNarrow(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  const place = narrow
    ? ({ left: keys.length > 4 ? '58%' : '50%', top: '1.05rem', translate: '-50% 0', flexDirection: 'row', padding: '0.3rem 0.5rem' } as const)
    : ({ right: '0.6rem', top: '50%', translate: '0 -50%', flexDirection: 'column', padding: '0.55rem 0.35rem' } as const)
  return (
    <div
      role="radiogroup"
      aria-label="Paletă (control de prototip)"
      style={{
        position: 'fixed',
        ...place,
        zIndex: 90,
        display: 'flex',
        alignItems: 'center',
        gap: '0.4rem',
        borderRadius: '999px',
        background: 'rgba(255, 255, 255, 0.82)',
        boxShadow: '0 0 0 1px rgba(0, 0, 0, 0.08)',
        font: '500 11px/1 system-ui, sans-serif',
        color: '#222',
      }}
    >
      {keys.map((key) => {
        const p = PALETTES[key]
        const on = key === value
        return (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={p.name}
            title={p.name}
            onClick={() => onChange(key)}
            style={{
              width: '1.3rem',
              height: '1.3rem',
              borderRadius: '50%',
              background: `linear-gradient(135deg, ${p.swatch[0]} 0 50%, ${p.swatch[1]} 50% 100%)`,
              boxShadow: on ? '0 0 0 2px #fff, 0 0 0 3.5px #222' : '0 0 0 1px rgba(0, 0, 0, 0.18)',
              cursor: 'pointer',
            }}
          />
        )
      })}
    </div>
  )
}
