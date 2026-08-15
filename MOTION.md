# Motion & Loading Guidelines

The rules every animated thing on tyler-kung.com follows. Two files implement
all of it:

| File | Role |
| --- | --- |
| `css/motion.css` | Tokens, loader, reveal primitives, reduced-motion |
| `js/motion.js` | Load sequence, scroll-reveal registration |

---

## Principles

**1. Motion explains, it does not perform.** Every animation answers a question
the visitor already has: *where did this come from, what just changed, is this
clickable.* If it answers nothing, cut it.

**2. Entrances decelerate, exits accelerate.** Things arriving slow down as they
settle (`--mo-ease-out`). Things leaving speed up as they go (`--mo-ease-in`).
Things repositioning do both (`--mo-ease-in-out`).

**3. Travel is short.** Nothing moves more than 24px on entrance. Long travel
reads as a slideshow, not a page.

**4. Duration scales with surface area.** A link hover is 200ms. A whole section
is 500ms. Never the reverse.

**5. Anything hoverable is focusable.** Every hover state has a `:focus-visible`
equivalent.

**6. The OS setting wins.** `prefers-reduced-motion: reduce` collapses every
token — nothing is removed, everything just resolves instantly through opacity.

---

## Tokens

Defined once on `:root` in `css/motion.css`. **Never hardcode a duration or
easing in page CSS** — use a token, or add one here.

### Duration

| Token | Value | Use for |
| --- | --- | --- |
| `--mo-instant` | 120ms | Color/opacity on a small element — icon, link, badge |
| `--mo-fast` | 200ms | Hover states, small transforms, anything under the cursor |
| `--mo-base` | 320ms | A single element entering or leaving |
| `--mo-slow` | 500ms | A whole section, an overlay, a large surface |
| `--mo-stately` | 800ms | Loader beats and page transitions only — never interaction feedback |

### Easing

| Token | Curve | Use for |
| --- | --- | --- |
| `--mo-ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Entering |
| `--mo-ease-in` | `cubic-bezier(0.55, 0, 1, 0.45)` | Leaving |
| `--mo-ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | Moving / repositioning |
| `--mo-ease-spring` | `cubic-bezier(0.34, 1.4, 0.64, 1)` | Accents. Sparingly — it overshoots |
| `--mo-ease-linear` | `linear` | Continuous loops only (marquee) |

### Travel & rhythm

| Token | Value | Use for |
| --- | --- | --- |
| `--mo-travel-sm` | 8px | Micro-lifts on hover |
| `--mo-travel-md` | 16px | Small elements — thumbnails, list items |
| `--mo-travel-lg` | 24px | Sections and large blocks |
| `--mo-stagger` | 60ms | Delay between siblings in a sequence |

### Loader

| Token | Value | Meaning |
| --- | --- | --- |
| `--mo-loader-draw` | 900ms | Stroke draw-in duration |
| `--mo-loader-min` | 1100ms | Minimum on-screen time — prevents a flash on fast connections |
| `--mo-loader-max` | 4000ms | Hard failsafe — dismisses no matter what |
| `--mo-loader-scale` | 2.2 | Resting size of the mark, as a multiple of the 64px header tile |
| `--mo-loader-scale-in` | 6 | Entry size — the mark scales down from here to `--mo-loader-scale` as it draws |

**Usage:**

```css
.thing {
  transition: opacity var(--mo-fast) var(--mo-ease-out);
}
```

---

## The load sequence

**When it plays:** a first visit, or an explicit reload. **When it doesn't:**
internal navigation and back/forward, which get the view transition instead — so
clicking into a case study never redraws the logo.

| Navigation | Loader |
| --- | --- |
| First visit in a tab | Plays |
| Reload (⌘R) | Plays |
| Clicking an internal link | Skipped |
| Back / forward | Skipped |

Session state alone is not enough to decide this: `sessionStorage` survives
reloads, so gating on it only would suppress the loader for the rest of the tab's
life the first time you refresh. The check pairs the session flag with
`PerformanceNavigationTiming.type`, which distinguishes a `reload` from a plain
`navigate`.

1. **Pre-paint** — an inline `<head>` snippet stamps `html.tk-loading` before
   the first paint. CSS immediately paints a `#212121` panel, so content can
   never flash ahead of the loader. If JS is disabled the class is never added
   and the page simply renders — the loader is pure progressive enhancement.
2. **Draw** (0–900ms) — the TK mark draws itself in as a cyan wireframe via
   `stroke-dashoffset`. Both paths carry `pathLength="1"` so one dash value
   drives them regardless of geometry; the second path starts 180ms late so the
   mark resolves as one gesture rather than two paths racing. Over the same
   window the mark scales down from `--mo-loader-scale-in` to
   `--mo-loader-scale` on `--mo-ease-out`, so it arrives oversized and settles
   as the drawing completes — one gesture, not two stacked ones.
