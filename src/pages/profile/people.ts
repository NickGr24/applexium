/**
 * The three people of the team, in the order they stand on /team.
 *
 * `slug` is the route id (`pages.json`, `routes.tsx`) and the `PersonId` of
 * `personJsonLd`; `key` indexes the copy under `team.*` and `profiles.*`;
 * `photo` matches `personSource.image` in `site/jsonld.ts`. `w`/`h` are the
 * file's real pixel size. How each photograph is cropped into its arch lives
 * with the arch, in portrait.css (`.portrait--<key>`).
 */
export const PEOPLE = [
  { slug: 'mircea-ursu', key: 'mircea', photo: '/team/mirceaursu.webp', w: 691, h: 1280 },
  { slug: 'nichita-griu', key: 'nichita', photo: '/team/nikitagriu.webp', w: 640, h: 640 },
  { slug: 'diana-tatar', key: 'diana', photo: '/team/dianatatar.webp', w: 467, h: 560 },
] as const

export type Person = (typeof PEOPLE)[number]
export type PersonSlug = Person['slug']

export function person(slug: PersonSlug): Person {
  return PEOPLE.find((p) => p.slug === slug) as Person
}
