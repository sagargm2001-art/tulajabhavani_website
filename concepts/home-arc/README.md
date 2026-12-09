# Home page concepts: the service wheel (Matoshree Enterprises)

Four looks for the first screen of the home page. They all share one idea. Every service sits on a wheel that hugs the left edge, and the service at the wheel's tip opens as a card in front of it. On phones the wheel becomes a dial along the bottom edge, so a thumb can turn it while the page still scrolls normally. The look that is chosen here sets the style for the rest of the site.

**Open `index.html`** to compare all four with live desktop and phone previews. You can also open any concept on its own. No server or build step is needed; double-clicking the file works.

| # | File | Look | Card |
|---|---|---|---|
| 1 | `1-aurora.html` | **Aurora Glass**: night sky, drifting aurora, frosted-glass pills | A glass card that tilts towards the mouse, with documents as chips |
| 2 | `2-heritage.html` | **Heritage Seal**: paper, maroon and temple gold, a rangoli ring | A certificate with a guilloche border and a wax seal, on a pile of papers |
| 3 | `3-sunrise.html` | **Sunrise Token**: a rising sun whose rays are the services; poster type | A queue-token ticket ("Token 07") that pops out of the sun |
| 4 | `4-folio.html` | **Folio Index**: a clean white rotary index with level names and lime highlight | A file folder with the checklist, fee and time; category shortcuts |

## How the wheel works (all four)

- **Turning it:** drag or swipe it, use the mouse wheel or trackpad, press ↑ ↓ ← → / Home / End / PgUp / PgDn, click any name, or use the arrow buttons. Swiping the card sideways also moves to the next service. The wheel loops, so there is no first or last service.
- **The card** shows the category, the English and Marathi names, the summary and the first documents to bring. It has a WhatsApp button that is pre-filled with that service's name, and a link to the service page (`/services/<slug>`).
- **Autoplay** turns the wheel every 3–4 s until the visitor touches it. It pauses while the mouse is on the wheel or card, while anything inside has keyboard focus, and when the hero is off screen. A play/pause button is provided.
- **Accessibility:** the wheel is an ARIA tablist and the card is its tabpanel, with a roving tabindex. Changes the visitor makes are announced politely. With "reduce motion" switched on, nothing moves, autoplay is off and cards simply cross-fade.
- **Phones (< 860 px):** the dial runs along the bottom with short names (`short` in the data). Sideways swipes turn it; vertical swipes still scroll the page.
- `?s=<slug>` starts the wheel on a given service, e.g. `3-sunrise.html?s=pan-card`. `?clean` hides the small concept switcher in the corner.

## Files

```
index.html, gallery.css, gallery.js   the comparison page
1-aurora.html … 4-folio.html          one page per concept (header + hero only)
aurora.css, heritage.css, sunrise.css, folio.css   each concept's look and layout
base.css                              shared reset, wheel mechanics, concept switcher
arc.js                                the wheel engine shared by all four (no dependencies)
data.js                               services + icons, generated, do not edit
make-data.mjs                         builds data.js from src/data/services.json and site.json
```

Each concept tunes the wheel from CSS, so geometry can differ per breakpoint without touching JS. Set it on `.arc`:
`--arc-mode` (left | bottom), `--arc-r` (radius), `--arc-x` / `--arc-y` (where the tip sits), `--arc-off`, `--arc-tilt` (1 = names follow the angle, 0 = level), `--arc-anchor`, `--arc-span`, `--arc-fade`, `--arc-shrink`, `--arc-min`, `--arc-stiff` (spring). The full list is at the top of `base.css`. The engine also gives decorations `--cx`, `--cy`, `--R`, `--rot` (live rotation), `--step` and `--seg` (category bands).

The code follows the main site's rules: no innerHTML (Trusted Types safe), no inline scripts, no third-party requests and system fonts only. Animation frames run only while the wheel moves.

## Before this goes on the real site

- [ ] **Phone / WhatsApp number.** `data.js` uses the reference site's number (`make-data.mjs → brand`) so the buttons can be tried out. Replace it with Matoshree Enterprises' own number and re-run `node concepts/home-arc/make-data.mjs`.
- [ ] **Services list.** This is the reference site's list of 29 services. Confirm it matches what Matoshree offers.
- [ ] **Copy.** Check that "checked before filing", "updates on WhatsApp", the three languages and "walk in" are all true for Matoshree.
- [ ] **Logo.** The "M" monograms are placeholders until there is a real logo.
- [ ] Pick one concept, then move it into `build.mjs` as the home hero. Render the wheel names into the HTML at build time so the services are crawlable and work without JavaScript.

Four more layouts of the Heritage look (an all-services index, a temple arch, a garland of certificates and a ledger book) are in `../heritage/`.
