import type { Lang } from '../i18n'

export const SITE_ORIGIN = 'https://applexium.com'

export type PageMetaEntry = { title: string; description: string }

/**
 * Per-page <title> and <meta name="description"> for every page in pages.json,
 * in both languages. Sourced verbatim from `_legacy/*.html` (RO: <title> /
 * <meta name="description">) and `_legacy/en/*.html` (EN: same tags), except
 * where noted below.
 *
 * accessibility/ro+en and cookie-policy/ro+en were shorter than 51 characters
 * in the legacy source, which fails the >50-char description test. Both were
 * expanded minimally with facts already present on the same legacy page
 * (accessibility: the WCAG 2.1 AA / EU Directive 2016/2102 reference already
 * quoted in that page's own JSON-LD description; cookie-policy: what the page
 * itself covers) rather than inventing new claims.
 *
 * 2026-11-22 SEO pass: every description was rewritten to 110–128
 * characters (Google cuts SERP snippets at ~920px, about 128 characters of
 * mixed text; the 2026-11 audit flagged 17 of 25 pages as truncated and the
 * legal pages as too short), and titles to 30–60 characters ending in
 * " | Applexium". Each one only restates what is on its own page.
 * tests/meta.test.ts pins both ranges.
 */
export const pageMeta: Record<string, Record<Lang, PageMetaEntry>> = {
  home: {
    ro: {
      title: 'Tehnologie pentru instituții și afaceri | Applexium',
      description:
        'Applexium, companie IT din Chișinău: platforme web și mobile, agenți AI și produse SaaS, cu partea juridică inclusă.',
    },
    en: {
      title: 'Technology for Institutions and Businesses | Applexium',
      description:
        'Applexium, a Chișinău software company: web and mobile platforms, AI agents and SaaS products, with the legal side included.',
    },
  },
  emmi: {
    ro: {
      title: 'Emmi, agent AI pentru telefon, site și mesagerie | Applexium',
      description:
        'Emmi, agentul AI Applexium: răspunde 24/7 la telefon, pe site, Instagram, WhatsApp, Telegram și Messenger, din documentele tale.',
    },
    en: {
      title: 'Emmi, an AI agent for phone, web and messaging | Applexium',
      description:
        'Emmi, Applexium’s AI agent: answers 24/7 by phone, web chat, Instagram, WhatsApp, Telegram and Messenger, from your documents.',
    },
  },
  legalia: {
    ro: {
      title: 'Legalia, aplicație de educație juridică | Applexium',
      description:
        'Legalia, aplicația de educație juridică pentru Moldova: peste 640 de subiecte, peste 12.000 de întrebări și cinci programe.',
    },
    en: {
      title: 'Legalia, a legal education app | Applexium',
      description:
        'Legalia, the legal education app for Moldova: over 640 study topics, over 12,000 test questions and five programmes.',
    },
  },
  precedentia: {
    ro: {
      title: 'Precedentia, căutare în jurisprudență cu AI | Applexium',
      description:
        'Precedentia: peste 475.000 de hotărâri indexate din Moldova și de la CtEDO, cu ÎCCJ (România) la cerere și căutare semantică.',
    },
    en: {
      title: 'Precedentia, AI case-law search | Applexium',
      description:
        'Precedentia: over 475,000 indexed decisions from Moldova and the ECtHR, Romania’s High Court on request, with semantic search.',
    },
  },
  team: {
    ro: {
      title: 'Echipa noastră: cine construiește produsele | Applexium',
      description:
        'Echipa Applexium, condusă de CEO Mircea Ursu și CTO Nichita Griu, construiește produse digitale și soluții AI în Moldova.',
    },
    en: {
      title: 'Our Team: Who Builds the Products | Applexium',
      description:
        'The Applexium team, led by CEO Mircea Ursu and CTO Nichita Griu, builds digital products and AI-powered solutions in Moldova.',
    },
  },
  'mircea-ursu': {
    ro: {
      title: 'Mircea Ursu — Co-fondator și CEO | Applexium',
      description:
        'Mircea Ursu, co-fondator și CEO Applexium, cu experiență în drept, conformitate bancară, servicii AML și produse digitale.',
    },
    en: {
      title: 'Mircea Ursu - Co-founder & CEO | Applexium',
      description:
        'Mircea Ursu, co-founder and CEO of Applexium, with a background in law, banking compliance, AML services and digital products.',
    },
  },
  'nichita-griu': {
    ro: {
      title: 'Nichita Griu — Co-fondator și CTO | Applexium',
      description:
        'Nichita Griu, co-fondator și CTO Applexium: inginer full-stack și mobile din spatele Legalia și Emmi, React Native, AI aplicat.',
    },
    en: {
      title: 'Nichita Griu - Co-founder & CTO | Applexium',
      description:
        'Nichita Griu, co-founder and CTO of Applexium: full-stack and mobile engineer behind Legalia and Emmi, React Native, applied AI.',
    },
  },
  'diana-tatar': {
    ro: {
      title: 'Diana Tatar — Chief Marketing Officer | Applexium',
      description:
        'Diana Tatar, CMO Applexium: designer grafic și creatoare de conținut AI cu 6 ani de experiență, 10+ branduri și 200+ clienți.',
    },
    en: {
      title: 'Diana Tatar - Chief Marketing Officer | Applexium',
      description:
        'Diana Tatar, CMO of Applexium: graphic designer and AI content creator, 6 years of experience, 10+ brands and 200+ clients.',
    },
  },
  projects: {
    ro: {
      title: 'Proiecte și studii de caz | Applexium',
      description:
        'Studii de caz din instituții publice și programe europene (INJ, EUroBRIDGE UA-MD, CMDA) și alte platforme livrate de Applexium.',
    },
    en: {
      title: 'Projects and case studies | Applexium',
      description:
        'Case studies from public institutions and EU programmes (INJ, EUroBRIDGE UA-MD, CMDA) and other platforms Applexium delivered.',
    },
  },
  contacts: {
    ro: {
      title: 'Contact: dezvoltare software și consultanță IT | Applexium',
      description:
        'Contactează Applexium pentru dezvoltare software la comandă, consultanță IT, consultanță pentru startup-uri și produse digitale.',
    },
    en: {
      title: 'Contact Us: Software Development & IT Consulting | Applexium',
      description:
        'Contact Applexium for custom software development, IT consulting, startup advisory and digital product solutions in Moldova.',
    },
  },
  accessibility: {
    ro: {
      title: 'Declarație de Accesibilitate | Applexium',
      description:
        'Declarația de accesibilitate applexium.com: conformitate WCAG 2.1 nivel AA și Directiva UE 2016/2102, cum semnalați probleme.',
    },
    en: {
      title: 'Accessibility Statement | Applexium',
      description:
        'Accessibility statement for applexium.com: WCAG 2.1 level AA conformance, EU Directive 2016/2102 and how to report issues.',
    },
  },
  'ai-ethics': {
    ro: {
      title: 'Declarație de etică AI | Applexium',
      description:
        'Declarația de etică AI a Applexium: principii de IA responsabilă, clasificarea riscurilor după EU AI Act și liniile roșii.',
    },
    en: {
      title: 'AI Ethics Statement | Applexium',
      description:
        "Applexium's AI ethics statement: responsible AI principles, risk classification under the EU AI Act and our red lines.",
    },
  },
  'cookie-policy': {
    ro: {
      title: 'Politica de cookie-uri | Applexium',
      description:
        'Politica de cookie-uri applexium.com: ce se stochează în browser, ce servicii terțe folosim și cum controlați datele stocate.',
    },
    en: {
      title: 'Cookie Policy: What We Store and Why | Applexium',
      description:
        'Cookie policy for applexium.com: what is stored in your browser, which third-party services we use, how to control the data.',
    },
  },
  esg: {
    ro: {
      title: 'Declarație ESG: mediu, social, guvernanță | Applexium',
      description:
        'Declarația ESG a Applexium: angajamentele companiei privind mediul, responsabilitatea socială și guvernanța, așa cum le aplicăm.',
    },
    en: {
      title: 'ESG Statement: Environment, Social, Governance | Applexium',
      description:
        "Applexium's ESG statement: our commitments on the environment, social responsibility and governance, and how we practise them.",
    },
  },
  'privacy-policy': {
    ro: {
      title: 'Politica de confidențialitate | Applexium',
      description:
        'Politica de confidențialitate applexium.com: ce date personale prelucrăm, în ce scop, cât timp le păstrăm și ce drepturi aveți.',
    },
    en: {
      title: 'Privacy Policy: Personal Data Protection | Applexium',
      description:
        'Privacy policy for applexium.com: what personal data we process, for what purpose, how long we keep it and what rights you have.',
    },
  },
  'terms-and-conditions': {
    ro: {
      title: 'Termeni și condiții | Applexium',
      description:
        'Termenii de utilizare a site-ului applexium.com: proprietate intelectuală, formularul de contact, răspundere, legea aplicabilă.',
    },
    en: {
      title: 'Terms & Conditions | Applexium',
      description:
        'Terms and conditions for applexium.com: intellectual property, the contact form, limitation of liability and governing law.',
    },
  },
  // 2026-09 audit: case studies (item 2), trust page (item 7), 404 (item 10).
  'case-inj': {
    ro: {
      title: 'Emmi la Institutul Național al Justiției | Applexium',
      description:
        'Cum răspunde Emmi cursanților și candidaților INJ în română, rusă și engleză, din documentele oficiale ale institutului.',
    },
    en: {
      title: 'Emmi at the National Institute of Justice | Applexium',
      description:
        "How Emmi answers INJ trainees and candidates in Romanian, Russian and English, from the institute's official documents.",
    },
  },
  'case-eurobridge': {
    ro: {
      title: 'Studiu de caz: platforma EUroBRIDGE UA-MD | Applexium',
      description:
        'Platforma programului transfrontalier Moldova–Ucraina și Eurobridge Helpdesk, agentul Emmi care răspunde în trei limbi.',
    },
    en: {
      title: 'Case study: the EUroBRIDGE UA-MD platform | Applexium',
      description:
        'The Moldova–Ukraine cross-border programme platform and the Eurobridge Helpdesk, an Emmi agent answering in three languages.',
    },
  },
  'case-cmda': {
    ro: {
      title: 'Studiu de caz: CMDA, site municipal cu agent AI | Applexium',
      description:
        'Site-ul CMDA Chișinău și agentul Emmi, care răspunde antreprenorilor în română și rusă din documentele centrului municipal.',
    },
    en: {
      title: 'Case study: CMDA, a municipal site with AI agent | Applexium',
      description:
        "The site of Chișinău's municipal entrepreneurship centre (CMDA) and Emmi, answering entrepreneurs in Romanian and Russian.",
    },
  },
  trust: {
    ro: {
      title: 'Încredere și date: unde stau datele clienților | Applexium',
      description:
        'Izolare pe client, răspunsuri numai din documentele clientului, export și ștergere la cerere, DPA: cum tratează Emmi datele.',
    },
    en: {
      title: "Trust & data: where clients' data lives | Applexium",
      description:
        "Per-client isolation, answers only from the client's documents, export and deletion on request, DPA: how Emmi handles data.",
    },
  },
  'not-found': {
    ro: {
      title: 'Pagina nu a fost găsită | Applexium',
      description:
        'Adresa cerută nu există pe applexium.com. Continuă de pe pagina principală, din produse sau din pagina de contact.',
    },
    en: {
      title: 'Page not found | Applexium',
      description:
        'The requested address does not exist on applexium.com. Continue from the home page, the products or the contact page.',
    },
  },
}
