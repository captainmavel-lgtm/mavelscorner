# Mavel's Corner design system

Phase 1 of 4 of the public website redesign. Creative direction: **A place to pause.** A premium Christian editorial publication with the warmth of a devotional journal. Faith. Hope. Second Chances.

## Where things live

| What | File |
| --- | --- |
| Colours, spacing, type scale, buttons, header, menus, footer, states | `src/assets/css/design-system.css` |
| Font families and sizes for existing pages | `src/assets/css/typography.css` |
| Shared header, mobile menu and listening menu | `src/_includes/site-header.njk` |
| Shared footer | `src/_includes/site-footer.njk` |
| Menu behaviour (focus, scroll lock, active page) | `src/assets/js/site-nav.js` |
| Navigation links | `src/_data/navigation.json` |
| Podcast platform links (one source for the menu and footer) | `src/_data/platforms.json` |
| Social accounts | `src/_data/social.json` |
| Footer year | `src/_data/site.js` |

Every page links `typography.css`, then `design-system.css`, and loads `site-nav.js`. Old per page variable names (`--navy`, `--gold`, `--teal`, `--cream`) now read from the `--mc-` tokens.

## Approved colours

| Token | Value | Use |
| --- | --- | --- |
| `--mc-navy` | #0D2B30 | Text, immersive sections |
| `--mc-navy-deep` | #081E22 | Footer, menu panel |
| `--mc-navy-soft` | #173C41 | Raised dark surfaces |
| `--mc-turquoise` | #1B9AAA | Accents and decoration on dark. Not for small text on light (3.2:1) |
| `--mc-teal-dark` | #126F66 | Buttons, links, small interactive text (6:1 on ivory) |
| `--mc-teal-hover` | #0D5D55 | Hover state |
| `--mc-teal-light` | #E6F4F3 | Tinted backgrounds |
| `--mc-gold` | #C8973A | Editorial accents, Scripture details. Sparing |
| `--mc-gold-dark` | #805A16 | Gold text on light surfaces |
| `--mc-gold-light` | #F8EED9 | Scripture tint |
| `--mc-ivory` | #FAF8F4 | Primary reading surface |
| `--mc-cream` | #F5F0E8 | Secondary surface |
| `--mc-white` | #FFFFFF | Selected content surfaces |
| `--mc-text-secondary` | #526567 | Secondary text |
| `--mc-border` | #E7E1D7 | Dividers |

