# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

1. **Friends & social-media visitors** arriving via links in Yacine's social profiles (mostly on mobile) to discover who he is personally beyond a technical resume.
2. **Recruiters, engineering leads, and design-minded peers** arriving from the main portfolio or social links to evaluate his frontend/full-stack engineering craft, creative coding, and web-design taste.

## Product Purpose

This repository hosts two distinct web experiences under Yacine Hamadouche's domain (`yacine-hamadouche.me`):

- **Main portfolio (`yacine-hamadouche.me`):** existing professional monochrome portfolio showcasing CS studies, DevOps/Cloud engineering at Orange, freelance work, and technical projects.
- **Personal sub-site (`whoami.yacine-hamadouche.me` / `/whoami`):** a visually detached personal showcase expressing Yacine's personality, dream garage, bucket list, and cultural tastes while demonstrating high-craft web design and real-time ASCII creative coding.

Success means visitors immediately feel a "wow" effect on both phone and desktop, connect with Yacine's genuine personality, and recognize high-level frontend engineering and art direction.

## Positioning

A real-time ASCII-powered editorial web experience — neither a generic link-in-bio page nor a cliché green-on-black hacker terminal — blending personal automotive/motorsport/music/cinema culture with a custom 60fps ASCII graphics engine.

## Operating Context

- Stack: Next.js 16.1.1 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS 3.4, GSAP 3.13, Lenis 1.3, deployed on Vercel.
- Routing: dual access via subdomain `whoami.yacine-hamadouche.me` (Next.js `proxy.ts` hostname rewrite) and `/whoami`, with full layout/style/font isolation via App Router route groups (`(portfolio)` and `(whoami)`).
- Languages: bilingual French and English (French default, synchronized with the existing `portfolio-lang` storage key).
- Prototype iteration: all personal content centralized in a single typed module (`lib/whoami-data.ts`) so Yacine can easily refine entries and add social links later.

## Capabilities and Constraints

- Custom hybrid real-time ASCII engine (Canvas 2D / procedural 3D / live image-to-ASCII conversion at 60fps) responsive across mobile and desktop viewports.
- Main portfolio visual identity, routes, and components must remain untouched aside from a discreet bidirectional link to `whoami`.
- Zero personal photographs of Yacine — all visual storytelling is carried by real-time ASCII art, procedural scenes, and automotive visuals rendered through the ASCII engine.
- Interactive ASCII Lab / webcam studio is explicitly deferred to V2 (out of scope for V1).
- Must comply with strict CSP in `next.config.mjs` (self-hosted `next/font/google` fonts and local `/public` assets; no external unallowlisted scripts/styles/images).
- Undecided / deferred: personal social handles (Instagram, X, TikTok, Spotify, etc. — optional clean slots prepared in data structure).

## Brand Commitments

- Identity: Yacine Hamadouche (`@yacine20005`) — tagline/vibe: "certified caffeine addict".
- Voice: authentic, direct, non-corporate — natural with friends yet sharp and tasteful for recruiters; bilingual FR/EN.
- Binding visual constraints volunteered by the user:
  - Total visual detachment from the pitch-black (`#000`) minimalist `Inter` main portfolio.
  - Light, editorial atmosphere (paper/off-white ground + deep ink + one bold signal accent color; animated printmaking / screenprint feel; no dark Matrix/terminal clichés).
  - Hybrid Awwwards scrollable website where real-time ASCII art plays a central visual role throughout.

## Evidence on Hand

- Confirmed personal facts for V1 prototype:
  - Garage Top 3: (1) 1990s Honda NSX (NA1), (2) Ferrari SF90 Stradale, (3) Kimera K39.
  - Bucket list / Dreams: Trip to Miami, Snowboarding, Visiting Silicon Valley, Attending the Monaco F1 Grand Prix.
  - Passions & Culture: Games (Destiny 2, Need for Speed Heat, Warframe), Music (Don Toliver, Lil Tecca, Quadeca), Films (Cars, Baby Driver, The Social Network).
  - Confirmed links: GitHub (`https://github.com/yacine20005`), LinkedIn (`https://linkedin.com/in/yacine-hamadouche`), Email (`ya.hamadouche@gmail.com`), Portfolio (`https://yacine-hamadouche.me`).
- Absences that must not be fabricated: personal photos of Yacine, unconfirmed social handles, fake live Spotify tracks, or invented anecdotes.

## Product Principles

- Craft over novelty: ASCII art is the primary art-direction and real-time rendering medium, never a cheap retro skin.
- Complete separation, unified rigor: `whoami` inhabits a different world from the main portfolio while matching its engineering quality.
- Phone-ready, desktop-spectacular: social visitors arrive on mobile; every interaction and ASCII viewport must perform smoothly on phones and shine on desktop.
- Truthful and easy to edit: never invent personal facts; keep every section driven by one clean typed data module.

## Accessibility & Inclusion

- WCAG AA contrast on light paper/ink palette, semantic landmarks and heading hierarchy, keyboard navigation, accessible text alternatives for Canvas ASCII visuals, a visible pause/play control for continuous animations (WCAG 2.2.2), and full `prefers-reduced-motion` support.
