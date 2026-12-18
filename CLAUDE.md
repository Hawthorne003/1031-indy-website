# 1031 Indy website

Ken Fletcher's site for investors doing 1031 exchanges into Indianapolis. Plain HTML and CSS in `public/`, hosted on GitHub Pages (`.github/workflows/pages.yml` publishes `public/` on every push to main).

## Design
- Use the Hallmark skill in `.claude/skills/hallmark` for any new page. Its Floor rules bind; run `node .claude/skills/hallmark/scripts/sloplint.mjs public/index.html public/site.css --genre editorial` before handing back.
- After design changes, also run the unslop skill in `.claude/skills/unslop` (CC BY 4.0, by Damir Sokolovsky) as a review: headings stay at 600 or lighter, gold accent is for email signup buttons and the clock only, green for call buttons.
- Tokens live in `public/tokens.css`: Ken's palette (DAD7CD A3B18A 588157 3A5A40 344E41) with gold #d4a73c accent. Archivo at 112 width, weight 600 for headlines, Public Sans for body, JetBrains Mono for dates and numbers only.
- The deadline track (day 0, 45, 180) is the visual idea. No stock photos, only Ken's own.

## Copy rules
- First person as Ken. Direct, warm, candid, local. No em dashes and no hyphens in copy.
- Never invent numbers, reviews, client stories, or market stats. Use a dashed `.fill` blank instead.
- Avoid: guaranteed, passive, tax free, can't lose, hot market.
- Every public page shows Ken's name and Roots Realty Co. / @properties Indiana, and notes he is not a qualified intermediary, CPA, or attorney where exchange rules appear.
- Fair housing: describe neighborhoods by buildings and streets, never by who lives there.

## Open items
- Newsletter form has `data-endpoint=""`; swap in the beehiiv embed when connected. Short list form needs a form service endpoint; "Let’s talk" and "book a call" go to https://calendly.com/ken-atpropertiesind.
- Photos in `public/img/` are Ken's (house photos shot by him; metadata stripped; house number and name signs on the brick house blurred). Never label a house with an address or neighborhood unless Ken gives one.
- Blanks: bio, deal count, years, review, deal stories, license number, phone, office address.
- Cache: GitHub Pages caches files for about 10 minutes. After changing CSS or JS, bump the `?v=` on the links in `public/index.html` and the imports in `public/site.css`, or visitors get new HTML with old styles.
- The building illustration in #how is generated isometric SVG (brick #a4503a); it animates on view and shows built under reduced motion. Neighborhood ticker lists names only (fair housing).
- public/vendor/leaflet is Leaflet 1.9.4 (BSD 2), vendored from npm; Hallmark lint flags its CSS, ignore those. Map tiles are OpenStreetMap standard tiles (attribution kept); area outlines live in public/areas.js.
- Map: Leaflet flies to each area (flyToBounds); I 465 loop is faint (opacity .45) and hidden above zoom 12.5 because the hand trace is only approximate. Gold text on paper uses --color-accent-text / --color-accent-large for contrast.