Also defined: `--mc-on-navy` (#F3EFE7) and `--mc-on-navy-muted` (#B5C3C4) for text on navy, and focus colours.

These match the colours the live site already used. The older #0D1B2A navy and #C9A84C gold belong to the mobile app and to the CMS theme from PR 87. That mismatch is for Phase 4 to decide, and nothing was changed in the CMS.

## Typography

Plus Jakarta Sans for everything except Scripture, quotations, pull quotes and devotional highlights, which use Cormorant Garamond. No Playfair Display or Lato.

Fluid sizes use `clamp()`: hero `--mc-fs-hero` (34px to 76px), page heading `--mc-fs-page`, section heading `--mc-fs-section`, article body `--mc-fs-body-article` (17px to 20px), Scripture `--mc-fs-scripture` (23px to 36px). Article line height 1.75, measure about 68 characters (`--mc-read`).

## Spacing, width, shape

Scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 120 (`--mc-space-1` to `--mc-space-30`). Content width 1320px. Gutter is fluid from 20px to 48px. Corners are rounded only on buttons, menus and images. Hierarchy comes from type, whitespace and thin rules, not boxes. Motion 150 to 300ms and switched off by `prefers-reduced-motion`.

## Phase 1 round two: header, menu, listening sheet, footer

- **Header:** deep navy (#0D2B30) with a thin gold rule, the horizontal logo in a dark background version (`mavels-corner-horizontal-dark.png`, navy lettering recoloured ivory, gold untouched), ivory links with a gold active state, a gold headphones chip with a translucent fill and fine gold border, and a matching white hamburger chip.
- **Menu:** branded top bar, gold ringed close button, navy to deep teal gradient with fine grain, line icons, gold active row with a dot, a podcast card, social icons and the tagline in Cormorant Garamond.
- **Listening sheet:** navy artwork section (podcast cover) over an ivory area of white platform tiles. Mobile is a bottom sheet with two columns, tablet a centred dialogue with three, desktop a split dialogue with artwork left and two columns right. The last tile is centred. It scrolls inside when short on height.
- **Platform artwork:** the official badge pack has not arrived. Tiles use each platform's mark from `platforms.json` with one name label, sized per platform in CSS. To switch a platform to an official badge, add `"badge": "/images/brand/platforms/name.png"` and optional `"badgeHeight": 34` to its entry. The name label is then dropped.
- **Footer:** logo, statement, ministry introduction, podcast card that opens the listening sheet, Explore and Connect links, social icons, copyright. No newsletter (removed at Emmanuel's request) and no legal links, as no such pages exist.
- **Newsletter:** removed everywhere for now. `.mc-form` styles remain unused.

## Responsive behaviour

One site, one set of components. Mobile is under 768px, tablet 768 to 1023px, desktop 1024px and up.

- **Mobile:** logo left, headphones button and menu button right (both 44px). The menu is a full height navy panel. The listening menu is a bottom sheet.
- **Tablet:** same compact header, with the Listen button showing its label from 640px. The listening menu is a popover under the header. The footer is two columns.
- **Desktop:** logo left, six links in the centre, Listen button right. Four column footer.

## Components in `design-system.css`

Buttons (`.mc-btn-primary`, `.mc-btn-secondary`), text link (`.mc-link`), editorial label (`.mc-eyebrow`), section heading, Scripture block (`.mc-scripture`), category indicator, breadcrumbs, image container, divider, article preview and featured article, form fields, empty, loading and error states, header, mobile menu, listening menu, footer. Podcast controls for Phase 3 will build on the listening menu rows. The form and article styles are ready but no page uses them yet.

## Navigation decisions

- Order: Home, Blog, Podcast, Prayer, About, Contact, with a Listen button on the right.
- The seven platform icons were removed from the desktop navigation and from under the mobile header. All seven URLs are kept, in `platforms.json`, and open from the listening menu and the footer.
- **Podcast** has no page and the home page has no podcast section, so it opens the listening menu instead of leading nowhere. Phase 3 should make it a real page.
- **Subscribe** was replaced by **Listen**, because there is no newsletter service. A newsletter form can be added to the footer once one is chosen.
- **Contact** points to `/contact/`, which the site serves from the home page contact section through the catch all redirect. It is not a standalone page.
- Menus are dialogs: focus moves in, is trapped, returns to the button on close, Escape closes, the page behind is inert and scroll is locked.
- Logo: the header uses the supplied horizontal logo (transparent background). The footer uses the same horizontal logo on a white tile, because the navy lettering needs a light background. The artwork was not redrawn. Files are in `src/images/brand/`.

## Existing functionality to preserve

Eleventy build and URLs, `/blog/` and post paths, `/about/`, `/prayer-request/`, the Formspree prayer form, Netlify Identity widget, the audio player on articles, the podcast feed function `podcast-feed.js`, Decap CMS at `/admin/`, the `_redirects` file, and all content. The home page is still a single page app, so `/about`, `/prayer-request` and `/contact` render inside it when reached by its own links.

## Known gaps and decisions for later phases

1. No legal pages exist, so the footer has copyright only. Privacy and terms pages are needed before any newsletter or tracking.
2. No sitemap, robots file or blog RSS feed. Structured data exists on the home page only. The podcast feed is separate and untouched.
3. The home page duplicates About, Prayer, Blog and two articles as hidden sections. Phase 2 should retire these in favour of the real pages.
4. Old inline styles for the previous header and footer are now unused. Remove them when each page is rebuilt.
5. Small turquoise text on light surfaces on existing pages (labels, tags) is below AA contrast. Use `--mc-teal-dark` there.
6. The article page has its own floating Listen button for article audio. Phase 2 should reconcile it with the site Listen menu. The CMS article preview must follow the redesigned article page.

### Listening menu logos and Listen button (round two, later changes)

- The seven official platform logos live in `src/images/brand/platforms/` and are set per platform in `src/_data/platforms.json` through the `badge` field. All tiles are white. The Apple Podcasts and YouTube Music files were recoloured so the lettering is dark and the dark badge shape is removed.
- Tile logo sizes are set per platform in `design-system.css` with `--lw` (width) and `--lh` (height).
- The Listen button in the header uses the microphone image `src/images/brand/mic.png` in place of the headphones icon.
- The five social icons sit in one row (no wrapping) in the footer and the menu.

## Phase 2: homepage, blog and articles

Same tokens, same header and footer. One new stylesheet, `src/assets/css/editorial.css` (classes start with `ed-`), loaded after `design-system.css`. No new colours or fonts. The old inline page styles on the homepage, blog and article pages were removed.

### Files

| What | File |
| --- | --- |
| Shared `<head>` (SEO, fonts, styles) | `src/_includes/ed-head.njk` |
| Card, row, image and meta building blocks | `src/_includes/ed-macros.njk` |
| Homepage | `src/index.njk` (replaces the old single page app `index.html`) |
| Blog listing | `src/blog.njk` |
| Article | `src/_includes/post.njk` |
| Contact (was a hidden section of the old homepage) | `src/contact.njk` |
| Featured message and "Messages worth returning to" | `src/_data/home.json`, editable in the CMS under Homepage selections |
| Journeys for "What are you walking through?" | `src/_data/journeys.json` |
| Helper filters (reading time, related, image checks) | `.eleventy.js` |

### Homepage order

Featured message (CMS pick, else latest article), Scripture of the moment, Words for the journey, podcast preview (navy), What are you walking through, Messages worth returning to, About invitation, Prayer invitation (navy). No newsletter.

### Rules

- **Featured message:** `home.json` `featured`. Empty means the latest published article.
- **No photograph:** a typographic panel made from the article's own Scripture on navy. An image path that points to a missing file is treated as no photograph. No stock images.
- **Scripture of the moment:** rotates weekly through the Scripture of the published articles (verses up to 230 characters), chosen in the browser and rendered at build as the fallback. Links to its article.
- **Journeys:** `journeys.json` lists real article slugs per journey. A journey with no articles is hidden. Relationships were curated by reading titles and excerpts, not generated.
- **Related articles:** share a journey first, then the same category.
- **Reading time:** counted from the article text at about 210 words a minute.
- **Audio:** every article can be read aloud by the existing player, so every article shows the audio indicator and a "Listen instead" button. `#listen` on an article address opens the player (it never autoplays). The integrated player mounts in `#audio-slot` on the article page in Phase 3.
- **Blog:** all articles are in the page without JavaScript. With JavaScript: category chips, a text search across title, Scripture, subtitle and excerpt, and "Show more articles" in steps of 12. Desktop three columns, tablet two, mobile one prominent card then compact rows.
- **Article:** category, title, subtitle, reading and listening, photograph, audio slot, Scripture highlight, full body, sharing (WhatsApp, X, Facebook, copy), related articles. Body in Plus Jakarta Sans with a drop capital, Cormorant Garamond for Scripture and blockquotes. No closing prayer block exists in the content, so none is shown.
- **Photographs** are served through the Netlify image service at 480 to 1400 pixel widths. The originals are not changed.
- Old homepage paths `/still-waiting-so-was-abraham` and `/he-is-a-mountain-moving-god` now redirect to their real article addresses.

### For later phases

- Phase 3: Podcast page, integrated player in `#audio-slot`, About and Prayer pages rebuilt on `ed-head.njk` and `editorial.css`.
- Phase 4: CMS article preview must follow the article layout. Only 1 of 42 articles has a working featured image; more photographs will lift the homepage and blog considerably.
- A newsletter form can be added to the article end and homepage once a service is chosen. `.mc-form` is ready.

### Platform buttons (pill shape)

The seven podcast platform buttons in the listening menu are fully rounded pills, the same shape as the homepage "Listen to this message" and "Choose a podcast app" buttons. Rules for the Phase 3 podcast page as well:

- Fully rounded ends (`border-radius: 999px`), white surface, thin border, official logo from `platforms.json` centred.
- One height for every platform: 64px on phones, 68px from 768px. Logos are sized per platform with `--lw` and `--lh` so they stay inside the rounded ends.
- Two columns on phone, tablet and desktop, the last pill centred. One column under 340px.
- The small arrow in the corner was removed. The whole pill is the link and opens in a new tab.

## Phase 3: podcast, supporting pages and resources

### Listening
- Platform data: `src/_data/platforms.json` (name, url, logo, accessible label, order, available). Both the listening menu and the podcast page render it through `src/_includes/platform-tiles.njk`. Set `available` to false to hide a platform.
- The listening menu (`Choose where to listen`) is one shared dialog in `site-header.njk`: bottom sheet on phones, centred panel on tablets, two column split on desktop. It is opened by any element with `data-listen-open` (header, podcast page, players, footer). Escape, focus trap, focus return and scroll lock live in `site-nav.js`.
- Player markup: `_includes/player-macros.njk`. Behaviour: `assets/js/mc-player.js`. Styles: `assets/css/player.css`.
- One audio element serves every player on a page, so only one source plays at a time and the compact bar uses the same playback (no restart).
- Modes: `article` prepares audio on first play through the existing `generate-audio` function (cached in R2, unchanged hosting). `feed` reads the newest episode from `/.netlify/functions/latest-episode` (a small function that reads the podcast feed function and returns JSON).
- Controls appear only when they work: seek, skip 15 seconds, speed and download appear once audio is loaded. Audio never autoplays.
- Compact player: appears when playback has started and the full player has scrolled out of view. Bottom bar on phones (safe area aware), small floating card at 768px and above. Closing it stops the audio.
- Limitation: playback does not continue across page loads, because the site is multi page and is not turned into a single page app.
- No RSS on the public website (Emmanuel's decision, 2026-12-22): no feed link, no `rel="alternate"` head tag, no `/feed.xml`, no feed address in any page or script. Do not add them back. The podcast feed function `podcast-feed.js` stays exactly as it is, because the podcast apps read it, and robots.txt must not block `/.netlify/`.
- Limitation: the feed only holds a duration for episodes that have saved metadata, so durations show once the audio file loads.

### Pages
- `/podcast/`: hero with cover, latest episode player, platforms, archive of every article with a Listen link. If the latest episode cannot be loaded the page falls back to a link to the newest article.
- About, Prayer and Contact use the shared head, header and footer (`ed-head.njk`) and `assets/css/pages.css`.
- Prayer form: same Formspree address and field names as before. Validation messages are now inline and announced.
- Contact: there was no contact form before, so none was added. Options are email, WhatsApp, prayer and social links.

### Resource pages
- `src/_data/resources.js` decides which pages exist. Devotionals, ebooks and quotes need 2 items, events need 1 upcoming event, testimonies need 1 item with "Approved for the website" switched on in the CMS.
- Pages that do not qualify are not built, so they are not in the sitemap or navigation. Live ones are added to the footer Explore list.
- Testimonies are never built as separate pages, and `testimonies.json` lists approved stories only.

### Light only (2026-12-22)
- The public site has one designed look, light. `ed-head.njk` declares `<meta name="color-scheme" content="only light">` and `design-system.css` sets `color-scheme: only light` on `:root`. This stops Chrome's automatic dark theme on Android from inverting pages, forms, menus and the white platform tiles.
- Tested with Chrome's forced dark mode on (`WebContentsForceDark`) at 390px: home, article, podcast, prayer, both menus, the player. Before the change the platform logos vanished; after it nothing changes.
- Contrast: gold (#C8973A) is only for large text on navy or decoration. On white or ivory use `--mc-gold-dark`. Form placeholders are #5F6B6D.
- The CMS at /admin/ is not covered by this.

## Phase 4: quality pass and CMS integration

- **Homepage Scripture.** `verseData` in `.eleventy.js` now takes the list `scripture_articles` from `src/_data/home.json`. The weekly Scripture rotates only through those articles' verses (16 hopeful ones are set). With an empty list every article is used, as before. `scripture_text` plus `scripture_reference` in the same file show one chosen verse instead, with no rotation.
- **CMS article preview** (`src/admin/js/preview.js`, `src/admin/css/preview.css`) now mirrors the redesigned article: paper background, teal category label, Plus Jakarta Sans title, Cormorant Garamond italic subtitle, Scripture and blockquotes, 16:10 photo, 46rem reading column, drop cap. It loads only inside the preview pane, has no audio or external services beyond Google Fonts, and shows placeholders for empty drafts.
- **Fonts.** Plus Jakarta Sans 300 and italic 600 are no longer requested on the public site (nothing used them).
- **Checks run.** Automated accessibility scan with axe-core (WCAG 2.2 A/AA and best practices, reduced motion) on 8 pages at 390 and 1280 px: no violations. Keyboard test of the Listen selector and mobile menu: focus moves in, stays inside, Escape closes, focus returns. No horizontal scroll at 13 widths from 320 to 1920 px on 8 pages (simulated Chromium viewports). All 2,175 internal links in the built site resolve.
- **Later in Phase 4.** Verses are shown with curly quotation marks (display only, `curlyQuotes` filter; stored text unchanged). The podcast cover is the same artwork as the podcast apps (R2 `podcast-cover.png`), served as WebP with a preload. The dots between date, reading time and Audio are hidden under 480 px. The plain per-item pages for events, ebooks, quotes and devotionals are no longer published (`*.11tydata.js` set `permalink: false`); the `.json` data files are unchanged.
