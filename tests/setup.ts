// jsdom has no `matchMedia`. GSAP's ScrollTrigger calls it when the plugin
// registers (src/motion/gsap.ts, at import time) and the motion hooks call it
// on mount, so the jsdom suites get an inert one: every query reports "no
// match" — i.e. motion allowed, fine pointer unknown — and never changes.
// Suites that need a specific answer stub their own with vi.stubGlobal.
if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      dispatchEvent: () => false,
    }) as MediaQueryList
}