3. **Fill** (900ms) — ink fades in, the wireframe recedes, and the tile chrome
   (rounded outline, matching the header logo box) arrives.
4. **Hold** — waits for `window.load`, but never less than `--mo-loader-min` and
   never more than `--mo-loader-max`.
5. **Flight** (500ms) — the mark measures the real header logo's rect and
   translates + scales onto it. Pure transform against a fixed, viewport-centered
   element, so there is no layout thrash mid-animation. The real logo crossfades
   in at the midpoint; because the mark lands exactly on it, the swap is invisible.

   The mark transitions `transform` twice on different curves — the entry scale
   on `--mo-loader-draw`, the flight on `--mo-slow`. `.is-dismissing` swaps the
   timing, and JS adds that class *before* writing the flight transform so the
   change transitions against the slower curve rather than the draw's.
6. **Reveal** — the overlay fades as content cascades up beneath it.

### Adding the loader to a new page

Three additions. In `<head>`, after the stylesheet:

```html
<link rel="stylesheet" href="/css/motion.css" />
<script>
  try {
    var tkNav = performance.getEntriesByType('navigation')[0];
    var tkReload = tkNav
      ? tkNav.type === 'reload'
      : !!(performance.navigation && performance.navigation.type === 1);
    if (tkReload || !sessionStorage.getItem('tk-seen')) {
      document.documentElement.className += ' tk-loading';
    }
  } catch (e) {
    document.documentElement.className += ' tk-loading';
  }
</script>
```

Before `</body>`:

```html
<script src="/js/motion.js"></script>
```

The page needs a `.wrapper`, `.gate`, or `#content-mount` as a direct child of
`<body>` — that is what gets held back during load.

---

## Scroll reveal

Sections fade and rise as they enter the viewport. Pages **do not hand-tag
elements**; targets are declared by selector in `REVEAL_MAP` in `js/motion.js`:

```js
{ sel: '.work-section > .col-12 > .box', kind: 'section' },
{ sel: '.item-group .item',              kind: 'item', group: true }
```

- `kind` picks the travel distance: `section` (24px / 500ms), `item`
  (16px / 320ms), `micro` (8px / 320ms).
- `group: true` staggers matched siblings within each shared parent by
  `--mo-stagger`.

A new section picks up the system by matching an existing selector, or by adding
one line to the map.

**The opening cascade.** Elements already on screen when the loader dismisses
reveal in document order rather than by group, capped at 6 steps (~360ms) so the
first screen never feels slow. This deliberately overrides group indices — the
arrival sequence reads better than per-group timing.

**Late-mounted content.** Pages that inject DOM after load (the gated Chopped
case study) call `TKMotion.scan()` in the *same task* as the insertion:

```js
mount.innerHTML = html;
if (window.TKMotion) window.TKMotion.scan();
```

Same task matters — it means the browser never paints the hidden state, so the
content cascades in instead of flashing.

`TKMotion.scan(false)` skips the intro for on-screen elements and reveals them
instantly. That is what the second page of a session uses: the content is
already painted, so hiding it to fade it back in would read as a flash.

---

## Gotchas worth knowing

**CSS animations outrank inline styles.** A CSS `@keyframes` animation on
`transform` silently beats anything GSAP writes to `transform` inline. The
`.sleeper-hero` float uses the standalone `translate` property specifically so
it composes with the ScrollMagic parallax in `js/scripts.js` instead of killing
it. If you add a looping animation to an element GSAP also touches, keep them on
separate properties.

**`will-change` is not free.** Reveal targets drop the hint once they arrive
(`.is-settled`), so a long page does not accumulate promoted compositor layers.
Anything you add that sets `will-change` should clear it the same way.

**Opacity 0 still receives clicks.** The loader overlay sets
`pointer-events: auto` while up for exactly this reason — the content beneath is
only `opacity: 0` and would otherwise still be clickable.

**`css/styles.css` is the source of truth, not the LESS.** `css/styles.css` has
drifted from `css/*.less` — it contains hand-written blocks (view transitions,
box glow, the sleeper float) that do not exist in the LESS sources, and the
marquee rules differ outright. Recompiling `styles.less` would silently delete
that work. `css/motion.css` is deliberately plain CSS and independent of that
build path. Fix the drift before ever running `lessc` again.

---

## Testing

`prefers-reduced-motion` is verifiable from the CLI:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --headless --force-prefers-reduced-motion --dump-dom http://localhost:8080/
```

One caveat if you script browser checks: `--virtual-time-budget` **breaks
IntersectionObserver** for observers registered inside a `setTimeout`. Observers
created at parse time fire; ones created later never do. Reveal state measured
that way will read as all-hidden even when the page is fine in a real browser.
Use the DevTools protocol with a real wall-clock wait instead.
